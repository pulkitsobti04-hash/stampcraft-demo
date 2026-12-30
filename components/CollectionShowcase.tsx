"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { StampPreview } from "@/components/StampPreview";
import {
  COLLECTION_FILTERS,
  CollectionFilterId,
  HOME_HERO_UNIVERSES,
  STAMP_UNIVERSES,
  StampUniverse,
} from "@/lib/stampUniverses";

function StillCollectionCard({
  universe,
  isGridMode,
  cardHeadingAs = "h3",
}: {
  universe: StampUniverse;
  isGridMode: boolean;
  cardHeadingAs?: "h2" | "h3";
}) {
  const CardHeadingTag = cardHeadingAs;
  const router = useRouter();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [tapped, setTapped] = useState(false);

  const sampleDesign = useMemo(() => universe.buildDesign(), [universe]);
  const isEspressoGoldCard = universe.id === "ivory-embosser";
  const isLight = Boolean(universe.lightCard) && !isEspressoGoldCard;

  const handleCustomizeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    // Record shared-element source coordinates so the stamp glides cleanly into the Designer
    // NOTE: We intentionally do NOT overwrite localStorage here so Designer can confirm
    // before replacing an edited design!
    try {
      const rect = imgRef.current?.getBoundingClientRect();
      if (rect) {
        sessionStorage.setItem(
          "stampcraft_shared_stamp",
          JSON.stringify({
            image: universe.image,
            title: universe.title,
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            ts: Date.now(),
          })
        );
      }
    } catch {
      // Ignore restricted sessionStorage
    }

    const href = `/designer?edition=${universe.id}`;
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (typeof docWithVT.startViewTransition === "function") {
      docWithVT.startViewTransition(() => {
        router.push(href);
      });
    } else {
      router.push(href);
    }
  };

  // Scale long watermarks like "ROUND SEAL" or "NUMBERING" so they fit inside card edges cleanly
  const watermarkSizeClass =
    universe.watermark.length >= 9
      ? "text-[clamp(2.15rem,2.45vw,2.95rem)]"
      : universe.watermark.length >= 7
        ? "text-[clamp(2.5rem,2.95vw,3.55rem)]"
        : "text-[clamp(2.9rem,3.4vw,4.1rem)]";

  return (
    <div
      className={
        isGridMode
          ? "h-full w-full"
          : "h-full w-[82vw] max-w-[332px] shrink-0 snap-start md:w-auto md:max-w-none"
      }
    >
      <article
        data-edition-card={universe.id}
        data-impression-open={tapped ? "true" : "false"}
        className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[24px] p-5 transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-16px_rgba(10,12,18,0.44)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-6 ${
          isLight
            ? "border border-[#b9a176]/55 text-[#1c1711]"
            : isEspressoGoldCard
              ? "border border-[#d8b464]/28 text-[#F6EBD6]"
              : "text-white"
        }`}
        style={{
          background: isEspressoGoldCard
            ? "radial-gradient(circle at 50% 34%, rgba(122, 88, 44, 0.42) 0%, rgba(30, 22, 16, 0) 58%), linear-gradient(150deg, #1E1610 0%, #372717 50%, #5A4020 100%)"
            : `radial-gradient(circle at 50% 34%, ${universe.bgCenter} 0%, ${universe.cardBg} 64%, ${universe.bgEdge} 100%)`,
          boxShadow: "0 10px 26px -14px rgba(10, 12, 18, 0.28)",
        }}
      >

        {/* Scaled background watermark that fits cleanly inside card edges */}
        <span
          aria-hidden="true"
          className={`font-poster pointer-events-none absolute top-4 left-1/2 w-full -translate-x-1/2 px-3 text-center whitespace-nowrap uppercase transition-opacity duration-400 select-none group-hover:opacity-25 ${
            isLight
              ? "text-[#4a371a]/10"
              : isEspressoGoldCard
                ? "text-[#F6EBD6]/12"
                : "text-white/14"
          } ${watermarkSizeClass}`}
        >
          {universe.watermark}
        </span>

        {/* Top row: Edition index + 360 ready pill (ONLY for stamps with a working 360° 3D model) */}
        <div className="relative z-20 flex items-center justify-between gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase backdrop-blur-sm ${
              isLight
                ? "border-[#5a4626]/25 bg-[#5a4626]/10 text-[#2b2216]"
                : isEspressoGoldCard
                  ? "border-[#F6EBD6]/24 bg-[#1E1610]/45 text-[#F6EBD6]"
                  : "border-white/20 bg-black/28 text-white/90"
            }`}
          >
            {universe.indexLabel}
          </span>
          {universe.has360View && (
            <span
              className={`translate-y-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-[0.12em] opacity-0 uppercase backdrop-blur-sm transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 motion-reduce:transition-none ${
                isEspressoGoldCard
                  ? "border-[#F6EBD6]/28 bg-[#F6EBD6]/14 text-[#F6EBD6]"
                  : "border-white/22 bg-white/12 text-white"
              }`}
            >
              360° Ready
            </span>
          )}
        </div>

        {/* Stamp stage: 3D product lifts while floating tilted impression slip rises underneath on hover, focus, or tap */}
        <div
          onClick={() => setTapped((prev) => !prev)}
          className="relative z-10 flex h-[238px] cursor-pointer items-center justify-center"
        >
          {/* Soft studio backlight halo that blooms subtly behind the lifted 3D stamp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-35 group-focus-within:opacity-35 motion-reduce:transition-none"
            style={{
              backgroundColor: isEspressoGoldCard
                ? "#D4AE5A"
                : universe.cardAccent,
            }}
          />
          <Image
            ref={imgRef}
            src={universe.image}
            alt={universe.imageAlt}
            width={228}
            height={228}
            sizes="228px"
            loading="lazy"
            className={`relative z-10 h-[218px] w-[218px] object-contain transition-[transform,filter] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
              isEspressoGoldCard
                ? "drop-shadow-[0_14px_24px_rgba(12,8,4,0.62)]"
                : ""
            } ${
              tapped
                ? sampleDesign.shape === "round"
                  ? "-translate-y-7 scale-[0.86]"
                  : "-translate-y-6 scale-[0.9]"
                : sampleDesign.shape === "round"
                  ? "group-hover:-translate-y-7 group-hover:scale-[0.86] group-focus-within:-translate-y-7 group-focus-within:scale-[0.86]"
                  : "group-hover:-translate-y-6 group-hover:scale-[0.9] group-focus-within:-translate-y-6 group-focus-within:scale-[0.9]"
            }`}
            draggable={false}
          />

          {/* Floating tilted impression slip matched to each edition's style (keeps 3D stamp visible above) */}
          <div
            aria-hidden="true"
            data-testid={`hover-preview-${universe.id}`}
            className={`pointer-events-none absolute bottom-1 left-1/2 z-20 flex -translate-x-1/2 items-center justify-center rounded-2xl border transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
              sampleDesign.shape === "round"
                ? "h-[116px] w-[156px] px-3 py-2"
                : "h-[84px] w-[88%] max-w-[238px] px-3.5 py-2.5"
            } ${
              isEspressoGoldCard
                ? "border-[#C9A25E]/85 bg-[#2A2018] shadow-[0_16px_32px_rgba(0,0,0,0.58),0_0_0_1px_rgba(201,162,94,0.24)]"
                : "border-black/10 bg-[#FAF8F4] shadow-[0_14px_28px_rgba(0,0,0,0.34)]"
            } ${
              tapped
                ? "translate-y-0 -rotate-2 scale-100 opacity-100"
                : "translate-y-3 rotate-0 scale-95 opacity-0 group-hover:translate-y-0 group-hover:-rotate-2 group-hover:scale-100 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:-rotate-2 group-focus-within:scale-100 group-focus-within:opacity-100"
            }`}
          >
            <div
              className={`flex items-center justify-center ${
                sampleDesign.shape === "round"
                  ? "aspect-square h-full"
                  : "h-full w-full"
              }`}
            >
              <StampPreview
                design={sampleDesign}
                showGuideWhenNoBorder={false}
                roughInk={false}
                autoFitText={true}
                fillArea={true}
                inkHexOverride={
                  isEspressoGoldCard
                    ? "#E8CB8E"
                    : sampleDesign.inkColor === "red"
                      ? "#B91C1C"
                      : undefined
                }
                className="h-full w-full"
              />
            </div>
          </div>
        </div>

        {/* Editorial card copy & actions */}
        <div className="relative z-10 mt-2 flex flex-1 flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-1.5">
              <span
                className={`min-w-0 truncate font-mono text-[10px] tracking-[0.06em] uppercase ${
                  isLight
                    ? "text-[#4a3a22]"
                    : isEspressoGoldCard
                      ? "text-[#F6EBD6]/78"
                      : "text-white/75"
                }`}
              >
                {universe.typeLabel}
              </span>
              <span
                data-testid={`card-size-${universe.id}`}
                className={`shrink-0 whitespace-nowrap font-mono text-[11px] font-semibold ${
                  isLight
                    ? "text-[#1c1711]"
                    : isEspressoGoldCard
                      ? "text-[#F6EBD6]"
                      : "text-white"
                }`}
              >
                {universe.sampleSizeLabel}
              </span>
            </div>

            <CardHeadingTag
              className={`font-editorial mt-1.5 text-[1.7rem] font-semibold leading-tight ${
                isLight
                  ? "text-[#1a150e]"
                  : isEspressoGoldCard
                    ? "text-[#F6EBD6]"
                    : "text-white"
              }`}
            >
              <Link
                href={`/products/${universe.id}`}
                className="hover:underline decoration-1 underline-offset-4"
              >
                {universe.title}
              </Link>
            </CardHeadingTag>
            <p
              className={`mt-1 font-mono text-[11px] font-medium ${
                isLight
                  ? "text-[#3d2e17]"
                  : isEspressoGoldCard
                    ? "text-[#F6EBD6]/95"
                    : "text-white/95"
              }`}
            >
              Best for: {universe.bestFor.toLowerCase()}
            </p>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight
                  ? "text-[#2f271d]"
                  : isEspressoGoldCard
                    ? "text-[#F6EBD6]/85"
                    : "text-white/85"
              }`}
            >
              {universe.description}
            </p>
          </div>

          <div
            className={`mt-5 flex items-center justify-between gap-2 border-t pt-4 ${
              isLight
                ? "border-[#5a4626]/20"
                : isEspressoGoldCard
                  ? "border-[#F6EBD6]/20"
                  : "border-white/18"
            }`}
          >
            <Link
              href={`/products/${universe.id}`}
              aria-label={`View ${universe.title} full specifications and FAQs`}
              className={`inline-flex min-h-[44px] items-center whitespace-nowrap font-mono text-xs font-medium tracking-wider uppercase hover:underline ${
                isLight
                  ? "text-[#2c2214] hover:text-black"
                  : isEspressoGoldCard
                    ? "text-[#F6EBD6]/95 hover:text-[#FFF8EB]"
                    : "text-white/95 hover:text-white"
              }`}
            >
              View details
            </Link>
            <Link
              href={`/designer?edition=${universe.id}`}
              onClick={handleCustomizeClick}
              className={`desk-btn inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wider uppercase ${
                isEspressoGoldCard
                  ? "shadow-[0_6px_18px_rgba(12,8,4,0.35)] hover:brightness-105"
                  : ""
              }`}
              style={{
                backgroundColor: isEspressoGoldCard ? "#D4AE5A" : universe.ctaBg,
                color: isEspressoGoldCard ? "#1A130C" : universe.ctaText,
              }}
            >
              <span>Customize</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}

export function CollectionShowcase({
  heading = "COLLECTION",
  subheading = "Four studio stamp builds — each engineered for crisp impressions, exact millimetre sizing, and instant online customization.",
  scope = "home",
  showFilters = false,
  layoutMode = "carousel-on-mobile",
  headingAs = "h2",
}: {
  heading?: string;
  subheading?: string;
  scope?: "home" | "all";
  showFilters?: boolean;
  layoutMode?: "carousel-on-mobile" | "grid";
  headingAs?: "h1" | "h2";
}) {
  const HeadingTag = headingAs;
  const items = scope === "all" ? STAMP_UNIVERSES : HOME_HERO_UNIVERSES;
  const [activeFilter, setActiveFilter] = useState<CollectionFilterId>("all");

  const filterCounts = useMemo(() => {
    const counts: Record<CollectionFilterId, number> = {
      all: items.length,
      rubber: 0,
      "pre-inked": 0,
      "self-inking": 0,
      "date-number": 0,
      embosser: 0,
    };
    for (const item of items) {
      counts[item.filterCategory] += 1;
    }
    return counts;
  }, [items]);

  const visibleItems = useMemo(() => {
    if (!showFilters || activeFilter === "all") return items;
    return items.filter((u) => u.filterCategory === activeFilter);
  }, [items, showFilters, activeFilter]);

  const isGridMode = layoutMode === "grid";

  return (
    <section
      aria-labelledby="collection-heading"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24"
    >
      <div className="mb-6 flex flex-col justify-between gap-4 md:mb-8 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-ink-muted uppercase">
            Studio editions
          </p>
          <HeadingTag
            id="collection-heading"
            className="font-poster mt-2 text-5xl text-ink uppercase sm:text-7xl"
          >
            {heading}
          </HeadingTag>
        </div>
        <p className="max-w-md text-base text-ink-muted">{subheading}</p>
      </div>

      {/* Filter chips with live counts (Collection page) */}
      {showFilters && (
        <div
          role="group"
          aria-label="Filter stamp builds by category"
          className="mb-7 flex flex-wrap gap-2"
        >
          {COLLECTION_FILTERS.map((f) => {
            const active = activeFilter === f.id;
            const count = filterCounts[f.id];
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveFilter(f.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-200 motion-reduce:transition-none ${
                  active
                    ? "border-ink bg-ink text-white shadow-sm"
                    : "border-line-strong bg-sheet text-ink hover:border-ink"
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-paper text-ink-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Grid mode (Collection page: 4 desktop / 2 tablet / 1 mobile, equal height)
          OR Mobile swipeable row (Home page) */}
      <div
        key={activeFilter}
        className={
          isGridMode
            ? "grid grid-cols-1 items-stretch gap-5 transition-opacity duration-300 motion-reduce:transition-none md:grid-cols-2 md:gap-6 xl:grid-cols-4"
            : "no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-4"
        }
      >
        {visibleItems.map((u) => (
          <StillCollectionCard
            key={u.id}
            universe={u}
            isGridMode={isGridMode}
            cardHeadingAs={headingAs === "h1" ? "h2" : "h3"}
          />
        ))}
      </div>

      {!isGridMode && (
        <p className="mt-2 font-mono text-[11px] text-ink-muted md:hidden">
          Swipe sideways to explore all {items.length} editions &rarr;
        </p>
      )}
    </section>
  );
}
