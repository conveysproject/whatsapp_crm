import Link from "next/link";
import Image from "next/image";
import type { ReactNode, JSX } from "react";
import { registry } from "../../../lib/docs/registry";
import { bricolage, dmSans } from "@/lib/fonts";
import { DocsSearchModal, type DocsSearchEntry } from "@/components/docs/DocsSearchModal";
import { DocsMobileNav, DocsSidebarNav, type DocsSidebarCategory } from "@/components/docs/DocsSidebarNav";

export default function DocsLayout({ children }: { children: ReactNode }): JSX.Element {
  const searchEntries: DocsSearchEntry[] = registry.flatMap((cat) =>
    cat.articles.map((art) => ({
      categoryTitle: cat.title,
      categorySlug: cat.slug,
      categoryIcon: cat.icon,
      articleTitle: art.title,
      articleSlug: art.slug,
      description: art.description,
      headings: art.sections.map((s) => s.heading ?? "").filter(Boolean),
    })),
  );

  const sidebarCategories: DocsSidebarCategory[] = registry.map((cat) => ({
    title: cat.title,
    slug: cat.slug,
    icon: cat.icon,
    articles: cat.articles.map((art) => ({ title: art.title, slug: art.slug })),
  }));

  return (
    <div className={`${bricolage.variable} ${dmSans.variable} dl-root`}>
      <style>{`
        .dl-root {
          --g: #0BBF77; --g7: #089058; --g9: #08452E;
          --g50: #F0FBF6; --g100: #D9F5EB; --g200: #B0E8D0;
          --t1: #0C1A10; --t2: #374D3E; --t3: #5A7566;
          --bd: #E0EBE5;
          --sh: 0 1px 4px rgba(0,20,10,.06),0 1px 2px rgba(0,20,10,.04);
          min-height: 100vh; display: flex; flex-direction: column;
          font-family: var(--font-dm), system-ui, -apple-system, sans-serif;
          color: var(--t1); background: #fff;
        }
        .dl-root h1, .dl-root h2, .dl-root h3, .dl-root .dhp-h1, .dl-root .dcp-h1, .dl-root .dap-h1 {
          font-family: var(--font-br), system-ui, sans-serif;
        }

        /* HEADER */
        .dh {
          position: sticky; top: 0; z-index: 50; height: 64px;
          background: rgba(255,255,255,.96); backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--bd);
          display: flex; align-items: center;
        }
        .dh-in {
          width: 100%; max-width: 1320px; margin: 0 auto; padding: 0 1.5rem;
          display: flex; align-items: center; gap: 1rem;
        }
        .dh-logo { display: flex; align-items: center; gap: 8px; text-decoration: none; flex-shrink: 0; }
        .dh-logo-sep { width: 1px; height: 20px; background: var(--bd); }
        .dh-logo-label { font-size: .8rem; font-weight: 600; color: var(--t3); text-decoration: none; white-space: nowrap; }
        .dh-logo-label:hover { color: var(--t1); }

        /* SEARCH BUTTON & MODAL */
        .dh-search-btn {
          flex: 1; max-width: 360px; margin-left: .5rem;
          display: flex; align-items: center; gap: 8px;
          border: 1px solid var(--bd); border-radius: 9px;
          padding: 7px 11px; font-size: .84rem; color: var(--t3);
          background: var(--g50); cursor: pointer; text-align: left;
          transition: border-color .15s, background .15s;
        }
        .dh-search-btn:hover { border-color: var(--g); background: #fff; color: var(--t2); }
        .dh-search-placeholder { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .dh-search-kbd {
          font-size: .68rem; font-weight: 600; color: var(--t3);
          background: #fff; border: 1px solid var(--bd);
          border-radius: 5px; padding: 1px 6px;
        }
        .dsm-overlay {
          position: fixed; inset: 0; z-index: 100;
          background: rgba(6, 27, 20, .52); backdrop-filter: blur(4px);
          display: flex; align-items: flex-start; justify-content: center;
          padding: 10vh 1rem 2rem;
        }
        .dsm-modal {
          width: 100%; max-width: 600px; background: #fff;
          border: 1px solid var(--bd); border-radius: 14px;
          box-shadow: 0 24px 60px rgba(0,20,10,.25); overflow: hidden;
        }
        .dsm-input-row {
          display: flex; align-items: center; gap: 10px;
          padding: .85rem 1rem; border-bottom: 1px solid var(--bd); color: var(--t3);
        }
        .dsm-input {
          flex: 1; border: none; outline: none; font-size: .95rem; color: var(--t1);
          background: transparent; font-family: inherit;
        }
        .dsm-esc {
          font-size: .7rem; font-weight: 600; color: var(--t3);
          border: 1px solid var(--bd); border-radius: 5px; padding: 2px 7px;
          background: var(--g50); cursor: pointer;
        }
        .dsm-list { max-height: 55vh; overflow-y: auto; padding: .5rem; }
        .dsm-label {
          font-size: .68rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: .06em; color: var(--t3); padding: .35rem .6rem;
        }
        .dsm-item {
          display: flex; align-items: flex-start; gap: 10px;
          padding: .65rem .7rem; border-radius: 9px; text-decoration: none;
          transition: background .12s;
        }
        .dsm-item-active, .dsm-item:hover { background: var(--g50); }
        .dsm-item-ic { font-size: 1rem; margin-top: 2px; flex-shrink: 0; }
        .dsm-item-body { display: flex; flex-direction: column; min-width: 0; }
        .dsm-item-title { font-size: .88rem; font-weight: 700; color: var(--t1); }
        .dsm-item-meta {
          font-size: .76rem; color: var(--t3); margin-top: 2px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .dsm-empty { padding: 2rem 1rem; text-align: center; font-size: .88rem; color: var(--t3); }

        .dh-right { margin-left: auto; display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .dh-signin {
          font-size: .8rem; font-weight: 600; color: var(--t2);
          text-decoration: none; padding: 7px 14px;
          border: 1px solid var(--bd); border-radius: 7px;
          transition: all .15s;
        }
        .dh-signin:hover { border-color: var(--g200); color: var(--t1); }
        .dh-cta {
          font-size: .8rem; font-weight: 700; color: #fff;
          background: var(--g); text-decoration: none;
          padding: 8px 15px; border-radius: 7px; transition: background .15s;
        }
        .dh-cta:hover { background: var(--g7); }

        /* BODY: main first in DOM source order, visual sidebar on left at desktop */
        .dl-body {
          flex: 1; display: grid; grid-template-columns: 248px minmax(0, 1fr);
          max-width: 1320px; width: 100%; margin: 0 auto;
          padding: 0 1.5rem;
        }

        /* SIDEBAR */
        .ds {
          grid-column: 1; grid-row: 1;
          padding: 2rem 1rem 2rem 0;
          position: sticky; top: 64px; max-height: calc(100vh - 64px);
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
          font-size: .83rem; font-weight: 600; color: var(--t2);
          text-decoration: none; transition: all .15s;
        }
        .ds-cat:hover { background: var(--g50); color: var(--t1); }
        .ds-cat-active { background: var(--g50); color: var(--g7) !important; font-weight: 700; }
        .ds-cat-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .ds-cat-ic { font-size: .95rem; }
        .ds-cat-count { font-size: .72rem; font-weight: 500; color: var(--t3); }
        .ds-arts {
          margin: 3px 0 10px 14px; padding-left: 10px;
          border-left: 1.5px solid var(--bd);
          display: flex; flex-direction: column; gap: 2px;
        }
        .ds-art {
          display: block; padding: 5px 8px; border-radius: 6px;
          font-size: .79rem; color: var(--t3); text-decoration: none;
          transition: all .14s;
        }
        .ds-art:hover { background: var(--g50); color: var(--t1); }
        .ds-art-active { background: var(--g100); color: var(--g7) !important; font-weight: 700; }

        /* MOBILE NAV */
        .dmn-wrap { display: none; margin-bottom: 1.25rem; }
        .dmn-toggle {
          width: 100%; display: flex; align-items: center; justify-content: space-between;
          padding: 10px 12px; border: 1px solid var(--bd); border-radius: 9px;
          background: var(--g50); font-size: .85rem; font-weight: 700; color: var(--t1);
          cursor: pointer; font-family: inherit;
        }
        .dmn-current { display: inline-flex; align-items: center; gap: 8px; }
        .dmn-chevron { font-size: .7rem; color: var(--t3); }
        .dmn-drawer {
          margin-top: 8px; padding: .6rem; border: 1px solid var(--bd);
          border-radius: 10px; background: #fff; box-shadow: var(--sh);
        }
        .dmn-group { margin-top: 2px; }
        .dmn-cat {
          display: flex; align-items: center; justify-content: space-between;
          padding: 7px 8px; border-radius: 7px; font-size: .84rem;
          font-weight: 600; color: var(--t2); text-decoration: none;
        }
        .dmn-cat-active { background: var(--g50); color: var(--g7); font-weight: 700; }
        .dmn-arts { padding: 4px 0 6px 18px; display: flex; flex-direction: column; gap: 2px; }
        .dmn-art {
          display: block; padding: 4px 8px; border-radius: 6px;
          font-size: .8rem; color: var(--t3); text-decoration: none;
        }
        .dmn-art-active { background: var(--g100); color: var(--g7); font-weight: 700; }

        /* MAIN */
        .dm {
          grid-column: 2; grid-row: 1;
          min-width: 0; padding: 2rem 0 2.5rem 2.5rem;
          border-left: 1px solid var(--bd);
        }

        /* LIGHTBOX */
        .dap-img-btn {
          display: block; width: 100%; border: none; padding: 0; background: transparent;
          position: relative; cursor: zoom-in;
        }
        .dap-img-zoom-pill {
          position: absolute; right: 10px; bottom: 10px;
          background: rgba(6, 27, 20, .82); color: #fff;
          font-size: .7rem; font-weight: 600; padding: 4px 9px;
          border-radius: 999px; opacity: 0; transition: opacity .15s;
        }
        .dap-img-btn:hover .dap-img-zoom-pill { opacity: 1; }
        .dil-overlay {
          position: fixed; inset: 0; z-index: 120;
          background: rgba(6, 27, 20, .88); backdrop-filter: blur(4px);
          display: flex; align-items: center; justify-content: center; padding: 1.5rem;
        }
        .dil-close {
          position: fixed; top: 1rem; right: 1.25rem;
          width: 36px; height: 36px; border-radius: 50%;
          border: 1px solid rgba(255,255,255,.25); background: rgba(0,0,0,.45);
          color: #fff; font-size: 1rem; cursor: pointer;
        }
        .dil-stage { max-width: 1120px; width: 100%; text-align: center; }
        .dil-img { width: 100%; height: auto; border-radius: 10px; box-shadow: 0 20px 60px rgba(0,0,0,.5); }
        .dil-caption { margin-top: .75rem; font-size: .84rem; color: rgba(255,255,255,.85); }

        /* FOOTER */
        .df {
          border-top: 1px solid var(--bd); padding: 1.5rem;
          text-align: center; font-size: .78rem; color: var(--t3);
        }
        .df a { color: var(--g7); text-decoration: none; font-weight: 500; }
        .df a:hover { text-decoration: underline; }

        @media (max-width: 768px) {
          .dh-search-kbd, .dh-signin { display: none; }
          .dh-in { padding: 0 1rem; gap: .6rem; }
          .dh-search-btn { max-width: none; }
          .dl-body { grid-template-columns: minmax(0, 1fr); padding: 0 1rem; }
          .ds { display: none; }
          .dmn-wrap { display: block; }
          .dm { grid-column: 1; grid-row: 1; padding: 1.25rem 0 2rem; border-left: none; }
        }
      `}</style>

      {/* Header */}
      <header className="dh">
        <div className="dh-in">
          <Link href="/" className="dh-logo">
            <Image src="/wbmsg_logo.png" alt="WBMSG" width={120} height={34} style={{ height: "28px", width: "auto" }} />
          </Link>
          <div className="dh-logo-sep" />
          <Link href="/docs" className="dh-logo-label">Help Center</Link>

          <DocsSearchModal entries={searchEntries} />

          <div className="dh-right">
            <Link href="/sign-in" className="dh-signin">Sign In</Link>
            <Link href="/sign-up" className="dh-cta">Start Free →</Link>
          </div>
        </div>
      </header>

      {/* Body (<main> first in DOM source order for crawlers) */}
      <div className="dl-body">
        <main id="main-content" className="dm">
          <DocsMobileNav categories={sidebarCategories} />
          {children}
        </main>

        <aside className="ds" aria-label="Documentation categories">
          <DocsSidebarNav categories={sidebarCategories} />
        </aside>
      </div>

      <footer className="df">
        <p>© 2026 WBMSG · <Link href="/docs">Help Center</Link> · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/contact">Contact</Link> · <Link href="/sign-up">Start Free</Link></p>
      </footer>
    </div>
  );
}
