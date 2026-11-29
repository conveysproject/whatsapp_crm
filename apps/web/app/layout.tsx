import type { Metadata } from "next";
import Script from "next/script";
import type { JSX } from "react";
import { AuthProvider } from "@/lib/auth/client";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { organizationSchema } from "@/lib/docs/structured-data";
import "./globals.css";

const BASE = "https://wbmsg.com";

export const metadata: Metadata = {
  title: {
    default: "WBMSG — Zero-Markup WhatsApp Business API & CRM",
    template: "%s | WBMSG",
  },
  description:
    "WBMSG is a WhatsApp-first CRM built for Indian SMBs. Shared team inbox, Kanban deals, broadcast campaigns, visual automation flows, and AI smart replies with 0% Meta message markup and unlimited team seats.",
  metadataBase: new URL(BASE),
  openGraph: {
    type: "website",
    siteName: "WBMSG",
    title: "WBMSG — Zero-Markup WhatsApp Business API & CRM",
    description:
      "Shared team inbox, broadcast campaigns, visual flows, and AI smart replies via the official Meta WhatsApp Business API — with 0% Meta markup and unlimited team seats.",
    url: BASE,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "WBMSG — Zero-Markup WhatsApp CRM" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "WBMSG — Zero-Markup WhatsApp Business API & CRM",
    description:
      "Shared team inbox, campaigns, automation, and AI smart replies with 0% Meta markup and unlimited team members.",
    images: ["/og-image.png"],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    other: [{ rel: "manifest", url: "/site.webmanifest" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  return (
      <html lang="en">
        <body>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema()) }}
          />
          <QueryProvider><AuthProvider>{children}</AuthProvider></QueryProvider>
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
