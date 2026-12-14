"use client";

import { useEffect, useState } from "react";
import type { JSX, KeyboardEvent } from "react";
import { COUNTRY_DIAL_CODES } from "@WBMSG/shared";
import { validatePhoneSelection } from "@/lib/auth/signup-steps";
import { TURNSTILE_ENABLED, Turnstile } from "./Turnstile";
import { ErrorText, styles } from "./fields";

interface ApiErrorShape {
  error?: { code?: string; message?: string; retryAfterSeconds?: number } | string;
}

export interface PhoneVerifiedPayload {
  phoneE164: string;
  phoneVerificationToken?: string;
}

export function PhoneOtpField({
  countryIso,
  mobileNumber,
  onChangeCountryIso,
  onChangeMobileNumber,
  requestPath,
  verifyPath,
  verifiedPhone,
  onVerified,
  onClearVerified,
  error: externalError,
}: {
  countryIso: string;
  mobileNumber: string;
  onChangeCountryIso: (iso: string) => void;
  onChangeMobileNumber: (value: string) => void;
  requestPath: string;
  verifyPath: string;
  verifiedPhone: string | null;
  onVerified: (result: PhoneVerifiedPayload) => void;
  onClearVerified: () => void;
  error?: string | null;
}): JSX.Element {
  const s = styles("light");
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [otpMeta, setOtpMeta] = useState<{ e164: string; countryIso: string; dialCode: string } | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [hp, setHp] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  function resetOtpState(): void {
    setOtpSentTo(null);
    setOtpMeta(null);
    setOtpCode("");
    setLocalError(null);
    onClearVerified();
  }

  async function parseError(res: Response, fallback: string): Promise<{ message: string; retryAfter?: number }> {
    const headerRetry = Number.parseInt(res.headers.get("retry-after") ?? "", 10);
    try {
      const json = (await res.json()) as ApiErrorShape;
      if (json.error && typeof json.error === "object") {
        const retry =
          typeof json.error.retryAfterSeconds === "number"
            ? json.error.retryAfterSeconds
            : Number.isFinite(headerRetry) && headerRetry > 0
              ? headerRetry
              : undefined;
        return { message: json.error.message || fallback, retryAfter: retry };
      }
      if (typeof json.error === "string" && json.error) {
        return { message: json.error, retryAfter: Number.isFinite(headerRetry) && headerRetry > 0 ? headerRetry : undefined };
      }
    } catch {
      /* ignore non-json error */
    }
    return { message: fallback, retryAfter: Number.isFinite(headerRetry) && headerRetry > 0 ? headerRetry : undefined };
  }

  async function requestOtp(): Promise<void> {
    const check = validatePhoneSelection(countryIso, mobileNumber);
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }
    if (TURNSTILE_ENABLED && !turnstileToken) {
      setLocalError("Please complete the security check before requesting an OTP.");
      return;
    }
    setSending(true);
    setLocalError(null);
    try {
      const payload: Record<string, unknown> = {
        phone: check.e164,
        countryIso: check.countryIso,
        countryCode: check.dialCode,
      };
      if (turnstileToken) payload["turnstileToken"] = turnstileToken;
      if (hp) payload["hp"] = hp;
      const res = await fetch(requestPath, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      setTsKey((k) => k + 1);
      setTurnstileToken(null);

      if (!res.ok) {
        const err = await parseError(res, "Could not send WhatsApp OTP. Please try again.");
        if (err.retryAfter) setCooldown(err.retryAfter);
        setLocalError(err.message);
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { cooldownSeconds?: number; phoneE164?: string };
      const target = typeof data.phoneE164 === "string" && data.phoneE164 ? data.phoneE164 : check.e164;
      setOtpMeta({ e164: target, countryIso: check.countryIso, dialCode: check.dialCode });
      setOtpSentTo(target);
      setOtpCode("");
      setCooldown(typeof data.cooldownSeconds === "number" && data.cooldownSeconds > 0 ? data.cooldownSeconds : 60);
    } catch {
      setLocalError("Network error while sending WhatsApp OTP. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function verifyOtp(): Promise<void> {
    if (!otpMeta) return;
    const clean = otpCode.trim();
    if (!/^\d{6}$/.test(clean)) {
      setLocalError("Enter the 6-digit code sent to your WhatsApp.");
      return;
    }
    setVerifying(true);
    setLocalError(null);
    try {
      const res = await fetch(verifyPath, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          phone: otpMeta.e164,
          countryIso: otpMeta.countryIso,
          countryCode: otpMeta.dialCode,
          code: clean,
        }),
      });
      if (!res.ok) {
        const err = await parseError(res, "That code is not valid. Please check and try again.");
        setLocalError(err.message);
        return;
      }
      const data = (await res.json()) as {
        phoneE164?: string;
        phoneVerificationToken?: string;
        phone?: { e164?: string };
      };
      const verifiedE164 = data.phoneE164 ?? data.phone?.e164 ?? otpMeta.e164;
      setOtpSentTo(null);
      setOtpCode("");
      onVerified({
        phoneE164: verifiedE164,
        ...(typeof data.phoneVerificationToken === "string"
          ? { phoneVerificationToken: data.phoneVerificationToken }
          : {}),
      });
    } catch {
      setLocalError("Network error while verifying OTP. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  function onOtpKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === "Enter") {
      e.preventDefault();
      void verifyOtp();
    }
  }

  const displayedError = localError ?? externalError ?? null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor="mobile-number" className={s.label}>
          WhatsApp mobile number
        </label>
        {verifiedPhone && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
            ✓ Verified
          </span>
        )}
      </div>

      {/* Honeypot input hidden off-screen to trap automated form bots */}
      <div
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}
        aria-hidden="true"
      >
        <input
          type="text"
          name="companyFax"
          tabIndex={-1}
          autoComplete="off"
          value={hp}
          onChange={(e) => setHp(e.target.value)}
        />
      </div>

      <div className="flex gap-2">
        <select
          id="country-code"
          aria-label="Country code"
          value={countryIso}
          disabled={Boolean(verifiedPhone) || sending || verifying}
          onChange={(e) => {
            onChangeCountryIso(e.target.value);
            resetOtpState();
          }}
          className="w-36 shrink-0 rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0BBF77] disabled:bg-gray-50 disabled:text-gray-500"
        >
          {COUNTRY_DIAL_CODES.map((c) => (
            <option key={c.iso} value={c.iso}>
              {c.iso} ({c.dialCode}) — {c.name}
            </option>
          ))}
        </select>

        <input
          id="mobile-number"
          name="mobileNumber"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="98765 43210"
          required
          disabled={Boolean(verifiedPhone) || sending || verifying}
          value={mobileNumber}
          onChange={(e) => {
            onChangeMobileNumber(e.target.value);
            resetOtpState();
          }}
          className={s.input}
        />
      </div>

      {verifiedPhone ? (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800">
          <span>
            Verified on WhatsApp: <strong>{verifiedPhone}</strong>
          </span>
          <button
            type="button"
            onClick={resetOtpState}
            className="font-semibold text-emerald-700 hover:underline"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {(!otpSentTo || cooldown === 0) && <Turnstile onToken={setTurnstileToken} resetKey={tsKey} />}

          {!otpSentTo ? (
            <button
              type="button"
              disabled={sending || (TURNSTILE_ENABLED && !turnstileToken)}
              onClick={() => void requestOtp()}
              className="w-full rounded-lg border border-[#0BBF77] bg-[#F0FBF6] px-3 py-2 text-sm font-semibold text-[#089058] transition hover:bg-[#D9F5EB] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {sending ? "Sending WhatsApp OTP..." : "Send WhatsApp OTP"}
            </button>
          ) : (
            <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-600">
                Enter the 6-digit OTP sent from Conveys on WhatsApp to <strong>{otpSentTo}</strong>.
              </p>
              <div className="flex gap-2">
                <input
                  id="wa-otp-code"
                  name="waOtpCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setLocalError(null);
                  }}
                  onKeyDown={onOtpKeyDown}
                  className={s.input}
                />
                <button
                  type="button"
                  disabled={verifying || otpCode.length !== 6}
                  onClick={() => void verifyOtp()}
                  className="shrink-0 rounded-lg bg-[#0BBF77] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09a867] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {verifying ? "Verifying..." : "Verify OTP"}
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <button
                  type="button"
                  disabled={sending || cooldown > 0 || (TURNSTILE_ENABLED && !turnstileToken)}
                  onClick={() => void requestOtp()}
                  className="font-semibold text-[#0BBF77] hover:underline disabled:text-gray-400 disabled:no-underline"
                >
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : sending ? "Sending..." : "Resend WhatsApp OTP"}
                </button>
                <button
                  type="button"
                  onClick={resetOtpState}
                  className="text-gray-500 hover:text-gray-700 hover:underline"
                >
                  Change number
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ErrorText message={displayedError} theme="light" />
    </div>
  );
}
