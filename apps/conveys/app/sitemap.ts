import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "./blog/data/posts";
import { LOCATION_SLUGS } from "../lib/locations-data";

const SITE_LAST_UPDATED = new Date("2026-12-13");
const LEGAL_LAST_UPDATED = new Date("2024-09-01");

const SERVICE_SLUGS = [
  // Cloud Services
  "site-migration",
  "cloud-infrastructure-setup",
  "whatsapp-business-api",
  "cloud-architecture-review",
  "devops-cicd",
  "database-administration",
  // IT Software Consultancy
  "mobile-app-development",
  "native-app-development",
  "custom-software-development",
  "cross-platform-development",
  "iot-development",
  "ui-ux-design",
  "frontend-development",
  "backend-development",
  "web-development",
  // Digital & IT Solutions
  "digital-transformation",
  "managed-it-services",
  "digital-marketing",
  "whatsapp-marketing-automation",
  "crm-integration",
  "managed-service-provider",
  "whatsapp-crm",
  "whatsapp-chatbot-development",
  "ai-solutions",
  // Product Development
  "saas-product-development",
  "mvp-development",
  "api-integration-development",
  "ecommerce-solutions",
  "b2b-platform-design",
  "whatsapp-commerce",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://conveys.in";
  return [
    { url: base, lastModified: SITE_LAST_UPDATED, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/services`, lastModified: SITE_LAST_UPDATED, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/about`, lastModified: SITE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/portfolio`, lastModified: SITE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    ...SERVICE_SLUGS.map((slug) => ({
      url: `${base}/services/${slug}`,
      lastModified: SITE_LAST_UPDATED,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${base}/blog`, lastModified: SITE_LAST_UPDATED, changeFrequency: "weekly", priority: 0.7 },
    ...BLOG_POSTS.map((post) => ({
      url: `${base}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt ?? post.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${base}/locations`, lastModified: SITE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    ...LOCATION_SLUGS.map((slug) => ({
      url: `${base}/locations/${slug}`,
      lastModified: SITE_LAST_UPDATED,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${base}/privacy`, lastModified: LEGAL_LAST_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: LEGAL_LAST_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/cancellation`, lastModified: LEGAL_LAST_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/data-deletion-status`, lastModified: LEGAL_LAST_UPDATED, changeFrequency: "yearly", priority: 0.2 },
  ];
}
