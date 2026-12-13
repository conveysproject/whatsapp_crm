import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { SERVICES, SERVICE_NAV, getServiceSummary } from "./services-data";
import { LOCATIONS } from "./locations-data";
import { BLOG_POSTS } from "../app/blog/data/posts";
import { getBlogCover } from "./blog-media";
import sitemap from "../app/sitemap";

const STATIC_SERVICE_SLUGS = new Set([
  "web-development",
  "mobile-app-development",
  "whatsapp-crm",
  "ai-solutions",
  "site-migration",
]);

const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

describe("SEO & asset integrity", () => {
  it("services and locations have no duplicate brand suffix in metaTitle", () => {
    for (const s of SERVICES) {
      expect(s.metaTitle, `service ${s.slug}`).not.toMatch(/\|\s*Conveys(\s*IT)?$/i);
    }
    for (const l of LOCATIONS) {
      expect(l.metaTitle, `location ${l.slug}`).not.toMatch(/\|\s*Conveys(\s*IT)?$/i);
    }
  });

  it("every SERVICE_NAV slug is backed by a static page or SERVICES entry", () => {
    const dynamicSlugs = new Set(SERVICES.map((s) => s.slug));
    for (const item of SERVICE_NAV) {
      expect(
        STATIC_SERVICE_SLUGS.has(item.slug) || dynamicSlugs.has(item.slug),
        `missing data for service slug: ${item.slug}`,
      ).toBe(true);
    }
  });

  it("all blog cover images exist in public/", () => {
    for (const post of BLOG_POSTS) {
      const cover = getBlogCover(post.category, post.title);
      const filePath = path.join(PUBLIC_DIR, cover.src.replace(/^\//, ""));
      expect(fs.existsSync(filePath), `missing image ${filePath}`).toBe(true);
    }
  });

  it("all core site images exist in public/images/", () => {
    const requiredImages = [
      "/images/hero-showcase.jpg",
      "/images/about-studio.jpg",
      "/images/global-delivery.jpg",
      "/images/services/web-development.jpg",
      "/images/services/mobile-apps.jpg",
      "/images/services/whatsapp-crm.jpg",
      "/images/services/ai-solutions.jpg",
      "/images/services/cloud-devops.jpg",
      "/images/services/saas-product.jpg",
      "/conveys-logo.png",
      "/portfolio/MyFinWork.png",
    ];
    for (const img of requiredImages) {
      const filePath = path.join(PUBLIC_DIR, img.replace(/^\//, ""));
      expect(fs.existsSync(filePath), `missing image ${filePath}`).toBe(true);
    }
  });

  it("sitemap emits canonical https://conveys.in URLs without trailing slashes", () => {
    const entries = sitemap();
    expect(entries.length).toBeGreaterThanOrEqual(55);
    for (const entry of entries) {
      expect(entry.url).toMatch(/^https:\/\/conveys\.in(\/|$)/);
      expect(entry.url).not.toMatch(/\/$/);
    }
  });

  it("every location resolves all featuredServiceSlugs and nearbyLocationSlugs cleanly", () => {
    const locationSlugs = new Set(LOCATIONS.map((l) => l.slug));
    for (const l of LOCATIONS) {
      expect(l.metaTitle.length, `long location metaTitle: ${l.slug}`).toBeLessThanOrEqual(55);
      expect(l.featuredServiceSlugs.length, `location ${l.slug} services`).toBeGreaterThanOrEqual(5);
      for (const sSlug of l.featuredServiceSlugs) {
        const resolved = getServiceSummary(sSlug);
        expect(resolved, `location ${l.slug} failed to resolve featuredServiceSlug: ${sSlug}`).not.toBeNull();
      }
      for (const nearby of l.nearbyLocationSlugs) {
        expect(locationSlugs.has(nearby), `location ${l.slug} unknown nearby slug: ${nearby}`).toBe(true);
      }
    }
  });

  it("root layout does not hardcode global hrefLang pointing subpages to homepage", () => {
    const layoutPath = path.resolve(__dirname, "..", "app", "layout.tsx");
    const content = fs.readFileSync(layoutPath, "utf8");
    expect(content).not.toContain('hrefLang="en"');
  });
});
