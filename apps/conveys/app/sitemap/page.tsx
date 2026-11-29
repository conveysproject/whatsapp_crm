import Link from "next/link";
import type { JSX } from "react";
import type { Metadata } from "next";
import { ConveysFooter } from "@/components/conveys-footer";
import { ConveysHeader } from "@/components/conveys-header";
import { BLOG_POSTS } from "@/app/blog/data/posts";
import { LOCATIONS } from "@/lib/locations-data";
import { COLUMNS, getServicesByColumn } from "@/lib/services-data";

export const metadata: Metadata = {
  title: "Sitemap",
  description: "Complete directory of pages, services, guides, and locations on conveys.in.",
  alternates: { canonical: "https://conveys.in/sitemap" },
};

export default function SitemapPage(): JSX.Element {
  return (
    <>
      <ConveysHeader />
      <main id="main-content" className="bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-cobalt">Directory</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Sitemap</h1>
          <p className="mt-3 text-slate-600">All pages, services, guides, and regions on conveys.in.</p>

          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Core Pages &amp; Legal</h2>
              <ul className="mt-4 space-y-2 text-sm font-medium text-brand-cobalt">
                <li><Link href="/" className="hover:underline">Home</Link></li>
                <li><Link href="/services" className="hover:underline">All Services Directory</Link></li>
                <li><Link href="/about" className="hover:underline">About Conveys IT</Link></li>
                <li><Link href="/portfolio" className="hover:underline">Portfolio</Link></li>
                <li><Link href="/blog" className="hover:underline">Blog &amp; Guides</Link></li>
                <li><Link href="/locations" className="hover:underline">Global Locations</Link></li>
                <li><Link href="/#contact" className="hover:underline">Contact Us</Link></li>
                <li><Link href="/privacy" className="hover:underline">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:underline">Terms of Service</Link></li>
                <li><Link href="/cancellation" className="hover:underline">Cancellation &amp; Refund Policy</Link></li>
                <li><Link href="/data-deletion-status" className="hover:underline">Data Deletion Status</Link></li>
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Locations</h2>
              <ul className="mt-4 grid grid-cols-2 gap-2 text-sm font-medium text-brand-cobalt">
                {LOCATIONS.map((loc) => (
                  <li key={loc.slug}>
                    <Link href={`/locations/${loc.slug}`} className="hover:underline">
                      {loc.city}, {loc.country}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2">
              <h2 className="text-lg font-bold text-slate-900">All Services</h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {COLUMNS.map((col) => (
                  <div key={col}>
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">{col}</h3>
                    <ul className="mt-2 space-y-1.5 text-sm font-medium text-brand-cobalt">
                      {getServicesByColumn(col).map((s) => (
                        <li key={s.slug}>
                          <Link href={`/services/${s.slug}`} className="hover:underline">
                            {s.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2">
              <h2 className="text-lg font-bold text-slate-900">Blog Articles</h2>
              <ul className="mt-4 grid gap-2 text-sm font-medium text-brand-cobalt sm:grid-cols-2">
                {BLOG_POSTS.map((post) => (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}`} className="hover:underline">
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>
      <ConveysFooter />
    </>
  );
}
