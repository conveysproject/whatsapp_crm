"use client";

import { useEffect, useState } from "react";
import type { FormEvent, JSX } from "react";
import Link from "next/link";
import { COUNTRY_DIAL_CODES, DEFAULT_COUNTRY_ISO } from "@WBMSG/shared";
import { useBrand } from "@/hooks/useBrand";
import { nextStep, postAuth, postSignInDestination } from "@/lib/auth/flows";
import { safeRedirect } from "@/lib/auth/redirect";
import { oauthErrorMessage } from "@/lib/auth/oauth";
import { validatePhoneSelection } from "@/lib/auth/signup-steps";
import { SocialButtons, useAuthMethods } from "./SocialButtons";
import { CodeStep } from "./CodeStep";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { TURNSTILE_ENABLED, Turnstile } from "./Turnstile";
import { ErrorText, SubmitButton, TextField, styles } from "./fields";
import type { Theme } from "./fields";

type View = "password" | "code_email" | "code_enter" | "new_device" | "set_password" | "wa_phone" | "wa_code";

function readRetryAfter(body: unknown): number | null {
  const err = body && typeof body === "object" ? (body as { error?: { retryAfterSeconds?: unknown } }).error : null;
  return typeof err?.retryAfterSeconds === "number" && err.retryAfterSeconds > 0 ? err.retryAfterSeconds : null;
}

/**
 * variant "vendor": goes to redirect_url / dashboard. variant "admin": reloads /admin/sign-in so the
 * existing super-admin check runs with the fresh session.
 */
export function SignInForm({
  variant = "vendor",
  forgotHref = "/forgot-password",
}: {
  variant?: "vendor" | "admin";
  /** Where "Forgot password?" goes; the branded sign-in page keeps people on its own route. */
  forgotHref?: string;
}): JSX.Element {
  const brand = useBrand();
  const theme: Theme = variant === "admin" ? "dark" : brand.isDefault ? "light" : "brand";
  const s = styles(theme);
  const [view, setView] = useState<View>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [hp, setHp] = useState("");

  // WhatsApp OTP sign-in state
  const [countryIso, setCountryIso] = useState<string>(DEFAULT_COUNTRY_ISO);
  const [mobileNumber, setMobileNumber] = useState("");
  const [waMeta, setWaMeta] = useState<{ e164: string; countryIso: string; dialCode: string } | null>(null);
  const [waCode, setWaCode] = useState("");
  const [waCooldown, setWaCooldown] = useState(0);
  const [emailCooldown, setEmailCooldown] = useState(0);

  // Social and WhatsApp sign-in are for customers only; super admins use the admin page with a code every time.
  const allMethods = useAuthMethods();
  const methods = variant === "vendor" ? allMethods : { whatsapp: false, google: false, facebook: false };

  const [redirectUrl, setRedirectUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (variant !== "vendor") return;
    const q = new URLSearchParams(window.location.search);
    const msg = oauthErrorMessage(q.get("oauth_error"));
    if (msg) setError(msg);
    const raw = q.get("redirect_url");
    if (raw) setRedirectUrl(safeRedirect(raw));
  }, [variant]);

  useEffect(() => {
    if (waCooldown <= 0) return;
    const id = window.setTimeout(() => setWaCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [waCooldown]);

  useEffect(() => {
    if (emailCooldown <= 0) return;
    const id = window.setTimeout(() => setEmailCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [emailCooldown]);

  function resetTurnstile(): void {
    setToken(null);
    setTsKey((k) => k + 1);
  }

  function finish(mustSetPassword = false): void {
    const raw = new URLSearchParams(window.location.search).get("redirect_url");
    window.location.assign(
      postSignInDestination({ variant, mustSetPassword, email: email.trim(), redirectTarget: safeRedirect(raw) }),
    );
  }

  async function submitPassword(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (TURNSTILE_ENABLED && !token) {
      setError("Please complete the security check and try again.");
      return;
    }
    setPending(true);
    setError(null);
    const payload: Record<string, unknown> = { email: email.trim(), password };
    if (token) payload["turnstileToken"] = token;
    if (hp) payload["hp"] = hp;
    const step = nextStep(await postAuth("sign-in/password", payload));
    resetTurnstile();
    if (step.kind === "error") {
      setError(step.message);
      setPending(false);
      return;
    }
    if (step.kind === "done") {
      finish();
      return;
    }
    setChallengeId(step.challengeId);
    setView(step.kind);
    setPending(false);
  }

  async function sendEmailCode(): Promise<void> {
    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }
    if (TURNSTILE_ENABLED && !token) {
      setError("Please complete the security check before requesting a code.");
      return;
    }
    setPending(true);
    setError(null);
    const payload: Record<string, unknown> = { email: email.trim() };
    if (token) payload["turnstileToken"] = token;
    if (hp) payload["hp"] = hp;
    const step = nextStep(await postAuth("sign-in/code/request", payload));
    setPending(false);
    resetTurnstile();
    if (step.kind === "error") {
      setError(step.message);
      return;
    }
    setEmailCooldown(60);
    setView("code_enter");
  }

  async function requestCode(e: FormEvent): Promise<void> {
    e.preventDefault();
    await sendEmailCode();
  }

  async function verifyCode(code: string): Promise<string | null> {
    const res = await postAuth("sign-in/code/verify", { email: email.trim(), code });
    const step = nextStep(res);
    if (step.kind === "error") return step.message;
    const body = res.body as { mustSetPassword?: boolean } | null;
    finish(body?.mustSetPassword === true);
    return null;
  }

  async function sendWhatsappOtp(): Promise<void> {
    const check = validatePhoneSelection(countryIso, mobileNumber);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    if (TURNSTILE_ENABLED && !token) {
      setError("Please complete the security check before requesting an OTP.");
      return;
    }
    setPending(true);
    setError(null);
    const payload: Record<string, unknown> = {
      phone: check.e164,
      countryIso: check.countryIso,
      countryCode: check.dialCode,
    };
    if (token) payload["turnstileToken"] = token;
    if (hp) payload["hp"] = hp;
    const res = await postAuth("sign-in/whatsapp/request", payload);
    setPending(false);
    resetTurnstile();

    const step = nextStep(res);
    if (step.kind === "error") {
      const retry = readRetryAfter(res.body);
      if (retry) setWaCooldown(retry);
      setError(step.message);
      return;
    }
    const body = res.body as { phoneE164?: string; cooldownSeconds?: number } | null;
    const targetE164 = typeof body?.phoneE164 === "string" && body.phoneE164 ? body.phoneE164 : check.e164;
    setWaMeta({ e164: targetE164, countryIso: check.countryIso, dialCode: check.dialCode });
    setWaCode("");
    setWaCooldown(typeof body?.cooldownSeconds === "number" && body.cooldownSeconds > 0 ? body.cooldownSeconds : 60);
    setView("wa_code");
  }

  async function requestWhatsapp(e: FormEvent): Promise<void> {
    e.preventDefault();
    await sendWhatsappOtp();
  }

  async function submitWhatsappOtp(e: FormEvent): Promise<void> {
    e.preventDefault();
    const target = waMeta;
    const clean = waCode.trim();
    if (!target) return;
    if (!/^\d{6}$/.test(clean)) {
      setError("Enter the 6-digit code sent to your WhatsApp.");
      return;
    }
    setPending(true);
    setError(null);
    const res = await postAuth("sign-in/whatsapp/verify", {
      phone: target.e164,
      countryIso: target.countryIso,
      countryCode: target.dialCode,
      code: clean,
    });
    const step = nextStep(res);
    if (step.kind === "error") {
      setError(step.message);
      setPending(false);
      return;
    }
    const body = res.body as { mustSetPassword?: boolean } | null;
    finish(body?.mustSetPassword === true);
  }

  async function verifyNewDevice(code: string): Promise<string | null> {
    const step = nextStep(await postAuth("sign-in/new-device", { challengeId, code }));
    if (step.kind === "error") return step.message;
    finish();
    return null;
  }

  const honeypot = (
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
  );

  if (view === "set_password") {
    return (
      <div className="space-y-4">
        <h1 className={s.title}>Set a new password</h1>
        <ResetPasswordForm
          initialEmail={email.trim()}
          lockEmail
          note="For your security, set a new password. We emailed you a 6-digit code."
          target={variant === "admin" ? "/admin/sign-in" : "/dashboard"}
          theme={theme}
        />
      </div>
    );
  }

  if (view === "new_device") {
    return (
      <div className="space-y-4">
        <h1 className={s.title}>Confirm it is you</h1>
        <CodeStep
          intro="We do not recognise this device. We emailed you a 6-digit code."
          submitLabel="Continue"
          onSubmit={verifyNewDevice}
          theme={theme}
        />
      </div>
    );
  }

  if (view === "code_enter") {
    return (
      <div className="space-y-4">
        <h1 className={s.title}>Check your email</h1>
        <CodeStep
          intro={`If an account exists for ${email.trim()}, we've sent a 6-digit code.`}
          submitLabel="Sign in"
          onSubmit={verifyCode}
          theme={theme}
        />
        {honeypot}
        {emailCooldown === 0 && <Turnstile onToken={setToken} resetKey={tsKey} />}
        <ErrorText message={error} theme={theme} />
        <div className={`flex items-center justify-between ${s.muted}`}>
          <button
            type="button"
            disabled={pending || emailCooldown > 0 || (TURNSTILE_ENABLED && !token)}
            className={s.link}
            onClick={() => void sendEmailCode()}
          >
            {emailCooldown > 0 ? `Resend code in ${emailCooldown}s` : "Resend code"}
          </button>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              setError(null);
              resetTurnstile();
              setView("code_email");
            }}
          >
            Change email
          </button>
        </div>
      </div>
    );
  }

  if (view === "wa_code") {
    return (
      <div className="space-y-4">
        <h1 className={s.title}>Check WhatsApp</h1>
        <p className={s.muted}>
          If <strong>{waMeta?.e164 ?? mobileNumber}</strong> is verified on a {brand.name} account, we&apos;ve sent a 6-digit code from Conveys on WhatsApp.
        </p>
        <form onSubmit={(e) => void submitWhatsappOtp(e)} className="space-y-4">
          {honeypot}
          <TextField
            id="wa-login-code"
            label="6-digit code"
            value={waCode}
            onChange={(v) => {
              setWaCode(v.replace(/\D/g, "").slice(0, 6));
              setError(null);
            }}
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={6}
            theme={theme}
          />
          <ErrorText message={error} theme={theme} />
          <SubmitButton pending={pending} theme={theme} disabled={waCode.length !== 6}>
            Sign in
          </SubmitButton>
        </form>
        {waCooldown === 0 && <Turnstile onToken={setToken} resetKey={tsKey} />}
        <div className={`flex items-center justify-between ${s.muted}`}>
          <button
            type="button"
            disabled={pending || waCooldown > 0 || (TURNSTILE_ENABLED && !token)}
            className={s.link}
            onClick={() => void sendWhatsappOtp()}
          >
            {waCooldown > 0 ? `Resend OTP in ${waCooldown}s` : "Resend WhatsApp OTP"}
          </button>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              setError(null);
              setWaCode("");
              resetTurnstile();
              setView("wa_phone");
            }}
          >
            Change number
          </button>
        </div>
        <div className={`flex justify-between ${s.muted}`}>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              setError(null);
              resetTurnstile();
              setView("code_email");
            }}
          >
            Email me a code instead
          </button>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              setError(null);
              resetTurnstile();
              setView("password");
            }}
          >
            Use my password instead
          </button>
        </div>
      </div>
    );
  }

  if (view === "wa_phone") {
    return (
      <form onSubmit={(e) => void requestWhatsapp(e)} className="space-y-4" noValidate>
        <h1 className={s.title}>Sign in with WhatsApp</h1>
        <p className={s.muted}>Verify with a 6-digit OTP sent on WhatsApp (for accounts with a verified mobile number).</p>
        {honeypot}
        <div>
          <label htmlFor="wa-mobile-number" className={s.label}>
            WhatsApp mobile number
          </label>
          <div className="flex gap-2">
            <select
              id="wa-country-code"
              aria-label="Country code"
              value={countryIso}
              disabled={pending}
              onChange={(e) => {
                setCountryIso(e.target.value);
                setError(null);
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
              id="wa-mobile-number"
              name="mobileNumber"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="98765 43210"
              required
              disabled={pending}
              value={mobileNumber}
              onChange={(e) => {
                setMobileNumber(e.target.value);
                setError(null);
              }}
              className={s.input}
            />
          </div>
        </div>
        <Turnstile onToken={setToken} resetKey={tsKey} />
        <ErrorText message={error} theme={theme} />
        <SubmitButton pending={pending} theme={theme} disabled={TURNSTILE_ENABLED && !token}>
          Send code on WhatsApp
        </SubmitButton>
        <div className={`flex justify-between ${s.muted}`}>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              setError(null);
              resetTurnstile();
              setView("code_email");
            }}
          >
            Email me a code instead
          </button>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              setError(null);
              resetTurnstile();
              setView("password");
            }}
          >
            Use my password instead
          </button>
        </div>
      </form>
    );
  }

  if (view === "code_email") {
    return (
      <form onSubmit={(e) => void requestCode(e)} className="space-y-4">
        <h1 className={s.title}>Email me a code</h1>
        {honeypot}
        <TextField id="email" label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" theme={theme} />
        <Turnstile onToken={setToken} resetKey={tsKey} />
        <ErrorText message={error} theme={theme} />
        <SubmitButton pending={pending} theme={theme} disabled={TURNSTILE_ENABLED && !token}>
          Send code
        </SubmitButton>
        <p className={s.muted}>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              setError(null);
              resetTurnstile();
              setView("password");
            }}
          >
            Use my password instead
          </button>
        </p>
      </form>
    );
  }

  // Provider buttons are their own forms, so they sit after (never inside) the password form.
  return (
    <div className="space-y-4">
      <form onSubmit={(e) => void submitPassword(e)} className="space-y-4">
        <h1 className={s.title}>Sign in</h1>
        {honeypot}
        <TextField id="email" label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" theme={theme} />
        <TextField id="password" label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" theme={theme} />
        <Turnstile onToken={setToken} resetKey={tsKey} />
        <ErrorText message={error} theme={theme} />
        <SubmitButton pending={pending} theme={theme} disabled={TURNSTILE_ENABLED && !token}>
          Sign in
        </SubmitButton>
        <div className={`flex justify-between ${s.muted}`}>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              setError(null);
              resetTurnstile();
              setView("code_email");
            }}
          >
            Email me a code instead
          </button>
          <Link href={forgotHref} className={s.link}>
            Forgot password?
          </Link>
        </div>
        {methods.whatsapp && (
          <p className={s.muted}>
            <button
              type="button"
              className={s.link}
              onClick={() => {
                setError(null);
                resetTurnstile();
                setView("wa_phone");
              }}
            >
              Send code on WhatsApp
            </button>
          </p>
        )}
      </form>
      <SocialButtons methods={methods} redirectUrl={redirectUrl} theme={theme} />
    </div>
  );
}
