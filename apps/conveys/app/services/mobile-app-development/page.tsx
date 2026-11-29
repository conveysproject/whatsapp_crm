import type { JSX } from "react";
import type { Metadata } from "next";
import { ServicePage, buildMetadata } from "@/components/service-page";
import { ICONS, type ServiceData } from "@/lib/services-data";

const DATA: ServiceData = {
  slug: "mobile-app-development",
  column: "IT Software Consultancy",
  title: "Mobile App Development",
  tagline: "Native Apps Your Users Will Actually Love",
  metaTitle: "Mobile App Development Company | iOS & Android",
  metaDescription:
    "iOS and Android mobile app development for businesses — React Native, Expo, and native Swift/Kotlin. App Store submission included. Fixed pricing.",
  overview: [
    "iOS and Android apps built for real-world performance. We own the full lifecycle from UX design and development to QA testing and App Store submission — all under one roof.",
    "From consumer apps to enterprise tools — we build apps people actually use.",
  ],
  offerings: [
    {
      title: "iOS App Development",
      description:
        "Native Swift apps designed to meet Apple's Human Interface Guidelines. We target the latest iOS versions and handle App Store submission and review end-to-end.",
      icon: ICONS.phone,
    },
    {
      title: "Android App Development",
      description:
        "Kotlin-powered Android apps optimised for the full device ecosystem — phones, tablets, and foldables. Published to Google Play with full release management.",
      icon: ICONS.server,
    },
    {
      title: "Cross-Platform with React Native",
      description:
        "One codebase, both platforms. React Native with Expo delivers near-native performance for most business apps while significantly reducing cost and time-to-market.",
      icon: ICONS.refresh,
    },
    {
      title: "UX Design & Prototyping",
      description:
        "User research, information architecture, wireframes, and high-fidelity Figma prototypes — tested with real users before a line of code is written.",
      icon: ICONS.pencil,
    },
    {
      title: "Backend & API Integration",
      description:
        "REST and GraphQL API development, push notification services, real-time data sync, authentication, and third-party service integrations (payment gateways, maps, CRM).",
      icon: ICONS.link,
    },
    {
      title: "QA Testing & App Store Submission",
      description:
        "Automated and manual QA across real devices. We handle the complete App Store and Google Play submission process including screenshots, descriptions, and compliance.",
      icon: ICONS.check,
    },
  ],
  process: [
    {
      step: "01",
      title: "Discovery & Research",
      duration: "Week 1",
      body: "User research, competitive analysis, and feature prioritisation. We define the MVP scope so you launch fast and validate early — not over-engineered from day one.",
    },
    {
      step: "02",
      title: "UX Design",
      duration: "Week 2–3",
      body: "User flows, information architecture, and interactive Figma prototypes. We test the prototype with real users and iterate before development begins.",
    },
    {
      step: "03",
      title: "Development Sprints",
      duration: "Week 3–10",
      body: "Two-week sprints with testable builds delivered after each sprint. You install the beta app and give direct feedback — no waiting until the end to see results.",
    },
    {
      step: "04",
      title: "QA & Device Testing",
      duration: "Week 10–12",
      body: "Testing on 10+ real iOS and Android devices covering different screen sizes, OS versions, and network conditions. Performance profiling and crash testing included.",
    },
    {
      step: "05",
      title: "App Store Submission",
      duration: "Week 12–13",
      body: "We handle the full submission: Apple App Store (typically 1–3 day review) and Google Play (1–7 day review). We've never had a first-time rejection for policy violations.",
    },
    {
      step: "06",
      title: "Post-Launch Support",
      duration: "Ongoing",
      body: "3-month free bug-fix period. We monitor crash analytics (Sentry), handle OS update compatibility, and can plan the next feature release cycle.",
    },
  ],
  techStack: [
    { name: "React Native", category: "Framework" },
    { name: "Expo", category: "Toolchain" },
    { name: "Swift", category: "iOS Native" },
    { name: "Kotlin", category: "Android Native" },
    { name: "TypeScript", category: "Language" },
    { name: "Firebase", category: "Backend" },
    { name: "Fastify", category: "API" },
    { name: "PostgreSQL", category: "Database" },
    { name: "Sentry", category: "Monitoring" },
    { name: "Razorpay SDK", category: "Payments" },
    { name: "Clerk Auth", category: "Auth" },
    { name: "Figma", category: "Design" },
  ],
  faqs: [
    {
      q: "Do you build for iOS only, Android only, or both?",
      a: "We build for both platforms. For most business apps, we use React Native with Expo — a single codebase that runs on both iOS and Android with near-native performance. This significantly reduces development cost. If your app requires platform-specific features unavailable in React Native (advanced AR, hardware integrations), we build native Swift/Kotlin.",
    },
    {
      q: "How long does App Store approval take?",
      a: "Apple App Store reviews typically take 1–3 business days for new apps and 1 day for updates. Google Play reviews take 1–7 days for new apps. We submit all required metadata, screenshots, and privacy policy upfront to avoid review delays.",
    },
    {
      q: "Can you integrate with our existing backend or software?",
      a: "Yes. We integrate with any backend that has a REST or GraphQL API. If your existing system doesn't have an API, we can build a lightweight API layer on top of it. We've integrated with Tally, Salesforce, Shopify, and custom-built backends.",
    },
    {
      q: "Do you design the UI/UX, or do we need to provide designs?",
      a: "Full UI/UX design is included in every project. We do the user research, create wireframes, build interactive prototypes in Figma, and test with real users — all before development begins. If you already have designs, we can work from them.",
    },
    {
      q: "What happens after launch if the app needs updates?",
      a: "We provide a 3-month free bug-fix period after launch. For ongoing development — new features, OS compatibility updates, or performance improvements — we offer monthly retainer plans or project-based billing for specific features.",
    },
  ],
  relatedSlugs: ["whatsapp-crm", "cross-platform-development", "ui-ux-design"],
};

export const metadata: Metadata = buildMetadata(DATA);

export default function MobileAppDevelopmentPage(): JSX.Element {
  return (
    <ServicePage
      data={DATA}
      extraLinks={[
        { href: "/blog/cross-platform-vs-native-app-development", label: "Cross-platform vs native app development guide" },
        { href: "/blog/ios-android-cross-platform-india-startups", label: "iOS vs Android vs Cross-Platform for startups" },
      ]}
    />
  );
}
