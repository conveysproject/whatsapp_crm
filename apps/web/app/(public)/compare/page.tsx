import Image from "next/image";
import Link from "next/link";
import type { JSX } from "react";
import type { Metadata } from "next";
import { MarketingHeader, MarketingFooter } from "@/components/public/MarketingChrome";
import MarkupSavingsCalculator from "@/components/public/MarkupSavingsCalculator";
import { COMPETITORS } from "@/lib/compare-data";
import { bricolage, dmSans } from "@/lib/fonts";
import { fetchPublicPricing, freeAllowanceLabel } from "@/lib/public-pricing";
import { compareBreadcrumbSchema } from "@/lib/docs/structured-data";

const BASE = "https://wbmsg.com";

export const metadata: Metadata = {
  title: "Compare WBMSG vs Top WhatsApp Business API Providers in India",
  description:
    "Side-by-side comparison of WBMSG against Wati, Interakt, AiSensy, and DoubleTick in India. Compare 0% Meta markup, unlimited agent seats, Kanban CRM, and billing.",
  alternates: { canonical: `${BASE}/compare` },
  openGraph: {
    title: "Compare WBMSG vs Indian WhatsApp Business API Providers",
    description:
      "See how WBMSG compares with Wati, Interakt, AiSensy, and DoubleTick on Meta markup, per-seat fees, CRM pipelines, and AI replies.",
    url: `${BASE}/compare`,
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Compare WBMSG WhatsApp CRM" }],
  },
};

export default async function CompareHubPage(): Promise<JSX.Element> {
  const pricing = await fetchPublicPricing();
  const freeLabel = freeAllowanceLabel(pricing?.freeAllowance ?? 500);
  const breadcrumb = compareBreadcrumbSchema("WhatsApp API Comparison", `${BASE}/compare`);

  return (
    <div
      className={`${bricolage.variable} ${dmSans.variable} min-h-screen bg-[#F6FBF8] text-[#0A1912]`}
      style={{ fontFamily: "var(--font-dm), system-ui, sans-serif" }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <MarketingHeader dark />

      <main id="main-content">
        {/* Dark Emerald Hero */}
        <section className="relative overflow-hidden bg-[#061B14] py-16 text-white sm:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, rgba(11,191,119,0.28), transparent 45%), radial-gradient(circle at 80% 70%, rgba(52,211,153,0.18), transparent 50%)",
            }}
          />
          <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1 text-xs font-semibold text-[#34D399]">
                India WhatsApp Business API Comparison
              </div>
              <h1
                className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.08]"
                style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
              >
                Why Indian Teams Switch to{" "}
                <span className="text-[#34D399]">Zero-Markup</span> WhatsApp CRM
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-100/80 sm:text-lg">
                Compare WBMSG directly against Wati, Interakt, AiSensy, and DoubleTick. Keep direct
                Meta conversation pricing (~₹0.8631 Marketing, ~₹0.1150 Utility), invite unlimited
                support and sales agents, and start free with {freeLabel}.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/sign-up"
                  className="inline-flex items-center justify-center rounded-xl bg-[#0BBF77] px-6 py-3 text-sm font-bold text-[#042116] shadow-lg shadow-[#0BBF77]/20 transition hover:bg-[#19D488]"
                >
                  Start Free Workspace →
                </Link>
                <a
                  href="#calculator"
                  className="inline-flex items-center justify-center rounded-xl border border-emerald-400/30 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Calculate Monthly Savings
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0A261C] shadow-2xl shadow-black/40">
                <Image
                  src="/images/compare-zero-markup.jpg"
                  alt="Side-by-side comparison showing 0% Meta WhatsApp API markup and unlimited seats on WBMSG"
                  width={1200}
                  height={675}
                  className="h-auto w-full object-cover"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* Competitor Directory Cards */}
        <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#088252]">
              Head-to-Head Guides
            </p>
            <h2
              className="mt-2 text-2xl font-extrabold tracking-tight text-[#0A1912] sm:text-3xl"
              style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
            >
              Choose a Provider to Compare in Detail
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#375144]">
              Honest breakdown of Meta markup, per-seat costs, CRM depth, AI workflows, and number
              migration steps for Indian businesses.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {COMPETITORS.map((item) => (
              <article
                key={item.slug}
                className="flex flex-col justify-between rounded-2xl border border-[#DCECE3] bg-white p-6 shadow-sm transition hover:border-[#0BBF77]/50 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#E6F9F1] px-3 py-1 text-xs font-bold text-[#088252]">
                      {item.shortTag}
                    </span>
                    <span className="text-xs font-medium text-[#5A7566]">India BSP Alternative</span>
                  </div>
                  <h3
                    className="mt-4 text-xl font-extrabold text-[#0A1912]"
                    style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
                  >
                    WBMSG vs {item.competitor}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#375144]">{item.subheadline}</p>

                  <dl className="mt-5 grid gap-3 rounded-xl border border-[#E6EFEA] bg-[#F6FBF8] p-4 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-[#5A7566]">{item.competitor} markup</dt>
                      <dd className="mt-1 font-medium text-[#0A1912]">{item.competitorMarkupSummary}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#5A7566]">WBMSG markup & seats</dt>
                      <dd className="mt-1 font-semibold text-[#088252]">
                        0% Meta markup · Unlimited seats
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#E6EFEA] pt-4">
                  <span className="text-xs text-[#5A7566]">{item.competitorPricingSummary}</span>
                  <Link
                    href={`/compare/${item.slug}`}
                    className="text-sm font-bold text-[#088252] transition hover:text-[#0BBF77]"
                  >
                    Full comparison →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Interactive Calculator */}
        <section id="calculator" className="border-t border-[#DCECE3] bg-white py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#088252]">
                Interactive Estimator
              </p>
              <h2
                className="mt-2 text-2xl font-extrabold tracking-tight text-[#0A1912] sm:text-3xl"
                style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
              >
                Estimate Your Monthly WhatsApp Cost Savings
              </h2>
              <p className="mt-2 text-sm text-[#375144]">
                Adjust monthly Marketing templates, Utility messages, and agent seats to compare direct
                Meta billing on WBMSG against marked-up provider tiers.
              </p>
            </div>
            <MarkupSavingsCalculator pricing={pricing} />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
