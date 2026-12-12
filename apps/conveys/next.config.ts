import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.conveys.in" }],
        destination: "https://conveys.in/:path*",
        permanent: true,
      },
      {
        source: "/index.html",
        destination: "/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "header", key: "x-forwarded-proto", value: "http" }],
        destination: "https://conveys.in/:path*",
        permanent: true,
      },
      // Legacy WordPress feed / taxonomy routes observed in Search Console 404 crawl logs
      { source: "/feed", destination: "/", permanent: true },
      { source: "/feed/:path*", destination: "/", permanent: true },
      { source: "/comments/feed", destination: "/blog", permanent: true },
      { source: "/comments/feed/:path*", destination: "/blog", permanent: true },
      { source: "/product-category/:path*", destination: "/services", permanent: true },
      { source: "/product-tag/:path*", destination: "/services", permanent: true },
      { source: "/product/:path*", destination: "/services", permanent: true },
      { source: "/shop", destination: "/services", permanent: true },
      { source: "/shop/:path*", destination: "/services", permanent: true },
      { source: "/category/:path*", destination: "/blog", permanent: true },
      { source: "/tag/:path*", destination: "/blog", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/opengraph-image",
        headers: [{ key: "X-Robots-Tag", value: "noindex, noimageindex" }],
      },
      {
        source: "/opengraph-image/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, noimageindex" }],
      },
      {
        source: "/favicon/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, noimageindex" }],
      },
      {
        source: "/favicon.ico",
        headers: [{ key: "X-Robots-Tag", value: "noindex, noimageindex" }],
      },
    ];
  },
};

export default nextConfig;
