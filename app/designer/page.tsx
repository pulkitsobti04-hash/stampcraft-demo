import type { Metadata } from "next";
import { DesignerClientLoader } from "@/components/DesignerClientLoader";
import { safeJsonLdStringify } from "@/lib/security/safeJsonLd";
import { EDITOR_FONT_COUNT } from "@/lib/editor/fonts";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  getSiteRobotsMetadata,
} from "@/lib/seo";

const DESIGNER_OG = `/api/og?title=${encodeURIComponent(
  "Millimetre Stamp Designer"
)}&kicker=${encodeURIComponent("LIVE STUDIO")}&subtitle=${encodeURIComponent(
  `${EDITOR_FONT_COUNT} fonts including Hindi, curved round seals, print safety check, and vector SVG/PNG/PDF export.`
)}`;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Stamp designer",
    description:
      `Design your custom stamp live on the studio desk with mm ruler sizing, ${EDITOR_FONT_COUNT} fonts including Hindi, curved round text, print safety checks, and vector SVG/PNG/PDF export.`,
    alternates: {
      canonical: "/designer",
    },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: "Stamp designer | StampCraft Demo",
      description:
        `Design custom stamps live to the millimetre with ${EDITOR_FONT_COUNT} fonts including Hindi, curved text, icons, QR codes, and vector export.`,
      url: absoluteUrl("/designer"),
      images: [
        {
          url: DESIGNER_OG,
          width: 1200,
          height: 630,
          alt: "StampCraft Demo Millimetre Stamp Designer",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Stamp designer | StampCraft Demo",
      description:
        "Design custom stamps live to the millimetre with vector SVG/PNG/PDF export.",
      images: [DESIGNER_OG],
    },
  };
}

export default function DesignerPage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: "Designer" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />
      <h1 className="sr-only">StampCraft Stamp Designer Studio</h1>
      <DesignerClientLoader />
    </>
  );
}
