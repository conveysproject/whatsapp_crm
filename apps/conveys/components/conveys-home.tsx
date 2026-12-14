"use client";

import { useState, useRef, useEffect } from "react";
import type { ChangeEvent, FormEvent, JSX } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  trackCTAClick,
  trackEmailClick,
  trackFormAbandon,
  trackFormError,
  trackFormStart,
  trackLead,
  trackPhoneClick,
  trackServiceCardClick,
} from "@/lib/analytics";
import { getBlogCover } from "@/lib/blog-media";
import { TURNSTILE_ENABLED, Turnstile } from "@/components/turnstile";

export interface FeaturedPostSummary {
  slug: string;
  title: string;
  description: string;
  category: string;
  readingTime: string;
}

const STATS = [
  { value: "50+", label: "Projects Delivered" },
  { value: "100+", label: "Happy Clients" },
  { value: "5+", label: "Years of Experience" },
  { value: "4", label: "Core Services" },
] as const;

const CORE_SERVICES = [
  {
    href: "/services/web-development",
    eyebrow: "01 · Web Engineering",
    label: "Web & App Development",
    headline: "Fast, SEO-Ready Websites & Custom Web Apps Built to Convert",
    description:
      "From high-converting brand sites to full-stack portals and e-commerce platforms, we engineer fast Next.js and React applications tailored to your exact business workflows.",
    bullets: [
      "Server-rendered Next.js sites built for Core Web Vitals & Google rankings",
      "Custom client portals, booking engines & internal dashboards",
      "Razorpay & Stripe e-commerce stores with inventory management",
      "Clean, maintainable TypeScript codebases you own outright",
    ],
    image: "/images/services/web-development.jpg",
    imageAlt: "Conveys IT custom web application dashboard and responsive tablet interface",
    badgeClass: "bg-blue-50 text-brand-cobalt ring-blue-200/70",
  },
  {
    href: "/services/mobile-app-development",
    eyebrow: "02 · Mobile Engineering",
    label: "Mobile App Development",
    headline: "iOS & Android Apps Engineered for Speed and Retention",
    description:
      "Native-grade mobile experiences built in React Native, Expo, Swift, and Kotlin. We own the full lifecycle from UX prototyping and API integration to App Store and Play Store launch.",
    bullets: [
      "Cross-platform React Native & native iOS/Android engineering",
      "Interactive Figma wireframes and user-tested UX flows",
      "Real-device QA testing across phones and tablets",
      "End-to-end App Store & Google Play compliance and submission",
    ],
    image: "/images/services/mobile-apps.jpg",
    imageAlt: "iOS and Android mobile app dark and light interfaces engineered by Conveys IT",
    badgeClass: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  },
  {
    href: "/services/whatsapp-crm",
    eyebrow: "03 · Conversational Commerce",
    label: "WhatsApp CRM & Business API",
    headline: "Turn WhatsApp Into Your Highest-Converting Sales Channel",
    description:
      "Built on the official Meta WhatsApp Cloud API — give your team a shared inbox, segmented broadcast campaigns, automated chatbot qualification, and full pipeline visibility.",
    bullets: [
      "Full Meta Business verification, WABA setup & template approvals",
      "Multi-agent shared team inbox with lead assignment and history",
      "Automated no-code and AI-powered qualification chatbot flows",
      "Compliant targeted broadcasts with real-time delivery & reply tracking",
    ],
    image: "/images/services/whatsapp-crm.jpg",
    imageAlt: "WhatsApp Business API CRM shared team inbox, automation routing, and analytics",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  {
    href: "/services/ai-solutions",
    eyebrow: "04 · Applied AI",
    label: "AI Solutions & Automation",
    headline: "Practical AI Systems That Cut Manual Work and Cost",
    description:
      "Embed Claude, GPT-4o, and Gemini directly into your operations. We build grounded RAG assistants, automated document extraction pipelines, and intelligent workflows with measurable ROI.",
    bullets: [
      "Custom AI support & lead-qualification assistants across web and WhatsApp",
      "Automated invoice, PO, and contract data extraction into your ERP",
      "Private RAG knowledge bases over your internal PDFs and databases",
      "Human-in-the-loop guardrails, accuracy tuning & cost monitoring",
    ],
    image: "/images/services/ai-solutions.jpg",
    imageAlt: "Enterprise AI reasoning engine connecting structured documents and intelligent chat analytics",
    badgeClass: "bg-violet-50 text-violet-700 ring-violet-200/70",
  },
] as const;

const SPECIALIZED_PILLARS = [
  {
    title: "Cloud & Site Migration",
    description: "Zero-downtime CMS/hosting moves, AWS/GCP/Azure setup, CI/CD pipelines & DBA.",
    href: "/services/site-migration",
    image: "/images/services/cloud-devops.jpg",
    imageAlt: "Cloud infrastructure clusters and zero-downtime site migration architecture",
    links: [
      { label: "Site Migration", href: "/services/site-migration" },
      { label: "Cloud Infrastructure", href: "/services/cloud-infrastructure-setup" },
      { label: "DevOps & CI/CD", href: "/services/devops-cicd" },
    ],
  },
  {
    title: "SaaS & Product Engineering",
    description: "Multi-tenant SaaS platforms, rapid MVPs, B2B portals & custom API integrations.",
    href: "/services/saas-product-development",
    image: "/images/services/saas-product.jpg",
    imageAlt: "Multi-tenant SaaS analytics dashboard and API integration ecosystem",
    links: [
      { label: "SaaS Development", href: "/services/saas-product-development" },
      { label: "MVP Development", href: "/services/mvp-development" },
      { label: "Custom Software", href: "/services/custom-software-development" },
    ],
  },
] as const;

const WHY_US = [
  {
    title: "Fast Delivery",
    body: "Ship in weeks, not months — with staging links and weekly progress demos so you are never in the dark.",
  },
  {
    title: "Transparent Fixed Pricing",
    body: "Clear flat-rate proposals with defined milestones. No hourly padding, hidden add-ons, or surprise invoices.",
  },
  {
    title: "100% In-House Mumbai Team",
    body: "Product designers, full-stack engineers, and QA specialists under one roof — zero outsourcing to anonymous freelancers.",
  },
  {
    title: "Full IP Ownership & Support",
    body: "Every repository, domain, cloud account, and design file belongs to you, backed by responsive post-launch support.",
  },
] as const;

const STEPS = [
  { num: "01", title: "Discover", body: "We map your goals, users, constraints, and ROI targets — and deliver a fixed-price scope before any code is written." },
  { num: "02", title: "Design", body: "High-fidelity wireframes and interactive Figma prototypes tailored to your brand and conversion journey." },
  { num: "03", title: "Build", body: "Agile engineering sprints with weekly staging previews so you test real working software from week one." },
  { num: "04", title: "Deliver", body: "Production rollout, SEO & analytics verification, team handover, and long-term maintenance on demand." },
] as const;

const TESTIMONIALS = [
  {
    name: "Naman Gupta",
    quote: "Conveys built our internal tool from scratch. Clean code, on time, and they actually understood what we needed.",
  },
  {
    name: "Ramya Joshi",
    quote: "The WhatsApp automation they set up completely changed how we follow up with leads. Night and day difference.",
  },
  {
    name: "Mudit Thakkar",
    quote: "Professional team with real technical depth. They didn't just build what we asked — they improved on it.",
  },
  {
    name: "Reena Maheshwari",
    quote: "Great experience end to end. The website they designed for us gets genuine compliments from our customers.",
  },
] as const;

const FEATURED_CITIES = [
  { name: "London", slug: "london" },
  { name: "Dubai", slug: "dubai" },
  { name: "Singapore", slug: "singapore" },
  { name: "Sydney", slug: "sydney" },
  { name: "Toronto", slug: "toronto" },
  { name: "New York", slug: "new-york" },
] as const;

export function ConveysHome({
  featuredPosts = [],
}: {
  featuredPosts?: FeaturedPostSummary[];
}): JSX.Element {
  const [form, setForm] = useState({ name: "", email: "", phone: "", service: "", message: "" });
  const [hp, setHp] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const hasStarted = useRef(false);
  const lastField = useRef("");

  useEffect(() => {
    function handleBeforeUnload(): void {
      if (hasStarted.current && status !== "success") {
        trackFormAbandon(lastField.current, form.service);
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [status, form.service]);

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleFocus(fieldName: string): void {
    if (!hasStarted.current) {
      hasStarted.current = true;
      trackFormStart();
    }
    lastField.current = fieldName;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (TURNSTILE_ENABLED && !turnstileToken) {
      setStatus("error");
      setErrorMsg("Please complete the verification check and try again.");
      return;
    }
    setStatus("loading");
    setErrorMsg("");
    try {
      const payload: Record<string, unknown> = { ...form };
      if (turnstileToken) payload["turnstileToken"] = turnstileToken;
      if (hp) payload["hp"] = hp;
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      setTurnstileToken(null);
      setTsKey((k) => k + 1);
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setStatus("error");
        const msg = data.error ?? "Something went wrong, please try again.";
        setErrorMsg(msg);
        trackFormError(msg);
      } else {
        setStatus("success");
        trackLead(form.service);
      }
    } catch {
      const msg = "Network error. Please check your connection and try again.";
      setStatus("error");
      setErrorMsg(msg);
      trackFormError(msg);
    }
  }

  return (
    <main id="main-content">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-brand-navy bg-tech-grid pb-24 pt-16 sm:pb-28 sm:pt-20 lg:pb-32 lg:pt-24">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-32 -top-32 h-[30rem] w-[30rem] rounded-full bg-brand-cobalt/30 blur-3xl" />
          <div className="absolute right-0 top-10 h-96 w-96 rounded-full bg-brand-sky/15 blur-3xl" />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Conveys Information Technology · Mumbai
            </span>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              Digital Products Engineered to{" "}
              <span className="bg-gradient-to-r from-sky-300 via-sky-400 to-blue-400 bg-clip-text text-transparent">
                Move Businesses Forward
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              We design and ship high-converting web platforms, native mobile apps, official WhatsApp CRM automation, and practical AI systems — built in-house in Mumbai at fixed pricing.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#contact"
                onClick={() => trackCTAClick("Start a Project", "#contact", "hero")}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-brand-navy shadow-lg transition hover:bg-sky-50"
              >
                Start a Project
                <span aria-hidden="true">→</span>
              </a>
              <a
                href="#services"
                onClick={() => trackCTAClick("See Our Services", "#services", "hero")}
                className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/10"
              >
                Explore Services
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-xs font-medium text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="text-emerald-400" aria-hidden="true">✓</span> Fixed-price quotes
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-emerald-400" aria-hidden="true">✓</span> 100% IP ownership
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-emerald-400" aria-hidden="true">✓</span> 24-hour response SLA
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-slate-900/60 p-2 shadow-elevated backdrop-blur-sm">
              <div className="overflow-hidden rounded-xl">
                <Image
                  src="/images/hero-showcase.jpg"
                  alt="Conveys IT unified web dashboard, mobile app, WhatsApp CRM pipeline, and AI architecture"
                  width={1408}
                  height={768}
                  priority
                  className="h-auto w-full object-cover"
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-3 py-2 font-mono text-[11px] text-slate-300">
                <span>Next.js · React Native · Meta Cloud API · AI</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Production Ready
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ── */}
      <section className="relative z-10 -mt-12" aria-label="Company Track Record">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 divide-x divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-elevated md:grid-cols-4 md:divide-y-0">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col items-center px-6 py-7 text-center">
                <dt className="text-3xl font-extrabold tracking-tight text-brand-cobalt sm:text-4xl">{s.value}</dt>
                <dd className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Core Services ── */}
      <section id="services" className="scroll-mt-20 bg-white py-24 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">
                What We Build
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                End-to-End Technology Solutions
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Designed, built, and shipped in-house — transparent scope, production code, and zero outsourcing.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 self-start rounded-full border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-800 transition hover:border-brand-cobalt hover:bg-blue-50 hover:text-brand-cobalt md:self-auto"
            >
              View All 30 Services →
            </Link>
          </div>

          <div className="mt-16 space-y-20">
            {CORE_SERVICES.map((service, i) => (
              <div
                key={service.label}
                className="grid items-center gap-10 rounded-3xl border border-slate-200/80 bg-slate-50/70 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12"
              >
                <div className={`lg:col-span-6 ${i % 2 === 1 ? "lg:order-2" : ""}`}>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 font-mono text-xs font-semibold ring-1 ${service.badgeClass}`}>
                    {service.eyebrow}
                  </span>
                  <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    {service.headline}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-slate-600">{service.description}</p>
                  <ul className="mt-6 space-y-3">
                    {service.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-3 text-sm text-slate-700">
                        <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link
                      href={service.href}
                      onClick={() => trackServiceCardClick(service.label, service.href)}
                      className="inline-flex items-center gap-2 rounded-full bg-brand-navy px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-cobalt"
                    >
                      Explore {service.label}
                      <span aria-hidden="true">→</span>
                    </Link>
                    {service.href === "/services/whatsapp-crm" && (
                      <a
                        href="https://wbmsg.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-bold text-emerald-700 transition hover:text-emerald-800 hover:underline"
                      >
                        Try WBMSG Free →
                      </a>
                    )}
                  </div>
                </div>

                <div className={`lg:col-span-6 ${i % 2 === 1 ? "lg:order-1" : ""}`}>
                  <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-brand-navy shadow-card">
                    <Image
                      src={service.image}
                      alt={service.imageAlt}
                      width={1200}
                      height={900}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Specialized Engineering Pillars */}
          <div className="mt-16 grid gap-8 lg:grid-cols-2">
            {SPECIALIZED_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <Image
                    src={pillar.image}
                    alt={pillar.imageAlt}
                    width={1200}
                    height={900}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-between p-6 sm:col-span-7">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{pillar.description}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {pillar.links.map((l) => (
                        <Link
                          key={l.href}
                          href={l.href}
                          className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-brand-cobalt hover:bg-blue-50 hover:text-brand-cobalt"
                        >
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                  <Link
                    href={pillar.href}
                    className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-brand-cobalt hover:text-brand-royal"
                  >
                    See details →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured Work (Portfolio Highlight) ── */}
      <section className="border-y border-slate-200/80 bg-slate-50 bg-tech-grid-light py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">
                Featured Shipped Work
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                MyFinWork — 1,250+ Enrolled Students Across India
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                A stock market training platform featuring course discovery, expert instructor profiles, and conversion-focused lead generation built by Conveys IT.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["WordPress", "GoDaddy Hosting", "MySQL", "SMTP", "DNS"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/portfolio"
                  className="inline-flex items-center rounded-full bg-brand-cobalt px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-royal"
                >
                  View Full Portfolio →
                </Link>
                <a
                  href="https://myfinwork.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-400"
                >
                  Visit Live Site
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Link href="/portfolio" className="group block overflow-hidden rounded-2xl border border-slate-200 bg-brand-navy p-3 shadow-elevated">
                <div className="flex items-center gap-1.5 pb-2.5 pl-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-mono text-[11px] text-slate-400">myfinwork.com</span>
                </div>
                <div className="h-72 overflow-hidden rounded-xl bg-white sm:h-80">
                  <Image
                    src="/portfolio/MyFinWork.png"
                    alt="MyFinWork stock market training platform built by Conveys IT"
                    width={1440}
                    height={3600}
                    className="w-full object-cover object-top transition duration-700 group-hover:scale-[1.02]"
                  />
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Why Conveys + Studio Visual ── */}
      <section id="about" className="scroll-mt-20 bg-white py-24 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-slate-200 shadow-elevated">
                <Image
                  src="/images/about-studio.jpg"
                  alt="Conveys Information Technology in-house software engineering studio in Mumbai"
                  width={1408}
                  height={768}
                  className="h-auto w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">
                Why Conveys
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                An Engineering Partner, Not a Body Shop
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Based in Dombivli West, Mumbai, our in-house team designs and ships custom software around your business outcomes — never generic templates, never outsourced handoffs.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {WHY_US.map((w) => (
                  <div key={w.title} className="rounded-2xl border border-slate-200/80 bg-slate-50 p-5">
                    <h3 className="text-sm font-bold text-slate-900">{w.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{w.body}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/#contact"
                  onClick={() => trackCTAClick("Work With Us", "/#contact", "why-us")}
                  className="inline-flex rounded-full bg-brand-cobalt px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-royal"
                >
                  Work With Us →
                </Link>
                <Link
                  href="/about"
                  className="inline-flex rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-brand-cobalt hover:text-brand-cobalt"
                >
                  About Our Studio
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Mid CTA Strip ── */}
      <section className="bg-gradient-to-r from-brand-royal via-brand-cobalt to-sky-600 py-14" aria-label="Call to action">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <h2 className="text-2xl font-extrabold text-white">Have a project in mind?</h2>
            <p className="mt-1 text-sm text-blue-100">Share your goals — we reply within 24 hours with a scoped, fixed-price plan.</p>
          </div>
          <a
            href="#contact"
            onClick={() => trackCTAClick("Book a Free Call", "#contact", "mid-banner")}
            className="inline-flex flex-shrink-0 items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-brand-royal shadow-lg transition hover:bg-blue-50"
          >
            Book a Free Call
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      {/* ── How We Work ── */}
      <section className="bg-brand-navy py-24" aria-label="How We Work">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-400">Our Process</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Four Clear Stages From Scope to Launch
            </h2>
          </div>
          <div className="relative mt-14">
            <div className="absolute left-0 right-0 top-8 hidden h-px bg-white/10 lg:block" aria-hidden="true" />
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step) => (
                <div key={step.num} className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-sm">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/30 bg-brand-royal/60 font-mono text-lg font-bold text-sky-300">
                    {step.num}
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">Client Proof</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              What Our Clients Say
            </h2>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="relative flex flex-col rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 shadow-card">
                <div className="flex gap-1 text-amber-400" aria-label="5 out of 5 rating">
                  {"★★★★★"}
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-slate-700">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-200/80 pt-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-royal text-xs font-bold text-white">
                    {t.name[0]}
                  </div>
                  <p className="text-sm font-bold text-slate-900">{t.name}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── Global Delivery Coverage ── */}
      <section className="border-t border-slate-100 bg-slate-50 py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">
              Mumbai Roots · Global Reach
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Serving Businesses Across India &amp; Worldwide
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              From Dombivli West, Mumbai to timezone-aligned engineering partnerships across the UK, UAE, Singapore, Australia, Canada, and the USA.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {FEATURED_CITIES.map((city) => (
                <Link
                  key={city.slug}
                  href={`/locations/${city.slug}`}
                  className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-cobalt hover:text-brand-cobalt"
                >
                  {city.name}
                </Link>
              ))}
              <Link
                href="/locations"
                className="rounded-full bg-blue-50 px-4 py-1.5 text-xs font-bold text-brand-cobalt hover:bg-blue-100"
              >
                All Locations →
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-brand-navy shadow-card">
              <Image
                src="/images/global-delivery.jpg"
                alt="Global software engineering delivery network connecting Mumbai to London, Dubai, Singapore, Sydney, Toronto, and New York"
                width={1408}
                height={768}
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Latest Engineering Guides (Blog) ── */}
      {featuredPosts.length > 0 && (
        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">
                  Resources &amp; Guides
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                  Latest From Our Engineering Blog
                </h2>
              </div>
              <Link href="/blog" className="text-sm font-bold text-brand-cobalt hover:text-brand-royal">
                Read all articles →
              </Link>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {featuredPosts.map((post) => {
                const cover = getBlogCover(post.category, post.title);
                return (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-elevated"
                >
                  <div className="aspect-video overflow-hidden bg-brand-navy">
                    <Image
                      src={cover.src}
                      alt={cover.alt}
                      width={1280}
                      height={720}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold uppercase tracking-wider text-brand-cobalt">{post.category}</span>
                      <span className="text-slate-400">{post.readingTime}</span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold leading-snug text-slate-900 group-hover:text-brand-cobalt">
                      {post.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm text-slate-600 line-clamp-2">{post.description}</p>
                    <span className="mt-4 text-xs font-bold text-brand-cobalt">Read guide →</span>
                  </div>
                </Link>
                );
              })}
            </div>

            <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">
                Popular Services &amp; Guides
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  { href: "/services/whatsapp-crm", label: "WhatsApp CRM Development" },
                  { href: "/services/site-migration", label: "Zero-Downtime Site Migration" },
                  { href: "/services/whatsapp-business-api", label: "WhatsApp Business API Setup" },
                  { href: "/services/whatsapp-marketing-automation", label: "WhatsApp Marketing Automation" },
                  { href: "/services/custom-software-development", label: "Custom Software" },
                  { href: "/services/devops-cicd", label: "DevOps & CI/CD" },
                  { href: "/blog/whatsapp-business-api-india-guide", label: "WhatsApp API Pricing Guide" },
                  { href: "/blog/whatsapp-crm-for-small-business", label: "WhatsApp CRM Guide" },
                  { href: "/locations/london", label: "London Delivery" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-cobalt hover:text-brand-cobalt"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Contact ── */}
      <section id="contact" className="scroll-mt-20 bg-gradient-to-br from-brand-navy via-brand-royal to-brand-cobalt py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <div className="text-white lg:col-span-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-300">Get In Touch</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Ready to Build Something Great?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-blue-100">
                Tell us what you are building and we will reply within 24 hours with clear next steps and a fixed-price quote.
              </p>

              <div className="mt-8 space-y-4 rounded-2xl border border-white/15 bg-white/10 p-6 text-sm backdrop-blur-md">
                <div>
                  <p className="font-bold text-white">Conveys Information Technology</p>
                  <p className="mt-1 text-blue-100">
                    SwaminarayanCity, Dombivli West
                    <br />
                    Mumbai, Maharashtra 421202
                  </p>
                </div>
                <a
                  href="mailto:info@conveys.in"
                  onClick={() => trackEmailClick("homepage")}
                  className="block font-medium text-sky-200 transition hover:text-white"
                >
                  info@conveys.in
                </a>
                <a
                  href="tel:+919907072035"
                  onClick={() => trackPhoneClick("homepage")}
                  className="block text-base font-bold text-white transition hover:text-sky-200"
                >
                  +91 99070 72035
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form className="rounded-3xl bg-white p-7 shadow-elevated sm:p-9" onSubmit={handleSubmit}>
                <h3 className="text-xl font-extrabold text-slate-900">Request a Free Project Quote</h3>
                <p className="mt-1 text-sm text-slate-500">No obligation · Response within 24 hours</p>

                {status === "success" ? (
                  <div className="mt-8 flex flex-col items-center py-8 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                      <svg className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h4 className="mt-4 text-lg font-bold text-slate-900">Message sent!</h4>
                    <p className="mt-2 text-sm text-slate-600">We&apos;ll reply within 24 hours. Talk soon!</p>
                  </div>
                ) : (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="cf-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Your Name *
                      </label>
                      <input
                        id="cf-name"
                        name="name"
                        required
                        placeholder="e.g. Aarav Mehta"
                        value={form.name}
                        onChange={handleChange}
                        onFocus={() => handleFocus("name")}
                        disabled={status === "loading"}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-cobalt focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>
                    <div>
                      <label htmlFor="cf-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Email Address *
                      </label>
                      <input
                        id="cf-email"
                        name="email"
                        type="email"
                        required
                        placeholder="you@company.com"
                        value={form.email}
                        onChange={handleChange}
                        onFocus={() => handleFocus("email")}
                        disabled={status === "loading"}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-cobalt focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>
                    <div>
                      <label htmlFor="cf-phone" className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Phone / WhatsApp (Optional)
                      </label>
                      <input
                        id="cf-phone"
                        name="phone"
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={form.phone}
                        onChange={handleChange}
                        onFocus={() => handleFocus("phone")}
                        disabled={status === "loading"}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-cobalt focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>
                    <div>
                      <label htmlFor="cf-service" className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Service Needed *
                      </label>
                      <select
                        id="cf-service"
                        name="service"
                        required
                        value={form.service}
                        onChange={handleChange}
                        onFocus={() => handleFocus("service")}
                        disabled={status === "loading"}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-cobalt focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="" disabled>Select a service…</option>
                        <option>Web &amp; App Development</option>
                        <option>Mobile App Development</option>
                        <option>WhatsApp CRM &amp; Business API</option>
                        <option>AI Solutions</option>
                        <option>Cloud &amp; Site Migration</option>
                        <option>SaaS / Custom Software</option>
                        <option>Other / General Enquiry</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="cf-msg" className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Project Details *
                      </label>
                      <textarea
                        id="cf-msg"
                        name="message"
                        rows={4}
                        required
                        placeholder="Share what you're building, target timeline, or goals…"
                        value={form.message}
                        onChange={handleChange}
                        onFocus={() => handleFocus("message")}
                        disabled={status === "loading"}
                        className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-cobalt focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>
                    <div
                      style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}
                      aria-hidden="true"
                    >
                      <input type="text" name="companyFax" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
                    </div>
                    <div className="sm:col-span-2">
                      <Turnstile onToken={setTurnstileToken} resetKey={tsKey} />
                    </div>
                    {status === "error" && (
                      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">
                        {errorMsg}
                      </div>
                    )}
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={status === "loading" || (TURNSTILE_ENABLED && !turnstileToken)}
                        className="w-full rounded-xl bg-brand-cobalt py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-brand-royal disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {status === "loading" ? (
                          <span className="flex items-center justify-center gap-2">
                            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            Sending…
                          </span>
                        ) : "Send Message →"}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
