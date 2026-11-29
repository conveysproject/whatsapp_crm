import Link from "next/link";
import type { ReactNode, JSX } from "react";
import { MarketingHeader, MarketingFooter } from "@/components/public/MarketingChrome";
import { registry } from "../../../lib/docs/registry";

export default function DocsLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="dl-root">
      <style>{`
        :root {
          --g: #0BBF77; --g7: #089058; --g9: #08452E;
          --g50: #F0FBF6; --g100: #D9F5EB; --g200: #B0E8D0;
          --t1: #0C1A10; --t2: #374D3E; --t3: #5A7566;
          --bd: #E0EBE5;
          --sh: 0 1px 4px rgba(0,20,10,.06),0 1px 2px rgba(0,20,10,.04);
        }
        *, *::before, *::after { box-sizing: border-box; }
        body { font-family: system-ui, -apple-system, sans-serif; color: var(--t1); background: #fff; }

        .dl-root { min-height: 100vh; display: flex; flex-direction: column; background: #fff; }

        /* BODY: main first in DOM for SEO clarity, visual sidebar on the left at desktop */
        .dl-body {
          flex: 1; display: grid; grid-template-columns: minmax(0, 1fr);
          max-width: 1280px; width: 100%; margin: 0 auto;
          padding: 0 1rem;
        }
        .dm {
          min-width: 0; padding: 1.75rem 0 3rem;
        }
        .ds {
          padding: 1.5rem 0 2.5rem;
          border-top: 1px solid var(--bd);
        }
        .ds-label {
          font-size: .7rem; font-weight: 700; letter-spacing: .08em;
          text-transform: uppercase; color: var(--t3);
          padding: 0 8px; margin-bottom: .6rem;
        }
        .ds-cats { display: flex; flex-direction: column; gap: 3px; }
        .ds-cat {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 8px 10px; border-radius: 8px;
          font-size: .84rem; font-weight: 600; color: var(--t2);
          text-decoration: none; transition: all .15s;
        }
        .ds-cat:hover { background: var(--g50); color: var(--t1); }
        .ds-cat-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .ds-cat-ic { font-size: .95rem; flex-shrink: 0; }
        .ds-cat-count { font-size: .72rem; font-weight: 500; color: var(--t3); }

        @media (min-width: 769px) {
          .dl-body {
            grid-template-columns: 256px minmax(0, 1fr);
            gap: 0;
            padding: 0 1.5rem;
          }
          .dm {
            grid-column: 2; grid-row: 1;
            padding: 2.25rem 0 3.5rem 2.75rem;
            border-left: 1px solid var(--bd);
          }
          .ds {
            grid-column: 1; grid-row: 1;
            border-top: none;
            padding: 2.25rem 1.25rem 2.5rem 0;
            position: sticky; top: 68px; align-self: start;
            max-height: calc(100vh - 68px); overflow-y: auto;
          }
        }
      `}</style>

      <MarketingHeader />

      {/* Main comes BEFORE sidebar in DOM source order */}
      <div className="dl-body">
        <main id="main-content" className="dm">
          {children}
        </main>

        <aside className="ds" aria-label="Documentation categories">
          <div className="ds-label">Documentation</div>
          <nav className="ds-cats" aria-label="Help Center sections">
            <Link href="/docs" className="ds-cat">
              <span className="ds-cat-left">
                <span className="ds-cat-ic" aria-hidden="true">🏠</span>
                <span>All Categories</span>
              </span>
            </Link>
            {registry.map((cat) => (
              <Link key={cat.slug} href={`/docs/${cat.slug}`} className="ds-cat">
                <span className="ds-cat-left">
                  <span className="ds-cat-ic" aria-hidden="true">{cat.icon}</span>
                  <span>{cat.title}</span>
                </span>
                <span className="ds-cat-count">{cat.articles.length}</span>
              </Link>
            ))}
          </nav>
        </aside>
      </div>

      <MarketingFooter />
    </div>
  );
}
