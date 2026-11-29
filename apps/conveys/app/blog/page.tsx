import Image from "next/image";
import Link from "next/link";
import type { JSX } from "react";
import type { Metadata } from "next";
import { ConveysFooter } from "@/components/conveys-footer";
import { ConveysHeader } from "@/components/conveys-header";
import { BLOG_POSTS } from "@/app/blog/data/posts";
import { getBlogCover } from "@/lib/blog-media";

export const metadata: Metadata = {
  title: "WhatsApp API, Web, SaaS & AI Guides (2026)",
  description:
    "Practical cost breakdowns, architecture comparisons, and step-by-step guides on WhatsApp Business API, WhatsApp CRM, web development, mobile apps, and AI.",
  alternates: { canonical: "https://conveys.in/blog" },
  openGraph: {
    title: "Conveys IT Blog — Engineering & WhatsApp CRM Guides",
    description:
      "Practical playbooks on WhatsApp CRM, Next.js web development, React Native mobile apps, and AI workflows.",
    url: "https://conveys.in/blog",
    images: [{ url: "/images/blog/web-saas.jpg", width: 1280, height: 720, alt: "Conveys IT engineering blog" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Blog",
      "@id": "https://conveys.in/blog#blog",
      url: "https://conveys.in/blog",
      name: "Conveys Information Technology Blog",
      publisher: { "@id": "https://conveys.in/#organization" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://conveys.in" },
        { "@type": "ListItem", position: 2, name: "Blog", item: "https://conveys.in/blog" },
      ],
    },
  ],
};

export default function BlogPage(): JSX.Element {
  const [featured, ...rest] = BLOG_POSTS;
  const featuredCover = featured ? getBlogCover(featured.category, featured.title) : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ConveysHeader />

      <main id="main-content">
        <section className="relative overflow-hidden bg-brand-navy bg-tech-grid py-16 sm:py-20">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-32 -top-24 h-80 w-80 rounded-full bg-brand-cobalt/30 blur-3xl" />
            <div className="absolute right-0 bottom-0 h-72 w-72 rounded-full bg-brand-sky/15 blur-3xl" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <span className="text-slate-200">Blog</span>
            </nav>
            <div className="max-w-2xl">
              <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
                Engineering &amp; Growth Playbooks
              </span>
              <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Insights &amp; Technical Guides
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
                Practical comparisons, cost breakdowns, and architecture guides on WhatsApp Business API, web engineering, mobile apps, and AI automation.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {featured && featuredCover && (
              <Link
                href={`/blog/${featured.slug}`}
                className="group mb-12 grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card transition hover:border-blue-200 hover:shadow-elevated lg:grid-cols-12"
              >
                <div className="aspect-video bg-brand-navy lg:col-span-6 lg:aspect-auto">
                  <Image
                    src={featuredCover.src}
                    alt={featuredCover.alt}
                    width={1280}
                    height={720}
                    priority
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold uppercase tracking-wider text-brand-cobalt">
                      Featured · {featured.category}
                    </span>
                    <span className="text-slate-400">
                      {new Date(featured.publishedAt).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" })} · {featured.readingTime}
                    </span>
                  </div>
                  <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 group-hover:text-brand-cobalt sm:text-3xl">
                    {featured.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{featured.description}</p>
                  <span className="mt-6 inline-flex items-center text-sm font-bold text-brand-cobalt">
                    Read complete guide →
                  </span>
                </div>
              </Link>
            )}

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => {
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
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold uppercase tracking-wider text-brand-cobalt">{post.category}</span>
                        <span className="text-slate-400">{post.readingTime}</span>
                      </div>
                      <h2 className="mt-2.5 text-lg font-bold leading-snug text-slate-900 group-hover:text-brand-cobalt">
                        {post.title}
                      </h2>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">{post.description}</p>
                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                        <span className="text-slate-400">
                          {new Date(post.publishedAt).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" })}
                        </span>
                        <span className="font-bold text-brand-cobalt">Read guide →</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <ConveysFooter />
    </>
  );
}
