import type { JSX } from "react";
import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy",
  description: "Understand Conveys Information Technology's cancellation and refund policy before subscribing.",
  alternates: { canonical: "https://conveys.in/cancellation" },
  openGraph: { url: "https://conveys.in/cancellation" },
};

export default function CancellationPage(): JSX.Element {
  return (
    <LegalPageShell
      eyebrow="Legal"
      title="Cancellation & Refund Policy"
      intro="Please read this policy carefully before subscribing. By purchasing a plan, you acknowledge and agree to the terms outlined below."
      contactTitle="Have a Question?"
      contactSubtitle="If you have any concerns about this policy, contact us before subscribing."
      siblingLinks={[
        { href: "/privacy", label: "Privacy Policy" },
        { href: "/terms", label: "Terms of Service" },
      ]}
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">1</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Cancellation Policy</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              You may cancel your Conveys subscription at any time. Upon cancellation, your access to the platform continues until the end of the current billing period. After that date, your account will be deactivated and access will cease.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-orange-100 font-mono text-sm font-bold text-orange-700">2</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Refund Policy</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              All subscriptions require upfront payment. Conveys Information Technology maintains a <strong className="text-slate-800">strict no-refund policy</strong>. No refunds or credits will be issued for:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-orange-500">•</span>
                <span>Mid-cycle cancellations or unused portions of any billing period.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-orange-500">•</span>
                <span>Partial use of services regardless of how much of the plan was utilised.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-orange-500">•</span>
                <span>Change of mind or accidental purchases.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">3</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Meta / WhatsApp-Related Issues</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Conveys provides access to WhatsApp Business API through Meta&apos;s Cloud API infrastructure. We have no control over Meta&apos;s operational decisions, policies, or service interruptions. The following do not entitle you to a refund:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span>Account bans or number restrictions imposed by Meta or WhatsApp.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span>Platform outages or policy changes originating from Meta&apos;s systems.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">4</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Customer-Related Issues</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Service interruptions caused by the following customer-side factors are not eligible for refunds or liability claims:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span>User error or misconfiguration.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span>Violations of WhatsApp Business or Conveys platform policies.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span>Non-payment of messaging charges or third-party fees.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-200 font-mono text-sm font-bold text-slate-700">5</span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Consent</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              By subscribing to any Conveys plan, you confirm that you have read, understood, and agreed to this no-refund policy in its entirety, including all scenarios outlined above.
            </p>
          </div>
        </div>
      </div>
    </LegalPageShell>
  );
}
