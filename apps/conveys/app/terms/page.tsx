import type { JSX } from "react";
import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms and conditions governing use of Conveys Information Technology services.",
  alternates: { canonical: "https://conveys.in/terms" },
  openGraph: { url: "https://conveys.in/terms" },
};

const SIMPLE_CLAUSES = [
  {
    num: "5",
    title: "Payment Terms",
    body: "By submitting your payment details, you authorise Conveys Information Technology to charge the applicable fees for your selected plan. All fees are stated in Indian Rupees and are exclusive of applicable taxes.",
  },
  {
    num: "6",
    title: "Intellectual Property",
    body: "All content, trademarks, and other intellectual property on the Conveys platform are owned by Conveys Information Technology or its licensors. You may not use, copy, or distribute them without prior written permission.",
  },
  {
    num: "7",
    title: "Limitation of Liability",
    body: 'Services are provided "as is" and "as available" without warranties of any kind. Conveys Information Technology shall not be liable for any indirect, incidental, or consequential damages arising from your use of the platform.',
  },
  {
    num: "8",
    title: "Indemnification",
    body: "You agree to defend, indemnify, and hold harmless Conveys Information Technology and its affiliates from any claims, damages, or expenses arising from your use of the platform or your violation of these terms.",
  },
  {
    num: "9",
    title: "Changes to Terms",
    body: "We may update these Terms at any time. Changes take effect upon posting to this page. Continued use of the platform after changes constitutes your acceptance of the updated terms.",
  },
  {
    num: "10",
    title: "Governing Law",
    body: "These Terms are governed by the laws of India. Any disputes shall be resolved in the courts of competent jurisdiction in Mumbai, Maharashtra.",
  },
] as const;

export default function TermsPage(): JSX.Element {
  return (
    <LegalPageShell
      eyebrow="Legal"
      title="Terms of Service"
      badge="Last Updated: 1 September 2024"
      intro="Welcome to Conveys, operated by Conveys Information Technology. By accessing or using our platform, you agree to be bound by these Terms of Service. Please read them carefully before proceeding."
      contactTitle="Questions?"
      contactSubtitle="Reach out to us for any queries regarding these Terms of Service."
      siblingLinks={[
        { href: "/privacy", label: "Privacy Policy" },
        { href: "/cancellation", label: "Cancellation Policy" },
      ]}
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">1</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Acceptance of Terms</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              You must be at least 18 years old with the legal capacity to enter into a binding agreement. By using Conveys on behalf of an organisation, you represent that you have authority to bind that entity to these terms.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">2</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Services Offered</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Conveys provides WhatsApp Business API services, including message automation, customer engagement tools, and analytics. We reserve the right to modify, suspend, or discontinue any aspect of our offerings at any time.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">3</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">User Responsibilities</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">You agree to:</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span>Comply with all applicable laws and regulations.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span>Provide accurate and current registration information.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span>Refrain from spamming, phishing, or distributing malware through our platform.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">4</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Account Security</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              You are responsible for maintaining the confidentiality of your account credentials. Report any unauthorised access to us immediately at{" "}
              <a href="mailto:info@conveys.in" className="font-medium text-brand-cobalt hover:underline">info@conveys.in</a>.
            </p>
          </div>
        </div>
      </div>

      {SIMPLE_CLAUSES.map((c) => (
        <div key={c.num} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">{c.num}</span>
            <div>
              <h2 className="text-base font-bold text-slate-900">{c.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.body}</p>
            </div>
          </div>
        </div>
      ))}
    </LegalPageShell>
  );
}
