"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type JSX } from "react";

export interface DocsSidebarCategory {
  title: string;
  slug: string;
  icon: string;
  articles: Array<{ title: string; slug: string }>;
}

/**
 * Desktop sidebar that expands only the active category's articles while highlighting
 * the active category and active article cleanly without cross-category boilerplate.
 */
export function DocsSidebarNav({
  categories,
}: {
  categories: DocsSidebarCategory[];
}): JSX.Element {
  const pathname = usePathname() ?? "/docs";
  const parts = pathname.replace(/^\/docs\/?/, "").split("/").filter(Boolean);
  const activeCatSlug = parts[0] ?? "";
  const activeArtSlug = parts[1] ?? "";

  return (
    <nav className="ds-section" aria-label="Documentation categories">
      <div className="ds-label">Documentation</div>
      <Link
        href="/docs"
        className={`ds-cat ${activeCatSlug === "" ? "ds-cat-active" : ""}`}
      >
        <span className="ds-cat-left">
          <span className="ds-cat-ic" aria-hidden="true">
            🏠
          </span>
          <span>All Categories</span>
        </span>
      </Link>

      {categories.map((cat) => {
        const isCatActive = cat.slug === activeCatSlug;
        return (
          <div key={cat.slug}>
            <Link
              href={`/docs/${cat.slug}`}
              className={`ds-cat ${isCatActive ? "ds-cat-active" : ""}`}
            >
              <span className="ds-cat-left">
                <span className="ds-cat-ic" aria-hidden="true">
                  {cat.icon}
                </span>
                <span>{cat.title}</span>
              </span>
              <span className="ds-cat-count">{cat.articles.length}</span>
            </Link>

            {isCatActive && (
              <div className="ds-arts">
                {cat.articles.map((art) => {
                  const isArtActive = art.slug === activeArtSlug;
                  return (
                    <Link
                      key={art.slug}
                      href={`/docs/${cat.slug}/${art.slug}`}
                      className={`ds-art ${isArtActive ? "ds-art-active" : ""}`}
                    >
                      {art.title}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

/**
 * Collapsible mobile category selector shown on screens <= 768px where the desktop sidebar hides.
 */
export function DocsMobileNav({
  categories,
}: {
  categories: DocsSidebarCategory[];
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "/docs";
  const parts = pathname.replace(/^\/docs\/?/, "").split("/").filter(Boolean);
  const activeCatSlug = parts[0] ?? "";
  const activeArtSlug = parts[1] ?? "";
  const currentCat = categories.find((c) => c.slug === activeCatSlug);

  return (
    <div className="dmn-wrap">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="dmn-toggle"
        aria-expanded={open}
      >
        <span className="dmn-current">
          <span aria-hidden="true">{currentCat ? currentCat.icon : "📚"}</span>
          <span>{currentCat ? `${currentCat.title} Guides` : "Browse Categories"}</span>
        </span>
        <span className="dmn-chevron">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="dmn-drawer">
          <Link
            href="/docs"
            onClick={() => setOpen(false)}
            className={`dmn-cat ${activeCatSlug === "" ? "dmn-cat-active" : ""}`}
          >
            🏠 All Categories
          </Link>
          {categories.map((cat) => {
            const isActive = cat.slug === activeCatSlug;
            return (
              <div key={cat.slug} className="dmn-group">
                <Link
                  href={`/docs/${cat.slug}`}
                  onClick={() => setOpen(false)}
                  className={`dmn-cat ${isActive ? "dmn-cat-active" : ""}`}
                >
                  <span>
                    {cat.icon} {cat.title}
                  </span>
                  <span className="ds-cat-count">{cat.articles.length}</span>
                </Link>
                {isActive && (
                  <div className="dmn-arts">
                    {cat.articles.map((art) => (
                      <Link
                        key={art.slug}
                        href={`/docs/${cat.slug}/${art.slug}`}
                        onClick={() => setOpen(false)}
                        className={`dmn-art ${art.slug === activeArtSlug ? "dmn-art-active" : ""}`}
                      >
                        {art.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
