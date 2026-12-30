import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { safeJsonLdStringify } from "@/lib/security/safeJsonLd";
import { ProductDetailVisual } from "@/components/ProductDetailVisual";
import { getProductDetailBySlug } from "@/lib/productDetails";
import { absoluteUrl, getSiteRobotsMetadata } from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/siteConfig";
import { STAMP_UNIVERSES } from "@/lib/stampUniverses";

export const dynamicParams = false;

export function generateStaticParams() {
  return STAMP_UNIVERSES.map((u) => ({ slug: u.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = getProductDetailBySlug(slug);
  if (!entry) {
    return {
      title: "Stamp not found",
      robots: { index: false, follow: false },
    };
  }

  const { universe, detail } = entry;
  const ogUrl = `/api/og?title=${encodeURIComponent(
    `${universe.title} — ${universe.typeLabel}`
  )}&kicker=${encodeURIComponent(
    `${universe.sampleSizeLabel} · ${universe.typeLabel}`
  )}&subtitle=${encodeURIComponent(detail.seoDescription)}&bg=${encodeURIComponent(
    universe.lightCard ? "#3a2e1a" : universe.cardBg
  )}&accent=${encodeURIComponent(universe.lightCard ? "#f6d594" : universe.cardAccent)}`;

  return {
    title: detail.seoTitle,
    description: detail.seoDescription,
    alternates: { canonical: `/products/${universe.id}` },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: `${detail.seoTitle} | ${SITE_CONFIG.brandName}`,
      description: detail.seoDescription,
      url: absoluteUrl(`/products/${universe.id}`),
      images: [{ url: ogUrl, width: 1200, height: 630, alt: universe.imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: detail.seoTitle,
      description: detail.seoDescription,
      images: [ogUrl],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = getProductDetailBySlug(slug);
  if (!entry) {
    notFound();
  }

  const { universe, detail } = entry;
  const related = detail.relatedIds
    .map((id) => STAMP_UNIVERSES.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u));

  // Product JSON-LD strictly with true visible data only — NO invented price, rating, stock or address
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${universe.title} (${universe.typeLabel})`,
    description: universe.description,
    sku: universe.id,
    category: universe.typeLabel,
    image: [absoluteUrl(universe.image)],
    brand: {
      "@type": "Brand",
      name: SITE_CONFIG.brandName,
    },
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Default sample size",
        value: universe.sampleSizeLabel,
      },
      {
        "@type": "PropertyValue",
        name: "Ink method",
        value: universe.inkMethod,
      },
      {
        "@type": "PropertyValue",
        name: "Best for",
        value: universe.bestFor,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6 lg:pt-12 lg:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(productJsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Collection", href: "/products" },
          { label: universe.title },
        ]}
      />

      {/* Hero split: Product studio visual (lazy 360° on click, zero Three.js on initial load) + core specs & CTAs */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <ProductDetailVisual slug={universe.id} />

        <div className="lg:col-span-6">
          <p className="font-mono text-xs tracking-[0.18em] text-ink-muted uppercase">
            {universe.eyebrow}
          </p>
          <h1 className="font-editorial mt-2 text-4xl font-semibold text-ink sm:text-5xl">
            {universe.title}
          </h1>
          <p className="mt-2 font-mono text-xs font-semibold tracking-wider text-violet uppercase">
            {universe.typeLabel} · {universe.sampleSizeLabel} (Sample default)
          </p>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            {universe.description}
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-line-strong bg-sheet p-5 sm:grid-cols-2">
            <div>
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Ink method
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                {universe.inkMethod}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Best for
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                {universe.bestFor}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Default footprint
              </dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-ink">
                {universe.sampleSizeLabel}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Ink colour
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                {universe.isInkless
                  ? "No ink (raised paper impression)"
                  : "Black, Blue, Red, Green, or Violet"}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/designer?edition=${universe.id}`}
              className="desk-btn inline-flex min-h-[48px] items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-semibold tracking-wider text-white uppercase hover:bg-ink/85"
            >
              Customize {universe.title} &rarr;
            </Link>
            <Link
              href={`/quote?edition=${universe.id}`}
              className="desk-btn inline-flex min-h-[48px] items-center justify-center rounded-full border border-ink bg-sheet px-6 py-3 text-sm font-semibold tracking-wider text-ink uppercase hover:bg-paper"
            >
              Request a quote
            </Link>
          </div>
        </div>
      </section>

      {/* Sample sizes in mm */}
      <section
        aria-labelledby="sizes-heading"
        className="mt-12 rounded-[20px] border border-line-strong bg-sheet p-6 sm:p-8"
      >
        <h2
          id="sizes-heading"
          className="font-editorial text-2xl font-semibold text-ink sm:text-3xl"
        >
          Sample sizes in millimetres
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          All dimensions below are sample studio sizes that you can fine-tune in
          millimetres inside the Designer.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[440px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line-strong font-mono text-xs text-ink-muted uppercase">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Size (mm)
                </th>
                <th scope="col" className="py-3 font-semibold">
                  Typical layout
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {detail.sampleSizes.map((row) => (
                <tr key={row.label}>
                  <th
                    scope="row"
                    className="py-3 pr-4 font-mono text-sm font-semibold text-ink"
                  >
                    {row.label}
                  </th>
                  <td className="py-3 text-ink-muted">{row.typicalUse}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Best uses & Who should NOT choose it */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section
          aria-labelledby="best-uses-heading"
          className="rounded-[20px] border border-line-strong bg-sheet p-6 sm:p-8"
        >
          <p className="font-mono text-xs font-semibold tracking-wider text-emerald-800 uppercase">
            Good match
          </p>
          <h2
            id="best-uses-heading"
            className="font-editorial mt-1.5 text-2xl font-semibold text-ink"
          >
            Best uses for {universe.title}
          </h2>
          <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-ink-muted sm:text-base">
            {detail.bestUses.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="not-for-heading"
          className="rounded-[20px] border border-line-strong bg-sheet p-6 sm:p-8"
        >
          <p className="font-mono text-xs font-semibold tracking-wider text-red-text uppercase">
            Honest limits
          </p>
          <h2
            id="not-for-heading"
            className="font-editorial mt-1.5 text-2xl font-semibold text-ink"
          >
            Who should choose another stamp
          </h2>
          <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-ink-muted sm:text-base">
            {detail.whoShouldNotChoose.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Care tips + Recommended guide */}
      <section
        aria-labelledby="care-heading"
        className="mt-8 rounded-[20px] border border-line-strong bg-sheet p-6 sm:p-8"
      >
        <h2
          id="care-heading"
          className="font-editorial text-2xl font-semibold text-ink sm:text-3xl"
        >
          Care &amp; maintenance tips
        </h2>
        <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-ink-muted sm:text-base">
          {detail.careTips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        <p className="mt-5 border-t border-line pt-4 text-sm text-ink-muted">
          Want deeper layout advice? Read our practical guide:{" "}
          <Link
            href={`/guides/${detail.recommendedGuideSlug}`}
            className="font-semibold text-violet underline decoration-1 underline-offset-4 hover:text-ink"
          >
            {detail.recommendedGuideTitle}
          </Link>
          .
        </p>
      </section>

      {/* Product-specific FAQs (pure semantic details/summary — zero client JS) */}
      <section
        aria-labelledby="product-faq-heading"
        className="mt-8 rounded-[20px] border border-line-strong bg-sheet p-6 sm:p-8"
      >
        <h2
          id="product-faq-heading"
          className="font-editorial text-2xl font-semibold text-ink sm:text-3xl"
        >
          Common questions about {universe.title}
        </h2>
        <div className="mt-5 divide-y divide-line">
          {detail.faqs.map((faq) => (
            <details key={faq.question} className="group py-4 first:pt-0 last:pb-0">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-ink">
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-mono text-sm text-ink-muted transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Related stamp builds */}
      <section
        aria-labelledby="related-stamps-heading"
        className="mt-12 border-t border-line pt-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2
            id="related-stamps-heading"
            className="font-editorial text-2xl font-semibold text-ink sm:text-3xl"
          >
            Related stamp builds
          </h2>
          <Link
            href="/products"
            className="inline-flex min-h-[44px] items-center font-mono text-xs font-semibold text-violet underline decoration-1 underline-offset-4 hover:text-ink"
          >
            Compare all 8 builds &rarr;
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {related.map((rel) => {
            const isRelEspresso = rel.id === "ivory-embosser";
            return (
              <Link
                key={rel.id}
                href={`/products/${rel.id}`}
                className="group flex flex-col justify-between rounded-[20px] border border-line-strong bg-sheet p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-md"
              >
                <div>
                  <div
                    className="flex h-36 items-center justify-center overflow-hidden rounded-xl p-3"
                    style={{
                      background: isRelEspresso
                        ? "radial-gradient(circle at 50% 38%, rgba(122, 88, 44, 0.42) 0%, rgba(30, 22, 16, 0) 60%), linear-gradient(150deg, #1E1610 0%, #372717 50%, #5A4020 100%)"
                        : `radial-gradient(circle at 50% 42%, ${rel.bgCenter} 0%, ${rel.cardBg} 75%)`,
                    }}
                  >
                    <Image
                      src={rel.image}
                      alt={rel.imageAlt}
                      width={128}
                      height={128}
                      sizes="128px"
                      loading="lazy"
                      className="h-28 w-28 object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <p className="mt-4 font-mono text-xs text-ink-muted uppercase">
                    {rel.typeLabel} · {rel.sampleSizeLabel}
                  </p>
                  <h3 className="font-editorial mt-1 text-xl font-semibold text-ink group-hover:text-violet">
                    {rel.title}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    Best for: {rel.bestFor.toLowerCase()}
                  </p>
                </div>
                <span className="mt-4 font-mono text-xs font-semibold text-violet">
                  View stamp details &rarr;
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
