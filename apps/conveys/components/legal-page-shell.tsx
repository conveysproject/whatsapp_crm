import type { JSX, ReactNode } from "react";
import Link from "next/link";
import { ConveysHeader } from "@/components/conveys-header";
import { ConveysFooter } from "@/components/conveys-footer";

interface LegalPageShellProps {
  eyebrow: string;
  title: string;
  badge?: string;
  intro: string;
  contactTitle: string;
  contactSubtitle: string;
  siblingLinks: ReadonlyArray<{ href: string; label: string }>;
  children: ReactNode;
}

export function LegalPageShell({
  eyebrow,
  title,
  badge,
  intro,
  contactTitle,
  contactSubtitle,
  siblingLinks,
  children,
}: LegalPageShellProps): JSX.Element {
  return (
    <>
      <ConveysHeader />

      <section className="bg-brand-navy bg-tech-grid py-14 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-400">
            <Link href="/" className="hover:text-white">Home</Link>
            <span>/</span>
            <span className="text-slate-200">{title}</span>
          </nav>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-300">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
          <div className="mt-4 flex flex-wrap gap-2">
            {badge && (
              <span className="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 font-mono text-xs font-semibold text-sky-300">
                {badge}
              </span>
            )}
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
              Conveys Information Technology
            </span>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-slate-300 sm:text-base">{intro}</p>
        </div>
      </section>

      <main id="main-content" className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-4">{children}</div>

        <div className="mt-8 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-navy via-brand-royal to-brand-cobalt p-6 text-white shadow-card">
          <h2 className="text-base font-bold">{contactTitle}</h2>
          <p className="mt-1 text-sm text-blue-100">{contactSubtitle}</p>
          <div className="mt-4 space-y-1 text-sm text-blue-100">
            <p className="font-semibold text-white">Conveys Information Technology</p>
            <p>SwaminarayanCity, Dombivli West, Mumbai 421202</p>
            <p>
              <a href="mailto:info@conveys.in" className="underline hover:text-white">info@conveys.in</a>
            </p>
            <p>
              <a href="tel:+919907072035" className="underline hover:text-white">+91 99070 72035</a>
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-5 text-sm font-semibold">
          <Link href="/" className="text-brand-cobalt hover:text-brand-royal">← Back to home</Link>
          {siblingLinks.map((link) => (
            <Link key={link.href} href={link.href} className="text-slate-500 hover:text-brand-cobalt">
              {link.label}
            </Link>
          ))}
        </div>
      </main>

      <ConveysFooter />
    </>
  );
}
