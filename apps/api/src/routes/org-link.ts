import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "../lib/prisma.js";
import { getParentOf, ParentLinkError, unlinkChild } from "../lib/parent-orgs.js";

const SESSION_LIMIT = 50;
const PAST_PARENT_LIMIT = 20;
const HISTORY_EVENT_LIMIT = 200;

type PastParent = { parentName: string; linkedAt: Date | null; unlinkedAt: Date; unlinkedBy: "parent" | "child" };
type Period = { parentOrganizationId: string; linkedAt: Date | null; unlinkedAt: Date; unlinkedBy: "parent" | "child" };

/** Closed link periods, newest first, from this child's own link/unlink audit rows (oldest first). The current link is not a past one. */
function pastPeriods(events: Array<{ parentOrganizationId: string; action: string; createdAt: Date }>): Period[] {
  const out: Period[] = [];
  let open: { parentOrganizationId: string; linkedAt: Date } | null = null;
  for (const e of events) {
    if (e.action === "linked") {
      open = { parentOrganizationId: e.parentOrganizationId, linkedAt: e.createdAt };
    } else if (e.action === "unlinked_by_parent" || e.action === "unlinked_by_child") {
      out.push({
        parentOrganizationId: e.parentOrganizationId,
        linkedAt: open && open.parentOrganizationId === e.parentOrganizationId ? open.linkedAt : null,
        unlinkedAt: e.createdAt,
        unlinkedBy: e.action === "unlinked_by_parent" ? "parent" : "child",
      });
      open = null;
    }
  }
  return out.reverse().slice(0, PAST_PARENT_LIMIT);
}

const notFound = (reply: FastifyReply) =>
  reply.status(404).send({ error: { code: "NOT_FOUND", message: "Not found" } });

/** Child-admin only. Both routes live under impersonation-guard blocked prefixes. */
async function childAdminGuard(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply | undefined> {
  if (request.auth.role !== "admin") {
    return reply.status(403).send({ error: { code: "FORBIDDEN", message: "Only an organization admin can do this" } });
  }
  return undefined;
}

/** Number of messages a content read returned; anything else in the audit metadata stays private. */
function readCount(metadata: unknown): number | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const count = (metadata as Record<string, unknown>)["count"];
  return typeof count === "number" && Number.isFinite(count) ? count : null;
}

export const orgLinkRoutes: FastifyPluginAsync = async (fastify) => {
  // Who is my parent, when did parent users open my account, and when did they read my messages (D13).
  // Name only: never the parent's id, settings, tokens or users, never a session's token, ip, user agent
  // or elevation reason, and never a content read's cursor or message ids.
  fastify.get("/organization/parent-link", { preHandler: childAdminGuard }, async (request, reply) => {
    const organizationId = request.auth.organizationId;
    const parent = await getParentOf(prisma, organizationId);
    const logs = await prisma.impersonationLog.findMany({
      where: { organizationId, actorOrganizationId: { not: null } },
      orderBy: { startedAt: "desc" },
      take: SESSION_LIMIT,
      select: { id: true, actorId: true, startedAt: true, endedAt: true, mode: true },
    });
    const reads = await prisma.parentAuditEvent.findMany({
      where: { childOrganizationId: organizationId, action: "content_read" },
      orderBy: { createdAt: "desc" },
      take: SESSION_LIMIT,
      select: { createdAt: true, actorUserId: true, metadata: true },
    });
    // Past parents: this child's own link history only. Names come from organizations; ids never leave the server.
    const history = await prisma.parentAuditEvent.findMany({
      where: { childOrganizationId: organizationId, action: { in: ["linked", "unlinked_by_parent", "unlinked_by_child"] } },
      orderBy: { createdAt: "desc" },
      take: HISTORY_EVENT_LIMIT,
      select: { parentOrganizationId: true, action: true, createdAt: true },
    });
    const periods = pastPeriods([...history].reverse());
    const parentIds = [...new Set(periods.map((p) => p.parentOrganizationId))];
    const parentRows = parentIds.length
      ? await prisma.organization.findMany({ where: { id: { in: parentIds } }, select: { id: true, name: true } })
      : [];
    const parentNames = new Map(parentRows.map((o) => [o.id, o.name]));
    const pastParents: PastParent[] = periods.map((p) => ({
      parentName: parentNames.get(p.parentOrganizationId) || "Former parent",
      linkedAt: p.linkedAt,
      unlinkedAt: p.unlinkedAt,
      unlinkedBy: p.unlinkedBy,
    }));
    const actorIds = [
      ...new Set([...logs.map((l) => l.actorId), ...reads.map((r) => r.actorUserId).filter((id): id is string => !!id)]),
    ];
    const actors = actorIds.length
      ? await prisma.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, fullName: true } })
      : [];
    const names = new Map(actors.map((u) => [u.id, u.fullName]));
    return reply.send({
      data: {
        parent: parent ? { name: parent.name } : null,
        pastParents,
        sessions: logs.map((l) => ({
          id: l.id,
          startedAt: l.startedAt,
          endedAt: l.endedAt,
          mode: l.mode,
          actorName: names.get(l.actorId) || "Parent user",
        })),
        contentReads: reads.map((r) => ({
          at: r.createdAt,
          actorName: (r.actorUserId && names.get(r.actorUserId)) || "Parent user",
          count: readCount(r.metadata),
        })),
      },
    });
  });

  fastify.post("/organization/leave-parent", { preHandler: childAdminGuard }, async (request, reply) => {
    try {
      await unlinkChild(prisma, request.auth.organizationId, "child", request.auth.userId);
    } catch (err) {
      if (err instanceof ParentLinkError) {
        if (err.code === "NOT_A_CHILD") {
          return reply.status(409).send({ error: { code: "NOT_LINKED", message: "This organization has no parent account." } });
        }
        if (err.code === "ORG_NOT_FOUND") return notFound(reply);
      }
      throw err;
    }
    return reply.send({ data: { left: true } });
  });
};
