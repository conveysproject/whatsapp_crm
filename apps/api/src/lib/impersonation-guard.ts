import fp from "fastify-plugin";
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";

/**
 * Route classification for super-admin impersonation sessions.
 *
 * Every non-GET/HEAD/OPTIONS authenticated route MUST be classified here; the
 * test in impersonation-guard.test.ts fails when a new route is not. Anything
 * unclassified is denied at runtime (deny by default), even in edit mode.
 *
 *  - READ_LIKE_POST: POST routes that do not change tenant-visible state
 *    (AI generation, previews). Allowed in read-only mode.
 *  - BLOCKED_PREFIXES / BLOCKED_ROUTES / any DELETE: never allowed while
 *    impersonating, even in edit mode (IMPERSONATION_BLOCKED).
 *  - EDIT_ROUTES: writes allowed only in edit mode.
 *
 * Keys are "METHOD /full/route/pattern" exactly as registered.
 */

export const READ_LIKE_POST: ReadonlySet<string> = new Set([
  "POST /v1/conversations/:id/summarize",
  "POST /v1/conversations/:id/suggestions",
  "POST /v1/messages/:id/analyze",
  "POST /v1/ai/smart-replies",
  "POST /v1/ai/intent",
  "POST /v1/ai/rag-answer",
  "POST /v1/ai/creator/template/generate",
  "POST /v1/ai/creator/template/refine",
  "POST /v1/ai/creator/template/image",
  "POST /v1/ai/creator/flow/generate",
  "POST /v1/ai/creator/flow/refine",
  "POST /v1/segments/preview",
  "POST /v1/segments/:id/evaluate",
  // Meta cache refresh (product decision, same as the whatsapp-account syncs below): reads templates
  // from Meta with the tenant token and upserts the tenant's cached Template rows. Never deletes,
  // sends or changes anything at Meta.
  "POST /v1/templates/sync",
]);

/** Whole route families that are off-limits while impersonating (any method). */
export const BLOCKED_PREFIXES: readonly string[] = [
  "/v1/auth", // own auth: impersonators never change the target's password or sessions
  "/v1/campaigns", // campaigns and bulk sends
  "/v1/billing", // billing and plans
  "/v1/users", // users, roles, permissions, push tokens, availability (presence)
  "/v1/roles",
  "/v1/teams",
  "/v1/invitations",
  "/v1/super-admins",
  "/v1/admin", // platform admin routes are for the real super admin only
  "/v1/whatsapp-account", // WhatsApp credentials / connection
  "/v1/webhook-endpoints", // API credentials / signing secrets
  "/v1/api-credentials", // public API credentials / auth tokens
  "/v1/webhook-actions",
  "/v1/vendor-settings",
  "/v1/chat-widget", // live website chat widget config & uploads stay tenant-owned
  "/v1/organizations", // org settings and branding
  "/v1/onboarding",
  "/v1/notifications", // marking notifications read is visible to the tenant
  "/v1/register",
  // Parent/child organizations: managing links and client invitations is never an impersonation action.
  "/v1/parent",
  "/v1/client-invitations",
  "/v1/organization/parent-link",
  "/v1/organization/leave-parent", // an impersonator must never unlink the child
];

/**
 * Extra families that are off-limits for sessions started by a PARENT organization admin (any method,
 * even in edit mode). A parent must never reach other parent features through a child (no nested
 * sessions, no invitations, no link changes) and never read a child's stored secrets.
 */
export const PARENT_SESSION_BLOCKED_PREFIXES: readonly string[] = [
  "/v1/parent",
  "/v1/client-invitations",
  "/v1/organization/parent-link",
  "/v1/organization/leave-parent",
  "/v1/api-credentials", // GETs list the child's public API keys
  "/v1/invitations",
  "/v1/webhook-actions", // signing secrets and headers
  // NOT here on purpose: /v1/users and /v1/vendor-settings GETs (the web app loads GET /v1/users/me and
  // pickers; vendor-settings GET already strips whatsapp_access_token). Their writes stay blocked by
  // BLOCKED_PREFIXES.
];

/**
 * Exact routes inside a blocked family that are allowed in read-only mode (product decision):
 * they only READ from Meta with the tenant token and refresh the tenant's cached copy
 * (vendor_settings values and "last synced" times). They change nothing at Meta and no credentials.
 * Everything else under /v1/whatsapp-account (connect, disconnect, register-phone, 2-step, profile edits) stays blocked.
 */
export const BLOCKED_PREFIX_EXCEPTIONS: ReadonlySet<string> = new Set([
  "POST /v1/whatsapp-account/sync-all",
  "POST /v1/whatsapp-account/sync-phone-numbers",
]);

/**
 * Families whose GETs are blocked for impersonated sessions (defense in depth):
 * /v1/admin and /v1/super-admins are platform-only data, never tenant-facing.
 * NOTE: /v1/vendor-settings and /v1/webhook-actions appear in BLOCKED_PREFIXES (non-GET writes are
 * blocked) but their GETs are readable and audited, see SECRET_READ_PREFIXES below.
 * GET /v1/webhook-endpoints (secret not selected) and /v1/whatsapp-account/* GETs
 * (profile data only, no tokens) were reviewed and stay readable.
 */
export const BLOCKED_GET_PREFIXES: readonly string[] = [
  "/v1/auth", // own auth: session lists and security overview belong to the target's own sessions only
  "/v1/admin",
  "/v1/super-admins",
  "/v1/organizations/email-settings", // client email provider settings: no reads while impersonating
];

/**
 * GET families that return tenant secrets (WhatsApp access token, webhook secrets/headers).
 * Super admins may read them in support sessions (product decision), but every read is audited
 * fail-closed. Route pattern only, never the values.
 */
export const SECRET_READ_PREFIXES: readonly string[] = [
  "/v1/vendor-settings",
  "/v1/webhook-actions",
];

/**
 * Individual routes that are blocked (stealth: assignment and status are tenant-visible state
 * changes with notifications/flow triggers, so they are blocked in every mode).
 * Mark-as-read and typing are EDIT_ROUTES whose handlers are explicit no-ops while impersonating.
 */
export const BLOCKED_ROUTES: ReadonlySet<string> = new Set([
  // Automations / customer sends beyond the single-reply limit.
  "POST /v1/templates/:id/send-to-contact",
  "POST /v1/contacts/import/start", // bulk contact creation job (may fire automations)
  "PATCH /v1/flows/:id", // can activate a flow (isActive)
  "POST /v1/flows/:id/test", // runs a flow against a real contact
  "PATCH /v1/chatbots/:id", // can activate a chatbot (isActive)
  "POST /v1/chatbots/:id/activate",
  "POST /v1/conversations/:id/assign",
  "POST /v1/conversations/:id/status",
  "POST /v1/messages/gaps/requeue",
  // Automation rules that fire customer-facing replies.
  "POST /v1/auto-replies",
  "PATCH /v1/auto-replies/:id",
  "PUT /v1/automation/settings/ooo",
  "PUT /v1/automation/settings/welcome",
  "PUT /v1/automation/settings/delayed",
]);

/** Writes allowed in edit mode only. */
export const EDIT_ROUTES: ReadonlySet<string> = new Set([
  // Handlers return the normal success shape WITHOUT writing or emitting while impersonating.
  "POST /v1/conversations/:id/read",
  "POST /v1/conversations/:id/typing",
  "POST /v1/conversations/:id/messages",
  "POST /v1/chatbots/:id/quick-send/:contactId",
  "POST /v1/contacts",
  "PATCH /v1/contacts/:id",
  "POST /v1/contacts/:id/block",
  "POST /v1/contacts/:id/unblock",
  "POST /v1/contacts/:id/toggle-bot",
  "PUT /v1/contacts/:id/notes",
  "PUT /v1/contacts/:id/assign",
  "POST /v1/contacts/:id/events",
  "POST /v1/contacts/bulk/assign-groups",
  "POST /v1/contacts/bulk/assign-tags",
  "PUT /v1/contacts/saved-filter",
  "POST /v1/contacts/import/upload",
  "POST /v1/contacts/import/analyze",
  "POST /v1/contacts/custom-fields",
  "PATCH /v1/contacts/custom-fields/:id",
  "POST /v1/segments",
  "PATCH /v1/segments/:id",
  "POST /v1/templates",
  "POST /v1/templates/:id/submit",
  "PATCH /v1/templates/:id",
  "POST /v1/pipelines",
  "PATCH /v1/pipelines/:id",
  "POST /v1/deals",
  "PATCH /v1/deals/:id",
  "PATCH /v1/deals/:id/stage",
  "POST /v1/routing-rules",
  "PATCH /v1/routing-rules/:id",
  "POST /v1/messages/:id/transcribe",
  "POST /v1/flows",
  "POST /v1/flows/:id/duplicate",
  "POST /v1/chatbots",
  "POST /v1/canned-responses",
  "PUT /v1/canned-responses/:id",
  "POST /v1/nt-campaign-presets",
  "PUT /v1/nt-campaign-presets/:id",
  "POST /v1/contact-groups",
  "PUT /v1/contact-groups/:id",
  "POST /v1/contact-groups/:id/archive",
  "POST /v1/contact-groups/:id/unarchive",
  "POST /v1/contact-groups/:id/contacts",
  "POST /v1/contact-groups/build",
  "POST /v1/saved-filters",
  "PUT /v1/saved-filters/:id",
  "POST /v1/auto-replies/:id/duplicate",
  "PATCH /v1/tags/:tag",
  "PUT /v1/conversations/:id/label",
  "PUT /v1/inbox-labels/:id",
  "POST /v1/media/upload",
  "POST /v1/info-materials",
  "PATCH /v1/info-materials/:id",
  "POST /v1/media-assets",
  "POST /v1/media-assets/upload",
  "PUT /v1/media-assets/:id",
  "POST /v1/lead-statuses",
  "PATCH /v1/lead-statuses/reorder",
  "PATCH /v1/lead-statuses/:id",
  "POST /v1/contact-assignment-rules",
  "PATCH /v1/contact-assignment-rules/:id",
  "PUT /v1/automation/business-hours",
  "PUT /v1/automation/settings/intent-matching",
]);

/** Handlers are explicit no-ops while impersonating; read-only sessions get the same 204 so the inbox does not error. */
export const SILENT_NOOP_ROUTES: ReadonlySet<string> = new Set([
  "POST /v1/conversations/:id/read",
  "POST /v1/conversations/:id/typing",
]);

/**
 * Read-like POSTs that still write to the tenant's cached data, so each call is audited fail-closed
 * (action "impersonation.sync", route pattern only). Must also be listed in READ_LIKE_POST.
 */
export const AUDITED_READ_LIKE_POST: ReadonlySet<string> = new Set([
  "POST /v1/templates/sync",
]);

/** True for a safe-method request to a secret-bearing family (audited, see SECRET_READ_PREFIXES). */
export function isSecretRead(method: string, pattern: string): boolean {
  return SAFE_METHODS.has(method.toUpperCase()) && matchesPrefix(SECRET_READ_PREFIXES, pattern);
}

export type RouteClass = "read-like" | "blocked" | "edit" | "unclassified";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function matchesPrefix(prefixes: readonly string[], pattern: string): boolean {
  return prefixes.some((p) => pattern === p || pattern.startsWith(`${p}/`));
}
function isBlockedPrefix(pattern: string): boolean {
  return matchesPrefix(BLOCKED_PREFIXES, pattern);
}

/** Classify a registered route (method + full pattern). Safe methods are "read-like". */
export function classifyRoute(method: string, pattern: string, parentSession = false): RouteClass {
  const m = method.toUpperCase();
  if (parentSession && matchesPrefix(PARENT_SESSION_BLOCKED_PREFIXES, pattern)) return "blocked";
  if (SAFE_METHODS.has(m)) return matchesPrefix(BLOCKED_GET_PREFIXES, pattern) ? "blocked" : "read-like";
  const key = `${m} ${pattern}`;
  // Blocked wins over everything: all DELETEs, blocked families and routes.
  if (m === "DELETE" || BLOCKED_ROUTES.has(key)) return "blocked";
  if (BLOCKED_PREFIX_EXCEPTIONS.has(key)) return "read-like";
  if (isBlockedPrefix(pattern)) return "blocked";
  if (READ_LIKE_POST.has(key)) return "read-like";
  if (EDIT_ROUTES.has(key)) return "edit";
  return "unclassified";
}

const impersonationGuardPlugin: FastifyPluginAsync = async (fastify) => {
  /** Platform audit is FAIL-CLOSED: awaited before the handler; on failure the request is refused with 503. */
  async function auditOrRefuse(
    request: FastifyRequest,
    reply: FastifyReply,
    adminId: string,
    action: string,
    pattern: string,
    parentOrganizationId?: string,
  ): Promise<boolean> {
    try {
      if (!fastify.prisma) throw new Error("prisma unavailable");
      // Route pattern only: never bodies, query strings or secret values.
      await fastify.prisma.adminAuditLog.create({
        data: {
          actorId: adminId,
          action,
          targetType: "user",
          targetId: request.auth.userId,
          metadata: {
            method: request.method,
            route: pattern,
            organizationId: request.auth.organizationId,
            ...(parentOrganizationId ? { parentOrganizationId } : {}),
          },
          ipAddress: request.ip ?? null,
          userAgent: request.headers["user-agent"] ?? null,
        },
      });
      return true;
    } catch (err) {
      request.log.error({ err }, "impersonation: audit write failed, request refused");
      await reply.status(503).send({
        error: { code: "AUDIT_UNAVAILABLE", message: "Audit log unavailable; action refused" },
      });
      return false;
    }
  }

  // Registered AFTER the auth plugin so request.auth.impersonation is populated.
  fastify.addHook("preHandler", async (request, reply) => {
    const imp = request.auth?.impersonation;
    if (!imp) return;
    const pattern = request.routeOptions?.url;
    if (!pattern) return; // unmatched route: 404 handler, nothing to guard

    const parentOrgId = imp.parentOrganizationId;
    const cls = classifyRoute(request.method, pattern, parentOrgId !== undefined);
    if (cls === "read-like") {
      if (isSecretRead(request.method, pattern)) {
        if (!(await auditOrRefuse(request, reply, imp.adminId, "impersonation.secret_read", pattern, parentOrgId))) return reply;
      } else if (AUDITED_READ_LIKE_POST.has(`${request.method.toUpperCase()} ${pattern}`)) {
        if (!(await auditOrRefuse(request, reply, imp.adminId, "impersonation.sync", pattern, parentOrgId))) return reply;
      }
      return;
    }
    if (cls === "unclassified") {
      request.log.warn({ method: request.method, pattern }, "impersonation: unclassified route denied");
    }
    if (cls === "blocked" || cls === "unclassified") {
      return reply.status(403).send({
        error: { code: "IMPERSONATION_BLOCKED", message: "This action is not allowed during impersonation" },
      });
    }
    // cls === "edit"
    if (imp.mode !== "edit") {
      if (SILENT_NOOP_ROUTES.has(`${request.method.toUpperCase()} ${pattern}`)) return reply.status(204).send();
      return reply.status(403).send({
        error: { code: "IMPERSONATION_READ_ONLY", message: "Impersonation session is read-only" },
      });
    }
    // Edit-mode write: audited before the handler runs.
    if (!(await auditOrRefuse(request, reply, imp.adminId, "impersonation.request", pattern, parentOrgId))) return reply;
  });
};

export default fp(impersonationGuardPlugin);
