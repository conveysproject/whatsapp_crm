"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type JSX } from "react";

export interface DocsSearchEntry {
  categoryTitle: string;
  categorySlug: string;
  categoryIcon: string;
  articleTitle: string;
  articleSlug: string;
  description: string;
  headings: string[];
}

export function DocsSearchModal({ entries }: { entries: DocsSearchEntry[] }): JSX.Element {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (e.key === "/" && !open && !isTyping) {
        e.preventDefault();
        setOpen(true);
        return;
      }
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 8);

    const scored: Array<{ entry: DocsSearchEntry; score: number }> = [];
    for (const entry of entries) {
      let score = 0;
      const t = entry.articleTitle.toLowerCase();
      const c = entry.categoryTitle.toLowerCase();
      const d = entry.description.toLowerCase();
      const h = entry.headings.join(" ").toLowerCase();

      if (t.includes(q)) score += t.startsWith(q) ? 10 : 6;
      if (c.includes(q)) score += 3;
      if (h.includes(q)) score += 2;
      if (d.includes(q)) score += 1;

      if (score > 0) scored.push({ entry, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 12).map((s) => s.entry);
  }, [entries, query]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0,
      );
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      const hit = results[activeIndex]!;
      setOpen(false);
      router.push(`/docs/${hit.categorySlug}/${hit.articleSlug}`);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="dh-search-btn"
        aria-label="Search documentation"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <span className="dh-search-placeholder">Search guides...</span>
        <kbd className="dh-search-kbd">Ctrl K</kbd>
      </button>

      {open && (
        <div
          className="dsm-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Search help articles"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="dsm-modal">
            <div className="dsm-input-row">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search inbox, campaigns, templates, WhatsApp setup..."
                className="dsm-input"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="dsm-esc"
                aria-label="Close search"
              >
                Esc
              </button>
            </div>

            <div className="dsm-list">
              {results.length === 0 ? (
                <div className="dsm-empty">No matching guides found for &ldquo;{query}&rdquo;.</div>
              ) : (
                <>
                  <div className="dsm-label">
                    {query.trim() ? `Matches (${results.length})` : "Popular Guides"}
                  </div>
                  {results.map((item, idx) => {
                    const href = `/docs/${item.categorySlug}/${item.articleSlug}`;
                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setOpen(false)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`dsm-item ${idx === activeIndex ? "dsm-item-active" : ""}`}
                      >
                        <span className="dsm-item-ic" aria-hidden="true">
                          {item.categoryIcon}
                        </span>
                        <span className="dsm-item-body">
                          <span className="dsm-item-title">{item.articleTitle}</span>
                          <span className="dsm-item-meta">
                            {item.categoryTitle} · {item.description}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
