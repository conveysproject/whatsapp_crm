"use client";

import { useState, useRef, type JSX, type ChangeEvent } from "react";
import { EmbeddedSignupButton, type ConnectResult } from "./EmbeddedSignupButton";
import { useBrand } from "@/hooks/useBrand";
export type { ConnectResult };

interface ConnectWhatsAppModalProps {
  flow: "onboarding" | "reconnect";
  onSuccess: (result: ConnectResult) => void;
  onClose?: () => void;
  variant?: "modal" | "inline";
}

type Step = "choose" | "verify";

const STEP_LABELS: Record<Step, string> = {
  choose: "Step 1 of 2 — Number Type",
  verify: "Step 2 of 2 — Verify & Connect",
};

export function ConnectWhatsAppModal({ flow, onSuccess, onClose, variant = "modal" }: ConnectWhatsAppModalProps): JSX.Element {
  const [step, setStep] = useState<Step>("choose");
  const [isSMB, setIsSMB] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  function handleChoose(smb: boolean): void {
    setIsSMB(smb);
    setStep("verify");
  }

  const isWide = step === "choose";

  const inner = (
    <div className={variant === "modal" ? `bg-white rounded-2xl shadow-2xl w-full ${isWide ? "max-w-3xl" : "max-w-xl"}` : "w-full"}>
      {/* Step indicator */}
      {variant === "modal" && (
        <div className="px-6 pt-4 pb-0 flex items-center gap-3">
          <span className="text-xs text-gray-400">{STEP_LABELS[step]}</span>
          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-500 rounded-full transition-all"
              style={{ width: step === "choose" ? "50%" : "100%" }}
            />
          </div>
        </div>
      )}

      {/* Header */}
      <div className={`flex items-center justify-between ${variant === "modal" ? "px-6 pt-4 pb-4 border-b" : "pb-3 border-b"}`}>
        <h2 className="text-lg font-semibold text-gray-900">
          {step === "choose" ? "2 Ways to Setup WhatsApp API Number" : "Verify Your Business"}
        </h2>
        {variant === "modal" && onClose && (
          <button type="button" onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {step === "choose" ? (
        <ChooseStep onChoose={handleChoose} />
      ) : (
        <VerifyStep
          flow={flow}
          isSMB={isSMB}
          errorMsg={errorMsg}
          onBack={() => { setStep("choose"); setErrorMsg(""); }}
          onSuccess={onSuccess}
          onError={setErrorMsg}
        />
      )}
    </div>
  );

  if (variant === "inline") return inner;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      {inner}
    </div>
  );
}

function ChooseStep({ onChoose }: { onChoose: (smb: boolean) => void }): JSX.Element {
  const brandName = useBrand().name;
  return (
    <div className="py-4 space-y-4 px-6 pt-6 pb-4 border-b">
      <p className="text-sm text-gray-500">You can connect your number in two ways. Here&apos;s how they differ.</p>
      <div className="grid grid-cols-2 gap-6">

        {/* WA Business App Number */}
        <div className="border border-gray-200 rounded-xl flex flex-col">
          <div className="bg-purple-50 rounded-t-xl border-b border-purple-100 px-4 py-2.5">
            <p className="text-purple-700 font-semibold text-sm">WA Business App Number</p>
          </div>
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="overflow-y-auto px-4 py-3 space-y-3" style={{ maxHeight: "320px" }}>
              <InfoRow label="Requirements Before Connecting">
                <BulletItem>A number registered on WhatsApp Business App <strong>version 2.24.17+</strong></BulletItem>
                <BulletItem>GST Certificate or Active Website needed for verification</BulletItem>
              </InfoRow>
              <InfoRow label="Number">
                <BulletItem>No new number needed</BulletItem>
                <BulletItem muted>Use your existing WhatsApp Business App number</BulletItem>
              </InfoRow>
              <InfoRow label="App Usage">
                <BulletItem>Continue using WhatsApp Business App alongside {brandName}</BulletItem>
                <BulletItem muted>Messages sync between {brandName} &amp; app</BulletItem>
              </InfoRow>
              <InfoRow label="Broadcasts">
                <BulletItem orange>Slower Broadcast Speeds</BulletItem>
                <BulletItem muted>Broadcast to 10,000 contacts could take an hour to send</BulletItem>
              </InfoRow>
              <InfoRow label="Chat Automations">
                <BulletItem>Possible to use Chatbots &amp; AI Agent for customer replies</BulletItem>
              </InfoRow>
              <InfoRow label="Groups, Status &amp; Calling">
                <BulletItem>Groups, Status, and Calling available on WA Business App</BulletItem>
                <BulletItem muted>WA Calling not possible from {brandName}</BulletItem>
              </InfoRow>
              <InfoRow label="Display Name">
                <BulletItem>Display name depends on contact saving</BulletItem>
                <BulletItem muted>Customers see your name only if they saved your number</BulletItem>
              </InfoRow>
            </div>
            <div className="px-4 pb-4 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => onChoose(true)}
                className="w-full py-2 border border-purple-400 text-purple-600 hover:bg-purple-50 text-sm font-medium rounded-lg transition-colors"
              >
                Proceed with WA Business
              </button>
            </div>
          </div>
        </div>

        {/* New Number */}
        <div className="border border-gray-200 rounded-xl flex flex-col">
          <div className="bg-blue-50 rounded-t-xl border-b border-blue-100 px-4 py-2.5">
            <p className="text-blue-700 font-semibold text-sm">New Number</p>
          </div>
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="overflow-y-auto px-4 py-3 space-y-3" style={{ maxHeight: "320px" }}>
              <InfoRow label="Requirements Before Connecting">
                <BulletItem>Fresh number not on WA Personal/Business</BulletItem>
                <BulletItem>Must be able to receive OTP via call or SMS</BulletItem>
                <BulletItem>GST Certificate or Active Website needed for verification</BulletItem>
              </InfoRow>
              <InfoRow label="Number">
                <BulletItem>Requires a fresh phone number</BulletItem>
                <BulletItem muted>Cannot be already registered on WhatsApp</BulletItem>
              </InfoRow>
              <InfoRow label="App Usage">
                <BulletItem>Cannot use WhatsApp Business/Personal app</BulletItem>
                <BulletItem muted>Fully API-based — manage everything inside {brandName}</BulletItem>
              </InfoRow>
              <InfoRow label="Broadcasts">
                <BulletItem green>Faster Broadcast Speeds</BulletItem>
                <BulletItem muted>Broadcast to 10,000 contacts in just a few minutes</BulletItem>
              </InfoRow>
              <InfoRow label="Chat Automations">
                <BulletItem>Possible to use Chatbots &amp; AI Agent for customer replies</BulletItem>
              </InfoRow>
              <InfoRow label="Groups, Status &amp; Calling">
                <BulletItem>Groups &amp; Status sharing won&apos;t be available</BulletItem>
                <BulletItem muted>Dedicated API number only — no WA app access</BulletItem>
              </InfoRow>
              <InfoRow label="Display Name">
                <BulletItem green>Verified business name after verification</BulletItem>
                <BulletItem muted>Customers see your business name even without saving your number</BulletItem>
              </InfoRow>
            </div>
            <div className="px-4 pb-4 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => onChoose(false)}
                className="w-full py-2 border border-blue-400 text-blue-600 hover:bg-blue-50 text-sm font-medium rounded-lg transition-colors"
              >
                Proceed with New Number
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

interface VerifyStepProps {
  flow: "onboarding" | "reconnect";
  isSMB: boolean;
  errorMsg: string;
  onBack: () => void;
  onSuccess: (result: ConnectResult) => void;
  onError: (msg: string) => void;
}

function VerifyStep({ flow, isSMB, errorMsg, onBack, onSuccess, onError }: VerifyStepProps): JSX.Element {
  const [alreadyVerified, setAlreadyVerified] = useState(false);
  const [gstFile, setGstFile] = useState<File | null>(null);
  const [gstError, setGstError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploaded, setUploaded] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpPhone, setHelpPhone] = useState("");
  const [helpNote, setHelpNote] = useState("");
  const [helpSending, setHelpSending] = useState(false);
  const [helpSent, setHelpSent] = useState(false);
  const [helpError, setHelpError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function submitAssistedHelp(): Promise<void> {
    setHelpSending(true);
    setHelpError("");
    try {
      const res = await fetch("/api/v1/whatsapp-account/assisted-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: helpPhone.trim(),
          note: helpNote.trim(),
          mode: isSMB ? "wa_business_app" : "new_number",
          lastError: errorMsg,
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setHelpError(j?.error?.message ?? "Could not send request. Please try again.");
        return;
      }
      setHelpSent(true);
    } catch {
      setHelpError("Network error — please try again.");
    } finally {
      setHelpSending(false);
    }
  }

  function handleFile(e: ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const allowedExts = ["pdf", "jpg", "jpeg", "png"];
    if (!allowedExts.includes(ext)) {
      setGstError("Only PDF, JPEG, JPG and PNG files are supported. Do not use screenshots.");
      setGstFile(null);
      return;
    }
    setGstError("");
    setGstFile(file);
    setUploading(true);
    setUploadError("");
    setUploaded(false);

    const formData = new FormData();
    formData.append("file", file);
    fetch("/api/v1/whatsapp-account/verification-upload", { method: "POST", body: formData })
      .then((r) =>
        r.json().then((json: { data?: { url: string }; error?: { message?: string } }) => {
          if (!r.ok) {
            setUploadError(json.error?.message ?? "Upload failed. Please try again.");
          } else {
            setUploaded(true);
          }
        })
      )
      .catch(() => setUploadError("Network error during upload. Please try again."))
      .finally(() => setUploading(false));
  }

  return (
    <div className="px-6 py-5 space-y-5">
      {/* Back + title */}
      <div className="flex items-center gap-2">
        <button type="button" onClick={onBack} className="text-gray-400 hover:text-gray-600">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h3 className="font-semibold text-gray-900">Verify Your Business</h3>
        <span className="text-xs font-medium bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Recommended</span>
      </div>
      <p className="text-sm text-gray-500 -mt-2">
        Optional before connecting — after uploading (or skipping), click <strong>Connect with Meta</strong> below to link your number.
      </p>

      {/* Why verify */}
      <div className="border border-gray-200 rounded-lg px-4 py-3 space-y-1">
        <p className="text-sm font-semibold text-gray-700">Why Verification is Important:</p>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <svg className="w-4 h-4 text-green-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          Messaging limit increases from <strong className="mx-1">250 → 1,000</strong> customers per day
        </div>
      </div>

      {/* Already verified checkbox */}
      <label className="flex items-start gap-3 border border-gray-200 rounded-lg px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors">
        <input
          type="checkbox"
          checked={alreadyVerified}
          onChange={(e) => setAlreadyVerified(e.target.checked)}
          className="mt-0.5 accent-brand-600"
        />
        <div>
          <p className="text-sm font-medium text-gray-800">My business is already verified by Meta</p>
          <p className="text-xs text-gray-400 mt-0.5">Select this if you have already completed Meta Business Verification</p>
        </div>
      </label>

      {/* Verification methods — always visible, dimmed when already verified */}
      <div className={alreadyVerified ? "opacity-40 pointer-events-none select-none" : ""}>
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">Verification Method</p>
        <div className="grid grid-cols-2 gap-4">

          {/* GST Certificate */}
          <div className="border border-green-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-sm text-gray-800">Verify using GST Certificate</p>
              <span className="text-xs font-medium bg-green-600 text-white px-2 py-0.5 rounded-full">Fastest</span>
            </div>
            <ul className="space-y-1.5 text-xs text-gray-500">
              <li className="flex items-start gap-1.5">
                <svg className="w-3.5 h-3.5 mt-0.5 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Takes a few minutes to a few hours
              </li>
              <li className="flex items-start gap-1.5">
                <svg className="w-3.5 h-3.5 mt-0.5 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                Supported: PDF, JPEG, JPG &amp; PNG (no screenshots)
              </li>
            </ul>

            {uploading ? (
              <div className="border border-gray-200 bg-gray-50 rounded-lg px-3 py-2.5 flex items-center gap-2 text-sm text-gray-500">
                <span className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin shrink-0" aria-hidden="true" />
                Uploading…
              </div>
            ) : gstFile && uploaded ? (
              <div className="border border-green-400 bg-green-50 rounded-lg px-3 py-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-green-700 min-w-0">
                    <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                    <span className="text-xs font-medium truncate">{gstFile.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setGstFile(null); setUploaded(false); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                    className="ml-2 shrink-0 text-red-400 hover:text-red-600"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
                <p className="text-xs text-green-600">Document uploaded successfully</p>
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5">
                  Next step required: saving this document does not connect WhatsApp automatically. Click <strong>Connect with Meta</strong> below to finish setup.
                </p>
              </div>
            ) : gstFile && uploadError ? (
              <div className="border border-red-200 bg-red-50 rounded-lg px-3 py-2.5 space-y-1.5">
                <p className="text-xs text-red-600">{uploadError}</p>
                <button
                  type="button"
                  onClick={() => { setGstFile(null); setUploadError(""); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                  className="text-xs text-red-500 hover:text-red-700 underline"
                >
                  Try again
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2 border border-dashed border-green-400 text-green-600 hover:bg-green-50 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                Upload GST Certificate
              </button>
            )}
            <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleFile} />
            {gstError && <p className="text-xs text-red-500">{gstError}</p>}
          </div>

          {/* Website Domain */}
          <div className="border border-gray-200 rounded-xl p-4 space-y-3">
            <p className="font-semibold text-sm text-gray-800">Verify using Website Domain</p>
            <ul className="space-y-1.5 text-xs text-gray-500">
              <li className="flex items-start gap-1.5">
                <svg className="w-3.5 h-3.5 mt-0.5 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Takes 3–5 working days
              </li>
              <li className="flex items-start gap-1.5">
                <svg className="w-3.5 h-3.5 mt-0.5 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                Requires a verifiable website with additional details
              </li>
            </ul>
            <a
              href="https://www.facebook.com/business/help/2058515294227817"
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-2 border border-gray-300 text-gray-600 hover:bg-gray-50 text-xs font-medium rounded-lg transition-colors text-center"
            >
              Watch how to verify
            </a>
          </div>

        </div>
      </div>

      {/* API error */}
      {errorMsg && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Footer — connect directly without a separate Step 3 */}
      <div className="pt-2 border-t border-gray-100 space-y-2">
        {!alreadyVerified && (
          <p className="text-xs text-center text-gray-500">Verification is optional — click <strong>Connect with Meta</strong> now and verify later if needed</p>
        )}
        <EmbeddedSignupButton flow={flow} isSMB={isSMB} onSuccess={onSuccess} onError={onError} />

        <div className="pt-1 text-center">
          <button
            type="button"
            onClick={() => { setHelpOpen((o) => !o); setHelpError(""); }}
            className="text-xs font-medium text-brand-600 hover:text-brand-700 hover:underline"
          >
            {helpOpen ? "Hide assisted setup" : "Having trouble connecting? Request assisted setup"}
          </button>
        </div>

        {(helpOpen || helpSent) && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2.5 text-left">
            {helpSent ? (
              <p className="text-xs font-medium text-brand-700">
                Request received — our onboarding team has been notified and will reach out to help you connect WhatsApp.
              </p>
            ) : (
              <>
                <p className="text-xs text-gray-600">
                  Leave your WhatsApp/phone number and any issue you saw in Meta&apos;s window — our team will help finish setup with you.
                </p>
                <input
                  type="tel"
                  value={helpPhone}
                  onChange={(e) => setHelpPhone(e.target.value)}
                  placeholder="Phone / WhatsApp number with country code"
                  className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <input
                  type="text"
                  value={helpNote}
                  onChange={(e) => setHelpNote(e.target.value)}
                  placeholder="Optional note (e.g. popup error, existing WA Business number)"
                  className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                {helpError && <p className="text-xs text-red-600">{helpError}</p>}
                <button
                  type="button"
                  disabled={helpSending}
                  onClick={() => void submitAssistedHelp()}
                  className="w-full rounded-md bg-brand-600 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {helpSending ? "Sending request…" : "Request Assisted Setup"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }): JSX.Element {
  return (
    <div className="pb-3 border-b border-gray-100 last:border-b-0 last:pb-0">
      <p className="text-xs font-medium text-gray-400 mb-1">{label}</p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function BulletItem({ children, muted, orange, green }: { children: React.ReactNode; muted?: boolean; orange?: boolean; green?: boolean }): JSX.Element {
  const color = orange ? "text-orange-600" : green ? "text-green-600" : muted ? "text-gray-400" : "text-gray-700";
  return (
    <p className={`text-sm ${color} flex gap-1.5`}>
      <span className="mt-0.5 shrink-0">•</span>
      <span>{children}</span>
    </p>
  );
}
