import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Fastify, { type FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";

vi.mock("../lib/queue.js", () => ({
  inboundMessageQueue: { add: vi.fn() },
  campaignQueue: { add: vi.fn().mockResolvedValue(undefined) },
}));

const mockPrisma = {
  campaign: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn().mockResolvedValue(0), delete: vi.fn() },
  segment: { findFirst: vi.fn() },
  campaignSegment: { findFirst: vi.fn() },
  campaignRecipient: { findMany: vi.fn(), count: vi.fn(), updateMany: vi.fn() },
  campaignGroup: { createMany: vi.fn() },
  groupContact: { findMany: vi.fn() },
  contact: { count: vi.fn(), findMany: vi.fn() },
  vendorSetting: { findFirst: vi.fn().mockResolvedValue(null) },
};
const mockAuth = { userId: "u-1", organizationId: "org-1", role: "admin" as const, permissions: {}, teamId: null as string | null, teamRole: null as "lead" | "member" | null };

async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.decorate("prisma", mockPrisma as unknown as PrismaClient);
  app.addHook("onRequest", async (r) => { r.auth = mockAuth; });
  const { campaignsRouter } = await import("./campaigns.js");
  await app.register(campaignsRouter, { prefix: "/v1" });
  return app;
}

describe("POST /v1/campaigns", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("creates campaign with status draft", async () => {
    mockPrisma.campaign.create.mockResolvedValue({
      id: "camp-1", name: "Summer Promo", status: "draft", organizationId: "org-1",
    });
    const res = await app.inject({
      method: "POST",
      url: "/v1/campaigns",
      payload: { name: "Summer Promo", templateId: "t-1", segmentId: "seg-1" },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json<{ data: { status: string } }>().data.status).toBe("draft");
  });

  it("rejects out-of-range ttlSeconds on POST /v1/campaigns", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/v1/campaigns",
      payload: { name: "Flash", templateId: "t-1", ttlSeconds: 60 },
    });
    expect(res.statusCode).toBe(400);
  });
});

describe("GET /v1/campaigns", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns campaigns for org", async () => {
    mockPrisma.campaign.findMany.mockResolvedValue([
      { id: "camp-1", name: "Promo", status: "draft", organizationId: "org-1" },
    ]);
    const res = await app.inject({ method: "GET", url: "/v1/campaigns" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: unknown[] }>().data).toHaveLength(1);
  });
});

describe("GET /v1/campaigns/:id/targeted-count", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns count of contacts targeted by groups", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1" });
    mockPrisma.groupContact.findMany.mockResolvedValue([{ contactId: "c-1" }, { contactId: "c-2" }]);
    mockPrisma.contact.count.mockResolvedValue(2);
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/camp-1/targeted-count?groupIds=g-1,g-2" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { count: number } }>().data.count).toBeGreaterThanOrEqual(0);
  });
});

describe("POST /v1/campaigns/:id/abort", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("sets campaign status to aborted", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "running" });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", status: "aborted" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/abort" });
    expect(res.statusCode).toBe(200);
    expect(mockPrisma.campaign.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: "aborted" } })
    );
  });

  it("returns 404 if campaign not found", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue(null);
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/bad-id/abort" });
    expect(res.statusCode).toBe(404);
  });
});

describe("POST /v1/campaigns/:id/archive", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("sets campaign isArchived to true", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1" });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", isArchived: true });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/archive" });
    expect(res.statusCode).toBe(200);
    expect(mockPrisma.campaign.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { isArchived: true } })
    );
  });
});

describe("POST /v1/campaigns/:id/unarchive", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("sets campaign isArchived to false", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1" });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", isArchived: false });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/unarchive" });
    expect(res.statusCode).toBe(200);
    expect(mockPrisma.campaign.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { isArchived: false } })
    );
  });
});

describe("POST /v1/campaigns/:id/requeue-failed", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("requeues eligible failed recipients, skips recent 131049 cooldown, and enqueues campaignQueue", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "completed", segments: [] });
    mockPrisma.campaignRecipient.count.mockResolvedValue(2);
    mockPrisma.campaignRecipient.updateMany.mockResolvedValue({ count: 3 });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", status: "running" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/requeue-failed" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { requeued: number; skippedCooldown131049: number } }>().data).toEqual({
      requeued: 3,
      skippedCooldown131049: 2,
    });
    const { campaignQueue } = await import("../lib/queue.js");
    expect(campaignQueue.add).toHaveBeenCalledWith("send-campaign", { campaignId: "camp-1", organizationId: "org-1" }, { delay: 0 });
  });

  it("force=true requeues all failed recipients including 131049 in cooldown", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "completed", segments: [{ segmentId: "seg-1" }] });
    mockPrisma.campaignRecipient.updateMany.mockResolvedValue({ count: 5 });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", status: "running" });
    const res = await app.inject({
      method: "POST",
      url: "/v1/campaigns/camp-1/requeue-failed",
      payload: { force: true },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { requeued: number; skippedCooldown131049: number } }>().data).toEqual({
      requeued: 5,
      skippedCooldown131049: 0,
    });
    const { campaignQueue } = await import("../lib/queue.js");
    expect(campaignQueue.add).toHaveBeenCalledWith("send-campaign", { campaignId: "camp-1", organizationId: "org-1", segmentId: "seg-1" }, { delay: 0 });
  });
});

describe("GET /v1/campaigns/:id/queue-log", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns pending recipients", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1" });
    mockPrisma.campaignRecipient.findMany.mockResolvedValue([
      { id: "cr-1", contactId: "c-1", status: "pending", contact: { firstName: "Priya", lastName: null, phone: "+91900" } },
    ]);
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/camp-1/queue-log" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: unknown[] }>().data).toHaveLength(1);
  });
});

describe("GET /v1/campaigns/:id/expired-log", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns expired recipients", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1" });
    mockPrisma.campaignRecipient.findMany.mockResolvedValue([]);
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/camp-1/expired-log" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: unknown[] }>().data).toHaveLength(0);
  });
});

describe("GET /v1/campaigns/:id/report", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns campaign stats", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", name: "Test Campaign" });
    mockPrisma.campaignRecipient.count.mockResolvedValue(10);
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/camp-1/report" });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ data: { stats: { sent: number } } }>();
    expect(body.data.stats).toHaveProperty("sent");
    expect(body.data.stats).toHaveProperty("delivered");
    expect(body.data.stats).toHaveProperty("read");
    expect(body.data.stats).toHaveProperty("failed");
    expect(body.data.stats).toHaveProperty("pending");
  });
});

describe("POST /v1/campaigns/:id/pause", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns 404 when campaign not found", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue(null);
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/pause" });
    expect(res.statusCode).toBe(404);
  });

  it("returns 400 when campaign is not running", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "draft" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/pause" });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toBe("INVALID_STATUS");
  });

  it("pauses a running campaign", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "running" });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", status: "paused" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/pause" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { status: string } }>().data.status).toBe("paused");
  });
});

describe("POST /v1/campaigns/:id/resume", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns 400 when campaign is not paused", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "running" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/resume" });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toBe("INVALID_STATUS");
  });

  it("resumes a paused campaign", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "paused" });
    mockPrisma.campaignSegment.findFirst.mockResolvedValue({ segmentId: "seg-1" });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", status: "running" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/resume" });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { status: string } }>().data.status).toBe("running");
  });

  it("resumes a paused group/all-contacts campaign even without a segment", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "paused" });
    mockPrisma.campaignSegment.findFirst.mockResolvedValue(null);
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", status: "running" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/resume" });
    expect(res.statusCode).toBe(200);
    const { campaignQueue } = await import("../lib/queue.js");
    expect(campaignQueue.add).toHaveBeenCalledWith("send-campaign", { campaignId: "camp-1", organizationId: "org-1" }, { delay: 0 });
  });
});

describe("POST /v1/campaigns/:id/preview", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns 404 when campaign not found", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue(null);
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/camp-1/preview" });
    expect(res.statusCode).toBe(404);
  });

  it("returns preview with resolved template vars", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({
      id: "camp-1", organizationId: "org-1", templateId: "Hello {{name}}!", segments: [],
    });
    mockPrisma.contact.findMany.mockResolvedValue([
      { id: "c-1", firstName: "Priya", lastName: "Sharma", phoneNumber: "+919001234567", email: null },
    ]);
    const res = await app.inject({
      method: "POST",
      url: "/v1/campaigns/camp-1/preview",
      headers: { "content-type": "application/json" },
      payload: {},
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ data: { preview: Array<{ resolvedBody: string }> } }>();
    expect(body.data.preview[0]?.resolvedBody).toBe("Hello Priya Sharma!");
  });
});

describe("PATCH /v1/campaigns/:id", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns 404 when campaign not found", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue(null);
    const res = await app.inject({
      method: "PATCH", url: "/v1/campaigns/camp-1",
      headers: { "content-type": "application/json" },
      payload: { name: "New Name" },
    });
    expect(res.statusCode).toBe(404);
  });

  it("returns 400 when campaign is not draft", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "running" });
    const res = await app.inject({
      method: "PATCH", url: "/v1/campaigns/camp-1",
      headers: { "content-type": "application/json" },
      payload: { name: "New Name" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toBe("NOT_DRAFT");
  });

  it("updates campaign name and returns 200", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "draft", templateId: "t-1" });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", name: "Updated Name", status: "draft" });
    const res = await app.inject({
      method: "PATCH", url: "/v1/campaigns/camp-1",
      headers: { "content-type": "application/json" },
      payload: { name: "Updated Name" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ data: { name: string } }>().data.name).toBe("Updated Name");
  });

  it("stores textBody in templateId for text campaigns", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "camp-1", organizationId: "org-1", status: "draft", templateId: null });
    mockPrisma.campaign.update.mockResolvedValue({ id: "camp-1", status: "draft", templateId: "Hello {{name}}!" });
    await app.inject({
      method: "PATCH", url: "/v1/campaigns/camp-1",
      headers: { "content-type": "application/json" },
      payload: { campaignType: "text", textBody: "Hello {{name}}!" },
    });
    expect(mockPrisma.campaign.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ templateId: "Hello {{name}}!" }) })
    );
  });
});

describe("GET /v1/campaigns/:id/recipients", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("returns executed recipients for a campaign", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "cam-1", organizationId: "org-1" });
    mockPrisma.campaignRecipient.findMany.mockResolvedValue([
      {
        id: "r-1", status: "sent", phoneNumber: "911234567890",
        contact: { firstName: "Raj", lastName: "Kumar", phoneNumber: "911234567890" },
      },
    ]);
    mockPrisma.campaignRecipient.count.mockResolvedValue(1);
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/cam-1/recipients" });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ data: unknown[]; total: number }>();
    expect(body.data).toHaveLength(1);
    expect(body.total).toBe(1);
    expect(mockPrisma.campaignRecipient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: { in: ["sent", "delivered", "read", "failed"] } }),
      })
    );
  });

  it("returns 404 when campaign not in org", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue(null);
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/cam-999/recipients" });
    expect(res.statusCode).toBe(404);
  });
});

describe("DELETE /v1/campaigns/:id", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("deletes a draft campaign and returns 204", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({
      id: "cam-1", organizationId: "org-1", status: "draft", scheduledAt: null,
    });
    mockPrisma.campaign.delete.mockResolvedValue({});
    const res = await app.inject({ method: "DELETE", url: "/v1/campaigns/cam-1" });
    expect(res.statusCode).toBe(204);
    expect(mockPrisma.campaign.delete).toHaveBeenCalledWith({ where: { id: "cam-1" } });
  });

  it("returns 409 when campaign is running", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({
      id: "cam-2", organizationId: "org-1", status: "running", scheduledAt: null,
    });
    const res = await app.inject({ method: "DELETE", url: "/v1/campaigns/cam-2" });
    expect(res.statusCode).toBe(409);
    expect(mockPrisma.campaign.delete).not.toHaveBeenCalled();
  });

  it("returns 404 when campaign not in org", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue(null);
    const res = await app.inject({ method: "DELETE", url: "/v1/campaigns/cam-999" });
    expect(res.statusCode).toBe(404);
  });
});

describe("GET /v1/campaigns/:id/report (with expired)", () => {
  let app: FastifyInstance;
  beforeEach(async () => { vi.resetModules(); vi.clearAllMocks(); app = await buildApp(); });
  afterEach(async () => { await app.close(); });

  it("includes expired and accepted counts in stats", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "cam-1", organizationId: "org-1" });
    // count is called 8 times: sent, accepted, delivered, played, read, failed, pending, expired
    mockPrisma.campaignRecipient.count
      .mockResolvedValueOnce(10)  // sent
      .mockResolvedValueOnce(4)   // accepted
      .mockResolvedValueOnce(8)   // delivered
      .mockResolvedValueOnce(2)   // played
      .mockResolvedValueOnce(5)   // read
      .mockResolvedValueOnce(2)   // failed
      .mockResolvedValueOnce(3)   // pending
      .mockResolvedValueOnce(1);  // expired
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/cam-1/report" });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ data: { stats: { expired: number; accepted: number } } }>();
    expect(body.data.stats.expired).toBe(1);
    expect(body.data.stats.accepted).toBe(4);
  });
});

describe("campaigns section gate (D15)", () => {
  async function buildAppAs(permissions: Record<string, string>, role = "agent"): Promise<FastifyInstance> {
    const app = Fastify({ logger: false });
    app.decorate("prisma", mockPrisma as unknown as PrismaClient);
    app.addHook("onRequest", async (r) => {
      r.auth = { userId: "u-9", organizationId: "org-1", role: role as typeof mockAuth.role, permissions, teamId: null, teamRole: null };
    });
    const { campaignsRouter } = await import("./campaigns.js");
    await app.register(campaignsRouter, { prefix: "/v1" });
    return app;
  }

  beforeEach(() => { vi.resetModules(); vi.clearAllMocks(); });

  it("returns 403 when the role lacks campaigns_access", async () => {
    const app = await buildAppAs({ contacts_access: "allow" }); // no campaigns_access
    const res = await app.inject({ method: "GET", url: "/v1/campaigns" });
    expect(res.statusCode).toBe(403);
    expect(mockPrisma.campaign.findMany).not.toHaveBeenCalled();
    await app.close();
  });

  it("allows the read when the role has campaigns_access", async () => {
    mockPrisma.campaign.findMany.mockResolvedValue([]);
    const app = await buildAppAs({ campaigns_access: "allow" });
    const res = await app.inject({ method: "GET", url: "/v1/campaigns" });
    expect(res.statusCode).toBe(200);
    await app.close();
  });

  it("admin bypasses the section gate even with empty permissions", async () => {
    mockPrisma.campaign.findMany.mockResolvedValue([]);
    const app = await buildAppAs({}, "admin");
    const res = await app.inject({ method: "GET", url: "/v1/campaigns" });
    expect(res.statusCode).toBe(200);
    await app.close();
  });

  it("blocks report export when campaigns_export_report sub is off (parent on)", async () => {
    const app = await buildAppAs({ campaigns_access: "allow" }); // section visible, export sub off
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/c-1/export" });
    expect(res.statusCode).toBe(403);
    expect(mockPrisma.campaign.findFirst).not.toHaveBeenCalled();
    await app.close();
  });

  it("allows report export when campaigns_export_report sub is on", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "c-1", name: "X", organizationId: "org-1" });
    mockPrisma.campaignRecipient.findMany.mockResolvedValue([]);
    const app = await buildAppAs({ campaigns_access: "allow", "campaigns_access@campaigns_export_report": "allow" });
    const res = await app.inject({ method: "GET", url: "/v1/campaigns/c-1/export" });
    expect(res.statusCode).toBe(200);
    await app.close();
  });

  it("blocks campaign edit when campaigns_create sub is off (parent on)", async () => {
    const app = await buildAppAs({ campaigns_access: "allow" }); // section visible, create/edit off
    const res = await app.inject({ method: "PATCH", url: "/v1/campaigns/c-1", payload: { name: "New name" } });
    expect(res.statusCode).toBe(403);
    expect(mockPrisma.campaign.findFirst).not.toHaveBeenCalled();
    await app.close();
  });

  it("allows campaign edit when campaigns_create sub is on", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "c-1", name: "X", status: "draft", organizationId: "org-1", templateId: null, campaignType: "template" });
    mockPrisma.campaign.update.mockResolvedValue({ id: "c-1", name: "New name", status: "draft", organizationId: "org-1" });
    const app = await buildAppAs({ campaigns_access: "allow", "campaigns_access@campaigns_create": "allow" });
    const res = await app.inject({ method: "PATCH", url: "/v1/campaigns/c-1", payload: { name: "New name" } });
    expect(res.statusCode).toBe(200);
    await app.close();
  });

  it("blocks abort when campaigns_abort sub is off (parent on)", async () => {
    const app = await buildAppAs({ campaigns_access: "allow" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/c-1/abort" });
    expect(res.statusCode).toBe(403);
    await app.close();
  });

  it("allows abort when campaigns_abort sub is on", async () => {
    mockPrisma.campaign.findFirst.mockResolvedValue({ id: "c-1", status: "running", organizationId: "org-1" });
    mockPrisma.campaign.update.mockResolvedValue({ id: "c-1", status: "aborted", organizationId: "org-1" });
    const app = await buildAppAs({ campaigns_access: "allow", "campaigns_access@campaigns_abort": "allow" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/c-1/abort" });
    expect(res.statusCode).toBe(200);
    await app.close();
  });

  it("blocks pause when campaigns_pause_resume sub is off (parent on)", async () => {
    const app = await buildAppAs({ campaigns_access: "allow" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/c-1/pause" });
    expect(res.statusCode).toBe(403);
    await app.close();
  });

  it("blocks delete when campaigns_delete sub is off (parent on)", async () => {
    const app = await buildAppAs({ campaigns_access: "allow" });
    const res = await app.inject({ method: "DELETE", url: "/v1/campaigns/c-1" });
    expect(res.statusCode).toBe(403);
    expect(mockPrisma.campaign.findFirst).not.toHaveBeenCalled();
    await app.close();
  });

  it("blocks archive when campaigns_archive sub is off (parent on)", async () => {
    const app = await buildAppAs({ campaigns_access: "allow" });
    const res = await app.inject({ method: "POST", url: "/v1/campaigns/c-1/archive" });
    expect(res.statusCode).toBe(403);
    await app.close();
  });
});
