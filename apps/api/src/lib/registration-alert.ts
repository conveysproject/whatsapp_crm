import { buildTeamAlertEmail, cleanAlertValue, notifyConveysTeam, type BuiltTeamAlert } from "./team-alert.js";

export interface RegistrationAlertInput {
  source: string;
  userId: string;
  email: string;
  fullName: string;
  mobileNumber?: string | null;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  role?: string | null;
  organizationId?: string | null;
  parentOrganizationId?: string | null;
  business?: {
    companyName?: string | null;
    companyWebsite?: string | null;
    companyLocation?: string | null;
    industry?: string | null;
    subCategory?: string | null;
    revenue?: string | null;
  };
  ipAddress?: string | null;
  userAgent?: string | null;
  registeredAt?: Date;
}

function buildRegistrationPayload(input: RegistrationAlertInput) {
  const now = input.registeredAt ?? new Date();
  const companyName = cleanAlertValue(input.business?.companyName);
  const fullName = cleanAlertValue(input.fullName) || cleanAlertValue(input.email);
  const email = cleanAlertValue(input.email);
  const label = companyName ? `${companyName} (${fullName})` : fullName;

  return {
    title: "New User Registration on Site",
    subject: `[New Registration] ${label} — ${email}`,
    fromName: "WBMSG Registration Alert",
    replyTo: email || undefined,
    occurredAt: now,
    timeLabel: "Registered",
    rows: [
      ["Registration Source", cleanAlertValue(input.source)],
      ["Full Name", fullName],
      ["Email", email],
      ["Email Verified", input.emailVerified === undefined ? "" : input.emailVerified ? "Yes" : "No"],
      ["Mobile / WhatsApp", cleanAlertValue(input.mobileNumber)],
      ["Phone Verified", input.phoneVerified === undefined ? "" : input.phoneVerified ? "Yes" : "No"],
      ["Company / Organization", companyName],
      ["Organization ID", cleanAlertValue(input.organizationId)],
      ["Parent Organization ID", cleanAlertValue(input.parentOrganizationId)],
      ["User ID", cleanAlertValue(input.userId)],
      ["Role", cleanAlertValue(input.role)],
      ["Website", cleanAlertValue(input.business?.companyWebsite)],
      ["Location", cleanAlertValue(input.business?.companyLocation)],
      ["Industry", cleanAlertValue(input.business?.industry)],
      ["Sub-Category", cleanAlertValue(input.business?.subCategory)],
      ["Revenue", cleanAlertValue(input.business?.revenue)],
      ["IP Address", cleanAlertValue(input.ipAddress)],
      ["User-Agent", cleanAlertValue(input.userAgent)],
    ] as Array<[string, string]>,
  };
}

export function buildRegistrationAlertEmail(input: RegistrationAlertInput): BuiltTeamAlert {
  return buildTeamAlertEmail(buildRegistrationPayload(input));
}

/** Fire-and-forget registration notification to info@conveys.in (never fails or slows signup). */
export function notifySiteRegistration(
  input: RegistrationAlertInput,
  logger?: { warn: (obj: unknown, msg: string) => void },
): void {
  notifyConveysTeam(buildRegistrationPayload(input), logger, "[REGISTRATION] alert email failed");
}
