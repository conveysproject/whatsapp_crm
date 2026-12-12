import Link from "next/link";
import { notFound } from "next/navigation";
import type { JSX } from "react";
import type { Metadata } from "next";
import { registry } from "../../../../../lib/docs/registry";
import { articleSchema, breadcrumbSchema, faqPageSchema, howToSchema } from "../../../../../lib/docs/structured-data";
import { DocsImageLightbox } from "@/components/docs/DocsImageLightbox";
import { DocsCodeBlock } from "@/components/docs/DocsCodeBlock";
import type { DocArticle } from "../../../../../lib/docs/types";

const BASE = "https://wbmsg.com";

interface Props {
  params: Promise<{ category: string; slug: string }>;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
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

export async function generateStaticParams(): Promise<{ category: string; slug: string }[]> {
  return registry.flatMap((cat) =>
    cat.articles.map((art) => ({ category: cat.slug, slug: art.slug })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  const cat = registry.find((c) => c.slug === category);
  const art = cat?.articles.find((a) => a.slug === slug);
  if (!art) return {};
  return {
    title: `${art.title} — ${cat?.title ?? "Help Center"}`,
    description: art.description,
    alternates: { canonical: `${BASE}/docs/${category}/${slug}` },
    openGraph: {
      title: `${art.title} — ${cat?.title ?? "Help Center"}`,
      description: art.description,
      url: `${BASE}/docs/${category}/${slug}`,
      type: "article",
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: `${art.title} — WBMSG Help Center` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${art.title} — ${cat?.title ?? "Help Center"}`,
      description: art.description,
      images: ["/og-image.png"],
    },
  };
}

export default async function ArticlePage({ params }: Props): Promise<JSX.Element> {
  const { category, slug } = await params;
  const cat = registry.find((c) => c.slug === category);
  if (!cat) notFound();
  const artIndex = cat.articles.findIndex((a) => a.slug === slug);
  if (artIndex === -1) notFound();
  const art = cat.articles[artIndex]!;
  const prev = artIndex > 0 ? cat.articles[artIndex - 1] : null;
  const next = artIndex < cat.articles.length - 1 ? cat.articles[artIndex + 1] : null;

  const crossCategoryLinks = registry
    .filter((c) => c.slug !== cat.slug && c.articles[0])
    .slice(0, 4)
    .map((c) => ({
      href: `/docs/${c.slug}/${c.articles[0]!.slug}`,
      label: `${c.title}: ${c.articles[0]!.title}`,
    }));

  const schemas = [
    articleSchema(art, cat),
    breadcrumbSchema(cat, art),
    howToSchema(art),
    art.faqs?.length ? faqPageSchema(art.faqs) : null,
  ].filter(Boolean);

  const readMins = estimateReadMins(art);
  const tocItems = art.sections
    .filter((s): s is typeof s & { heading: string } => Boolean(s.heading))
    .map((s) => ({
      heading: s.heading,
      id: slugifyHeading(s.heading),
    }));

  return (
    <article className="dap">
      {schemas.map((s, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
        />
      ))}
      <style>{`
        .dap-bc { display: flex; align-items: center; gap: 6px; font-size: .78rem; color: var(--t3); margin-bottom: 1.5rem; flex-wrap: wrap; }
        .dap-bc a { color: var(--t3); text-decoration: none; transition: color .15s; }
        .dap-bc a:hover { color: var(--g7); }
        .dap-bc-sep { color: var(--bd); }

        .dap-header { margin-bottom: 2rem; padding-bottom: 1.5rem; border-bottom: 1px solid var(--bd); }
        .dap-meta-row { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; margin-bottom: .75rem; }
        .dap-cat-badge {
          display: inline-flex; align-items: center; gap: 5px;
          font-size: .72rem; font-weight: 700; padding: 3px 10px; border-radius: 999px;
          text-decoration: none;
        }
        .dap-read-time {
          font-size: .72rem; font-weight: 600; color: var(--t3);
          background: var(--g50); border: 1px solid var(--bd);
          border-radius: 999px; padding: 3px 10px;
        }
        .dap-h1 { font-size: 1.95rem; font-weight: 800; line-height: 1.15; letter-spacing: -.02em; color: var(--t1); margin-bottom: .6rem; }
        .dap-desc { font-size: .96rem; color: var(--t3); line-height: 1.65; max-width: 720px; }

        .dap-layout { display: grid; grid-template-columns: minmax(0, 720px); gap: 2.5rem; align-items: start; }
        .dap-body { min-width: 0; }

        .dap-toc {
          display: none; position: sticky; top: 88px;
          padding-left: 1.25rem; border-left: 1px solid var(--bd);
        }
        .dap-toc-label {
          font-size: .68rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: .07em; color: var(--t3); margin-bottom: .65rem;
        }
        .dap-toc-list { list-style: none; display: flex; flex-direction: column; gap: .45rem; }
        .dap-toc-link {
          display: block; font-size: .79rem; color: var(--t3); text-decoration: none;
          line-height: 1.4; transition: color .14s;
        }
        .dap-toc-link:hover { color: var(--g7); }

        @media (min-width: 1120px) {
          .dap-layout-with-toc { grid-template-columns: minmax(0, 720px) 200px; }
          .dap-toc { display: block; }
        }

        .dap-section { margin-bottom: 2.25rem; }
        .dap-section-h {
          font-size: 1.18rem; font-weight: 700; color: var(--t1);
          margin-bottom: .9rem; padding-bottom: .5rem; border-bottom: 1px solid var(--bd);
          scroll-margin-top: 84px;
        }
        .dap-p { font-size: .92rem; color: var(--t2); line-height: 1.75; margin-bottom: .75rem; }
        .dap-p:last-child { margin-bottom: 0; }

        .dap-steps { counter-reset: step; list-style: none; display: flex; flex-direction: column; gap: .75rem; margin-top: .5rem; }
        .dap-step {
          counter-increment: step;
          display: flex; gap: 12px; align-items: flex-start;
          padding: .9rem 1rem; background: var(--g50);
          border: 1px solid var(--g100); border-radius: 9px;
        }
        .dap-step-num {
          width: 24px; height: 24px; border-radius: 50%; flex-shrink: 0;
          background: var(--g); color: #fff; font-size: .72rem; font-weight: 800;
          display: flex; align-items: center; justify-content: center;
        }
        .dap-step-num::before { content: counter(step); }
        .dap-step-text { font-size: .88rem; color: var(--t2); line-height: 1.6; }

        .dap-tip {
          display: flex; gap: 10px; padding: .9rem 1rem;
          background: #ECFDF5; border: 1px solid #A7F3D0;
          border-radius: 9px; margin-top: .75rem;
        }
        .dap-tip-ic { font-size: 1rem; flex-shrink: 0; margin-top: 1px; }
        .dap-tip-text { font-size: .85rem; color: #065F46; line-height: 1.6; }

        .dap-warning {
          display: flex; gap: 10px; padding: .9rem 1rem;
          background: #FFFBEB; border: 1px solid #FDE68A;
          border-radius: 9px; margin-top: .75rem;
        }
        .dap-warning-ic { font-size: 1rem; flex-shrink: 0; margin-top: 1px; }
        .dap-warning-text { font-size: .85rem; color: #92400E; line-height: 1.6; }

        .dap-note {
          display: flex; gap: 10px; padding: .9rem 1rem;
          background: #EFF6FF; border: 1px solid #BFDBFE;
          border-radius: 9px; margin-top: .75rem;
        }
        .dap-note-ic { font-size: 1rem; flex-shrink: 0; margin-top: 1px; }
        .dap-note-text { font-size: .85rem; color: #1E40AF; line-height: 1.6; }

        .dap-endpoints { display: flex; flex-direction: column; gap: .55rem; margin-top: .75rem; }
        .dap-ep {
          display: flex; flex-wrap: wrap; align-items: center; gap: .6rem;
          padding: .7rem .9rem; border: 1px solid var(--bd); border-radius: 9px;
          background: var(--g50);
        }
        .dap-method {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: .7rem; font-weight: 800; letter-spacing: .04em;
          padding: 3px 8px; border-radius: 6px; text-transform: uppercase; flex-shrink: 0;
        }
        .dap-method-get { background: #D1FAE5; color: #065F46; }
        .dap-method-post { background: #DBEAFE; color: #1E40AF; }
        .dap-method-put, .dap-method-patch { background: #FEF3C7; color: #92400E; }
        .dap-method-delete { background: #FEE2E2; color: #991B1B; }
        .dap-ep-path {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: .8rem; font-weight: 600; color: var(--t1); word-break: break-all;
        }
        .dap-ep-sum { font-size: .8rem; color: var(--t3); margin-left: auto; }

        .dap-table-wrap {
          margin-top: .85rem; overflow-x: auto; border: 1px solid var(--bd);
          border-radius: 10px; background: #fff;
        }
        .dap-table { width: 100%; border-collapse: collapse; text-align: left; font-size: .83rem; }
        .dap-table th {
          background: var(--g50); color: var(--t2); font-size: .72rem;
          font-weight: 700; text-transform: uppercase; letter-spacing: .05em;
          padding: .65rem .85rem; border-bottom: 1px solid var(--bd);
        }
        .dap-table td {
          padding: .68rem .85rem; border-bottom: 1px solid var(--bd);
          color: var(--t2); vertical-align: top; line-height: 1.55;
        }
        .dap-table tr:last-child td { border-bottom: none; }
        .dap-field-name {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: .8rem; font-weight: 700; color: var(--t1); white-space: nowrap;
        }
        .dap-field-type {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: .75rem; color: var(--g7); white-space: nowrap;
        }
        .dap-req {
          display: inline-block; margin-left: 6px; font-size: .64rem; font-weight: 700;
          padding: 1px 6px; border-radius: 999px; background: #FEE2E2; color: #991B1B;
          font-family: var(--font-dm), system-ui, sans-serif;
        }
        .dap-opt {
          display: inline-block; margin-left: 6px; font-size: .64rem; font-weight: 600;
          padding: 1px 6px; border-radius: 999px; background: var(--g50); color: var(--t3);
          border: 1px solid var(--bd);
          font-family: var(--font-dm), system-ui, sans-serif;
        }

        .dcb-wrap {
          margin-top: .85rem; border-radius: 10px; overflow: hidden;
          border: 1px solid #1E293B; background: #0F172A; color: #E2E8F0;
        }
        .dcb-head {
          display: flex; align-items: center; justify-content: space-between; gap: .75rem;
          padding: .5rem .85rem; background: #1E293B; border-bottom: 1px solid #334155;
        }
        .dcb-meta { display: flex; align-items: center; gap: .55rem; min-width: 0; }
        .dcb-lang {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: .68rem; font-weight: 700; text-transform: uppercase;
          color: #34D399; background: rgba(16, 185, 129, .14);
          padding: 2px 7px; border-radius: 5px; flex-shrink: 0;
        }
        .dcb-title {
          font-size: .76rem; font-weight: 600; color: #CBD5E1;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .dcb-copy {
          font-size: .72rem; font-weight: 600; color: #E2E8F0;
          background: rgba(255, 255, 255, .08); border: 1px solid rgba(255, 255, 255, .16);
          border-radius: 6px; padding: 3px 9px; cursor: pointer; flex-shrink: 0;
          transition: background .15s, border-color .15s;
        }
        .dcb-copy:hover { background: rgba(255, 255, 255, .16); border-color: rgba(255, 255, 255, .3); }
        .dcb-pre {
          margin: 0; padding: .95rem 1rem; overflow-x: auto;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: .79rem; line-height: 1.6; color: #F1F5F9;
        }

        .dap-img-wrap { margin-top: 1rem; border-radius: 10px; overflow: hidden; border: 1px solid var(--bd); box-shadow: 0 2px 12px rgba(0,20,10,.06); }
        .dap-img-wrap img { width: 100%; height: auto; display: block; }
        .dap-img-caption { font-size: .76rem; color: var(--t3); text-align: center; padding: .5rem .75rem; background: var(--g50); border-top: 1px solid var(--bd); }

        .dap-nav {
          display: flex; gap: 1rem; margin-top: 3rem; padding-top: 2rem;
          border-top: 1px solid var(--bd);
        }
        .dap-nav-link {
          flex: 1; display: flex; flex-direction: column; gap: 3px;
          text-decoration: none; padding: 1rem; border: 1px solid var(--bd);
          border-radius: 9px; transition: border-color .15s, box-shadow .15s;
        }
        .dap-nav-link:hover { border-color: var(--g200); box-shadow: 0 2px 12px rgba(0,20,10,.07); }
        .dap-nav-dir { font-size: .72rem; font-weight: 600; color: var(--t3); }
        .dap-nav-title { font-size: .86rem; font-weight: 700; color: var(--t1); }
        .dap-nav-right { text-align: right; }
        .dap-nav-spacer { flex: 1; }

        .dap-related {
          margin-top: 2rem; padding: 1.25rem; background: var(--g50);
          border: 1px solid var(--bd); border-radius: 10px;
        }
        .dap-related-h { font-size: .85rem; font-weight: 700; color: var(--t1); margin-bottom: .75rem; }
        .dap-related-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: .5rem; }
        .dap-related-link {
          display: block; padding: .55rem .75rem; border-radius: 7px; background: #fff;
          border: 1px solid var(--bd); font-size: .8rem; font-weight: 600; color: var(--t2);
          text-decoration: none; transition: border-color .15s, color .15s;
        }
        .dap-related-link:hover { border-color: var(--g200); color: var(--g7); }
        .dap-faq { margin-top: 2.25rem; padding-top: 1.75rem; border-top: 1px solid var(--bd); }
        .dap-faq-h { font-size: 1.05rem; font-weight: 700; color: var(--t1); margin-bottom: .9rem; }
        .dap-faq-list { display: flex; flex-direction: column; gap: .6rem; }
        .dap-faq-item { border: 1px solid var(--bd); border-radius: 9px; padding: .85rem 1rem; background: #fff; }
        .dap-faq-q { font-size: .88rem; font-weight: 700; color: var(--t1); cursor: pointer; }
        .dap-faq-a { margin-top: .5rem; font-size: .84rem; color: var(--t2); line-height: 1.6; }

        .dap-cta {
          margin-top: 1.5rem; padding: 1.25rem 1.4rem; border-radius: 11px;
          background: var(--g9); color: #fff;
          display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;
        }
        .dap-cta-t { font-size: .92rem; font-weight: 700; color: #fff; }
        .dap-cta-s { font-size: .79rem; color: rgba(255,255,255,.74); margin-top: 2px; }
        .dap-cta-acts { display: flex; gap: .6rem; flex-wrap: wrap; }
        .dap-cta-btn {
          padding: 8px 14px; border-radius: 8px; background: var(--g);
          color: #fff; font-size: .8rem; font-weight: 700; text-decoration: none;
        }
        .dap-cta-link {
          padding: 8px 13px; border-radius: 8px; border: 1px solid rgba(255,255,255,.22);
          color: #fff; font-size: .8rem; font-weight: 600; text-decoration: none;
        }
      `}</style>

      {/* Breadcrumb */}
      <nav className="dap-bc">
        <Link href="/docs">Help Center</Link>
        <span className="dap-bc-sep">›</span>
        <Link href={`/docs/${cat.slug}`}>{cat.title}</Link>
        <span className="dap-bc-sep">›</span>
        <span>{art.title}</span>
      </nav>

      {/* Article header */}
      <div className="dap-header">
        <div className="dap-meta-row">
          <Link
            href={`/docs/${cat.slug}`}
            className="dap-cat-badge"
            style={{ background: cat.bgHex, color: cat.colorHex }}
          >
            {cat.icon} {cat.title}
          </Link>
          <span className="dap-read-time">~{readMins} min read</span>
        </div>
        <h1 className="dap-h1">{art.title}</h1>
        <p className="dap-desc">{art.description}</p>
      </div>

      {/* Article body + sticky right TOC */}
      <div className={`dap-layout ${tocItems.length >= 2 ? "dap-layout-with-toc" : ""}`}>
        <div className="dap-body">
          {art.sections.map((sec, i) => (
            <div key={i} className="dap-section">
              {sec.heading && (
                <h2 id={slugifyHeading(sec.heading)} className="dap-section-h">
                  {sec.heading}
                </h2>
              )}

              {sec.paragraphs?.map((p, j) => (
                <p key={j} className="dap-p">
                  {p}
                </p>
              ))}

              {sec.steps && sec.steps.length > 0 && (
                <ol className="dap-steps">
                  {sec.steps.map((step, j) => (
                    <li key={j} className="dap-step">
                      <div className="dap-step-num" />
                      <span className="dap-step-text">{step}</span>
                    </li>
                  ))}
                </ol>
              )}

              {sec.endpoints && sec.endpoints.length > 0 && (
                <div className="dap-endpoints">
                  {sec.endpoints.map((ep, j) => (
                    <div key={j} className="dap-ep">
                      <span className={`dap-method dap-method-${ep.method.toLowerCase()}`}>
                        {ep.method}
                      </span>
                      <code className="dap-ep-path">{ep.path}</code>
                      {ep.summary && <span className="dap-ep-sum">{ep.summary}</span>}
                    </div>
                  ))}
                </div>
              )}

              {sec.fields && sec.fields.length > 0 && (
                <div className="dap-table-wrap">
                  <table className="dap-table">
                    <thead>
                      <tr>
                        <th>Field</th>
                        <th>Type</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sec.fields.map((f, j) => (
                        <tr key={j}>
                          <td>
                            <span className="dap-field-name">{f.name}</span>
                            {f.required !== undefined && (
                              <span className={f.required ? "dap-req" : "dap-opt"}>
                                {f.required ? "required" : "optional"}
                              </span>
                            )}
                          </td>
                          <td>
                            <span className="dap-field-type">{f.type}</span>
                          </td>
                          <td>{f.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {sec.codeBlocks && sec.codeBlocks.length > 0 &&
                sec.codeBlocks.map((cb, j) => (
                  <DocsCodeBlock
                    key={j}
                    title={cb.title}
                    language={cb.language}
                    code={cb.code}
                  />
                ))}

              {sec.image && (
                <DocsImageLightbox
                  src={sec.image.src}
                  alt={sec.image.alt}
                  caption={sec.image.caption}
                />
              )}

              {sec.tip && (
                <div className="dap-tip">
                  <span className="dap-tip-ic">💡</span>
                  <span className="dap-tip-text">{sec.tip}</span>
                </div>
              )}

              {sec.warning && (
                <div className="dap-warning">
                  <span className="dap-warning-ic">⚠️</span>
                  <span className="dap-warning-text">{sec.warning}</span>
                </div>
              )}

              {sec.note && (
                <div className="dap-note">
                  <span className="dap-note-ic">ℹ️</span>
                  <span className="dap-note-text">{sec.note}</span>
                </div>
              )}
            </div>
          ))}

          {/* Optional FAQ */}
          {art.faqs && art.faqs.length > 0 && (
            <section className="dap-faq" aria-label="Frequently Asked Questions">
              <h2 className="dap-faq-h">Frequently Asked Questions</h2>
              <div className="dap-faq-list">
                {art.faqs.map((faq) => (
                  <details key={faq.question} className="dap-faq-item">
                    <summary className="dap-faq-q">{faq.question}</summary>
                    <p className="dap-faq-a">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Prev / Next navigation */}
          <div className="dap-nav">
            {prev ? (
              <Link href={`/docs/${cat.slug}/${prev.slug}`} className="dap-nav-link">
                <span className="dap-nav-dir">← Previous</span>
                <span className="dap-nav-title">{prev.title}</span>
              </Link>
            ) : (
              <div className="dap-nav-spacer" />
            )}
            {next ? (
              <Link href={`/docs/${cat.slug}/${next.slug}`} className="dap-nav-link dap-nav-right">
                <span className="dap-nav-dir">Next →</span>
                <span className="dap-nav-title">{next.title}</span>
              </Link>
            ) : (
              <div className="dap-nav-spacer" />
            )}
          </div>

          {/* Related guides in same category + cross-category links */}
          {(cat.articles.length > 1 || crossCategoryLinks.length > 0) && (
            <section className="dap-related" aria-label={`More in ${cat.title}`}>
              {cat.articles.length > 1 && (
                <>
                  <h2 className="dap-related-h">More Guides in {cat.title}</h2>
                  <div className="dap-related-grid">
                    {cat.articles
                      .filter((sibling) => sibling.slug !== art.slug)
                      .map((sibling) => (
                        <Link
                          key={sibling.slug}
                          href={`/docs/${cat.slug}/${sibling.slug}`}
                          className="dap-related-link"
                        >
                          {sibling.title} →
                        </Link>
                      ))}
                  </div>
                </>
              )}
              {crossCategoryLinks.length > 0 && (
                <>
                  <h2 className="dap-related-h" style={{ marginTop: cat.articles.length > 1 ? "1.1rem" : 0 }}>
                    Explore Other Topics
                  </h2>
                  <div className="dap-related-grid">
                    {crossCategoryLinks.map((item) => (
                      <Link key={item.href} href={item.href} className="dap-related-link">
                        {item.label} →
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {/* Support CTA */}
          <div className="dap-cta">
            <div>
              <div className="dap-cta-t">Still need help with {cat.title}?</div>
              <div className="dap-cta-s">
                Start free with 500 monthly messages or message our team directly.
              </div>
            </div>
            <div className="dap-cta-acts">
              <Link href="/sign-up" className="dap-cta-btn">Start Free →</Link>
              <Link href="/contact" className="dap-cta-link">Contact Support</Link>
            </div>
          </div>
        </div>

        {tocItems.length >= 2 && (
          <aside className="dap-toc" aria-label="On this page">
            <div className="dap-toc-label">On This Page</div>
            <ul className="dap-toc-list">
              {tocItems.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="dap-toc-link">
                    {item.heading}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </article>
  );
}
