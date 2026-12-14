"use client";

import { useState, type FormEvent, type JSX } from "react";
import { TURNSTILE_ENABLED, Turnstile } from "@/components/auth/Turnstile";
import { ErrorText, SubmitButton, TextField, styles } from "@/components/auth/fields";

export function ContactSupportForm(): JSX.Element {
  const s = styles("light");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Support");
  const [message, setMessage] = useState("");
  const [hp, setHp] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (TURNSTILE_ENABLED && !token) {
      setError("Please complete the security check and try again.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        email: email.trim(),
        topic,
        message: message.trim(),
      };
      if (token) payload["turnstileToken"] = token;
      if (hp) payload["hp"] = hp;
      const res = await fetch("/api/contact", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      setToken(null);
      setTsKey((k) => k + 1);
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Something went wrong. Please email info@conveys.in.");
        return;
      }
      setSent(true);
    } catch {
      setError("Network error while sending message. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
        <p className="font-semibold">Message sent!</p>
        <p className="mt-1">We received your request and will reply within 3 working days.</p>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 not-prose">
      <div
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}
        aria-hidden="true"
      >
        <input type="text" name="companyFax" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="contact-name" label="Your name" value={name} onChange={setName} autoComplete="name" theme="light" />
        <TextField id="contact-email" label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" theme="light" />
      </div>
      <div>
        <label htmlFor="contact-topic" className={s.label}>
          Topic
        </label>
        <select
          id="contact-topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className={s.input}
        >
          <option value="Support">Support</option>
          <option value="Sales">Sales &amp; Onboarding</option>
          <option value="Billing">Billing &amp; Refunds</option>
          <option value="Privacy">Privacy &amp; Legal</option>
        </select>
      </div>
      <div>
        <label htmlFor="contact-message" className={s.label}>
          Message
        </label>
        <textarea
          id="contact-message"
          required
          rows={4}
          maxLength={2000}
          placeholder="Tell us how we can help..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={s.input}
        />
      </div>
      <Turnstile onToken={setToken} resetKey={tsKey} />
      <ErrorText message={error} theme="light" />
      <SubmitButton pending={pending} theme="light" disabled={TURNSTILE_ENABLED && !token}>
        Send message
      </SubmitButton>
    </form>
  );
}
