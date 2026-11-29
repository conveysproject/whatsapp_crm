export interface BlogCover {
  src: string;
  alt: string;
}

export function getBlogCover(category: string, title?: string): BlogCover {
  const lower = category.toLowerCase();
  if (lower.includes("whatsapp")) {
    return {
      src: "/images/blog/whatsapp-crm.jpg",
      alt: title ? `${title} — WhatsApp CRM & Business API illustration` : "WhatsApp CRM & Business API guide",
    };
  }
  if (lower.includes("ai") || lower.includes("automation") || lower.includes("mobile")) {
    return {
      src: "/images/blog/ai-automation.jpg",
      alt: title ? `${title} — AI & automation architecture illustration` : "AI, mobile, and automation guide",
    };
  }
  return {
    src: "/images/blog/web-saas.jpg",
    alt: title ? `${title} — Web & SaaS engineering illustration` : "Web development and SaaS guide",
  };
}
