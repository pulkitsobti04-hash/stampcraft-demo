import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { safeJsonLdStringify } from "@/lib/security/safeJsonLd";
import { GuideDiagram } from "@/components/GuideVisuals";
import { STAMP_GUIDES, getGuideBySlug } from "@/lib/guides";
import { absoluteUrl, getSiteRobotsMetadata } from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/siteConfig";

export const dynamicParams = false;

export function generateStaticParams() {
  return STAMP_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) {
    return {
      title: "Guide not found",
      robots: { index: false, follow: false },
    };
  }

  const ogUrl = `/api/og?title=${encodeURIComponent(
    guide.title
  )}&kicker=${encodeURIComponent(guide.category)}&subtitle=${encodeURIComponent(
    guide.seoDescription
  )}`;

  return {
    title: guide.title,
    description: guide.seoDescription,
    alternates: { canonical: `/guides/${guide.slug}` },
    robots: getSiteRobotsMetadata(),
    openGraph: {
      title: `${guide.title} | ${SITE_CONFIG.brandName}`,
      description: guide.seoDescription,
      type: "article",
      publishedTime: guide.publishedIso,
      modifiedTime: guide.updatedIso,
      url: absoluteUrl(`/guides/${guide.slug}`),
      images: [{ url: ogUrl, width: 1200, height: 630, alt: guide.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description: guide.seoDescription,
      images: [ogUrl],
    },
  };
}

export default async function GuideArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) {
    notFound();
  }

  const relatedGuides = guide.relatedSlugs
    .map((s) => getGuideBySlug(s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const templateHref = `/designer?template=${guide.templateId}${
    guide.designerQuerySuffix ?? ""
  }`;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.seoDescription,
    datePublished: guide.publishedIso,
    dateModified: guide.updatedIso,
    inLanguage: "en-IN",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": absoluteUrl(`/guides/${guide.slug}`),
    },
    author: {
      "@type": "Organization",
      name: SITE_CONFIG.brandName,
      url: SITE_CONFIG.siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.brandName,
      url: SITE_CONFIG.siteUrl,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/icon"),
      },
    },
  };

  return (
    <article className="mx-auto max-w-4xl px-4 pt-10 pb-20 sm:px-6 lg:pt-14 lg:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(articleJsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Guides", href: "/guides" },
          { label: guide.shortTitle },
        ]}
      />

      <header>
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-ink-muted uppercase">
          <span>{guide.category}</span>
          <span aria-hidden="true">·</span>
          <span>{guide.readingTimeLabel}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={guide.updatedIso}>Updated {guide.updatedIso}</time>
        </div>

        <h1 className="font-editorial mt-3 text-3xl font-semibold leading-tight text-ink sm:text-5xl">
          {guide.title}
        </h1>
      </header>

      {/* Short answer box */}
      <section
        aria-label="Short answer"
        className="mt-6 rounded-[20px] border border-line-strong border-l-4 border-l-violet bg-sheet p-5 sm:p-6"
      >
        <p className="font-mono text-xs font-semibold tracking-wider text-violet uppercase">
          Short answer
        </p>
        <p className="mt-2 text-base leading-relaxed text-ink">
          {guide.shortAnswer}
        </p>
      </section>

      {/* Table of contents */}
      <nav
        aria-label="Table of contents"
        className="mt-6 rounded-[20px] border border-line bg-sheet p-5 sm:p-6"
      >
        <p className="font-mono text-xs font-semibold tracking-wider text-ink-muted uppercase">
          On this page
        </p>
        <ol className="mt-3 space-y-2 text-sm">
          {guide.sections.map((section, idx) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="inline-flex min-h-[36px] items-center gap-2 font-medium text-ink underline decoration-line-strong underline-offset-4 hover:text-violet hover:decoration-violet"
              >
                <span className="font-mono text-xs text-ink-muted">
                  0{idx + 1}
                </span>
                <span>{section.heading}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Optional to-scale or annotated SVG diagram */}
      <GuideDiagram type={guide.diagramType} />

      {/* Optional structured comparison / reference table */}
      {guide.table && (
        <section
          aria-label={guide.table.caption}
          className="my-8 overflow-hidden rounded-[20px] border border-line-strong bg-sheet p-5 sm:p-6"
        >
          <p className="font-mono text-xs text-ink-muted">
            {guide.table.caption}
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line-strong font-mono text-xs text-ink-muted uppercase">
                  {guide.table.headers.map((header) => (
                    <th key={header} scope="col" className="py-3 pr-4 font-semibold">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {guide.table.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) =>
                      cIdx === 0 ? (
                        <th
                          key={cIdx}
                          scope="row"
                          className="py-3 pr-4 font-semibold text-ink"
                        >
                          {cell}
                        </th>
                      ) : (
                        <td key={cIdx} className="py-3 pr-4 text-ink-muted">
                          {cell}
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Main article sections */}
      <div className="mt-8 space-y-10">
        {guide.sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`heading-${section.id}`}
            className="scroll-mt-24"
          >
            <h2
              id={`heading-${section.id}`}
              className="font-editorial text-2xl font-semibold text-ink sm:text-3xl"
            >
              {section.heading}
            </h2>
            <div className="mt-3 space-y-4 text-base leading-relaxed text-ink-muted">
              {section.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
            {section.bullets && section.bullets.length > 0 && (
              <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-ink">
                {section.bullets.map((b, idx) => (
                  <li key={idx}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {/* Matching Designer template CTA */}
      <section
        aria-labelledby="try-template-heading"
        className="mt-12 rounded-[20px] border border-line-strong bg-[#14141a] p-6 text-white sm:p-8"
      >
        <p className="font-mono text-xs tracking-wider text-white/75 uppercase">
          Try it live
        </p>
        <h2
          id="try-template-heading"
          className="font-editorial mt-2 text-2xl font-semibold text-white sm:text-3xl"
        >
          Customize this layout in the millimetre Designer
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
          Load the matching starter template directly on the studio canvas,
          replace the sample text with your own details, check print safety, and
          export PNG, vector SVG, or 1:1 mm PDF.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href={templateHref}
            className="desk-btn inline-flex min-h-[48px] items-center justify-center rounded-full bg-white px-6 py-2.5 text-sm font-bold text-[#101218] hover:bg-[#eef2f8]"
          >
            {guide.templateButtonLabel} &rarr;
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
          >
            Compare all 8 stamp builds
          </Link>
        </div>
      </section>

      {/* Related guides */}
      {relatedGuides.length > 0 && (
        <section
          aria-labelledby="related-guides-heading"
          className="mt-12 border-t border-line pt-8"
        >
          <h2
            id="related-guides-heading"
            className="font-editorial text-2xl font-semibold text-ink"
          >
            Related stamp guides
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {relatedGuides.map((rel) => (
              <Link
                key={rel.slug}
                href={`/guides/${rel.slug}`}
                className="flex flex-col justify-between rounded-2xl border border-line-strong bg-sheet p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-sm"
              >
                <div>
                  <span className="font-mono text-xs text-ink-muted uppercase">
                    {rel.category}
                  </span>
                  <h3 className="font-editorial mt-1.5 text-lg font-semibold leading-snug text-ink">
                    {rel.shortTitle}
                  </h3>
                </div>
                <span className="mt-3 font-mono text-xs font-semibold text-violet">
                  Read guide &rarr;
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
