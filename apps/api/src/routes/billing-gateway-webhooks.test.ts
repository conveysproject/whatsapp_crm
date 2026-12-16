import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Fastify, { type FastifyInstance } from "fastify";
import { createHmac } from "crypto";
import type { PrismaClient } from "@prisma/client";
import type * as ActivationModule from "../lib/billing/activation.js";

const { activatePlanMock, markPaidMock, sendMailMock } = vi.hoisted(() => ({
  activatePlanMock: vi.fn(),
  markPaidMock: vi.fn(),
  sendMailMock: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../lib/mail.js", () => ({ sendMail: sendMailMock }));
vi.mock("../lib/billing/statement-payment.js", () => ({ markStatementPaid: markPaidMock }));
vi.mock("../lib/billing/activation.js", async (orig) => ({
  ...(await orig<typeof ActivationModule>()),
  activatePlan: activatePlanMock,
}));

const mockPrisma = {
  organization: { findUnique: vi.fn().mockResolvedValue({ name: "Acme", settings: {} }), update: vi.fn() },
  vendorSetting: { findMany: vi.fn().mockResolvedValue([]) },
  manualSubscription: { findFirst: vi.fn().mockResolvedValue(null), updateMany: vi.fn(), update: vi.fn() },
  $transaction: vi.fn().mockResolvedValue([]),
};

async function build(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.decorate("prisma", mockPrisma as unknown as PrismaClient);
  const { billingGatewayWebhooksRouter } = await import("./billing-gateway-webhooks.js");
  await app.register(billingGatewayWebhooksRouter, { prefix: "/v1" });
  return app;
}

const rzpBody = (amount: number, currency = "INR", planId = "starter") => JSON.stringify({
  event: "payment.captured",
  payload: { payment: { entity: { id: "pay_1", amount, currency, notes: { organizationId: "org-1", planId } } } },
});
const sign = (secret: string, raw: string) => createHmac("sha256", secret).update(raw).digest("hex");

function expectNothingActivated(): void {
  expect(activatePlanMock).not.toHaveBeenCalled();
  expect(mockPrisma.manualSubscription.update).not.toHaveBeenCalled();
  expect(mockPrisma.manualSubscription.updateMany).not.toHaveBeenCalled();
  expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  mockPrisma.manualSubscription.findFirst.mockReset().mockResolvedValue(null);
}
const seedPendingManualSub = () => mockPrisma.manualSubscription.findFirst.mockResolvedValue({ id: "sub-9", organizationId: "org-1", planTier: "scale" });

function setEnv(name: string, value: string): () => void {
  const prev = process.env[name];
  process.env[name] = value;
  return () => { if (prev === undefined) delete process.env[name]; else process.env[name] = prev; };
}

describe("razorpay webhook: usage statement payment links", () => {
  let app: FastifyInstance;
  let restore: () => void;
  beforeEach(async () => {
    vi.resetModules(); vi.clearAllMocks();
    markPaidMock.mockReset().mockResolvedValue("paid");
    activatePlanMock.mockReset();
    mockPrisma.organization.findUnique.mockResolvedValue({ name: "Acme", phone: "+919876543210" });
    restore = setEnv("RAZORPAY_WEBHOOK_SECRET", "rzp_secret");
    app = await build();
  });
  afterEach(async () => { await app.close(); restore(); });
  const body = (extra: Record<string, unknown> = {}) => JSON.stringify({
    event: "payment_link.paid",
    payload: {
      payment: { entity: { id: "pay_1", amount: 50000, currency: "INR" } },
      payment_link: { entity: { id: "plink_1", reference_id: "s1", amount_paid: 50000, currency: "INR", notes: { statementId: "s1", organizationId: "org-1", kind: "usage_statement" }, ...extra } },
    },
  });
  const send = (raw: string, secret = "rzp_secret") =>
    app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign(secret, raw) }, payload: raw });

  it("marks the statement paid, emails Conveys, and never activates a plan", async () => {
    expect((await send(body())).statusCode).toBe(200);
    expect(markPaidMock).toHaveBeenCalledWith(expect.anything(), { statementId: "s1", provider: "razorpay", linkRef: "plink_1", paymentId: "pay_1", currency: "INR", amountMinor: 50000 });
    expect(activatePlanMock).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(sendMailMock).toHaveBeenCalledWith(expect.objectContaining({ to: "info@conveys.in", subject: expect.stringContaining("[Payment Received]") }));
    });
  });

  it("emails Conveys when a statement payment is rejected", async () => {
    markPaidMock.mockResolvedValueOnce("rejected");
    expect((await send(body())).statusCode).toBe(200);
    await vi.waitFor(() => {
      expect(sendMailMock).toHaveBeenCalledWith(expect.objectContaining({ to: "info@conveys.in", subject: expect.stringContaining("[Razorpay Review]") }));
    });
  });

  it("rejects a bad signature before touching any statement", async () => {
    expect((await send(body(), "wrong")).statusCode).toBe(400);
    expect(markPaidMock).not.toHaveBeenCalled();
  });

  it("ignores an event with no statement id or link id and still answers 200", async () => {
    expect((await send(JSON.stringify({ event: "payment_link.paid", payload: { payment_link: { entity: { amount_paid: 1 } } } }))).statusCode).toBe(200);
    expect(markPaidMock).not.toHaveBeenCalled();
  });
});

describe("razorpay webhook", () => {
  let app: FastifyInstance;
  let restore: () => void;
  beforeEach(async () => {
    vi.resetModules(); vi.clearAllMocks();
    activatePlanMock.mockReset().mockResolvedValue({ duplicate: false });
    mockPrisma.vendorSetting.findMany.mockResolvedValue([]);
    mockPrisma.organization.findUnique.mockResolvedValue({ name: "Acme", phone: "+919876543210" });
    restore = setEnv("RAZORPAY_WEBHOOK_SECRET", "rzp_secret");
    app = await build();
  });
  afterEach(async () => { await app.close(); restore(); });

  it("rejects a missing or bad signature", async () => {
    expect((await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json" }, payload: rzpBody(99900) })).statusCode).toBe(400);
    expect((await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": "deadbeef" }, payload: rzpBody(99900) })).statusCode).toBe(400);
    expect(activatePlanMock).not.toHaveBeenCalled();
  });

  it("activates the plan for a correct signature and notifies Conveys", async () => {
    const raw = rzpBody(99900);
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(res.statusCode).toBe(200);
    expect(activatePlanMock).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      organizationId: "org-1", planTier: "starter", source: "razorpay", gateway: "razorpay",
      referenceId: "razorpay:pay_1", gatewayTransactionId: "pay_1", amountMinor: 99900, currency: "INR",
    }));
    await vi.waitFor(() => {
      expect(sendMailMock).toHaveBeenCalledWith(expect.objectContaining({ to: "info@conveys.in", subject: expect.stringContaining("[Plan Payment]") }));
    });
  });

  it("alerts Conveys on payment.failed", async () => {
    const raw = JSON.stringify({
      event: "payment.failed",
      payload: {
        payment: {
          entity: {
            id: "pay_fail_1",
            amount: 99900,
            currency: "INR",
            error_code: "BAD_REQUEST_ERROR",
            error_reason: "payment_failed",
            error_description: "Insufficient funds",
            notes: { organizationId: "org-1", planId: "starter" },
          },
        },
      },
    });
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(res.statusCode).toBe(200);
    await vi.waitFor(() => {
      expect(sendMailMock).toHaveBeenCalledWith(expect.objectContaining({ to: "info@conveys.in", subject: expect.stringContaining("[Payment Failed]") }));
    });
  });

  it("verifies on raw bytes even when whitespace differs from JSON.stringify", async () => {
    const raw = rzpBody(99900).replace(/,/g, ", ");
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(res.statusCode).toBe(200);
  });

  it("does NOT activate an underpaid order and alerts Conveys for manual review", async () => {
    const raw = rzpBody(100, "INR", "scale");
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(res.statusCode).toBe(200);
    expect(activatePlanMock).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(sendMailMock).toHaveBeenCalledWith(expect.objectContaining({ to: "info@conveys.in", subject: expect.stringContaining("[Razorpay Review]") }));
    });
  });

  it("never activates a manual subscription from a signed payload carrying manualSubId", async () => {
    const raw = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { amount: 1, currency: "INR", notes: { organizationId: "org-1", manualSubId: "sub-9" } } } },
    });
    seedPendingManualSub();
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(res.statusCode).toBe(200);
    expectNothingActivated();
  });

  it("returns 200 and warns when the org does not exist (P2003)", async () => {
    activatePlanMock.mockRejectedValueOnce({ code: "P2003" });
    const warn = vi.spyOn(app.log, "warn");
    const raw = rzpBody(99900);
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(res.statusCode).toBe(200);
    expect(warn).toHaveBeenCalled();
  });

  it("returns 200 for a duplicate delivery without re-emailing", async () => {
    activatePlanMock.mockResolvedValue({ duplicate: true });
    const raw = rzpBody(99900);
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(res.statusCode).toBe(200);
    await new Promise((r) => setTimeout(r, 20));
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it("returns 500 for any other activation error so the gateway retries", async () => {
    activatePlanMock.mockRejectedValueOnce(new Error("db down"));
    const raw = rzpBody(99900);
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(res.statusCode).toBe(500);
  });

  it("ignores a tenant-set webhook secret and never reads vendor settings", async () => {
    mockPrisma.vendorSetting.findMany.mockResolvedValue([{ key: "razorpay_webhook_secret", value: "tenant_known" }]);
    const raw = rzpBody(99900);
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("tenant_known", raw) }, payload: raw });
    expect(res.statusCode).toBe(400);
    expect(activatePlanMock).not.toHaveBeenCalled();
    expect(mockPrisma.vendorSetting.findMany).not.toHaveBeenCalled();
  });

  it("does not read vendor settings before/after a valid verification either", async () => {
    const raw = rzpBody(99900);
    await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("rzp_secret", raw) }, payload: raw });
    expect(mockPrisma.vendorSetting.findMany).not.toHaveBeenCalled();
  });

  it("rejects when the env secret is unset", async () => {
    delete process.env["RAZORPAY_WEBHOOK_SECRET"];
    const raw = rzpBody(99900);
    const res = await app.inject({ method: "POST", url: "/v1/billing/razorpay/webhook", headers: { "content-type": "application/json", "x-razorpay-signature": sign("", raw) }, payload: raw });
    expect(res.statusCode).toBe(400);
    expect(activatePlanMock).not.toHaveBeenCalled();
  });

  it("does not expose paystack or yoomoney webhooks", async () => {
    expect((await app.inject({ method: "POST", url: "/v1/billing/paystack/webhook", payload: "{}" })).statusCode).toBe(404);
    expect((await app.inject({ method: "POST", url: "/v1/billing/yoomoney/webhook", payload: "{}" })).statusCode).toBe(404);
  });
});
