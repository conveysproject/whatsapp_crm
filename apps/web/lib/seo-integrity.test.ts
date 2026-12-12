import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { registry } from "@/lib/docs/registry";

const WEB_ROOT = fileURLToPath(new URL("..", import.meta.url));

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

describe("WBMSG Search Console SEO integrity", () => {
  it("keeps all docs category/article slugs unique with substantive body copy", () => {
    const catSlugs = registry.map((c) => c.slug);
    expect(new Set(catSlugs).size).toBe(catSlugs.length);

    for (const cat of registry) {
      const artSlugs = cat.articles.map((a) => a.slug);
      expect(new Set(artSlugs).size).toBe(artSlugs.length);

      for (const art of cat.articles) {
        for (const sec of art.sections) {
          if (sec.image) {
            expect(
              existsSync(join(WEB_ROOT, "public", sec.image.src.replace(/^\//, ""))),
              `missing docs screenshot: ${sec.image.src}`,
            ).toBe(true);
          }
        }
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

    const embeddedImages = new Set(
      registry.flatMap((c) =>
        c.articles.flatMap((a) => a.sections.map((s) => s.image?.src).filter(Boolean)),
      ),
    );
    expect(embeddedImages.size).toBeGreaterThanOrEqual(23);

    const devApi = registry.find((c) => c.slug === "developer-api");
    expect(devApi?.articles.length).toBeGreaterThanOrEqual(5);
    const whiteLabelCat = registry.find((c) => c.slug === "white-label");
    expect(whiteLabelCat?.articles.length).toBeGreaterThanOrEqual(3);

    const forbiddenPublicDocsPatterns: RegExp[] = [
      /plivo/i,
      /PUBLIC_API_/,
      /API_REQUEST_LOG_/,
      /plan_feature_/,
      /send_for_children/,
      /settings_api_key|settings_access|parent_access/,
      /canBeParent/,
      /\/api\/v1\//,
      /localhost:4000/,
    ];
    const docsFiles = [
      "lib/docs/content/developer-api.ts",
      "lib/docs/content/white-label.ts",
      "lib/docs/content/settings.ts",
      "app/(public)/docs/page.tsx",
      "app/(public)/docs/[category]/page.tsx",
      "app/(public)/docs/[category]/[slug]/page.tsx",
    ];
    for (const rel of docsFiles) {
      const content = readFileSync(join(WEB_ROOT, rel), "utf8");
      for (const pattern of forbiddenPublicDocsPatterns) {
        expect(content, `${rel} leaked internal pattern ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("ensures landing page links cleanly to docs and contains zero '#' placeholder links", () => {
    const homeSource = readFileSync(join(WEB_ROOT, "app/(public)/page.tsx"), "utf8");
    expect(homeSource).not.toMatch(/href=["']#["']/);

    const docLinks = Array.from(homeSource.matchAll(/["'](\/docs(?:\/[^"']+)?)["']/g)).map((m) => m[1]);
    expect(docLinks.length).toBeGreaterThanOrEqual(4);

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

  it("ensures sitemap includes public & docs routes without sign-in/private routes", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);

    expect(urls).toContain("https://wbmsg.com");
    expect(urls).toContain("https://wbmsg.com/sign-up");
    expect(urls).toContain("https://wbmsg.com/docs");
    expect(urls).not.toContain("https://wbmsg.com/sign-in");

    for (const entry of entries) {
      expect(entry.lastModified).toEqual(new Date("2026-11-29T00:00:00Z"));
    }
  });

  it("configures robots.txt rules accurately", () => {
    const cfg = robots();
    expect(cfg.sitemap).toBe("https://wbmsg.com/sitemap.xml");
    const rule = Array.isArray(cfg.rules) ? cfg.rules[0] : cfg.rules;
    expect(rule?.allow).toEqual(["/", "/docs/", "/sign-up"]);
    expect(rule?.disallow).toEqual(
      expect.arrayContaining([
        "/c/",
        "/dashboard/",
        "/admin/",
        "/api/",
        "/onboarding/",
        "/setup/",
        "/sign-in",
        "/forgot-password",
        "/reset-password",
      ]),
    );
  });

  it("avoids global root canonical overrides, uppercase metadataBase, and duplicate | WBMSG suffixes", () => {
    const rootLayout = readFileSync(join(WEB_ROOT, "app/layout.tsx"), "utf8");
    expect(rootLayout).not.toMatch(/alternates\s*:\s*\{\s*canonical/);

    const pubLayout = readFileSync(join(WEB_ROOT, "app/(public)/layout.tsx"), "utf8");
    expect(pubLayout).toContain('new URL("https://wbmsg.com")');
    expect(pubLayout).not.toContain("https://WBMSG.com");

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

  it("ships root favicon.ico on disk", () => {
    expect(existsSync(join(WEB_ROOT, "public/favicon.ico"))).toBe(true);
  });

  it("redirects legacy /& and www host cleanly and adds X-Robots-Tag headers", async () => {
    const nextConfigSrc = readFileSync(join(WEB_ROOT, "next.config.ts"), "utf8");
    expect(nextConfigSrc).toContain("www.wbmsg.com");
    expect(nextConfigSrc).toContain('source: "/&"');
    expect(nextConfigSrc).toContain("X-Robots-Tag");

    const mwSrc = readFileSync(join(WEB_ROOT, "lib/auth/middleware-wbmsg.ts"), "utf8");
    expect(mwSrc).toContain('pathname === "/&"');

    const cfg = robots();
    const rule = Array.isArray(cfg.rules) ? cfg.rules[0] : cfg.rules;
    expect(rule?.disallow).toEqual(expect.arrayContaining(["/invitations/", "/client-invitations/"]));

    const sd = await import("@/lib/docs/structured-data");
    const faqSchema = sd.faqPageSchema([{ question: "Test question?", answer: "Detailed answer." }]);
    expect(faqSchema?.["@type"]).toBe("FAQPage");
    expect(sd.faqPageSchema([])).toBeNull();
    expect(sd.organizationSchema().logo).toContain("wbmsg_logo.png");
  });
});
