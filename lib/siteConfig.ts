export type SiteMode = "demo" | "live";

/**
 * Reads SITE_MODE dynamically at runtime/build time.
 * Defaults to "demo" (emits noindex) unless explicitly set to "live".
 */
export function getSiteMode(): SiteMode {
  return process.env.SITE_MODE?.trim().toLowerCase() === "live"
    ? "live"
    : "demo";
}

export function isLiveSiteMode(): boolean {
  return getSiteMode() === "live";
}

/**
 * Single centralized business configuration for StampCraft Demo.
 * Keep isSampleData = true until real shop details are configured.
 */
export const SITE_CONFIG = {
  brandName: "StampCraft Demo",
  tagline:
    "Custom pre-inked, rubber, self-inking, date, numbering, and blind embosser studio.",
  footerDemoLine: "Demo project with sample data",
  isSampleData: true,

  // Read public site URL from environment variable (falls back cleanly for Vercel zero-env deploys)
  siteUrl: (
    process.env.NEXT_PUBLIC_SITE_URL || "https://stampcraft-demo.vercel.app"
  ).replace(/\/+$/, ""),

  // Business contact & hours (marked SAMPLE in UI until real details are added)
  hours: {
    weekdays: "Mon – Sat: 10:00 AM – 7:00 PM",
    weekend: "Sunday: Closed",
    note: "Same-day digital proofs for sample previews",
  },
  serviceArea: {
    pickup: "Studio counter pickup",
    shipping: "Metro & pan-India courier",
    note: "Sample city & zones",
  },
  contact: {
    email: "hello@stampcraft-demo.example",
    address: "Sample Print Desk, Industrial Layout",
    note: "No real phone or address listed",
  },

  // Populate only when going live with a real shop — LocalBusiness JSON-LD is emitted
  // ONLY when isSampleData is false AND realStreetAddress + realCity + realPhone are set.
  realBusiness: {
    streetAddress: "",
    city: "",
    region: "",
    postalCode: "",
    countryCode: "IN",
    phone: "",
  },

  // Optional Google review URL. When empty, the "Leave a review" button is hidden.
  googleReviewUrl: (process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ?? "").trim(),

  // Optional WhatsApp number in international digits without '+' (e.g. "919876543210").
  // When empty, the "Send on WhatsApp" button is hidden automatically.
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "")
    .replace(/\D/g, "")
    .trim(),
} as const;
