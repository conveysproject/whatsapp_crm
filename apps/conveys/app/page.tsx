import type { JSX } from "react";
import type { Metadata } from "next";
import Script from "next/script";
import { ConveysFooter } from "@/components/conveys-footer";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysHome } from "@/components/conveys-home";
import { BLOG_POSTS } from "@/app/blog/data/posts";

export const metadata: Metadata = {
  title: "Conveys IT — Web Development, Mobile Apps & WhatsApp CRM Studio",
  description:
    "High-performance web development, iOS & Android mobile apps, official WhatsApp CRM automation, and AI solutions for businesses in India and worldwide. In-house Mumbai team. Fixed pricing.",
  alternates: {
    canonical: "https://conveys.in",
  },
  openGraph: {
    title: "Conveys IT — Web Development, Mobile Apps & WhatsApp CRM Studio",
    description:
      "In-house software engineering studio in Mumbai delivering fast websites, mobile apps, WhatsApp Business API CRM, and AI automation at transparent fixed pricing.",
    url: "https://conveys.in",
    images: [{ url: "/images/hero-showcase.jpg", width: 1408, height: 768, alt: "Conveys Information Technology digital engineering showcase" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "Conveys Information Technology",
  url: "https://conveys.in",
  image: "https://conveys.in/images/hero-showcase.jpg",
  logo: "https://conveys.in/conveys-logo.png",
  telephone: "+919907072035",
  email: "info@conveys.in",
  description:
    "Professional website development, web design, mobile app development, AI solutions, and WhatsApp CRM systems for businesses across India and globally.",
  address: {
    "@type": "PostalAddress",
    streetAddress: "SwaminarayanCity",
    addressLocality: "Dombivli West",
    addressRegion: "Maharashtra",
    postalCode: "421202",
    addressCountry: "IN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 19.2,
    longitude: 73.08,
  },
  areaServed: "Worldwide",
  priceRange: "$$",
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "IT & Software Engineering Services",
    itemListElement: [
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Website Development" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Web Design" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Mobile App Development" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "WhatsApp CRM & Business API" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "AI Solutions & LLM Integration" } },
    ],
  },
};

export default function HomePage(): JSX.Element {
  const featuredPosts = BLOG_POSTS.slice(0, 3).map((post) => ({
    slug: post.slug,
    title: post.title,
    description: post.description,
    category: post.category,
    readingTime: post.readingTime,
  }));

  return (
    <>
      <Script
        id="local-business-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ConveysHeader />
      <ConveysHome featuredPosts={featuredPosts} />
      <ConveysFooter />
    </>
  );
}
