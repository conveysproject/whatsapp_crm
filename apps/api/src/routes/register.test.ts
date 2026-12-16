import { describe, it, expect, vi, beforeEach } from "vitest";
import type * as IdentityModule from "../auth/identity.js";
import Fastify, { type FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { registerRouter } from "./register.js";

const { mockVerifyBearer, mockSendMail } = vi.hoisted(() => ({
  mockVerifyBearer: vi.fn(),
  mockSendMail: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../auth/identity.js", async (orig) => ({
  ...(await orig<typeof IdentityModule>()),
  verifyBearer: mockVerifyBearer,
}));
vi.mock("../lib/mail.js", () => ({ sendMail: mockSendMail }));

const mockPrisma = {
  user: { findUnique: vi.fn(), create: vi.fn() },
  authAccount: { findUnique: vi.fn() },
  organization: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
  vendorSetting: { createMany: vi.fn() },
  leadStatus: { count: vi.fn(), createMany: vi.fn(), findMany: vi.fn() },
};

const verifiedAccount = {
  email: "a@x.com",
  firstName: "Ann",
  lastName: "Lee",
  emailVerifiedAt: new Date(),
  phoneE164: "+918779506101",
  phoneVerifiedAt: new Date(),
};

async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.decorate("prisma", mockPrisma as unknown as PrismaClient);
  await app.register(registerRouter);
  return app;
}

describe("POST /register", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockVerifyBearer.mockImplementation(async () => ({ userId: "user-new", sid: null, typ: "user" }));
    mockPrisma.authAccount.findUnique.mockResolvedValue(verifiedAccount);
    mockPrisma.organization.create.mockResolvedValue({ id: "org-new" });
    mockPrisma.user.create.mockResolvedValue({});
    mockPrisma.vendorSetting.createMany.mockResolvedValue({ count: 4 });
    mockPrisma.leadStatus.count.mockResolvedValue(0);
    mockPrisma.leadStatus.createMany.mockResolvedValue({ count: 7 });
    mockPrisma.leadStatus.findMany.mockResolvedValue([{ id: "ls-won" }, { id: "ls-lost" }]);
    mockPrisma.organization.findUnique.mockResolvedValue({ settings: {} });
  });

  it("seeds default role permissions for new org", async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null); // new user
    const app = await buildApp();

    const res = await app.inject({
      method: "POST",
      url: "/register",
      headers: { authorization: "Bearer test-token" },
      payload: { companyName: "ACME", industry: "Tech", revenue: "1M" },
    });

    expect(res.statusCode).toBe(200);
    expect(mockPrisma.vendorSetting.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ organizationId: "org-new", key: "role_permissions_admin" }),
        expect.objectContaining({ organizationId: "org-new", key: "role_permissions_manager" }),
        expect.objectContaining({ organizationId: "org-new", key: "role_permissions_agent" }),
        expect.objectContaining({ organizationId: "org-new", key: "role_permissions_viewer" }),
      ]),
      skipDuplicates: true,
    });
    expect(mockPrisma.vendorSetting.createMany).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => {
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "info@conveys.in",
          subject: expect.stringContaining("ACME"),
          html: expect.stringContaining("+918779506101"),
        }),
      );
    });
  });

  it("does not seed role permissions on existing-org update", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ organizationId: "org-existing", role: "admin" });
    mockPrisma.organization.update.mockResolvedValue({});
    const app = await buildApp();

    const res = await app.inject({
      method: "POST",
      url: "/register",
      headers: { authorization: "Bearer test-token" },
      payload: { companyName: "ACME Updated", industry: "Tech", revenue: "2M" },
    });

    expect(res.statusCode).toBe(200);
    expect(mockPrisma.vendorSetting.createMany).not.toHaveBeenCalled();
    expect(mockSendMail).not.toHaveBeenCalled();
  });

  describe("account identity", () => {
    beforeEach(() => {
      mockVerifyBearer.mockResolvedValue({ userId: "usr_a", sid: "s1", typ: "user" });
      mockPrisma.authAccount.findUnique.mockResolvedValue(verifiedAccount);
      mockPrisma.user.findUnique.mockResolvedValue(null);
    });

    it("takes email and names from auth_accounts, ignoring the body", async () => {
      const app = await buildApp();
      const res = await app.inject({
        method: "POST", url: "/register",
        headers: { authorization: "Bearer t" },
        payload: { companyName: "ACME", industry: "Tech", revenue: "1M", email: "evil@x.com", firstName: "Eve" },
      });
      expect(res.statusCode).toBe(200);
      expect(mockPrisma.authAccount.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "usr_a" } }));
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ id: "usr_a", email: "a@x.com", fullName: "Ann Lee", mobileNumber: "+918779506101" }),
      });
    });

    it("falls back to the email when the account has no names", async () => {
      mockPrisma.authAccount.findUnique.mockResolvedValue({ ...verifiedAccount, firstName: null, lastName: null });
      const app = await buildApp();
      await app.inject({
        method: "POST", url: "/register",
        headers: { authorization: "Bearer t" },
        payload: { companyName: "ACME", industry: "Tech", revenue: "1M" },
      });
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ email: "a@x.com", fullName: "a@x.com" }),
      });
    });

    it.each([
      ["missing", null],
      ["unverified", { ...verifiedAccount, emailVerifiedAt: null }],
    ])("rejects a %s account with EMAIL_NOT_VERIFIED", async (_n, account) => {
      mockPrisma.authAccount.findUnique.mockResolvedValue(account);
      const app = await buildApp();
      const res = await app.inject({
        method: "POST", url: "/register",
        headers: { authorization: "Bearer t" },
        payload: { companyName: "ACME", industry: "Tech", revenue: "1M" },
      });
      expect(res.statusCode).toBe(403);
      expect(res.json().error.code).toBe("EMAIL_NOT_VERIFIED");
      expect(mockPrisma.organization.create).not.toHaveBeenCalled();
    });

    it.each([
      ["no phone", { ...verifiedAccount, phoneE164: null, phoneVerifiedAt: null }],
      ["unverified phone", { ...verifiedAccount, phoneVerifiedAt: null }],
    ])("rejects an account with %s with PHONE_NOT_VERIFIED", async (_n, account) => {
      mockPrisma.authAccount.findUnique.mockResolvedValue(account);
      const app = await buildApp();
      const res = await app.inject({
        method: "POST", url: "/register",
        headers: { authorization: "Bearer t" },
        payload: { companyName: "ACME", industry: "Tech", revenue: "1M" },
      });
      expect(res.statusCode).toBe(403);
      expect(res.json().error.code).toBe("PHONE_NOT_VERIFIED");
      expect(mockPrisma.organization.create).not.toHaveBeenCalled();
    });

    it("accepts minimal business details without optional website, location, subCategory, or revenue", async () => {
      const app = await buildApp();
      const res = await app.inject({
        method: "POST",
        url: "/register",
        headers: { authorization: "Bearer t" },
        payload: { companyName: "Clinic One", industry: "Healthcare", companyWebsite: "", companyLocation: "", subCategory: "", revenue: "" },
      });
      expect(res.statusCode).toBe(200);
      expect(mockPrisma.organization.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ name: "Clinic One", industry: "Healthcare", website: null, revenue: null }),
        }),
      );
    });

    it("enforces honeypot and Turnstile verification on /register", async () => {
      const app = await buildApp();
      const hpRes = await app.inject({
        method: "POST", url: "/register",
        headers: { authorization: "Bearer t" },
        payload: { companyName: "ACME", industry: "Tech", revenue: "1M", hp: "bot" },
      });
      expect(hpRes.statusCode).toBe(400);
      expect(hpRes.json().error.code).toBe("BOT_CHECK_FAILED");

      process.env["TURNSTILE_SECRET_KEY"] = "sec_reg";
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: false }) });
      vi.stubGlobal("fetch", fetchMock);
      try {
        const failRes = await app.inject({
          method: "POST", url: "/register",
          headers: { authorization: "Bearer t" },
          payload: { companyName: "ACME", industry: "Tech", revenue: "1M", turnstileToken: "bad" },
        });
        expect(failRes.statusCode).toBe(400);
        expect(failRes.json().error.code).toBe("BOT_CHECK_FAILED");
      } finally {
        vi.unstubAllGlobals();
        delete process.env["TURNSTILE_SECRET_KEY"];
      }
    });
  });
});
