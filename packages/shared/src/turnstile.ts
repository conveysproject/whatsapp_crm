const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** True when a hidden honeypot field was populated by an automated bot. */
export function isHoneypotTriggered(hp: unknown): boolean {
  return typeof hp === "string" && hp.trim().length > 0;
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
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const params = new URLSearchParams({ secret, response: token });
    if (ip) params.set("remoteip", ip);
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: unknown };
    return data.success === true;
  } catch {
    return false;
  }
}
