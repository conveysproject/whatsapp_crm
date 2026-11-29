import type { JSX } from "react";
import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Conveys Information Technology collects, uses, and protects your personal data.",
  alternates: { canonical: "https://conveys.in/privacy" },
  openGraph: { url: "https://conveys.in/privacy" },
};

const SECTIONS = [
  {
    num: "2",
    title: "How We Use Your Information",
    body: "Data is used to operate and improve our services, communicate with users, distribute product updates, analyse usage patterns, and resolve technical concerns.",
  },
  {
    num: "3",
    title: "Legal Basis for Processing",
    body: "Processing relies on user consent, contract necessity, legal compliance, and legitimate business interests.",
  },
  {
    num: "4",
    title: "Data Sharing and Disclosure",
    body: "Personal data is shared only with your permission, through trusted service partners bound by confidentiality, for legal compliance, or to protect the rights and safety of our users.",
  },
  {
    num: "5",
    title: "Data Security",
    body: "We implement industry-standard security measures to protect your data. Please note that no method of transmission over the internet or electronic storage is 100% secure.",
  },
  {
    num: "6",
    title: "Data Retention",
    body: "We retain your data only for as long as necessary to fulfil the purposes for which it was collected, or as required by applicable law.",
  },
  {
    num: "7",
    title: "Your Rights",
    body: "Depending on your location, you may have the right to access, correct, delete, restrict, port, or object to the processing of your personal data. Contact us to exercise any of these rights.",
  },
  {
    num: "8",
    title: "Changes to This Policy",
    body: "We may update this Privacy Policy from time to time. Changes are posted on this page and take effect immediately. Please review periodically.",
  },
] as const;

export default function PrivacyPage(): JSX.Element {
  return (
    <LegalPageShell
      eyebrow="Legal"
      title="Privacy Policy"
      badge="Effective: 1 August 2024"
      intro="Conveys Information Technology is committed to safeguarding your privacy. This policy outlines how we collect, use, disclose, and protect your information when you use our services."
      contactTitle="Contact Us"
      contactSubtitle="For privacy-related queries or to exercise your data rights, reach out to us."
      siblingLinks={[
        { href: "/terms", label: "Terms of Service" },
        { href: "/cancellation", label: "Cancellation Policy" },
      ]}
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">
            1
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Information We Collect</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">We gather the following types of information:</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span><strong className="text-slate-800">Personal Data:</strong> Name, email address, phone number, company information, and any other information you provide directly.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span><strong className="text-slate-800">Automatically Collected:</strong> IP addresses, browser details, operating system data, and usage patterns.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex-shrink-0 text-brand-cobalt">•</span>
                <span><strong className="text-slate-800">Third-Party Data:</strong> Information shared through WhatsApp per their privacy terms.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {SECTIONS.map((s) => (
        <div key={s.num} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 font-mono text-sm font-bold text-brand-cobalt">
              {s.num}
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
            </div>
          </div>
        </div>
      ))}
    </LegalPageShell>
  );
}
