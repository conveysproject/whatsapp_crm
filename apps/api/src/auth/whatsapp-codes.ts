import type { PrismaClient } from "@prisma/client";
import { sendTemplateMessage, type WaTemplateComponent } from "../lib/whatsapp.js";
import { maybeRefreshExpiringToken } from "../lib/meta-token.js";
import type { CodePurpose } from "./codes.js";
import { hitLimit } from "./limits.js";

export interface WhatsappAuthConfig {
  orgId: string;
  template: string;
  language: string;
}

export const CONVEYS_ORG_NAME = "Conveys Information Technology";
export const DEFAULT_AUTH_TEMPLATE = "wbmsg_login_code";
export const DEFAULT_AUTH_TEMPLATE_LANG = "en_US";

/**
 * WhatsApp sign-in codes are sent from one organization's number (the Conveys org) with a Meta
 * "Authentication" template. Off unless AUTH_WHATSAPP_ORG_ID and AUTH_WHATSAPP_TEMPLATE are set.
 */
export function whatsappAuthConfig(): WhatsappAuthConfig | null {
  const orgId = process.env["AUTH_WHATSAPP_ORG_ID"]?.trim();
  const template = process.env["AUTH_WHATSAPP_TEMPLATE"]?.trim();
  if (!orgId || !template) return null;
  const language = process.env["AUTH_WHATSAPP_TEMPLATE_LANG"]?.trim() || DEFAULT_AUTH_TEMPLATE_LANG;
  return { orgId, template, language };
}

type Db = {
  organization: Pick<PrismaClient["organization"], "findUnique"> &
    Partial<Pick<PrismaClient["organization"], "findFirst">>;
  vendorSetting?: Pick<PrismaClient["vendorSetting"], "findMany">;
};

export interface ConveysWhatsappSender {
  phoneNumberId: string;
  accessToken: string;
  template: string;
  language: string;
}

async function loadOrgCredentials(
  prisma: Db,
  org: { id: string; phoneNumberId: string | null; wabaAccessToken: string | null } | null,
): Promise<{ phoneNumberId: string; accessToken: string } | null> {
  if (!org) return null;
  let phoneNumberId = org.phoneNumberId?.trim() || "";
  let accessToken = org.wabaAccessToken?.trim() || "";
  if ((!phoneNumberId || !accessToken) && prisma.vendorSetting) {
    const rows = await prisma.vendorSetting.findMany({
      where: { organizationId: org.id, key: { in: ["current_phone_number_id", "whatsapp_access_token"] } },
      select: { key: true, value: true },
    });
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value ?? ""]));
    phoneNumberId ||= map["current_phone_number_id"]?.trim() || "";
    accessToken ||= map["whatsapp_access_token"]?.trim() || "";
  }
  if (phoneNumberId && accessToken) {
    accessToken = (await maybeRefreshExpiringToken(org.id, accessToken)) || accessToken;
  }
  return phoneNumberId && accessToken ? { phoneNumberId, accessToken } : null;
}

/**
 * Resolves the Conveys Meta WABA sender for signup & onboarding OTPs.
 * Priority: AUTH_WHATSAPP_ORG_ID org -> "Conveys Information Technology" org -> CONVEYS_WA_* / WA_* env vars.
 */
export async function resolveConveysSender(prisma: Db): Promise<ConveysWhatsappSender> {
  const template =
    process.env["AUTH_WHATSAPP_SIGNUP_TEMPLATE"]?.trim() ||
    process.env["AUTH_WHATSAPP_TEMPLATE"]?.trim() ||
    DEFAULT_AUTH_TEMPLATE;
  const language = process.env["AUTH_WHATSAPP_TEMPLATE_LANG"]?.trim() || DEFAULT_AUTH_TEMPLATE_LANG;

  const orgId = process.env["AUTH_WHATSAPP_ORG_ID"]?.trim() || process.env["CONVEYS_WABA_ORG_ID"]?.trim();
  if (orgId) {
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      select: { id: true, phoneNumberId: true, wabaAccessToken: true },
    });
    const creds = await loadOrgCredentials(prisma, org);
    if (creds) return { ...creds, template, language };
  }

  if (prisma.organization.findFirst) {
    const conveysOrg = await prisma.organization.findFirst({
      where: { name: CONVEYS_ORG_NAME },
      select: { id: true, phoneNumberId: true, wabaAccessToken: true },
    });
    const creds = await loadOrgCredentials(prisma, conveysOrg);
    if (creds) return { ...creds, template, language };
  }

  const envPhoneId = process.env["CONVEYS_WA_PHONE_NUMBER_ID"]?.trim() || process.env["WA_PHONE_NUMBER_ID"]?.trim();
  const envToken = process.env["CONVEYS_WA_ACCESS_TOKEN"]?.trim() || process.env["WA_ACCESS_TOKEN"]?.trim();
  if (envPhoneId && envToken) {
    return { phoneNumberId: envPhoneId, accessToken: envToken, template, language };
  }

  throw new Error("Conveys Meta WhatsApp sender is not connected");
}

function buildAuthComponents(code: string): WaTemplateComponent[] {
  // Authentication templates: the code fills the body variable and the copy-code button.
  return [
    { type: "body", parameters: [{ type: "text", text: code }] },
    { type: "button", sub_type: "url", index: 0, parameters: [{ type: "text", text: code }] },
  ];
}

/** Sends a 6-digit code to an E.164 number using AUTH_WHATSAPP_* config. Throws on any failure. */
export async function sendWhatsappCode(prisma: Db, phoneE164: string, code: string): Promise<void> {
  if (!/^\d{6}$/.test(code) || !/^\+\d{7,15}$/.test(phoneE164)) throw new Error("Invalid code or number");
  const cfg = whatsappAuthConfig();
  if (!cfg) throw new Error("WhatsApp sign-in is disabled");
  const org = await prisma.organization.findUnique({
    where: { id: cfg.orgId },
    select: { phoneNumberId: true, wabaAccessToken: true },
  });
  const creds = await loadOrgCredentials(prisma, org ? { id: cfg.orgId, ...org } : null);
  const envPhoneId = process.env["CONVEYS_WA_PHONE_NUMBER_ID"]?.trim() || process.env["WA_PHONE_NUMBER_ID"]?.trim();
  const envToken = process.env["CONVEYS_WA_ACCESS_TOKEN"]?.trim() || process.env["WA_ACCESS_TOKEN"]?.trim();
  const sender =
    creds ?? (envPhoneId && envToken ? { phoneNumberId: envPhoneId, accessToken: envToken } : null);
  if (!sender) throw new Error("WhatsApp sender is not connected");
  await sendTemplateMessage(
    sender.phoneNumberId,
    phoneE164.slice(1),
    cfg.template,
    cfg.language,
    buildAuthComponents(code),
    sender.accessToken,
  );
}

/**
 * Sends a 6-digit signup / onboarding verification OTP from the Conveys Meta WABA.
 * Throws on invalid format or Meta delivery failure so callers can report clearly.
 */
export async function sendConveysOtp(
  prisma: Db,
  phoneE164: string,
  code: string,
  purpose: CodePurpose = "signup_phone",
): Promise<void> {
  if (!/^\d{6}$/.test(code) || !/^\+\d{7,15}$/.test(phoneE164)) throw new Error("Invalid code or number");
  // Local testing only: never active in production.
  const env = process.env["NODE_ENV"];
  if ((env === "development" || env === "test") && process.env["AUTH_DEV_LOG_CODES"] === "1") {
    console.info(`[dev-code] ${purpose} ${phoneE164} ${code}`);
  }
  const sender = await resolveConveysSender(prisma);
  await sendTemplateMessage(
    sender.phoneNumberId,
    phoneE164.slice(1),
    sender.template,
    sender.language,
    buildAuthComponents(code),
    sender.accessToken,
  );
}

const DEFAULT_DAILY_CAP = 500;
const DEFAULT_MINUTE_CAP = 30;

export function whatsappDailyCap(): number {
  const raw = Number.parseInt(process.env["AUTH_WHATSAPP_DAILY_CAP"] ?? "", 10);
  return Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_DAILY_CAP;
}

export function whatsappMinuteCap(): number {
  const raw = Number.parseInt(process.env["AUTH_WHATSAPP_MINUTE_CAP"] ?? "", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MINUTE_CAP;
}

/**
 * Counts one auth WhatsApp send against a global budget per UTC day (sign-in codes + phone verification).
 * True when the budget is used up: the caller must not send.
 */
export async function whatsappDailyCapHit(now: Date = new Date()): Promise<boolean> {
  const day = now.toISOString().slice(0, 10);
  return hitLimit(`auth:wa:daily:${day}`, whatsappDailyCap(), 172_800);
}

/**
 * Global per-minute spike circuit breaker: stops distributed multi-IP DDoS floods from draining Meta WABA quota.
 */
export async function whatsappSpikeCapHit(now: Date = new Date()): Promise<boolean> {
  const minuteBucket = Math.floor(now.getTime() / 60_000);
  return hitLimit(`auth:wa:spike:${minuteBucket}`, whatsappMinuteCap(), 120);
}
