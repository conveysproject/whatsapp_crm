"use client";

import Link from "next/link";
import Image from "next/image";
import type { JSX } from "react";
import { TrackedLink } from "@/components/tracked-link";
import { trackEmailClick, trackPhoneClick } from "@/lib/analytics";

export function ConveysFooter(): JSX.Element {
  return (
    <footer className="border-t border-slate-800 bg-brand-navy text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="inline-flex items-center rounded-xl bg-white px-4 py-2.5 shadow-sm ring-1 ring-white/10"
            >
              <Image
                src="/conveys-logo.png"
                alt="Conveys Information Technology"
                width={170}
                height={50}
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
              Turning ideas into digital reality. In-house web engineering, mobile apps, official WhatsApp CRM automation, and AI systems built for businesses across India and worldwide.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                24-hr Quote SLA
              </span>
              <span className="inline-flex items-center rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-300">
                100% In-House Team
              </span>
            </div>
          </div>

          {/* Link Columns */}
          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-4">
            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">Company</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link href="/" className="transition hover:text-white">Home</Link></li>
                <li><Link href="/about" className="transition hover:text-white">About Us</Link></li>
                <li><Link href="/services" className="transition hover:text-white">All Services</Link></li>
                <li><Link href="/portfolio" className="transition hover:text-white">Portfolio</Link></li>
                <li><Link href="/blog" className="transition hover:text-white">Blog &amp; Guides</Link></li>
                <li><Link href="/locations" className="transition hover:text-white">Global Locations</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">Services</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link href="/services/web-development" className="transition hover:text-white">Web Development</Link></li>
                <li><Link href="/services/mobile-app-development" className="transition hover:text-white">Mobile App Development</Link></li>
                <li><Link href="/services/whatsapp-crm" className="transition hover:text-white">WhatsApp CRM</Link></li>
                <li><Link href="/services/ai-solutions" className="transition hover:text-white">AI Solutions</Link></li>
                <li><Link href="/services/site-migration" className="transition hover:text-white">Site Migration</Link></li>
                <li><Link href="/services/cloud-infrastructure-setup" className="transition hover:text-white">Cloud Infrastructure</Link></li>
                <li><Link href="/services/saas-product-development" className="transition hover:text-white">SaaS Development</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">Legal</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link href="/privacy" className="transition hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/terms" className="transition hover:text-white">Terms of Service</Link></li>
                <li><Link href="/cancellation" className="transition hover:text-white">Cancellation Policy</Link></li>
                <li><Link href="/data-deletion-status" className="transition hover:text-white">Data Deletion Status</Link></li>
                <li><Link href="/sitemap" className="transition hover:text-white">HTML Sitemap</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">Mumbai Studio</h2>
              <address className="mt-4 space-y-2.5 text-sm not-italic">
                <p className="text-slate-300">
                  SwaminarayanCity, Dombivli West
                  <br />
                  Mumbai, Maharashtra 421202
                </p>
                <p>
                  <TrackedLink
                    href="mailto:info@conveys.in"
                    onTrack={() => trackEmailClick("footer")}
                    className="text-sky-300 transition hover:text-white"
                  >
                    info@conveys.in
                  </TrackedLink>
                </p>
                <p>
                  <TrackedLink
                    href="tel:+919907072035"
                    onTrack={() => trackPhoneClick("footer")}
                    className="font-semibold text-white transition hover:text-sky-300"
                  >
                    +91 99070 72035
                  </TrackedLink>
                </p>
              </address>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row">
          <span>© {new Date().getFullYear()} Conveys Information Technology. All rights reserved.</span>
          <a href="#top" className="font-semibold text-sky-300 transition hover:text-white">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
