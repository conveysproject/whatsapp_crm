import type { MetadataRoute } from "next";

const BASE_URL = "https://wbmsg.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/docs/", "/sign-up"],
        disallow: [
          "/c/",
          "/dashboard/",
          "/admin/",
          "/api/",
          "/onboarding/",
          "/setup/",
          "/invitations/",
          "/client-invitations/",
          "/sign-in",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
