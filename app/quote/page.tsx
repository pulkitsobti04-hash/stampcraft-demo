import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { QuoteWorkspace } from "@/components/QuoteWorkspace";
import { absoluteUrl, getSiteRobotsMetadata } from "@/lib/seo";

const QUOTE_OG = `/api/og?title=${encodeURIComponent(
  "Request a Custom Stamp Quote"
)}&kicker=${encodeURIComponent("ORDER SLIP")}&subtitle=${encodeURIComponent(
  "Carry your exact millimetre proof into a clean quote slip with quantity presets and PDF summary."
)}`;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Request a quote",
    description:
      "Review your stamped order slip with live proof, enter Indian contact details and quantity, and generate your quote summary.",
    alternates: {
      canonical: "/quote",
    },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: "Request a quote | StampCraft Demo",
      description:
        "Review your custom stamp proof and specs, pick quantity, and prepare a stamped quote summary.",
      url: absoluteUrl("/quote"),
      images: [
        {
          url: QUOTE_OG,
          width: 1200,
          height: 630,
          alt: "StampCraft Demo Quote Order Slip",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Request a quote | StampCraft Demo",
      description:
        "Review your custom stamp proof and generate a stamped quote summary.",
      images: [QUOTE_OG],
    },
  };
}

export default function QuotePage() {
  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Quote" }]}
          className="mb-0"
        />
      </div>
      <QuoteWorkspace />
    </div>
  );
}
