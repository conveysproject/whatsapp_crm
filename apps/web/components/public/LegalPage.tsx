import type { JSX, ReactNode } from "react";
import { MarketingHeader, MarketingFooter } from "@/components/public/MarketingChrome";

export const LEGAL_LINKS: Array<{ href: string; label: string }> = [
  { href: "/terms", label: "Terms and Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Refund Policy" },
  { href: "/cancellation-policy", label: "Cancellation Policy" },
  { href: "/contact", label: "Contact Us" },
];

interface Props {
  title: string;
  updated: string;
  children: ReactNode;
}

/** Shared frame for the public legal pages: readable column, link back home, and the full marketing header and footer. */
export function LegalPage({ title, updated, children }: Props): JSX.Element {
  return (
    <div className="min-h-screen bg-[#F6FBF8] text-slate-800 flex flex-col">
      <MarketingHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-10">
          <h1 className="text-3xl font-bold tracking-tight text-[#061B14]">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">Last updated: {updated}</p>
          <div className="mt-8 space-y-6 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-[#061B14] [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_a]:text-[#088252] [&_a]:underline">
            {children}
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
