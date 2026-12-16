import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Fastify, { type FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";

const { mockSendMail } = vi.hoisted(() => ({ mockSendMail: vi.fn().mockResolvedValue(undefined) }));
vi.mock("../lib/mail.js", () => ({ sendMail: mockSendMail }));

vi.mock("../lib/whatsapp.js", () => ({
  getBusinessProfile: vi.fn().mockResolvedValue({ about: "Test business", address: "Mumbai" }),
  updateBusinessProfile: vi.fn().mockResolvedValue({ success: true }),
  getDisplayName: vi.fn().mockResolvedValue({ display_name: "TrustCRM Demo" }),
  updateDisplayName: vi.fn().mockResolvedValue({ success: true }),
  syncPhoneNumbers: vi.fn().mockResolvedValue([{ id: "pn-1", display_phone_number: "+919000000001" }]),
  getHealthStatus: vi.fn().mockResolvedValue({ status: "connected" }),
  registerPhoneNumber: vi.fn().mockResolvedValue({ success: true, dataLocalizationRegion: "IN" }),
  setTwoStepVerification: vi.fn().mockResolvedValue({ success: true }),
  syncAllMetaData: vi.fn().mockResolvedValue(undefined),
  getLocalStorageConfig: vi.fn().mockResolvedValue({ status: "IN_COUNTRY_STORAGE_ENABLED", region: "IN", phoneStatus: "CONNECTED", platformType: "CLOUD_API", hasStoredPin: true }),
  configureLocalStorage: vi.fn().mockResolvedValue({ status: "IN_COUNTRY_STORAGE_ENABLED", region: "IN" }),
  resolveDefaultDataLocalizationRegion: vi.fn().mockReturnValue("IN"),
  requestMarketingMessagesOnboarding: vi.fn().mockResolvedValue({ onboardingStatus: "ONBOARDED", requested: false, enabled: true }),
}));

const mockPrisma = {
  vendorSetting: { upsert: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
  organization: { update: vi.fn(), findUnique: vi.fn() },
};

const mockAuth = { userId: "user-1", organizationId: "org-1", role: "admin" as const, permissions: {}, teamId: null as string | null, teamRole: null as "lead" | "member" | null };

async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.decorate("prisma", mockPrisma as unknown as PrismaClient);
  app.addHook("onRequest", async (req) => { req.auth = mockAuth; });
  const { whatsappAccountRouter } = await import("./whatsapp-account.js");
  await app.register(whatsappAccountRouter, { prefix: "/v1" });
  return app;
}

describe("GET /v1/whatsapp-account/health-status", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns health status from WhatsApp API", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/whatsapp-account/health-status" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { status: string } }>().data.status).toBe("connected");
  });
});

describe("GET /v1/whatsapp-account/business-profile", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns business profile", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/whatsapp-account/business-profile" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { about: string } }>().data.about).toBe("Test business");
  });
});

describe("POST /v1/whatsapp-account/sync-phone-numbers", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns synced phone numbers list", async () => {
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    const res = await app.inject({ method: "POST", url: "/v1/whatsapp-account/sync-phone-numbers" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: unknown[] }>().data).toHaveLength(1);
  });
});

describe("POST /v1/whatsapp-account/connect", () => {
  let app: FastifyInstance;

  function setupFetch(opts: {
    tokenOk?: boolean;
    wabaIdFromDebugToken?: string;
    wabaIdFromBusiness?: string;
    phones?: { id: string; display_phone_number: string }[];
  } = {}): void {
    const {
      tokenOk = true,
      wabaIdFromDebugToken = "waba-1",
      wabaIdFromBusiness = "",
      phones = [{ id: "pn-1", display_phone_number: "+919000000001" }],
    } = opts;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const u = url.toString();

      if (u.includes("oauth/access_token")) {
        if (!tokenOk) return new Response(JSON.stringify({ error: { message: "bad code" } }), { status: 400 });
        return new Response(JSON.stringify({ access_token: "tok-1" }), { status: 200 });
      }

      // businessId direct WABA lookup: /{businessId}/whatsapp_business_accounts
      if (u.includes("/biz-1/whatsapp_business_accounts")) {
        const wabaId = wabaIdFromBusiness || wabaIdFromDebugToken;
        return new Response(JSON.stringify({ data: wabaId ? [{ id: wabaId }] : [] }), { status: 200 });
      }

      if (u.includes("debug_token")) {
        return new Response(
          JSON.stringify({
            data: {
              granular_scopes: wabaIdFromDebugToken
                ? [
                    { scope: "whatsapp_business_messaging", target_ids: [wabaIdFromDebugToken] },
                    { scope: "business_management", target_ids: ["biz-debug"] },
                  ]
                : [],
            },
          }),
          { status: 200 },
        );
      }

      if (/\/waba-\d+\?fields=name/.test(u)) {
        return new Response(JSON.stringify({ name: "Test WABA" }), { status: 200 });
      }

      if (u.includes("/phone_numbers")) {
        return new Response(JSON.stringify({ data: phones }), { status: 200 });
      }

      if (u.includes("/pn-1?fields=display_phone_number")) {
        return new Response(JSON.stringify({ display_phone_number: "+919000000001" }), { status: 200 });
      }

      // WhatsApp webhook subscription
      if (/\/waba-\d+\/subscribed_apps/.test(u)) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }

      // Facebook Page webhook subscription
      if (/\/page-\d+\/subscribed_apps/.test(u)) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }

      if (u.includes("smb_app_data")) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }

      return new Response(JSON.stringify({}), { status: 200 });
    });
  }

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env["META_APP_ID"] = "test-app-id";
    process.env["META_APP_SECRET"] = "test-app-secret";
    app = await buildApp();
  });
  afterEach(async () => { await app.close(); });

  it("returns 400 when code is missing", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: {},
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toBe("MISSING_CODE");
  });

  it("returns 400 when token exchange fails", async () => {
    setupFetch({ tokenOk: false });
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "bad-code", wabaId: "waba-1" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toBe("TOKEN_EXCHANGE_FAILED");
  });

  it("returns 400 NO_WABA when wabaId absent and debug_token returns none", async () => {
    setupFetch({ wabaIdFromDebugToken: "" });
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toBe("NO_WABA");
  });

  it("happy path: saves to Organization and VendorSettings", async () => {
    setupFetch({});
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc", wabaId: "waba-1" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { wabaId: string } }>().data.wabaId).toBe("waba-1");
    expect(mockPrisma.organization.update).toHaveBeenCalledTimes(1);
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalled();
  });

  it("isSMB=true triggers smb_app_data call", async () => {
    setupFetch({});
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc", wabaId: "waba-1", isSMB: true },
    });
    const fetchSpy = vi.mocked(globalThis.fetch);
    const smbCall = fetchSpy.mock.calls.find(([url]) => url.toString().includes("smb_app_data"));
    expect(smbCall).toBeDefined();
  });

  it("flow=onboarding with phoneNumberId sets onboardingStep=done", async () => {
    setupFetch({});
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc", wabaId: "waba-1", phoneNumberId: "pn-1", flow: "onboarding" },
    });
    expect(mockPrisma.organization.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ onboardingStep: "done" }) })
    );
  });

  it("flow=onboarding without phoneNumberId sets onboardingStep=provision_number", async () => {
    setupFetch({ phones: [] });
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc", wabaId: "waba-1", flow: "onboarding" },
    });
    expect(mockPrisma.organization.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ onboardingStep: "provision_number" }) })
    );
  });

  it("flow=reconnect does not update onboardingStep", async () => {
    setupFetch({});
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc", wabaId: "waba-1", flow: "reconnect" },
    });
    const updateCall = mockPrisma.organization.update.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(updateCall?.data).not.toHaveProperty("onboardingStep");
  });

  it("uses businessId as primary WABA lookup when provided", async () => {
    setupFetch({ wabaIdFromBusiness: "waba-from-biz" });
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc", businessId: "biz-1" },
    });
    expect(res.statusCode).toBe(200);
    const fetchSpy = vi.mocked(globalThis.fetch);
    const bizCall = fetchSpy.mock.calls.find(([url]) => url.toString().includes("/biz-1/whatsapp_business_accounts"));
    expect(bizCall).toBeDefined();
    // debug_token should NOT have been called since businessId resolved first
    const debugCall = fetchSpy.mock.calls.find(([url]) => url.toString().includes("debug_token"));
    expect(debugCall).toBeUndefined();
  });

  it("subscribes Facebook Page webhook when pageIds provided", async () => {
    setupFetch({});
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc", wabaId: "waba-1", pageIds: ["page-1", "page-2"] },
    });
    const fetchSpy = vi.mocked(globalThis.fetch);
    const pageCalls = fetchSpy.mock.calls.filter(([url]) =>
      /\/page-\d+\/subscribed_apps/.test(url.toString()),
    );
    expect(pageCalls).toHaveLength(2);
  });

  it("persists facebookPageId and instagramAccountId to Organization", async () => {
    setupFetch({});
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: {
        code: "abc",
        wabaId: "waba-1",
        businessId: "biz-1",
        pageIds: ["page-1"],
        instagramAccountIds: ["ig-1"],
      },
    });
    expect(mockPrisma.organization.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          facebookPageId: "page-1",
          instagramAccountId: "ig-1",
          metaBusinessId: "biz-1",
        }),
      }),
    );
  });

  it("returns facebookPageIds and instagramAccountIds in response", async () => {
    setupFetch({});
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: {
        code: "abc",
        wabaId: "waba-1",
        pageIds: ["page-1"],
        instagramAccountIds: ["ig-1"],
      },
    });
    const body = res.json<{ data: { facebookPageIds: string[]; instagramAccountIds: string[] } }>();
    expect(body.data.facebookPageIds).toEqual(["page-1"]);
    expect(body.data.instagramAccountIds).toEqual(["ig-1"]);
  });

  it("upgrades short-lived Embedded Signup tokens via fb_exchange_token before saving", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const u = url.toString();
      if (u.includes("grant_type=fb_exchange_token")) {
        return new Response(JSON.stringify({ access_token: "long-tok-60d", expires_in: 5_184_000 }), { status: 200 });
      }
      if (u.includes("oauth/access_token")) {
        return new Response(JSON.stringify({ access_token: "short-tok-1h", expires_in: 3600 }), { status: 200 });
      }
      if (u.includes("/waba-1?fields=name")) return new Response(JSON.stringify({ name: "Test WABA" }), { status: 200 });
      if (u.includes("/phone_numbers")) return new Response(JSON.stringify({ data: [] }), { status: 200 });
      return new Response(JSON.stringify({}), { status: 200 });
    });
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});

    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect",
      payload: { code: "abc", wabaId: "waba-1" },
    });
    expect(res.statusCode).toBe(200);
    expect(mockPrisma.organization.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ wabaAccessToken: "long-tok-60d" }),
      }),
    );
  });
});

describe("settings_whatsapp sub gate", () => {
  const subMockPrisma = {
    vendorSetting: { upsert: vi.fn(), findFirst: vi.fn() },
    organization: { update: vi.fn(), findUnique: vi.fn() },
  };

  async function buildAppAs(permissions: Record<string, string>, role = "agent"): Promise<FastifyInstance> {
    const app = Fastify({ logger: false });
    app.decorate("prisma", subMockPrisma as unknown as PrismaClient);
    app.addHook("onRequest", async (r) => {
      r.auth = { userId: "u-9", organizationId: "org-1", role: role as typeof mockAuth.role, permissions, teamId: null, teamRole: null };
    });
    const { whatsappAccountRouter } = await import("./whatsapp-account.js");
    await app.register(whatsappAccountRouter, { prefix: "/v1" });
    return app;
  }

  beforeEach(() => { vi.resetModules(); vi.clearAllMocks(); });

  it("blocks connect-webhook when settings_whatsapp sub is off (settings_access parent on)", async () => {
    const app = await buildAppAs({ settings_access: "allow" }); // settings_whatsapp sub off
    const res = await app.inject({ method: "POST", url: "/v1/whatsapp-account/connect-webhook" });
    expect(res.statusCode).toBe(403);
    await app.close();
  });

  it.each([
    ["GET", "/v1/whatsapp-account/health-status"],
    ["POST", "/v1/whatsapp-account/connect"],
    ["PUT", "/v1/whatsapp-account/business-profile"],
    ["PUT", "/v1/whatsapp-account/display-name"],
    ["POST", "/v1/whatsapp-account/sync-all"],
    ["POST", "/v1/whatsapp-account/verification-upload"],
  ])("manager defaults (no settings_whatsapp) get 403 on %s %s", async (method, url) => {
    const { defaultsForRole } = await import("../lib/default-role-permissions.js");
    const app = await buildAppAs(defaultsForRole("manager"), "manager");
    const res = await app.inject({ method: method as "GET", url, payload: {} });
    expect(res.statusCode).toBe(403);
    await app.close();
  });

  it.each([
    ["GET", "/v1/whatsapp-account/health-status"],
    ["POST", "/v1/whatsapp-account/connect-webhook"],
    ["POST", "/v1/whatsapp-account/disconnect-account"],
  ])("whatsappAdmin passes the gate on %s %s", async (method, url) => {
    subMockPrisma.organization.findUnique.mockResolvedValue(null);
    const { defaultsForRole } = await import("../lib/default-role-permissions.js");
    const app = await buildAppAs(defaultsForRole("whatsappAdmin"), "whatsappAdmin");
    const res = await app.inject({ method: method as "GET", url });
    expect(res.statusCode).not.toBe(403);
    await app.close();
  });

  it("admin bypasses settings_whatsapp sub gate", async () => {
    subMockPrisma.organization.findUnique.mockResolvedValue(null);
    const app = await buildAppAs({}, "admin");
    const res = await app.inject({ method: "POST", url: "/v1/whatsapp-account/connect-webhook" });
    expect(res.statusCode).toBe(200);
    await app.close();
  });
});

describe("India Local Storage removed for tenants & MM Lite endpoints", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("tenant /v1/whatsapp-account/local-storage GET and POST endpoints are removed", async () => {
    const getRes = await app.inject({ method: "GET", url: "/v1/whatsapp-account/local-storage" });
    const postRes = await app.inject({ method: "POST", url: "/v1/whatsapp-account/local-storage", payload: { region: "SG" } });
    expect(getRes.statusCode).toBe(404);
    expect(postRes.statusCode).toBe(404);
  });

  it("POST /v1/whatsapp-account/register-phone ignores user region override", async () => {
    const { registerPhoneNumber } = await import("../lib/whatsapp.js");
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/register-phone",
      payload: { phoneNumber: "+919000000001", pinCode: "123456", region: "SG" },
    });
    expect(res.statusCode).toBe(200);
    expect(registerPhoneNumber).toHaveBeenCalledWith("org-1", "+919000000001", "123456");
  });

  it("POST /v1/whatsapp-account/marketing-messages/onboard returns onboarding status", async () => {
    const res = await app.inject({ method: "POST", url: "/v1/whatsapp-account/marketing-messages/onboard" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { enabled: boolean; onboardingStatus: string } }>().data).toMatchObject({
      enabled: true,
      onboardingStatus: "ONBOARDED",
    });
  });

  it("PUT /v1/whatsapp-account/two-step-verification forwards pinCode and handles errors with 400", async () => {
    const { setTwoStepVerification } = await import("../lib/whatsapp.js");
    const okRes = await app.inject({
      method: "PUT",
      url: "/v1/whatsapp-account/two-step-verification",
      payload: { pinCode: "123456" },
    });
    expect(okRes.statusCode).toBe(200);
    expect(setTwoStepVerification).toHaveBeenCalledWith("org-1", "123456");

    vi.mocked(setTwoStepVerification).mockRejectedValueOnce(new Error("Two-step verification PIN must be a 6-digit number"));
    const badRes = await app.inject({
      method: "PUT",
      url: "/v1/whatsapp-account/two-step-verification",
      payload: { pinCode: "12" },
    });
    expect(badRes.statusCode).toBe(400);
    expect(badRes.json<{ error: { code: string } }>().error.code).toBe("TWO_STEP_PIN_FAILED");
  });
});

describe("Onboarding abort telemetry & assisted setup routes", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("POST /v1/whatsapp-account/connect-abort stores last abort step in vendorSetting and emails Conveys", async () => {
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/connect-abort",
      payload: { reason: "cancel", step: "WHATSAPP_BUSINESS_APP_ONBOARDING_QR_CODE", isSMB: true, flow: "onboarding" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-1", key: "last_connect_abort" } },
      }),
    );
    await vi.waitFor(() => {
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "info@conveys.in",
          subject: expect.stringContaining("[WhatsApp Connect Aborted]"),
        }),
      );
    });
  });

  it("POST /v1/whatsapp-account/disconnect-account clears settings and notifies Conveys", async () => {
    mockPrisma.vendorSetting.findMany.mockResolvedValue([
      { key: "whatsapp_business_account_id", value: "waba-1" },
      { key: "current_phone_number_number", value: "+919000000001" },
    ]);
    mockPrisma.vendorSetting.deleteMany.mockResolvedValue({ count: 2 });
    mockPrisma.organization.findUnique.mockResolvedValue({ name: "Acme", phone: "+919000000001", whatsappBusinessAccountId: "waba-1", phoneNumberId: "pn-1", wabaAccessToken: "tok" });
    mockPrisma.organization.update.mockResolvedValue({});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }));
    const res = await app.inject({ method: "POST", url: "/v1/whatsapp-account/disconnect-account" });
    expect(res.statusCode).toBe(200);
    await vi.waitFor(() => {
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "info@conveys.in",
          subject: expect.stringContaining("[WhatsApp Disconnected]"),
        }),
      );
    });
  });

  it("POST /v1/whatsapp-account/assisted-setup persists request and emails onboarding alert", async () => {
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    mockPrisma.vendorSetting.findFirst.mockResolvedValue({ value: "https://cdn.example.com/gst.pdf" });
    const res = await app.inject({
      method: "POST",
      url: "/v1/whatsapp-account/assisted-setup",
      payload: { phone: "+919876543210", note: "Popup closed at QR step", mode: "wa_business_app" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-1", key: "assisted_setup_request" } },
      }),
    );
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(mockSendMail.mock.calls[0]![0]).toMatchObject({
      subject: expect.stringContaining("[Assisted Setup Request]"),
    });
  });
});
