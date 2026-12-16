import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Fastify, { type FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import type * as ActivationModule from "../lib/billing/activation.js";

const { ordersCreate, razorpayCtor, activatePlanMock, sendMailMock } = vi.hoisted(() => ({
  ordersCreate: vi.fn(),
  razorpayCtor: vi.fn(),
  activatePlanMock: vi.fn(),
  sendMailMock: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../lib/mail.js", () => ({ sendMail: sendMailMock }));
vi.mock("../lib/billing/activation.js", async (orig) => ({
  ...(await orig<typeof ActivationModule>()),
  activatePlan: activatePlanMock,
}));

vi.mock("razorpay", () => ({
  default: vi.fn().mockImplementation((opts: unknown) => {
    razorpayCtor(opts);
    return { orders: { create: ordersCreate } };
  }),
}));

const mockPrisma = {
  organization: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  contact: { count: vi.fn().mockResolvedValue(0) },
  message: { count: vi.fn().mockResolvedValue(0) },
  campaign: { count: vi.fn().mockResolvedValue(0) },
  chatbot: { count: vi.fn().mockResolvedValue(0) },
  flow: { count: vi.fn().mockResolvedValue(0) },
  contactCustomField: { count: vi.fn().mockResolvedValue(0) },
  user: { count: vi.fn().mockResolvedValue(0) },
  vendorSetting: { findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]) },
  manualSubscription: { create: vi.fn(), updateMany: vi.fn(), findFirst: vi.fn().mockResolvedValue(null), update: vi.fn(), deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
  transaction: { findMany: vi.fn().mockResolvedValue([]) },
  $transaction: vi.fn().mockResolvedValue([]),
};
const mockAuth = { userId: "u-1", organizationId: "org-1", role: "admin" as const, permissions: {}, teamId: null as string | null, teamRole: null as "lead" | "member" | null };

async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.decorate("prisma", mockPrisma as unknown as PrismaClient);
  app.addHook("onRequest", async (r) => { r.auth = mockAuth; });
  const { billingRouter } = await import("./billing.js");
  await app.register(billingRouter, { prefix: "/v1" });
  return app;
}

async function buildAs(role: string, permissions: Record<string, string> = {}): Promise<FastifyInstance> {
  const a = Fastify({ logger: false });
  a.decorate("prisma", mockPrisma as unknown as PrismaClient);
  a.addHook("onRequest", async (r) => {
    r.auth = { userId: "u-9", organizationId: "org-1", role: role as never, permissions, teamId: null, teamRole: null };
  });
  const { billingRouter } = await import("./billing.js");
  await a.register(billingRouter, { prefix: "/v1" });
  return a;
}

describe("GET /v1/billing/usage", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns usage and limits", async () => {
    mockPrisma.organization.findUnique.mockResolvedValue({ planTier: "starter" });
    mockPrisma.contact.count.mockResolvedValue(100);

    const res = await app.inject({ method: "GET", url: "/v1/billing/usage" });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ data: { plan: string; gates: { contacts: { current: number } } } }>();
    expect(body.data.plan).toBe("starter");
    expect(body.data.gates.contacts.current).toBe(100);
  });
});

describe("GET /v1/billing/plans", () => {
  beforeEach(() => { vi.resetModules(); vi.clearAllMocks(); });
  it("derives prices and names from PLAN_CATALOG", async () => {
    const { PLAN_CATALOG } = await import("../lib/billing/catalog.js");
    const a = await buildAs("admin");
    const res = await a.inject({ method: "GET", url: "/v1/billing/plans" });
    const data = res.json<{ data: Array<{ tier: string; name: string; priceInr: number | null; priceUsd: number | null }> }>().data;
    expect(data.map((p) => p.tier)).toEqual(["starter", "growth", "scale", "enterprise"]);
    for (const tier of ["starter", "growth", "scale"] as const) {
      const p = data.find((x) => x.tier === tier)!;
      expect([p.name, p.priceInr, p.priceUsd]).toEqual([PLAN_CATALOG[tier].name, PLAN_CATALOG[tier].priceInr, PLAN_CATALOG[tier].priceUsd]);
    }
    expect(data[3]).toMatchObject({ tier: "enterprise", name: "Enterprise", priceInr: null, priceUsd: null });
    await a.close();
  });
});

describe("GET /v1/billing/subscriptions", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mockPrisma.organization.findUnique.mockReset().mockResolvedValue({ planTier: "growth" });
    mockPrisma.manualSubscription.findFirst.mockReset().mockResolvedValue(null);
  });

  it("returns planTier and manual subscription without stripe fields", async () => {
    const a = await buildAs("admin");
    const res = await a.inject({ method: "GET", url: "/v1/billing/subscriptions" });
    expect(res.statusCode).toBe(200);
    expect(res.json().data).toEqual({ planTier: "growth", manual: null });
    expect(res.json().data).not.toHaveProperty("stripe");
    await a.close();
  });
});

describe("POST /v1/billing/razorpay/create-order", () => {
  let app: FastifyInstance;
  beforeEach(async () => {
    vi.resetModules(); vi.clearAllMocks();
    mockPrisma.vendorSetting.findMany.mockResolvedValue([]);
    ordersCreate.mockResolvedValue({ id: "order_test123", amount: 99900, currency: "INR" });
    app = await buildApp();
  });
  afterEach(async () => { await app.close(); });

  it("creates an order for the server-side price and ignores the client amount", async () => {
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/create-order",
      payload: { planId: "starter", amount: 1 } });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { orderId: string } }>().data.orderId).toBe("order_test123");
    expect(ordersCreate).toHaveBeenCalledWith(expect.objectContaining({
      amount: 99900, currency: "INR", notes: { planId: "starter", organizationId: "org-1" },
    }));
  });

  it("uses only platform env keys and never reads tenant gateway credentials", async () => {
    const prevId = process.env["RAZORPAY_KEY_ID"], prevSecret = process.env["RAZORPAY_KEY_SECRET"];
    process.env["RAZORPAY_KEY_ID"] = "env_key_id"; process.env["RAZORPAY_KEY_SECRET"] = "env_key_secret";
    mockPrisma.vendorSetting.findMany.mockResolvedValue([{ key: "razorpay_key_id", value: "tenant_id" }, { key: "razorpay_key_secret", value: "tenant_secret" }]);
    try {
      const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/create-order", payload: { planId: "starter" } });
      expect(res.statusCode).toBe(200);
      expect(mockPrisma.vendorSetting.findMany).not.toHaveBeenCalled();
      expect(razorpayCtor).toHaveBeenCalledWith({ key_id: "env_key_id", key_secret: "env_key_secret" });
    } finally {
      if (prevId === undefined) delete process.env["RAZORPAY_KEY_ID"]; else process.env["RAZORPAY_KEY_ID"] = prevId;
      if (prevSecret === undefined) delete process.env["RAZORPAY_KEY_SECRET"]; else process.env["RAZORPAY_KEY_SECRET"] = prevSecret;
    }
  });

  it("rejects unknown and enterprise plans", async () => {
    for (const planId of ["plan-standard", "enterprise", "starter___yearly"]) {
      const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/create-order", payload: { planId } });
      expect(res.statusCode, planId).toBe(400);
    }
    expect(ordersCreate).not.toHaveBeenCalled();
  });
});

describe("removed non-Razorpay routes", () => {
  it("does not expose Stripe, Paystack, PhonePe, YooMoney, or direct UPI QR endpoints", async () => {
    const a = await buildAs("superAdmin");
    const removed: Array<["GET" | "POST", string]> = [
      ["POST", "/v1/billing/checkout"],
      ["POST", "/v1/billing/portal"],
      ["POST", "/v1/billing/cancel"],
      ["POST", "/v1/billing/cancel-now"],
      ["POST", "/v1/billing/switch-plan"],
      ["POST", "/v1/billing/stripe/setup-webhook"],
      ["POST", "/v1/billing/paystack/verify"],
      ["POST", "/v1/billing/phonepe/capture"],
      ["POST", "/v1/billing/yoomoney/checkout"],
      ["GET", "/v1/billing/upi-qr"],
    ];
    for (const [method, url] of removed) {
      const res = await a.inject({ method, url });
      expect(res.statusCode, `${method} ${url}`).toBe(404);
    }
    await a.close();
  });
});

describe("POST /v1/billing/manual/submit-proof", () => {
  let app: FastifyInstance;
  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    mockPrisma.organization.findUnique.mockResolvedValue({ name: "Acme", phone: "+919876543210" });
    app = await buildApp();
  });
  afterEach(async () => { await app.close(); });

  it("creates a pending manual subscription and emails info@conveys.in", async () => {
    mockPrisma.manualSubscription.create.mockResolvedValue({ id: "ms-1", status: "pending" });
    const res = await app.inject({
      method: "POST",
      url: "/v1/billing/manual/submit-proof",
      payload: { planId: "starter", proofUrl: "https://cdn.example.com/proof.jpg", transactionRef: "TXN123" },
    });
    expect(res.statusCode).toBe(201);
    await vi.waitFor(() => {
      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "info@conveys.in",
          subject: expect.stringContaining("[Manual Payment Proof]"),
        }),
      );
    });
  });
});

describe("manual subscription + read RBAC", () => {
  beforeEach(() => { vi.resetModules(); vi.clearAllMocks(); activatePlanMock.mockReset().mockResolvedValue({ duplicate: false }); });

  it("org admin cannot approve or reject a manual subscription", async () => {
    const a = await buildAs("admin");
    expect((await a.inject({ method: "POST", url: "/v1/billing/manual/ms-1/approve" })).statusCode).toBe(403);
    expect((await a.inject({ method: "POST", url: "/v1/billing/manual/ms-1/reject" })).statusCode).toBe(403);
    expect(mockPrisma.manualSubscription.findFirst).not.toHaveBeenCalled();
    expect(activatePlanMock).not.toHaveBeenCalled();
    await a.close();
  });

  it("superAdmin can approve and notifies Conveys", async () => {
    mockPrisma.manualSubscription.findFirst.mockResolvedValueOnce({ id: "ms-1", organizationId: "org-2", planTier: "growth", gateway: "bank_transfer", charges: "2999.00" });
    mockPrisma.organization.findUnique.mockResolvedValue({ name: "Acme" });
    const a = await buildAs("superAdmin");
    const res = await a.inject({ method: "POST", url: "/v1/billing/manual/ms-1/approve" });
    expect(res.statusCode).toBe(200);
    expect(activatePlanMock).toHaveBeenCalledWith(expect.anything(), {
      organizationId: "org-2", planTier: "growth", source: "manual_approval", gateway: "bank_transfer",
      referenceId: "manual:ms-1", manualSubscriptionId: "ms-1", amountMinor: 299900,
    });
    await vi.waitFor(() => {
      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "info@conveys.in",
          subject: expect.stringContaining("[Manual Subscription Approved]"),
        }),
      );
    });
    await a.close();
  });

  it("agent cannot submit proof, cancel request, or read subscriptions/transactions", async () => {
    const a = await buildAs("agent");
    for (const [method, url] of [
      ["POST", "/v1/billing/manual/submit-proof"],
      ["DELETE", "/v1/billing/manual/cancel-request"],
      ["GET", "/v1/billing/subscriptions"],
      ["GET", "/v1/billing/transactions"],
      ["POST", "/v1/billing/razorpay/create-order"],
    ] as const) {
      const res = await a.inject({
        method,
        url,
        payload: method === "POST"
          ? (url.includes("razorpay") ? { planId: "starter" } : { planId: "starter", proofUrl: "https://x/y", transactionRef: "T1" })
          : undefined,
      });
      expect(res.statusCode, `${method} ${url}`).toBe(403);
    }
    await a.close();
  });

  it("submit-proof rejects unknown plan tiers", async () => {
    const a = await buildAs("admin");
    const res = await a.inject({
      method: "POST",
      url: "/v1/billing/manual/submit-proof",
      payload: { planId: "plan-standard", proofUrl: "https://x/y", transactionRef: "T2" },
    });
    expect(res.statusCode).toBe(400);
    await a.close();
  });
});

describe("billing string hygiene", () => {
  it("has no TrustCRM or non-Razorpay gateway text left", async () => {
    const { readFileSync } = await import("fs");
    const src = readFileSync(new URL("./billing.ts", import.meta.url), "utf8");
    expect(src).not.toMatch(/TrustCRM|stripe|paystack|phonepe|yoomoney/i);
  });
});
