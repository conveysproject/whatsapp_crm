import Link from "next/link";
import type { JSX } from "react";
import type { Metadata } from "next";
import { registry } from "../../../lib/docs/registry";
import { webSiteSchema } from "../../../lib/docs/structured-data";

const BASE = "https://wbmsg.com";

export const metadata: Metadata = {
  title: "Help Center",
  description:
    "Learn how to set up and use WBMSG — your WhatsApp CRM. Guides for inbox, contacts, campaigns, automation, analytics, and more.",
  alternates: { canonical: `${BASE}/docs` },
  openGraph: {
    title: "Help Center",
    description:
      "Complete documentation for WBMSG — the WhatsApp-first CRM. Covers inbox, contacts, campaigns, automation, analytics, and more.",
    url: `${BASE}/docs`,
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "WBMSG Help Center" }],
  },
};

const QUICK_START = [
  {
    href: "/docs/getting-started/what-is-wbmsg",
    badge: "Overview",
    title: "What is WBMSG?",
    desc: "How the shared inbox, CRM pipelines, and 0% Meta markup billing work.",
  },
  {
    href: "/docs/getting-started/connect-whatsapp",
    badge: "5-Min Setup",
    title: "Connect Your WhatsApp Account",
    desc: "Authorize your WABA and verify your number via Meta Embedded Signup.",
  },
  {
    href: "/docs/campaigns/create-campaign",
    badge: "Outreach",
    title: "Launch a Broadcast Campaign",
    desc: "Send segmented template broadcasts with interval pacing and analytics.",
  },
  {
    href: "/docs/messages/message-gaps",
    badge: "Deliverability",
    title: "Recover Message Gaps",
    desc: "Audit Meta delivery receipts and re-queue any missed inbound threads.",
  },
] as const;

export default function DocsHomePage(): JSX.Element {
  const schema = webSiteSchema();
  const totalArticles = registry.reduce((sum, cat) => sum + cat.articles.length, 0);

  return (
    <div className="dhp">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <style>{`
        .dhp-hero {
          text-align: center; padding: 2.25rem 0 2rem;
          border-bottom: 1px solid var(--bd); margin-bottom: 2rem;
        }
        .dhp-badge {
          display: inline-flex; align-items: center; gap: 6px;
          font-size: .72rem; font-weight: 700; letter-spacing: .04em;
          text-transform: uppercase; padding: 4px 12px; border-radius: 999px;
          background: var(--g100); color: var(--g7); border: 1px solid var(--g200);
          margin-bottom: 1rem;
        }
        .dhp-h1 {
          font-size: clamp(1.8rem, 4vw, 2.55rem); font-weight: 800;
          line-height: 1.1; letter-spacing: -.02em; color: var(--t1);
          margin-bottom: .75rem;
        }
        .dhp-sub {
          font-size: 1rem; color: var(--t3); max-width: 520px; margin: 0 auto 1.25rem;
          line-height: 1.6;
        }
        .dhp-stat { font-size: .82rem; color: var(--t3); }
        .dhp-stat strong { color: var(--t2); font-weight: 700; }

        /* QUICK START STRIP */
        .dhp-qs-wrap { margin-bottom: 2.5rem; }
        .dhp-sec-label {
          font-size: .72rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: .07em; color: var(--g7); margin-bottom: .85rem;
        }
        .dhp-qs-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: .85rem;
        }
        .dhp-qs-card {
          display: flex; flex-direction: column; text-decoration: none;
          border: 1px solid var(--g200); background: var(--g50);
          border-radius: 11px; padding: 1.05rem; transition: border-color .16s, transform .16s;
        }
        .dhp-qs-card:hover { border-color: var(--g); transform: translateY(-2px); background: #fff; }
        .dhp-qs-badge {
          align-self: flex-start; font-size: .66rem; font-weight: 700;
          text-transform: uppercase; letter-spacing: .04em;
          padding: 2px 8px; border-radius: 999px;
          background: #fff; color: var(--g7); border: 1px solid var(--g200);
          margin-bottom: .55rem;
        }
        .dhp-qs-title { font-size: .9rem; font-weight: 700; color: var(--t1); margin-bottom: .3rem; }
        .dhp-qs-desc { font-size: .78rem; color: var(--t2); line-height: 1.5; }

        /* CATEGORY GRID */
        .dhp-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 1rem;
        }
        .dhp-card {
          display: flex; flex-direction: column; text-decoration: none;
          border: 1px solid var(--bd); border-radius: 12px; padding: 1.35rem;
          transition: border-color .18s, box-shadow .18s, transform .18s;
          background: #fff;
        }
        .dhp-card:hover {
          border-color: var(--g200);
          box-shadow: 0 4px 20px rgba(0,20,10,.08);
          transform: translateY(-2px);
        }
        .dhp-card-head { display: flex; align-items: center; gap: 10px; margin-bottom: .8rem; }
        .dhp-card-ic {
          width: 42px; height: 42px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          font-size: 1.25rem; flex-shrink: 0;
        }
        .dhp-card-title { font-size: .96rem; font-weight: 700; color: var(--t1); }
        .dhp-card-count { font-size: .72rem; color: var(--t3); margin-top: 1px; }
        .dhp-card-desc { font-size: .81rem; color: var(--t3); line-height: 1.55; margin-bottom: .95rem; }
        .dhp-card-arts {
          list-style: none; display: flex; flex-direction: column; gap: 5px;
          margin-top: auto;
        }
        .dhp-card-art {
          font-size: .78rem; color: var(--t2); display: flex; align-items: center; gap: 6px;
        }
        .dhp-card-art::before {
          content: ''; width: 4px; height: 4px; border-radius: 50%;
          background: var(--g); flex-shrink: 0;
        }
        .dhp-card-more { font-size: .75rem; font-weight: 600; color: var(--g7); margin-top: 8px; }

        /* DEVELOPER API SPOTLIGHT */
        .dhp-dev {
          margin-top: 2rem; padding: 1.35rem 1.45rem; border-radius: 12px;
          background: #F0FDFA; border: 1px solid #99F6E4;
          display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;
        }
        .dhp-dev-badge {
          display: inline-block; font-size: .66rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: .05em; padding: 2px 8px; border-radius: 999px;
          background: #CCFBF1; color: #0F766E; margin-bottom: .4rem;
        }
        .dhp-dev-t { font-size: 1rem; font-weight: 700; color: var(--t1); }
        .dhp-dev-s { font-size: .82rem; color: var(--t2); margin-top: 2px; max-width: 560px; }
        .dhp-dev-links { display: flex; flex-wrap: wrap; gap: .45rem; }
        .dhp-dev-link {
          font-size: .78rem; font-weight: 600; color: #0F766E; text-decoration: none;
          padding: 6px 11px; border-radius: 8px; background: #fff; border: 1px solid #99F6E4;
          transition: border-color .15s, background .15s;
        }
        .dhp-dev-link:hover { border-color: #0F766E; background: #CCFBF1; }

        /* SUPPORT STRIP */
        .dhp-support {
          margin-top: 2.5rem; padding: 1.35rem 1.5rem; border-radius: 12px;
          background: var(--g9); color: #fff;
          display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;
        }
        .dhp-sup-t { font-size: 1rem; font-weight: 700; color: #fff; }
        .dhp-sup-s { font-size: .82rem; color: rgba(255,255,255,.74); margin-top: 2px; }
        .dhp-sup-acts { display: flex; gap: .6rem; flex-wrap: wrap; }
        .dhp-sup-btn {
          padding: 8px 15px; border-radius: 8px; background: var(--g);
          color: #fff; font-size: .82rem; font-weight: 700; text-decoration: none;
        }
        .dhp-sup-btn:hover { background: var(--g7); }
        .dhp-sup-link {
          padding: 8px 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,.22);
          color: #fff; font-size: .82rem; font-weight: 600; text-decoration: none;
        }
        .dhp-sup-link:hover { background: rgba(255,255,255,.08); }
      `}</style>

      {/* Hero */}
      <div className="dhp-hero">
        <div className="dhp-badge">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
          </svg>
          Help Center
        </div>
        <h1 className="dhp-h1">How can we help you?</h1>
        <p className="dhp-sub">
          Everything you need to set up and get the most out of WBMSG — from connecting WhatsApp to
          running AI-powered campaigns. Press <strong>Ctrl K</strong> or <strong>/</strong> anytime to search.
        </p>
        <p className="dhp-stat">
          <strong>{registry.length} categories</strong> · <strong>{totalArticles} guides</strong>
        </p>
      </div>

      {/* Quick Start */}
      <section className="dhp-qs-wrap" aria-label="Start here">
        <div className="dhp-sec-label">Start Here · Popular Guides</div>
        <div className="dhp-qs-grid">
          {QUICK_START.map((item) => (
            <Link key={item.href} href={item.href} className="dhp-qs-card">
              <span className="dhp-qs-badge">{item.badge}</span>
              <div className="dhp-qs-title">{item.title}</div>
              <p className="dhp-qs-desc">{item.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Category grid */}
      <div className="dhp-sec-label">Browse by Category</div>
      <div className="dhp-grid">
        {registry.map((cat) => (
          <Link key={cat.slug} href={`/docs/${cat.slug}`} className="dhp-card">
            <div className="dhp-card-head">
              <div className="dhp-card-ic" style={{ background: cat.bgHex }}>
                {cat.icon}
              </div>
              <div>
                <div className="dhp-card-title">{cat.title}</div>
                <div className="dhp-card-count">{cat.articles.length} articles</div>
              </div>
            </div>
            <p className="dhp-card-desc">{cat.description}</p>
            <ul className="dhp-card-arts">
              {cat.articles.slice(0, 4).map((art) => (
                <li key={art.slug} className="dhp-card-art">
                  {art.title}
                </li>
              ))}
            </ul>
            {cat.articles.length > 4 && (
              <p className="dhp-card-more">View all {cat.articles.length} guides →</p>
            )}
          </Link>
        ))}
      </div>

      {/* Developer API Spotlight */}
      <section className="dhp-dev" aria-label="Developer REST API">
        <div>
          <span className="dhp-dev-badge">Client REST API</span>
          <div className="dhp-dev-t">Integrating WBMSG with your backend?</div>
          <p className="dhp-dev-s">
            Send WhatsApp messages, submit Meta templates, and verify signed delivery webhooks with
            our REST API.
          </p>
        </div>
        <div className="dhp-dev-links">
          <Link href="/docs/developer-api/authentication-and-setup" className="dhp-dev-link">
            Auth & Setup →
          </Link>
          <Link href="/docs/developer-api/send-and-list-messages" className="dhp-dev-link">
            Send Messages →
          </Link>
          <Link href="/docs/developer-api/manage-templates-api" className="dhp-dev-link">
            Templates API →
          </Link>
          <Link href="/docs/developer-api/webhooks-and-callbacks" className="dhp-dev-link">
            Webhooks →
          </Link>
          <Link href="/docs/developer-api/errors-and-analytics" className="dhp-dev-link">
            Errors & Usage →
          </Link>
        </div>
      </section>

      {/* Support Strip */}
      <div className="dhp-support">
        <div>
          <div className="dhp-sup-t">Need help setting up your WhatsApp Business API?</div>
          <div className="dhp-sup-s">
            Get 500 free messages every month or contact our team for onboarding assistance.
          </div>
        </div>
        <div className="dhp-sup-acts">
          <Link href="/sign-up" className="dhp-sup-btn">Start Free →</Link>
          <Link href="/contact" className="dhp-sup-link">Contact Support</Link>
        </div>
      </div>
    </div>
  );
}
