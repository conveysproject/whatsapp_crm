import type { DocArticle, DocCategory, DocFaq } from "./types";

const BASE = "https://wbmsg.com";

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "WBMSG",
    url: BASE,
    logo: `${BASE}/wbmsg_logo.png`,
    email: "info@conveys.in",
    description:
      "WBMSG is a WhatsApp-first CRM for small and medium businesses. Manage shared team inboxes, contacts, broadcast campaigns, and automation — all via the official Meta WhatsApp Business API.",
    parentOrganization: {
      "@type": "Organization",
      name: "Conveys Information Technology",
      url: "https://conveys.in",
    },
    sameAs: ["https://conveys.in"],
  };
}

export function breadcrumbSchema(
  cat: DocCategory,
  art?: DocArticle
) {
  const items: Array<{ "@type": string; position: number; name: string; item: string }> = [
    { "@type": "ListItem", position: 1, name: "Help Center", item: `${BASE}/docs` },
    { "@type": "ListItem", position: 2, name: cat.title, item: `${BASE}/docs/${cat.slug}` },
  ];
  if (art) {
    items.push({
      "@type": "ListItem",
      position: 3,
      name: art.title,
      item: `${BASE}/docs/${cat.slug}/${art.slug}`,
    });
  }
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items,
  };
}

export function articleSchema(art: DocArticle, cat: DocCategory) {
  const url = `${BASE}/docs/${cat.slug}/${art.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: art.title,
    description: art.description,
    url,
    image: `${BASE}/og-image.png`,
    inLanguage: "en",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    author: {
      "@type": "Organization",
      name: "WBMSG",
      url: BASE,
    },
    publisher: {
      "@type": "Organization",
      name: "WBMSG",
      url: BASE,
      logo: {
        "@type": "ImageObject",
        url: `${BASE}/wbmsg_logo.png`,
      },
    },
    isPartOf: {
      "@type": "WebSite",
      name: "WBMSG Help Center",
      url: `${BASE}/docs`,
    },
  };
}

export function howToSchema(art: DocArticle) {
  const steps = art.sections.flatMap((s) => s.steps ?? []);
  if (!steps.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: art.title,
    description: art.description,
    step: steps.map((text, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      text,
    })),
  };
}

export function webSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "WBMSG Help Center",
    url: `${BASE}/docs`,
    description:
      "Documentation and guides for WBMSG — the WhatsApp-first CRM. Covers inbox, contacts, campaigns, automation, analytics, and more.",
    publisher: {
      "@type": "Organization",
      name: "WBMSG",
      url: BASE,
    },
  };
}

export function faqPageSchema(faqs: DocFaq[]) {
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function softwareApplicationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "WBMSG",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, Android, iOS",
    url: BASE,
    description:
      "Zero-markup WhatsApp Business API & CRM platform for teams. Includes shared team inbox, Kanban deal pipelines, broadcast campaigns, visual automation flows, and AI smart replies.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
      description: "500 free monthly messages with capped monthly postpaid billing and 0% Meta markup.",
    },
    publisher: {
      "@type": "Organization",
      name: "Conveys Information Technology",
      url: BASE,
    },
  };
}
