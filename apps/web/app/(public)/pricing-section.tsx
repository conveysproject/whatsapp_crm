"use client";

import { useState } from "react";
import Link from "next/link";
import type { JSX } from "react";
import { pricingCards, freeAllowanceLabel, type Currency, type PublicPricing } from "@/lib/public-pricing";

// Included on every account: there are no plans, seats or feature tiers. Only messages are billed.
const INCLUDED = [
  "Unlimited team members",
  "Unlimited contacts",
  "Shared team inbox",
  "Campaigns & broadcasts",
  "Flows & chatbots",
  "AI smart replies",
  "Deals Kanban CRM",
  "Support replies are never counted",
];

export default function PricingSection({ pricing }: { pricing: PublicPricing | null }): JSX.Element {
  const [currency, setCurrency] = useState<Currency>("inr");
  const cards = pricing ? pricingCards(pricing, currency) : [];
  const freeLabel = freeAllowanceLabel(pricing?.freeAllowance ?? 500);

  return (
    <section id="pricing" className="bg-white py-20 text-[#0A1912]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="text-center">
          <span className="inline-flex items-center rounded-full border border-[#B0E8D0] bg-[#ECFDF5] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#087F50]">
            Transparent Postpaid Pricing
          </span>
          <h2 className="font-br mt-4 text-3xl font-extrabold tracking-tight text-[#0A1912] sm:text-4xl">
            Every Feature Included. Zero Per-Seat Tax.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-[#375144]">
            Start with {freeLabel}. Upgrade automatically through simple monthly volume bands capped
            at your maximum tier — never billed twice for seats or workflows.
          </p>
        </div>

        {/* Zero-markup callout */}
        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-[#86EFAC] border-l-4 border-l-[#0BBF77] bg-[#F0FDF6] p-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#087F50]">
            0% Markup on Meta Message Charges
          </div>
          <p className="mt-1 text-sm leading-relaxed text-[#14532D]">
            Meta charges directly per delivered Marketing, Utility, or Authentication message at its
            published base rate. WBMSG adds ₹0 markup and never counts incoming customer support
            replies.
          </p>
        </div>

        {cards.length > 0 ? (
          <>
            <div className="mt-8 flex items-center justify-center gap-3">
              <span className={`text-sm font-semibold ${currency === "inr" ? "text-[#0A1912]" : "text-[#637C6F]"}`}>
                India (₹)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={currency === "usd"}
                aria-label="Toggle USD or INR pricing"
                onClick={() => setCurrency((c) => (c === "inr" ? "usd" : "inr"))}
                className={`relative h-7 w-12 rounded-full transition-colors ${
                  currency === "usd" ? "bg-[#0BBF77]" : "bg-[#CBDAD2]"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    currency === "usd" ? "left-6" : "left-1"
                  }`}
                />
              </button>
              <span className={`text-sm font-semibold ${currency === "usd" ? "text-[#0A1912]" : "text-[#637C6F]"}`}>
                International ($)
              </span>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map((c, idx) => {
                const isDark = idx === 1 || c.isCap;
                return (
                  <div
                    key={c.key}
                    className={`flex flex-col rounded-2xl border p-6 transition shadow-sm ${
                      isDark
                        ? "border-[#0E3F2D] bg-[#061B14] text-white shadow-xl"
                        : "border-[#DCECE3] bg-white text-[#0A1912]"
                    }`}
                  >
                    {idx === 1 && (
                      <span className="mb-3 inline-block w-fit rounded-full bg-[#0BBF77] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#042116]">
                        Most Popular
                      </span>
                    )}
                    {c.isCap && idx !== 1 && (
                      <span className="mb-3 inline-block w-fit rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                        Monthly Cap
                      </span>
                    )}
                    <div className={`text-sm font-bold ${isDark ? "text-emerald-300" : "text-[#587466]"}`}>
                      {c.key}
                    </div>
                    <div className="font-br mt-2 text-3xl font-extrabold">{c.price}</div>
                    <div className={`mt-1 text-xs ${isDark ? "text-emerald-100/75" : "text-[#587466]"}`}>
                      {c.note} · {c.range}
                    </div>
                    <Link
                      href="/sign-up"
                      className={`mt-6 inline-flex justify-center rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                        isDark
                          ? "bg-[#0BBF77] text-[#042116] hover:bg-[#19D488]"
                          : "border border-[#DCECE3] bg-[#F6FBF8] text-[#0A1912] hover:border-[#0BBF77]"
                      }`}
                    >
                      {c.price === "₹0" || c.price === "$0" ? "Start Free" : "Get Started"}
                    </Link>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[#DCECE3] bg-[#F6FBF8] p-7 text-center">
            <div className="text-sm font-bold text-[#087F50]">Start Free Today</div>
            <div className="font-br mt-2 text-2xl font-extrabold text-[#0A1912]">{freeLabel}</div>
            <p className="mt-2 text-sm text-[#496356]">
              Then one capped monthly volume bill — never per-seat pricing.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/sign-up"
                className="flex-1 rounded-xl bg-[#0BBF77] px-4 py-2.5 text-sm font-bold text-[#042116] hover:bg-[#19D488]"
              >
                Start Free
              </Link>
              <Link
                href="/contact"
                className="flex-1 rounded-xl border border-[#DCECE3] bg-white px-4 py-2.5 text-sm font-semibold text-[#0A1912] hover:border-[#0BBF77]"
              >
                Talk to Sales
              </Link>
            </div>
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-[#DCECE3] bg-[#F6FBF8] p-6">
          <div className="text-center text-xs font-extrabold uppercase tracking-widest text-[#087F50]">
            Included on Every Workspace
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm font-medium text-[#1F3A2D]">
                <svg className="h-4 w-4 shrink-0 text-[#0BBF77]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-6 text-center text-xs text-[#587466]">
          No credit card required · Usage alerts before moving bands · Meta&apos;s base conversation rates
          are billed directly by Meta.{" "}
          <a
            href="https://developers.facebook.com/docs/whatsapp/pricing"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#087F50] underline"
          >
            See Meta&apos;s official rate card →
          </a>
        </p>
      </div>
    </section>
  );
}
