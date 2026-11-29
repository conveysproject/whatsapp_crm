import type { JSX } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Data Deletion Status",
  description: "Check the status of your Facebook data deletion request.",
  alternates: { canonical: "https://conveys.in/data-deletion-status" },
  openGraph: { url: "https://conveys.in/data-deletion-status" },
};

export default async function DataDeletionStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}): Promise<JSX.Element> {
  const { code } = await searchParams;

  return (
    <LegalPageShell
      eyebrow="Privacy"
      title="Data Deletion Status"
      intro="Verify your Meta / Facebook data deletion confirmation code or submit a manual data deletion request."
      contactTitle="Need Manual Assistance?"
      contactSubtitle="Email info@conveys.in with the subject line Data Deletion Request and we will process it within 30 days."
      siblingLinks={[
        { href: "/privacy", label: "Privacy Policy" },
        { href: "/terms", label: "Terms of Service" },
      ]}
    >
      {code ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <p className="text-base font-semibold text-emerald-900">
            Your deletion request has been received.
          </p>
          <p className="mt-2 text-sm text-emerald-800">
            Confirmation code:{" "}
            <span className="font-mono font-semibold">{code}</span>
          </p>
          <p className="mt-3 text-sm text-emerald-800">
            All personal data associated with your account will be permanently deleted within 30 days. You will not receive a separate confirmation email once deletion is complete.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <p className="text-base font-semibold text-slate-800">
            No confirmation code provided.
          </p>
          <p className="mt-2 text-sm text-slate-600">
            If you submitted a data deletion request via Facebook, you should have received a confirmation link containing a unique code. Please use that link to check your deletion status.
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">What data is deleted?</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
          <li>Your Facebook user ID and associated login data</li>
          <li>Any profile information imported from Facebook</li>
          <li>Activity logs tied to your account</li>
        </ul>

        <h2 className="mt-6 text-lg font-bold text-slate-900">How to request deletion manually</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          You can also request deletion by emailing{" "}
          <a href="mailto:info@conveys.in" className="font-semibold text-brand-cobalt underline">
            info@conveys.in
          </a>{" "}
          with the subject line <strong>Data Deletion Request</strong>. Include the email address associated with your account. We will process your request within 30 days.
        </p>

        <p className="mt-4 text-sm text-slate-500">
          For more information, see our{" "}
          <Link href="/privacy" className="font-semibold text-brand-cobalt underline hover:text-brand-royal">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </LegalPageShell>
  );
}
