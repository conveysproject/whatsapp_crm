import type { JSX } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";
import { LOCATIONS } from "@/lib/locations-data";

export const metadata: Metadata = {
  title: "IT Services & Web Development by Location",
  description:
    "Conveys delivers web development, mobile apps, cloud infrastructure, and WhatsApp solutions to businesses in London, Sydney, Toronto, Dubai, Singapore, New York, and more.",
  alternates: { canonical: "https://conveys.in/locations" },
  openGraph: {
    title: "IT Services & Web Development by Location | Conveys IT",
    description:
      "Timezone-aligned software engineering for businesses in the UK, UAE, Singapore, Australia, Canada, and the USA.",
    url: "https://conveys.in/locations",
    images: [{ url: "/images/global-delivery.jpg", width: 1408, height: 768, alt: "Conveys IT global engineering locations" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": "https://conveys.in/locations#page",
      url: "https://conveys.in/locations",
      name: "Conveys IT Global Delivery Locations",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://conveys.in" },
        { "@type": "ListItem", position: 2, name: "Locations", item: "https://conveys.in/locations" },
      ],
    },
  ],
};

export default function LocationsPage(): JSX.Element {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ConveysHeader />

      <main id="main-content">
        <section className="relative overflow-hidden bg-brand-navy bg-tech-grid py-20">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-32 -top-24 h-96 w-96 rounded-full bg-brand-cobalt/30 blur-3xl" />
            <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-brand-sky/15 blur-3xl" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-6">
              <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-400">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <span className="text-slate-200">Locations</span>
              </nav>
              <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
                Global Delivery Network
              </span>
              <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                IT Services &amp; Web Development by Location
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-slate-300">
                Headquartered in Mumbai, India, Conveys partners with businesses across the UK, Australia, Canada, UAE, Singapore, and the USA with timezone-aligned delivery and fixed pricing.
              </p>
            </div>
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900/60 p-2 shadow-elevated">
                <Image
                  src="/images/global-delivery.jpg"
                  alt="Conveys IT global engineering network linking Mumbai with London, Dubai, Singapore, Sydney, Toronto, and New York"
                  width={1408}
                  height={768}
                  priority
                  className="h-auto w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="bg-slate-50 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Markets We Serve
            </h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {LOCATIONS.map((location) => (
                <li key={location.slug}>
                  <Link
                    href={`/locations/${location.slug}`}
                    className="group block rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-brand-cobalt hover:shadow-elevated"
                  >
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-cobalt">
                      {location.country}
                    </p>
                    <p className="mt-1.5 text-xl font-bold text-slate-900 group-hover:text-brand-cobalt">
                      {location.city}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{location.intro}</p>
                    <span className="mt-4 inline-block text-xs font-bold text-brand-cobalt">
                      View {location.city} services →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <ConveysFooter />
    </>
  );
}
