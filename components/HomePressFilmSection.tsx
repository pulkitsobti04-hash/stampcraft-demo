"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { StampPreview } from "@/components/StampPreview";
import {
  getDesignSnapshot,
  getServerDesignSnapshot,
  subscribeDesignStore,
} from "@/lib/stampStorage";
import { buildStampDefaultDesign } from "@/lib/editor/stampDefaults";

// Lazy-loaded ONLY when Section 1 approaches the viewport — zero Three.js on first load
const HomePressFilmStage = dynamic(
  () =>
    import("@/components/HomePressFilmStage").then((m) => m.HomePressFilmStage),
  { ssr: false }
);

const UNIFIED_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

function getPressBeats(hasSavedDesign: boolean) {
  return [
    {
      id: "set",
      word: "Set.",
      kicker: "01 · ALIGN TO THE MILLIMETRE",
      caption:
        "Turned walnut handle poised squarely above thick cream paper.",
    },
    {
      id: "press",
      word: "Press.",
      kicker: "02 · EVEN PRESSURE, DEEP WEIGHT",
      caption:
        "One firm vertical strike seats every character cleanly into the paper.",
    },
    {
      id: "proof",
      word: "Proof.",
      kicker: "03 · REAL INK, READY TO APPROVE",
      caption: hasSavedDesign
        ? "Your saved design stays crisp on paper the moment the stamp lifts."
        : "Sample design stays crisp on paper the moment the stamp lifts.",
    },
  ] as const;
}

function detectPreferStillFallback(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return true;
  const isPhone = window.innerWidth < 768;
  const lowCores =
    typeof navigator.hardwareConcurrency === "number" &&
    navigator.hardwareConcurrency <= 4;
  const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  if (isPhone && (lowCores || lowMem)) return true;
  return false;
}

export function HomePressFilmSection() {
  const snapshot = useSyncExternalStore(
    subscribeDesignStore,
    getDesignSnapshot,
    getServerDesignSnapshot
  );

  const design = useMemo(
    () =>
      snapshot.hasSavedDesign
        ? snapshot.design
        : buildStampDefaultDesign("walnut-craft"),
    [snapshot]
  );
  const proofAspect = useMemo(
    () => design.widthMm / Math.max(1, design.heightMm),
    [design.widthMm, design.heightMm]
  );
  const beats = useMemo(
    () => getPressBeats(snapshot.hasSavedDesign),
    [snapshot.hasSavedDesign]
  );
  const designSourceLabel = snapshot.hasSavedDesign
    ? "Your saved design"
    : "Sample design";

  const sectionRef = useRef<HTMLElement | null>(null);
  const hiddenProofWrapRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(0);

  const [nearSection, setNearSection] = useState(false);
  const [inViewport, setInViewport] = useState(false);
  const [stillMode, setStillMode] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [activeBeat, setActiveBeat] = useState<0 | 1 | 2>(0);
  const [ctaRevealed, setCtaRevealed] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [proofDataUrl, setProofDataUrl] = useState<string | null>(null);

  // Load 3D (or still fallback) ONLY when section is near — zero hydration TBT on initial page load
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const nearObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          if (detectPreferStillFallback()) {
            setStillMode(true);
          }
          setNearSection(true);
          nearObserver.disconnect();
        }
      },
      { rootMargin: "900px 0px" }
    );
    nearObserver.observe(el);

    const visObserver = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        setInViewport(visible);
        window.dispatchEvent(
          new CustomEvent("stampcraft-press-webgl", {
            detail: { active: visible },
          })
        );
      },
      { threshold: 0.01 }
    );
    visObserver.observe(el);

    return () => {
      nearObserver.disconnect();
      visObserver.disconnect();
      window.dispatchEvent(
        new CustomEvent("stampcraft-press-webgl", {
          detail: { active: false },
        })
      );
    };
  }, []);

  // Serialize crisp vector SVG proof (shader applies realistic stamped-ink density, fibre edges & edge darkening)
  useEffect(() => {
    if (!nearSection || stillMode) return;
    const raf = window.requestAnimationFrame(() => {
      const svg = hiddenProofWrapRef.current?.querySelector("svg");
      if (!svg) return;
      try {
        const clone = svg.cloneNode(true) as SVGSVGElement;
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        const vb = svg.viewBox?.baseVal;
        const w = vb && vb.width > 0 ? vb.width : 400;
        const h = vb && vb.height > 0 ? vb.height : 200;
        clone.setAttribute("width", String(Math.round(w * 3)));
        clone.setAttribute("height", String(Math.round(h * 3)));
        const xml = new XMLSerializer().serializeToString(clone);
        const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
        setProofDataUrl(encoded);
      } catch {
        // Ignore serialization errors
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [nearSection, stillMode, design]);

  // Scrub scroll progress 0..1 smoothly in both directions (rAF-throttled, zero scroll hijacking)
  useEffect(() => {
    if (!nearSection || stillMode) return;
    let rafId = 0;
    const updateFromScroll = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const p = Math.max(0, Math.min(1, raw));
      progressRef.current = p;

      const nextBeat: 0 | 1 | 2 = p < 0.34 ? 0 : p < 0.62 ? 1 : 2;
      setActiveBeat((prev) => (prev === nextBeat ? prev : nextBeat));
      const nextCta = p >= 0.7;
      setCtaRevealed((prev) => (prev === nextCta ? prev : nextCta));
      const nextPct = Math.round(p * 100);
      setProgressPct((prev) =>
        Math.abs(prev - nextPct) >= 2 ? nextPct : prev
      );
    };

    const scheduleUpdate = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [nearSection, stillMode]);

  const handleFallbackNeeded = useCallback(() => {
    setStillMode(true);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const show3D = nearSection && !stillMode;
  const hiddenProofW = design.shape === "round" ? 420 : 520;
  const hiddenProofH =
    design.shape === "round"
      ? 420
      : Math.max(160, Math.round(520 / Math.max(0.8, proofAspect)));

  return (
    <section
      ref={sectionRef}
      id="the-press"
      data-testid="home-press-film"
      aria-labelledby="press-film-heading"
      className={
        stillMode
          ? "relative w-full overflow-x-clip bg-[#090706] py-20 text-[#f5efe2] sm:py-28"
          : "relative h-[190vh] w-full overflow-x-clip bg-[#090706] text-[#f5efe2]"
      }
    >
      {/* Hidden offscreen SVG proof source sized at true design aspect ratio for crisp 3D texture transfer */}
      {show3D && (
        <div
          ref={hiddenProofWrapRef}
          aria-hidden="true"
          style={{ width: `${hiddenProofW}px`, height: `${hiddenProofH}px` }}
          className="pointer-events-none fixed -left-[9999px] top-0 opacity-0"
        >
          <StampPreview
            design={design}
            showGuideWhenNoBorder={false}
            roughInk={false}
            autoFitText={true}
            fillArea={true}
            className="h-full w-full"
          />
        </div>
      )}

      {stillMode ? (
        /* Graceful still-image dark studio scene (weak phones, no WebGL, prefers-reduced-motion) */
        <div
          data-testid="press-still-fallback"
          className="relative mx-auto max-w-7xl px-4 sm:px-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 68% 58% at 62% 46%, rgba(92,62,38,0.2) 0%, rgba(9,7,6,0) 72%)",
            }}
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs tracking-[0.22em] text-[#e6c484] uppercase">
                The Press · {designSourceLabel}
              </p>
              <h2
                id="press-film-heading"
                className="font-editorial mt-3 text-5xl leading-[0.98] font-semibold tracking-[-0.02em] text-[#faf4e8] sm:text-6xl"
              >
                Set. Press. Proof.
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-[#e2d8c7]">
                Turned walnut weight meets thick cream paper. Every line you set
                in the designer transfers cleanly as real ink—ready to approve
                before a die is ever cut.
              </p>
              <div className="mt-7">
                <Link
                  href="/designer"
                  className="desk-btn inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#f2cf5b] px-7 py-3 text-xs font-bold tracking-[0.14em] text-[#14141a] uppercase hover:bg-[#f7db79]"
                >
                  <span>Design your stamp</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>

            <div className="relative flex flex-col items-center lg:col-span-7">
              <div className="relative z-10 -mb-8 flex justify-center">
                <Image
                  src="/stamps/walnut-heritage-rubber-stamp.png"
                  alt="Walnut Heritage rubber stamp poised above cream paper"
                  width={340}
                  height={340}
                  sizes="(max-width: 640px) 240px, 320px"
                  className="h-[220px] w-[220px] object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.75)] sm:h-[290px] sm:w-[290px]"
                />
              </div>

              <div
                className="relative w-full max-w-[460px] rounded-sm px-6 py-8 shadow-[0_32px_70px_rgba(0,0,0,0.85)]"
                style={{
                  background:
                    "radial-gradient(ellipse 75% 70% at 50% 45%, #faf5ea 0%, #efe6d4 75%, #e2d5be 100%)",
                  transform: "perspective(900px) rotateX(18deg)",
                }}
              >
                <div className="mx-auto flex h-[126px] max-w-[300px] items-center justify-center">
                  <StampPreview
                    design={design}
                    showGuideWhenNoBorder={false}
                    roughInk={true}
                    autoFitText={true}
                    fillArea={true}
                    className="h-full w-full"
                  />
                </div>
                <p className="mt-3 text-center font-mono text-[10px] tracking-[0.18em] text-[#5c4d38] uppercase">
                  {designSourceLabel}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Pinned 250vh full-bleed dark 3D studio film stage
           - Desktop (md+): Left 35% kept deep dark for ALL typography (>11:1 contrast), stamp & paper framed on the right 65%
           - Mobile (<md): 3D scene sits cleanly below header in top band; ALL text sits cleanly below the scene in bottom dark band */
        <div className="sticky top-0 flex h-[100svh] w-full flex-col overflow-hidden bg-[#090706] md:block">
          {/* Warm dark vignette studio backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 62% 58% at 68% 48%, #221610 0%, #110b08 52%, #070504 100%)",
            }}
          />

          {/* Subtle dark-scene film grain */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[4] opacity-[0.04] mix-blend-overlay"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,244,225,0.65) 0.55px, transparent 0.55px)",
              backgroundSize: "4px 4px",
            }}
          />

          {/* 3D WebGL Walnut Press Stage with instant warm poster backdrop (never blank while WebGL mounts) */}
          <div
            data-testid="press-canvas-region"
            className="relative z-[2] mt-[66px] min-h-0 flex-[1.18] w-full md:absolute md:inset-0 md:mt-0 md:flex-none"
          >
            {/* Instant fallback poster that fades smoothly out as soon as the first WebGL frame paints */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-500 md:pl-[34%] ${
                sceneReady ? "opacity-0" : "opacity-100"
              }`}
            >
              <Image
                src="/stamps/walnut-heritage-rubber-stamp.png"
                alt=""
                width={320}
                height={320}
                className="h-[220px] w-[220px] object-contain opacity-80 drop-shadow-[0_28px_40px_rgba(0,0,0,0.85)] md:h-[290px] md:w-[290px]"
              />
            </div>
            {show3D && (
              <HomePressFilmStage
                progressRef={progressRef}
                proofDataUrl={proofDataUrl}
                proofAspect={proofAspect}
                active={inViewport}
                onFallbackNeeded={handleFallbackNeeded}
                onSceneReady={handleSceneReady}
              />
            )}
          </div>

          {/* Desktop-only left 35% deep dark editorial scrim: guarantees >10:1 contrast & zero paper overlap */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-[5] hidden w-[46%] md:block"
            style={{
              background:
                "linear-gradient(90deg, #070504 0%, #070504 62%, rgba(7,5,4,0.88) 76%, rgba(7,5,4,0) 100%)",
            }}
          />

          {/* EDITORIAL TYPOGRAPHY COLUMN:
              - Mobile: solid dark band directly BELOW the 3D scene (zero overlap with paper!)
              - Desktop: dedicated left 35% dark column spanning top-to-bottom below header */}
          <div
            data-testid="press-text-panel"
            className="relative z-10 flex flex-none flex-col justify-between border-t border-white/10 bg-[#070504] px-5 pt-4 pb-6 md:h-full md:w-[35%] md:max-w-[540px] md:border-t-0 md:bg-transparent md:px-8 md:pt-24 md:pb-12 lg:px-12"
          >
            {/* Top status row: section label, saved vs sample label, progress */}
            <div className="flex items-center justify-between gap-3 md:flex-col md:items-start md:gap-4">
              <div>
                <p className="font-mono text-xs tracking-[0.22em] text-[#e6c484] uppercase">
                  The Press
                </p>
                <p
                  data-testid="press-design-source"
                  className="mt-1 font-mono text-xs tracking-[0.14em] text-[#d6cbb8] uppercase"
                >
                  {designSourceLabel}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="h-[2px] w-20 overflow-hidden rounded-full bg-white/15 md:w-28"
                >
                  <div
                    className="h-full bg-[#e6c484]"
                    style={{
                      transform: `scaleX(${Math.max(0.06, progressPct / 100)})`,
                      transformOrigin: "left center",
                      transition: `transform 180ms ${UNIFIED_EASE}`,
                    }}
                  />
                </div>
                <span className="font-mono text-xs tracking-[0.18em] text-[#e6c484] uppercase">
                  {String(activeBeat + 1).padStart(2, "0")} / 03
                </span>
              </div>
            </div>

            {/* Main beat copy + masked "Set." "Press." "Proof." + CTA */}
            <div className="mt-4 md:mt-auto">
              <div className="overflow-hidden">
                <p
                  key={beats[activeBeat].kicker}
                  data-testid="press-beat-kicker"
                  className="animate-hero-text-swap font-mono text-xs tracking-[0.18em] text-[#e6c484] uppercase"
                >
                  {beats[activeBeat].kicker}
                </p>
              </div>

              <h2
                id="press-film-heading"
                className="font-editorial relative mt-1.5 h-[1.22em] text-4xl leading-[1.02] font-semibold tracking-[-0.025em] text-[#faf4e8] sm:text-5xl md:mt-2 md:text-6xl lg:text-[5rem]"
              >
                {beats.map((beat, idx) => {
                  const isCurrent = idx === activeBeat;
                  const isPast = idx < activeBeat;
                  return (
                    <span
                      key={beat.id}
                      aria-hidden={!isCurrent}
                      className="absolute inset-0 block overflow-hidden pb-[0.18em]"
                    >
                      <span
                        className="block"
                        style={{
                          transform: isCurrent
                            ? "translate3d(0, 0, 0)"
                            : isPast
                              ? "translate3d(0, -110%, 0)"
                              : "translate3d(0, 110%, 0)",
                          transition: `transform 540ms ${UNIFIED_EASE}`,
                        }}
                      >
                        {beat.word}
                      </span>
                    </span>
                  );
                })}
              </h2>

              <p
                key={beats[activeBeat].id}
                data-testid="press-beat-caption"
                className="animate-hero-text-swap mt-1.5 max-w-sm text-sm leading-relaxed text-[#e2d8c7] md:mt-2.5 md:text-base"
              >
                {beats[activeBeat].caption}
              </p>

              {/* CTA & Scroll Hint — cleanly stacked in the dark text column */}
              <div className="mt-4 flex flex-wrap items-center gap-4 md:mt-7 md:flex-col md:items-start md:gap-3">
                <div
                  style={{
                    clipPath: ctaRevealed
                      ? "inset(0 0 0 0 round 999px)"
                      : "inset(0 0 100% 0 round 999px)",
                    transform: ctaRevealed
                      ? "translate3d(0, 0, 0) scale(1)"
                      : "translate3d(0, 10px, 0) scale(0.96)",
                    transition: `clip-path 560ms ${UNIFIED_EASE}, transform 560ms ${UNIFIED_EASE}`,
                  }}
                >
                  <Link
                    href="/designer"
                    data-testid="press-design-cta"
                    className="desk-btn inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#f2cf5b] px-7 py-3 text-xs font-bold tracking-[0.14em] text-[#14141a] uppercase hover:bg-[#f7db79]"
                  >
                    <span>Design your stamp</span>
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                </div>

                <span className="font-mono text-xs tracking-[0.16em] text-[#cfc5b4] uppercase">
                  {activeBeat < 2
                    ? "Scroll down to press"
                    : "Scroll up to lift & replay"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
