import type { JSX } from "react";
import type { Metadata } from "next";
import { ServicePage, buildMetadata } from "@/components/service-page";
import { ICONS, type ServiceData } from "@/lib/services-data";

const DATA: ServiceData = {
  slug: "site-migration",
  column: "Cloud Services",
  title: "Website Migration Services",
  tagline: "Website Migration Services — Move Without Losing Traffic or SEO",
  metaTitle: "Website Migration Services in India | Zero-Downtime Move",
  metaDescription:
    "Trusted website migration company in India. Zero-downtime CMS, WordPress, WooCommerce, Shopify, server & database replatforming with 301 SEO redirects. Fixed price.",
  overview: [
    "Reliable website migration services in India and worldwide — CMS replatforming, cPanel-to-cloud moves, domain transfers, and database migrations executed with zero downtime and full 301 SEO redirect protection.",
    "As an experienced website migration company, every project is handled in-house at fixed pricing and includes a 30-day post-launch warranty.",
  ],
  offerings: [
    {
      title: "CMS to Modern Stack",
      description:
        "Move from WordPress, Joomla, or Wix to a Next.js or headless CMS setup. We migrate all content, images, redirects, and SEO metadata — with zero broken links.",
      icon: ICONS.upload,
    },
    {
      title: "Hosting & Server Migration",
      description:
        "Lift and shift from cPanel shared hosting to AWS, Cloudflare, Railway, or Vercel. We handle DNS cutover, SSL reinstallation, and email MX record continuity.",
      icon: ICONS.cloud,
    },
    {
      title: "Database Migration",
      description:
        "Migrate from MySQL to PostgreSQL, MongoDB to a relational schema, or any legacy DB to a modern ORM-managed database — with data validation and rollback scripts.",
      icon: ICONS.database,
    },
    {
      title: "SEO-Safe Redirects",
      description:
        "Every old URL gets a 301 redirect to the new equivalent. We audit crawl data, map URL structures, and submit updated sitemaps so rankings are preserved during cutover.",
      icon: ICONS.link,
    },
    {
      title: "Zero-Downtime Cutover",
      description:
        "DNS TTL reduction, blue-green staging, and traffic validation before the final switch. Most migrations complete with under 60 seconds of actual downtime — often none.",
      icon: ICONS.refresh,
    },
    {
      title: "Post-Migration Monitoring",
      description:
        "48-hour war-room after cutover — we watch crawl errors, Core Web Vitals, uptime alerts, and search rankings. Any regressions are fixed before we hand off.",
      icon: ICONS.chart,
    },
  ],
  process: [
    {
      step: "01",
      title: "Audit & Inventory",
      duration: "Day 1–2",
      body: "We crawl your existing site, export URL lists, identify all assets, database tables, DNS records, and email configurations. Nothing moves until we have a complete map.",
    },
    {
      step: "02",
      title: "Staging Environment",
      duration: "Day 3–7",
      body: "We spin up the new environment and run a full data migration in staging. You review the migrated site at a temporary URL — content, forms, and user flows all validated before go-live.",
    },
    {
      step: "03",
      title: "SEO Redirect Mapping",
      duration: "Day 5–7",
      body: "Every old URL is mapped to its new equivalent. We generate and test 301 redirect rules, update canonical tags, and regenerate the sitemap for Google.",
    },
    {
      step: "04",
      title: "DNS Preparation",
      duration: "Day 6–7",
      body: "DNS TTL is dropped to 60 seconds 24 hours before cutover. We document every DNS record — A, CNAME, MX, TXT — and prepare the new zone file.",
    },
    {
      step: "05",
      title: "Cutover & Validation",
      duration: "Day 8",
      body: "DNS flipped in a maintenance window. SSL issued. Uptime monitors triggered. We run a full smoke-test of every critical page and form before announcing completion.",
    },
    {
      step: "06",
      title: "Post-Launch Watch",
      duration: "Day 8–10",
      body: "48-hour monitoring of crawl errors, 404s, Core Web Vitals, and search impressions. Any issues are fixed on the spot — you get a final sign-off report.",
    },
  ],
  techStack: [
    { name: "Next.js 15", category: "Framework" },
    { name: "Vercel", category: "Hosting" },
    { name: "Railway", category: "Hosting" },
    { name: "Cloudflare", category: "DNS / CDN" },
    { name: "PostgreSQL", category: "Database" },
    { name: "Prisma ORM", category: "ORM" },
    { name: "AWS S3", category: "Storage" },
    { name: "Sanity CMS", category: "CMS" },
    { name: "Google Search Console", category: "SEO" },
    { name: "Screaming Frog", category: "Crawl Audit" },
  ],
  faqs: [
    {
      q: "Will my Google rankings drop during migration?",
      a: "A properly executed migration with 301 redirects preserves virtually all ranking equity. We see a temporary 5–10% fluctuation in the first two weeks (normal with any domain or URL change), then recovery. We have not lost a client's long-term rankings on any migration we have managed.",
    },
    {
      q: "How long does a site migration take?",
      a: "A straightforward CMS or hosting migration takes 7–10 days. Large e-commerce platforms with thousands of SKUs, complex database schemas, or multiple subdomains can take 3–4 weeks. We give you a precise timeline after the audit.",
    },
    {
      q: "Can you migrate my emails too?",
      a: "Yes. We migrate G Suite / Google Workspace, Zoho Mail, or cPanel webmail by updating MX records, SPF, DKIM, and DMARC entries. Email is typically the trickiest part of a DNS cutover — we test continuity on staging before touching production.",
    },
    {
      q: "What if something breaks after the migration?",
      a: "We include a 30-day post-migration support period. Any bug or regression that is a direct result of the migration is fixed at no additional cost. We also maintain a rollback snapshot of the old server for 14 days.",
    },
    {
      q: "Do you migrate WooCommerce / Shopify stores?",
      a: "Yes. We migrate WooCommerce to a custom Next.js + PostgreSQL stack, or between Shopify plans, or from Shopify to a self-hosted solution. Product catalogue, orders, and customer data are all migrated with validation checks against row counts.",
    },
    {
      q: "What makes Conveys a safe website migration company in India?",
      a: "Every migration is executed in-house at a fixed price with a staged preview URL, full URL-to-URL 301 redirect mapping, DNS TTL pre-lowering, and a 30-day post-launch guarantee so you keep your Google rankings and email uptime.",
    },
  ],
  relatedSlugs: ["cloud-infrastructure-setup", "devops-cicd", "database-administration"],
};

export const metadata: Metadata = buildMetadata(DATA);

export default function SiteMigrationPage(): JSX.Element {
  return <ServicePage data={DATA} />;
}
