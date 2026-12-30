import type { MetadataRoute } from "next";
import { SITE_CONFIG, isLiveSiteMode } from "@/lib/siteConfig";

export default function robots(): MetadataRoute.Robots {
  const live = isLiveSiteMode();

  return {
    rules: live
      ? {
          userAgent: "*",
          allow: "/",
          disallow: ["/api/"],
        }
      : {
          userAgent: "*",
          disallow: "/",
        },
    sitemap: `${SITE_CONFIG.siteUrl}/sitemap.xml`,
  };
}
