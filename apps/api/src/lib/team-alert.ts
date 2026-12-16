import { sendMail } from "./mail.js";

export type AlertChannel = "general" | "billing";

export interface TeamAlertRow {
  label: string;
  value: string | number | boolean | null | undefined;
}

export interface BuildTeamAlertInput {
  title: string;
  subject: string;
  rows: Array<[string, string | number | boolean | null | undefined]>;
  fromName?: string;
  replyTo?: string | null;
  channel?: AlertChannel;
  to?: string;
  occurredAt?: Date;
  timeLabel?: string;
}

export interface BuiltTeamAlert {
  to: string;
  fromName: string;
  replyTo?: string;
  subject: string;
  html: string;
}

export interface AlertContext {
  orgName: string;
  orgPhone: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  adminEmails: string;
}

const MAX_COOLDOWN_ENTRIES = 1000;
const cooldownCache = new Map<string, number>();

/** Escapes HTML special characters for safe inclusion in alert emails. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Normalizes an optional scalar value into trimmed string form. */
export function cleanAlertValue(v: string | number | boolean | null | undefined): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v).trim();
}

/** Formats a Date in IST (`Asia/Kolkata`) for team operations emails. */
export function formatIst(d: Date): string {
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "medium",
    hour12: true,
  });
}

/** Resolves the internal Conveys alert destination address. */
export function getConveysAlertEmail(channel: AlertChannel = "general"): string {
  if (channel === "billing") {
    return (
      process.env["BILLING_OWNER_EMAIL"]?.trim() ||
      process.env["CONTACT_TO_EMAIL"]?.trim() ||
      "info@conveys.in"
    );
  }
  return process.env["CONTACT_TO_EMAIL"]?.trim() || "info@conveys.in";
}

/** Builds a clean HTML table alert email for Conveys operations. */
export function buildTeamAlertEmail(input: BuildTeamAlertInput): BuiltTeamAlert {
  const now = input.occurredAt ?? new Date();
  const to = input.to?.trim() || getConveysAlertEmail(input.channel);
  const replyTo = cleanAlertValue(input.replyTo);
  const timePrefix = input.timeLabel?.trim() || "Occurred";

  const rows: Array<[string, string]> = input.rows
    .map(([k, v]): [string, string] => [k, cleanAlertValue(v)])
    .filter(([, v]) => v.length > 0);

  const hasUtcRow = rows.some(([k]) => k.includes("(UTC)"));
  if (!hasUtcRow) {
    rows.push([`${timePrefix} At (IST)`, `${formatIst(now)} IST`]);
    rows.push([`${timePrefix} At (UTC)`, now.toISOString()]);
  }

  const htmlRows = rows
    .map(
      ([key, value]) =>
        `<tr>` +
        `<td style="padding:6px 12px 6px 0;font-weight:600;color:#374151;vertical-align:top;white-space:nowrap;">${escapeHtml(key)}</td>` +
        `<td style="padding:6px 0;color:#111827;word-break:break-word;">${escapeHtml(value)}</td>` +
        `</tr>`,
    )
    .join("\n");

  const html =
    `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#111827;">` +
    `<h2 style="margin:0 0 12px;font-size:16px;color:#111827;">${escapeHtml(input.title)}</h2>` +
    `<table style="border-collapse:collapse;width:100%;max-width:640px;">${htmlRows}</table>` +
    `</div>`;

  return {
    to,
    fromName: input.fromName?.trim() || "WBMSG Platform Alert",
    ...(replyTo ? { replyTo } : {}),
    subject: input.subject,
    html,
  };
}

/** Fires an internal Conveys team email without ever throwing or blocking requests. */
export function notifyConveysTeam(
  input: BuildTeamAlertInput,
  logger?: { warn: (obj: unknown, msg: string) => void },
  logMsg = "[CONVEYS-ALERT] email failed",
): void {
  const payload = buildTeamAlertEmail(input);
  void Promise.resolve()
    .then(() => sendMail(payload))
    .catch((err: unknown) => {
      logger?.warn({ err: err instanceof Error ? err.message : String(err) }, logMsg);
    });
}

/** Process-local deduplication guard to prevent repetitive webhook/token alert storms. */
export function shouldSendCooldownAlert(key: string, cooldownMs: number, now = Date.now()): boolean {
  const prev = cooldownCache.get(key);
  if (prev !== undefined && now - prev < cooldownMs) return false;
  if (cooldownCache.size >= MAX_COOLDOWN_ENTRIES) {
    const oldest = cooldownCache.keys().next().value;
    if (oldest !== undefined) cooldownCache.delete(oldest);
  }
  cooldownCache.set(key, now);
  return true;
}

export function resetAlertCooldownsForTests(): void {
  cooldownCache.clear();
}

/**
 * Best-effort lookup of organization name/phone and acting user or admin emails.
 * Uses capability checks so unit tests with partial Prisma mocks remain safe.
 */
export async function lookupAlertContext(
  prisma: unknown,
  organizationId?: string | null,
  userId?: string | null,
): Promise<AlertContext> {
  const empty: AlertContext = { orgName: "", orgPhone: "", userName: "", userEmail: "", userPhone: "", adminEmails: "" };
  if (!prisma || typeof prisma !== "object") return empty;

  const db = prisma as {
    organization?: { findUnique?: (args: unknown) => Promise<{ name?: string | null; phone?: string | null } | null> };
    user?: {
      findUnique?: (args: unknown) => Promise<{ fullName?: string | null; email?: string | null; mobileNumber?: string | null } | null>;
      findMany?: (args: unknown) => Promise<Array<{ email?: string | null }>>;
    };
  };

  const [org, user, admins] = await Promise.all([
    organizationId && typeof db.organization?.findUnique === "function"
      ? Promise.resolve(db.organization.findUnique({ where: { id: organizationId }, select: { name: true, phone: true } })).catch(() => null)
      : Promise.resolve(null),
    userId && typeof db.user?.findUnique === "function"
      ? Promise.resolve(db.user.findUnique({ where: { id: userId }, select: { fullName: true, email: true, mobileNumber: true } })).catch(() => null)
      : Promise.resolve(null),
    organizationId && !userId && typeof db.user?.findMany === "function"
      ? Promise.resolve(
          db.user.findMany({
            where: { organizationId, role: "admin", isActive: true, deletedAt: null },
            select: { email: true },
            take: 3,
          }),
        ).catch(() => [])
      : Promise.resolve([]),
  ]);

  return {
    orgName: cleanAlertValue(org?.name),
    orgPhone: cleanAlertValue(org?.phone),
    userName: cleanAlertValue(user?.fullName),
    userEmail: cleanAlertValue(user?.email),
    userPhone: cleanAlertValue(user?.mobileNumber),
    adminEmails: admins.map((a) => cleanAlertValue(a.email)).filter(Boolean).join(", "),
  };
}
