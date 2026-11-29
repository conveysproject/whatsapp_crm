import type { JSX } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";

export const metadata: Metadata = {
  title: "About Conveys Information Technology — Mumbai Engineering Studio",
  description:
    "Conveys Information Technology is an in-house software development studio in Dombivli West, Mumbai. We build web apps, mobile apps, WhatsApp CRM, AI solutions, and SaaS products.",
  alternates: { canonical: "https://conveys.in/about" },
  openGraph: {
    title: "About Conveys Information Technology — Mumbai",
    description:
      "Meet Conveys IT: in-house product engineering, fixed pricing, and WhatsApp-first expertise from Dombivli West, Mumbai.",
    url: "https://conveys.in/about",
    images: [{ url: "/images/about-studio.jpg", width: 1408, height: 768, alt: "Conveys Information Technology Mumbai engineering studio" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      "@id": "https://conveys.in/about#page",
      url: "https://conveys.in/about",
      name: "About Conveys Information Technology",
      about: {
        "@type": "Organization",
        "@id": "https://conveys.in/#organization",
        name: "Conveys Information Technology",
        foundingDate: "2022",
        url: "https://conveys.in",
        image: "https://conveys.in/images/about-studio.jpg",
        email: "info@conveys.in",
        telephone: "+919907072035",
        address: {
          "@type": "PostalAddress",
          streetAddress: "SwaminarayanCity",
          addressLocality: "Dombivli West",
          addressRegion: "Maharashtra",
          postalCode: "421202",
          addressCountry: "IN",
        },
        areaServed: { "@type": "AdministrativeArea", name: "Worldwide" },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Software Development Services",
          itemListElement: [
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "WhatsApp CRM & Business API", url: "https://conveys.in/services/whatsapp-crm" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "Web Development & Design", url: "https://conveys.in/services/web-development" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "Mobile App Development", url: "https://conveys.in/services/mobile-app-development" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "AI Solutions & LLM Integration", url: "https://conveys.in/services/ai-solutions" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "SaaS & MVP Development", url: "https://conveys.in/services/saas-product-development" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "Digital Marketing", url: "https://conveys.in/services/digital-marketing" } },
          ],
        },
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://conveys.in" },
        { "@type": "ListItem", position: 2, name: "About", item: "https://conveys.in/about" },
      ],
    },
  ],
};

const SERVICES = [
  { title: "WhatsApp CRM & Business API", href: "/services/whatsapp-crm", description: "End-to-end WhatsApp API setup, broadcasts, chatbots, and multi-agent inbox." },
  { title: "Web Development & Design", href: "/services/web-development", description: "Marketing sites, web apps, e-commerce, and portals in Next.js + Node.js." },
  { title: "Mobile App Development", href: "/services/mobile-app-development", description: "iOS, Android, and cross-platform apps with React Native and Expo." },
  { title: "AI Solutions & LLM Integration", href: "/services/ai-solutions", description: "AI chatbots, RAG systems, document processing, and LLM-powered workflows." },
  { title: "SaaS & MVP Development", href: "/services/saas-product-development", description: "Full-stack SaaS products with multi-tenancy, billing, and admin dashboards." },
  { title: "Digital Marketing", href: "/services/digital-marketing", description: "SEO, WhatsApp campaigns, Google Ads, and content marketing for businesses." },
] as const;

const TECH = [
  "Next.js 15", "React", "TypeScript", "Node.js", "Fastify",
  "PostgreSQL", "Prisma", "Redis", "React Native", "Flutter",
  "Anthropic Claude API", "OpenAI GPT-4o", "WhatsApp Cloud API",
  "Stripe", "Razorpay", "Vercel", "Railway", "AWS S3",
] as const;

export default function AboutPage(): JSX.Element {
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
            <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-brand-sky/15 blur-3xl" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <span className="text-slate-200">About</span>
            </nav>

            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
                  Founded 2022 · Mumbai, India
                </span>
                <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  Building Dependable Software for Growth-Minded Businesses
                </h1>
                <p className="mt-5 text-lg leading-relaxed text-slate-300">
                  Conveys Information Technology is a full-stack engineering studio based in Dombivli West, Mumbai. We build custom web platforms, mobile apps, official WhatsApp CRM systems, and AI workflows at fixed pricing.
                </p>
                <div className="mt-8 flex flex-wrap gap-4">
                  <Link
                    href="/#contact"
                    className="inline-flex items-center rounded-full bg-white px-7 py-3.5 text-sm font-bold text-brand-navy shadow-lg transition hover:bg-sky-50"
                  >
                    Talk to Our Team →
                  </Link>
                  <Link
                    href="/portfolio"
                    className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    See Shipped Work
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-3xl border border-white/15 bg-slate-900/60 p-2 shadow-elevated">
                  <Image
                    src="/images/about-studio.jpg"
                    alt="Conveys Information Technology Mumbai engineering and product studio workspace"
                    width={1408}
                    height={768}
                    priority
                    className="h-auto w-full rounded-2xl object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Who We Are */}
        <section className="bg-white py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">Who We Are</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              In-House Engineering With Real Accountability
            </h2>
            <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-600">
              <p>
                We are a full-stack software development team specialising in the technology stacks that drive modern businesses in 2026 — official WhatsApp Business API automation, Next.js and React web platforms, React Native mobile apps, and applied AI/LLM integrations.
              </p>
              <p>
                Our clients are SMBs, funded startups, and established operators who have outgrown off-the-shelf tools and need custom software engineered precisely around their workflows. We build across retail, real estate, education, healthcare, fintech, and e-commerce.
              </p>
              <p>
                Headquartered in Dombivli West, Mumbai, Maharashtra (421202), we serve companies across India and partner remotely across timezone-aligned markets in the UK, UAE, Singapore, Australia, Canada, and the USA.
              </p>
            </div>
          </div>
        </section>

        {/* Services */}
        <section className="border-y border-slate-100 bg-slate-50 py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">Core Focus</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">What We Build</h2>
              </div>
              <Link href="/services" className="text-sm font-bold text-brand-cobalt hover:text-brand-royal">
                Explore all 30 services →
              </Link>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {SERVICES.map((s) => (
                <Link
                  key={s.title}
                  href={s.href}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition hover:border-brand-cobalt hover:shadow-elevated"
                >
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-cobalt">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Tech Stack */}
        <section className="bg-white py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">Stack</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Technology We Use</h2>
            <p className="mt-3 text-base text-slate-600">
              Modern, production-proven engineering stacks — zero legacy bloat, zero experimental guesswork.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              {TECH.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-sm font-semibold text-slate-700"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Why Conveys */}
        <section className="bg-brand-navy py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-300">Our Principles</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white">Why Businesses Choose Us</h2>
            <ul className="mt-8 space-y-4">
              {[
                "India-rooted, globally capable — deep fluency with Razorpay, UPI, GST workflows, and international SaaS standards",
                "WhatsApp-first engineering — we build and operate official Meta Cloud API CRM infrastructure ourselves",
                "100% in-house team — no outsourcing, no unknown subcontractors; the engineers who build your system support it",
                "Fixed project pricing — clearly scoped deliverables and transparent milestones with zero hourly billing surprises",
                "Full IP ownership — source code, cloud accounts, domains, and design files belong strictly to you",
              ].map((point) => (
                <li key={point} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-slate-200">
                  <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-sm leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Contact CTA */}
        <section className="bg-white py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-extrabold text-slate-900">Start a Conversation</h2>
            <p className="mt-3 text-base text-slate-600">Tell us what you are building — we reply within 24 hours.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link
                href="/#contact"
                className="inline-flex items-center rounded-full bg-brand-cobalt px-8 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-brand-royal"
              >
                Get a Free Quote →
              </Link>
              <Link
                href="/locations"
                className="inline-flex items-center rounded-full border border-slate-300 px-7 py-3.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Regions We Serve
              </Link>
            </div>
          </div>
        </section>
      </main>

      <ConveysFooter />
    </>
  );
}
