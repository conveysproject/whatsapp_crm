import Link from "next/link";
import Image from "next/image";
import type { ReactNode, JSX } from "react";
import { registry } from "../../../lib/docs/registry";

export default function DocsLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="dl-root">
      <style>{`
        :root {
          --g: #0BBF77; --g7: #089058; --g9: #08452E;
          --g50: #F0FBF6; --g100: #D9F5EB; --g200: #B0E8D0;
          --t1: #0C1A10; --t2: #374D3E; --t3: #738A7B;
          --bd: #E0EBE5;
          --sh: 0 1px 4px rgba(0,20,10,.06),0 1px 2px rgba(0,20,10,.04);
        }
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: system-ui, -apple-system, sans-serif; color: var(--t1); background: #fff; }

        .dl-root { min-height: 100vh; display: flex; flex-direction: column; }

        /* HEADER */
        .dh {
          position: sticky; top: 0; z-index: 50; height: 60px;
          background: rgba(255,255,255,.96); backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--bd);
          display: flex; align-items: center;
        }
        .dh-in {
          width: 100%; max-width: 1320px; margin: 0 auto; padding: 0 1.5rem;
          display: flex; align-items: center; gap: 1.5rem;
        }
        .dh-logo { display: flex; align-items: center; gap: 8px; text-decoration: none; flex-shrink: 0; }
        .dh-logo-sep { width: 1px; height: 20px; background: var(--bd); }
        .dh-logo-label { font-size: .8rem; font-weight: 600; color: var(--t3); }
        .dh-right { margin-left: auto; display: flex; align-items: center; gap: 10px; }
        .dh-signin {
          font-size: .8rem; font-weight: 600; color: var(--t2);
          text-decoration: none; padding: 7px 16px;
          border: 1px solid var(--bd); border-radius: 7px;
          transition: all .15s;
        }
        .dh-signin:hover { border-color: var(--g200); color: var(--t1); }
        .dh-cta {
          font-size: .8rem; font-weight: 700; color: #fff;
          background: var(--g); text-decoration: none;
          padding: 8px 16px; border-radius: 7px; transition: background .15s;
        }
        .dh-cta:hover { background: var(--g7); }

        /* BODY: main first in DOM source order, visual sidebar on left at desktop */
        .dl-body {
          flex: 1; display: grid; grid-template-columns: 240px minmax(0, 1fr);
          max-width: 1320px; width: 100%; margin: 0 auto;
          padding: 0 1.5rem;
        }

        /* SIDEBAR */
        .ds {
          grid-column: 1; grid-row: 1;
          padding: 2rem 1rem 2rem 0;
          position: sticky; top: 60px; max-height: calc(100vh - 60px);
          overflow-y: auto;
        }
        .ds-section { margin-bottom: 1.5rem; }
        .ds-label {
          font-size: .67rem; font-weight: 700; letter-spacing: .08em;
          text-transform: uppercase; color: var(--t3);
          padding: 0 8px; margin-bottom: .5rem;
        }
        .ds-cat {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 7px 8px; border-radius: 7px; margin-bottom: 2px;
          font-size: .82rem; font-weight: 600; color: var(--t2);
          text-decoration: none; transition: all .15s;
        }
        .ds-cat:hover { background: var(--g50); color: var(--t1); }
        .ds-cat-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .ds-cat-ic { font-size: .95rem; }
        .ds-cat-count { font-size: .72rem; font-weight: 500; color: var(--t3); }

        /* MAIN */
        .dm {
          grid-column: 2; grid-row: 1;
          min-width: 0; padding: 2rem 0 2rem 2.5rem;
          border-left: 1px solid var(--bd);
        }

        /* FOOTER */
        .df {
          border-top: 1px solid var(--bd); padding: 1.5rem;
          text-align: center; font-size: .75rem; color: var(--t3);
        }
        .df a { color: var(--g7); text-decoration: none; }
        .df a:hover { text-decoration: underline; }

        @media (max-width: 768px) {
          .dl-body { grid-template-columns: minmax(0, 1fr); padding: 0 1rem; }
          .ds { display: none; }
          .dm { grid-column: 1; grid-row: 1; padding: 1.5rem 0; border-left: none; }
        }
      `}</style>

      {/* Header */}
      <header className="dh">
        <div className="dh-in">
          <Link href="/" className="dh-logo">
            <Image src="/wbmsg_logo.png" alt="WBMSG" width={120} height={34} style={{ height: "28px", width: "auto" }} />
          </Link>
          <div className="dh-logo-sep" />
          <span className="dh-logo-label">Help Center</span>

          <div className="dh-right">
            <Link href="/sign-in" className="dh-signin">Sign In</Link>
            <Link href="/sign-up" className="dh-cta">Start Free →</Link>
          </div>
        </div>
      </header>

      {/* Body (<main> first in DOM source order for crawlers) */}
      <div className="dl-body">
        <main id="main-content" className="dm">{children}</main>

        <aside className="ds" aria-label="Documentation categories">
          <div className="ds-section">
            <div className="ds-label">Documentation</div>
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
          </div>
        </aside>
      </div>

      <footer className="df">
        <p>© 2026 WBMSG · <Link href="/docs">Help Center</Link> · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/contact">Contact</Link> · <Link href="/sign-up">Start Free</Link></p>
      </footer>
    </div>
  );
}
