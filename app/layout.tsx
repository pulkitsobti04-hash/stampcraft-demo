import type { Metadata } from "next";
import {
  Anton,
  Instrument_Sans,
  Martian_Mono,
  Playfair_Display,
} from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { safeJsonLdStringify } from "@/lib/security/safeJsonLd";
import { EDITOR_FONT_COUNT } from "@/lib/editor/fonts";
import {
  buildOrganizationJsonLd,
  getSiteRobotsMetadata,
} from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/siteConfig";
import "./globals.css";

const anton = Anton({
  weight: "400",
  variable: "--font-poster",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-serif-editorial",
  subsets: ["latin"],
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  display: "swap",
});

const martianMono = Martian_Mono({
  variable: "--font-martian",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(SITE_CONFIG.siteUrl),
    title: {
      default: `${SITE_CONFIG.brandName} — Custom Studio Stamps`,
      template: `%s | ${SITE_CONFIG.brandName}`,
    },
    description:
      "Explore eight custom stamp builds — pre-inked, rubber, self-inking, pocket, dater, numbering, and blind embosser — with live millimetre design, print safety checks, and instant quote slips.",
    alternates: {
      canonical: "/",
    },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: `${SITE_CONFIG.brandName} — Custom Studio Stamps`,
      description:
        "Design custom pre-inked, heritage rubber, self-inking, date, numbering, and blind embosser stamps live to the millimetre with vector SVG/PDF export and instant quote slips.",
      siteName: SITE_CONFIG.brandName,
      type: "website",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: `${SITE_CONFIG.brandName} — Custom Studio Stamps`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${SITE_CONFIG.brandName} — Custom Studio Stamps`,
      description:
        `Design custom stamps live to the millimetre with ${EDITOR_FONT_COUNT} fonts including Hindi, curved text, print checks, and quote slips.`,
      images: ["/opengraph-image"],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgJsonLd = buildOrganizationJsonLd();

  return (
    <html
      lang="en"
      className={`${anton.variable} ${playfair.variable} ${instrumentSans.variable} ${martianMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(orgJsonLd) }}
        />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
