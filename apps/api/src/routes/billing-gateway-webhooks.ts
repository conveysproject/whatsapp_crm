import type { FastifyPluginAsync } from "fastify";
import type { PlanTier } from "@prisma/client";
import { createHmac, timingSafeEqual } from "crypto";
import { isBillableTier, isPaidAmountSufficient } from "../lib/billing/catalog.js";
import { activatePlan, isUnknownOrgError } from "../lib/billing/activation.js";
import { markStatementPaid } from "../lib/billing/statement-payment.js";
import { lookupAlertContext, notifyConveysTeam } from "../lib/team-alert.js";

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

function formatMinorAmount(currency: string | undefined, amountMinor: number | undefined): string {
  if (!currency || typeof amountMinor !== "number" || !Number.isFinite(amountMinor)) return "";
  return `${currency.toUpperCase()} ${(amountMinor / 100).toFixed(2)}`;
}

export const billingGatewayWebhooksRouter: FastifyPluginAsync = async (fastify) => {
  // Raw bytes so HMAC verification does not depend on JSON re-serialization.
  fastify.addContentTypeParser("application/json", { parseAs: "buffer" }, (_req, body, done) => done(null, body));

  function parse<T>(body: unknown): T | null {
    if (!Buffer.isBuffer(body)) return null;
    try { return JSON.parse(body.toString("utf8")) as T; } catch { return null; }
  }

  // ── Razorpay ────────────────────────────────────────────────────────────
  type RzpEvent = {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          amount?: number;
          currency?: string;
          error_code?: string;
          error_description?: string;
          error_reason?: string;
          notes?: { organizationId?: string; planId?: string; manualSubId?: string; statementId?: string };
        };
      };
      payment_link?: {
        entity?: {
          id?: string;
          reference_id?: string;
          amount_paid?: number;
          currency?: string;
          notes?: { statementId?: string; organizationId?: string; kind?: string };
        };
      };
    };
  };

  fastify.post("/billing/razorpay/webhook", { config: { public: true } }, async (request, reply) => {
    const signature = request.headers["x-razorpay-signature"];
    const event = parse<RzpEvent>(request.body);
    if (typeof signature !== "string" || !event) return reply.status(400).send({ error: "Invalid signature" });
    const entity = event.payload?.payment?.entity;
    const orgId = entity?.notes?.organizationId ?? event.payload?.payment_link?.entity?.notes?.organizationId;
    // Platform secret only: tenant-supplied credentials must never drive plan changes.
    const secret = process.env["RAZORPAY_WEBHOOK_SECRET"] ?? "";
    const expected = createHmac("sha256", secret).update(request.body as Buffer).digest("hex");
    if (!secret || !safeEqual(signature, expected)) return reply.status(400).send({ error: "Invalid signature" });

    // Usage statement paid through a payment link (verified signature above). Never touches plans.
    if (event.event === "payment_link.paid") {
      const link = event.payload?.payment_link?.entity;
      const statementId = link?.notes?.statementId ?? link?.reference_id;
      if (statementId && link?.id) {
        const currency = link.currency ?? entity?.currency ?? "";
        const amountMinor = link.amount_paid ?? entity?.amount ?? NaN;
        const result = await markStatementPaid(fastify.prisma, {
          statementId, provider: "razorpay", linkRef: link.id, paymentId: entity?.id,
          currency, amountMinor,
        });
        if (result === "rejected") {
          fastify.log.warn({ statementId }, "razorpay statement payment rejected (manual review)");
          void lookupAlertContext(fastify.prisma, orgId).then((ctx) => {
            notifyConveysTeam(
              {
                channel: "billing",
                fromName: "WBMSG Billing Alert",
                title: "Razorpay Statement Payment Rejected (Manual Review)",
                subject: `[Razorpay Review] Statement ${statementId} payment rejected`,
                rows: [
                  ["Organization", ctx.orgName || orgId || "(unknown)"],
                  ["Organization ID", orgId],
                  ["Admin Emails", ctx.adminEmails],
                  ["Statement ID", statementId],
                  ["Payment Link ID", link.id],
                  ["Payment ID", entity?.id],
                  ["Amount", formatMinorAmount(currency, amountMinor)],
                ],
              },
              fastify.log,
              "[BILLING] razorpay rejection alert failed",
            );
          });
        } else if (result === "paid") {
          void lookupAlertContext(fastify.prisma, orgId).then((ctx) => {
            const amountText = formatMinorAmount(currency, amountMinor);
            const orgLabel = ctx.orgName || orgId || statementId;
            notifyConveysTeam(
              {
                channel: "billing",
                fromName: "WBMSG Billing Alert",
                title: "Razorpay Statement Payment Received",
                subject: `[Payment Received] ${orgLabel}${amountText ? ` — ${amountText}` : ""}`,
                rows: [
                  ["Organization", ctx.orgName || orgId || "(see statement)"],
                  ["Organization ID", orgId],
                  ["Admin Emails", ctx.adminEmails],
                  ["Statement ID", statementId],
                  ["Amount Paid", amountText],
                  ["Payment ID", entity?.id],
                  ["Payment Link ID", link.id],
                ],
              },
              fastify.log,
              "[BILLING] razorpay statement paid alert failed",
            );
          });
        }
      }
      return reply.send({ received: true });
    }

    if (event.event === "payment.captured" && orgId && entity) {
      // Manual subscriptions are activated only by superAdmin approval, never by a webhook.
      const { planId } = entity.notes ?? {};
      const amountText = formatMinorAmount(entity.currency, entity.amount);
      if (isBillableTier(planId) && isPaidAmountSufficient(planId, entity.currency ?? "", entity.amount ?? NaN)) {
        if (!entity.id) {
          fastify.log.warn({ orgId, planId }, "razorpay payment not activated: missing payment id");
          void lookupAlertContext(fastify.prisma, orgId).then((ctx) => {
            notifyConveysTeam(
              {
                channel: "billing",
                fromName: "WBMSG Billing Alert",
                title: "Razorpay Captured Payment Missing ID (Manual Review)",
                subject: `[Razorpay Review] ${ctx.orgName || orgId} — missing payment ID`,
                rows: [
                  ["Organization", ctx.orgName || orgId],
                  ["Organization ID", orgId],
                  ["Plan Tier", planId],
                  ["Amount", amountText],
                ],
              },
              fastify.log,
              "[BILLING] razorpay alert failed",
            );
          });
        } else {
          try {
            const res = await activatePlan(fastify.prisma, {
              organizationId: orgId, planTier: planId as PlanTier, source: "razorpay", gateway: "razorpay",
              referenceId: `razorpay:${entity.id}`, gatewayTransactionId: entity.id,
              amountMinor: entity.amount, currency: entity.currency,
            });
            if (!res.duplicate) {
              void lookupAlertContext(fastify.prisma, orgId).then((ctx) => {
                const orgLabel = ctx.orgName || orgId;
                notifyConveysTeam(
                  {
                    channel: "billing",
                    fromName: "WBMSG Billing Alert",
                    title: "Razorpay Plan Payment Captured",
                    subject: `[Plan Payment] ${orgLabel} — ${planId}${amountText ? ` (${amountText})` : ""}`,
                    rows: [
                      ["Organization", orgLabel],
                      ["Organization ID", orgId],
                      ["Admin Emails", ctx.adminEmails],
                      ["Plan Tier", planId],
                      ["Amount", amountText],
                      ["Payment ID", entity.id],
                    ],
                  },
                  fastify.log,
                  "[BILLING] razorpay plan payment alert failed",
                );
              });
            }
          } catch (err) {
            if (!isUnknownOrgError(err)) throw err;
            fastify.log.warn({ orgId, planId }, "razorpay payment for an organization that no longer exists");
            notifyConveysTeam(
              {
                channel: "billing",
                fromName: "WBMSG Billing Alert",
                title: "Razorpay Payment for Deleted Organization",
                subject: `[Razorpay Alert] Payment ${entity.id} for unknown org ${orgId}`,
                rows: [
                  ["Organization ID", orgId],
                  ["Plan Tier", planId],
                  ["Amount", amountText],
                  ["Payment ID", entity.id],
                ],
              },
              fastify.log,
              "[BILLING] razorpay unknown org alert failed",
            );
          }
        }
      } else if (planId) {
        fastify.log.warn({ orgId, planId, currency: entity.currency, amount: entity.amount }, "razorpay payment not activated: unknown plan or insufficient amount (manual review)");
        void lookupAlertContext(fastify.prisma, orgId).then((ctx) => {
          notifyConveysTeam(
            {
              channel: "billing",
              fromName: "WBMSG Billing Alert",
              title: "Razorpay Payment Not Activated (Manual Review)",
              subject: `[Razorpay Review] ${ctx.orgName || orgId} — ${planId} (${amountText || "unknown amount"})`,
              rows: [
                ["Organization", ctx.orgName || orgId],
                ["Organization ID", orgId],
                ["Admin Emails", ctx.adminEmails],
                ["Plan Tier", planId],
                ["Amount", amountText],
                ["Payment ID", entity.id],
                ["Reason", "Unknown plan tier or insufficient paid amount"],
              ],
            },
            fastify.log,
            "[BILLING] razorpay review alert failed",
          );
        });
      }
    }

    if (event.event === "payment.failed" && entity) {
      const amountText = formatMinorAmount(entity.currency, entity.amount);
      fastify.log.warn(
        { orgId, paymentId: entity.id, errorCode: entity.error_code, errorReason: entity.error_reason },
        "razorpay payment failed",
      );
      void lookupAlertContext(fastify.prisma, orgId).then((ctx) => {
        const orgLabel = ctx.orgName || orgId || entity.notes?.statementId || "Unknown customer";
        notifyConveysTeam(
          {
            channel: "billing",
            fromName: "WBMSG Billing Alert",
            title: "Razorpay Payment Failed",
            subject: `[Payment Failed] ${orgLabel}${amountText ? ` — ${amountText}` : ""}`,
            rows: [
              ["Organization", ctx.orgName || orgId],
              ["Organization ID", orgId],
              ["Admin Emails", ctx.adminEmails],
              ["Plan Tier", entity.notes?.planId],
              ["Statement ID", entity.notes?.statementId],
              ["Amount", amountText],
              ["Payment ID", entity.id],
              ["Error Code", entity.error_code],
              ["Error Reason", entity.error_reason],
              ["Error Description", entity.error_description],
            ],
          },
          fastify.log,
          "[BILLING] razorpay failure alert failed",
        );
      });
    }

    return reply.send({ received: true });
  });
};
