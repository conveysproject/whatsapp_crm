import { beforeEach, describe, expect, it, vi } from "vitest";

const r = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  del: vi.fn(),
  ttl: vi.fn(),
}));
const m = vi.hoisted(() => ({
  hitLimit: vi.fn(),
  acquireCooldown: vi.fn(),
  whatsappSpikeCapHit: vi.fn(),
  whatsappDailyCapHit: vi.fn(),
}));

vi.mock("../lib/redis.js", () => ({ redis: r }));
vi.mock("./limits.js", () => ({ hitLimit: m.hitLimit, acquireCooldown: m.acquireCooldown }));
vi.mock("./whatsapp-codes.js", () => ({
  whatsappSpikeCapHit: m.whatsappSpikeCapHit,
  whatsappDailyCapHit: m.whatsappDailyCapHit,
}));

import {
  OTP_RESEND_COOLDOWN_SEC,
  checkPhoneVerifyIpLimit,
  checkWhatsappSendGuards,
  consumeSignupPhoneProof,
  createSignupPhoneProof,
  hashProofToken,
  phoneKeyHash,
  verifySignupPhoneProof,
} from "./whatsapp-guard.js";

const PHONE = "+918779506101";

describe("phoneKeyHash", () => {
  it("hashes E.164 numbers to 32 hex chars without leaking raw digits", () => {
    const h = phoneKeyHash(PHONE);
    expect(h).toMatch(/^[0-9a-f]{32}$/);
    expect(h).not.toContain("8779506101");
    expect(phoneKeyHash(PHONE)).toBe(h);
    expect(phoneKeyHash("+14155552671")).not.toBe(h);
  });
});

describe("checkWhatsappSendGuards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.hitLimit.mockResolvedValue(false);
    m.whatsappSpikeCapHit.mockResolvedValue(false);
    m.whatsappDailyCapHit.mockResolvedValue(false);
    m.acquireCooldown.mockResolvedValue({ acquired: true });
  });

  it("allows send and acquires 60s hashed cooldown when all caps pass", async () => {
    const now = new Date("2026-10-18T12:00:00Z");
    const res = await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE, accountId: "usr_1", now });
    expect(res).toEqual({ ok: true });
    const ph = phoneKeyHash(PHONE);
    expect(m.hitLimit).toHaveBeenCalledWith("auth:wa:ip:10m:1.2.3.4", 5, 600);
    expect(m.hitLimit).toHaveBeenCalledWith("auth:wa:ip:24h:1.2.3.4", 15, 86_400);
    expect(m.hitLimit).toHaveBeenCalledWith("auth:phonev:acct:usr_1", 5, 3600);
    expect(m.hitLimit).toHaveBeenCalledWith(`auth:wa:ph:10m:${ph}`, 3, 600);
    expect(m.hitLimit).toHaveBeenCalledWith(`auth:wa:ph:24h:${ph}`, 6, 86_400);
    expect(m.whatsappSpikeCapHit).toHaveBeenCalledWith(now);
    expect(m.whatsappDailyCapHit).toHaveBeenCalledWith(now);
    expect(m.acquireCooldown).toHaveBeenCalledWith(`auth:wa:cd:${ph}`, OTP_RESEND_COOLDOWN_SEC);
  });

  it("stops early on IP burst, IP daily, account, phone burst, phone daily, spike, daily cap, and cooldown", async () => {
    m.hitLimit.mockResolvedValueOnce(true);
    expect(await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE })).toEqual({
      ok: false,
      reason: "ip_rate_limit",
      retryAfterSec: 600,
    });
    expect(m.acquireCooldown).not.toHaveBeenCalled();

    m.hitLimit.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect(await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE })).toEqual({
      ok: false,
      reason: "ip_daily_limit",
      retryAfterSec: 3600,
    });

    m.hitLimit.mockResolvedValueOnce(false).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect(await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE, accountId: "usr_1" })).toEqual({
      ok: false,
      reason: "account_rate_limit",
      retryAfterSec: 3600,
    });

    m.hitLimit.mockResolvedValueOnce(false).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect(await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE })).toEqual({
      ok: false,
      reason: "phone_rate_limit",
      retryAfterSec: 600,
    });

    m.hitLimit
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    expect(await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE })).toEqual({
      ok: false,
      reason: "phone_daily_limit",
      retryAfterSec: 3600,
    });

    m.whatsappSpikeCapHit.mockResolvedValueOnce(true);
    expect(await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE })).toEqual({
      ok: false,
      reason: "global_spike",
      retryAfterSec: 60,
    });

    m.whatsappDailyCapHit.mockResolvedValueOnce(true);
    expect(await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE })).toEqual({
      ok: false,
      reason: "daily_cap",
      retryAfterSec: 3600,
    });

    m.acquireCooldown.mockResolvedValueOnce({ acquired: false, retryAfterSec: 42 });
    expect(await checkWhatsappSendGuards({ ip: "1.2.3.4", phoneE164: PHONE })).toEqual({
      ok: false,
      reason: "cooldown",
      retryAfterSec: 42,
    });
  });

  it("checks verify attempt per-IP limit", async () => {
    m.hitLimit.mockResolvedValueOnce(true);
    expect(await checkPhoneVerifyIpLimit("5.6.7.8")).toBe(true);
    expect(m.hitLimit).toHaveBeenCalledWith("auth:wa:verify:ip:5.6.7.8", 15, 600);
  });
});

describe("signup phone proof tokens", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    vi.clearAllMocks();
    store.clear();
    r.set.mockImplementation(async (k: string, v: string) => {
      store.set(k, v);
      return "OK";
    });
    r.get.mockImplementation(async (k: string) => store.get(k) ?? null);
    r.ttl.mockResolvedValue(1500);
    r.del.mockImplementation(async (k: string) => {
      store.delete(k);
      return 1;
    });
  });

  it("creates hashed proof in Redis, binds to exact E.164, limits uses, and consumes cleanly", async () => {
    const token = await createSignupPhoneProof(PHONE);
    expect(token.length).toBeGreaterThanOrEqual(40);
    const key = `auth:signup-phone-proof:${hashProofToken(token)}`;
    expect(store.has(key)).toBe(true);
    expect(key).not.toContain(token);

    // Mismatched phone rejected
    expect(await verifySignupPhoneProof(token, "+14155552671")).toEqual({ ok: false });

    // Malformed / unknown token rejected
    expect(await verifySignupPhoneProof("short", PHONE)).toEqual({ ok: false });
    expect(await verifySignupPhoneProof("x".repeat(45), PHONE)).toEqual({ ok: false });

    // Valid up to 5 uses (allowing resends on screen 3), 6th rejected
    let lastHash = "";
    for (let i = 0; i < 5; i++) {
      const res = await verifySignupPhoneProof(token, PHONE);
      expect(res.ok).toBe(true);
      if (res.ok) lastHash = res.proofHash;
    }
    expect(await verifySignupPhoneProof(token, PHONE)).toEqual({ ok: false });

    await consumeSignupPhoneProof(lastHash);
    expect(store.has(key)).toBe(false);
  });
});
