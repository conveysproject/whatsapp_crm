const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function isHoneypotTriggered(hp: unknown): boolean {
  return typeof hp === "string" && hp.trim().length > 0;
}

/** Verifies a Cloudflare Turnstile token. Returns true when TURNSTILE_SECRET_KEY is unset; fails closed when set. */
export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env["TURNSTILE_SECRET_KEY"];
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }).toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: unknown };
    return data.success === true;
  } catch {
    return false;
  }
}
