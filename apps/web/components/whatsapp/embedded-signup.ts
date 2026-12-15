/** Helpers for parsing Meta Embedded Signup events and reporting abandonment. */

export interface EmbeddedSignupSessionData {
  wabaId: string;
  phoneNumberId: string;
  businessId: string;
  pageIds: string[];
  instagramAccountIds: string[];
}

export type EmbeddedSignupEvent =
  | { kind: "finish"; data: EmbeddedSignupSessionData }
  | { kind: "cancel"; step: string }
  | { kind: "error"; message: string; errorId?: string };

const STEP_HINTS: Record<string, string> = {
  ASSET_SELECTION: "selecting your Meta Business Portfolio or WhatsApp account",
  ASSET_CREATION: "creating your WhatsApp Business Account",
  PERMISSIONS: "granting WhatsApp permissions",
  SAVE: "saving your Meta connection",
  WHATSAPP_BUSINESS_APP_ONBOARDING_PHONE_CREATION: "entering your WhatsApp Business App number",
  WHATSAPP_BUSINESS_APP_ONBOARDING_QR_CODE: "scanning the WhatsApp Business App QR code",
  WHATSAPP_BUSINESS_APP_ONBOARDING_PHONE_VERIFICATION: "verifying your phone OTP",
  WHATSAPP_BUSINESS_APP_ONBOARDING_ACCOUNT_VERIFICATION: "confirming your WhatsApp Business profile",
};

/** Accepts https *.facebook.com origins only (e.g. www.facebook.com, web.facebook.com). */
export function isMetaOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    return u.protocol === "https:" && (u.hostname === "facebook.com" || u.hostname.endsWith(".facebook.com"));
  } catch {
    return false;
  }
}

/** Parses Meta WA_EMBEDDED_SIGNUP postMessage payloads into typed finish, cancel, or error events. */
export function parseEmbeddedSignupMessage(raw: unknown): EmbeddedSignupEvent | null {
  if (typeof raw !== "string" || !raw.startsWith("{")) return null;
  let parsed: {
    type?: unknown;
    event?: unknown;
    data?: {
      waba_id?: unknown;
      phone_number_id?: unknown;
      business_id?: unknown;
      page_ids?: unknown;
      instagram_account_ids?: unknown;
      current_step?: unknown;
      error_message?: unknown;
      error_id?: unknown;
    };
  };
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    return null;
  }
  if (parsed.type !== "WA_EMBEDDED_SIGNUP" || !parsed.data || typeof parsed.data !== "object") return null;

  const ev = typeof parsed.event === "string" ? parsed.event.toUpperCase() : "";
  const d = parsed.data;

  if (ev === "ERROR" || typeof d.error_message === "string") {
    const msg = typeof d.error_message === "string" && d.error_message.trim()
      ? d.error_message.trim()
      : "Meta returned an error during WhatsApp setup.";
    const errorId = typeof d.error_id === "string" && d.error_id.trim() ? d.error_id.trim() : undefined;
    return { kind: "error", message: msg, ...(errorId ? { errorId } : {}) };
  }

  if (ev === "CANCEL" || (typeof d.current_step === "string" && d.current_step.trim())) {
    const step = typeof d.current_step === "string" && d.current_step.trim() ? d.current_step.trim() : "unknown";
    return { kind: "cancel", step };
  }

  const strArray = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length > 0) : [];

  return {
    kind: "finish",
    data: {
      wabaId: typeof d.waba_id === "string" ? d.waba_id : "",
      phoneNumberId: typeof d.phone_number_id === "string" ? d.phone_number_id : "",
      businessId: typeof d.business_id === "string" ? d.business_id : "",
      pageIds: strArray(d.page_ids),
      instagramAccountIds: strArray(d.instagram_account_ids),
    },
  };
}

/** Builds a clear, user-actionable message when Meta Embedded Signup fails or exits early. */
export function buildEmbeddedSignupAbortMessage(opts: {
  reason: "popup_blocked" | "closed" | "cancel" | "sdk_error";
  step?: string;
  detail?: string;
  errorId?: string;
  isSMB?: boolean;
}): string {
  if (opts.reason === "popup_blocked") {
    return "Your browser blocked the Meta login window. Allow popups for this site and click Connect with Meta again.";
  }
  if (opts.reason === "sdk_error") {
    const ref = opts.errorId ? ` (Ref: ${opts.errorId})` : "";
    const detail = opts.detail ? `: ${opts.detail}` : ".";
    return `Meta setup could not complete${detail}${ref} Please try again or request assisted setup below.`;
  }
  const stepDesc = opts.step ? STEP_HINTS[opts.step] : undefined;
  const atClause = stepDesc ? ` while ${stepDesc}` : "";
  const tip = opts.isSMB
    ? "Ensure WhatsApp Business App v2.24.17+ is installed on your phone, or switch to New Number / request assisted setup below."
    : "Ensure you select a Meta Business Portfolio and use a number not currently on WhatsApp, or request assisted setup below.";
  return `Meta setup closed before finishing${atClause}. ${tip}`;
}

/** Best-effort BFF telemetry when the Meta popup blocks, errors, or closes mid-flow. */
export function reportEmbeddedSignupAbort(payload: {
  reason: string;
  step?: string;
  errorMessage?: string;
  isSMB: boolean;
  flow: "onboarding" | "reconnect";
}): void {
  if (typeof fetch !== "function") return;
  void fetch("/api/v1/whatsapp-account/connect-abort", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => undefined);
}
