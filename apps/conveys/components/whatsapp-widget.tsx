"use client";

import React, { useState, type JSX } from "react";

const WHATSAPP_NUMBER = "919907072035";
const DEFAULT_MESSAGE = "Hi Conveys team! I'd like to discuss a project.";

function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }): JSX.Element {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.12c-.24.69-1.42 1.32-1.97 1.4-.52.08-1.18.11-1.91-.12-.45-.14-1.02-.34-1.75-.66-3.08-1.33-5.09-4.43-5.24-4.63-.15-.2-1.25-1.66-1.25-3.17 0-1.51.79-2.25 1.07-2.56.28-.3.61-.38.81-.38.2 0 .41.01.59.01.19 0 .45-.07.7.54.26.62.88 2.14.95 2.3.08.15.13.34.03.54-.1.2-.15.33-.3.5-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.41-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.36.08.13.08.76-.16 1.45z" />
    </svg>
  );
}

export function buildConveysWhatsAppUrl(message: string): string {
  const trimmed = message.trim();
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return trimmed ? `${base}?text=${encodeURIComponent(trimmed)}` : base;
}

export function ConveysWhatsAppWidget(): JSX.Element {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);

  const href = buildConveysWhatsAppUrl(message);

  return (
    <div className="fixed bottom-5 left-5 z-50 flex flex-col items-start gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="WhatsApp Chat"
          className="w-[320px] max-w-[calc(100vw-40px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated"
        >
          <div
            className="flex items-start justify-between gap-3 px-4 py-3.5 text-white"
            style={{ background: "linear-gradient(135deg, #12c665 0%, #009446 100%)" }}
          >
            <div>
              <p className="text-sm font-bold leading-snug">Hi there!</p>
              <p className="mt-0.5 text-xs text-emerald-50">Conveys IT • Replies quickly on WhatsApp</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp chat"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-base leading-none text-white transition hover:bg-white/30"
            >
              ×
            </button>
          </div>

          <div className="space-y-3 p-4">
            <p className="text-xs leading-relaxed text-slate-600">
              Ask our Mumbai engineering team about websites, mobile apps, WhatsApp CRM, or AI automation.
            </p>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-label="WhatsApp message"
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-105"
              style={{ background: "linear-gradient(135deg, #12c665 0%, #009446 100%)" }}
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>Start Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Chat with us on WhatsApp"
        aria-expanded={open}
        className="inline-flex h-12 items-center gap-2.5 rounded-full px-4 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
        style={{ background: "linear-gradient(135deg, #12c665 0%, #009446 100%)" }}
      >
        <WhatsAppIcon className="h-5 w-5" />
        <span className="hidden sm:inline">Chat with us</span>
      </button>
    </div>
  );
}
