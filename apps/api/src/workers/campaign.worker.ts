import { Worker, type Queue } from "bullmq";
import type { PrismaClient } from "@prisma/client";
import { redisConnection, campaignQueue } from "../lib/queue.js";
import { prisma } from "../lib/prisma.js";
import { sendTextMessage, sendTemplateMessage, sendMarketingTemplateMessage, WaApiError } from "../lib/whatsapp.js";
import { BillingBlockedError } from "../lib/billing/send-guard.js";
import { describeSendFailure } from "../lib/meta-error.js";
import { buildTemplateComponents, contactBodyVars } from "../lib/template-components.js";
import { evaluateSegment, type FilterRule } from "../lib/segment-evaluator.js";
import { getIo } from "../lib/io-ref.js";
import { recordOutbound } from "../lib/record-outbound.js";

interface CampaignJob {
  campaignId: string;
  organizationId: string;
  segmentId?: string;
  groupIds?: string[];
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function resolveTemplateVars(
  template: string,
  contact: { firstName: string | null; lastName: string | null; phoneNumber: string; email: string | null }
): string {
  const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(" ") || contact.phoneNumber;
  return template
    .replace(/\{\{first_name\}\}/gi, contact.firstName ?? "")
    .replace(/\{\{last_name\}\}/gi, contact.lastName ?? "")
    .replace(/\{\{full_name\}\}/gi, fullName)
    .replace(/\{\{name\}\}/gi, fullName)
    .replace(/\{\{phone\}\}/gi, contact.phoneNumber)
    .replace(/\{\{email\}\}/gi, contact.email ?? "");
}

// Meta templates use positional {{1}}, {{2}}… placeholders — resolve the *displayed* body
// the same way contactBodyVars resolves the values actually sent to Meta (name/phone/email),
// so the stored text always matches what the customer received.
function resolvePositionalVars(
  template: string,
  contact: { firstName: string | null; lastName: string | null; phoneNumber: string; email: string | null }
): string {
  const indices = [...template.matchAll(/\{\{(\d+)\}\}/g)].map((m) => parseInt(m[1]!, 10));
  if (indices.length === 0) return template;
  const values = contactBodyVars(contact, Math.max(...indices));
  return template.replace(/\{\{(\d+)\}\}/g, (_match, n: string) => values[parseInt(n, 10) - 1] ?? "");
}

/** Recipients for a campaign. Contacts who opted out of WhatsApp (whatsappOptOut) are never included, in any mode. */
export async function resolveTargetPhones(
  campaignId: string,
  organizationId: string,
  segmentId?: string,
  groupIds?: string[]
): Promise<string[]> {
  // Mode 1: segment
  if (segmentId) {
    const segment = await prisma.segment.findFirst({ where: { id: segmentId, organizationId } });
    if (!segment) throw new Error(`Segment ${segmentId} not found`);
    const result = await evaluateSegment(prisma, organizationId, segment.filters as unknown as FilterRule[], undefined, true);
    return result.contacts.map((c) => c.phoneNumber);
  }

  // Mode 2: explicit groupIds from job payload
  const effectiveGroupIds = groupIds && groupIds.length > 0 ? groupIds : null;

  // Mode 3: groups stored on the campaign (set at create/schedule time)
  const storedGroups = effectiveGroupIds
    ? null
    : await prisma.campaignGroup.findMany({ where: { campaignId }, select: { contactGroupId: true } });

  const resolvedGroupIds = effectiveGroupIds ?? storedGroups?.map((g) => g.contactGroupId) ?? [];

  if (resolvedGroupIds.length > 0) {
    const groupContacts = await prisma.groupContact.findMany({
      where: { contactGroupId: { in: resolvedGroupIds }, contact: { organizationId, whatsappOptOut: false, deletedAt: null } },
      include: { contact: { select: { phoneNumber: true } } },
    });
    return [...new Set(groupContacts.map((gc) => gc.contact.phoneNumber))];
  }

  // Mode 4: all org contacts
  const allContacts = await prisma.contact.findMany({
    where: { organizationId, whatsappOptOut: false },
    select: { phoneNumber: true },
  });
  return allContacts.map((c) => c.phoneNumber);
}

function isTransientError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  if (msg.includes("429") || msg.includes("rate limit")) return true;
  if (msg.includes("econnreset") || msg.includes("econnrefused") || msg.includes("etimedout")) return true;
  if (msg.includes("network") || msg.includes("socket hang up")) return true;
  return false;
}

function extractCarouselImageCardCount(components: unknown[]): number {
  const carousel = (components as Array<{ type?: string; cards?: unknown[] }>)
    .find((c) => c.type?.toUpperCase() === "CAROUSEL");
  if (!carousel?.cards) return 0;
  return (carousel.cards as Array<{ components?: Array<{ type?: string; format?: string }> }>)
    .filter((card) =>
      card.components?.some(
        (cc) => cc.type?.toUpperCase() === "HEADER" &&
          ["IMAGE", "VIDEO", "DOCUMENT"].includes((cc.format ?? "").toUpperCase())
      )
    ).length;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const MAX_131049_AUTO_RETRIES = 2;

export async function processDue131049Retries(
  db: Pick<PrismaClient, "campaign" | "campaignRecipient">,
  queue: Pick<Queue, "add">,
  now: Date = new Date(),
): Promise<number> {
  const dueRecipients = await db.campaignRecipient.findMany({
    where: {
      status: "failed",
      errorCode: "131049",
      retries: { lt: MAX_131049_AUTO_RETRIES },
      nextRetryAt: { lte: now },
      campaign: {
        autoRetry131049: true,
        status: { in: ["completed", "running"] },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
    },
    select: { id: true, campaignId: true },
    take: 500,
  });
  if (dueRecipients.length === 0) return 0;

  const byCampaign = new Map<string, string[]>();
  for (const r of dueRecipients) {
    const list = byCampaign.get(r.campaignId) ?? [];
    list.push(r.id);
    byCampaign.set(r.campaignId, list);
  }

  let requeuedCampaigns = 0;
  for (const [campaignId, recipientIds] of byCampaign) {
    const campaign = await db.campaign.findFirst({
      where: { id: campaignId },
      select: { id: true, organizationId: true, status: true, segments: { take: 1, select: { segmentId: true } } },
    });
    if (!campaign) continue;

    await db.campaignRecipient.updateMany({
      where: { id: { in: recipientIds }, status: "failed" },
      data: { status: "pending", nextRetryAt: null },
    });
    if (campaign.status !== "running") {
      await db.campaign.update({ where: { id: campaign.id }, data: { status: "running" } });
    }
    await queue.add(
      "send-campaign",
      {
        campaignId: campaign.id,
        organizationId: campaign.organizationId,
        ...(campaign.segments[0]?.segmentId ? { segmentId: campaign.segments[0].segmentId } : {}),
      },
      { delay: 0 },
    );
    requeuedCampaigns++;
  }
  return requeuedCampaigns;
}

export async function scheduleCampaignRetrySweepCron(): Promise<void> {
  await campaignQueue.add(
    "retry-131049-sweep",
    {},
    { repeat: { pattern: "*/15 * * * *" }, jobId: "campaign-retry-131049-sweep" },
  );
}

export const campaignWorker = new Worker<CampaignJob>(
  "campaigns",
  async (job) => {
    if (job.name === "retry-131049-sweep") {
      await processDue131049Retries(prisma, campaignQueue, new Date());
      return;
    }
    const { campaignId, organizationId, segmentId, groupIds } = job.data;

    const [campaign, org] = await Promise.all([
      prisma.campaign.findFirst({ where: { id: campaignId }, include: { segments: { take: 1 } } }),
      prisma.organization.findUnique({ where: { id: organizationId }, select: { phoneNumberId: true, wabaAccessToken: true } }),
    ]);
    if (!campaign) throw new Error(`Campaign ${campaignId} not found`);

    await prisma.campaign.update({ where: { id: campaignId }, data: { status: "running" } });

    const phones = await resolveTargetPhones(campaignId, organizationId, segmentId, groupIds);

    const phoneNumberId = org?.phoneNumberId ?? "";
    const accessToken = org?.wabaAccessToken ?? "";
    if (!phoneNumberId || !accessToken) {
      await prisma.campaign.update({ where: { id: campaignId }, data: { status: "aborted" } });
      throw new Error("WhatsApp account not connected — campaign aborted");
    }
    const isTemplateCampaign = campaign.campaignType === "template";
    const templateBody = campaign.templateId ?? "";
    const intervalMs = (campaign.messageInterval ?? 1) * 1000;

    type MetaTemplate = { name: string; language: string; category: string; metaTemplateId: string | null; components: unknown[] };
    let metaTemplate: MetaTemplate | null = null;
    if (isTemplateCampaign && campaign.templateId) {
      const row = await prisma.template.findUnique({
        where: { id: campaign.templateId },
        select: { name: true, language: true, category: true, metaTemplateId: true, components: true },
      });
      if (row) {
        metaTemplate = { ...row, components: (row.components ?? []) as unknown[] };
      }
    }
    const total = phones.length;
    let sent = 0;
    let failed = 0;

    function emitProgress() {
      const io = getIo();
      if (!io) return;
      const percentage = total > 0 ? Math.round(((sent + failed) / total) * 100) : 0;
      io.to(`org:${organizationId}`).emit("campaign:progress", { campaignId, sent, failed, total, percentage });
    }

    for (let i = 0; i < phones.length; i++) {
      const phone = phones[i]!;
      const current = await prisma.campaign.findUnique({ where: { id: campaignId }, select: { status: true } });
      if (current?.status === "paused" || current?.status === "aborted") {
        getIo()?.to(`org:${organizationId}`).emit("campaign:aborted", { campaignId });
        break;
      }

      // Enforce campaign-level message expiry (expiresAt field on Campaign model)
      if (campaign.expiresAt && new Date() > campaign.expiresAt) {
        await prisma.campaignRecipient.updateMany({
          where: { campaignId, status: "pending" },
          data: { status: "expired" },
        });
        getIo()?.to(`org:${organizationId}`).emit("campaign:expired", { campaignId });
        break;
      }

      let recipient = await prisma.campaignRecipient.findFirst({ where: { campaignId, phoneNumber: phone } });
      if (!recipient) {
        recipient = await prisma.campaignRecipient.create({
          data: { campaignId, organizationId, phoneNumber: phone, status: "pending" },
        });
      }
      if (
        recipient.status === "sent" ||
        recipient.status === "accepted" ||
        recipient.status === "delivered" ||
        recipient.status === "played" ||
        recipient.status === "read"
      ) {
        sent++;
        continue;
      }
      if (recipient.status === "failed") {
        failed++;
        continue;
      }
      if (recipient.status === "expired" || recipient.status === "cancelled") {
        continue;
      }

      const contact = await prisma.contact.findFirst({
        where: { organizationId, phoneNumber: phone },
        select: { id: true, firstName: true, lastName: true, phoneNumber: true, email: true, marketingCooldownUntil: true },
      });

      const now = new Date();
      if (
        isTemplateCampaign &&
        metaTemplate?.category === "marketing" &&
        campaign.respectCooldown !== false &&
        contact?.marketingCooldownUntil &&
        contact.marketingCooldownUntil > now
      ) {
        const retryAt =
          campaign.autoRetry131049 &&
          (recipient.retries ?? 0) < MAX_131049_AUTO_RETRIES &&
          (!campaign.expiresAt || contact.marketingCooldownUntil < campaign.expiresAt)
            ? contact.marketingCooldownUntil
            : null;
        await prisma.campaignRecipient.update({
          where: { id: recipient.id },
          data: {
            status: "failed",
            errorCode: "131049",
            errorMessage: "Skipped: recipient is in 24h Meta marketing cooldown (code 131049)",
            failedAt: now,
            nextRetryAt: retryAt,
          },
        });
        failed++;
        continue;
      }

      if (contact && (!recipient.fullName || !recipient.contactId)) {
        const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(" ") || null;
        await prisma.campaignRecipient.update({
          where: { id: recipient.id },
          data: { contactId: contact.id, fullName },
        });
        recipient = { ...recipient, contactId: contact.id, fullName };
      }

      let body: string;
      let richContent: object | null = null;
      if (isTemplateCampaign && metaTemplate) {
        const comps = metaTemplate.components as Array<{ type?: string; text?: string; format?: string; buttons?: Array<{ type?: string; text?: string }>; example?: { header_handle?: string[] } }>;
        const headerComp = comps.find((c) => c.type?.toUpperCase() === "HEADER");
        const bodyComp = comps.find((c) => c.type?.toUpperCase() === "BODY");
        const footerComp = comps.find((c) => c.type?.toUpperCase() === "FOOTER");
        const btns = comps.find((c) => c.type?.toUpperCase() === "BUTTONS");
        const rawText = bodyComp?.text ?? metaTemplate.name;
        const resolvedText = contact ? resolvePositionalVars(rawText, contact) : rawText;
        const headerFmt = (headerComp?.format ?? "TEXT").toUpperCase();
        const isMediaHeader = ["IMAGE", "VIDEO", "DOCUMENT"].includes(headerFmt);
        // Prefer campaign.mediaUrl (R2, permanent) over template example handle (WhatsApp CDN, expires)
        const mediaUrl = isMediaHeader
          ? (campaign.mediaUrl ?? headerComp?.example?.header_handle?.[0] ?? undefined)
          : undefined;
        // body stays plain text (AI/search/flow-trigger consumers read this); presentation
        // structure (header/footer/buttons) goes in richContent for the bubble renderer only.
        body = resolvedText;
        richContent = {
          header: headerComp ? { format: headerFmt, text: headerComp.text, mediaUrl } : undefined,
          footer: footerComp?.text,
          buttons: (btns as { type?: string; buttons?: Array<{ type?: string; text?: string }> } | undefined)?.buttons ?? [],
        };
      } else {
        const rawBodyText = templateBody;
        body = contact ? resolveTemplateVars(rawBodyText, contact) : rawBodyText;
      }

      try {
        let messageId: string;
        if (isTemplateCampaign && metaTemplate?.metaTemplateId) {
          let stored = (metaTemplate.components ?? []) as unknown[];
          if (campaign.mediaUrl) {
            stored = stored.map((c) => {
              const comp = c as { type?: string; format?: string; example?: Record<string, unknown> };
              if (
                comp.type?.toUpperCase() === "HEADER" &&
                comp.format &&
                ["IMAGE", "VIDEO", "DOCUMENT"].includes(comp.format.toUpperCase())
              ) {
                return { ...comp, example: { ...(comp.example ?? {}), header_url: [campaign.mediaUrl!] } };
              }
              return c;
            });
          }
          const bodyVarCount = (() => {
            const bodyComp = (stored as Array<{ type?: string; text?: string }>).find(
              (c) => c.type?.toUpperCase() === "BODY"
            );
            return bodyComp?.text ? (bodyComp.text.match(/\{\{\d+\}\}/g) ?? []).length : 0;
          })();
          const bodyVars = contact ? contactBodyVars(contact, bodyVarCount) : [];
          const rawUrls = campaign.cardMediaUrls;
          const cardMediaUrls = Array.isArray(rawUrls) ? (rawUrls as string[]) : [];
          const carouselCardCount = extractCarouselImageCardCount(stored as unknown[]);
          const cardVars = carouselCardCount > 0 && cardMediaUrls.length > 0
            ? cardMediaUrls.slice(0, carouselCardCount).map((url) => ({ headerMediaUrl: url }))
            : undefined;

          const components = buildTemplateComponents(stored, {
            body: bodyVars,
            ...(cardVars ? { cards: cardVars } : {}),
          });
          if (metaTemplate.category === "marketing" && typeof sendMarketingTemplateMessage === "function") {
            ({ messageId } = await sendMarketingTemplateMessage(
              phoneNumberId,
              phone,
              metaTemplate.name,
              metaTemplate.language,
              components,
              accessToken,
              {
                productPolicy: "CLOUD_API_FALLBACK",
                ...(typeof campaign.ttlSeconds === "number" ? { ttlSeconds: campaign.ttlSeconds } : {}),
              },
            ));
          } else {
            ({ messageId } = await sendTemplateMessage(
              phoneNumberId, phone, metaTemplate.name, metaTemplate.language, components, accessToken
            ));
          }
        } else {
          ({ messageId } = await sendTextMessage(phoneNumberId, phone, body, accessToken));
        }
        await prisma.campaignRecipient.update({
          where: { id: recipient.id },
          data: { status: "sent", sentAt: new Date(), messageId },
        });

        // Ensure an inbox conversation exists so agents can see outbound campaign messages
        let conv = await prisma.conversation.findFirst({
          where: { organizationId, whatsappContactId: phone },
          select: { id: true, status: true },
        });
        if (!conv) {
          conv = await prisma.conversation.create({
            data: {
              organizationId,
              contactId: contact?.id ?? null,
              whatsappContactId: phone,
              channelType: "whatsapp",
              status: "open",
              lastMessageAt: new Date(),
            },
            select: { id: true, status: true },
          });
        } else if (conv.status === "resolved") {
          await prisma.conversation.update({
            where: { id: conv.id },
            data: { status: "open" },
          });
        }
        const contentType = isTemplateCampaign ? "template" : "text";
        await recordOutbound(prisma, {
          conversationId: conv.id,
          organizationId,
          contentType,
          body,
          richContent,
          whatsappMessageId: messageId,
          ...(isTemplateCampaign ? { templateId: campaign.templateId, source: "campaign" } : {}),
        });

        if (contact) {
          await prisma.contactEvent.create({
            data: {
              organizationId,
              contactId: contact.id,
              name: "campaign_sent",
              properties: { campaignId, campaignName: campaign.name },
            },
          }).catch(() => undefined);
        }

        sent++;
      } catch (err) {
        if (err instanceof BillingBlockedError) {
          // Sending is paused for non-payment. Fail this recipient and everyone still waiting with the reason, then stop:
          // nothing is held or re-sent automatically.
          const reason = err.message;
          await prisma.campaignRecipient.update({ where: { id: recipient.id }, data: { status: "failed", errorMessage: reason, retries: { increment: 1 } } });
          failed++;
          const rest = phones.slice(i + 1);
          if (rest.length > 0) {
            const existing = await prisma.campaignRecipient.findMany({ where: { campaignId, phoneNumber: { in: rest } }, select: { phoneNumber: true } });
            const have = new Set(existing.map((e) => e.phoneNumber));
            await prisma.campaignRecipient.updateMany({ where: { campaignId, phoneNumber: { in: rest }, status: "pending" }, data: { status: "failed", errorMessage: reason } });
            const missing = rest.filter((p) => !have.has(p));
            if (missing.length > 0) {
              await prisma.campaignRecipient.createMany({ data: missing.map((p) => ({ campaignId, organizationId, phoneNumber: p, status: "failed", errorMessage: reason })) });
            }
            failed += rest.length;
          }
          break;
        }
        const errorMessage = describeSendFailure(err);
        const errorCode = err instanceof WaApiError && err.metaCode != null ? String(err.metaCode) : null;
        const failTime = new Date();
        if (isTransientError(err) && (recipient.retries ?? 0) < 3) {
          await prisma.campaignRecipient.update({
            where: { id: recipient.id },
            data: { status: "pending", errorMessage, ...(errorCode ? { errorCode } : {}), retries: { increment: 1 } },
          });
          await sleep(2000);
        } else {
          const retryAt =
            errorCode === "131049" &&
            campaign.autoRetry131049 &&
            (recipient.retries ?? 0) < MAX_131049_AUTO_RETRIES
              ? new Date(failTime.getTime() + TWENTY_FOUR_HOURS_MS)
              : null;
          const validRetryAt = retryAt && (!campaign.expiresAt || retryAt < campaign.expiresAt) ? retryAt : null;
          await prisma.campaignRecipient.update({
            where: { id: recipient.id },
            data: {
              status: "failed",
              errorMessage,
              failedAt: failTime,
              ...(errorCode ? { errorCode } : {}),
              ...(validRetryAt ? { nextRetryAt: validRetryAt } : {}),
              retries: { increment: 1 },
            },
          });
          if (errorCode === "131049" && contact) {
            await prisma.contact
              .updateMany({
                where: { id: contact.id },
                data: {
                  marketingCooldownUntil: new Date(failTime.getTime() + TWENTY_FOUR_HOURS_MS),
                  lastMarketingBlockedAt: failTime,
                },
              })
              .catch(() => undefined);
          }
          failed++;
        }
      }

      if ((i + 1) % 50 === 0) emitProgress();
      await sleep(intervalMs);
    }

    emitProgress();

    const finalStatus = await prisma.campaign.findUnique({ where: { id: campaignId }, select: { status: true } });
    if (finalStatus?.status === "running") {
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "completed", sentAt: new Date() },
      });
      getIo()?.to(`org:${organizationId}`).emit("campaign:completed", { campaignId, sent, failed, total });
    }
  },
  { connection: redisConnection }
);
