import localFont from "next/font/local";

/**
 * Self-hosted variable Bricolage Grotesque (`--font-br`, weights 200–800) and
 * DM Sans (`--font-dm`, weights 100–900).
 * Self-hosting via `next/font/local` avoids Next 15's `next/font/google` loader
 * crash (`loader.js:122`) when Google Fonts CSS2 returns extensionless URLs.
 */
export const bricolage = localFont({
  src: "../app/fonts/bricolage-grotesque-latin.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-br",
});

export const dmSans = localFont({
  src: "../app/fonts/dm-sans-latin.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-dm",
});
