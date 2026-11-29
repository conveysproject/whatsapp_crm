"use client";

import Link from "next/link";
import { useState, type JSX } from "react";
import type { PublicPricing } from "@/lib/public-pricing";

// Published Meta India cloud API baseline per delivered template (subject to Meta rate updates).
const META_MARKETING_INR = 0.8631;
const META_UTILITY_INR = 0.115;
const USD_PER_INR = 1 / 85;

// Illustrative competitor baselines derived from public Indian provider plans & rate cards.
const WATI_BASE_INR = 2999;
const WATI_EXTRA_SEAT_INR = 600;
const WATI_MARKUP_RATE = 1.18;

const AISENSY_BASE_INR = 1500;
const AISENSY_MARKETING_INR = 1.09;
const AISENSY_UTILITY_INR = 0.145;
const AISENSY_ADDONS_INR = 1999; // Visual flow builder & extra agent add-ons

function wbmsgPlatformFeeInr(pricing: PublicPricing | null, totalMsgs: number): number {
  if (!pricing || totalMsgs <= pricing.freeAllowance) return 0;
  if (!pricing.published) return 0;
  const matched =
    pricing.bands.find((b) => b.inr !== null && totalMsgs >= b.from && (b.to === null || totalMsgs <= b.to)) ??
    [...pricing.bands].reverse().find((b) => b.inr !== null);
  return matched?.inr ?? 0;
}

function formatAmount(inrValue: number, currency: "inr" | "usd"): string {
  if (currency === "usd") {
    return `$${Math.round(inrValue * USD_PER_INR).toLocaleString("en-US")}`;
  }
  return `₹${Math.round(inrValue).toLocaleString("en-IN")}`;
}

/**
 * Interactive cost comparison widget contrasting WBMSG's 0% Meta markup + unlimited team seats
 * against common per-seat / wallet-markup pricing models in India.
 */
export default function MarkupSavingsCalculator({
  pricing,
}: {
  pricing: PublicPricing | null;
}): JSX.Element {
  const [currency, setCurrency] = useState<"inr" | "usd">("inr");
  const [marketingMsgs, setMarketingMsgs] = useState<number>(25_000);
  const [utilityMsgs, setUtilityMsgs] = useState<number>(15_000);
  const [seats, setSeats] = useState<number>(8);

  const totalMsgs = marketingMsgs + utilityMsgs;
  const metaDirectCostInr =
    marketingMsgs * META_MARKETING_INR + utilityMsgs * META_UTILITY_INR;

  const wbmsgPlatformInr = wbmsgPlatformFeeInr(pricing, totalMsgs);
  const wbmsgTotalInr = metaDirectCostInr + wbmsgPlatformInr;

  const watiSeatFeeInr = Math.max(0, seats - 5) * WATI_EXTRA_SEAT_INR;
  const watiTotalInr = metaDirectCostInr * WATI_MARKUP_RATE + WATI_BASE_INR + watiSeatFeeInr;

  const aisensyMsgInr =
    marketingMsgs * AISENSY_MARKETING_INR + utilityMsgs * AISENSY_UTILITY_INR;
  const aisensyTotalInr =
    aisensyMsgInr + AISENSY_BASE_INR + (seats > 5 ? AISENSY_ADDONS_INR : 999);

  const highestCompetitor = Math.max(watiTotalInr, aisensyTotalInr);
  const estimatedSavings = Math.max(0, highestCompetitor - wbmsgTotalInr);

  return (
    <section id="calculator" className="bg-[#061B14] py-20 text-white">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
              Zero Meta Markup Calculator
            </span>
            <h2 className="font-br mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              See What Hidden BSP Markups Cost Your Team
            </h2>
            <p className="mt-3 max-w-2xl text-base text-emerald-100/75">
              Other Indian BSPs add 15–26% per WhatsApp broadcast and charge extra per team seat.
              With WBMSG, you pay Meta directly at base rates with unlimited seats.
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center rounded-xl border border-[#184C38] bg-[#0B2A1F] p-1">
            {(["inr", "usd"] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold uppercase transition ${
                  currency === cur
                    ? "bg-[#0BBF77] text-[#042116]"
                    : "text-emerald-100/75 hover:text-white"
                }`}
              >
                {cur === "inr" ? "INR (₹)" : "USD ($)"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.05fr_1fr]">
          {/* Sliders */}
          <div className="rounded-2xl border border-[#174836] bg-[#09241B] p-6 sm:p-8">
            <div className="space-y-7">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-marketing" className="font-semibold text-emerald-50">
                    Marketing broadcasts / month
                  </label>
                  <span className="font-br font-bold text-[#34D399]">
                    {marketingMsgs.toLocaleString("en-IN")} msgs
                  </span>
                </div>
                <input
                  id="calc-marketing"
                  type="range"
                  min={0}
                  max={100000}
                  step={1000}
                  value={marketingMsgs}
                  onChange={(e) => setMarketingMsgs(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#144432] accent-[#0BBF77]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-utility" className="font-semibold text-emerald-50">
                    Utility &amp; OTP notifications / month
                  </label>
                  <span className="font-br font-bold text-[#34D399]">
                    {utilityMsgs.toLocaleString("en-IN")} msgs
                  </span>
                </div>
                <input
                  id="calc-utility"
                  type="range"
                  min={0}
                  max={100000}
                  step={1000}
                  value={utilityMsgs}
                  onChange={(e) => setUtilityMsgs(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#144432] accent-[#0BBF77]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-seats" className="font-semibold text-emerald-50">
                    Team seats (support + sales reps)
                  </label>
                  <span className="font-br font-bold text-[#34D399]">
                    {seats} {seats === 1 ? "agent" : "agents"}
                  </span>
                </div>
                <input
                  id="calc-seats"
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#144432] accent-[#0BBF77]"
                />
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-emerald-400/20 bg-[#0D3225] p-4 text-xs leading-relaxed text-emerald-100/75">
              Direct Meta India rates used: ~₹0.8631 / Marketing, ~₹0.1150 / Utility. Service
              conversations (customer support replies within 24h) stay free with Meta and are
              never counted by WBMSG.
            </div>
          </div>

          {/* Side-by-side results */}
          <div className="flex flex-col justify-between gap-4">
            <div className="rounded-2xl border-2 border-[#0BBF77] bg-gradient-to-br from-[#0D3828] to-[#082219] p-6 shadow-xl shadow-black/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#34D399]">
                    WBMSG (0% Markup · Unlimited Seats)
                  </span>
                  <div className="font-br mt-1 text-4xl font-extrabold text-white">
                    {formatAmount(wbmsgTotalInr, currency)}
                    <span className="text-base font-medium text-emerald-200/75"> /mo est.</span>
                  </div>
                </div>
                <div className="rounded-xl bg-[#0BBF77] px-3.5 py-2 text-right text-[#042116]">
                  <div className="text-[11px] font-bold uppercase">Est. Savings</div>
                  <div className="font-br text-lg font-extrabold">
                    Up to {formatAmount(estimatedSavings, currency)}/mo
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm text-emerald-100/80">
                Meta direct: {formatAmount(metaDirectCostInr, currency)} · WBMSG platform bill:{" "}
                {wbmsgPlatformInr > 0
                  ? formatAmount(wbmsgPlatformInr, currency)
                  : pricing?.published
                    ? "₹0 (free tier)"
                    : "Volume-capped below"}{" "}
                · Seat fee: ₹0
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#174836] bg-[#09241B] p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-200/60">
                  Typical Support BSP (e.g. Wati)
                </div>
                <div className="font-br mt-2 text-2xl font-extrabold text-white">
                  ~{formatAmount(watiTotalInr, currency)}
                  <span className="text-xs font-medium text-emerald-200/60"> /mo</span>
                </div>
                <p className="mt-1.5 text-xs text-emerald-100/65">
                  Includes ~18% Meta markup + base plan + extra agent charges above 5 seats.
                </p>
              </div>

              <div className="rounded-2xl border border-[#174836] bg-[#09241B] p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-200/60">
                  Typical Wallet BSP (e.g. AiSensy)
                </div>
                <div className="font-br mt-2 text-2xl font-extrabold text-white">
                  ~{formatAmount(aisensyTotalInr, currency)}
                  <span className="text-xs font-medium text-emerald-200/60"> /mo</span>
                </div>
                <p className="mt-1.5 text-xs text-emerald-100/65">
                  Reflects ~₹1.09/marketing msg wallet rate + flow builder &amp; seat add-ons.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-emerald-200/60">
                Illustrative monthly estimate based on published India rates.
              </span>
              <Link
                href="/compare"
                className="text-sm font-bold text-[#34D399] underline-offset-4 hover:underline"
              >
                See full provider comparisons →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
