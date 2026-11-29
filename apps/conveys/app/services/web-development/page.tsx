import type { JSX } from "react";
import type { Metadata } from "next";
import { ServicePage, buildMetadata } from "@/components/service-page";
import { ICONS, type ServiceData } from "@/lib/services-data";

const DATA: ServiceData = {
  slug: "web-development",
  column: "IT Software Consultancy",
  title: "Web Development",
  tagline: "Websites That Work as Hard as You Do",
  metaTitle: "Website Development Company in India | Fast, SEO-Ready Sites",
  metaDescription:
    "Custom website development & web apps in Next.js and React. Fast Core Web Vitals, built-in SEO, 100% in-house Mumbai team, and transparent fixed pricing. Get a free quote.",
  overview: [
    "From landing pages to complex web applications — we engineer fast, scalable, and SEO-ready websites for Indian businesses. In-house team, fixed pricing, zero outsourcing.",
    "Every engagement is scoped, priced, and delivered — not templated and resold.",
  ],
  offerings: [
    {
      title: "Landing Pages & Corporate Sites",
      description:
        "Brand-aligned websites that load fast, rank on Google, and turn visitors into enquiries. Every page is mobile-first, accessible, and server-side rendered.",
      icon: ICONS.globe,
    },
    {
      title: "Custom Web Applications",
      description:
        "Complex portals, dashboards, booking systems, and internal tools — designed and engineered from scratch to match your exact business logic and workflows.",
      icon: ICONS.code,
    },
    {
      title: "E-commerce Stores",
      description:
        "Online stores with Razorpay and Stripe payment integration, inventory management, order tracking, and admin panels. Built for conversion, not just aesthetics.",
      icon: ICONS.bag,
    },
    {
      title: "CMS & Self-Managed Sites",
      description:
        "We build custom admin panels or integrate Sanity CMS so your team can update content independently — no developer needed for routine changes.",
      icon: ICONS.pencil,
    },
    {
      title: "API & Backend Engineering",
      description:
        "REST APIs, webhook integrations, database design, and third-party service connections. We architect backends that scale with your business.",
      icon: ICONS.server,
    },
    {
      title: "Performance & SEO Audits",
      description:
        "Core Web Vitals optimisation, structured data implementation, sitemap generation, and Lighthouse score improvement for existing websites.",
      icon: ICONS.chart,
    },
  ],
  process: [
    {
      step: "01",
      title: "Discovery Call",
      duration: "Day 1–3",
      body: "We map your goals, target audience, technical requirements, and existing infrastructure. You get a detailed project scope with timeline and fixed-price quote.",
    },
    {
      step: "02",
      title: "Wireframes & Design",
      duration: "Week 1–2",
      body: "High-fidelity Figma prototypes for every key page. We iterate on design until you're satisfied — development doesn't start until the design is approved.",
    },
    {
      step: "03",
      title: "Development",
      duration: "Week 2–6",
      body: "Agile two-week sprints. You get a staging URL from day one and see real progress every week. No black boxes, no surprises.",
    },
    {
      step: "04",
      title: "QA & Review",
      duration: "Week 6–7",
      body: "Cross-browser and cross-device testing, Lighthouse performance audit, accessibility checks (WCAG 2.1 AA), and a complete content review.",
    },
    {
      step: "05",
      title: "Launch",
      duration: "Week 7–8",
      body: "Deployment to Vercel or Railway, DNS setup, SSL, Google Analytics 4, Search Console, and sitemap submission. We stay on-call for 48 hours post-launch.",
    },
    {
      step: "06",
      title: "Ongoing Support",
      duration: "Post-launch",
      body: "30-day free bug-fix period. After that, monthly retainer or per-change billing. We're always a message away.",
    },
  ],
  techStack: [
    { name: "Next.js 15", category: "Framework" },
    { name: "React 19", category: "UI Library" },
    { name: "TypeScript", category: "Language" },
    { name: "Tailwind CSS", category: "Styling" },
    { name: "PostgreSQL", category: "Database" },
    { name: "Prisma ORM", category: "ORM" },
    { name: "Vercel", category: "Hosting" },
    { name: "Cloudflare", category: "CDN" },
    { name: "Razorpay", category: "Payments" },
    { name: "Stripe", category: "Payments" },
    { name: "Sanity CMS", category: "CMS" },
    { name: "Fastify", category: "Backend" },
  ],
  faqs: [
    {
      q: "How long does a website project take?",
      a: "A standard marketing website or landing page takes 3–4 weeks. A custom web application with backend integration typically takes 8–12 weeks. After the discovery call, we give you a precise timeline before any work begins.",
    },
    {
      q: "What CMS do you recommend for content management?",
      a: "For most marketing sites, we either build a lightweight custom admin panel or integrate Sanity CMS — a headless CMS that's easy for non-technical users. For content-heavy blogs, we use Next.js with MDX. We always recommend the tool that matches your team's comfort level.",
    },
    {
      q: "Will my website rank on Google?",
      a: "SEO is built into our process, not added as an afterthought. Every site we deliver includes server-side rendering for maximum indexability, structured data (JSON-LD), an XML sitemap, Core Web Vitals optimisation, and correct canonical URLs. We also submit the sitemap to Google Search Console at launch.",
    },
    {
      q: "Do you handle hosting and domain setup?",
      a: "Yes. We deploy to Vercel (for Next.js apps) or Railway (for backend APIs), configure your custom domain, set up SSL certificates, and connect Cloudflare for CDN and DDoS protection. Hosting fees are paid directly to the provider — typically ₹800–3,500/month depending on traffic.",
    },
    {
      q: "What if I need changes after the site launches?",
      a: "We provide a 30-day free bug-fix period after launch for any defects in the delivered work. For new features, content updates, or design changes, we offer monthly retainer plans starting at ₹8,000/month, or we can bill per change request.",
    },
  ],
  relatedSlugs: ["mobile-app-development", "ui-ux-design", "ecommerce-solutions"],
};

export const metadata: Metadata = buildMetadata(DATA);

export default function WebDevelopmentPage(): JSX.Element {
  return (
    <ServicePage
      data={DATA}
      extraLinks={[
        { href: "/blog/web-development-company-india-how-to-choose", label: "How to choose a web development company" },
        { href: "/blog/custom-software-vs-off-the-shelf", label: "Custom software vs off-the-shelf comparison" },
      ]}
    />
  );
}
