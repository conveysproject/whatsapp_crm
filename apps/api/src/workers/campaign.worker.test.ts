import { describe, it, expect, vi, beforeEach } from "vitest";

const { prisma, wa, recordOutbound, workerCtor, campaignQueueAdd } = vi.hoisted(() => ({
  prisma: {
    campaign: { findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    organization: { findUnique: vi.fn() },
    campaignGroup: { findMany: vi.fn() },
    groupContact: { findMany: vi.fn() },
    contact: { findMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
    campaignRecipient: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), findMany: vi.fn(), createMany: vi.fn() },
    conversation: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    template: { findUnique: vi.fn() },
    contactEvent: { create: vi.fn() },
    segment: { findFirst: vi.fn() },
  },
  wa: {
    sendTextMessage: vi.fn(),
    sendTemplateMessage: vi.fn(),
    sendMarketingTemplateMessage: vi.fn(),
    WaApiError: class WaApiError extends Error {
      constructor(m: string, readonly metaCode: number | null, readonly metaSubcode: number | null = null, readonly metaError: unknown = null) {
        super(m);
        this.name = "WaApiError";
      }
    },
  },
  recordOutbound: vi.fn(),
  workerCtor: vi.fn(),
  campaignQueueAdd: vi.fn(),
}));
vi.mock("bullmq", () => {
  class Worker { constructor(...a: unknown[]) { workerCtor(...a); } }
  return { Worker };
});
vi.mock("../lib/prisma.js", () => ({ prisma }));
vi.mock("../lib/queue.js", () => ({ redisConnection: {}, campaignQueue: { add: campaignQueueAdd } }));
vi.mock("../lib/io-ref.js", () => ({ getIo: () => null }));
vi.mock("../lib/whatsapp.js", () => wa);
vi.mock("../lib/record-outbound.js", () => ({ recordOutbound }));
vi.mock("../lib/segment-evaluator.js", () => ({ evaluateSegment: vi.fn() }));

import { BillingBlockedError } from "../lib/billing/send-guard.js";
import "./campaign.worker.js";

type Processor = (job: { data: { campaignId: string; organizationId: string } }) => Promise<void>;
const processor = workerCtor.mock.calls[0]![1] as Processor;
const run = () => processor({ data: { campaignId: "camp-1", organizationId: "org-1" } });

const baseCampaign = { id: "camp-1", name: "Promo", messageInterval: 0, expiresAt: null, mediaUrl: null, cardMediaUrls: null, segments: [] };

describe("campaign worker recordOutbound", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prisma.organization.findUnique.mockResolvedValue({ phoneNumberId: "pn-1", wabaAccessToken: "tok" });
    prisma.campaign.update.mockResolvedValue({});
    prisma.campaign.findUnique.mockResolvedValue({ status: "running" });
    prisma.campaignGroup.findMany.mockResolvedValue([]);
    prisma.contact.findMany.mockResolvedValue([{ phoneNumber: "919999999999" }]);
    prisma.contact.findFirst.mockResolvedValue(null);
    prisma.campaignRecipient.findFirst.mockResolvedValue({ id: "r1", status: "pending", retries: 0, fullName: null, contactId: null });
    prisma.campaignRecipient.update.mockResolvedValue({});
    prisma.conversation.findFirst.mockResolvedValue({ id: "conv-1", status: "open" });
    wa.sendTextMessage.mockResolvedValue({ messageId: "wamid-text" });
    wa.sendTemplateMessage.mockResolvedValue({ messageId: "wamid-tpl" });
    wa.sendMarketingTemplateMessage.mockResolvedValue({ messageId: "wamid-mm" });
    prisma.contact.updateMany.mockResolvedValue({ count: 1 });
  });

  it("passes templateId and source=campaign for a template campaign", async () => {
    prisma.campaign.findFirst.mockResolvedValue({ ...baseCampaign, campaignType: "template", templateId: "tpl-1" });
    prisma.template.findUnique.mockResolvedValue({
      name: "promo", language: "en_US", metaTemplateId: "meta-1", components: [{ type: "BODY", text: "Hello" }],
    });
    await run();
    expect(recordOutbound).toHaveBeenCalledTimes(1);
    expect(recordOutbound).toHaveBeenCalledWith(prisma, expect.objectContaining({
      contentType: "template", whatsappMessageId: "wamid-tpl", templateId: "tpl-1", source: "campaign",
    }));
  });

  it("passes neither templateId nor source for a text campaign", async () => {
    prisma.campaign.findFirst.mockResolvedValue({ ...baseCampaign, campaignType: "text", templateId: "Hi there" });
    await run();
    expect(recordOutbound).toHaveBeenCalledTimes(1);
    const args = recordOutbound.mock.calls[0]![1] as Record<string, unknown>;
    expect(args.contentType).toBe("text");
    expect(args).not.toHaveProperty("templateId");
    expect(args).not.toHaveProperty("source");
  });
});

describe("campaign worker when sending is paused for non-payment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prisma.organization.findUnique.mockResolvedValue({ phoneNumberId: "pn-1", wabaAccessToken: "tok" });
    prisma.campaign.update.mockResolvedValue({});
    prisma.campaign.findUnique.mockResolvedValue({ status: "running" });
    prisma.campaignGroup.findMany.mockResolvedValue([]);
    prisma.contact.findMany.mockResolvedValue([{ phoneNumber: "911" }, { phoneNumber: "912" }, { phoneNumber: "913" }]);
    prisma.contact.findFirst.mockResolvedValue(null);
    prisma.campaignRecipient.findFirst.mockResolvedValue({ id: "r1", status: "pending", retries: 0, fullName: null, contactId: null });
    prisma.campaignRecipient.update.mockResolvedValue({});
    prisma.campaignRecipient.findMany.mockResolvedValue([{ phoneNumber: "912" }]);
    prisma.campaignRecipient.updateMany.mockResolvedValue({ count: 1 });
    prisma.campaignRecipient.createMany.mockResolvedValue({ count: 1 });
    prisma.conversation.findFirst.mockResolvedValue({ id: "conv-1", status: "open" });
    prisma.campaign.findFirst.mockResolvedValue({ ...baseCampaign, campaignType: "text", templateId: "Hi there" });
    wa.sendTextMessage.mockRejectedValue(new BillingBlockedError("org-1", new Date()));
  });

  it("stops at the first refusal, fails everyone still waiting with the reason, and sends nothing more", async () => {
    await run();
    expect(wa.sendTextMessage).toHaveBeenCalledTimes(1);
    const msg = "Sending is paused because a WBMSG statement is overdue";
    expect(prisma.campaignRecipient.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "r1" }, data: expect.objectContaining({ status: "failed", errorMessage: expect.stringContaining(msg) }) }));
    // phones 912 and 913 had not been sent: 912 already has a row (marked failed), 913 gets a failed row
    expect(prisma.campaignRecipient.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ campaignId: "camp-1", phoneNumber: { in: ["912", "913"] }, status: "pending" }), data: expect.objectContaining({ status: "failed" }) }));
    const created = prisma.campaignRecipient.createMany.mock.calls[0]![0] as { data: Array<{ phoneNumber: string; status: string; errorMessage: string }> };
    expect(created.data.map((d) => d.phoneNumber)).toEqual(["913"]);
    expect(created.data[0]).toMatchObject({ status: "failed", errorMessage: expect.stringContaining(msg) });
    expect(recordOutbound).not.toHaveBeenCalled();
  });
});

describe("campaign recipients never include opted-out contacts", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("segment campaigns ask the segment evaluator for WhatsApp-opted-in contacts only", async () => {
    const { resolveTargetPhones } = await import("./campaign.worker.js");
    const { evaluateSegment } = await import("../lib/segment-evaluator.js");
    prisma.segment.findFirst.mockResolvedValue({ id: "seg-1", filters: [{ field: "tags", operator: "contains", value: "x" }] });
    vi.mocked(evaluateSegment).mockResolvedValue({ contacts: [{ phoneNumber: "911" }] } as never);
    expect(await resolveTargetPhones("camp-1", "org-1", "seg-1")).toEqual(["911"]);
    expect(evaluateSegment).toHaveBeenCalledWith(prisma, "org-1", [{ field: "tags", operator: "contains", value: "x" }], undefined, true);
  });

  it("group campaigns only take group members who have not opted out and are not deleted", async () => {
    const { resolveTargetPhones } = await import("./campaign.worker.js");
    prisma.groupContact.findMany.mockResolvedValue([{ contact: { phoneNumber: "912" } }]);
    expect(await resolveTargetPhones("camp-1", "org-1", undefined, ["grp-1"])).toEqual(["912"]);
    expect(prisma.groupContact.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { contactGroupId: { in: ["grp-1"] }, contact: { organizationId: "org-1", whatsappOptOut: false, deletedAt: null } },
    }));
  });

  it("all-contacts campaigns keep excluding opted-out contacts", async () => {
    const { resolveTargetPhones } = await import("./campaign.worker.js");
    prisma.campaignGroup.findMany.mockResolvedValue([]);
    prisma.contact.findMany.mockResolvedValue([{ phoneNumber: "913" }]);
    expect(await resolveTargetPhones("camp-1", "org-1")).toEqual(["913"]);
    expect(prisma.contact.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ organizationId: "org-1", whatsappOptOut: false }) }));
  });
});

describe("MM Lite routing, 131049 cooldown, and automated smart retries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prisma.organization.findUnique.mockResolvedValue({ phoneNumberId: "pn-1", wabaAccessToken: "tok" });
    prisma.campaign.update.mockResolvedValue({});
    prisma.campaign.findUnique.mockResolvedValue({ status: "running" });
    prisma.campaignGroup.findMany.mockResolvedValue([]);
    prisma.contact.findMany.mockResolvedValue([{ phoneNumber: "919999999999" }]);
    prisma.campaignRecipient.findFirst.mockResolvedValue({ id: "r1", status: "pending", retries: 0, fullName: null, contactId: null });
    prisma.campaignRecipient.update.mockResolvedValue({});
    prisma.conversation.findFirst.mockResolvedValue({ id: "conv-1", status: "open" });
    wa.sendMarketingTemplateMessage.mockResolvedValue({ messageId: "wamid-mm" });
  });

  it("routes marketing templates via sendMarketingTemplateMessage with CLOUD_API_FALLBACK and ttlSeconds", async () => {
    prisma.campaign.findFirst.mockResolvedValue({
      ...baseCampaign,
      campaignType: "template",
      templateId: "tpl-m",
      respectCooldown: true,
      ttlSeconds: 86_400,
    });
    prisma.template.findUnique.mockResolvedValue({
      name: "promo_eid",
      language: "en",
      category: "marketing",
      metaTemplateId: "meta-m",
      components: [{ type: "BODY", text: "Hello" }],
    });
    prisma.contact.findFirst.mockResolvedValue(null);

    await run();

    expect(wa.sendMarketingTemplateMessage).toHaveBeenCalledWith(
      "pn-1",
      "919999999999",
      "promo_eid",
      "en",
      [],
      "tok",
      { productPolicy: "CLOUD_API_FALLBACK", ttlSeconds: 86_400 },
    );
    expect(wa.sendTemplateMessage).not.toHaveBeenCalled();
  });

  it("skips contacts currently in 24h 131049 cooldown and schedules nextRetryAt when autoRetry131049 is on", async () => {
    const cooldownUntil = new Date(Date.now() + 12 * 60 * 60 * 1000);
    prisma.campaign.findFirst.mockResolvedValue({
      ...baseCampaign,
      campaignType: "template",
      templateId: "tpl-m",
      respectCooldown: true,
      autoRetry131049: true,
    });
    prisma.template.findUnique.mockResolvedValue({
      name: "promo_eid",
      language: "en",
      category: "marketing",
      metaTemplateId: "meta-m",
      components: [{ type: "BODY", text: "Hello" }],
    });
    prisma.contact.findFirst.mockResolvedValue({
      id: "c1",
      firstName: "A",
      lastName: null,
      phoneNumber: "919999999999",
      email: null,
      marketingCooldownUntil: cooldownUntil,
    });

    await run();

    expect(wa.sendMarketingTemplateMessage).not.toHaveBeenCalled();
    expect(prisma.campaignRecipient.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "r1" },
        data: expect.objectContaining({ status: "failed", errorCode: "131049", nextRetryAt: cooldownUntil }),
      }),
    );
  });

  it("processDue131049Retries requeues eligible 131049 failures and enqueues send-campaign", async () => {
    const { processDue131049Retries } = await import("./campaign.worker.js");
    prisma.campaignRecipient.findMany.mockResolvedValue([{ id: "r1", campaignId: "camp-1" }]);
    prisma.campaign.findFirst.mockResolvedValue({
      id: "camp-1",
      organizationId: "org-1",
      status: "completed",
      segments: [{ segmentId: "seg-1" }],
    });
    prisma.campaignRecipient.updateMany.mockResolvedValue({ count: 1 });
    const mockQueue = { add: vi.fn().mockResolvedValue(undefined) };

    const count = await processDue131049Retries(prisma as never, mockQueue as never, new Date());

    expect(count).toBe(1);
    expect(prisma.campaignRecipient.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["r1"] }, status: "failed" },
      data: { status: "pending", nextRetryAt: null },
    });
    expect(mockQueue.add).toHaveBeenCalledWith("send-campaign", {
      campaignId: "camp-1",
      organizationId: "org-1",
      segmentId: "seg-1",
    }, { delay: 0 });
  });
});
