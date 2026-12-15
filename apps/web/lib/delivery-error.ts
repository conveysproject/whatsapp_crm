export interface DeliveryError {
  code: number | null;
  title: string | null;
  message: string | null;
  details: string | null;
}

export interface DeliveryErrorHint {
  code: string;
  short: string;
  detail: string;
  isBillingExempt?: boolean;
  waitHours?: number;
}

const ERROR_HINTS: Record<string, Omit<DeliveryErrorHint, "code">> = {
  "131049": {
    short: "Meta marketing cap (not billed) · Wait 24h+",
    detail:
      "Blocked by Meta because this recipient hit their marketing limit across WhatsApp businesses. Not billed. Wait at least 24 hours or until they reply.",
    isBillingExempt: true,
    waitHours: 24,
  },
  "131047": {
    short: "24h customer window closed · Send template",
    detail: "More than 24 hours passed since the customer's last message. Send an approved template instead.",
  },
  "131026": {
    short: "Recipient unavailable on WhatsApp",
    detail: "The number may not be on WhatsApp, has an outdated app, or has not accepted WhatsApp's terms.",
  },
  "131042": {
    short: "Meta billing / payment issue",
    detail: "Check the payment method in Meta Business Manager / WhatsApp Manager.",
  },
  "131048": {
    short: "Meta spam rate limit hit",
    detail: "Too many messages were flagged or blocked recently. Pause broadcasts and target engaged contacts.",
  },
  "131056": {
    short: "Too many messages to one recipient",
    detail: "Pair rate limit reached for this contact. Wait before sending another message.",
  },
  "130429": {
    short: "Cloud API throughput limit hit",
    detail: "Sending rate exceeded your phone number's throughput. Retry with a higher message interval.",
  },
  "131050": {
    short: "User opted out of marketing messages",
    detail: "This recipient opted out of marketing messages on WhatsApp.",
  },
};

/** Extract numeric Meta error code from an object, explicit code string, or formatted errorMessage. */
export function extractErrorCode(
  input: DeliveryError | string | null | undefined,
  fallbackMessage?: string | null,
): string | null {
  if (input && typeof input === "object") {
    if (input.code != null) return String(input.code);
    const text = [input.title, input.message, input.details].filter(Boolean).join(" ");
    const m = text.match(/\b(13\d{4})\b/);
    return m ? m[1]! : null;
  }
  const combined = [typeof input === "string" ? input : "", fallbackMessage ?? ""].filter(Boolean).join(" ");
  const exact = combined.trim().match(/^\d{3,6}$/);
  if (exact) return exact[0];
  const m = combined.match(/\b(13\d{4})\b/);
  return m ? m[1]! : null;
}

/** Plain-English guidance for common Meta delivery failures (especially 131049). */
export function deliveryErrorHint(
  input: DeliveryError | string | null | undefined,
  fallbackMessage?: string | null,
): DeliveryErrorHint | null {
  const code = extractErrorCode(input, fallbackMessage);
  if (!code) return null;
  const entry = ERROR_HINTS[code];
  return entry ? { code, ...entry } : null;
}

/** Full one-line reason for tooltips: `131049: Title — Message (details)`. Empty string when there is no error. */
export function formatDeliveryError(e: DeliveryError | null | undefined): string {
  if (!e) return "";
  const text = [e.title, e.message].filter(Boolean).join(" — ");
  let line = e.code != null ? `${e.code}${text ? ": " : ""}${text}` : text;
  if (e.details) line += line ? ` (${e.details})` : e.details;
  return line;
}

/** Short visible label: `Title (code 131049)`, `Message (code N)` or `Code N`. Empty string when there is no error. */
export function shortDeliveryError(e: DeliveryError | null | undefined): string {
  if (!e) return "";
  const label = e.title ?? e.message;
  if (label && e.code != null) return `${label} (code ${e.code})`;
  if (label) return label;
  if (e.code != null) return `Code ${e.code}`;
  return "";
}
