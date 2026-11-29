import Image from "next/image";
import Link from "next/link";
import type { JSX } from "react";
import type { Metadata } from "next";
import PricingSection from "./pricing-section";
import TawkChat from "./tawk-chat";
import { MarketingHeader, MarketingFooter } from "@/components/public/MarketingChrome";
import MarkupSavingsCalculator from "@/components/public/MarkupSavingsCalculator";
import { COMPETITORS } from "@/lib/compare-data";
import { bricolage, dmSans } from "@/lib/fonts";
import { fetchPublicPricing, freeAllowanceLabel } from "@/lib/public-pricing";
import { faqSchema, softwareApplicationSchema } from "@/lib/docs/structured-data";

const BASE = "https://wbmsg.com";

export const metadata: Metadata = {
  title: {
    absolute: "WBMSG — Zero-Markup WhatsApp Business API & CRM for India",
  },
  description:
    "WhatsApp Business API & CRM built for Indian businesses. Connect official Meta Cloud API with 0% message markup, unlimited agent seats, shared inbox, AI replies, broadcasts, flows, and Kanban deals.",
  alternates: { canonical: BASE },
  openGraph: {
    title: "WBMSG — Zero-Markup WhatsApp Business API & CRM for India",
    description:
      "0% Meta markup, unlimited team seats, AI smart replies, broadcast campaigns, visual flow builder, and Deals Kanban CRM — hosted in India.",
    url: BASE,
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "WBMSG WhatsApp Business API & CRM" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "WBMSG — Zero-Markup WhatsApp Business API & CRM for India",
    description:
      "Connect Meta WhatsApp Business API with 0% markup, unlimited agents, AI replies, and native Deals CRM.",
    images: ["/og-image.png"],
  },
};

const PLATFORM_MODULES = [
  {
    id: "inbox",
    badge: "Shared Team Inbox",
    title: "Turn Chaotic WhatsApp DMs Into a Real-Time Team Queue",
    description:
      "Collaborate in a real-time 3-panel Socket.io workspace with Open, Pending, and Resolved queues, conversation assignments, labels, and instant / slash canned responses.",
    bullets: [
      "AI Smart Replies suggest tailored answers your agents review before sending",
      "Incoming customer support replies are never counted toward WBMSG usage",
      "Unified contact slide-over with custom attributes, tags, and deal links",
    ],
    image: "/images/feature-team-inbox.jpg",
    imageAlt: "WBMSG shared team inbox showing live WhatsApp customer threads, labels, and AI Smart Reply panel",
    primaryDocHref: "/docs/inbox/inbox-overview",
    primaryDocLabel: "Read Inbox Guide",
    secondaryDocHref: "/docs/inbox/smart-replies",
    secondaryDocLabel: "AI Smart Replies →",
  },
  {
    id: "campaigns",
    badge: "Broadcast Campaigns",
    title: "Reach Segmented Customers With Built-In Delivery Pacing",
    description:
      "Launch Meta-approved template or text campaigns to curated segments built with 15+ filter conditions, labels, or CSV uploads without overwhelming recipient engagement.",
    bullets: [
      "Schedule delivery windows and configure safe message-interval throttling",
      "Track Sent, Delivered, Read, and Replied states down to each recipient",
      "Sync official Meta template approval status directly inside your workspace",
    ],
    image: "/images/feature-broadcast-campaigns.jpg",
    imageAlt: "WBMSG WhatsApp broadcast campaign builder displaying audience filters and delivery analytics",
    primaryDocHref: "/docs/campaigns/create-campaign",
    primaryDocLabel: "Campaigns Guide",
    secondaryDocHref: "/docs/templates/create-template",
    secondaryDocLabel: "Message Templates →",
  },
  {
    id: "automation",
    badge: "Visual Flows & AI",
    title: "Automate Lead Qualification Across 4 Coordinated Layers",
    description:
      "Design visual drag-and-drop workflows with 10+ trigger types, conditional branches, AI Intent Matching, keyword auto-replies, and cooldown controls.",
    bullets: [
      "Route inquiries automatically by intent, keyword match, tag, or deal event",
      "Apply cooldowns and opt-out guards so automation feels conversational",
      "Combine automated instant qualification with warm human agent handoffs",
    ],
    image: "/images/feature-visual-flows.jpg",
    imageAlt: "WBMSG drag-and-drop visual WhatsApp automation flow builder with AI intent routing nodes",
    primaryDocHref: "/docs/automation/flow-builder",
    primaryDocLabel: "Flow Builder Docs",
    secondaryDocHref: "/docs/automation/automation-overview",
    secondaryDocLabel: "4-Layer Automation →",
  },
  {
    id: "deals",
    badge: "Native Deals CRM",
    title: "Move Every Qualified WhatsApp Chat to Closed Won",
    description:
      "Manage multiple customizable Kanban deal pipelines side-by-side with conversations — default stages from Lead and Qualified through Proposal, Negotiation, Won, and Lost.",
    bullets: [
      "Create deals straight from active chats and capture custom field values",
      "Audit full chronological timelines across messages, stage changes, and notes",
      "Monitor revenue velocity, team leaderboard metrics, and response SLAs",
    ],
    image: "/images/feature-deals-pipeline.jpg",
    imageAlt: "WBMSG visual Kanban deal pipeline tracking WhatsApp leads from Qualified through Won",
    primaryDocHref: "/docs/deals/deals-overview",
    primaryDocLabel: "Deals Pipeline Guide",
    secondaryDocHref: "/docs/contacts/filters-and-segments",
    secondaryDocLabel: "Contact Segments →",
  },
] as const;

const HOMEPAGE_FAQS = [
  {
    q: "What does 0% Meta markup mean on WBMSG?",
    a: "When you send Marketing, Utility, or Authentication conversations via the official Meta WhatsApp Business API, Meta bills your Meta Business account directly at its published India rates (~₹0.8631 Marketing, ~₹0.1150 Utility/Authentication). WBMSG adds zero per-message markup on top of Meta rates.",
  },
  {
    q: "How does WBMSG charge for agents or CRM features?",
    a: "Every workspace gets unlimited agent seats, shared team inbox, AI smart replies, visual flow builder, campaigns, and Deals Kanban CRM included with zero per-seat surcharges. Only outbound messages beyond your monthly free allowance count toward postpaid monthly usage bands.",
  },
  {
    q: "Are customer support replies counted toward my WBMSG message quota?",
    a: "No. Incoming customer messages and agent support replies inside the 24-hour customer service window are never counted toward WBMSG monthly message usage.",
  },
  {
    q: "Can I migrate my existing WhatsApp Business number from Wati, Interakt, or AiSensy?",
    a: "Yes. Because WBMSG connects cleanly through official Meta Embedded Signup, you can port an existing API phone number from Wati, Interakt, AiSensy, or DoubleTick while keeping your verified business phone number and Meta-approved templates.",
  },
  {
    q: "Where is my customer and conversation data hosted?",
    a: "WBMSG infrastructure is hosted in India on AWS Mumbai (ap-south-1) with role-based access control (Admin, Manager, Agent, Viewer), full message delivery audit logs, and Workspace Trust Score monitoring.",
  },
];

export default async function LandingPage(): Promise<JSX.Element> {
  const pricing = await fetchPublicPricing();
  const freeLabel = freeAllowanceLabel(pricing?.freeAllowance ?? 500);
  const schemas = [softwareApplicationSchema(), faqSchema(HOMEPAGE_FAQS)];

  return (
    <div
      className={`${bricolage.variable} ${dmSans.variable} min-h-screen bg-[#F6FBF8] text-[#0A1912] antialiased`}
      style={{ fontFamily: "var(--font-dm), system-ui, sans-serif" }}
    >
      <TawkChat />
      {schemas.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      <MarketingHeader dark />

      <main id="main-content">
        {/* 1. DARK EMERALD-SLATE HERO */}
        <section className="relative overflow-hidden bg-[#061B14] pb-16 pt-12 text-white sm:pb-24 sm:pt-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 18% 15%, rgba(11,191,119,0.22), transparent 42%), radial-gradient(circle at 82% 28%, rgba(52,211,153,0.14), transparent 46%)",
            }}
          />

          <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              {/* Hero Left Copy */}
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#34D399]">
                  <span className="h-2 w-2 rounded-full bg-[#0BBF77]" />
                  Official Meta Cloud API · Zero BSP Markup
                </div>

                <h1
                  className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]"
                  style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
                >
                  The Zero-Markup{" "}
                  <span className="text-[#34D399]">WhatsApp API &amp; CRM</span>{" "}
                  Built for India
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100/80 sm:text-lg">
                  Replace expensive per-seat tools with a unified WhatsApp shared team inbox, AI
                  smart replies, broadcast campaigns, visual flow automation, and Kanban deal
                  pipelines. Start free with {freeLabel}.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/sign-up"
                    className="inline-flex items-center justify-center rounded-xl bg-[#0BBF77] px-6 py-3.5 text-sm font-extrabold text-[#042116] shadow-lg shadow-[#0BBF77]/25 transition hover:bg-[#19D488]"
                  >
                    Start Free Workspace →
                  </Link>
                  <Link
                    href="/compare"
                    className="inline-flex items-center justify-center rounded-xl border border-emerald-400/30 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    Compare Providers
                  </Link>
                  <Link
                    href="/docs"
                    className="inline-flex items-center justify-center px-2 py-2 text-sm font-semibold text-[#34D399] underline-offset-4 hover:underline"
                  >
                    Explore Help Center
                  </Link>
                </div>

                <p className="mt-5 text-xs font-medium text-emerald-200/70">
                  No credit card required · Unlimited team seats · Connect Meta Embedded Signup in 5 min
                </p>
              </div>

              {/* Hero Right Product + Interactive Preview Frame */}
              <div className="lg:col-span-6">
                <div className="relative rounded-2xl border border-emerald-400/20 bg-[#0A261C] p-3 shadow-2xl shadow-black/50">
                  <div className="overflow-hidden rounded-xl border border-emerald-950/40">
                    <Image
                      src="/images/hero-inbox-crm.jpg"
                      alt="WBMSG workspace dashboard unifying real-time WhatsApp inbox conversations, AI replies, and Kanban deals"
                      width={1200}
                      height={675}
                      className="h-auto w-full object-cover"
                      priority
                    />
                  </div>

                  {/* Interactive-feel Product Snapshot Card */}
                  <div className="mt-3 grid gap-3 rounded-xl border border-emerald-400/20 bg-[#071F17] p-4 sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-8">
                      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#34D399]">
                        <span className="inline-block h-2 w-2 rounded-full bg-[#0BBF77]" />
                        AI Smart Reply Preview · Priya Sharma (8 agents)
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-emerald-50/90">
                        &ldquo;Hi Priya! All 8 agents join free on WBMSG with 0% Meta markup —
                        plus your first {pricing?.freeAllowance ?? 500} monthly messages are free.&rdquo;
                      </p>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:col-span-4 sm:items-end">
                      <span className="rounded-full bg-[#0BBF77]/15 px-2.5 py-1 text-[11px] font-bold text-[#34D399]">
                        Stage: Qualified Lead
                      </span>
                      <Link
                        href="/sign-up"
                        className="rounded-lg bg-[#0BBF77] px-3 py-1.5 text-xs font-bold text-[#042116] transition hover:bg-[#19D488]"
                      >
                        Try Live Workspace →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Trust Strip */}
            <div className="mt-14 grid gap-4 border-t border-emerald-400/15 pt-8 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Meta Tech Provider", sub: "Official Cloud API & Embedded Signup" },
                { label: "0% Meta Markup", sub: "Direct India Meta rates, ₹0 margin" },
                { label: "Unlimited Agents", sub: "Admin, Manager, Agent & Viewer RBAC" },
                { label: "India ap-south-1", sub: "Hosted in Mumbai · Built for Indian SMBs" },
              ].map((badge) => (
                <div
                  key={badge.label}
                  className="rounded-xl border border-emerald-400/15 bg-[#0A261C]/75 px-4 py-3.5"
                >
                  <div className="text-sm font-bold text-white">{badge.label}</div>
                  <div className="mt-0.5 text-xs text-emerald-200/75">{badge.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. BESPOKE 4-MODULE PRODUCT WALKTHROUGH */}
        <section id="features" className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center rounded-full border border-[#B0E8D0] bg-[#ECFDF5] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#087F50]">
              One Complete Workspace
            </span>
            <h2
              className="mt-4 text-3xl font-extrabold tracking-tight text-[#0A1912] sm:text-4xl"
              style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
            >
              Everything Included From Day One — Zero Feature Paywalls
            </h2>
            <p className="mt-3 text-base text-[#375144]">
              Every module you need to capture leads, collaborate at speed, automate repetitive chats,
              and close deals on WhatsApp without unlocking paid tiers.
            </p>
          </div>

          <div className="mt-14 space-y-12">
            {PLATFORM_MODULES.map((mod, idx) => {
              const reversed = idx % 2 === 1;
              return (
                <div
                  key={mod.id}
                  id={mod.id}
                  className="grid items-center gap-8 rounded-3xl border border-[#DCECE3] bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12"
                >
                  <div className={`lg:col-span-5 ${reversed ? "lg:order-2" : ""}`}>
                    <span className="inline-flex items-center rounded-full bg-[#E6F9F1] px-3 py-1 text-xs font-bold text-[#087F50]">
                      {mod.badge}
                    </span>
                    <h3
                      className="mt-4 text-2xl font-extrabold leading-tight text-[#0A1912]"
                      style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
                    >
                      {mod.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#375144]">
                      {mod.description}
                    </p>
                    <ul className="mt-5 space-y-2.5">
                      {mod.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-start gap-2.5 text-sm text-[#173627]"
                        >
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D9F5EB] text-xs font-bold text-[#087F50]">
                            ✓
                          </span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7 flex flex-wrap items-center gap-4">
                      <Link
                        href={mod.primaryDocHref}
                        className="inline-flex items-center rounded-xl bg-[#061B14] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0D3326]"
                      >
                        {mod.primaryDocLabel}
                      </Link>
                      <Link
                        href={mod.secondaryDocHref}
                        className="text-xs font-bold text-[#088252] transition hover:text-[#0BBF77]"
                      >
                        {mod.secondaryDocLabel}
                      </Link>
                    </div>
                  </div>

                  <div className={`lg:col-span-7 ${reversed ? "lg:order-1" : ""}`}>
                    <div className="overflow-hidden rounded-2xl border border-[#DCECE3] bg-[#061B14] shadow-lg">
                      <Image
                        src={mod.image}
                        alt={mod.imageAlt}
                        width={1200}
                        height={675}
                        className="h-auto w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 5. Reliability, Trust Score & India Cloud Security Feature Card */}
          <div className="mt-12 grid items-center gap-8 rounded-3xl bg-[#061B14] p-6 text-white shadow-xl sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-emerald-400/20">
                <Image
                  src="/images/india-cloud-security.jpg"
                  alt="WBMSG India AWS ap-south-1 hosting architecture with delivery gap recovery and Trust Score health monitoring"
                  width={1200}
                  height={675}
                  className="h-auto w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6">
              <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-bold text-[#34D399]">
                Deliverability &amp; India Cloud Hosting
              </span>
              <h3
                className="mt-4 text-2xl font-extrabold text-white sm:text-3xl"
                style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
              >
                Recover Failed Deliveries &amp; Protect Your WABA Quality Rating
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
                Audit every Meta webhook status in the Message Log, inspect and re-queue undelivered
                messages in Message Gaps, and monitor your 0–100 Workspace Trust Score so high-volume
                broadcasts stay healthy.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Link
                  href="/docs/messages/message-log"
                  className="rounded-xl border border-emerald-400/20 bg-[#0A261C] p-4 transition hover:border-[#0BBF77]"
                >
                  <div className="text-sm font-bold text-white">Message Log &amp; Gaps →</div>
                  <div className="mt-1 text-xs text-emerald-200/75">
                    Trace Sent/Delivered/Failed webhooks &amp; retry skipped recipients
                  </div>
                </Link>
                <Link
                  href="/docs/trust-score/what-is-trust-score"
                  className="rounded-xl border border-emerald-400/20 bg-[#0A261C] p-4 transition hover:border-[#0BBF77]"
                >
                  <div className="text-sm font-bold text-white">Trust Score Guide →</div>
                  <div className="mt-1 text-xs text-emerald-200/75">
                    Understand Green/Yellow/Red Meta health &amp; tier scaling
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE ZERO-MARKUP SAVINGS CALCULATOR */}
        <section id="calculator" className="border-t border-[#DCECE3] bg-[#ECFDF5]/60 py-20">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-wider text-[#088252]">
                  Zero-Markup Math
                </span>
                <h2
                  className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1912] sm:text-4xl"
                  style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
                >
                  Calculate How Much BSP Markup Costs Your Business
                </h2>
                <p className="mt-2 text-sm text-[#375144]">
                  Slide your monthly WhatsApp volumes and support team headcount to compare direct Meta
                  billing on WBMSG against marked-up providers.
                </p>
              </div>
              <Link
                href="/compare"
                className="rounded-xl border border-[#0BBF77] bg-white px-4 py-2.5 text-sm font-bold text-[#088252] transition hover:bg-[#0BBF77] hover:text-[#042116]"
              >
                Read Full Provider Comparisons →
              </Link>
            </div>

            <MarkupSavingsCalculator pricing={pricing} />
          </div>
        </section>

        {/* 4. PRICING SECTION */}
        <PricingSection pricing={pricing} />

        {/* 5. INDIA PROVIDER COMPARISON PREVIEW */}
        <section id="compare" className="border-t border-[#DCECE3] bg-[#F6FBF8] py-20">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-wider text-[#088252]">
                  Switch &amp; Save in Minutes
                </span>
                <h2
                  className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1912]"
                  style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
                >
                  Compare WBMSG With Leading India WhatsApp API Providers
                </h2>
                <p className="mt-2 text-sm text-[#375144]">
                  Port your existing verified business phone number seamlessly through Meta Embedded
                  Signup without downtime or annual lock-in.
                </p>
              </div>
              <Link
                href="/compare"
                className="text-sm font-bold text-[#088252] transition hover:text-[#0BBF77]"
              >
                View comparison hub →
              </Link>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {COMPETITORS.map((comp) => (
                <Link
                  key={comp.slug}
                  href={`/compare/${comp.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[#DCECE3] bg-white p-5 transition hover:border-[#0BBF77] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#E6F9F1] px-2.5 py-0.5 text-xs font-bold text-[#088252]">
                        {comp.shortTag}
                      </span>
                      <span className="text-xs text-[#5A7566] group-hover:text-[#088252]">→</span>
                    </div>
                    <h3
                      className="mt-4 text-lg font-extrabold text-[#0A1912]"
                      style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
                    >
                      {comp.competitor} Alternative
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#375144]">
                      {comp.competitorMarkupSummary}. {comp.competitorSeatSummary}.
                    </p>
                  </div>
                  <div className="mt-5 border-t border-[#EDF4F0] pt-3 text-xs font-bold text-[#088252]">
                    See WBMSG vs {comp.competitor}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 6. FAQ ACCORDION */}
        <section id="faq" className="border-t border-[#DCECE3] bg-white py-20">
          <div className="mx-auto max-w-[920px] px-4 sm:px-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#088252]">
                Common Questions
              </span>
              <h2
                className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1912]"
                style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
              >
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-10 space-y-3">
              {HOMEPAGE_FAQS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl border border-[#DCECE3] bg-[#F6FBF8] p-5 transition open:border-[#0BBF77]/50 open:bg-white"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-[#0A1912]">
                    <span>{item.q}</span>
                    <span className="text-lg font-normal text-[#088252] transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-[#375144]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FINAL CTA */}
        <section className="bg-[#061B14] py-20 text-center text-white">
          <div className="mx-auto max-w-[820px] px-4 sm:px-6">
            <span className="inline-flex items-center rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1 text-xs font-bold text-[#34D399]">
              Ready in Under 5 Minutes
            </span>
            <h2
              className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl"
              style={{ fontFamily: "var(--font-br), system-ui, sans-serif" }}
            >
              Launch Your Zero-Markup{" "}
              <span className="text-[#34D399]">WhatsApp CRM</span> Today
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-emerald-100/75">
              Connect your official WhatsApp Business API number, invite unlimited teammates, and
              manage broadcasts, automation, and Kanban deals from one place.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3.5">
              <Link
                href="/sign-up"
                className="rounded-xl bg-[#0BBF77] px-7 py-3.5 text-sm font-extrabold text-[#042116] shadow-lg shadow-[#0BBF77]/25 transition hover:bg-[#19D488]"
              >
                Start Free — {freeLabel}
              </Link>
              <Link
                href="/sign-in"
                className="rounded-xl border border-emerald-400/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Sign In to Existing Workspace
              </Link>
            </div>
            <p className="mt-5 text-xs text-emerald-200/60">
              No credit card · Cancel anytime · Zero per-seat charges · Data hosted in India (ap-south-1)
            </p>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
