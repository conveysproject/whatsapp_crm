import { randomUUID } from "node:crypto";
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "../lib/prisma.js";
import { canAccess } from "../lib/permissions.js";
import { canBeParent, linkChild, ParentLinkError } from "../lib/parent-orgs.js";
import { createWorkspace } from "../lib/create-workspace.js";
import { notifySiteRegistration } from "../lib/registration-alert.js";
import { lookupAlertContext, notifyConveysTeam } from "../lib/team-alert.js";
import { authClientIp } from "../auth/limits.js";
import { verifyBearer } from "../auth/identity.js";
import { normalizeEmail } from "../auth/ids.js";
import { isEmailConfigured } from "../lib/mail.js";
import { sendOrgMail } from "../lib/email/org-mail.js";
import {
  buildClientInvitationEmail,
  clientInvitationAcceptUrl,
  clientInvitationSubject,
} from "../lib/invitation-email.js";
import { previewBrandPayload } from "../lib/brand.js";
import { activeBrand, brandForOrg } from "../lib/email-brand.js";

class InvitationGone extends Error {}

const notFound = (reply: FastifyReply) =>
  reply.status(404).send({ error: { code: "NOT_FOUND", message: "Not found" } });
const invalidToken404 = (reply: FastifyReply) =>
  reply.status(404).send({ error: { code: "INVALID_TOKEN", message: "Invitation not found or expired" } });

/** Permission and parent-capability gate for the parent-side (authenticated) routes. D15: the admin role only. */
async function parentGuard(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply | undefined> {
  const { role, permissions, organizationId } = request.auth;
  if (role !== "admin" || !canAccess(role, permissions, "parent_access")) {
    return reply.status(403).send({ error: { code: "FORBIDDEN", message: "parent_access permission required" } });
  }
  if (!(await canBeParent(prisma, organizationId))) {
    return reply
      .status(403)
      .send({ error: { code: "NOT_A_PARENT", message: "This organization cannot invite client accounts." } });
  }
  return undefined;
}

export const tokenParamsSchema = {
  type: "object",
  properties: { token: { type: "string", maxLength: 200 } },
  required: ["token"],
} as const;
const tokenParams = tokenParamsSchema;

export const clientInvitationRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: { email: string } }>(
    "/client-invitations",
    {
      config: { rateLimit: { hook: "preHandler", max: 30, timeWindow: "1 hour", keyGenerator: (req) => `client-invite:${req.auth?.organizationId ?? req.ip}` } },
      preHandler: parentGuard,
      schema: {
        body: {
          type: "object",
          required: ["email"],
          properties: { email: { type: "string", format: "email" } },
        },
      },
    },
    async (request, reply) => {
      const parentOrganizationId = request.auth.organizationId;
      const email = normalizeEmail(request.body.email);

      // No user-by-email lookup here: it would reveal which emails have accounts in other tenants.
      // An existing account is rejected at accept time (ALREADY_MEMBER).
      const existing = await prisma.clientInvitation.findFirst({
        where: { parentOrganizationId, email, status: "pending", expiresAt: { gt: new Date() } },
        select: { id: true },
      });
      if (existing) {
        return reply
          .status(409)
          .send({ error: { code: "INVITE_EXISTS", message: "A pending invitation for this email already exists." } });
      }

      const invitation = await prisma.clientInvitation.create({
        data: {
          parentOrganizationId,
          email,
          token: randomUUID(),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          createdBy: request.auth.userId,
        },
      });
      const parent = await prisma.organization.findUnique({ where: { id: parentOrganizationId }, select: { name: true } });

      let emailSent = false;
      try {
        if (isEmailConfigured()) {
          // The invitee sees the inviting parent's brand when it is approved, else the WBMSG default.
          const brand = activeBrand(await brandForOrg(prisma, parentOrganizationId));
          await sendOrgMail(prisma, {
            orgId: parentOrganizationId,
            logger: request.log,
            to: invitation.email,
            subject: clientInvitationSubject(brand),
            html: buildClientInvitationEmail({
              parentName: parent?.name ?? (brand ? brand.name : "A WBMSG customer"),
              acceptUrl: clientInvitationAcceptUrl(invitation.token),
              ...(brand ? { brand } : {}),
            }),
            brand: brand ?? null,
          });
          emailSent = true;
        } else {
          request.log.warn("client invitation email skipped: mail not configured");
        }
      } catch (err) {
        request.log.error({ err }, "client invitation email failed");
      }
      // The token only travels by email; never return it to the caller.
      const data = { ...invitation, token: undefined };
      return reply.status(201).send({ data, emailSent });
    },
  );

  fastify.get("/client-invitations", { preHandler: parentGuard }, async (request, reply) => {
    const rows = await prisma.clientInvitation.findMany({
      where: { parentOrganizationId: request.auth.organizationId },
      select: { id: true, email: true, status: true, expiresAt: true, createdAt: true, acceptedOrgId: true },
      orderBy: { createdAt: "desc" },
    });
    const now = new Date();
    return reply.send({
      data: rows.map((r) => ({ ...r, status: r.status === "pending" && r.expiresAt < now ? "expired" : r.status })),
    });
  });

  fastify.delete<{ Params: { id: string } }>(
    "/client-invitations/:id",
    {
      preHandler: parentGuard,
      schema: { params: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
    },
    async (request, reply) => {
      const r = await prisma.clientInvitation.updateMany({
        where: { id: request.params.id, parentOrganizationId: request.auth.organizationId, status: "pending" },
        data: { status: "revoked" },
      });
      if (r.count !== 1) return notFound(reply);
      return reply.status(204).send();
    },
  );

  // Public. Unknown, used, revoked and expired tokens are indistinguishable.
  fastify.get<{ Params: { token: string } }>(
    "/client-invitations/:token",
    { config: { public: true }, schema: { params: tokenParams } },
    async (request, reply) => {
      const invitation = await prisma.clientInvitation.findUnique({ where: { token: request.params.token } });
      if (!invitation || invitation.status !== "pending" || invitation.expiresAt < new Date()) {
        return invalidToken404(reply);
      }
      const parent = await prisma.organization.findUnique({
        where: { id: invitation.parentOrganizationId },
        select: { name: true },
      });
      // A parent that lost the capability looks exactly like a bad token: the accept routes already refuse such
      // invitations, so the preview must not advertise one.
      if (!parent || !(await canBeParent(prisma, invitation.parentOrganizationId))) return invalidToken404(reply);
      // Only the holder of the emailed token sees this: it picks "set a password" vs "sign in" on the accept page.
      const account = await prisma.authAccount.findUnique({
        where: { email: normalizeEmail(invitation.email) },
        select: { id: true },
      });
      const brand = await previewBrandPayload(prisma, invitation.parentOrganizationId, request.log);
      return reply.send({ data: { parentName: parent.name, email: invitation.email, accountExists: account !== null, brand } });
    },
  );

  fastify.post<{ Params: { token: string }; Body: { fullName: string; organizationName: string; mobileNumber?: string } }>(
    "/client-invitations/:token/accept",
    {
      config: { public: true },
      schema: {
        params: tokenParams,
        body: {
          type: "object",
          required: ["fullName", "organizationName"],
          properties: {
            fullName: { type: "string", minLength: 1, maxLength: 255 },
            organizationName: { type: "string", minLength: 1, maxLength: 255 },
            mobileNumber: { type: "string", maxLength: 30 },
          },
        },
      },
    },
    async (request, reply) => {
      let userId: string;
      try {
        ({ userId } = await verifyBearer(request.headers.authorization));
      } catch {
        return reply.status(401).send({ error: { code: "UNAUTHORIZED", message: "Please sign in." } });
      }
      const invalid = () =>
        reply.status(400).send({ error: { code: "INVALID_TOKEN", message: "Invitation is invalid or expired" } });
      const invitation = await prisma.clientInvitation.findUnique({ where: { token: request.params.token } });
      if (!invitation || invitation.status !== "pending" || invitation.expiresAt < new Date()) return invalid();

      const account = await prisma.authAccount.findUnique({ where: { id: userId }, select: { email: true } });
      if (!account || normalizeEmail(account.email) !== normalizeEmail(invitation.email)) {
        return reply
          .status(403)
          .send({ error: { code: "EMAIL_MISMATCH", message: "This invitation was sent to a different email." } });
      }
      const alreadyMember = () =>
        reply.status(409).send({ error: { code: "ALREADY_MEMBER", message: "You already belong to a workspace." } });
      if (await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })) return alreadyMember();

      const { fullName, organizationName, mobileNumber } = request.body;
      try {
        const organizationId = await prisma.$transaction(async (tx) => {
          const { organizationId: childId } = await createWorkspace(tx, {
            userId,
            email: normalizeEmail(account.email),
            fullName,
            business: {
              companyName: organizationName,
              companyWebsite: "",
              companyLocation: "",
              industry: "",
              subCategory: "",
              revenue: "",
            },
          });
          if (mobileNumber) await tx.user.update({ where: { id: userId }, data: { mobileNumber } });
          await linkChild(tx, invitation.parentOrganizationId, childId, userId);
          // Single use: only one of two concurrent accepts can flip pending -> accepted, and never after expiry.
          const claimed = await tx.clientInvitation.updateMany({
            where: { id: invitation.id, status: "pending", expiresAt: { gt: new Date() } },
            data: { status: "accepted", acceptedOrgId: childId },
          });
          if (claimed.count !== 1) throw new InvitationGone();
          return childId;
        });
        notifySiteRegistration(
          {
            source: "Client Invitation Workspace Setup",
            userId,
            email: normalizeEmail(account.email),
            fullName,
            mobileNumber: mobileNumber ?? null,
            emailVerified: true,
            role: "admin",
            organizationId,
            parentOrganizationId: invitation.parentOrganizationId,
            business: { companyName: organizationName },
            ipAddress: authClientIp(request),
            userAgent: request.headers["user-agent"] ?? null,
          },
          fastify.log,
        );
        return reply.status(201).send({ data: { organizationId } });
      } catch (err) {
        if (err instanceof InvitationGone) return invalid();
        if (err instanceof ParentLinkError) {
          return reply.status(409).send({
            error: { code: "PARENT_UNAVAILABLE", message: "The inviting company can no longer accept client accounts." },
          });
        }
        if ((err as { code?: unknown })?.code === "P2002") return alreadyMember();
        throw err;
      }
    },
  );

  // Public like accept (the global auth plugin skips it; the Bearer is verified here). Links the caller's OWN existing
  // organization: the org id never comes from the request. Only that org's admin, with the invited email, can do it.
  fastify.post<{ Params: { token: string } }>(
    "/client-invitations/:token/link-existing",
    { config: { public: true }, schema: { params: tokenParams } },
    async (request, reply) => {
      // Public routes skip the impersonation guard, so refuse an impersonation header here (same as account routes).
      if (request.headers["x-impersonate-token"] !== undefined) {
        return reply.status(403).send({
          error: { code: "IMPERSONATION_BLOCKED", message: "Not available while viewing as another user." },
        });
      }
      let userId: string;
      try {
        const bearer = await verifyBearer(request.headers.authorization);
        // Same as a normal session: an admin-console token is not a workspace user.
        if (bearer.typ !== "user") throw new Error("wrong token type");
        userId = bearer.userId;
      } catch {
        return reply.status(401).send({ error: { code: "UNAUTHORIZED", message: "Please sign in." } });
      }
      const invalid = () =>
        reply.status(400).send({ error: { code: "INVALID_TOKEN", message: "Invitation is invalid or expired" } });
      const invitation = await prisma.clientInvitation.findUnique({ where: { token: request.params.token } });
      if (!invitation || invitation.status !== "pending" || invitation.expiresAt < new Date()) return invalid();

      const account = await prisma.authAccount.findUnique({ where: { id: userId }, select: { email: true } });
      if (!account || normalizeEmail(account.email) !== normalizeEmail(invitation.email)) {
        return reply
          .status(403)
          .send({ error: { code: "EMAIL_MISMATCH", message: "This invitation was sent to a different email." } });
      }
      const member = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true, role: true, isActive: true, deletedAt: true },
      });
      if (!member) {
        return reply
          .status(409)
          .send({ error: { code: "NO_WORKSPACE", message: "This account has no workspace yet. Accept the invitation normally." } });
      }
      // Only an active, non-deleted admin (the auth plugin's own session rule) can consent for the workspace.
      if (member.role !== "admin" || !member.isActive || member.deletedAt !== null) {
        return reply
          .status(403)
          .send({ error: { code: "NOT_ADMIN", message: "Only your workspace admin can link this workspace." } });
      }
      const childUnavailable = () =>
        reply.status(409).send({ error: { code: "CHILD_UNAVAILABLE", message: "This workspace cannot be linked right now." } });
      // A parent-enabled workspace cannot become a client (it would silently lose its own parent capability).
      const ownOrg = await prisma.organization.findUnique({ where: { id: member.organizationId }, select: { isParent: true } });
      if (!ownOrg || ownOrg.isParent) return childUnavailable();
      const parentUnavailable = () =>
        reply.status(409).send({
          error: { code: "PARENT_UNAVAILABLE", message: "The inviting company can no longer accept client accounts." },
        });
      if (!(await canBeParent(prisma, invitation.parentOrganizationId))) return parentUnavailable();

      try {
        await prisma.$transaction(async (tx) => {
          await linkChild(tx, invitation.parentOrganizationId, member.organizationId, userId, {
            via: "invitation_existing_org",
          });
          // Single use: compare-and-set, so two concurrent confirms (or an expiry) leave exactly one winner.
          const claimed = await tx.clientInvitation.updateMany({
            where: { id: invitation.id, status: "pending", expiresAt: { gt: new Date() } },
            data: { status: "accepted", acceptedOrgId: member.organizationId },
          });
          if (claimed.count !== 1) throw new InvitationGone();
        });
        void Promise.all([
          lookupAlertContext(prisma, member.organizationId, userId),
          lookupAlertContext(prisma, invitation.parentOrganizationId),
        ]).then(([childCtx, parentCtx]) => {
          const childLabel = childCtx.orgName || member.organizationId;
          const parentLabel = parentCtx.orgName || invitation.parentOrganizationId;
          notifyConveysTeam(
            {
              fromName: "WBMSG Partner Alert",
              replyTo: account.email || undefined,
              title: "Existing Client Organization Linked to Parent",
              subject: `[Client Org Linked] ${childLabel} → ${parentLabel}`,
              rows: [
                ["Client Organization", childLabel],
                ["Client Organization ID", member.organizationId],
                ["Parent Organization", parentLabel],
                ["Parent Organization ID", invitation.parentOrganizationId],
                ["Confirmed By", childCtx.userName || userId],
                ["User Email", account.email],
                ["User Phone", childCtx.userPhone],
                ["IP Address", authClientIp(request)],
              ],
            },
            fastify.log,
            "[CLIENT-INVITE] link-existing alert failed",
          );
        });
        return reply.send({ data: { organizationId: member.organizationId } });
      } catch (err) {
        if (err instanceof InvitationGone) return invalid();
        if (err instanceof ParentLinkError) {
          if (err.code === "CHILD_ALREADY_LINKED" || err.code === "CHILD_HAS_CHILDREN") {
            return childUnavailable();
          }
          return parentUnavailable();
        }
        throw err;
      }
    },
  );
};
