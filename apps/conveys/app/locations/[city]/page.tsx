import type { JSX } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";
import { LOCATIONS } from "@/lib/locations-data";
import { getService } from "@/lib/services-data";

type Props = { params: Promise<{ city: string }> };

export function generateStaticParams(): { city: string }[] {
  return LOCATIONS.map((l) => ({ city: l.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const location = LOCATIONS.find((l) => l.slug === city);
  if (!location) return {};
  const url = `https://conveys.in/locations/${location.slug}`;
  return {
    title: location.metaTitle,
    description: location.metaDescription,
    alternates: { canonical: url },
    openGraph: {
      title: location.metaTitle,
      description: location.metaDescription,
      url,
      images: [{ url: "/images/global-delivery.jpg", width: 1408, height: 768, alt: `${location.city} web and software development` }],
    },
  };
}

export default async function CityPage({ params }: Props): Promise<JSX.Element> {
  const { city } = await params;
  const location = LOCATIONS.find((l) => l.slug === city);
  if (!location) notFound();

  const services = location.featuredServiceSlugs
    .map((slug) => {
      try {
        return getService(slug);
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  const cityFaqs = [
    {
      q: `How does Conveys collaborate with businesses in ${location.city}?`,
      a: `Our Mumbai engineering team runs structured weekly sprints with staging links, shared Slack/WhatsApp channels, and overlap hours tailored to ${location.city} (${location.country}) business schedules.`,
    },
    {
      q: `Do ${location.city} clients get fixed pricing and full IP ownership?`,
      a: `Yes. Every engagement starts with a scoped fixed-price proposal before code begins, and all source code, cloud accounts, and design assets belong 100% to your company in ${location.city}.`,
    },
    {
      q: `What services are most requested in ${location.city}?`,
      a: `Clients in ${location.city} primarily engage us for ${services.slice(0, 3).map((s) => s?.title).filter(Boolean).join(", ")}, with full post-launch support included.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `https://conveys.in/locations/${location.slug}#service`,
        name: location.headline,
        provider: { "@id": "https://conveys.in/#organization" },
        areaServed: { "@type": "City", name: location.city },
        description: location.metaDescription,
        url: `https://conveys.in/locations/${location.slug}`,
      },
      {
        "@type": "FAQPage",
        mainEntity: cityFaqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://conveys.in" },
          { "@type": "ListItem", position: 2, name: "Locations", item: "https://conveys.in/locations" },
          { "@type": "ListItem", position: 3, name: location.city, item: `https://conveys.in/locations/${location.slug}` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ConveysHeader />

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden bg-brand-navy bg-tech-grid py-20">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-32 -top-24 h-96 w-96 rounded-full bg-brand-cobalt/30 blur-3xl" />
            <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-brand-sky/15 blur-3xl" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-7">
              <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-400">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <Link href="/locations" className="hover:text-white">Locations</Link>
                <span>/</span>
                <span className="text-slate-200">{location.city}</span>
              </nav>
              <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
                {location.country} · {location.city}
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {location.headline}
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">{location.intro}</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/#contact"
                  className="inline-flex items-center rounded-full bg-white px-7 py-3.5 text-sm font-bold text-brand-navy shadow-lg transition hover:bg-sky-50"
                >
                  Get a Free Consultation →
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  All Services
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900/60 p-2 shadow-elevated">
                <Image
                  src="/images/global-delivery.jpg"
                  alt={`Conveys IT global software delivery for ${location.city}, ${location.country}`}
                  width={1408}
                  height={768}
                  priority
                  className="h-auto w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Featured Services */}
        <section className="bg-white py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">
              Popular in {location.city}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Our Services in {location.city}
            </h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map(
                (service) =>
                  service && (
                    <Link
                      key={service.slug}
                      href={`/services/${service.slug}`}
                      className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-6 shadow-card transition hover:-translate-y-0.5 hover:border-brand-cobalt hover:bg-white hover:shadow-elevated"
                    >
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-cobalt">
                        {service.column}
                      </p>
                      <p className="mt-2 text-lg font-bold text-slate-900 group-hover:text-brand-cobalt">
                        {service.title}
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                        {service.tagline}
                      </p>
                      <span className="mt-4 inline-block text-xs font-bold text-brand-cobalt">Explore service →</span>
                    </Link>
                  ),
              )}
            </div>
          </div>
        </section>

        {/* Why Conveys + How We Deliver */}
        <section className="border-y border-slate-100 bg-slate-50 py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Why Businesses in {location.city} Choose Conveys
            </h2>
            <ul className="mt-6 space-y-3">
              {[
                "In-house team only — no outsourcing, no handoffs to unknown subcontractors",
                "Fixed pricing — you know the total cost before we start",
                "You own the IP — all code, designs, and documentation are yours at completion",
                `Timezone-aligned collaboration for ${location.city} teams with weekly staging demos`,
              ].map((point) => (
                <li key={point} className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-4">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                    ✓
                  </span>
                  <span className="text-sm font-medium text-slate-700">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* City FAQ */}
        <section className="bg-white py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Working With Conveys From {location.city}
            </h2>
            <div className="mt-6 space-y-4">
              {cityFaqs.map((faq) => (
                <details key={faq.q} className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-5 open:bg-white open:shadow-card">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-900">
                    {faq.q}
                    <svg className="h-4 w-4 flex-shrink-0 text-brand-cobalt transition group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-gradient-to-r from-brand-royal to-brand-cobalt py-16">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-extrabold text-white">
              Ready to start your project?
            </h2>
            <p className="mt-3 text-base text-blue-100">
              Tell us what you are building and we will come back with a fixed-price quote within 24–48 hours.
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
