import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { redis } from "../lib/redis.js";
import { acquireCooldown, hitLimit } from "./limits.js";
import { whatsappDailyCapHit, whatsappSpikeCapHit } from "./whatsapp-codes.js";

export const OTP_RESEND_COOLDOWN_SEC = 60;
const SIGNUP_PROOF_TTL_SEC = 1800;
const SIGNUP_PROOF_MAX_USES = 5;

export type WhatsappGuardDenial = {
  ok: false;
  reason:
    | "ip_rate_limit"
    | "ip_daily_limit"
    | "cooldown"
    | "phone_rate_limit"
    | "phone_daily_limit"
    | "account_rate_limit"
    | "global_spike"
    | "daily_cap";
  retryAfterSec: number;
};

export type WhatsappGuardResult = { ok: true } | WhatsappGuardDenial;

/** Hash phone number for Redis keys so raw PII never appears in Redis keyspace. */
export function phoneKeyHash(phoneE164: string): string {
  return createHash("sha256").update(phoneE164).digest("hex").slice(0, 32);
}

function proofKey(proofHash: string): string {
  return `auth:signup-phone-proof:${proofHash}`;
}

export function hashProofToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Multi-layer DDoS, toll-fraud, and OTP-bombing guard for WhatsApp OTP sends:
 * 1) Per-IP burst (5 / 10 min) & 24h cap (15 / 24h)
 * 2) Per-phone 10-min (3 / 10 min) & 24h cap (6 / 24h)
 * 3) Per-account cap (5 / 1h, when authenticated)
 * 4) Global per-minute spike circuit breaker & UTC daily budget
 * 5) Atomic 60s per-phone resend cooldown (acquired only after limits pass)
 */
export async function checkWhatsappSendGuards(input: {
  ip: string;
  phoneE164: string;
  accountId?: string;
  now?: Date;
}): Promise<WhatsappGuardResult> {
  const { ip, phoneE164, accountId, now = new Date() } = input;
  const ph = phoneKeyHash(phoneE164);

  if (await hitLimit(`auth:wa:ip:10m:${ip}`, 5, 600)) {
    return { ok: false, reason: "ip_rate_limit", retryAfterSec: 600 };
  }
  if (await hitLimit(`auth:wa:ip:24h:${ip}`, 15, 86_400)) {
    return { ok: false, reason: "ip_daily_limit", retryAfterSec: 3600 };
  }
  if (accountId && (await hitLimit(`auth:phonev:acct:${accountId}`, 5, 3600))) {
    return { ok: false, reason: "account_rate_limit", retryAfterSec: 3600 };
  }
  if (await hitLimit(`auth:wa:ph:10m:${ph}`, 3, 600)) {
    return { ok: false, reason: "phone_rate_limit", retryAfterSec: 600 };
  }
  if (await hitLimit(`auth:wa:ph:24h:${ph}`, 6, 86_400)) {
    return { ok: false, reason: "phone_daily_limit", retryAfterSec: 3600 };
  }
  if (await whatsappSpikeCapHit(now)) {
    return { ok: false, reason: "global_spike", retryAfterSec: 60 };
  }
  if (await whatsappDailyCapHit(now)) {
    return { ok: false, reason: "daily_cap", retryAfterSec: 3600 };
  }

  const cd = await acquireCooldown(`auth:wa:cd:${ph}`, OTP_RESEND_COOLDOWN_SEC);
  if (!cd.acquired) {
    return { ok: false, reason: "cooldown", retryAfterSec: cd.retryAfterSec };
  }

  return { ok: true };
}

export async function checkPhoneVerifyIpLimit(ip: string): Promise<boolean> {
  return hitLimit(`auth:wa:verify:ip:${ip}`, 15, 600);
}

/**
 * Issues a cryptographically random proof token stored hashed in Redis (30-min TTL).
 * Proves the caller verified `phoneE164` via Conveys Meta WhatsApp OTP during signup.
 */
export async function createSignupPhoneProof(phoneE164: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const hash = hashProofToken(token);
  await redis.set(proofKey(hash), JSON.stringify({ phoneE164, uses: 0 }), "EX", SIGNUP_PROOF_TTL_SEC);
  return token;
}

/**
 * Validates that `token` exists in Redis, matches `phoneE164` in constant time, and hasn't exceeded
 * the resend budget. Increments `uses` while preserving validity until consumed on `signup/verify`.
 */
export async function verifySignupPhoneProof(
  token: string,
  phoneE164: string,
): Promise<{ ok: true; proofHash: string } | { ok: false }> {
  if (typeof token !== "string" || token.length < 32 || token.length > 128) return { ok: false };
  const proofHash = hashProofToken(token);
  const k = proofKey(proofHash);
  const raw = await redis.get(k);
  if (!raw) return { ok: false };

  let parsed: { phoneE164?: unknown; uses?: unknown } | null = null;
  try {
    parsed = JSON.parse(raw) as { phoneE164?: unknown; uses?: unknown } | null;
  } catch {
    return { ok: false };
  }
  if (!parsed || typeof parsed.phoneE164 !== "string" || typeof parsed.uses !== "number") {
    return { ok: false };
  }

  const a = Buffer.from(parsed.phoneE164);
  const b = Buffer.from(phoneE164);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false };
  }
  if (parsed.uses >= SIGNUP_PROOF_MAX_USES) {
    return { ok: false };
  }

  const ttl = typeof redis.ttl === "function" ? await redis.ttl(k) : SIGNUP_PROOF_TTL_SEC;
  const remaining = ttl > 0 ? ttl : SIGNUP_PROOF_TTL_SEC;
  await redis.set(k, JSON.stringify({ phoneE164, uses: parsed.uses + 1 }), "EX", remaining);
  return { ok: true, proofHash };
}

export async function consumeSignupPhoneProof(proofHash: string): Promise<void> {
  await redis.del(proofKey(proofHash));
}
