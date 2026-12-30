import type { Metadata } from "next";
import { SITE_CONFIG, isLiveSiteMode } from "./siteConfig";

/**
 * Emits robots directives driven strictly by SITE_MODE:
 * - "demo" (default): noindex, nofollow
 * - "live": index, follow
 */
export function getSiteRobotsMetadata(): Metadata["robots"] {
  if (isLiveSiteMode()) {
    return {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    };
  }
  return {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  };
}

/** Builds a clean absolute URL on SITE_CONFIG.siteUrl */
export function absoluteUrl(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_CONFIG.siteUrl}${clean}`;
}

/**
 * Builds Organization JSON-LD (always true data only — zero fake phone, address, price or ratings).
 * Emits LocalBusiness ONLY when isSampleData === false AND real street/city/phone exist in config.
 */
export function buildOrganizationJsonLd(): Record<string, unknown> {
  const hasRealLocal =
    !SITE_CONFIG.isSampleData &&
    Boolean(
      SITE_CONFIG.realBusiness.streetAddress &&
        SITE_CONFIG.realBusiness.city &&
        SITE_CONFIG.realBusiness.phone
    );

  const base: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": hasRealLocal ? ["Organization", "LocalBusiness"] : "Organization",
    name: SITE_CONFIG.brandName,
    url: SITE_CONFIG.siteUrl,
    description: SITE_CONFIG.tagline,
    logo: absoluteUrl("/icon"),
  };

  if (hasRealLocal) {
    base.telephone = SITE_CONFIG.realBusiness.phone;
    base.address = {
      "@type": "PostalAddress",
      streetAddress: SITE_CONFIG.realBusiness.streetAddress,
      addressLocality: SITE_CONFIG.realBusiness.city,
      addressRegion: SITE_CONFIG.realBusiness.region || undefined,
      postalCode: SITE_CONFIG.realBusiness.postalCode || undefined,
      addressCountry: SITE_CONFIG.realBusiness.countryCode || "IN",
    };
  }

  return base;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function buildBreadcrumbJsonLd(
  items: BreadcrumbItem[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.label,
      ...(item.href ? { item: absoluteUrl(item.href) } : {}),
    })),
  };
}
