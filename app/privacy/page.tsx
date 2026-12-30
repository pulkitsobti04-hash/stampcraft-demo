import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { absoluteUrl, getSiteRobotsMetadata } from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/siteConfig";

const PRIVACY_OG = `/api/og?title=${encodeURIComponent(
  "Privacy & Data Handling"
)}&kicker=${encodeURIComponent("PRIVACY POLICY")}&subtitle=${encodeURIComponent(
  "What stays in your browser and what is sent when you request a custom stamp quote."
)}`;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Privacy & data handling",
    description:
      "Plain-language explanation of what StampCraft Demo stores locally in your browser and what is sent when you request a quote.",
    alternates: { canonical: "/privacy" },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: "Privacy & data handling | StampCraft Demo",
      description:
        "Plain-language explanation of browser storage and quote submission handling.",
      url: absoluteUrl("/privacy"),
      images: [
        {
          url: PRIVACY_OG,
          width: 1200,
          height: 630,
          alt: "StampCraft Demo Privacy Policy",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Privacy & data handling",
      description:
        "Plain-language explanation of what is stored in your browser and what is sent on quote submit.",
      images: [PRIVACY_OG],
    },
  };
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-24">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Privacy" }]}
      />
      <p className="font-mono text-xs tracking-[0.16em] text-ink-muted uppercase">
        Privacy &amp; transparency
      </p>
      <h1 className="font-editorial mt-2 text-3xl font-semibold text-ink sm:text-5xl">
        Privacy policy
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-muted">
        {SITE_CONFIG.brandName} is a portfolio and client demonstration website.
        We keep data handling transparent, minimal, and free of third-party
        advertising trackers.
      </p>

      <div className="mt-8 space-y-6">
        <section className="rounded-2xl border border-line-strong bg-sheet p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            1. What stays in your browser
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            To keep your work intact across refreshes without requiring an
            account or database, the site stores the following items locally in
            your browser&apos;s <code className="font-mono text-xs">localStorage</code>:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-ink">
            <li>
              Your current stamp layout (text, fonts, dimensions, shapes, and
              any uploaded logo image).
            </li>
            <li>
              Your in-progress quote form draft so accidental reloads do not
              erase typed contact details.
            </li>
            <li>
              Your recently used fonts and optional bank-card screen calibration
              scale.
            </li>
          </ul>
          <p className="mt-3 text-sm text-ink-muted">
            You can clear this data at any time using the Reset button in the
            Designer, the &ldquo;Clear details&rdquo; link on the Quote page, or
            your browser&apos;s site-data settings.
          </p>
        </section>

        <section className="rounded-2xl border border-line-strong bg-sheet p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            2. What is sent when you submit a quote
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            When you click <strong>Submit quote request</strong>, your contact
            details (name, email, phone, quantity, preferred date, and notes)
            along with your stamp specifications and generated PNG/SVG proof
            files are sent to this site&apos;s quote endpoint for validation and
            rate-limit protection.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            <strong>In Demo mode (default):</strong> No email is sent and no
            personal details are stored in a database. The quote summary screen
            states plainly that this is a demo and nothing was sent.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            <strong>When connected to a shop&apos;s email service:</strong> Your
            quote details and proof files are forwarded by email directly to the
            stamp shop solely to prepare your quotation.
          </p>
        </section>

        <section className="rounded-2xl border border-line-strong bg-sheet p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            3. Fonts &amp; external requests
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Custom typefaces chosen inside the Designer are loaded on demand
            from Google Fonts so previews and vector exports match accurately.
            We do not use advertising cookies, cross-site trackers, or
            third-party analytics scripts.
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/designer"
          className="desk-btn inline-flex min-h-[44px] items-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
        >
          Back to Designer
        </Link>
        <Link
          href="/quote"
          className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong bg-sheet px-5 py-2.5 text-sm font-semibold text-ink hover:bg-paper"
        >
          Go to Quote
        </Link>
      </div>
    </div>
  );
}
