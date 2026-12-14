import type { ReactNode, JSX } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { ConveysWhatsAppWidget } from "@/components/whatsapp-widget";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-conveys",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://conveys.in"),
  title: {
    default: "Conveys IT — Web Development, Mobile Apps, WhatsApp CRM & AI Solutions",
    template: "%s | Conveys IT",
  },
  description:
    "In-house software engineering studio in Mumbai building fast web apps, iOS & Android apps, official WhatsApp CRM automation, and AI solutions at fixed pricing.",
  keywords: [
    "web development agency",
    "website design and development",
    "custom software development",
    "SaaS product development",
    "mobile app development agency",
    "cross-platform app development",
    "WhatsApp CRM software",
    "WhatsApp Business API",
    "AI solutions for business",
    "ecommerce development agency",
  ],
  authors: [{ name: "Conveys Information Technology", url: "https://conveys.in" }],
  creator: "Conveys Information Technology",
  publisher: "Conveys Information Technology",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
  },
  openGraph: {
    title: "Conveys IT — Web Development, Mobile Apps, WhatsApp CRM & AI Solutions",
    description:
      "In-house software engineering studio in Mumbai building fast web apps, mobile apps, WhatsApp CRM automation, and AI solutions. Get a scoped fixed-price quote within 24 hours.",
    url: "https://conveys.in",
    siteName: "Conveys Information Technology",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Conveys IT — Web Development, Mobile Apps, WhatsApp CRM & AI Solutions",
    description:
      "In-house web development, mobile apps, WhatsApp CRM, and AI solutions for businesses across India and worldwide.",
  },
  verification: {
    other: {
      "msvalidate.01": process.env.NEXT_PUBLIC_BING_VERIFY ?? "",
    },
  },
  icons: {
    icon: [
      { url: "/favicon/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon/favicon.ico" },
    ],
    shortcut: "/favicon/favicon.ico",
    apple: [{ url: "/favicon/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/favicon/site.webmanifest",
  appleWebApp: {
    title: "Conveys IT",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://conveys.in/#organization",
      name: "Conveys Information Technology",
      alternateName: ["Conveys", "Conveys IT"],
      url: "https://conveys.in",
      logo: "https://conveys.in/conveys-logo.png",
      image: "https://conveys.in/images/hero-showcase.jpg",
      foundingDate: "2022",
      email: "info@conveys.in",
      telephone: "+919907072035",
      address: {
        "@type": "PostalAddress",
        streetAddress: "SwaminarayanCity",
        addressLocality: "Dombivli West",
        addressRegion: "Maharashtra",
        postalCode: "421202",
        addressCountry: "IN",
      },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+919907072035",
        contactType: "sales",
        email: "info@conveys.in",
        areaServed: "Worldwide",
        availableLanguage: ["English", "Hindi"],
      },
      areaServed: { "@type": "AdministrativeArea", name: "Worldwide" },
      description:
        "Custom software development company. We build web applications, mobile apps, WhatsApp CRM solutions, AI-powered tools, and SaaS products for SMBs and startups globally.",
      sameAs: ["https://wbmsg.com"],
    },
    {
      "@type": "WebSite",
      "@id": "https://conveys.in/#website",
      url: "https://conveys.in",
      name: "Conveys Information Technology",
      publisher: { "@id": "https://conveys.in/#organization" },
    },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body id="top" className="min-h-screen bg-white font-sans text-slate-900">
        {children}

        {/* WhatsApp Chat Widget (uses WBMSG hosted embed if token env is set, else built-in launcher) */}
        {process.env.NEXT_PUBLIC_CHAT_WIDGET_TOKEN ? (
          <Script
            src={`${(process.env.NEXT_PUBLIC_CHAT_WIDGET_ORIGIN ?? "https://wbmsg.com").replace(/\/$/, "")}/widget/v1/widget.js`}
            data-token={process.env.NEXT_PUBLIC_CHAT_WIDGET_TOKEN}
            strategy="afterInteractive"
          />
        ) : (
          <ConveysWhatsAppWidget />
        )}

        {/* Tawk.to Live Chat */}
        <Script id="tawk-to" strategy="afterInteractive">
          {`
            window.Tawk_API = window.Tawk_API || {};
            if (!window.__tawkLoaded) {
              window.__tawkLoaded = true;
              window.Tawk_LoadStart = new Date();
              (function () {
                var s1 = document.createElement("script"), s0 = document.getElementsByTagName("script")[0];
                s1.async = true;
                s1.src = "https://embed.tawk.to/6a8d9f787f08c0344498a708/1k0sjdsk2";
                s1.charset = "UTF-8";
                s1.setAttribute("crossorigin", "*");
                s0.parentNode.insertBefore(s1, s0);
              })();
            }
          `}
        </Script>

        {/* Google Analytics 4 */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-4Q09E6BQC1"
          strategy="afterInteractive"
        />
        <Script id="gtag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-4Q09E6BQC1', {
              send_page_view: true,
              allow_google_signals: true,
              allow_ad_personalization_signals: false
            });
          `}
        </Script>

        {/* Microsoft Clarity — sign up free at clarity.microsoft.com, add NEXT_PUBLIC_CLARITY_ID to Vercel env vars */}
        {process.env.NEXT_PUBLIC_CLARITY_ID && (
          <Script id="clarity-init" strategy="afterInteractive">
            {`
              (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window,document,"clarity","script","${process.env.NEXT_PUBLIC_CLARITY_ID}");
            `}
          </Script>
        )}
      </body>
    </html>
  );
}
