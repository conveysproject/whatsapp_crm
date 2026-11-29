import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { COMPETITORS } from "@/lib/compare-data";
import { registry } from "@/lib/docs/registry";

const WEB_ROOT = fileURLToPath(new URL("..", import.meta.url));

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

describe("WBMSG SEO and public marketing integrity", () => {
  it("defines unique competitor comparison profiles with complete rows and FAQs", () => {
    const slugs = COMPETITORS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const item of COMPETITORS) {
      expect(item.rows.length).toBeGreaterThanOrEqual(5);
      expect(item.faqs.length).toBeGreaterThanOrEqual(2);
      expect(item.seoTitle.length).toBeGreaterThan(20);
      expect(item.seoDescription.length).toBeGreaterThan(60);
    }
  });

  it("keeps all docs category/article slugs unique with substantive body copy", () => {
    const catSlugs = registry.map((c) => c.slug);
    expect(new Set(catSlugs).size).toBe(catSlugs.length);

    for (const cat of registry) {
      const artSlugs = cat.articles.map((a) => a.slug);
      expect(new Set(artSlugs).size).toBe(artSlugs.length);

      for (const art of cat.articles) {
        const text = [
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
        ].join(" ");
        expect(
          countWords(text),
          `docs/${cat.slug}/${art.slug} is too thin for indexation`,
        ).toBeGreaterThanOrEqual(120);
      }
    }
  });

  it("verifies every /docs/... link on the landing page maps to an existing article", () => {
    const homeSource = readFileSync(join(WEB_ROOT, "app/(public)/page.tsx"), "utf8");
    const docLinks = Array.from(homeSource.matchAll(/["'](\/docs\/[^"']+)["']/g)).map((m) => m[1]);
    expect(docLinks.length).toBeGreaterThanOrEqual(6);

    const validUrls = new Set<string>(["/docs"]);
    for (const cat of registry) {
      validUrls.add(`/docs/${cat.slug}`);
      for (const art of cat.articles) {
        validUrls.add(`/docs/${cat.slug}/${art.slug}`);
      }
    }

    for (const href of docLinks) {
      expect(validUrls.has(href!), `broken docs href in homepage: ${href}`).toBe(true);
    }
  });

  it("ensures sitemap includes public, compare, and docs routes without sign-in/private routes", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);

    expect(urls).toContain("https://wbmsg.com");
    expect(urls).toContain("https://wbmsg.com/compare");
    expect(urls).toContain("https://wbmsg.com/sign-up");
    expect(urls).toContain("https://wbmsg.com/docs");
    for (const comp of COMPETITORS) {
      expect(urls).toContain(`https://wbmsg.com/compare/${comp.slug}`);
    }
    expect(urls).not.toContain("https://wbmsg.com/sign-in");

    for (const entry of entries) {
      expect(entry.lastModified).toEqual(new Date("2026-11-29T00:00:00Z"));
    }
  });

  it("configures robots.txt rules accurately", () => {
    const cfg = robots();
    expect(cfg.sitemap).toBe("https://wbmsg.com/sitemap.xml");
    const rule = Array.isArray(cfg.rules) ? cfg.rules[0] : cfg.rules;
    expect(rule?.allow).toEqual(["/", "/compare/", "/docs/", "/sign-up"]);
    expect(rule?.disallow).toEqual(
      expect.arrayContaining(["/c/", "/dashboard/", "/admin/", "/api/", "/sign-in", "/forgot-password", "/reset-password"]),
    );
  });

  it("avoids global root canonical overrides and duplicate | WBMSG title suffixes", () => {
    const rootLayout = readFileSync(join(WEB_ROOT, "app/layout.tsx"), "utf8");
    expect(rootLayout).not.toMatch(/alternates\s*:\s*\{\s*canonical/);

    const leafPages = [
      "app/(public)/terms/page.tsx",
      "app/(public)/privacy/page.tsx",
      "app/(public)/refund-policy/page.tsx",
      "app/(public)/cancellation-policy/page.tsx",
      "app/(public)/contact/page.tsx",
      "app/(public)/docs/page.tsx",
    ];
    for (const rel of leafPages) {
      const src = readFileSync(join(WEB_ROOT, rel), "utf8");
      expect(src, `${rel} should not hardcode duplicate '| WBMSG' or '— WBMSG' in title`).not.toMatch(
        /title:\s*["'][^"']*(?:\|\s*WBMSG|—\s*WBMSG)["']/,
      );
    }
  });

  it("ships all marketing images and root favicon.ico on disk", () => {
    const requiredAssets = [
      "public/favicon.ico",
      "public/images/hero-inbox-crm.jpg",
      "public/images/feature-team-inbox.jpg",
      "public/images/feature-broadcast-campaigns.jpg",
      "public/images/feature-visual-flows.jpg",
      "public/images/feature-deals-pipeline.jpg",
      "public/images/compare-zero-markup.jpg",
      "public/images/india-cloud-security.jpg",
    ];
    for (const rel of requiredAssets) {
      expect(existsSync(join(WEB_ROOT, rel)), `missing asset ${rel}`).toBe(true);
    }
  });
});
