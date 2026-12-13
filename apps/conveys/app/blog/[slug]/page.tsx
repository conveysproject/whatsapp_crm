import type { JSX } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";
import { BLOG_POSTS } from "@/app/blog/data/posts";
import type { BlogSection } from "@/app/blog/data/posts";
import { BlogScrollTracker } from "@/components/blog-scroll-tracker";
import { getBlogCover } from "@/lib/blog-media";

export function generateStaticParams(): Array<{ slug: string }> {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getRelatedService(category: string, slug: string): { href: string; label: string; summary: string } {
  if (slug.includes("whatsapp") || category.toLowerCase().includes("whatsapp")) {
    return {
      href: "/services/whatsapp-crm",
      label: "Explore WhatsApp CRM Software",
      summary: "Shared team inbox, broadcast campaigns, and automated chatbot flows built on the official Meta Cloud API.",
    };
  }
  if (category.toLowerCase().includes("mobile")) {
    return {
      href: "/services/mobile-app-development",
      label: "Explore Mobile App Development",
      summary: "iOS and Android apps built with React Native, Expo, or native Swift/Kotlin with full App Store launch support.",
    };
  }
  if (category.toLowerCase().includes("ai") || category.toLowerCase().includes("automation")) {
    return {
      href: "/services/ai-solutions",
      label: "Explore AI & Automation Solutions",
      summary: "Practical Claude, GPT-4o, and Gemini integrations, RAG pipelines, and workflow automation.",
    };
  }
  if (category.toLowerCase().includes("saas")) {
    return {
      href: "/services/saas-product-development",
      label: "Explore SaaS Development",
      summary: "Multi-tenant SaaS architecture, Stripe/Razorpay billing, and rapid MVP launches.",
    };
  }
  return {
    href: "/services/web-development",
    label: "Explore Web Development",
    summary: "Fast, SEO-ready Next.js websites and custom web applications built in-house at fixed pricing.",
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return {};
  const url = `https://conveys.in/blog/${slug}`;
  const cover = getBlogCover(post.category, post.title);
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      images: [{ url: cover.src, width: 1280, height: 720, alt: cover.alt }],
    },
  };
}

function renderSection(section: BlogSection, index: number): JSX.Element {
  switch (section.type) {
    case "h2":
      return (
        <h2
          id={section.text ? slugifyHeading(section.text) : undefined}
          key={index}
          className="mt-12 scroll-mt-24 text-2xl font-extrabold tracking-tight text-slate-900"
        >
          {section.text}
        </h2>
      );
    case "h3":
      return (
        <h3 key={index} className="mt-7 text-xl font-bold text-slate-900">
          {section.text}
        </h3>
      );
    case "p":
      return (
        <p key={index} className="mt-4 text-base leading-relaxed text-slate-700">
          {section.text}
        </p>
      );
    case "ul":
      return (
        <ul key={index} className="mt-4 space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-5">
          {(section.items ?? []).map((item, i) => (
            <li key={i} className="flex items-start gap-2.5 text-base text-slate-700">
              <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-cobalt" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "table":
      return (
        <div key={index} className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-left text-sm">
            {section.headers && section.headers.length > 0 && (
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  {section.headers.map((header, hi) => (
                    <th key={hi} className="border-b border-slate-200 px-4 py-3">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-slate-100">
              {(section.rows ?? []).map((row, ri) => (
                <tr key={ri} className="hover:bg-slate-50/60">
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      className={`px-4 py-3 align-top text-slate-700 ${ci === 0 ? "font-semibold text-slate-900" : ""}`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<JSX.Element> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  const url = `https://conveys.in/blog/${post.slug}`;
  const cover = getBlogCover(post.category, post.title);
  const serviceCta = getRelatedService(post.category, post.slug);
  const headings = post.sections
    .filter((s): s is { type: "h2"; text: string } => s.type === "h2" && Boolean(s.text))
    .map((s) => ({ text: s.text, id: slugifyHeading(s.text) }));

  const otherPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug);
  const sameCategory = otherPosts.filter((p) => p.category === post.category);
  const relatedPosts = [
    ...sameCategory,
    ...otherPosts.filter((p) => p.category !== post.category),
  ].slice(0, 2);
  const whatsappGuideLinks = [
    { href: "/blog/whatsapp-business-api-india-guide", label: "WhatsApp API pricing guide" },
    { href: "/blog/whatsapp-crm-for-small-business", label: "WhatsApp CRM guide" },
    { href: "/blog/whatsapp-chatbot-development-guide", label: "WhatsApp chatbot development guide" },
  ].filter((item) => item.href !== `/blog/${post.slug}`);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: post.title,
        description: post.description,
        image: `https://conveys.in${cover.src}`,
        url,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt ?? post.publishedAt,
        author: {
          "@type": "Organization",
          "@id": "https://conveys.in/#organization",
          name: "Conveys Information Technology",
        },
        publisher: { "@id": "https://conveys.in/#organization" },
        about: { "@type": "Thing", name: post.category },
        isPartOf: { "@type": "Blog", url: "https://conveys.in/blog" },
      },
      {
        "@type": "FAQPage",
        mainEntity: post.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://conveys.in" },
          { "@type": "ListItem", position: 2, name: "Blog", item: "https://conveys.in/blog" },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };

  const formattedDate = new Date(post.publishedAt).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const formattedUpdated =
    post.updatedAt && post.updatedAt !== post.publishedAt
      ? new Date(post.updatedAt).toLocaleDateString("en-IN", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ConveysHeader />

      <main id="main-content">
        {/* Header Hero */}
        <section className="bg-brand-navy bg-tech-grid py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <Link href="/blog" className="hover:text-white">Blog</Link>
              <span>/</span>
              <span className="text-slate-200">{post.category}</span>
            </nav>

            <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
              {post.category}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {post.title}
            </h1>
            <p className="mt-4 font-mono text-xs text-slate-300">
              {formattedDate}
              {formattedUpdated ? ` · Updated ${formattedUpdated}` : ""} · {post.readingTime} · By Conveys Information Technology
            </p>

            <div className="mt-8 overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-elevated">
              <Image
                src={cover.src}
                alt={cover.alt}
                width={1280}
                height={720}
                priority
                className="aspect-video w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Article Body */}
        <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="rounded-r-2xl border-l-4 border-brand-cobalt bg-slate-50 p-5 text-lg leading-relaxed text-slate-700">
            {post.intro}
          </p>

          {headings.length > 1 && (
            <nav aria-label="Table of contents" className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                In This Guide
              </p>
              <ol className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {headings.map((h, i) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="font-semibold text-brand-royal hover:text-brand-cobalt hover:underline">
                      {i + 1}. {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <div className="mt-6">
            {post.sections.map((section, i) => renderSection(section, i))}
          </div>

          <BlogScrollTracker postSlug={post.slug} postTitle={post.title} />

          {/* FAQ */}
          <section className="mt-16 border-t border-slate-200 pt-12">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Frequently Asked Questions
            </h2>
            <div className="mt-6 space-y-4">
              {post.faqs.map((faq, i) => (
                <details key={i} className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-5 open:bg-white open:shadow-card">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-900">
                    {faq.question}
                    <svg className="h-4 w-4 flex-shrink-0 text-brand-cobalt transition group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          {/* Contextual Service CTA & WhatsApp links */}
          {post.slug.includes("whatsapp") ? (
            <aside className="mt-12 rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <p className="font-bold text-slate-900">Ready to deploy WhatsApp Business API or CRM?</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Explore our{" "}
                <Link href="/services/whatsapp-crm" className="font-semibold text-emerald-700 hover:underline">
                  WhatsApp CRM software
                </Link>
                ,{" "}
                <Link href="/services/whatsapp-business-api" className="font-semibold text-emerald-700 hover:underline">
                  WhatsApp Business API setup
                </Link>
                , or{" "}
                <Link href="/services/whatsapp-marketing-automation" className="font-semibold text-emerald-700 hover:underline">
                  broadcast automation services
                </Link>
                {whatsappGuideLinks.length > 0 && (
                  <>
                    {" "}
                    — or read{" "}
                    {whatsappGuideLinks.map((guide, gi) => (
                      <span key={guide.href}>
                        {gi > 0 ? " and " : ""}
                        <Link href={guide.href} className="font-semibold text-emerald-700 hover:underline">
                          {guide.label}
                        </Link>
                      </span>
                    ))}
                  </>
                )}
                .
              </p>
              <div className="mt-4">
                <Link
                  href="/#contact"
                  className="inline-flex items-center rounded-full bg-emerald-700 px-5 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
                >
                  Get a Free WABA &amp; CRM Quote →
                </Link>
              </div>
            </aside>
          ) : (
            <aside className="mt-12 rounded-2xl border border-blue-200 bg-blue-50/70 p-6">
              <p className="font-bold text-slate-900">Need help implementing this?</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{serviceCta.summary}</p>
              <div className="mt-4 flex flex-wrap gap-4">
                <Link href={serviceCta.href} className="text-sm font-bold text-brand-cobalt hover:underline">
                  {serviceCta.label} →
                </Link>
                <Link href="/#contact" className="text-sm font-bold text-slate-800 hover:underline">
                  Get a Free Quote →
                </Link>
              </div>
            </aside>
          )}

          {/* Related Articles */}
          {relatedPosts.length > 0 && (
            <section className="mt-12 border-t border-slate-200 pt-10">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                Continue Reading
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {relatedPosts.map((rp) => (
                  <Link
                    key={rp.slug}
                    href={`/blog/${rp.slug}`}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition hover:border-brand-cobalt hover:bg-white"
                  >
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-cobalt">{rp.category}</p>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">{rp.title}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="mt-10 border-t border-slate-200 pt-8">
            <Link href="/blog" className="font-semibold text-brand-cobalt hover:text-brand-royal">
              ← Back to all articles
            </Link>
          </div>
        </article>
      </main>

      <ConveysFooter />
    </>
  );
}
