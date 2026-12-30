import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CollectionShowcase } from "@/components/CollectionShowcase";
import { ProductsStudioShowcase } from "@/components/ProductsStudioShowcase";
import { absoluteUrl, getSiteRobotsMetadata } from "@/lib/seo";
import { STAMP_UNIVERSES } from "@/lib/stampUniverses";

const COLLECTION_OG = `/api/og?title=${encodeURIComponent(
  "Eight Custom Stamp Builds"
)}&kicker=${encodeURIComponent("STAMP COLLECTION")}&subtitle=${encodeURIComponent(
  "Compare pre-inked, rubber, self-inking, pocket, dater, numbering, and blind paper embosser stamps."
)}`;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Stamp collection",
    description:
      "Explore eight custom stamp builds — pre-inked, rubber, self-inking, pocket stamps, adjustable daters, 6-digit numberers, and blind paper embossers — compare mm sizes and customize online.",
    alternates: {
      canonical: "/products",
    },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: "Stamp collection | StampCraft Demo",
      description:
        "Compare all eight custom stamp builds side by side — sizes in mm, ink mechanisms, best uses, and instant customization.",
      url: absoluteUrl("/products"),
      images: [
        {
          url: COLLECTION_OG,
          width: 1200,
          height: 630,
          alt: "StampCraft Demo — Eight custom stamp builds",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Stamp collection | StampCraft Demo",
      description:
        "Compare all eight custom stamp builds — pre-inked, rubber, self-inking, pocket, dater, numbering, and embosser.",
      images: [COLLECTION_OG],
    },
  };
}

const BUILD_DETAIL_NOTES: Record<string, string> = {
  "emerald-flash": "Sharpest fine logo & signature detail · Fast · Oil-based refills",
  "walnut-craft": "Best for bold layouts · Moderate speed · Works on paper, fabric & kraft",
  "cobalt-press": "Crisp daily billing text · Fastest batch stamping · Snap-out pad",
  "crimson-seal": "Sharpest curved round seals · Fast · Micro-porous flash gel",
  "amber-dater": "Crisp text around dialled DD MMM YYYY bands · Fast batch receiving",
  "slate-pocket": "Crisp compact 2–3 line text · Folding clip body for field travel",
  "violet-counter": "Crisp text around 6-digit rotating serial wheels · Fast invoicing",
  "ivory-embosser": "Raised tactile paper relief · Single press · Heavy stationery & seals",
};

export default function ProductsPage() {
  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Collection" }]}
          className="mb-0"
        />
      </div>

      {/* Colour-blocked editorial Collection cards — all 8 builds from shared STAMP_UNIVERSES */}
      <CollectionShowcase
        heading="STAMP COLLECTION"
        headingAs="h1"
        subheading="Compare rubber, pre-inked, self-inking, folding pocket, date & numbering stamps, and blind paper embossers. Filter by build or open any edition directly in the millimetre designer."
        scope="all"
        showFilters={true}
        layoutMode="grid"
      />

      {/* Unified edition comparison table directly below the cards (single source: STAMP_UNIVERSES) */}
      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <section
          aria-labelledby="edition-compare-heading"
          className="rounded-[20px] border border-line-strong bg-sheet p-6 sm:p-8"
        >
          <p className="font-mono text-xs tracking-[0.16em] text-ink-muted uppercase">
            Specification guide
          </p>
          <h2
            id="edition-compare-heading"
            className="font-editorial mt-1.5 text-2xl font-semibold text-ink sm:text-3xl"
          >
            Compare all eight builds
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Every build side by side — physical footprint, ink mechanism, print
            detail and stamping speed, and recommended everyday use.
          </p>

          <div className="mt-5 space-y-3 md:hidden">
            {STAMP_UNIVERSES.map((u) => (
              <div
                key={u.id}
                className="rounded-xl border border-line bg-paper/60 p-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-editorial text-lg font-semibold text-ink">
                    {u.title}
                  </p>
                  <span className="font-mono text-xs text-ink-muted">
                    {u.indexLabel}
                  </span>
                </div>
                <dl className="mt-2 space-y-1.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono text-xs text-ink-muted">Type</dt>
                    <dd className="text-right font-medium text-ink">
                      {u.typeLabel}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono text-xs text-ink-muted">Size</dt>
                    <dd className="font-mono text-xs font-semibold text-ink">
                      {u.sampleSizeLabel}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono text-xs text-ink-muted">
                      Ink method
                    </dt>
                    <dd className="text-right font-medium text-ink">
                      {u.inkMethod}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono text-xs text-ink-muted">
                      Detail &amp; speed
                    </dt>
                    <dd className="text-right text-xs text-ink-muted">
                      {BUILD_DETAIL_NOTES[u.id] ?? u.tagline}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono text-xs text-ink-muted">
                      Best use
                    </dt>
                    <dd className="text-right font-semibold text-ink">
                      {u.bestFor}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          <div className="mt-5 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm lg:text-base">
              <thead>
                <tr className="border-b border-line-strong font-mono text-xs text-ink-muted uppercase">
                  <th scope="col" className="py-3 pr-4 font-medium">
                    Type
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Size
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Ink method
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Detail &amp; speed
                  </th>
                  <th scope="col" className="py-3 pl-4 font-medium">
                    Best use
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {STAMP_UNIVERSES.map((u) => (
                  <tr
                    key={u.id}
                    className="transition-colors hover:bg-paper/60"
                  >
                    <th scope="row" className="py-4 pr-4 font-semibold text-ink">
                      <Link
                        href={`/products/${u.id}`}
                        className="block hover:text-violet hover:underline decoration-1 underline-offset-4"
                      >
                        {u.title}
                      </Link>
                      <span className="font-mono text-xs font-normal text-ink-muted">
                        {u.typeLabel}
                      </span>
                    </th>
                    <td className="px-4 py-4 font-mono text-sm font-medium whitespace-nowrap text-ink">
                      {u.sampleSizeLabel}
                    </td>
                    <td className="px-4 py-4 text-ink-muted">{u.inkMethod}</td>
                    <td className="px-4 py-4 text-sm text-ink-muted">
                      {BUILD_DETAIL_NOTES[u.id] ?? u.tagline}
                    </td>
                    <td className="py-4 pl-4 font-medium text-ink">
                      {u.bestFor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Interactive studio workbench (all 8 builds with horizontal-scrolling tabs) */}
      <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 sm:pb-24">
        <ProductsStudioShowcase />
      </div>
    </div>
  );
}
