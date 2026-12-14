const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type TurnstileFailureReason = "missing_token" | "http_error" | "siteverify_rejected" | "fetch_error";

export type TurnstileVerifyResult =
  | { ok: true }
  | { ok: false; reason: TurnstileFailureReason; status?: number; errorCodes?: string[] };

/** True when a hidden honeypot field was populated by an automated bot. */
export function isHoneypotTriggered(hp: unknown): boolean {
  return typeof hp === "string" && hp.trim().length > 0;
}

/**
 * Verifies a Cloudflare Turnstile token against siteverify and returns structured failure diagnostics.
 * Returns `{ ok: true }` when `secret` is unset (local dev/tests without Turnstile); fails closed when set.
 */
export async function verifyTurnstileDetailed(
  token: unknown,
  ip?: string | null,
  secret: string | undefined = process.env["TURNSTILE_SECRET_KEY"],
): Promise<TurnstileVerifyResult> {
  if (!secret) return { ok: true };
  if (typeof token !== "string" || !token) return { ok: false, reason: "missing_token" };
  try {
    const params = new URLSearchParams({ secret, response: token });
    if (ip) params.set("remoteip", ip);
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { ok: false, reason: "http_error", status: res.status };
    const data = (await res.json()) as { success?: unknown; "error-codes"?: unknown };
    if (data.success === true) return { ok: true };
    const errorCodes = Array.isArray(data["error-codes"])
      ? data["error-codes"].filter((c): c is string => typeof c === "string")
      : undefined;
    return { ok: false, reason: "siteverify_rejected", ...(errorCodes?.length ? { errorCodes } : {}) };
  } catch {
    return { ok: false, reason: "fetch_error" };
  }
}

/**
 * Verifies a Cloudflare Turnstile token against siteverify.
 * Returns true when `secret` is unset (local dev/tests without Turnstile); fails closed when set.
 */
export async function verifyTurnstileToken(
  token: unknown,
  ip?: string | null,
  secret: string | undefined = process.env["TURNSTILE_SECRET_KEY"],
): Promise<boolean> {
  return (await verifyTurnstileDetailed(token, ip, secret)).ok;
}
