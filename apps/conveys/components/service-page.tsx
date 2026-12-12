import type { JSX } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";
import type { ServiceData } from "@/lib/services-data";
import { SERVICE_NAV } from "@/lib/services-data";
import { TrackedServiceCTA } from "@/components/tracked-link";

export function getServiceVisual(slug: string, column?: string): { src: string; alt: string } {
  if (slug.includes("whatsapp")) {
    return {
      src: "/images/services/whatsapp-crm.jpg",
      alt: "WhatsApp Business API CRM shared inbox and automated workflow system",
    };
  }
  if (slug.includes("ai") || slug.includes("chatbot")) {
    return {
      src: "/images/services/ai-solutions.jpg",
      alt: "AI automation hub and LLM pipeline architecture",
    };
  }
  if (slug.includes("mobile") || slug.includes("native") || slug.includes("cross-platform")) {
    return {
      src: "/images/services/mobile-apps.jpg",
      alt: "iOS and Android mobile application screens engineered by Conveys IT",
    };
  }
  if (
    slug.includes("cloud") ||
    slug.includes("devops") ||
    slug.includes("migration") ||
    slug.includes("database") ||
    column === "Cloud Services"
  ) {
    return {
      src: "/images/services/cloud-devops.jpg",
      alt: "Cloud infrastructure clusters, CI/CD pipelines, and migration architecture",
    };
  }
  if (
    slug.includes("saas") ||
    slug.includes("mvp") ||
    slug.includes("api") ||
    slug.includes("b2b") ||
    slug.includes("custom-software") ||
    column === "Product Development"
  ) {
    return {
      src: "/images/services/saas-product.jpg",
      alt: "SaaS platform dashboard and custom API engineering showcase",
    };
  }
  return {
    src: "/images/services/web-development.jpg",
    alt: "Custom web application and digital engineering showcase by Conveys IT",
  };
}

// ─── Metadata helper (call from each page's generateMetadata) ────────────────
export function buildMetadata(data: ServiceData): Metadata {
  const url = `https://conveys.in/services/${data.slug}`;
  const visual = getServiceVisual(data.slug, data.column);
  return {
    title: data.metaTitle,
    description: data.metaDescription,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: data.metaTitle,
      description: data.metaDescription,
      url,
      siteName: "Conveys Information Technology",
      locale: "en_US",
      type: "website",
      images: [{ url: visual.src, width: 1200, height: 900, alt: visual.alt }],
    },
    twitter: {
      card: "summary_large_image",
      title: data.metaTitle,
      description: data.metaDescription,
    },
  };
}

// ─── JSON-LD builder ──────────────────────────────────────────────────────────
function buildJsonLd(data: ServiceData, imageUrl: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `https://conveys.in/services/${data.slug}#service`,
        name: data.title,
        provider: { "@id": "https://conveys.in/#organization" },
        areaServed: { "@type": "AdministrativeArea", name: "Worldwide" },
        description: data.metaDescription,
        image: `https://conveys.in${imageUrl}`,
        url: `https://conveys.in/services/${data.slug}`,
      },
      {
        "@type": "FAQPage",
        mainEntity: data.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://conveys.in" },
          { "@type": "ListItem", position: 2, name: "Services", item: "https://conveys.in/services" },
          { "@type": "ListItem", position: 3, name: data.title, item: `https://conveys.in/services/${data.slug}` },
        ],
      },
    ],
  };
}

// ─── Icon renderer ────────────────────────────────────────────────────────────
function Icon({ path, className = "h-6 w-6" }: { path: string; className?: string }): JSX.Element {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d={path} />
    </svg>
  );
}

// ─── Main template ────────────────────────────────────────────────────────────
export function ServicePage({
  data,
  extraLinks,
}: {
  data: ServiceData;
  extraLinks?: ReadonlyArray<{ href: string; label: string }>;
}): JSX.Element {
  const visual = getServiceVisual(data.slug, data.column);
  const jsonLd = buildJsonLd(data, visual.src);
  const related = data.relatedSlugs
    .map((slug) => SERVICE_NAV.find((s) => s.slug === slug))
    .filter(Boolean) as typeof SERVICE_NAV;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ConveysHeader />

      <main id="main-content">
        {/* ── Hero ── */}
        <section className="relative overflow-hidden bg-brand-navy bg-tech-grid py-20 lg:py-24">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-brand-cobalt/30 blur-3xl" />
            <div className="absolute right-0 top-10 h-80 w-80 rounded-full bg-brand-sky/15 blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <Link href="/services" className="hover:text-white">Services</Link>
              <span>/</span>
              <span className="text-slate-200">{data.title}</span>
            </nav>

            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
                  {data.column}
                </span>
                <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  {data.tagline}
                </h1>
                <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
                  {data.overview[0]}
                </p>
                <div className="mt-8 flex flex-wrap gap-4">
                  <TrackedServiceCTA
                    title={data.title}
                    className="inline-flex items-center rounded-full bg-white px-7 py-3.5 text-sm font-bold text-brand-navy shadow-lg transition hover:bg-sky-50"
                  >
                    Get a Free Quote →
                  </TrackedServiceCTA>
                  <Link
                    href="#process"
                    className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/10"
                  >
                    See Our Process
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900/60 p-2 shadow-elevated">
                  <Image
                    src={visual.src}
                    alt={visual.alt}
                    width={1200}
                    height={900}
                    priority
                    className="aspect-[4/3] w-full rounded-xl object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Overview ── */}
        {data.overview.length > 1 && (
          <section className="border-b border-slate-100 bg-white py-14 sm:py-16">
            <div className="mx-auto max-w-4xl space-y-4 px-4 sm:px-6 lg:px-8">
              {data.overview.slice(1).map((para, i) => (
                <p key={i} className="text-base leading-relaxed text-slate-600">{para}</p>
              ))}
            </div>
          </section>
        )}

        {/* ── Key Offerings ── */}
        <section className="bg-slate-50 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">What We Deliver</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {data.title} Capabilities
              </h2>
            </div>
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.offerings.map((o) => (
                <div
                  key={o.title}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-7 shadow-card transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-elevated"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand-cobalt transition group-hover:bg-brand-cobalt group-hover:text-white">
                    <Icon path={o.icon} />
                  </div>
                  <h3 className="mt-5 text-base font-bold text-slate-900">{o.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{o.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Our Process ── */}
        <section id="process" className="scroll-mt-20 bg-brand-navy py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-300">How It Works</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Our {data.title} Process
              </h2>
            </div>
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.process.map((p) => (
                <div
                  key={p.step}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-3xl font-bold text-sky-400">{p.step}</span>
                    <span className="rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 font-mono text-xs font-semibold text-sky-300">
                      {p.duration}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Tech Stack ── */}
        <section className="bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="text-center font-mono text-xs font-semibold uppercase tracking-widest text-slate-400">
              Technologies We Use
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {data.techStack.map((t) => (
                <div
                  key={t.name}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2"
                >
                  <span className="text-sm font-semibold text-slate-800">{t.name}</span>
                  <span className="font-mono text-xs text-slate-400">{t.category}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="bg-slate-50 py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">FAQ</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                Common Questions
              </h2>
            </div>
            <div className="mt-10 space-y-4">
              {data.faqs.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm open:shadow-card"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-slate-900">
                    {item.q}
                    <svg
                      className="h-5 w-5 flex-shrink-0 text-brand-cobalt transition group-open:rotate-180"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <p className="mt-4 text-sm leading-relaxed text-slate-600">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── Related Guides / Links ── */}
        {(() => {
          const fallbackLinks = [
            { href: "/services", label: "Explore All 30 Software & Cloud Services" },
            { href: "/blog/whatsapp-business-api-india-guide", label: "WhatsApp Business API Pricing & Setup Guide" },
            { href: "/blog/web-development-company-india-how-to-choose", label: "How to Choose a Web Development Partner (2026)" },
            { href: "/locations", label: "Global Delivery Coverage (UK, UAE, US, SG)" },
          ];
          const guideLinks = extraLinks && extraLinks.length > 0 ? extraLinks : fallbackLinks;
          return (
            <section className="border-t border-slate-100 bg-white py-16">
              <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Related Guides &amp; Resources</h2>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {guideLinks.map((r) => (
                    <li key={r.href}>
                      <Link
                        href={r.href}
                        className="block rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm font-semibold text-brand-cobalt transition hover:border-brand-cobalt hover:bg-blue-50/50"
                      >
                        {r.label} →
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })()}

        {/* ── Related Services ── */}
        {related.length > 0 && (
          <section className="border-t border-slate-100 bg-white py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <p className="text-center font-mono text-xs font-semibold uppercase tracking-widest text-slate-400">
                You Might Also Need
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {related.map((r) => (
                  <Link
                    key={r.slug}
                    href={`/services/${r.slug}`}
                    className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-6 transition hover:border-brand-cobalt hover:bg-white hover:shadow-card"
                  >
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">{r.column}</p>
                      <p className="mt-1 text-base font-bold text-slate-800 group-hover:text-brand-cobalt">{r.title}</p>
                    </div>
                    <span className="text-slate-300 transition group-hover:text-brand-cobalt" aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── CTA Banner ── */}
        <section className="bg-gradient-to-r from-brand-royal to-brand-cobalt py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-extrabold text-white">Ready to Get Started?</h2>
            <p className="mt-3 text-base text-blue-100">
              Tell us about your project and we&apos;ll respond within 24 hours with a scoped, fixed-price proposal.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <TrackedServiceCTA
                title={data.title}
                className="inline-flex items-center rounded-full bg-white px-8 py-3.5 text-sm font-bold text-brand-royal shadow-lg transition hover:bg-blue-50"
              >
                Get a Free Quote →
              </TrackedServiceCTA>
              <Link
                href="/services"
                className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                All Services
              </Link>
            </div>
          </div>
        </section>
      </main>

      <ConveysFooter />
    </>
  );
}
