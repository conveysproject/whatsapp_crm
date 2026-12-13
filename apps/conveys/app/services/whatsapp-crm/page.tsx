import type { JSX } from "react";
import type { Metadata } from "next";
import { ServicePage, buildMetadata } from "@/components/service-page";
import { ICONS, type ServiceData } from "@/lib/services-data";

const DATA: ServiceData = {
  slug: "whatsapp-crm",
  column: "Digital & IT Solutions",
  title: "WhatsApp CRM & Business API",
  tagline: "WhatsApp CRM Software for Businesses — Shared Inbox, Automation & Broadcasts",
  metaTitle: "WhatsApp CRM Software | Shared Inbox, Automation & API",
  metaDescription:
    "Official WhatsApp CRM software for businesses in India & globally. Shared team inbox, automated customer follow-ups, broadcasts & chatbots on Meta Cloud API. Try free.",
  overview: [
    "Turn WhatsApp into your highest-converting sales and support channel. Built on the official Meta Cloud API, our CRM for WhatsApp gives your whole team a shared inbox, automated customer follow-ups, e-commerce order updates, and broadcast campaigns in one workspace.",
    "Whether you need an out-of-the-box WhatsApp CRM platform (WBMSG) or custom WhatsApp CRM agency implementation in India and globally, we set up verification, templates, and flows end-to-end.",
  ],
  offerings: [
    {
      title: "WhatsApp Business API Setup",
      description:
        "End-to-end Meta Business Manager verification, WhatsApp Business Account creation, phone number registration, and webhook configuration. We handle the compliance paperwork so you don't have to.",
      icon: ICONS.shield,
    },
    {
      title: "Broadcast Campaigns",
      description:
        "Send personalised messages to thousands of opted-in contacts simultaneously. Segment by location, purchase history, or any custom attribute. Track open rates and replies in real time.",
      icon: ICONS.broadcast,
    },
    {
      title: "Automated Conversation Flows",
      description:
        "Build no-code chatbot flows that qualify leads, answer FAQs, take orders, or book appointments — automatically, 24/7. Escalate to a human agent when needed.",
      icon: ICONS.chat,
    },
    {
      title: "Contact Management & CRM",
      description:
        "Import your existing contacts via CSV, segment them into smart lists, track conversation history, add notes, and assign contacts to team members — all in one inbox.",
      icon: ICONS.users,
    },
    {
      title: "Message Template Management",
      description:
        "Create, submit, and manage Meta-approved message templates for transactional notifications, order updates, appointment reminders, and promotional campaigns.",
      icon: ICONS.document,
    },
    {
      title: "Analytics & Reporting",
      description:
        "Track message delivery rates, read rates, reply rates, and campaign ROI. Identify your best-performing message templates and optimise your outreach over time.",
      icon: ICONS.chart,
    },
  ],
  process: [
    {
      step: "01",
      title: "Business Verification",
      duration: "Week 1–2",
      body: "We guide you through Meta Business Manager verification and WhatsApp Business Account creation. We've done this dozens of times and know exactly what documentation Meta requires.",
    },
    {
      step: "02",
      title: "Phone Number Registration",
      duration: "Week 2",
      body: "Register your business phone number on the WhatsApp Cloud API. We configure webhooks, test message delivery, and ensure your number is in the correct messaging tier.",
    },
    {
      step: "03",
      title: "Template Creation & Approval",
      duration: "Week 2–3",
      body: "We write your message templates in Meta's approved format and submit them for review. Marketing templates typically take 24–48 hours; utility templates are approved in minutes.",
    },
    {
      step: "04",
      title: "Contact Import & Segmentation",
      duration: "Week 3",
      body: "Import your existing contacts from CSV or your CRM. We set up segments based on your business logic — by city, product purchased, lead stage, or any other field.",
    },
    {
      step: "05",
      title: "Automation Setup",
      duration: "Week 3–4",
      body: "Build your chatbot flows and automated follow-up sequences. We test every path in the flow with real messages before going live.",
    },
    {
      step: "06",
      title: "Team Training & Handoff",
      duration: "Week 4–5",
      body: "We train your team on the platform, document every flow and template, and stay available for the first 30 days to handle any questions or adjustments.",
    },
  ],
  techStack: [
    { name: "Meta WhatsApp Cloud API", category: "Messaging" },
    { name: "Node.js", category: "Backend" },
    { name: "Fastify", category: "API" },
    { name: "PostgreSQL", category: "Database" },
    { name: "Redis", category: "Queue" },
    { name: "BullMQ", category: "Workers" },
    { name: "Socket.io", category: "Real-Time" },
    { name: "Next.js", category: "Web App" },
    { name: "OpenAI", category: "AI Assist" },
    { name: "Cloudflare R2", category: "Media" },
  ],
  faqs: [
    {
      q: "What is a WhatsApp CRM?",
      a: "A WhatsApp CRM is software built on the official WhatsApp Business API that gives your whole team a shared inbox, contact records with conversation history, broadcast campaigns, chatbot flows and analytics — so you manage customers on WhatsApp without handling chats one by one on a phone.",
    },
    {
      q: "How do I get started with the WhatsApp Business API?",
      a: "We handle the entire setup process — Meta Business Manager verification, WhatsApp Business Account creation, phone number registration, and webhook configuration. Most businesses are live within 2–3 weeks. You don't need a technical team on your side.",
    },
    {
      q: "How much does it cost to send WhatsApp messages?",
      a: "Meta charges per delivered message by category and recipient country code (conversation-based pricing ended on July 1, 2025). On India's INR rate card (+91), marketing templates are ₹0.8631, utility and domestic authentication templates are ₹0.1150, and each business phone number includes 1,000 free monthly service replies inside the 24-hour window (₹0.1150 after), plus 18% GST. International markets typically run $0.002–$0.09 USD per message, and our platform fee is separate with zero markup.",
    },
    {
      q: "Can I import my existing customer contacts?",
      a: "Yes. We support bulk import via CSV or Excel with custom field mapping. Contacts must have opted in to receive WhatsApp messages from your business — we'll walk you through compliant opt-in collection methods.",
    },
    {
      q: "Is this compliant with WhatsApp's policies?",
      a: "Yes. All templates go through Meta's approval process before use. We ensure your opt-in collection, template content, and message frequency follow WhatsApp's Business Messaging Policy. Non-compliance can result in number suspension, which we proactively help you avoid.",
    },
    {
      q: "How many messages can I send per day?",
      a: "Meta manages outbound limits at the Business Portfolio level (unique users reached per 24-hour rolling window). Portfolios start at 250, expand to 2,000 once Meta Business Verification (or quality delivery milestones) finishes, and automatically scale through 10,000 → 100,000 → Unlimited with a healthy quality rating.",
    },
    {
      q: "Can you automate lead follow-ups and connect WhatsApp CRM to our website or store?",
      a: "Yes. As a WhatsApp CRM agency, we connect lead forms, Razorpay/Shopify e-commerce orders, and existing CRMs directly into your WhatsApp CRM inbox so follow-ups, reminders, and order updates trigger automatically.",
    },
  ],
  relatedSlugs: ["whatsapp-business-api", "whatsapp-marketing-automation", "ai-solutions"],
};

export const metadata: Metadata = buildMetadata(DATA);

const RELATED = [
  { href: "/blog/whatsapp-crm-for-small-business", label: "WhatsApp CRM for small business: complete guide" },
  { href: "/blog/whatsapp-chatbot-development-guide", label: "WhatsApp chatbot development guide" },
  { href: "/blog/whatsapp-marketing-vs-email-marketing-india", label: "WhatsApp vs email marketing" },
  { href: "/blog/whatsapp-business-api-india-guide", label: "WhatsApp Business API guide" },
  { href: "/services/whatsapp-business-api", label: "WhatsApp Business API setup service" },
  { href: "/services/whatsapp-marketing-automation", label: "WhatsApp marketing automation" },
] as const;

export default function WhatsAppCRMPage(): JSX.Element {
  return <ServicePage data={DATA} extraLinks={RELATED} />;
}
