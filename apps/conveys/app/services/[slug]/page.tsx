import type { JSX } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";
import { SERVICE_NAV, SERVICES } from "@/lib/services-data";
import { ServicePage, buildMetadata } from "@/components/service-page";

// Slugs that have their own static page.tsx — excluded from this dynamic route
const STATIC_SLUGS = new Set([
  "web-development",
  "mobile-app-development",
  "whatsapp-crm",
  "ai-solutions",
  "site-migration",
]);

export function generateStaticParams(): Array<{ slug: string }> {
  return SERVICE_NAV.filter((s) => !STATIC_SLUGS.has(s.slug)).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fullData = SERVICES.find((s) => s.slug === slug);
  if (fullData) return buildMetadata(fullData);

  const service = SERVICE_NAV.find((s) => s.slug === slug);
  if (!service) return {};
  const url = `https://conveys.in/services/${slug}`;
  return {
    title: `${service.title} Services`,
    description: `${service.title} services — in-house engineering team, fixed pricing, and proven delivery. Get a free quote today.`,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: service.title,
      url,
      siteName: "Conveys Information Technology",
      locale: "en_US",
      type: "website",
    },
  };
}

export default async function ServiceSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<JSX.Element> {
  const { slug } = await params;
  const service = SERVICE_NAV.find((s) => s.slug === slug);
  if (!service || STATIC_SLUGS.has(slug)) notFound();

  const fullData = SERVICES.find((s) => s.slug === slug);
  if (fullData) return <ServicePage data={fullData} />;

  return (
    <>
      <ConveysHeader />
      <main id="main-content">
        <section className="relative overflow-hidden bg-brand-navy bg-tech-grid py-20 lg:py-24">
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <Link href="/services" className="hover:text-white">Services</Link>
              <span>/</span>
              <span className="text-slate-200">{service.title}</span>
            </nav>
            <div className="max-w-2xl">
              <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
                {service.column}
              </span>
              <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                {service.title}
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-slate-300">
                Dedicated {service.title.toLowerCase()} delivered by our in-house Mumbai team with transparent fixed pricing.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/#contact"
                  className="inline-flex items-center rounded-full bg-white px-7 py-3.5 text-sm font-bold text-brand-navy shadow-lg transition hover:bg-sky-50"
                >
                  Get a Free Quote →
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Browse All Services
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <ConveysFooter />
    </>
  );
}
