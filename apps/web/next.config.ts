import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  transpilePackages: ["@WBMSG/shared"],
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.wbmsg.com" }],
        destination: "https://wbmsg.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "header", key: "x-forwarded-proto", value: "http" }],
        destination: "https://wbmsg.com/:path*",
        permanent: true,
      },
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/&", destination: "/", permanent: true },
      { source: "/%26", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/sign-in", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/sign-in/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/sign-up", headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }] },
      { source: "/sign-up/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }] },
      { source: "/forgot-password", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/reset-password", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/invitations/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/client-invitations/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/c/:slug/sign-in", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/c/:slug/forgot-password", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      {
        source: "/docs/:category/:slug/:og(opengraph-image[^/]*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, noimageindex" }],
      },
      {
        source: "/widget/v1/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          { key: "Cache-Control", value: "public, max-age=300, stale-while-revalidate=3600" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  silent: true,
  disableLogger: true,
  sourcemaps: { disable: true },
});
