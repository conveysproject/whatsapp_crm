import Link from "next/link";
import { notFound } from "next/navigation";
import type { JSX } from "react";
import type { Metadata } from "next";
import { MarketingHeader, MarketingFooter } from "@/components/public/MarketingChrome";
import MarkupSavingsCalculator from "@/components/public/MarkupSavingsCalculator";
import { COMPETITORS, findCompetitor } from "@/lib/compare-data";
import { bricolage, dmSans } from "@/lib/fonts";
import { fetchPublicPricing, freeAllowanceLabel } from "@/lib/public-pricing";
import { compareBreadcrumbSchema, faqSchema } from "@/lib/docs/structured-data";

const BASE = "https://wbmsg.com";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  return COMPETITORS.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = findCompetitor(slug);
  if (!item) return {};
  const url = `${BASE}/compare/${item.slug}`;
  return {
    title: item.seoTitle,
    description: item.seoDescription,
    alternates: { canonical: url },
    openGraph: {
      title: item.seoTitle,
      description: item.seoDescription,
      url,
      type: "website",
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: item.seoTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: item.seoTitle,
      description: item.seoDescription,
      images: ["/og-image.png"],
    },
  };
}

export default async function CompetitorDetailPage({ params }: Props): Promise<JSX.Element> {
  const { slug } = await params;
  const item = findCompetitor(slug);
  if (!item) notFound();

  const pricing = await fetchPublicPricing();
  const freeLabel = freeAllowanceLabel(pricing?.freeAllowance ?? 500);
  const url = `${BASE}/compare/${item.slug}`;
  const schemas = [
    compareBreadcrumbSchema(`WBMSG vs ${item.competitor}`, url),
    faqSchema(item.faqs),
  ];
  const others = COMPETITORS.filter((other) => other.slug !== item.slug);

  return (
    <div
      className={`${bricolage.variable} ${dmSans.variable} min-h-screen bg-[#F6FBF8] text-[#0A1912]`}
      style={{ fontFamily: "var(--font-dm), system-ui, sans-serif" }}
    >
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      <MarketingHeader dark />

      <main id="main-content">
        {/* Hero */}
        <section className="bg-[#061B14] py-14 text-white sm:py-20">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-emerald-200/75">
              <Link href="/" className="hover:text-white">
                Home
              </Link>
              <span>/</span>
              <Link href="/compare" className="hover:text-white">
                Compare
              </Link>
              <span>/</span>
              <span className="text-[#34D399]">WBMSG vs {item.competitor}</span>
            </nav>

            <div className="max-w-3xl">
              <span className="inline-flex items-center rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-[#34D399]">
                WBMSG {item.shortTag} · India Comparison
              </span>
              <h1
                className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.08]"
                style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
              >
                {item.headline}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-emerald-100/80 sm:text-lg">
                {item.subheadline}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/sign-up"
                  className="inline-flex items-center justify-center rounded-xl bg-[#0BBF77] px-6 py-3 text-sm font-bold text-[#042116] transition hover:bg-[#19D488]"
                >
                  Start Free ({freeLabel}) →
                </Link>
                <a
                  href="#comparison-table"
                  className="inline-flex items-center justify-center rounded-xl border border-emerald-400/30 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  See Feature Table
                </a>
              </div>
            </div>

            {/* Summary Strip */}
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-400/20 bg-[#0A261C] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200/70">
                  {item.competitor} Typical Pricing
                </p>
                <p className="mt-1.5 text-sm font-semibold text-white">{item.competitorPricingSummary}</p>
              </div>
              <div className="rounded-xl border border-emerald-400/20 bg-[#0A261C] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200/70">
                  {item.competitor} Markup Model
                </p>
                <p className="mt-1.5 text-sm font-semibold text-white">{item.competitorMarkupSummary}</p>
              </div>
              <div className="rounded-xl border border-[#0BBF77]/40 bg-[#0D3326] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#34D399]">
                  WBMSG Model
                </p>
                <p className="mt-1.5 text-sm font-bold text-white">
                  0% Meta Markup · Unlimited Agents · {freeLabel}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Advantages + Table */}
        <section id="comparison-table" className="mx-auto max-w-[1120px] px-4 py-14 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                className="text-xl font-extrabold text-[#0A1912] sm:text-2xl"
                style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
              >
                Key Reasons Teams Move from {item.competitor}
              </h2>
              <p className="mt-2 text-sm text-[#375144]">{item.positioning}.</p>
              <ul className="mt-5 space-y-3">
                {item.wbmsgAdvantages.map((adv) => (
                  <li
                    key={adv}
                    className="flex items-start gap-2.5 rounded-xl border border-[#DCECE3] bg-white p-3.5 text-sm leading-snug text-[#1C382B]"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E6F9F1] text-xs font-bold text-[#088252]">
                      ✓
                    </span>
                    <span>{adv}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-8">
              <div className="overflow-hidden rounded-2xl border border-[#DCECE3] bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#DCECE3] bg-[#061B14] text-white">
                        <th className="px-5 py-4 font-semibold">Capability</th>
                        <th className="px-5 py-4 font-bold text-[#34D399]">WBMSG</th>
                        <th className="px-5 py-4 font-semibold text-emerald-100/80">
                          {item.competitor}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8F1EC]">
                      {item.rows.map((row) => (
                        <tr key={row.criterion} className="hover:bg-[#F6FBF8]">
                          <td className="px-5 py-4 font-semibold text-[#0A1912]">{row.criterion}</td>
                          <td className="px-5 py-4 font-medium text-[#088252]">{row.wbmsg}</td>
                          <td className="px-5 py-4 text-[#375144]">{row.competitorValue}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="mt-3 text-xs text-[#5A7566]">
                Note: Competitor figures reflect typical publicly listed India tiers and rate-card
                structures; check the provider&apos;s current website for exact enterprise quotes.
              </p>
            </div>
          </div>
        </section>

        {/* 3-Step Migration */}
        <section className="border-y border-[#DCECE3] bg-white py-14">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
            <h2
              className="text-2xl font-extrabold text-[#0A1912]"
              style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
            >
              Switch from {item.competitor} in 3 Simple Steps
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#375144]">
              WBMSG uses official Meta Embedded Signup, so porting an existing WhatsApp Business API
              number takes minutes without losing business identity.
            </p>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Create Your WBMSG Workspace",
                  body: "Sign up in seconds with no credit card required and invite unlimited agents with role-based access.",
                },
                {
                  step: "02",
                  title: "Connect via Meta Embedded Signup",
                  body: "Link your Meta Business Manager and register or migrate your official WhatsApp phone number cleanly.",
                },
                {
                  step: "03",
                  title: "Import Contacts & Templates",
                  body: "Existing Meta-approved templates sync automatically while CSV imports and Kanban deal stages are ready immediately.",
                },
              ].map((card) => (
                <div
                  key={card.step}
                  className="rounded-2xl border border-[#DCECE3] bg-[#F6FBF8] p-6"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0BBF77] text-xs font-extrabold text-[#042116]">
                    {card.step}
                  </span>
                  <h3
                    className="mt-4 text-base font-bold text-[#0A1912]"
                    style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
                  >
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#375144]">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Calculator */}
        <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <h2
              className="text-2xl font-extrabold text-[#0A1912]"
              style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
            >
              See What 0% Meta Markup Saves Your Team
            </h2>
          </div>
          <MarkupSavingsCalculator pricing={pricing} />
        </section>

        {/* FAQs */}
        <section className="border-t border-[#DCECE3] bg-white py-14">
          <div className="mx-auto max-w-[920px] px-4 sm:px-6">
            <h2
              className="text-2xl font-extrabold text-[#0A1912]"
              style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
            >
              Frequently Asked Questions: WBMSG vs {item.competitor}
            </h2>
            <div className="mt-6 space-y-4">
              {item.faqs.map((faq) => (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-[#DCECE3] bg-[#F6FBF8] p-5"
                >
                  <h3 className="text-base font-bold text-[#0A1912]">{faq.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#375144]">{faq.a}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#061B14] p-6 text-white">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#34D399]">
                  Compare other providers
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {others.map((other) => (
                    <Link
                      key={other.slug}
                      href={`/compare/${other.slug}`}
                      className="rounded-lg border border-emerald-400/25 bg-white/5 px-3 py-1.5 text-xs font-semibold text-emerald-100 transition hover:bg-white/10 hover:text-white"
                    >
                      WBMSG vs {other.competitor}
                    </Link>
                  ))}
                </div>
              </div>
              <Link
                href="/sign-up"
                className="rounded-xl bg-[#0BBF77] px-5 py-2.5 text-sm font-bold text-[#042116] transition hover:bg-[#19D488]"
              >
                Start Free Workspace →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
