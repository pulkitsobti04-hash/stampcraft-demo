import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { STAMP_GUIDES } from "@/lib/guides";
import { absoluteUrl, getSiteRobotsMetadata } from "@/lib/seo";

const OG_URL = `/api/og?title=${encodeURIComponent(
  "Practical Stamp Guides for Indian Businesses"
)}&kicker=${encodeURIComponent("STAMP GUIDES")}&subtitle=${encodeURIComponent(
  "Sizes in mm, pre-inked vs self-inking vs rubber, GST wording, round seals, logo prep, and care."
)}`;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Stamp guides for Indian businesses",
    description:
      "Plain-English stamp buying, millimetre sizing, GST wording, round seal layout, logo preparation, and care guides for Indian small businesses.",
    alternates: { canonical: "/guides" },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: "Stamp guides for Indian businesses | StampCraft Demo",
      description:
        "Compare stamp builds, check exact mm sizes, plan GST and round seals, prepare logos, and care for your stamps.",
      url: absoluteUrl("/guides"),
      images: [{ url: OG_URL, width: 1200, height: 630, alt: "StampCraft Demo practical stamp guides" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Stamp guides for Indian businesses",
      description:
        "Practical guides on stamp types, mm sizing, GST wording, round seals, logos, and stamp care.",
      images: [OG_URL],
    },
  };
}

export default function GuidesIndexPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6 lg:pt-16 lg:pb-24">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Guides" }]} />

      <header className="max-w-3xl">
        <p className="font-mono text-xs tracking-[0.18em] text-ink-muted uppercase">
          Print desk handbook
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-ink sm:text-5xl">
          Practical stamp guides for Indian small businesses
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
          Clear, jargon-free notes on picking the right stamp build, choosing
          exact millimetre dimensions, planning company and GST layouts,
          preparing crisp one-colour logos, and keeping pads sharp in Indian
          weather.
        </p>
      </header>

      <section aria-label="All stamp guides" className="mt-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {STAMP_GUIDES.map((guide, idx) => (
            <article
              key={guide.slug}
              className="flex h-full flex-col justify-between rounded-[20px] border border-line-strong bg-sheet p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-muted">
                  <span className="uppercase">{guide.category}</span>
                  <span>
                    0{idx + 1} · {guide.readingTimeLabel}
                  </span>
                </div>

                <h2 className="font-editorial mt-3 text-2xl font-semibold leading-snug text-ink">
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="hover:text-violet hover:underline decoration-1 underline-offset-4"
                  >
                    {guide.title}
                  </Link>
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  {guide.shortAnswer}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
                <Link
                  href={`/guides/${guide.slug}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-violet underline decoration-1 underline-offset-4 hover:text-ink"
                >
                  <span>Read guide</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
                <Link
                  href={`/designer?template=${guide.templateId}${guide.designerQuerySuffix ?? ""}`}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong bg-paper px-3.5 py-1.5 font-mono text-xs font-semibold text-ink hover:border-ink"
                >
                  Try template
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="guides-next-heading"
        className="mt-14 rounded-[20px] border border-line-strong bg-sheet p-6 sm:p-8"
      >
        <h2
          id="guides-next-heading"
          className="font-editorial text-2xl font-semibold text-ink sm:text-3xl"
        >
          Ready to test your layout at real millimetre scale?
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
          Compare all eight stamp builds side by side or open the Designer to
          check live font sizing, safe margins, and vector SVG export.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/products"
            className="desk-btn inline-flex min-h-[46px] items-center justify-center rounded-full border border-line-strong bg-sheet px-6 py-2.5 text-sm font-semibold text-ink hover:border-ink"
          >
            Browse all 8 stamp builds
          </Link>
          <Link
            href="/designer"
            className="desk-btn inline-flex min-h-[46px] items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
          >
            Open Stamp Designer
          </Link>
        </div>
      </section>
    </div>
  );
}
