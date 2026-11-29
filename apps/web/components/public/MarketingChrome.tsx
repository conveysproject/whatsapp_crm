"use client";

import Link from "next/link";
import { useState, type JSX } from "react";
import { bricolage, dmSans } from "@/lib/fonts";

const NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Calculator", href: "/#calculator" },
  { label: "Compare", href: "/compare" },
  { label: "Help Center", href: "/docs" },
] as const;

export function WbmsgBrandMark({ lightText = false }: { lightText?: boolean }): JSX.Element {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0BBF77] to-[#089058] shadow-sm shadow-[#0BBF77]/30"
        aria-hidden="true"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3C7.03 3 3 6.81 3 11.5c0 2.02.75 3.88 2.01 5.34L4.2 21l4.43-1.26c1.05.38 2.19.59 3.37.59 4.97 0 9-3.81 9-8.83C21 6.81 16.97 3 12 3Z"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 11.7l2.2 2.2 4.8-4.8"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={`font-br text-lg font-extrabold tracking-tight ${
          lightText ? "text-white" : "text-[#0A1912]"
        }`}
      >
        WBMSG
      </span>
    </span>
  );
}

/**
 * Sticky Emerald-Slate public header rendered across marketing, comparison, legal and docs routes.
 * Kept separate from PublicNav so default auth route golden snapshots remain intact.
 */
export function MarketingHeader({ dark = false }: { dark?: boolean }): JSX.Element {
  const [open, setOpen] = useState(false);

  return (
    <header
      className={`${bricolage.variable} ${dmSans.variable} sticky top-0 z-50 border-b backdrop-blur-md transition-colors ${
        dark
          ? "border-[#14402F] bg-[#061B14]/90 text-white"
          : "border-[#DCECE3] bg-white/95 text-[#0A1912]"
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="WBMSG Home">
          <WbmsgBrandMark lightText={dark} />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm font-medium transition-colors ${
                dark
                  ? "text-emerald-100/80 hover:text-white"
                  : "text-[#375144] hover:text-[#0A1912]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/sign-in"
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              dark
                ? "text-emerald-100 hover:bg-white/10 hover:text-white"
                : "text-[#375144] hover:bg-[#F0FBF6] hover:text-[#0A1912]"
            }`}
          >
            Log in
          </Link>
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0BBF77] px-4 py-2 text-sm font-bold text-[#042116] shadow-sm shadow-[#0BBF77]/25 transition hover:bg-[#19D488]"
          >
            Start Free →
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Toggle menu"
          className={`inline-flex items-center justify-center rounded-lg border p-2 md:hidden ${
            dark
              ? "border-[#184C38] text-emerald-100"
              : "border-[#DCECE3] text-[#0A1912]"
          }`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <div
          className={`border-t px-4 py-4 md:hidden ${
            dark ? "border-[#14402F] bg-[#061B14]" : "border-[#DCECE3] bg-white"
          }`}
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`rounded-md px-2 py-1.5 text-sm font-medium ${
                  dark ? "text-emerald-100" : "text-[#375144]"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-emerald-500/20 pt-3">
              <Link
                href="/sign-in"
                onClick={() => setOpen(false)}
                className={`flex-1 rounded-lg border px-3 py-2 text-center text-sm font-semibold ${
                  dark
                    ? "border-[#1B553E] text-white"
                    : "border-[#DCECE3] text-[#0A1912]"
                }`}
              >
                Log in
              </Link>
              <Link
                href="/sign-up"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg bg-[#0BBF77] px-3 py-2 text-center text-sm font-bold text-[#042116]"
              >
                Start Free
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function MarketingFooter(): JSX.Element {
  return (
    <footer className={`${bricolage.variable} ${dmSans.variable} border-t border-[#143F2E] bg-[#061B14] text-emerald-100/80`}>
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" aria-label="WBMSG Home">
              <WbmsgBrandMark lightText />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-emerald-100/70">
              Zero-markup WhatsApp Business API &amp; CRM platform built for Indian teams. Shared inbox,
              Kanban deals, campaigns, flows, and AI smart replies hosted in India (ap-south-1).
            </p>
            <p className="mt-4 text-xs font-medium text-emerald-300/80">
              Official Meta Tech Provider · Operated by Conveys Information Technology
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-300">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/#features" className="hover:text-white">Features</Link></li>
              <li><Link href="/#pricing" className="hover:text-white">Zero-Markup Pricing</Link></li>
              <li><Link href="/#calculator" className="hover:text-white">Savings Calculator</Link></li>
              <li><Link href="/docs" className="hover:text-white">Help Center &amp; Guides</Link></li>
              <li><Link href="/docs/getting-started/connect-whatsapp" className="hover:text-white">Connect WABA</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-300">Compare</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/compare" className="hover:text-white">All Alternatives</Link></li>
              <li><Link href="/compare/wati-alternative" className="hover:text-white">WBMSG vs Wati</Link></li>
              <li><Link href="/compare/interakt-alternative" className="hover:text-white">WBMSG vs Interakt</Link></li>
              <li><Link href="/compare/aisensy-alternative" className="hover:text-white">WBMSG vs AiSensy</Link></li>
              <li><Link href="/compare/doubletick-alternative" className="hover:text-white">WBMSG vs DoubleTick</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-300">Legal &amp; Support</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/terms" className="hover:text-white">Terms and Conditions</Link></li>
              <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-white">Refund Policy</Link></li>
              <li><Link href="/cancellation-policy" className="hover:text-white">Cancellation Policy</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#143F2E] pt-6 text-xs text-emerald-200/60 sm:flex-row sm:items-center">
          <span>© 2026 WBMSG · Conveys Information Technology. All rights reserved.</span>
          <span>
            Support: <a href="mailto:info@conveys.in" className="underline hover:text-white">info@conveys.in</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
