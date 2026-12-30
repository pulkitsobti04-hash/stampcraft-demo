import type { Metadata } from "next";
import { ClosingStudioBanner } from "@/components/ClosingStudioBanner";
import { CollectionShowcase } from "@/components/CollectionShowcase";
import { CustomerReviewsSection } from "@/components/CustomerReviewsSection";
import { FaqEntry } from "@/components/FaqAccordion";
import { HomeFaqEditorialSection } from "@/components/HomeFaqEditorialSection";
import { HomeHeroDesk } from "@/components/HomeHeroDesk";
import { HomeHowItWorksStack } from "@/components/HomeHowItWorksStack";
import { HomePressFilmSection } from "@/components/HomePressFilmSection";
import { HomeRealDesksSection } from "@/components/HomeRealDesksSection";
import { ProcessStepItem } from "@/components/HowItWorksTimeline";
import { EDITOR_FONT_COUNT } from "@/lib/editor/fonts";
import { safeJsonLdStringify } from "@/lib/security/safeJsonLd";
import { getSiteRobotsMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "StampCraft Demo — Custom Studio Stamps",
    description:
      "Explore eight custom stamp builds — pre-inked, heritage rubber, self-inking, pocket, dater, numberer, and blind embosser — with live millimetre design, print safety checks, and quote slips.",
    alternates: {
      canonical: "/",
    },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: "StampCraft Demo — Custom Studio Stamps",
      description: `Design custom stamps live to the millimetre with ${EDITOR_FONT_COUNT} fonts including Hindi, curved round seals, print checks, and quote slips.`,
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "StampCraft Demo — Custom Studio Stamps",
        },
      ],
    },
  };
}

const PROCESS_STEPS: ProcessStepItem[] = [
  {
    code: "01",
    title: "Pick your build",
    detail:
      "Choose from eight stamp builds including pre-inked, heritage rubber, self-inking, pocket, adjustable date, 6-digit numbering, and inkless embossers.",
    href: "/products",
    linkLabel: "Collection",
  },
  {
    code: "02",
    title: "Design to the millimetre",
    detail: `Add unlimited text layers in ${EDITOR_FONT_COUNT} fonts including Hindi, curve text around round seals, place icons, QR codes, or logos, and verify print safety live.`,
    href: "/designer",
    linkLabel: "Designer",
  },
  {
    code: "03",
    title: "Stamp your quote slip",
    detail:
      "Carry your exact layout and mm specifications into the quote slip with quantity presets, Indian mobile validation, and printable PDF summary.",
    href: "/quote",
    linkLabel: "Quote",
  },
];

const FAQ_ITEMS: FaqEntry[] = [
  {
    index: "01",
    question: "Which stamp build should I choose?",
    answer:
      "Pick Self-Inking or Folding Pocket for rapid daily office and field paperwork, Pre-Inked for razor-sharp company logos and signatures, Heritage Rubber for larger packaging seals, Date or Numbering stamps for adjustable serials, or the Ivory Embosser for inkless raised certificates.",
    linkLabel: "Compare all eight builds in Collection",
    linkHref: "/products",
  },
  {
    index: "02",
    question: "What logo files work in the designer?",
    answer:
      "Upload PNG, JPG, or SVG files up to 2 MB. You can crop, remove white backgrounds, adjust the black-and-white threshold, invert, and automatically tint artwork into your active ink colour — SVG uploads are rendered safely as images, never as inline HTML.",
    linkLabel: "Try logo upload",
    linkHref: "/designer?tab=uploads",
    visualType: "logo",
  },
  {
    index: "03",
    question: "Can I curve text along the top and bottom of a round stamp?",
    answer:
      "Yes. Choose a round stamp or one of the round seal templates in the Designer to add curved top and bottom text with live controls for radius, arc angle, letter spacing, and flip, plus HarfBuzz-outlined vector export.",
    linkLabel: "Try curved text",
    linkHref: "/designer?edition=crimson-seal",
    visualType: "curved",
  },
  {
    index: "04",
    question: "How small can the text be without blurring?",
    answer:
      "Standard dies print cleanly down to 6 pt (7 pt on compact pocket stamps and 10 pt for fine script fonts). The live Print Check flags small text, thin lines under 0.25 mm, tight QR codes, overlapping elements, and reserved date/number bands with 1-tap fixes.",
    linkLabel: "Check print safety in Designer",
    linkHref: "/designer?tab=text",
    visualType: "text-size",
  },
  {
    index: "05",
    question: "Does submitting the quote slip place a real order?",
    answer:
      "No. In demo mode, submitting generates a local quote summary stamped 'Request ready' without sending an email or charging anything. When email delivery is configured by the studio owner, your specs and proofs are emailed to the print desk.",
    linkLabel: "Try the quote slip",
    linkHref: "/quote",
  },
];

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};

export default function HomePage() {
  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(FAQ_JSON_LD) }}
      />

      {/* Hero (unchanged) */}
      <HomeHeroDesk />

      {/* Stamp Collection (unchanged) */}
      <CollectionShowcase
        scope="all"
        subheading="Eight studio stamp builds — each engineered for crisp impressions, exact millimetre sizing, and instant online customization."
      />

      {/* Section 1 (DARK): THE PRESS — 250vh pinned scroll-scrubbed 3D Walnut press film */}
      <HomePressFilmSection />

      {/* Section 2 (LIGHT): MADE FOR REAL DESKS — 4 horizontal 80vw HTML/SVG paper scenes */}
      <HomeRealDesksSection />

      {/* Section 3 (DARK): HOW IT WORKS — 3 full-width stacking panels with large live demos */}
      <HomeHowItWorksStack steps={PROCESS_STEPS} />

      {/* Section 4 (LIGHT): FAQ — two columns, large sticky stamp close-up + existing questions */}
      <HomeFaqEditorialSection items={FAQ_ITEMS} />

      {/* Review system kept active for real approved entries; empty demo preview hidden on Home only */}
      <CustomerReviewsSection hideEmptyPreview={true} />

      {/* Section 5 (DARK FULL-BLEED): FINAL CTA — huge headline, one large stamp & hero ink background */}
      <ClosingStudioBanner />
    </div>
  );
}
