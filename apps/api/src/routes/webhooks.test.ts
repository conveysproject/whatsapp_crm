import { clearCountRulesCache } from "../lib/billing/count-rules.js";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Fastify, { type FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";

vi.mock("../lib/queue.js", () => ({
  inboundMessageQueue: { add: vi.fn().mockResolvedValue(undefined) },
}));

vi.mock("../lib/public-api/callbacks.js", () => ({
  forwardMetaStatusToApiClient: vi.fn().mockResolvedValue(undefined),
}));

const io = vi.hoisted(() => ({ to: vi.fn(), emit: vi.fn() }));
const mockSendMail = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("../lib/io-ref.js", () => ({ getIo: () => ({ to: io.to }) }));
vi.mock("../lib/mail.js", () => ({ sendMail: mockSendMail }));

vi.mock("../lib/whatsapp.js", () => ({
  verifyWebhookSignature: vi.fn().mockReturnValue(true),
  sendTextMessage: vi.fn(),
}));

const mockPrisma = {
  organization: { findFirst: vi.fn() },
  conversation: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  message: { create: vi.fn(), findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  billableMessageEvent: { createMany: vi.fn() },
  billingCountRule: { findMany: vi.fn().mockResolvedValue([]) },
  campaignRecipient: { findFirst: vi.fn().mockResolvedValue(null), update: vi.fn(), updateMany: vi.fn() },
  contact: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
  inboundMessageDump: { create: vi.fn().mockResolvedValue(undefined) },
};

async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.decorate("prisma", mockPrisma as unknown as PrismaClient);
  const { webhooksRouter } = await import("./webhooks.js");
  await app.register(webhooksRouter, { prefix: "/v1" });
  return app;
}

describe("GET /v1/webhooks/whatsapp", () => {
  let app: FastifyInstance;
  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    app = await buildApp();
  });
  afterEach(async () => { await app.close(); });

  it("returns challenge when verify_token matches", async () => {
    process.env["WA_VERIFY_TOKEN"] = "trustcrm_verify_2026";
    const res = await app.inject({
      method: "GET",
      url: "/v1/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=trustcrm_verify_2026&hub.challenge=testchallenge",
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toBe("testchallenge");
  });

  it("returns 403 on wrong token", async () => {
    process.env["WA_VERIFY_TOKEN"] = "trustcrm_verify_2026";
    const res = await app.inject({
      method: "GET",
      url: "/v1/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=abc",
    });
    expect(res.statusCode).toBe(403);
  });
});

describe("POST /v1/webhooks/whatsapp", () => {
  let app: FastifyInstance;
  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    app = await buildApp();
    mockPrisma.organization.findFirst.mockResolvedValue({ id: "org-1" });
  });
  afterEach(async () => { await app.close(); });

  it("enqueues message job and returns 200", async () => {
    const { inboundMessageQueue } = await import("../lib/queue.js");
    const payload = {
      object: "whatsapp_business_account",
      entry: [{
        id: "entry-1",
        changes: [{
          field: "messages",
          value: {
            messaging_product: "whatsapp",
            metadata: { phone_number_id: "12345" },
            messages: [{
              id: "wamid.abc",
              from: "+919876543210",
              timestamp: "1714180800",
              type: "text",
              text: { body: "Hello WBMSG" },
            }],
          },
        }],
      }],
    };

    const res = await app.inject({
      method: "POST",
      url: "/v1/webhooks/whatsapp",
      headers: { "x-hub-signature-256": "sha256=mocked" },
      payload,
    });

    expect(res.statusCode).toBe(200);
    expect(inboundMessageQueue.add).toHaveBeenCalledWith(
      "inbound",
      expect.objectContaining({
        organizationId: "org-1",
        whatsappContactPhone: "+919876543210",
        body: "Hello WBMSG",
        whatsappMessageId: "wamid.abc",
      }),
      expect.objectContaining({ jobId: "wamsg-wamid.abc" })
    );
  });

  async function postMessage(message: Record<string, unknown>): Promise<void> {
    const res = await app.inject({
      method: "POST",
      url: "/v1/webhooks/whatsapp",
      headers: { "x-hub-signature-256": "sha256=mocked" },
      payload: {
        object: "whatsapp_business_account",
        entry: [{ id: "entry-1", changes: [{ field: "messages", value: {
          messaging_product: "whatsapp",
          metadata: { phone_number_id: "12345" },
          messages: [{ id: "wamid.btn", from: "+919876543210", timestamp: "1714180800", ...message }],
        } }] }],
      },
    });
    expect(res.statusCode).toBe(200);
  }

  it("a template quick-reply tap (type 'button') is queued as an interactive button reply", async () => {
    const { inboundMessageQueue } = await import("../lib/queue.js");
    await postMessage({ type: "button", button: { text: "Send pricing", payload: "PRICING" } });
    expect(inboundMessageQueue.add).toHaveBeenCalledWith(
      "inbound",
      expect.objectContaining({
        contentType: "interactive",
        body: "Send pricing",
        richContent: { button_reply: { id: "PRICING", title: "Send pricing" } },
      }),
      expect.objectContaining({ jobId: "wamsg-wamid.btn" })
    );
  });

  it("a template button tap without a payload uses the label as the reply id", async () => {
    const { inboundMessageQueue } = await import("../lib/queue.js");
    await postMessage({ type: "button", button: { text: "Not now" } });
    expect(inboundMessageQueue.add).toHaveBeenCalledWith(
      "inbound",
      expect.objectContaining({
        contentType: "interactive",
        body: "Not now",
        richContent: { button_reply: { id: "Not now", title: "Not now" } },
      }),
      expect.anything()
    );
  });

  it("the raw template button tap is still dumped with Meta's original type", async () => {
    await postMessage({ type: "button", button: { text: "Send pricing", payload: "PRICING" } });
    expect(mockPrisma.inboundMessageDump.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ contentType: "button", body: "Send pricing" }) })
    );
  });

  it("an interactive button reply keeps its existing shape", async () => {
    const { inboundMessageQueue } = await import("../lib/queue.js");
    await postMessage({ type: "interactive", interactive: { type: "button_reply", button_reply: { id: "b1", title: "Yes" } } });
    expect(inboundMessageQueue.add).toHaveBeenCalledWith(
      "inbound",
      expect.objectContaining({
        contentType: "interactive",
        body: "Yes",
        richContent: { button_reply: { id: "b1", title: "Yes" } },
      }),
      expect.anything()
    );
  });

  it("returns 400 for unknown object type", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/v1/webhooks/whatsapp",
      headers: { "x-hub-signature-256": "sha256=mocked" },
      payload: { object: "unknown", entry: [] },
    });
    expect(res.statusCode).toBe(400);
  });
});

describe("POST /v1/webhooks/whatsapp: template status events", () => {
  let app: FastifyInstance;
  const tplMock = { updateMany: vi.fn().mockResolvedValue({ count: 1 }) };
  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    (mockPrisma as unknown as Record<string, unknown>)["template"] = tplMock;
    app = await buildApp();
  });
  afterEach(async () => { await app.close(); });
  const send = (event: string) => app.inject({
    method: "POST", url: "/v1/webhooks/whatsapp", headers: { "x-hub-signature-256": "sha256=mocked" },
    payload: { object: "whatsapp_business_account", entry: [{ id: "e1", changes: [{ field: "message_template_status_update", value: { message_template_id: "777", event } }] }] },
  });

  it.each([
    ["APPROVED", "approved"], ["REJECTED", "rejected"], ["PENDING", "pending"], ["PAUSED", "paused"], ["DISABLED", "disabled"],
    ["IN_APPEAL", "in_appeal"], ["FLAGGED", "flagged"], ["LIMIT_EXCEEDED", "limit_exceeded"], ["PENDING_DELETION", "pending_deletion"],
    ["ARCHIVED", "archived"], ["DELETED", "archived"], ["REINSTATED", "approved"],
  ])("%s is stored as %s", async (event, status) => {
    expect((await send(event)).statusCode).toBe(200);
    expect(tplMock.updateMany).toHaveBeenCalledWith({ where: { metaTemplateId: "777" }, data: { status } });
  });

  it("an unknown event changes nothing (it used to be forced to pending)", async () => {
    expect((await send("SOMETHING_NEW")).statusCode).toBe(200);
    expect(tplMock.updateMany).not.toHaveBeenCalled();
  });
});

describe("POST /v1/webhooks/whatsapp status updates (public API hook)", () => {
  let app: FastifyInstance;
  const prev = process.env["PUBLIC_API_ENABLED"];
  const statusPayload = {
    object: "whatsapp_business_account",
    entry: [{ id: "e1", changes: [{ field: "messages", value: { messaging_product: "whatsapp", metadata: { phone_number_id: "12345" }, statuses: [{ id: "wamid.out", status: "read", timestamp: "1714180800", recipient_id: "14155552672" }] } }] }],
  };
  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    app = await buildApp();
    mockPrisma.organization.findFirst.mockResolvedValue({ id: "org-1" });
    mockPrisma.message.findFirst.mockResolvedValue({ id: "m1", status: "read" });
  });
  afterEach(async () => {
    await app.close();
    if (prev === undefined) delete process.env["PUBLIC_API_ENABLED"]; else process.env["PUBLIC_API_ENABLED"] = prev;
  });
  const send = () => app.inject({ method: "POST", url: "/v1/webhooks/whatsapp", headers: { "x-hub-signature-256": "sha256=mocked" }, payload: statusPayload });

  it("S2: does not call the public API status hook when PUBLIC_API_ENABLED is off", async () => {
    delete process.env["PUBLIC_API_ENABLED"];
    const { forwardMetaStatusToApiClient } = await import("../lib/public-api/callbacks.js");
    expect((await send()).statusCode).toBe(200);
    expect(forwardMetaStatusToApiClient).not.toHaveBeenCalled();
  });

  it("calls the public API status hook when PUBLIC_API_ENABLED is true", async () => {
    process.env["PUBLIC_API_ENABLED"] = "true";
    const { forwardMetaStatusToApiClient } = await import("../lib/public-api/callbacks.js");
    expect((await send()).statusCode).toBe(200);
    expect(forwardMetaStatusToApiClient).toHaveBeenCalledWith(expect.anything(), "m1", expect.objectContaining({ status: "read" }));
  });
});

describe("POST /v1/webhooks/whatsapp: Meta delivery FAILURES are recorded (dashboard messages and campaigns)", () => {
  let app: FastifyInstance;
  const statusBody = (status: string, extra: Record<string, unknown> = {}) => ({
    object: "whatsapp_business_account",
    entry: [{ id: "e1", changes: [{ field: "messages", value: { messaging_product: "whatsapp", metadata: { phone_number_id: "12345" }, statuses: [{ id: "wamid.out", status, timestamp: "1714180800", recipient_id: "919752250586", ...extra }] } }] }],
  });
  const send = (status: string, extra: Record<string, unknown> = {}) =>
    app.inject({ method: "POST", url: "/v1/webhooks/whatsapp", headers: { "x-hub-signature-256": "sha256=mocked" }, payload: statusBody(status, extra) });

  let logSpy: { mockRestore: () => void; mock: { calls: unknown[][] } };
  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    delete process.env["PUBLIC_API_ENABLED"];
    io.to.mockReturnValue({ emit: io.emit });
    app = await buildApp();
    mockPrisma.organization.findFirst.mockResolvedValue({ id: "org-1" });
    mockPrisma.message.findFirst.mockResolvedValue({ id: "m1", status: "sent" });
    mockPrisma.message.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.message.update.mockResolvedValue({});
    mockPrisma.campaignRecipient.findFirst.mockResolvedValue(null);
    mockPrisma.campaignRecipient.updateMany.mockResolvedValue({ count: 1 });
  });
  afterEach(async () => { await app.close(); logSpy.mockRestore(); });

  it("marks a SENT message failed with ONE conditional update that can never overwrite delivered/read, and tells the UI", async () => {
    expect((await send("failed", { errors: [{ code: 131049 }] })).statusCode).toBe(200);
    expect(mockPrisma.message.updateMany).toHaveBeenCalledTimes(1);
    const arg = mockPrisma.message.updateMany.mock.calls[0]![0] as { where: { id: string; status: { in: string[] } }; data: { status: string } };
    expect(arg.where.id).toBe("m1");
    expect(arg.where.status.in.sort()).toEqual(["sending", "sent"]);
    expect(arg.data).toEqual({ status: "failed", deliveryError: { code: 131049, subcode: null, title: null, message: null, details: null, href: null } });
    expect(io.to).toHaveBeenCalledWith("org:org-1");
    expect(io.emit).toHaveBeenCalledWith("message:status", { whatsappMessageId: "wamid.out", status: "failed" });
    expect(mockPrisma.message.update).not.toHaveBeenCalled();
  });

  it("does not tell the UI 'failed' when the message already reached delivered/read (update matched nothing)", async () => {
    mockPrisma.message.updateMany.mockResolvedValue({ count: 0 });
    mockPrisma.message.findFirst.mockResolvedValueOnce({ id: "m1", status: "delivered" }).mockResolvedValueOnce({ status: "delivered" });
    expect((await send("failed")).statusCode).toBe(200);
    expect(mockPrisma.message.updateMany).toHaveBeenCalled();
    expect(io.emit).not.toHaveBeenCalled();
  });

  it("still tells the UI when another path (the public API hook) already recorded the failure", async () => {
    mockPrisma.message.updateMany.mockResolvedValue({ count: 0 });
    mockPrisma.message.findFirst.mockResolvedValueOnce({ id: "m1", status: "sent" }).mockResolvedValueOnce({ status: "failed" });
    expect((await send("failed")).statusCode).toBe(200);
    expect(io.emit).toHaveBeenCalledWith("message:status", { whatsappMessageId: "wamid.out", status: "failed" });
  });

  it("records the failure but skips the UI event when the organization cannot be resolved", async () => {
    mockPrisma.organization.findFirst.mockResolvedValue(null);
    expect((await send("failed")).statusCode).toBe(200);
    expect(mockPrisma.message.updateMany).toHaveBeenCalled();
    expect(io.emit).not.toHaveBeenCalled();
  });

  it("a late 'delivered' still recovers a message previously marked failed (existing behaviour kept)", async () => {
    mockPrisma.message.findFirst.mockResolvedValue({ id: "m1", status: "failed" });
    expect((await send("delivered")).statusCode).toBe(200);
    expect(mockPrisma.message.update).toHaveBeenCalledWith({ where: { id: "m1" }, data: { status: "delivered" } });
  });

  it("keeps the existing behaviour for other statuses (delivered after sent is a normal update, no failure path)", async () => {
    expect((await send("delivered")).statusCode).toBe(200);
    expect(mockPrisma.message.update).toHaveBeenCalledWith({ where: { id: "m1" }, data: { status: "delivered" } });
    expect(mockPrisma.message.updateMany).not.toHaveBeenCalled();
    expect(io.emit).toHaveBeenCalledWith("message:status", { whatsappMessageId: "wamid.out", status: "delivered" });
  });

  it("ignores a failure for a wamid we do not know (no write, still 200)", async () => {
    mockPrisma.message.findFirst.mockResolvedValue(null);
    expect((await send("failed")).statusCode).toBe(200);
    expect(mockPrisma.message.updateMany).not.toHaveBeenCalled();
    expect(io.emit).not.toHaveBeenCalled();
  });

  it("records the failure for a CAMPAIGN recipient with a conditional update (never over delivered/played/read)", async () => {
    mockPrisma.campaignRecipient.findFirst.mockResolvedValue({ id: "r1", status: "sent", contactId: "c1", campaign: { id: "camp1" } });
    expect((await send("failed")).statusCode).toBe(200);
    expect(mockPrisma.campaignRecipient.updateMany).toHaveBeenCalledTimes(1);
    const arg = mockPrisma.campaignRecipient.updateMany.mock.calls[0]![0] as { where: { id: string; status: { in: string[] } }; data: { status: string } };
    expect(arg.where.id).toBe("r1");
    expect(arg.where.status.in.sort()).toEqual(["accepted", "pending", "sent"]);
    expect(arg.data).toEqual({ status: "failed", failedAt: expect.any(Date) });
    expect(mockPrisma.campaignRecipient.update).not.toHaveBeenCalled();
  });

  it("stores Meta's formatted failure reason and errorCode as the campaign recipient's error message when Meta provides one", async () => {
    mockPrisma.campaignRecipient.findFirst.mockResolvedValue({ id: "r1", status: "sent", contactId: "c1", retries: 0, campaign: { id: "camp1", autoRetry131049: true, expiresAt: null } });
    expect((await send("failed", { errors: [{ code: 131049 }] })).statusCode).toBe(200);
    const arg = mockPrisma.campaignRecipient.updateMany.mock.calls[0]![0] as { data: { status: string; errorCode?: string; errorMessage?: string; nextRetryAt?: Date } };
    expect(arg.data).toEqual({
      status: "failed",
      failedAt: expect.any(Date),
      errorCode: "131049",
      errorMessage: "Meta delivery failed (code 131049)",
      nextRetryAt: expect.any(Date),
    });
    expect(mockPrisma.contact.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "c1" },
      data: expect.objectContaining({ marketingCooldownUntil: expect.any(Date), lastMarketingBlockedAt: expect.any(Date) }),
    }));
  });

  it("keeps the existing campaign ratchet for delivered (plain forward update)", async () => {
    mockPrisma.campaignRecipient.findFirst.mockResolvedValue({ id: "r1", status: "sent", contactId: null, campaign: { id: "camp1" } });
    expect((await send("delivered")).statusCode).toBe(200);
    expect(mockPrisma.campaignRecipient.update).toHaveBeenCalledWith({ where: { id: "r1" }, data: { status: "delivered" } });
    expect(mockPrisma.campaignRecipient.updateMany).not.toHaveBeenCalled();
  });

  it("logs Meta's failure code for diagnosis without logging the recipient's phone number", async () => {
    await send("failed", { errors: [{ code: 131049 }] });
    const lines = logSpy.mock.calls.map((c) => c.join(" ")).filter((l) => l.includes("STATUS"));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join(" | ")).toContain("131049");
    expect(lines.join(" | ")).toContain("wamid.out");
    expect(lines.join(" | ")).not.toContain("919752250586");
  });

  it("logs only a short wamid suffix, never the base64 of the recipient's number", async () => {
    const wamid = "wamid.HBgMOTE5NzUyMjUwNTg2FQIAERgSNkY4OTJDQjRDQzk2NUU1Mzc1AA==";
    expect(Buffer.from("HBgMOTE5NzUyMjUwNTg2", "base64").toString()).toContain("919752250586");
    await send("failed", { id: wamid, errors: [{ code: 131049 }] });
    const line = logSpy.mock.calls.map((c) => c.join(" ")).filter((l) => l.includes("STATUS failed")).join(" | ");
    expect(line).toContain(wamid.slice(-12));
    expect(line).not.toContain("HBgMOTE5NzUy");
    expect(line).not.toContain(wamid);
  });

  it("redacts a long failure title before truncating (number at the cut point)", async () => {
    await send("failed", { errors: [{ code: 1, title: "x".repeat(190) + " +919752250586" }] });
    const line = logSpy.mock.calls.map((c) => c.join(" ")).filter((l) => l.includes("STATUS failed")).join(" | ");
    expect(line).not.toContain("9752");
  });

  const full = { code: 131049, title: "Healthy ecosystem", message: "Message blocked for +971 50 123 4567", error_data: { details: "ecosystem engagement" }, href: "https://x" };

  it("stores the normalized Meta error on the message (and only the error object, never the raw payload)", async () => {
    await send("failed", { errors: [full] });
    const arg = mockPrisma.message.updateMany.mock.calls[0]![0] as { data: { status: string; deliveryError: Record<string, unknown> } };
    expect(arg.data.deliveryError).toEqual({ code: 131049, subcode: null, title: "Healthy ecosystem", message: "Message blocked for +971 50 123 4567", details: "ecosystem engagement", href: "https://x" });
    expect(JSON.stringify(mockPrisma.message.updateMany.mock.calls)).not.toContain("919752250586");
    expect(mockPrisma.message.updateMany).toHaveBeenCalledTimes(1);
  });

  it("also stores the reason when the public-API hook already marked the message failed (first update matches 0 rows)", async () => {
    mockPrisma.message.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
    mockPrisma.message.findFirst.mockResolvedValueOnce({ id: "m1", status: "failed" }).mockResolvedValueOnce({ status: "failed" });
    await send("failed", { errors: [full] });
    expect(mockPrisma.message.updateMany).toHaveBeenCalledTimes(2);
    const second = mockPrisma.message.updateMany.mock.calls[1]![0] as { where: unknown; data: { deliveryError: { code: number } } };
    expect(second.where).toEqual({ id: "m1", status: "failed" });
    expect(second.data.deliveryError.code).toBe(131049);
  });

  it("never touches a delivered/read message and writes no error when Meta sent none", async () => {
    mockPrisma.message.updateMany.mockResolvedValue({ count: 0 });
    mockPrisma.message.findFirst.mockResolvedValue({ id: "m1", status: "read" });
    await send("failed", { errors: [full] });
    for (const call of mockPrisma.message.updateMany.mock.calls) {
      expect((call[0] as { where: { status: unknown } }).where.status).not.toBe("read");
      expect((call[0] as { where: { status: unknown } }).where.status).not.toBe("delivered");
    }
    mockPrisma.message.updateMany.mockClear();
    await send("failed");
    expect(mockPrisma.message.updateMany).toHaveBeenCalledTimes(1);
  });

  it("logs code/title/message/details but never a phone number, even one inside Meta's text", async () => {
    await send("failed", { errors: [full] });
    const line = logSpy.mock.calls.map((c) => c.join(" ")).filter((l) => l.includes("STATUS")).join(" | ");
    expect(line).toContain("code=131049");
    expect(line).toContain('title="Healthy ecosystem"');
    expect(line).toContain("Message blocked for [redacted]");
    expect(line).toContain('details="ecosystem engagement"');
    expect(line).not.toContain("919752250586");
    expect(line).not.toContain("123 4567");
  });

  it("uses the formatted Meta reason as the campaign recipient's error message", async () => {
    mockPrisma.campaignRecipient.findFirst.mockResolvedValue({ id: "r1", status: "sent", contactId: "c1", campaign: { id: "camp1" } });
    await send("failed", { errors: [{ ...full, message: "Blocked" }] });
    const arg = mockPrisma.campaignRecipient.updateMany.mock.calls[0]![0] as { data: { errorMessage?: string } };
    expect(arg.data.errorMessage).toBe("131049: Healthy ecosystem — Blocked (ecosystem engagement)");
  });
});

describe("POST /v1/webhooks/whatsapp: Meta billing signal (pricing) is captured for metering", () => {
  let app: FastifyInstance;
  const statusBody = (status: string, extra: Record<string, unknown> = {}) => ({
    object: "whatsapp_business_account",
    entry: [{ id: "e1", changes: [{ field: "messages", value: { messaging_product: "whatsapp", metadata: { phone_number_id: "12345" }, statuses: [{ id: "wamid.out", status, timestamp: "1714180800", recipient_id: "919752250586", ...extra }] } }] }],
  });
  const send = (status: string, extra: Record<string, unknown> = {}) =>
    app.inject({ method: "POST", url: "/v1/webhooks/whatsapp", headers: { "x-hub-signature-256": "sha256=mocked" }, payload: statusBody(status, extra) });

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    delete process.env["PUBLIC_API_ENABLED"];
    io.to.mockReturnValue({ emit: io.emit });
    app = await buildApp();
    mockPrisma.organization.findFirst.mockResolvedValue({ id: "org-1" });
    mockPrisma.message.findFirst.mockReset().mockResolvedValue({ id: "m1", status: "sent", organizationId: "org-1", sentAt: new Date("2026-10-12T05:00:00Z"), source: "campaign", direction: "outbound", isSystemMessage: false });
    mockPrisma.message.updateMany.mockReset().mockResolvedValue({ count: 1 });
    mockPrisma.message.update.mockReset().mockResolvedValue({});
    mockPrisma.billableMessageEvent.createMany.mockReset().mockResolvedValue({ count: 1 });
    mockPrisma.billingCountRule.findMany.mockReset().mockResolvedValue([]);
    clearCountRulesCache();
    mockPrisma.campaignRecipient.findFirst.mockResolvedValue(null);
  });
  afterEach(async () => { await app.close(); });

  it("writes a permanent billable record only for a chargeable outbound message", async () => {
    await send("sent", { pricing: { type: "regular", category: "marketing" } });
    expect(mockPrisma.billableMessageEvent.createMany).toHaveBeenCalledWith({
      data: [{ messageId: "m1", organizationId: "org-1", sentAt: new Date("2026-10-12T05:00:00Z"), source: "campaign", category: "marketing" }],
      skipDuplicates: true,
    });
    mockPrisma.billableMessageEvent.createMany.mockClear();
    await send("sent", { pricing: { type: "free_customer_service", category: "service" } });
    expect(mockPrisma.billableMessageEvent.createMany).not.toHaveBeenCalled();
    mockPrisma.message.findFirst.mockResolvedValue({ id: "m2", status: "sent", organizationId: "org-1", sentAt: new Date(), source: null, direction: "outbound", isSystemMessage: true });
    await send("sent", { pricing: { type: "regular", category: "utility" } });
    expect(mockPrisma.billableMessageEvent.createMany).not.toHaveBeenCalled();
  });

  it("an editable rule can exclude a category Meta charges for", async () => {
    mockPrisma.billingCountRule.findMany.mockResolvedValue([{ category: "utility", mode: "never" }]);
    await send("sent", { pricing: { type: "regular", category: "utility" } });
    expect(mockPrisma.billableMessageEvent.createMany).not.toHaveBeenCalled();
    await send("sent", { pricing: { type: "regular", category: "marketing" } });
    expect(mockPrisma.billableMessageEvent.createMany).toHaveBeenCalledTimes(1);
  });

  it("a failing billable record never blocks the 200", async () => {
    mockPrisma.billableMessageEvent.createMany.mockRejectedValue(new Error("db down"));
    expect((await send("delivered", { pricing: { type: "regular", category: "marketing" } })).statusCode).toBe(200);
  });

  it("stores Meta's type and category on the message, first report only", async () => {
    expect((await send("sent", { pricing: { billable: true, pricing_model: "PMP", type: "regular", category: "marketing" } })).statusCode).toBe(200);
    expect(mockPrisma.message.updateMany).toHaveBeenCalledWith({
      where: { id: "m1", metaPricingType: null },
      data: { metaPricingType: "regular", metaCategory: "marketing" },
    });
  });

  it("records a free message as not billable", async () => {
    await send("delivered", { pricing: { billable: false, pricing_model: "PMP", type: "free_customer_service", category: "service" } });
    expect(mockPrisma.message.updateMany).toHaveBeenCalledWith({
      where: { id: "m1", metaPricingType: null },
      data: { metaPricingType: "free_customer_service", metaCategory: "service" },
    });
  });

  it("captures pricing even when the status does not advance (already read) and still returns 200", async () => {
    mockPrisma.message.findFirst.mockResolvedValue({ id: "m1", status: "read" });
    expect((await send("delivered", { pricing: { type: "regular", category: "utility" } })).statusCode).toBe(200);
    expect(mockPrisma.message.updateMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.message.update).not.toHaveBeenCalled();
  });

  it("does nothing extra when the status carries no pricing", async () => {
    await send("delivered");
    expect(mockPrisma.message.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.message.update).toHaveBeenCalledWith({ where: { id: "m1" }, data: { status: "delivered" } });
  });

  it("ignores malformed pricing", async () => {
    await send("sent", { pricing: "nope" });
    await send("sent", { pricing: { type: 7 } });
    expect(mockPrisma.message.updateMany).not.toHaveBeenCalled();
  });

  it("writes nothing for a message we do not know", async () => {
    mockPrisma.message.findFirst.mockResolvedValue(null);
    expect((await send("sent", { pricing: { type: "regular", category: "marketing" } })).statusCode).toBe(200);
    expect(mockPrisma.message.updateMany).not.toHaveBeenCalled();
  });

  it("a failing capture never blocks the status update or the 200", async () => {
    mockPrisma.message.updateMany.mockRejectedValue(new Error("db down"));
    const res = await send("delivered", { pricing: { type: "regular", category: "marketing" } });
    expect(res.statusCode).toBe(200);
    expect(mockPrisma.message.update).toHaveBeenCalledWith({ where: { id: "m1" }, data: { status: "delivered" } });
  });
});

describe("Conveys operational alerts from WhatsApp webhooks", () => {
  let app: FastifyInstance;
  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    const { resetAlertCooldownsForTests } = await import("../lib/team-alert.js");
    resetAlertCooldownsForTests();
    app = await buildApp();
  });
  afterEach(async () => { await app.close(); });

  it("alerts Conveys on account_update webhook events", async () => {
    mockPrisma.organization.findFirst.mockResolvedValue({ id: "org-1", name: "Acme" });
    const res = await app.inject({
      method: "POST",
      url: "/v1/webhooks/whatsapp",
      payload: {
        object: "whatsapp_business_account",
        entry: [{
          id: "waba-1",
          changes: [{ field: "account_update", value: { event: "ACCOUNT_RESTRICTION" } }],
        }],
      },
    });
    expect(res.statusCode).toBe(200);
    await vi.waitFor(() => {
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "info@conveys.in",
          subject: expect.stringContaining("[Meta account_update]"),
        }),
      );
    });
  });

  it("alerts Conveys once per cooldown when inbound messages arrive for an unmatched phone_number_id", async () => {
    mockPrisma.organization.findFirst.mockResolvedValue(null);
    const payload = {
      object: "whatsapp_business_account",
      entry: [{
        id: "waba-9",
        changes: [{
          field: "messages",
          value: {
            messaging_product: "whatsapp",
            metadata: { phone_number_id: "unmapped-pn-1" },
            messages: [{ id: "wamid.1", from: "+919000000001", timestamp: "1714180800", type: "text", text: { body: "Hi" } }],
          },
        }],
      }],
    };
    expect((await app.inject({ method: "POST", url: "/v1/webhooks/whatsapp", payload })).statusCode).toBe(200);
    expect((await app.inject({ method: "POST", url: "/v1/webhooks/whatsapp", payload })).statusCode).toBe(200);
    await vi.waitFor(() => {
      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "info@conveys.in",
          subject: "[Unmatched Webhook] phone_number_id=unmapped-pn-1",
        }),
      );
    });
  });
});
