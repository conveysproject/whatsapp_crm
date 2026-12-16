import type { FastifyPluginAsync } from "fastify";
import type { PlanTier } from "@WBMSG/shared";
import { checkPlanLimit, isFeatureEnabled } from "../lib/plan-limits.js";
import { canAccessSub } from "../lib/permissions.js";
import { PLAN_CATALOG, isBillableTier, type BillableTier } from "../lib/billing/catalog.js";
import { PLAN_LIMITS } from "../lib/billing/plans.js";
import { activatePlan } from "../lib/billing/activation.js";
import { lookupAlertContext, notifyConveysTeam } from "../lib/team-alert.js";
import Razorpay from "razorpay";

// GAP-S56: planSelectorId may arrive as "{planTier}___monthly" or "{planTier}___yearly"
function parsePlanSelector(selector: string): { planTier: PlanTier; interval: "monthly" | "yearly" } {
  const parts = selector.split("___");
  const tier = (parts[0] ?? selector) as PlanTier;
  const interval = parts[1] === "yearly" ? "yearly" : "monthly";
  return { planTier: tier, interval };
}

// GAP-S31: calculate subscription end date; lifetime cap at year 9999
function calcEndsAt(interval: "monthly" | "yearly", proratedDays: number): Date {
  const now = new Date();
  const baseDays = interval === "yearly" ? 365 : 30;
  const endsAt = new Date(now.getTime() + (baseDays + proratedDays) * 86_400_000);
  const cap = new Date("9999-12-31T23:59:59Z");
  return endsAt > cap ? cap : endsAt;
}

export const billingRouter: FastifyPluginAsync = async (fastify) => {
  // ── Plan catalogue ────────────────────────────────────────────────────────
  fastify.get("/billing/plans", async () => {
    return {
      data: [
        ...(Object.keys(PLAN_CATALOG) as BillableTier[]).map((tier) => ({
          tier,
          name: PLAN_CATALOG[tier].name,
          priceInr: PLAN_CATALOG[tier].priceInr as number | null,
          priceUsd: PLAN_CATALOG[tier].priceUsd as number | null,
          limits: PLAN_LIMITS[tier] as unknown,
        })),
        { tier: "enterprise", name: "Enterprise", priceInr: null, priceUsd: null, limits: { contacts: null, messages: null } },
      ],
    };
  });

  // ── Current subscription ──────────────────────────────────────────────────
  fastify.get("/billing/subscriptions", async (request, reply) => {
    if (!canAccessSub(request.auth.role, request.auth.permissions, "settings_access", "settings_billing")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_billing permission required" } });
    }
    const { organizationId } = request.auth;
    const [org, manualSub] = await Promise.all([
      fastify.prisma.organization.findUnique({ where: { id: organizationId }, select: { planTier: true } }),
      fastify.prisma.manualSubscription.findFirst({
        where: { organizationId, status: "active" },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      data: {
        planTier: org?.planTier ?? "starter",
        manual: manualSub
          ? {
              id: manualSub.id,
              status: manualSub.status,
              charges: manualSub.charges,
              chargesFrequency: manualSub.chargesFrequency,
              expiresAt: manualSub.endsAt,
            }
          : null,
      },
    };
  });

  // ── Transaction history ───────────────────────────────────────────────────
  fastify.get<{ Querystring: { page?: string } }>("/billing/transactions", async (request, reply) => {
    if (!canAccessSub(request.auth.role, request.auth.permissions, "settings_access", "settings_billing")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_billing permission required" } });
    }
    const { organizationId } = request.auth;
    const page = Math.max(1, parseInt(request.query.page ?? "1", 10));
    const pageSize = 20;
    const transactions = await fastify.prisma.transaction.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return { data: transactions, page, pageSize };
  });

  fastify.get("/billing/usage", async (request) => {
    const { organizationId } = request.auth;
    const org = await fastify.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { planTier: true },
    });
    const tier = (org?.planTier ?? "starter") as string;

    const [contacts, campaigns, chatbots, flows, customFields, teamMembers, aiChatBot, apiAccess] = await Promise.all([
      checkPlanLimit(fastify.prisma, organizationId, "contacts"),
      checkPlanLimit(fastify.prisma, organizationId, "campaigns"),
      checkPlanLimit(fastify.prisma, organizationId, "chatbots"),
      checkPlanLimit(fastify.prisma, organizationId, "flows"),
      checkPlanLimit(fastify.prisma, organizationId, "custom_fields"),
      checkPlanLimit(fastify.prisma, organizationId, "team_members"),
      isFeatureEnabled(fastify.prisma, organizationId, "ai_chat_bot"),
      isFeatureEnabled(fastify.prisma, organizationId, "api_access"),
    ]);

    const unavailable: string[] = [];
    if (!contacts.allowed) unavailable.push("contacts");
    if (!campaigns.allowed) unavailable.push("campaigns");
    if (!chatbots.allowed) unavailable.push("chatbots");
    if (!flows.allowed) unavailable.push("flows");
    if (!customFields.allowed) unavailable.push("custom_fields");
    if (!teamMembers.allowed) unavailable.push("team_members");

    return {
      data: {
        plan: tier,
        unavailableFeatures: unavailable,
        gates: {
          contacts: { current: contacts.current, limit: contacts.limit === -1 ? null : contacts.limit, allowed: contacts.allowed },
          campaigns: { current: campaigns.current, limit: campaigns.limit === -1 ? null : campaigns.limit, allowed: campaigns.allowed },
          chatbots: { current: chatbots.current, limit: chatbots.limit === -1 ? null : chatbots.limit, allowed: chatbots.allowed },
          flows: { current: flows.current, limit: flows.limit === -1 ? null : flows.limit, allowed: flows.allowed },
          custom_fields: { current: customFields.current, limit: customFields.limit === -1 ? null : customFields.limit, allowed: customFields.allowed },
          team_members: { current: teamMembers.current, limit: teamMembers.limit === -1 ? null : teamMembers.limit, allowed: teamMembers.allowed },
          ai_chat_bot: { enabled: aiChatBot },
          api_access: { enabled: apiAccess },
        },
      },
    };
  });

  // ── Razorpay ─────────────────────────────────────────────────────────────
  fastify.post<{ Body: { planId: string; amount?: number } }>(
    "/billing/razorpay/create-order",
    { config: { public: false } },
    async (request, reply) => {
      const { organizationId, role, permissions } = request.auth;
      if (!canAccessSub(role, permissions, "settings_access", "settings_billing")) {
        return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_billing permission required" } });
      }
      const { planTier, interval } = parsePlanSelector(String(request.body.planId ?? ""));
      if (!isBillableTier(planTier) || interval !== "monthly") {
        return reply.status(400).send({ error: { code: "INVALID_PLAN", message: "Unknown or unsupported plan" } });
      }
      // Platform keys only: the platform webhook can only verify orders created with them.
      const rzp = new Razorpay({
        key_id: process.env["RAZORPAY_KEY_ID"] ?? "",
        key_secret: process.env["RAZORPAY_KEY_SECRET"] ?? "",
      });
      const order = await rzp.orders.create({
        amount: PLAN_CATALOG[planTier].priceInr * 100, // server-side price; client amount is ignored
        currency: "INR",
        notes: { planId: planTier, organizationId },
      });
      return reply.send({ data: { orderId: order.id, amount: order.amount, currency: order.currency } });
    }
  );

  // ── Manual payment proof ─────────────────────────────────────────────────
  fastify.post<{ Body: { planId: string | undefined; planSelector?: string; proofUrl: string; transactionRef: string; interval?: "monthly" | "yearly" } }>(
    "/billing/manual/submit-proof",
    async (request, reply) => {
      if (!canAccessSub(request.auth.role, request.auth.permissions, "settings_access", "settings_billing")) {
        return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_billing permission required" } });
      }
      const { organizationId, userId } = request.auth;
      const { proofUrl, transactionRef } = request.body;
      // GAP-S56: accept planSelector "{tier}___interval" or plain planId
      const { planTier, interval } = request.body.planSelector
        ? parsePlanSelector(request.body.planSelector)
        : { planTier: request.body.planId as PlanTier, interval: (request.body.interval ?? "monthly") as "monthly" | "yearly" };

      if (!isBillableTier(planTier)) {
        return reply.status(400).send({ error: { code: "INVALID_PLAN", message: "Unknown plan tier" } });
      }

      if (transactionRef) {
        const duplicate = await fastify.prisma.manualSubscription.findFirst({
          where: { organizationId, transactionRef },
        });
        if (duplicate) {
          return reply.status(409).send({ error: { code: "DUPLICATE_TRANSACTION", message: "This transaction reference has already been submitted" } });
        }
      }

      // GAP-S31: delete any lingering "initiated" subs before creating a new one
      await fastify.prisma.manualSubscription.deleteMany({ where: { organizationId, status: "initiated" } });

      // GAP-S31: proration — find days remaining on current active sub, roll into new period
      const activeSub = await fastify.prisma.manualSubscription.findFirst({
        where: { organizationId, status: "active" },
        select: { endsAt: true },
      });
      const proratedDays = activeSub?.endsAt
        ? Math.max(0, Math.round((activeSub.endsAt.getTime() - Date.now()) / 86_400_000))
        : 0;
      const endsAt = calcEndsAt(interval, proratedDays);

      // GAP-S53: create with "pending" status (awaiting admin approval)
      const data = await fastify.prisma.manualSubscription.create({
        data: {
          organizationId,
          planTier,
          status: "pending",
          charges: 0,
          chargesFrequency: interval === "yearly" ? "yearly" : "monthly",
          gateway: "other",
          transactionRef: transactionRef ?? null,
          endsAt,
          remarks: JSON.stringify({ proofUrl, transactionRef }),
        },
      });

      void lookupAlertContext(fastify.prisma, organizationId, userId).then((ctx) => {
        const orgLabel = ctx.orgName || organizationId;
        notifyConveysTeam(
          {
            channel: "billing",
            fromName: "WBMSG Billing Alert",
            replyTo: ctx.userEmail || undefined,
            title: "Manual Payment Proof Submitted (Approval Needed)",
            subject: `[Manual Payment Proof] ${orgLabel} — ${planTier} (${interval})`,
            rows: [
              ["Organization", orgLabel],
              ["Organization ID", organizationId],
              ["Submitted By", ctx.userName || userId],
              ["User Email", ctx.userEmail],
              ["Plan Tier", planTier],
              ["Billing Interval", interval],
              ["Transaction Ref", transactionRef],
              ["Proof URL", proofUrl],
              ["Subscription ID", data.id],
            ],
          },
          fastify.log,
          "[BILLING] manual submit-proof alert failed",
        );
      });

      return reply.status(201).send({ data });
    }
  );

  fastify.delete("/billing/manual/cancel-request", async (request, reply) => {
    if (!canAccessSub(request.auth.role, request.auth.permissions, "settings_access", "settings_billing")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_billing permission required" } });
    }
    const { organizationId } = request.auth;
    await fastify.prisma.manualSubscription.updateMany({
      where: { organizationId, status: "active" },
      data: { status: "cancelled" },
    });
    return reply.send({ success: true });
  });

  // GAP-S53: admin approve — activates subscription, cancels any existing active
  fastify.post<{ Params: { id: string } }>("/billing/manual/:id/approve", async (request, reply) => {
    if (request.auth.role !== "superAdmin") return reply.status(403).send({ error: { code: "FORBIDDEN", message: "Platform admin only" } });
    const sub = await fastify.prisma.manualSubscription.findFirst({
      where: { id: request.params.id, status: "pending" },
    });
    if (!sub) return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Pending subscription not found" } });
    await activatePlan(fastify.prisma, {
      organizationId: sub.organizationId, planTier: sub.planTier, source: "manual_approval", gateway: sub.gateway,
      referenceId: `manual:${sub.id}`, manualSubscriptionId: sub.id,
      amountMinor: Math.round(Number(sub.charges) * 100),
    });
    void lookupAlertContext(fastify.prisma, sub.organizationId).then((ctx) => {
      const orgLabel = ctx.orgName || sub.organizationId;
      notifyConveysTeam(
        {
          channel: "billing",
          fromName: "WBMSG Billing Alert",
          title: "Manual Subscription Approved",
          subject: `[Manual Subscription Approved] ${orgLabel} — ${sub.planTier}`,
          rows: [
            ["Organization", orgLabel],
            ["Organization ID", sub.organizationId],
            ["Admin Emails", ctx.adminEmails],
            ["Plan Tier", sub.planTier],
            ["Gateway", sub.gateway],
            ["Subscription ID", sub.id],
          ],
        },
        fastify.log,
        "[BILLING] manual approve alert failed",
      );
    });
    return reply.send({ data: { activated: true } });
  });

  // GAP-S53: admin reject — moves to cancelled
  fastify.post<{ Params: { id: string } }>("/billing/manual/:id/reject", async (request, reply) => {
    if (request.auth.role !== "superAdmin") return reply.status(403).send({ error: { code: "FORBIDDEN", message: "Platform admin only" } });
    const updated = await fastify.prisma.manualSubscription.updateMany({
      where: { id: request.params.id, status: { in: ["pending", "initiated"] } },
      data: { status: "cancelled" },
    });
    if (updated.count === 0) return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Subscription not found" } });
    return reply.send({ data: { rejected: true } });
  });
};
