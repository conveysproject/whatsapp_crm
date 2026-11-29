import type { JSX } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";
import { COLUMNS, getServicesByColumn } from "@/lib/services-data";

export const metadata: Metadata = {
  title: "All Software, Web, Mobile, Cloud & WhatsApp CRM Services",
  description:
    "Explore 30+ in-house technology services from Conveys IT — web development, mobile apps, WhatsApp Business API CRM, AI solutions, cloud infrastructure, and SaaS engineering.",
  alternates: { canonical: "https://conveys.in/services" },
  openGraph: {
    title: "All IT & Software Engineering Services | Conveys IT",
    description:
      "Browse all 30 services across Cloud Services, IT Software Consultancy, Digital & IT Solutions, and Product Development.",
    url: "https://conveys.in/services",
    images: [{ url: "/images/hero-showcase.jpg", width: 1408, height: 768, alt: "Conveys IT services catalog" }],
  },
};

const COLUMN_META: Record<string, { summary: string; image: string; alt: string; accent: string }> = {
  "Cloud Services": {
    summary: "Zero-downtime migrations, multi-region cloud infrastructure, DevOps CI/CD pipelines, and WhatsApp Business API onboarding.",
    image: "/images/services/cloud-devops.jpg",
    alt: "Cloud infrastructure clusters and DevOps CI/CD automation",
    accent: "text-sky-600 bg-sky-50 border-sky-200",
  },
  "IT Software Consultancy": {
    summary: "Full-stack web applications, native and cross-platform mobile apps, UI/UX engineering, and custom business software.",
    image: "/images/services/web-development.jpg",
    alt: "Custom web and mobile software engineering",
    accent: "text-brand-cobalt bg-blue-50 border-blue-200",
  },
  "Digital & IT Solutions": {
    summary: "Official WhatsApp CRM & chatbot automation, applied AI/LLM pipelines, digital marketing, and managed IT operations.",
    image: "/images/services/whatsapp-crm.jpg",
    alt: "WhatsApp CRM automation and AI workflow solutions",
    accent: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  "Product Development": {
    summary: "Multi-tenant SaaS platforms, rapid startup MVPs, API ecosystems, B2B portals, and WhatsApp commerce stores.",
    image: "/images/services/saas-product.jpg",
    alt: "SaaS product engineering and API integration platforms",
    accent: "text-indigo-700 bg-indigo-50 border-indigo-200",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": "https://conveys.in/services#page",
      url: "https://conveys.in/services",
      name: "Conveys Information Technology Services",
      isPartOf: { "@id": "https://conveys.in/#website" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://conveys.in" },
        { "@type": "ListItem", position: 2, name: "Services", item: "https://conveys.in/services" },
      ],
    },
  ],
};

export default function ServicesDirectoryPage(): JSX.Element {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ConveysHeader />

      <main id="main-content">
        <section className="relative overflow-hidden bg-brand-navy bg-tech-grid py-20 sm:py-24">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-32 -top-24 h-96 w-96 rounded-full bg-brand-cobalt/30 blur-3xl" />
            <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-brand-sky/15 blur-3xl" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <span className="text-slate-200">Services</span>
            </nav>
            <div className="max-w-3xl">
              <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
                Full Capability Directory
              </span>
              <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                30 Specialized Engineering &amp; Digital Services Under One Roof
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-slate-300">
                Every engagement is delivered by our in-house Mumbai engineering team with fixed-scope pricing, weekly staging builds, and 100% IP ownership.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-slate-50 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6 lg:px-8">
            {COLUMNS.map((column) => {
              const meta = COLUMN_META[column];
              const items = getServicesByColumn(column);
              return (
                <div
                  key={column}
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card"
                >
                  <div className="grid items-center gap-8 border-b border-slate-100 p-6 sm:p-8 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <span className={`inline-flex rounded-full border px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider ${meta.accent}`}>
                        {column}
                      </span>
                      <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
                        {column}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{meta.summary}</p>
                    </div>
                    <div className="lg:col-span-5">
                      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-brand-navy">
                        <Image
                          src={meta.image}
                          alt={meta.alt}
                          width={1200}
                          height={900}
                          className="aspect-[16/10] w-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-3 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-3">
                    {items.map((service) => (
                      <Link
                        key={service.slug}
                        href={`/services/${service.slug}`}
                        className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-brand-cobalt hover:bg-blue-50/60 hover:text-brand-cobalt"
                      >
                        <span>{service.title}</span>
                        <span className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-cobalt" aria-hidden="true">
                          →
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-gradient-to-r from-brand-royal to-brand-cobalt py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-extrabold text-white">Not sure which service fits best?</h2>
            <p className="mt-3 text-base text-blue-100">
              Tell us what outcome you need — we will recommend the cleanest architecture and send a fixed-price proposal within 24 hours.
            </p>
            <Link
              href="/#contact"
              className="mt-7 inline-flex items-center rounded-full bg-white px-8 py-3.5 text-sm font-bold text-brand-royal shadow-lg transition hover:bg-blue-50"
            >
              Get a Free Consultation →
            </Link>
          </div>
        </section>
      </main>

      <ConveysFooter />
    </>
  );
}
