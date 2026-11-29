import type { JSX } from "react";
import type { Metadata } from "next";
import { ServicePage, buildMetadata } from "@/components/service-page";
import { ICONS, type ServiceData } from "@/lib/services-data";

const DATA: ServiceData = {
  slug: "ai-solutions",
  column: "Digital & IT Solutions",
  title: "AI Solutions & LLM Integration",
  tagline: "AI That Solves Real Business Problems",
  metaTitle: "AI Solutions & Custom Chatbot Development | Fixed Pricing",
  metaDescription:
    "Practical AI solutions for businesses in India & worldwide — custom AI chatbots, invoice OCR, private RAG knowledge bases & workflow automation. Prototype in 2 weeks.",
  overview: [
    "We build AI solutions that cut operational costs, automate repetitive work, and surface insights from your data — using Claude, GPT-4, and purpose-built pipelines tailored to your business.",
    "Practical AI for real business operations — not experiments, not demos.",
  ],
  offerings: [
    {
      title: "AI Chatbots & Virtual Assistants",
      description:
        "Intelligent chatbots for customer support, lead qualification, and internal helpdesks. Trained on your business knowledge base and integrated into your website, WhatsApp, or internal tools.",
      icon: ICONS.chat,
    },
    {
      title: "Document Processing & Data Extraction",
      description:
        "Automate the extraction of structured data from invoices, purchase orders, contracts, and forms. Connect to your accounting software or ERP to eliminate manual data entry.",
      icon: ICONS.document,
    },
    {
      title: "LLM Integration & RAG Systems",
      description:
        "Connect Claude, GPT-4, or Gemini to your internal data using Retrieval-Augmented Generation (RAG). Let your team ask questions against private databases, PDFs, and knowledge bases.",
      icon: ICONS.sparkle,
    },
    {
      title: "AI-Powered Analytics",
      description:
        "Turn raw business data into natural-language insights. Ask your sales data questions in plain English, get automated weekly summaries, or detect anomalies before they become problems.",
      icon: ICONS.chart,
    },
    {
      title: "Recommendation Engines",
      description:
        "Product recommendations, content personalisation, and next-best-action suggestions — trained on your customers' behaviour and deployed into your existing storefront or app.",
      icon: ICONS.bolt,
    },
    {
      title: "AI Workflow Automation",
      description:
        "Automate multi-step business processes — invoice approval chains, content generation pipelines, customer onboarding sequences — using AI agents that act, decide, and escalate intelligently.",
      icon: ICONS.cube,
    },
  ],
  process: [
    {
      step: "01",
      title: "Problem Definition",
      duration: "Week 1",
      body: "We identify the specific operational problem AI should solve — not 'use AI somewhere', but 'reduce invoice processing time from 3 days to 10 minutes'. Clear outcome, measurable success.",
    },
    {
      step: "02",
      title: "Data & Feasibility Assessment",
      duration: "Week 1–2",
      body: "We assess the quality, volume, and structure of your data. We tell you honestly what AI can and cannot do with what you have — before you spend any money on development.",
    },
    {
      step: "03",
      title: "Prototype",
      duration: "Week 2–4",
      body: "A working prototype in your hands within two weeks. We use the right model for the job (Claude for reasoning tasks, GPT-4 for general tasks, specialised models for vision/audio) and test accuracy against your real data.",
    },
    {
      step: "04",
      title: "Integration",
      duration: "Week 4–7",
      body: "Connect the AI to your existing systems via API, webhook, or direct database access. We build human-in-the-loop workflows for decisions that require oversight.",
    },
    {
      step: "05",
      title: "Testing & Accuracy Tuning",
      duration: "Week 7–8",
      body: "Evaluate performance on edge cases, adversarial inputs, and real production scenarios. Adjust prompts, retrieval strategies, and guardrails until accuracy meets your requirements.",
    },
    {
      step: "06",
      title: "Deployment & Monitoring",
      duration: "Week 8–9",
      body: "Production deployment with logging, performance monitoring, cost tracking, and automatic alerts when the model's behaviour changes. AI systems need ongoing attention — we provide it.",
    },
  ],
  techStack: [
    { name: "Claude (Anthropic)", category: "LLM" },
    { name: "GPT-4o", category: "LLM" },
    { name: "Gemini", category: "LLM" },
    { name: "LangChain", category: "Orchestration" },
    { name: "Python 3.11", category: "Language" },
    { name: "FastAPI", category: "API" },
    { name: "Pinecone", category: "Vector DB" },
    { name: "pgvector", category: "Vector DB" },
    { name: "Whisper", category: "Audio AI" },
    { name: "Tesseract OCR", category: "Document AI" },
    { name: "PostgreSQL", category: "Database" },
    { name: "Redis", category: "Cache" },
  ],
  faqs: [
    {
      q: "Do you train custom AI models from scratch?",
      a: "Rarely. Training a large model from scratch costs millions of dollars and requires massive datasets. For most business problems, we get better results by prompt-engineering or fine-tuning existing models (Claude, GPT-4, Gemini) on your specific data. We'll tell you honestly when a custom model is justified versus when it's overkill.",
    },
    {
      q: "Where is our business data stored when you use AI APIs?",
      a: "We give you full control. For Anthropic and OpenAI APIs, data is processed in transit but not used for training (with enterprise agreements). For sensitive data, we can deploy open-source models on your own infrastructure so data never leaves your environment. We document exactly how each piece of data flows.",
    },
    {
      q: "Can the AI integrate with our existing software?",
      a: "Yes. We integrate with any system that has a REST API, database access, or file export capability. We've connected AI pipelines to Tally, Zoho CRM, Shopify, custom ERPs, Google Sheets, and WhatsApp. If your software doesn't have an API, we build a lightweight connector.",
    },
    {
      q: "How accurate will the AI responses be?",
      a: "Accuracy depends heavily on the use case and data quality. For structured extraction tasks (invoices, forms), we regularly achieve 95%+ accuracy. For open-ended tasks, we build human review steps into critical paths. We always measure accuracy on your real data during the prototype phase — before any production commitment.",
    },
    {
      q: "Which LLM do you recommend for business use?",
      a: "We typically recommend Claude (Anthropic) for tasks requiring careful reasoning, document analysis, and nuanced responses — it follows instructions precisely and handles long documents well. For general chat and code generation, GPT-4o is also excellent. We benchmark both on your specific use case and recommend based on performance and cost.",
    },
  ],
  relatedSlugs: ["web-development", "whatsapp-crm", "custom-software-development"],
};

export const metadata: Metadata = buildMetadata(DATA);

export default function AISolutionsPage(): JSX.Element {
  return (
    <ServicePage
      data={DATA}
      extraLinks={[
        { href: "/blog/ai-llm-integration-indian-business", label: "How to integrate AI & LLMs into your business" },
        { href: "/blog/business-process-automation-guide", label: "Business process automation guide" },
      ]}
    />
  );
}
