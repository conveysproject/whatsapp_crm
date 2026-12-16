import type { FastifyPluginAsync } from "fastify";
import type { MessageStatus, CampaignRecipientStatus } from "@prisma/client";
import { createHmac, timingSafeEqual } from "crypto";
import { Readable } from "stream";
import { verifyWebhookSignature } from "../lib/whatsapp.js";
import { inboundMessageQueue } from "../lib/queue.js";
import { getIo } from "../lib/io-ref.js";
import { forwardMetaStatusToApiClient } from "../lib/public-api/callbacks.js";
import { safeErr } from "../lib/public-api/safe-err.js";
import { fromMetaTemplateStatus } from "../lib/template-status.js";
import { normalizeMetaError, formatMetaError, redactForLog, shortWamid } from "../lib/meta-error.js";
import { extractMetaPricing } from "../lib/billing/meta-pricing.js";
import { loadCountRules, shouldCount } from "../lib/billing/count-rules.js";
import { lookupAlertContext, notifyConveysTeam, shouldSendCooldownAlert } from "../lib/team-alert.js";

interface WaMediaObject {
  id: string;
  mime_type?: string;
  sha256?: string;
  caption?: string;
}

interface WaMessage {
  id: string;
  from: string;
  timestamp: string;
  type: string;
  text?: { body: string };
  image?: WaMediaObject;
  video?: WaMediaObject;
  audio?: WaMediaObject;
  document?: WaMediaObject;
  sticker?: WaMediaObject;
  voice?: WaMediaObject;
  location?: { latitude: number; longitude: number; name?: string; address?: string };
  reaction?: { message_id: string; emoji: string };
  /** A tap on a template's quick-reply button (type "button"). */
  button?: { text?: string; payload?: string };
  interactive?: {
    type: string;
    button_reply?: { id: string; title: string };
    list_reply?: { id: string; title: string; description?: string };
    nfm_reply?: { response_json: string; name: string; body: string };
  };
}

interface WaStatusUpdate {
  id: string; // whatsappMessageId
  status: string; // "sent" | "delivered" | "read" | "failed"
  timestamp: string;
  recipient_id: string;
  errors?: Array<{ code?: number; title?: string; message?: string; error_data?: { details?: string }; href?: string }>;
  conversation?: { id?: string; origin?: { type?: string }; expiration_timestamp?: string | number };
  /** Meta's billing signal (sent/delivered/read only): { billable, pricing_model, type, category }. Parsed by extractMetaPricing. */
  pricing?: unknown;
}

interface WaChangeValue {
  messaging_product: string;
  metadata: { phone_number_id: string };
  messages?: WaMessage[];
  statuses?: WaStatusUpdate[];
}

interface WaEntry {
  id: string;
  changes: Array<{ value: WaChangeValue; field: string }>;
}

interface WhatsAppWebhookBody {
  object: string;
  entry: WaEntry[];
}

export const webhooksRouter: FastifyPluginAsync = async (fastify) => {
  // Buffer the raw request stream before ANY content-type parser runs.
  // preParsing is properly plugin-scoped and fires before Fastify's default
  // JSON parser, so rawBodyBuffer always contains the exact bytes Meta signed.
  // Emoji in button titles (📦 💳 ⚙️) survive intact — no JSON re-serialisation.
  fastify.addHook("preParsing", (_request, _reply, payload, done) => {
    const chunks: Buffer[] = [];
    payload.on("data", (chunk: unknown) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    });
    payload.on("end", () => {
      const raw = Buffer.concat(chunks);
      (_request.raw as unknown as { rawBodyBuffer: Buffer }).rawBodyBuffer = raw;
      done(null, Readable.from(raw) as unknown as typeof payload);
    });
    payload.on("error", (e: Error) => done(e));
  });

  fastify.get(
    "/webhooks/whatsapp",
    { config: { public: true } },
    async (request, reply) => {
      const query = request.query as Record<string, string>;
      const mode = query["hub.mode"];
      const token = query["hub.verify_token"];
      const challenge = query["hub.challenge"];

      if (mode === "subscribe" && token === process.env["WA_VERIFY_TOKEN"]) {
        return reply.send(challenge);
      }
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "Token mismatch" } });
    }
  );

  fastify.post<{ Body: WhatsAppWebhookBody }>(
    "/webhooks/whatsapp",
    { config: { public: true } },
    async (request, reply) => {
      const signature = (request.headers["x-hub-signature-256"] as string) ?? "";
      const rawBodyBuffer = (request.raw as unknown as { rawBodyBuffer?: Buffer }).rawBodyBuffer;
      const rawBody = rawBodyBuffer ? rawBodyBuffer.toString("utf8") : JSON.stringify(request.body);
      const secret = process.env["WA_WEBHOOK_SECRET"] ?? "";

      if (!verifyWebhookSignature(rawBody, signature, secret)) {
        return reply.status(403).send({ error: { code: "INVALID_SIGNATURE", message: "Signature mismatch" } });
      }

      if (request.body.object !== "whatsapp_business_account") {
        return reply.status(400).send({ error: { code: "UNKNOWN_OBJECT", message: "Unrecognised webhook object" } });
      }

      for (const entry of request.body.entry) {
        for (const change of entry.changes) {
          if (change.field === "message_template_status_update") {
            const val = change.value as unknown as {
              message_template_id: string;
              message_template_name?: string;
              event: string;
              reason?: string;
            };
            const { message_template_id, event } = val;
            // An event we do not recognise keeps the current status (it used to be forced to "pending", which hid paused/disabled templates).
            const status = fromMetaTemplateStatus(event);
            if (status) {
              await fastify.prisma.template.updateMany({
                where: { metaTemplateId: message_template_id },
                data: { status },
              });
            }
            if (status && (status === "rejected" || status === "paused" || status === "disabled" || status === "flagged" || status === "limit_exceeded")) {
              if (shouldSendCooldownAlert(`tpl-status:${message_template_id}:${event}`, 300_000)) {
                void (async () => {
                  const org = typeof fastify.prisma.organization?.findFirst === "function"
                    ? await Promise.resolve(
                        fastify.prisma.organization.findFirst({ where: { whatsappBusinessAccountId: entry.id }, select: { id: true, name: true } }),
                      ).catch(() => null)
                    : null;
                  const ctx = org?.id ? await lookupAlertContext(fastify.prisma, org.id) : null;
                  notifyConveysTeam(
                    {
                      fromName: "WBMSG Meta Alert",
                      title: `WhatsApp Template ${event.toUpperCase()}`,
                      subject: `[Template ${event.toUpperCase()}] ${val.message_template_name || message_template_id}`,
                      rows: [
                        ["Organization", org?.name || ctx?.orgName || entry.id],
                        ["Organization ID", org?.id],
                        ["WABA ID", entry.id],
                        ["Admin Emails", ctx?.adminEmails],
                        ["Template Name", val.message_template_name],
                        ["Template ID", message_template_id],
                        ["Event", event],
                        ["Reason", val.reason],
                      ],
                    },
                    fastify.log,
                    "[WEBHOOK] template status alert failed",
                  );
                })();
              }
            }
            continue;
          }

          if (
            change.field === "account_update" ||
            change.field === "phone_number_quality_update" ||
            change.field === "phone_number_name_update" ||
            change.field === "message_template_quality_update"
          ) {
            const rawVal = change.value as unknown as Record<string, unknown>;
            const summary = redactForLog(JSON.stringify(rawVal)).slice(0, 1200);
            if (shouldSendCooldownAlert(`waba-event:${entry.id}:${change.field}:${summary}`, 300_000)) {
              void (async () => {
                const org = typeof fastify.prisma.organization?.findFirst === "function"
                  ? await Promise.resolve(
                      fastify.prisma.organization.findFirst({ where: { whatsappBusinessAccountId: entry.id }, select: { id: true, name: true } }),
                    ).catch(() => null)
                  : null;
                const ctx = org?.id ? await lookupAlertContext(fastify.prisma, org.id) : null;
                const orgLabel = org?.name || ctx?.orgName || entry.id;
                notifyConveysTeam(
                  {
                    fromName: "WBMSG Meta Alert",
                    title: `Meta Webhook Alert: ${change.field}`,
                    subject: `[Meta ${change.field}] ${orgLabel}`,
                    rows: [
                      ["Organization", orgLabel],
                      ["Organization ID", org?.id],
                      ["WABA ID", entry.id],
                      ["Admin Emails", ctx?.adminEmails],
                      ["Field", change.field],
                      ["Event", typeof rawVal["event"] === "string" ? rawVal["event"] : ""],
                      ["Decision", typeof rawVal["decision"] === "string" ? rawVal["decision"] : ""],
                      ["Rejection Reason", typeof rawVal["rejection_reason"] === "string" ? rawVal["rejection_reason"] : ""],
                      ["Details", summary],
                    ],
                  },
                  fastify.log,
                  "[WEBHOOK] WABA event alert failed",
                );
              })();
            }
            continue;
          }

          if (change.field !== "messages") continue;

          // Resolve org once for both status updates and inbound messages
          const { phone_number_id } = change.value.metadata;
          const org = await fastify.prisma.organization.findFirst({
            where: { phoneNumberId: phone_number_id },
          });

          // Outbound message status updates (delivered / read) with ratchet protection
          if (change.value.statuses?.length) {
            const TERMINAL = new Set<string>(["read"]);
            const STATUS_RANK: Record<string, number> = { sending: -1, sent: 0, delivered: 1, read: 2 };
            const RECIPIENT_RANK: Record<string, number> = { sent: 0, accepted: 1, delivered: 2, played: 3, read: 4 };
            const RECIPIENT_STATUSES = new Set<string>(["accepted", "delivered", "played", "read", "failed"]);
            const io = getIo();
            for (const su of change.value.statuses) {
              // Update conversation Message if one exists for this wamid
              const msg = await fastify.prisma.message.findFirst({
                where: { whatsappMessageId: su.id },
                select: { id: true, status: true, organizationId: true, sentAt: true, source: true, direction: true, isSystemMessage: true },
              });
              if (msg) {
                // Billing metering: remember whether Meta charges for this message (first report wins, never overwritten).
                // Independent of the status ratchet below and never allowed to fail the webhook.
                const mp = extractMetaPricing(su.pricing);
                if (mp) {
                  await fastify.prisma.message
                    .updateMany({ where: { id: msg.id, metaPricingType: null }, data: { metaPricingType: mp.type, metaCategory: mp.category } })
                    .catch((err: unknown) => {
                      fastify.log.error({ error: safeErr(err) }, "meta pricing capture failed");
                    });
                  // Permanent billable record (no link to the message row, so deleting messages cannot lower the count).
                  if (msg.direction === "outbound" && !msg.isSystemMessage && shouldCount(await loadCountRules(fastify.prisma), mp.type, mp.category)) {
                    await fastify.prisma.billableMessageEvent
                      .createMany({
                        data: [{ messageId: msg.id, organizationId: msg.organizationId, sentAt: msg.sentAt, source: msg.source, category: mp.category }],
                        skipDuplicates: true,
                      })
                      .catch((err: unknown) => {
                        fastify.log.error({ error: safeErr(err) }, "billable event record failed");
                      });
                  }
                }
              }
              if (msg && process.env["PUBLIC_API_ENABLED"] === "true") {
                // Public API clients: no-op for messages not sent through the API; never blocks the Meta 200.
                await forwardMetaStatusToApiClient(fastify.prisma, msg.id, su).catch((err: unknown) => {
                  fastify.log.error({ error: safeErr(err) }, "public-api status forward failed");
                });
              }
              if (su.status === "failed") {
                // Meta refused/failed delivery. "failed" has no rank in STATUS_RANK, so the ratchet below would silently
                // drop it and the message would show "sent" forever. Record it with ONE conditional update that can
                // never overwrite a message that already reached delivered/read.
                // Log the Meta code and a short wamid suffix only (a full wamid embeds the phone number in base64) (never the recipient phone number or message text).
                // Meta's reason (code/title/message/details) is logged through redactForLog, which strips digit runs.
                const deliveryError = normalizeMetaError(su.errors?.[0]);
                const rawFailureCode = deliveryError?.code ?? (typeof su.errors?.[0]?.code === "number" ? su.errors[0].code : null);
                const logField = (v: string | null | undefined): string => redactForLog(v ?? "").slice(0, 200);
                console.log(
                  `[webhook] STATUS failed wamid=...${shortWamid(su.id)} code=${deliveryError?.code ?? "n/a"}` +
                  ` title="${logField(deliveryError?.title)}" message="${logField(deliveryError?.message)}" details="${logField(deliveryError?.details)}"`,
                );
                if (rawFailureCode === 131049 && org && su.recipient_id) {
                  // Meta per-user marketing cap hit: suppress marketing blasts to this contact for 24h.
                  const cooldownNow = new Date();
                  const cooldownUntil = new Date(cooldownNow.getTime() + 24 * 60 * 60 * 1000);
                  await fastify.prisma.contact
                    ?.updateMany({
                      where: { organizationId: org.id, phoneNumber: su.recipient_id },
                      data: { marketingCooldownUntil: cooldownUntil, lastMarketingBlockedAt: cooldownNow },
                    })
                    .catch(() => undefined);
                }
                if (msg) {
                  const res = await fastify.prisma.message.updateMany({
                    where: { id: msg.id, status: { in: ["sending", "sent"] } },
                    data: { status: "failed", ...(deliveryError ? { deliveryError: { ...deliveryError } } : {}) },
                  });
                  // The public API hook may already have set "failed" (the update above then matches 0 rows):
                  // store the reason regardless. Idempotent, latest error wins, never touches delivered/read.
                  if (res.count === 0 && deliveryError) {
                    await fastify.prisma.message.updateMany({
                      where: { id: msg.id, status: "failed" },
                      data: { deliveryError: { ...deliveryError } },
                    });
                  }
                  // Tell the live UI whenever the message IS failed, whichever path recorded it: the public API hook
                  // above may already have set it (then this update matches 0 rows). Re-read so we never announce
                  // "failed" for a message that actually reached delivered/read.
                  let isFailed = res.count > 0;
                  if (!isFailed) {
                    const current = await fastify.prisma.message.findFirst({ where: { id: msg.id }, select: { status: true } });
                    isFailed = current?.status === "failed";
                  }
                  if (isFailed && org) {
                    io?.to(`org:${org.id}`).emit("message:status", { whatsappMessageId: su.id, status: "failed" });
                  }
                }
              } else if (msg && !TERMINAL.has(msg.status)) {
                const currentRank = STATUS_RANK[msg.status] ?? -1;
                const newRank = STATUS_RANK[su.status] ?? -1;
                if (newRank > currentRank) {
                  const allowedStatuses: MessageStatus[] = ["sent", "delivered", "read", "failed"];
                  const newStatus = allowedStatuses.includes(su.status as MessageStatus) ? (su.status as MessageStatus) : null;
                  if (newStatus) {
                    await fastify.prisma.message.update({
                      where: { id: msg.id },
                      data: { status: newStatus },
                    });
                    if (org) {
                      io?.to(`org:${org.id}`).emit("message:status", {
                        whatsappMessageId: su.id,
                        status: newStatus,
                      });
                    }
                  }
                }
              }

              // Always update CampaignRecipient if this wamid was sent by a campaign
              if (RECIPIENT_STATUSES.has(su.status)) {
                const recipientStatus = su.status as CampaignRecipientStatus;
                const recipient = await fastify.prisma.campaignRecipient.findFirst({
                  where: { messageId: su.id },
                  select: {
                    id: true,
                    status: true,
                    contactId: true,
                    retries: true,
                    campaign: { select: { id: true, autoRetry131049: true, expiresAt: true } },
                  },
                });
                if (recipient) {
                  const currentRecipientRank = RECIPIENT_RANK[recipient.status] ?? -1;
                  const newRecipientRank = RECIPIENT_RANK[recipientStatus] ?? -1;
                  if (recipientStatus === "failed") {
                    // Same reason as above: "failed" has no rank, so record it explicitly, never over delivered/played/read.
                    const e = normalizeMetaError(su.errors?.[0]);
                    const codeNum = e?.code ?? (typeof su.errors?.[0]?.code === "number" ? su.errors[0].code : null);
                    const errorCode = codeNum !== null ? String(codeNum) : null;
                    const errorMessage = e
                      ? (e.code !== null && !e.title && !e.message && !e.details ? `Meta delivery failed (code ${e.code})` : formatMetaError(e))
                      : (su.errors?.[0]?.code ? `Meta delivery failed (code ${su.errors[0].code})` : null);
                    const now = new Date();
                    const retryAt = codeNum === 131049 ? new Date(now.getTime() + 24 * 60 * 60 * 1000) : null;
                    const shouldScheduleRetry =
                      codeNum === 131049 &&
                      Boolean(recipient.campaign?.autoRetry131049) &&
                      (recipient.retries ?? 0) < 2 &&
                      (!recipient.campaign?.expiresAt || retryAt! < recipient.campaign.expiresAt);

                    await fastify.prisma.campaignRecipient.updateMany({
                      where: { id: recipient.id, status: { in: ["pending", "sent", "accepted"] } },
                      data: {
                        status: "failed",
                        failedAt: now,
                        ...(errorCode ? { errorCode } : {}),
                        ...(errorMessage ? { errorMessage } : {}),
                        ...(shouldScheduleRetry && retryAt ? { nextRetryAt: retryAt } : {}),
                      },
                    });

                    if (codeNum === 131049 && recipient.contactId) {
                      const cooldownUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000);
                      await fastify.prisma.contact
                        ?.updateMany({
                          where: { id: recipient.contactId },
                          data: { marketingCooldownUntil: cooldownUntil, lastMarketingBlockedAt: now },
                        })
                        .catch(() => undefined);
                    }
                  } else if (newRecipientRank > currentRecipientRank) {
                    await fastify.prisma.campaignRecipient.update({
                      where: { id: recipient.id },
                      data: { status: recipientStatus },
                    });
                  }
                }

                if (org && recipient?.contactId && su.status === "delivered") {
                  await fastify.prisma.contactEvent.create({
                    data: {
                      organizationId: org.id,
                      contactId: recipient.contactId,
                      name: "campaign_delivered",
                      properties: { campaignId: recipient.campaign.id },
                    },
                  }).catch(() => undefined);
                }

                if (org && recipient?.contactId && su.status === "read") {
                  await fastify.prisma.contactEvent.create({
                    data: {
                      organizationId: org.id,
                      contactId: recipient.contactId,
                      name: "campaign_read",
                      properties: { campaignId: recipient.campaign.id },
                    },
                  }).catch(() => undefined);
                }
              }
            }
          }

          if (!change.value.messages?.length) continue;

          for (const msg of change.value.messages) {
            const mediaId = msg.image?.id ?? msg.video?.id ?? msg.audio?.id
              ?? msg.document?.id ?? msg.sticker?.id ?? msg.voice?.id ?? null;
            let body: string | null = null;
            let richContent: object | null = null;
            let contentType = msg.type;
            if (msg.text?.body) {
              body = msg.text.body;
            } else if (msg.location) {
              body = `📍 Location: ${msg.location.name ?? ""} (${msg.location.latitude},${msg.location.longitude})`;
            } else if (msg.reaction) {
              body = `${msg.reaction.emoji}`;
            } else if (msg.image?.caption) {
              body = msg.image.caption;
            } else if (msg.video?.caption) {
              body = msg.video.caption;
            } else if (msg.document?.caption) {
              body = msg.document.caption;
            } else if (msg.interactive?.button_reply) {
              // body stays the human-readable reply title (AI/search/flow-trigger read this);
              // richContent keeps the structured reply for the inbox bubble renderer.
              body = msg.interactive.button_reply.title ?? null;
              richContent = { button_reply: msg.interactive.button_reply };
            } else if (msg.button?.text) {
              // Template quick-reply tap: queue it as an interactive button reply so the inbox,
              // auto-replies and button_reply flows treat it the same way. The dump keeps Meta's type.
              body = msg.button.text;
              richContent = { button_reply: { id: msg.button.payload || msg.button.text, title: msg.button.text } };
              contentType = "interactive";
            } else if (msg.interactive?.list_reply) {
              body = msg.interactive.list_reply.title ?? null;
              richContent = { list_reply: msg.interactive.list_reply };
            } else if (msg.interactive) {
              body = null;
              richContent = msg.interactive;
            }

            const queued = !!org;
            // Unconditional dump — every message Meta delivers, matched or not
            void fastify.prisma.inboundMessageDump.create({
              data: {
                wamid: msg.id,
                fromPhone: msg.from,
                contentType: msg.type,
                body,
                rawMessage: msg as object,
                orgId: org?.id ?? null,
                queued,
              },
            }).catch(() => { /* dump failures must never block the 200 response */ });

            if (!org) {
              console.log(`[webhook] DROP wamid=...${shortWamid(msg.id)} — no org for phone_number_id=${phone_number_id}`);
              if (shouldSendCooldownAlert(`unmatched-phone:${phone_number_id}`, 6 * 3_600_000)) {
                notifyConveysTeam(
                  {
                    fromName: "WBMSG Webhook Alert",
                    title: "Unmatched WhatsApp Inbound Message Dropped",
                    subject: `[Unmatched Webhook] phone_number_id=${phone_number_id}`,
                    rows: [
                      ["WABA Entry ID", entry.id],
                      ["Phone Number ID", phone_number_id],
                      ["Message Type", msg.type],
                      ["WAMID Tail", shortWamid(msg.id)],
                      ["Action Needed", "No active organization matches this phone_number_id"],
                    ],
                  },
                  fastify.log,
                  "[WEBHOOK] unmatched number alert failed",
                );
              }
              continue;
            }

            console.log(`[webhook] QUEUE wamid=...${shortWamid(msg.id)} type=${msg.type} org=${org.id}`);
            await inboundMessageQueue.add("inbound", {
              organizationId: org.id,
              whatsappContactPhone: msg.from,
              whatsappMessageId: msg.id,
              contentType,
              body,
              richContent,
              mediaId,
              timestamp: parseInt(msg.timestamp, 10),
            }, { jobId: `wamsg-${msg.id}` });
          }
        }
      }

      return reply.status(200).send({ status: "ok" });
    }
  );

  // Meta data deletion callback — required for App Review
  // Meta POSTs application/x-www-form-urlencoded with a signed_request field
  fastify.addContentTypeParser(
    "application/x-www-form-urlencoded",
    { parseAs: "string" },
    (_req, body, done) => {
      const params = new URLSearchParams(body as string);
      const obj: Record<string, string> = {};
      params.forEach((value, key) => { obj[key] = value; });
      done(null, obj);
    }
  );

  fastify.post<{ Body: Record<string, string> }>(
    "/webhooks/meta/data-deletion",
    { config: { public: true } },
    async (request, reply) => {
      const signedRequest = request.body["signed_request"];
      if (!signedRequest) {
        return reply.status(400).send({ error: { code: "BAD_REQUEST", message: "Missing signed_request" } });
      }

      const dotIndex = signedRequest.indexOf(".");
      if (dotIndex === -1) {
        return reply.status(400).send({ error: { code: "BAD_REQUEST", message: "Malformed signed_request" } });
      }

      const encodedSig = signedRequest.slice(0, dotIndex);
      const payload = signedRequest.slice(dotIndex + 1);
      const appSecret = process.env["META_APP_SECRET"] ?? "";

      const expectedSig = createHmac("sha256", appSecret).update(payload).digest("base64url");
      const sigBuf = Buffer.from(encodedSig, "base64url");
      const expectedBuf = Buffer.from(expectedSig, "base64url");

      if (
        sigBuf.length !== expectedBuf.length ||
        !timingSafeEqual(sigBuf, expectedBuf)
      ) {
        return reply.status(403).send({ error: { code: "INVALID_SIGNATURE", message: "Signature mismatch" } });
      }

      const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
        user_id: string;
        algorithm: string;
        issued_at: number;
      };

      const confirmationCode = `del_${data.user_id}_${Date.now()}`;
      fastify.log.info({ userId: data.user_id, confirmationCode }, "Meta data deletion request received");

      return reply.status(200).send({
        url: `https://conveys.in/data-deletion-status?code=${confirmationCode}`,
        confirmation_code: confirmationCode,
      });
    }
  );
};
