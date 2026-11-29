import type { JSX } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";

export const metadata: Metadata = {
  title: "Portfolio — Web Platforms, WhatsApp CRM & Mobile Projects",
  description:
    "Explore work shipped by Conveys Information Technology — stock market training platforms like MyFinWork serving 1,250+ students, WhatsApp CRM systems, and custom software.",
  alternates: { canonical: "https://conveys.in/portfolio" },
  openGraph: {
    title: "Portfolio — Shipped Projects | Conveys IT",
    description:
      "See live platforms and technology systems engineered by Conveys IT in Mumbai.",
    url: "https://conveys.in/portfolio",
    images: [{ url: "/images/hero-showcase.jpg", width: 1408, height: 768, alt: "Conveys IT portfolio showcase" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ItemList",
      name: "Conveys IT Portfolio",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          item: {
            "@type": "CreativeWork",
            name: "MyFinWork",
            description:
              "Stock market training platform with course discovery, expert profiles, and lead generation — serving 1,250+ enrolled students across India.",
            url: "https://myfinwork.com",
            image: "https://conveys.in/portfolio/MyFinWork.png",
            creator: { "@id": "https://conveys.in/#organization" },
          },
        },
        {
          "@type": "ListItem",
          position: 2,
          item: {
            "@type": "SoftwareApplication",
            name: "WBMSG WhatsApp CRM",
            applicationCategory: "BusinessApplication",
            description:
              "WhatsApp-first CRM platform engineered in-house by Conveys — shared multi-agent team inbox, automated conversation flows, broadcast campaigns, and analytics on the official Meta Cloud API.",
            url: "https://wbmsg.com",
            image: "https://conveys.in/images/services/whatsapp-crm.jpg",
            creator: { "@id": "https://conveys.in/#organization" },
          },
        },
      ],
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://conveys.in" },
        { "@type": "ListItem", position: 2, name: "Portfolio", item: "https://conveys.in/portfolio" },
      ],
    },
  ],
};

const PROJECTS = [
  {
    name: "MyFinWork",
    category: "Web Development",
    highlight: "1,250+ enrolled students across India",
    description:
      "Stock market training platform with course discovery, expert instructor profiles, and conversion-focused lead generation.",
    url: "https://myfinwork.com",
    image: "/portfolio/MyFinWork.png",
    imageAlt: "MyFinWork — stock market training platform built by Conveys IT",
    tags: ["WordPress", "GoDaddy Hosting", "MySQL", "SMTP", "DNS"],
    ctaLabel: "Visit live site",
  },
  {
    name: "WBMSG — WhatsApp CRM",
    category: "SaaS & WhatsApp Business API",
    highlight: "Official Meta Cloud API platform",
    description:
      "Our flagship in-house WhatsApp CRM built with Next.js, Fastify, PostgreSQL, Redis, and BullMQ — featuring shared team inbox, template campaigns, and chatbot automation.",
    url: "https://wbmsg.com",
    image: "/images/services/whatsapp-crm.jpg",
    imageAlt: "WBMSG WhatsApp CRM platform engineered by Conveys IT",
    tags: ["Next.js 15", "Fastify", "PostgreSQL", "Meta Cloud API", "BullMQ"],
    ctaLabel: "Explore WBMSG",
  },
] as const;

const CAPABILITY_GALLERY = [
  {
    title: "Web Applications & Storefronts",
    href: "/services/web-development",
    image: "/images/services/web-development.jpg",
    alt: "Custom web application dashboard and responsive tablet interface",
    summary: "Fast, SEO-ready websites, booking portals, and e-commerce builds in Next.js and TypeScript.",
  },
  {
    title: "iOS & Android Mobile Apps",
    href: "/services/mobile-app-development",
    image: "/images/services/mobile-apps.jpg",
    alt: "Native and cross-platform iOS and Android mobile application interfaces",
    summary: "React Native and native mobile engineering from Figma prototypes through App Store approval.",
  },
  {
    title: "Applied AI & RAG Automation",
    href: "/services/ai-solutions",
    image: "/images/services/ai-solutions.jpg",
    alt: "Enterprise AI automation hub and document extraction workflow",
    summary: "Practical Claude, GPT-4o, and Gemini pipelines integrated directly into your business workflows.",
  },
] as const;

export default function PortfolioPage(): JSX.Element {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ConveysHeader />

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden bg-brand-navy bg-tech-grid py-20 sm:py-24">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-32 -top-24 h-96 w-96 rounded-full bg-brand-cobalt/30 blur-3xl" />
            <div className="absolute right-0 top-10 h-80 w-80 rounded-full bg-brand-sky/15 blur-3xl" />
          </div>
          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <span className="text-slate-200">Portfolio</span>
            </nav>
            <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
              Our Shipped Work
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Digital Products Shipped for Real Business Growth
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
              From high-enrollment education platforms like MyFinWork to our own official WhatsApp CRM product WBMSG — explore what our Mumbai engineering studio builds.
            </p>

            {/* MacBook Scroll Showcase */}
            <div className="mx-auto mt-14 w-full max-w-3xl select-none">
              <div className="relative rounded-t-[18px] bg-[#1e2430] px-4 pb-4 pt-7 shadow-elevated ring-1 ring-white/10">
                <div className="absolute left-1/2 top-[10px] h-[6px] w-[6px] -translate-x-1/2 rounded-full bg-slate-950 ring-1 ring-white/20" />
                <div className="overflow-hidden rounded-[8px] bg-white" style={{ height: "400px" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/portfolio/MyFinWork.png"
                    alt="MyFinWork — stock market training platform built by Conveys IT"
                    className="block w-full"
                    style={{ animation: "portfolioScroll 22s ease-in-out infinite alternate" }}
                  />
                </div>
              </div>
              <div className="h-[8px] bg-gradient-to-b from-slate-600 to-slate-800" />
              <div className="h-[18px] rounded-b-[10px] bg-gradient-to-b from-slate-300 to-slate-400 shadow-lg" />
              <div className="mx-auto h-[4px] w-[88%] rounded-b-[6px] bg-slate-400/80" />
            </div>
          </div>
        </section>

        {/* Featured Projects */}
        <section className="bg-white py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">Featured Launches</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                Live Products &amp; Client Platforms
              </h2>
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-2">
              {PROJECTS.map((project) => (
                <article
                  key={project.name}
                  className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/70 shadow-card transition hover:border-blue-200 hover:shadow-elevated"
                >
                  <div className="aspect-[16/10] overflow-hidden border-b border-slate-200 bg-brand-navy">
                    <Image
                      src={project.image}
                      alt={project.imageAlt}
                      width={1200}
                      height={900}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-brand-cobalt">
                        {project.category}
                      </span>
                      <span className="text-xs font-bold text-emerald-700">{project.highlight}</span>
                    </div>
                    <h3 className="mt-4 text-2xl font-extrabold text-slate-900">{project.name}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{project.description}</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand-cobalt hover:text-brand-royal"
                    >
                      {project.ctaLabel} →
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Engineering Capabilities Showcase */}
        <section className="border-t border-slate-100 bg-slate-50 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">Practice Areas</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                What We Can Build for Your Team
              </h2>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {CAPABILITY_GALLERY.map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-elevated"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-brand-navy">
                    <Image
                      src={item.image}
                      alt={item.alt}
                      width={1200}
                      height={900}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-cobalt">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.summary}</p>
                    <span className="mt-4 inline-block text-xs font-bold text-brand-cobalt">Explore service →</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-gradient-to-r from-brand-royal to-brand-cobalt py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-extrabold text-white">Ready to Be on This List?</h2>
            <p className="mt-3 text-base text-blue-100">Tell us about your project and get a fixed-price proposal within 24 hours.</p>
            <Link
              href="/#contact"
              className="mt-7 inline-flex items-center rounded-full bg-white px-8 py-3.5 text-sm font-bold text-brand-royal shadow-lg transition hover:bg-blue-50"
            >
              Start Your Project →
            </Link>
          </div>
        </section>
      </main>

      <ConveysFooter />
    </>
  );
}
