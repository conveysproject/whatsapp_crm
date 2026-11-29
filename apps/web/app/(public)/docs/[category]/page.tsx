import Link from "next/link";
import { notFound } from "next/navigation";
import type { JSX } from "react";
import type { Metadata } from "next";
import { registry } from "../../../../lib/docs/registry";
import { breadcrumbSchema } from "../../../../lib/docs/structured-data";
import type { DocArticle } from "../../../../lib/docs/types";

const BASE = "https://wbmsg.com";

interface Props {
  params: Promise<{ category: string }>;
}

function estimateReadMins(art: DocArticle): number {
  const words = [
    art.title,
    art.description,
    ...art.sections.flatMap((s) => [
      s.heading ?? "",
      ...(s.paragraphs ?? []),
      ...(s.steps ?? []),
      s.tip ?? "",
      s.warning ?? "",
      s.note ?? "",
    ]),
  ]
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export async function generateStaticParams(): Promise<{ category: string }[]> {
  return registry.map((cat) => ({ category: cat.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const cat = registry.find((c) => c.slug === category);
  if (!cat) return {};
  return {
    title: `${cat.title} — Help Center`,
    description: cat.description,
    alternates: { canonical: `${BASE}/docs/${cat.slug}` },
    openGraph: {
      title: `${cat.title} — Help Center`,
      description: cat.description,
      url: `${BASE}/docs/${cat.slug}`,
      type: "website",
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: `${cat.title} — WBMSG Help Center` }],
    },
  };
}

export default async function CategoryPage({ params }: Props): Promise<JSX.Element> {
  const { category } = await params;
  const cat = registry.find((c) => c.slug === category);
  if (!cat) notFound();

  const bcSchema = breadcrumbSchema(cat);

  return (
    <div className="dcp">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bcSchema) }}
      />
      <style>{`
        .dcp-bc { display: flex; align-items: center; gap: 6px; font-size: .78rem; color: var(--t3); margin-bottom: 1.5rem; }
        .dcp-bc a { color: var(--t3); text-decoration: none; transition: color .15s; }
        .dcp-bc a:hover { color: var(--g7); }
        .dcp-bc-sep { color: var(--bd); }

        .dcp-hero {
          display: flex; align-items: flex-start; gap: 1rem;
          padding-bottom: 1.75rem; border-bottom: 1px solid var(--bd);
          margin-bottom: 2rem;
        }
        .dcp-ic {
          width: 56px; height: 56px; border-radius: 14px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center; font-size: 1.6rem;
        }
        .dcp-h1 { font-size: 1.75rem; font-weight: 800; color: var(--t1); margin-bottom: .4rem; }
        .dcp-desc { font-size: .92rem; color: var(--t3); line-height: 1.6; }
        .dcp-count { font-size: .76rem; font-weight: 600; color: var(--g7); margin-top: .5rem; }

        .dcp-grid { display: flex; flex-direction: column; gap: .75rem; }
        .dcp-art {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1.15rem 1.25rem; border: 1px solid var(--bd); border-radius: 10px;
          text-decoration: none; background: #fff;
          transition: border-color .18s, box-shadow .18s, transform .18s;
        }
        .dcp-art:hover {
          border-color: var(--g200);
          box-shadow: 0 2px 12px rgba(0,20,10,.07);
          transform: translateX(3px);
        }
        .dcp-art-left { flex: 1; min-width: 0; }
        .dcp-art-title { font-size: .95rem; font-weight: 700; color: var(--t1); margin-bottom: .25rem; }
        .dcp-art-desc { font-size: .82rem; color: var(--t3); line-height: 1.5; }
        .dcp-art-meta { display: flex; gap: .6rem; flex-wrap: wrap; margin-top: .55rem; }
        .dcp-art-pill {
          font-size: .7rem; font-weight: 600; color: var(--t2);
          background: var(--g50); border: 1px solid var(--bd);
          border-radius: 999px; padding: 2px 8px;
        }
        .dcp-art-pill-img {
          background: var(--g100); border-color: var(--g200); color: var(--g7);
        }
        .dcp-art-arrow { color: var(--t3); flex-shrink: 0; margin-left: 1rem; }
      `}</style>

      {/* Breadcrumb */}
      <nav className="dcp-bc">
        <Link href="/docs">Help Center</Link>
        <span className="dcp-bc-sep">›</span>
        <span>{cat.title}</span>
      </nav>

      {/* Hero */}
      <div className="dcp-hero">
        <div className="dcp-ic" style={{ background: cat.bgHex }}>
          {cat.icon}
        </div>
        <div>
          <h1 className="dcp-h1">{cat.title}</h1>
          <p className="dcp-desc">{cat.description}</p>
          <p className="dcp-count">{cat.articles.length} guides in this collection</p>
        </div>
      </div>

      {/* Article list */}
      <div className="dcp-grid">
        {cat.articles.map((art) => {
          const readMins = estimateReadMins(art);
          const hasImage = art.sections.some((s) => Boolean(s.image));
          const stepCount = art.sections.reduce((acc, s) => acc + (s.steps?.length ?? 0), 0);
          return (
            <Link key={art.slug} href={`/docs/${cat.slug}/${art.slug}`} className="dcp-art">
              <div className="dcp-art-left">
                <div className="dcp-art-title">{art.title}</div>
                <div className="dcp-art-desc">{art.description}</div>
                <div className="dcp-art-meta">
                  <span className="dcp-art-pill">~{readMins} min read</span>
                  {stepCount > 0 && <span className="dcp-art-pill">{stepCount} steps</span>}
                  {hasImage && (
                    <span className="dcp-art-pill dcp-art-pill-img">With screenshot</span>
                  )}
                </div>
              </div>
              <svg
                className="dcp-art-arrow"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
