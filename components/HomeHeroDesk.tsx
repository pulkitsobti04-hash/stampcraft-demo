"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  IVORY_HERO_BACKGROUND,
  LiquidInkCanvas,
  buildLiquidInkCssBackground,
} from "@/components/LiquidInkCanvas";
import { Stage3DSkeleton } from "@/components/LoadingSkeletons";
import { StampPreview } from "@/components/StampPreview";
import { editorDocToLegacyStampDesign } from "@/lib/editor/migration";
import { refitDocumentForTarget } from "@/lib/editor/stampDefaults";
import { playUniqueStampSound } from "@/lib/stampAudio";
import {
  INK_COLORS,
  InkColor,
  StampShape,
  formatDimensions,
} from "@/lib/stampTypes";
import { STAMP_UNIVERSES } from "@/lib/stampUniverses";

const Hero3DStampStage = dynamic(
  () =>
    import("@/components/Hero3DStampStage").then((m) => m.Hero3DStampStage),
  {
    ssr: false,
    loading: () => (
      <Stage3DSkeleton heightClass="h-[310px] sm:h-[420px] lg:h-[500px]" />
    ),
  }
);

const QUICK_SHAPES: { id: StampShape; label: string }[] = [
  { id: "rectangle", label: "Rect" },
  { id: "round", label: "Round" },
  { id: "oval", label: "Oval" },
];

const QUICK_INKS: InkColor[] = ["green", "blue", "black", "red"];

interface InkDropletSpec {
  id: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  width: number;
  height: number;
  rotDeg: number;
}

interface InkRevealState {
  id: number;
  targetIndex: number;
  mode: "organic" | "circle" | "fade";
  xPx: number;
  yPx: number;
  maxRadius: number;
  polyStart: string;
  polyEnd: string;
  droplets: InkDropletSpec[];
}

const INK_REVEAL_MS = 700;
const INK_REDUCED_MS = 150;
const INK_SWAP_RATIO = 0.45;

/**
 * Generates matching 36-vertex organic slightly-uneven polygons (start -> end)
 * for GPU-composited `clip-path: polygon(...)` interpolation, plus 3 tiny
 * subtle droplets riding just ahead of the upper leading ink rim.
 */
function buildOrganicInkGeometry(
  xPx: number,
  yPx: number,
  maxRadius: number,
  seed: number
): { polyStart: string; polyEnd: string; droplets: InkDropletSpec[] } {
  const N = 64;
  const phase = (seed * 1.17) % (Math.PI * 2);
  const startBase = 14;
  // Slightly oversize final radius so even inward organic waves cover all 4 corners
  const endBase = maxRadius * 1.045;

  const startPts: string[] = [];
  const endPts: string[] = [];

  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const wave =
      1 +
      0.022 * Math.sin(3 * a + phase) +
      0.014 * Math.cos(5 * a - phase * 1.35) +
      0.008 * Math.sin(7 * a + phase * 0.65);
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const r0 = startBase * wave;
    const r1 = endBase * wave;
    startPts.push(`${(xPx + cosA * r0).toFixed(1)}px ${(yPx + sinA * r0).toFixed(1)}px`);
    endPts.push(`${(xPx + cosA * r1).toFixed(1)}px ${(yPx + sinA * r1).toFixed(1)}px`);
  }

  // 3 tiny subtle micro-droplets traveling just 12-26px ahead of the upper ink rim
  const driftDeg = ((seed % 5) - 2) * 5;
  const rawDrops: [number, number, number, number][] = [
    [-124 + driftDeg, 1.032, 7.5, 5.5],
    [-78 + driftDeg * 0.8, 1.042, 6, 4.5],
    [-34 + driftDeg * 0.6, 1.028, 4.8, 4.2],
  ];

  const droplets: InkDropletSpec[] = rawDrops.map(([deg, leadMult, width, height], i) => {
    const rad = (deg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const startDist = startBase * leadMult + 6;
    const endDist = endBase * leadMult + 18;
    return {
      id: i,
      sx: Number((xPx + cosA * startDist - width / 2).toFixed(1)),
      sy: Number((yPx + sinA * startDist - height / 2).toFixed(1)),
      ex: Number((xPx + cosA * endDist - width / 2).toFixed(1)),
      ey: Number((yPx + sinA * endDist - height / 2).toFixed(1)),
      width,
      height,
      rotDeg: Number((deg + 90).toFixed(1)),
    };
  });

  return {
    polyStart: `polygon(${startPts.join(", ")})`,
    polyEnd: `polygon(${endPts.join(", ")})`,
    droplets,
  };
}

function getHeroBgStyle(u: (typeof STAMP_UNIVERSES)[number]): React.CSSProperties {
  if (u.lightCard) {
    return {
      backgroundColor: "#CBB38D",
      backgroundImage: IVORY_HERO_BACKGROUND,
    };
  }
  return buildLiquidInkCssBackground(u.shaderDeep, u.shaderMid, u.shaderHighlight);
}

export function HomeHeroDesk() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [contentIndex, setContentIndex] = useState(0);
  const [baseBgIndex, setBaseBgIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [hasSwitched, setHasSwitched] = useState(false);
  const [customName, setCustomName] = useState("Kaveri Print Works");
  const [shapeOverride, setShapeOverride] = useState<StampShape | null>(null);
  const [inkOverride, setInkOverride] = useState<InkColor | null>(null);
  const [viewMode, setViewMode] = useState<"studio" | "3d">("studio");
  const [pressSignal, setPressSignal] = useState(0);
  const [slamKey, setSlamKey] = useState<number | null>(null);
  const [stampCount, setStampCount] = useState(0);
  const [proofAngle, setProofAngle] = useState(-1.2);
  const [stampRollover, setStampRollover] = useState(false);
  const [hasDragged3D, setHasDragged3D] = useState(false);
  const [inkReveal, setInkReveal] = useState<InkRevealState | null>(null);
  const [holdingPrevImageIdx, setHoldingPrevImageIdx] = useState<number | null>(
    null
  );
  const [textLightOverride, setTextLightOverride] = useState<boolean | null>(
    null
  );

  // Smooth pointer coordinates (0..1 for GLSL shader, -1..1 for bounded <=12px depth parallax)
  const [pointer, setPointer] = useState({ u: 0.5, v: 0.5, x: 0, y: 0 });
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectedIndexRef = useRef(0);
  const contentIndexRef = useRef(0);
  const revealSeqRef = useRef(0);
  const themeTimerRef = useRef<number | null>(null);
  const swapTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);
  const unmountRafRef = useRef<number | null>(null);

  const universe = STAMP_UNIVERSES[contentIndex];
  const baseBgUniverse = STAMP_UNIVERSES[baseBgIndex];
  const effectiveViewMode: "studio" | "3d" = universe.has360View
    ? viewMode
    : "studio";
  const isLightSlide = textLightOverride ?? Boolean(universe.lightCard);
  const isBaseLightBg = Boolean(baseBgUniverse.lightCard);
  const titleWords = useMemo(() => universe.title.split(" "), [universe.title]);

  const clearRevealTimers = () => {
    if (themeTimerRef.current !== null) {
      window.clearTimeout(themeTimerRef.current);
      themeTimerRef.current = null;
    }
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
    if (unmountRafRef.current !== null) {
      window.cancelAnimationFrame(unmountRafRef.current);
      unmountRafRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearRevealTimers();
    };
  }, []);

  const selectUniverse = (
    nextIdx: number,
    dir?: 1 | -1,
    clickedThumbEl?: HTMLElement | null
  ) => {
    const currentSelected = selectedIndexRef.current;
    const wrapped =
      ((nextIdx % STAMP_UNIVERSES.length) + STAMP_UNIVERSES.length) %
      STAMP_UNIVERSES.length;
    if (wrapped === currentSelected) return;

    // Cancel any in-flight reveal cleanly without queueing or flashing
    clearRevealTimers();
    setBaseBgIndex(contentIndexRef.current);
    setTextLightOverride(null);

    const nextUniverse = STAMP_UNIVERSES[wrapped];
    // Preload next stamp image immediately so 45% swap has zero blank frame
    if (typeof window !== "undefined") {
      const preload = new window.Image();
      preload.src = nextUniverse.image;
      preload.decode?.().catch(() => {});
    }

    const secEl = sectionRef.current;
    const secRect = secEl?.getBoundingClientRect();
    const secW = Math.max(1, Math.round(secRect?.width ?? window.innerWidth));
    const secH = Math.max(1, Math.round(secRect?.height ?? window.innerHeight));

    // Clicked thumbnail -> its centre; arrows/swipe/keyboard -> active thumbnail centre
    const anchorEl =
      clickedThumbEl ??
      thumbRefs.current[currentSelected] ??
      thumbRefs.current[wrapped];

    let xPx = secW * 0.5;
    let yPx = secH * 0.9;
    if (secRect && anchorEl) {
      const btnRect = anchorEl.getBoundingClientRect();
      xPx = btnRect.left + btnRect.width / 2 - secRect.left;
      yPx = btnRect.top + btnRect.height / 2 - secRect.top;

      // Clamp origin within visible thumbnail strip on narrow mobile screens
      const stripRect = stripRef.current?.getBoundingClientRect();
      if (stripRect) {
        const minX = stripRect.left - secRect.left + 20;
        const maxX = stripRect.right - secRect.left - 20;
        if (maxX > minX) {
          xPx = Math.min(maxX, Math.max(minX, xPx));
        }
      }
    }

    const maxRadius =
      Math.ceil(
        Math.hypot(Math.max(xPx, secW - xPx), Math.max(yPx, secH - yPx))
      ) + 24;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobileViewport =
      typeof window !== "undefined" && window.innerWidth < 768;

    const mode: InkRevealState["mode"] = reducedMotion
      ? "fade"
      : isMobileViewport
        ? "circle"
        : "organic";
    const totalMs = reducedMotion ? INK_REDUCED_MS : INK_REVEAL_MS;
    const swapMs = Math.round(totalMs * INK_SWAP_RATIO);

    const seq = revealSeqRef.current + 1;
    revealSeqRef.current = seq;

    const organic =
      mode === "organic"
        ? buildOrganicInkGeometry(xPx, yPx, maxRadius, seq)
        : { polyStart: "", polyEnd: "", droplets: [] };

    selectedIndexRef.current = wrapped;
    setSelectedIndex(wrapped);
    setHasSwitched(true);
    setDirection(dir ?? (nextIdx >= currentSelected ? 1 : -1));
    setInkReveal({
      id: seq,
      targetIndex: wrapped,
      mode,
      xPx: Number(xPx.toFixed(1)),
      yPx: Number(yPx.toFixed(1)),
      maxRadius,
      polyStart: organic.polyStart,
      polyEnd: organic.polyEnd,
      droplets: organic.droplets,
    });

    // Keep text contrast high across Dark <-> Ivory as the ink edge sweeps the left headline
    const prevLight = Boolean(STAMP_UNIVERSES[contentIndexRef.current].lightCard);
    const nextLight = Boolean(nextUniverse.lightCard);
    if (prevLight !== nextLight && mode !== "fade") {
      const distToText = Math.hypot(xPx - secW * 0.22, yPx - secH * 0.44);
      const frac = Math.min(0.85, Math.max(0.15, distToText / maxRadius));
      // Approximate inverse of CSS ease-out so text flips right as the ink front reaches it
      const textHitMs = Math.min(
        swapMs,
        Math.max(110, Math.round(totalMs * Math.pow(frac, 1.45)))
      );
      themeTimerRef.current = window.setTimeout(() => {
        if (revealSeqRef.current !== seq) return;
        setTextLightOverride(nextLight);
      }, textHitMs);
    }

    // Swap stamp image & text when ink circle passes the hero centre (~45%)
    swapTimerRef.current = window.setTimeout(() => {
      if (revealSeqRef.current !== seq) return;
      const prevContent = contentIndexRef.current;
      if (prevContent !== wrapped) {
        setHoldingPrevImageIdx(prevContent);
      }
      contentIndexRef.current = wrapped;
      setContentIndex(wrapped);
      setTextLightOverride(null);
      setShapeOverride(null);
      setInkOverride(null);
    }, swapMs);

    // Commit underlying background when reveal finishes, then unmount overlay seamlessly
    doneTimerRef.current = window.setTimeout(() => {
      if (revealSeqRef.current !== seq) return;
      setBaseBgIndex(wrapped);
      unmountRafRef.current = window.requestAnimationFrame(() => {
        unmountRafRef.current = window.requestAnimationFrame(() => {
          if (revealSeqRef.current !== seq) return;
          setInkReveal((curr) => (curr?.id === seq ? null : curr));
        });
      });
    }, totalMs);
  };

  const selectUniverseRef = useRef(selectUniverse);

  useEffect(() => {
    selectUniverseRef.current = selectUniverse;
    selectedIndexRef.current = selectedIndex;
    contentIndexRef.current = contentIndex;
  });

  useEffect(() => {
    if (!hasSwitched) return;
    const strip = stripRef.current;
    const btn = thumbRefs.current[selectedIndex];
    if (!strip || !btn || strip.scrollWidth <= strip.clientWidth) return;
    const targetLeft = btn.offsetLeft - (strip.clientWidth - btn.clientWidth) / 2;
    strip.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  }, [selectedIndex, hasSwitched]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        selectUniverseRef.current(selectedIndexRef.current + 1, 1);
      } else if (e.key === "ArrowLeft") {
        selectUniverseRef.current(selectedIndexRef.current - 1, -1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const activeShape = shapeOverride ?? universe.shape;
  const activeInk = inkOverride ?? universe.defaultInk;

  const liveDesign = useMemo(() => {
    const base = universe.buildDesign(customName);
    const widthMm =
      activeShape === base.shape
        ? base.widthMm
        : activeShape === "round"
          ? 45
          : activeShape === "oval"
            ? 55
            : base.widthMm;
    const heightMm =
      activeShape === base.shape
        ? base.heightMm
        : activeShape === "round"
          ? 45
          : activeShape === "oval"
            ? 35
            : base.heightMm;

    if (
      base.editorDoc &&
      (activeShape !== base.shape ||
        widthMm !== base.widthMm ||
        heightMm !== base.heightMm ||
        activeInk !== base.inkColor)
    ) {
      const refitted = refitDocumentForTarget(base.editorDoc, {
        editionId: universe.id,
        stampType: universe.stampType,
        shape: activeShape,
        widthMm,
        heightMm,
        inkColor: activeInk,
        isInkless: universe.isInkless,
        compactMinFontPt: universe.compactMinFontPt,
        reservedZone: universe.reservedZone ?? null,
      });
      return editorDocToLegacyStampDesign(refitted);
    }

    return base;
  }, [universe, customName, activeShape, activeInk]);

  const handleStampPress = () => {
    // Zero-delay, always-on bass-rich stamp sound unique to the active build
    playUniqueStampSound(universe.id, universe.stampType);
    setPressSignal((n) => n + 1);
    const key = Date.now();
    setSlamKey(key);
    setStampCount((c) => c + 1);
    // Random print angle strictly between -3 and +3 degrees
    setProofAngle(Number((Math.random() * 6 - 3).toFixed(1)));
    window.setTimeout(() => {
      setSlamKey((curr) => (curr === key ? null : curr));
    }, 520);
  };

  // Pass Home quick-editor intent via query params rather than silently overwriting localStorage.
  // Designer confirms before replacing any existing saved design.
  const fullDesignerHref = useMemo(() => {
    const params = new URLSearchParams();
    params.set("edition", universe.id);
    if (customName.trim() && customName.trim() !== "Kaveri Print Works") {
      params.set("name", customName.trim());
    }
    if (shapeOverride) {
      params.set("shape", shapeOverride);
    }
    if (inkOverride) {
      params.set("ink", inkOverride);
    }
    return `/designer?${params.toString()}`;
  }, [universe.id, customName, shapeOverride, inkOverride]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (window.innerWidth < 768) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const u = (e.clientX - rect.left) / rect.width;
    const v = (e.clientY - rect.top) / rect.height;
    setPointer({ u, v, x: (u - 0.5) * 2, y: (v - 0.5) * 2 });
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 55) {
      if (delta < 0) selectUniverse(selectedIndexRef.current + 1, 1);
      else selectUniverse(selectedIndexRef.current - 1, -1);
    }
  };

  // Multi-plane depth parallax clamped strictly to max 12px
  const watermarkPxX = Number((-pointer.x * 12).toFixed(2));
  const watermarkPxY = Number((-pointer.y * 8).toFixed(2));
  const stampPxX = Number((pointer.x * 6).toFixed(2));
  const stampPxY = Number((pointer.y * 5).toFixed(2));
  const dropletPxX = Number((pointer.x * 10).toFixed(2));
  const dropletPxY = Number((pointer.y * 9).toFixed(2));

  // First-load choreography timings (1.2s total); snappy timings on subsequent switches
  const stampDelayMs = hasSwitched ? 0 : 180;
  const headlineBaseDelayMs = hasSwitched ? 40 : 380;

  return (
    <section
      ref={sectionRef}
      aria-label="Interactive stamp showcase"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPointer({ u: 0.5, v: 0.5, x: 0, y: 0 })}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`relative min-h-screen overflow-x-clip overflow-y-hidden pt-[66px] transition-colors duration-200 ${
        isLightSlide ? "text-[#1c1711]" : "text-white"
      }`}
      style={{ backgroundColor: baseBgUniverse.shaderDeep }}
    >
      {/* LAYER 0: Base Hero Background (stays on old stamp until ink-drop reveal finishes) */}
      <div className="animate-hero-bg-enter pointer-events-none absolute inset-0">
        {isBaseLightBg ? (
          <div
            aria-hidden="true"
            className="h-full w-full"
            style={{
              background: IVORY_HERO_BACKGROUND,
            }}
          />
        ) : (
          <LiquidInkCanvas
            colorDeep={baseBgUniverse.shaderDeep}
            colorMid={baseBgUniverse.shaderMid}
            colorHighlight={baseBgUniverse.shaderHighlight}
            mouseX={pointer.u}
            mouseY={pointer.v}
            shockSignal={pressSignal}
            snapColors={hasSwitched}
            paused={Boolean(inkReveal)}
          />
        )}
      </div>

      {/* Ink-drop circle reveal overlay (never mounted on first load; zero LCP impact) */}
      {inkReveal && (() => {
        const targetUniverse = STAMP_UNIVERSES[inkReveal.targetIndex];
        const nextBgStyle = getHeroBgStyle(targetUniverse);

        if (inkReveal.mode === "fade") {
          return (
            <div
              key={inkReveal.id}
              data-testid="hero-ink-reveal"
              data-ink-mode="fade"
              aria-hidden="true"
              className="animate-ink-drop-fade pointer-events-none absolute inset-0 z-[1]"
              style={nextBgStyle}
            />
          );
        }

        if (inkReveal.mode === "circle") {
          return (
            <div
              key={inkReveal.id}
              data-testid="hero-ink-reveal"
              data-ink-mode="circle"
              aria-hidden="true"
              className="animate-ink-drop-circle pointer-events-none absolute inset-0 z-[1]"
              style={
                {
                  ...nextBgStyle,
                  "--ink-x": `${inkReveal.xPx}px`,
                  "--ink-y": `${inkReveal.yPx}px`,
                  "--ink-r": `${inkReveal.maxRadius}px`,
                } as React.CSSProperties
              }
            />
          );
        }

        const dropletColor = targetUniverse.lightCard
          ? "#DECAA6"
          : targetUniverse.shaderMid;
        const dropletHighlight = targetUniverse.lightCard
          ? "rgba(255,252,244,0.65)"
          : targetUniverse.shaderHighlight;

        return (
          <div
            key={inkReveal.id}
            data-testid="hero-ink-reveal"
            data-ink-mode="organic"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
          >
            {/* Single GPU-composited clip-path organic ink reveal overlay */}
            <div
              className="animate-ink-drop-organic absolute inset-0 h-full w-full"
              style={
                {
                  ...nextBgStyle,
                  "--ink-poly-start": inkReveal.polyStart,
                  "--ink-poly-end": inkReveal.polyEnd,
                } as React.CSSProperties
              }
            />

            {/* 3 tiny subtle droplets traveling just ahead of the expanding ink edge */}
            {inkReveal.droplets.map((drop) => (
              <span
                key={drop.id}
                className="animate-ink-droplet absolute top-0 left-0 rounded-full"
                style={
                  {
                    width: `${drop.width}px`,
                    height: `${drop.height}px`,
                    backgroundColor: dropletColor,
                    boxShadow: `inset 1px 1px 1.5px ${dropletHighlight}`,
                    "--drop-sx": `${drop.sx}px`,
                    "--drop-sy": `${drop.sy}px`,
                    "--drop-ex": `${drop.ex}px`,
                    "--drop-ey": `${drop.ey}px`,
                    "--drop-rot": `${drop.rotDeg}deg`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        );
      })()}

      {/* LAYER 1: Towering Cropped Poster Watermark with <=12px depth parallax */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[46%] z-[2] -translate-y-1/2 overflow-hidden text-center select-none"
        style={{
          transform: `translate3d(${watermarkPxX}px, calc(-50% + ${watermarkPxY}px), 0)`,
          transition: "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.9) 20%, rgba(0,0,0,0.08) 100%)",
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.9) 20%, rgba(0,0,0,0.08) 100%)",
        }}
      >
        <span
          key={universe.id}
          className={`animate-watermark-glide font-poster block whitespace-nowrap text-[clamp(6rem,20vw,17rem)] tracking-tight uppercase ${
            isLightSlide ? "text-[#4a371a]/12" : "text-white/15"
          }`}
        >
          {universe.watermark}
        </span>
      </div>

      {/* Depth-plane floating specular droplets (<=10px independent parallax, desktop only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] hidden lg:block"
        style={{
          transform: `translate3d(${dropletPxX}px, ${dropletPxY}px, 0)`,
          transition: "transform 260ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <span
          className="absolute top-[24%] left-[37%] h-3 w-3 rounded-full opacity-55 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.35),inset_2px_2px_4px_rgba(255,255,255,0.65)]"
          style={{ backgroundColor: universe.cardAccent }}
        />
        <span
          className="absolute top-[64%] left-[61%] h-2.5 w-2.5 rounded-full opacity-50 shadow-[inset_-1px_-1px_3px_rgba(0,0,0,0.35),inset_1px_1px_3px_rgba(255,255,255,0.7)]"
          style={{ backgroundColor: universe.cardAccent }}
        />
        <span
          className="absolute top-[33%] left-[62%] h-2 w-2 rounded-full opacity-45 shadow-[inset_-1px_-1px_2px_rgba(0,0,0,0.3),inset_1px_1px_2px_rgba(255,255,255,0.7)]"
          style={{ backgroundColor: universe.cardAccent }}
        />
      </div>

      {/* Foreground depth-of-field corner bokeh accents (restrained so corners stay near-black) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full opacity-[0.06] blur-3xl transition-colors duration-700"
        style={{
          backgroundColor: universe.shaderHighlight,
          transform: `translate3d(${dropletPxX}px, ${dropletPxY}px, 0)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -right-20 h-56 w-56 rounded-full opacity-[0.05] blur-3xl transition-colors duration-700"
        style={{
          backgroundColor: universe.shaderHighlight,
          transform: `translate3d(${-dropletPxX}px, ${dropletPxY}px, 0)`,
        }}
      />

      {/* MAIN 3-COLUMN FIGMA-GRADE COMPOSITION */}
      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-66px)] max-w-7xl flex-col justify-between px-4 pt-3 pb-6 sm:px-6 lg:pt-8 lg:pb-10">
        <div className="grid flex-1 grid-cols-1 items-center gap-3 sm:gap-5 lg:grid-cols-12 lg:gap-4">
          {/* LEFT COLUMN: Descriptive Site H1 + Editorial Slide Title (always WCAG AA readable in Studio, 3D & light ivory) */}
          <div className="order-1 lg:col-span-4">
            <h1
              className={`font-mono text-xs font-semibold tracking-[0.16em] uppercase ${
                isLightSlide ? "text-[#4a371a]" : "text-white/95"
              }`}
            >
              Custom stamps, designed to the millimetre
            </h1>

            <div key={universe.id} className={`mt-2.5 ${hasSwitched ? "animate-hero-text-swap" : ""}`}>
              <p
                className={`${hasSwitched ? "" : "animate-cinema-rise"} font-mono text-xs tracking-[0.2em] uppercase ${
                  isLightSlide ? "text-[#5a4526]" : "text-white/80"
                }`}
                style={hasSwitched ? undefined : { animationDelay: `${headlineBaseDelayMs}ms` }}
              >
                {universe.eyebrow}
              </p>
              <h2
                className={`font-editorial mt-1.5 text-[2.55rem] font-semibold leading-[0.98] tracking-[-0.02em] sm:mt-2 sm:text-6xl lg:text-[4rem] ${
                  isLightSlide ? "text-[#1a150e]" : "text-white"
                }`}
              >
                {titleWords.map((word, wIdx) => (
                  <span
                    key={`${universe.id}-${word}-${wIdx}`}
                    className="block overflow-hidden pt-0.5 pb-[0.22em] -mb-[0.22em]"
                  >
                    <span
                      className={`${hasSwitched ? "" : "animate-line-mask"} block`}
                      style={
                        hasSwitched
                          ? undefined
                          : {
                              animationDelay: `${headlineBaseDelayMs + 50 + wIdx * 95}ms`,
                            }
                      }
                    >
                      {word}
                      {wIdx < titleWords.length - 1 ? " " : ""}
                    </span>
                  </span>
                ))}
              </h2>
              <p
                className={`${hasSwitched ? "" : "animate-cinema-rise"} mt-2.5 font-mono text-xs font-semibold tracking-[0.18em] uppercase lg:mt-3.5`}
                style={{
                  color: universe.cardAccent,
                  ...(hasSwitched
                    ? {}
                    : { animationDelay: `${headlineBaseDelayMs + 220}ms` }),
                }}
              >
                {universe.tagline}
              </p>
              <p
                className={`${hasSwitched ? "" : "animate-cinema-rise"} mt-2.5 max-w-[350px] text-[14.5px] leading-relaxed sm:text-[15px] lg:mt-4 ${
                  isLightSlide ? "text-[#2d2418]" : "text-white/90"
                }`}
                style={
                  hasSwitched
                    ? undefined
                    : { animationDelay: `${headlineBaseDelayMs + 280}ms` }
                }
              >
                {universe.description}
              </p>

              <ul
                className={`${hasSwitched ? "" : "animate-cinema-rise"} mt-3.5 flex flex-wrap gap-2 lg:mt-6`}
                style={
                  hasSwitched
                    ? undefined
                    : { animationDelay: `${headlineBaseDelayMs + 340}ms` }
                }
              >
                {universe.specPills.map((pill) => (
                  <li
                    key={pill}
                    className={`rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.12em] uppercase backdrop-blur-sm ${
                      isLightSlide
                        ? "border-[#5a4626]/30 bg-[#5a4626]/10 text-[#221a10]"
                        : "border-white/24 bg-black/28 text-white"
                    }`}
                  >
                    {pill}
                  </li>
                ))}
              </ul>

              <div
                className={`${hasSwitched ? "" : "animate-cinema-rise"} mt-7 hidden items-center gap-3 lg:flex`}
                style={
                  hasSwitched
                    ? undefined
                    : { animationDelay: `${headlineBaseDelayMs + 390}ms` }
                }
              >
                <span
                  className={`font-mono text-xs tracking-wider uppercase ${
                    isLightSlide ? "text-[#5a4526]" : "text-white/75"
                  }`}
                >
                  Standard footprint
                </span>
                <span
                  className={`font-mono text-sm font-semibold ${
                    isLightSlide ? "text-[#1a150e]" : "text-white"
                  }`}
                >
                  {universe.sampleSizeLabel}
                </span>
              </div>
            </div>
          </div>

          {/* CENTER COLUMN: Matched Studio Hero & 1-to-1 Interactive 360° 3D Twin */}
          <div
            onMouseEnter={() => setStampRollover(true)}
            onMouseLeave={() => setStampRollover(false)}
            className="group order-2 relative flex flex-col items-center lg:col-span-4"
          >
            {slamKey && (
              <div
                key={slamKey}
                aria-hidden="true"
                className="animate-shockwave pointer-events-none absolute top-1/2 left-1/2 z-0 h-60 w-60 rounded-full border-2"
                style={{ borderColor: universe.cardAccent }}
              />
            )}

            {effectiveViewMode === "studio" ? (
              <button
                type="button"
                onClick={handleStampPress}
                aria-label={`Press ${universe.title} stamp`}
                key={universe.id}
                className={`${hasSwitched ? "animate-hero-photo-swap" : "animate-hero-photo-enter"} relative z-10 flex h-[340px] w-full cursor-pointer items-center justify-center overflow-visible bg-transparent focus-visible:outline-white sm:h-[440px] lg:h-[510px]`}
                style={
                  hasSwitched
                    ? undefined
                    : {
                        animationDelay: `${stampDelayMs}ms`,
                      }
                }
              >
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{
                    transform: `translate3d(${stampPxX}px, ${stampPxY}px, 0) scale(${stampRollover ? 1.07 : 1})`,
                    transition: "transform 340ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                >
                  <div
                    className={`relative flex h-full w-full items-center justify-center ${
                      slamKey ? "animate-hero-slam" : "animate-hero-float"
                    }`}
                  >
                    {holdingPrevImageIdx !== null &&
                      holdingPrevImageIdx !== contentIndex && (
                        <Image
                          src={STAMP_UNIVERSES[holdingPrevImageIdx].image}
                          alt=""
                          aria-hidden="true"
                          width={500}
                          height={500}
                          sizes="(max-width: 640px) 340px, (max-width: 1024px) 430px, 500px"
                          className="pointer-events-none absolute h-[340px] w-[340px] object-contain sm:h-[430px] sm:w-[430px] lg:h-[500px] lg:w-[500px]"
                          draggable={false}
                        />
                      )}
                    <Image
                      src={universe.image}
                      alt={universe.imageAlt}
                      width={500}
                      height={500}
                      priority={contentIndex === 0 && !hasSwitched}
                      sizes="(max-width: 640px) 340px, (max-width: 1024px) 430px, 500px"
                      onLoad={() => setHoldingPrevImageIdx(null)}
                      className={`relative h-[340px] w-[340px] object-contain sm:h-[430px] sm:w-[430px] lg:h-[500px] lg:w-[500px] ${
                        holdingPrevImageIdx !== null &&
                        holdingPrevImageIdx !== contentIndex
                          ? "opacity-0"
                          : "opacity-100"
                      }`}
                      draggable={false}
                    />
                  </div>
                </div>
              </button>
            ) : (
              <div className="relative z-10 flex w-full flex-col items-center lg:w-[122%]">
                <div
                  className="w-full"
                  style={{
                    transform: `translate3d(${stampPxX}px, ${stampPxY}px, 0)`,
                    transition: "transform 280ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                >
                  <Hero3DStampStage
                    universe={universe}
                    pressSignal={pressSignal}
                    direction={direction}
                    parallaxX={pointer.x}
                    parallaxY={pointer.y}
                    onFirstDrag={() => setHasDragged3D(true)}
                  />
                </div>
                <p
                  className={`pointer-events-none -mt-8 mb-4 rounded-full border border-white/24 bg-black/52 px-3 py-1 font-mono text-[10px] font-medium tracking-[0.16em] text-white uppercase backdrop-blur-md transition-opacity duration-300 ${
                    hasDragged3D ? "opacity-75" : "opacity-100"
                  }`}
                >
                  &larr; Drag to rotate 360° &rarr;
                </p>
              </div>
            )}

            {universe.has360View && (
              <div
                className={`relative z-20 -mt-3 inline-flex rounded-full border p-0.5 backdrop-blur-md ${
                  isLightSlide
                    ? "border-[#5a4626]/35 bg-[#1a140d]/82"
                    : "border-white/24 bg-black/58"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={effectiveViewMode === "studio"}
                  onClick={() => setViewMode("studio")}
                  className={`min-h-[44px] rounded-full px-4 py-1 font-mono text-xs font-semibold tracking-wider uppercase transition-colors ${
                    effectiveViewMode === "studio"
                      ? "bg-white text-[#14141a]"
                      : "text-white/90 hover:text-white"
                  }`}
                >
                  Studio hero
                </button>
                <button
                  type="button"
                  aria-pressed={effectiveViewMode === "3d"}
                  onClick={() => setViewMode("3d")}
                  className={`min-h-[44px] rounded-full px-4 py-1 font-mono text-xs font-semibold tracking-wider uppercase transition-colors ${
                    effectiveViewMode === "3d"
                      ? "bg-white text-[#14141a]"
                      : "text-white/90 hover:text-white"
                  }`}
                >
                  360° 3D model
                </button>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Figma-Grade Frosted "Make it yours" Customizer Card (WCAG AA contrast + 2px impact shake) */}
          <div className="animate-hero-panel-enter order-3 lg:col-span-4">
            <div
              key={slamKey ? `shake-${slamKey}` : "idle"}
              className={`rounded-[24px] border border-white/24 p-5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-xl sm:p-6 ${
                isLightSlide ? "bg-[#191510]/86" : "bg-[#0a0c12]/58"
              } ${slamKey ? "animate-panel-shake" : ""}`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/18 pb-3.5">
                <span className="font-mono text-xs font-semibold tracking-[0.18em] text-white uppercase">
                  Make it yours
                </span>
                <span
                  data-testid="hero-live-footprint"
                  className="inline-flex min-h-[30px] items-center rounded-full border border-white/24 bg-white/10 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.08em] text-white/95 uppercase"
                >
                  {liveDesign.shape === "round"
                    ? `${liveDesign.widthMm} mm round`
                    : formatDimensions(liveDesign)}
                </span>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="hero-custom-name"
                  className="block font-mono text-xs font-medium tracking-[0.12em] text-white/90 uppercase"
                >
                  Stamp title
                </label>
                <input
                  id="hero-custom-name"
                  type="text"
                  maxLength={26}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleStampPress();
                    }
                  }}
                  placeholder="Enter business name"
                  className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-white/26 bg-white/12 px-3.5 py-2 text-sm font-semibold text-white placeholder:text-white/60 transition-colors focus:border-white focus:bg-white/18"
                />
              </div>

              <div className="mt-4">
                <span className="block font-mono text-xs font-medium tracking-[0.12em] text-white/90 uppercase">
                  Shape
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {QUICK_SHAPES.map((s) => {
                    const selected = activeShape === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setShapeOverride(s.id)}
                        className={`min-h-[44px] rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                          selected
                            ? "border-white bg-white text-[#14141a]"
                            : "border-white/24 bg-white/10 text-white hover:bg-white/18"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4">
                <span className="block font-mono text-xs font-medium tracking-[0.12em] text-white/90 uppercase">
                  Ink colour
                </span>
                {universe.isInkless ? (
                  <p className="mt-1.5 rounded-xl border border-white/24 bg-white/10 px-3 py-2.5 font-mono text-xs text-white/90">
                    No ink · Raised paper impression
                  </p>
                ) : (
                  <div className="mt-1.5 grid grid-cols-4 gap-1 sm:gap-1.5">
                    {QUICK_INKS.map((ink) => {
                      const selected = activeInk === ink;
                      return (
                        <button
                          key={ink}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setInkOverride(ink)}
                          className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-full border px-1.5 py-1 text-[11px] font-medium transition-all sm:gap-1.5 sm:px-2 sm:text-xs ${
                            selected
                              ? "border-white bg-white font-semibold text-[#14141a]"
                              : "border-white/24 bg-white/10 text-white hover:bg-white/18"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="inline-block h-2 w-2 shrink-0 rounded-full border border-black/20 sm:h-2.5 sm:w-2.5"
                            style={{ backgroundColor: INK_COLORS[ink].swatchBg }}
                          />
                          <span className="truncate">{INK_COLORS[ink].label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between font-mono text-xs font-medium text-white/85">
                  <span>LIVE PROOF</span>
                  <span>
                    {slamKey
                      ? "STAMPED"
                      : stampCount > 0
                        ? `${stampCount} ${stampCount === 1 ? "PRESS" : "PRESSES"}`
                        : "REAL-TIME"}
                  </span>
                </div>
                <div className="mt-1.5 flex h-[128px] w-full items-center justify-center overflow-hidden rounded-xl bg-[#faf9f6] p-2.5">
                  <div
                    key={stampCount}
                    className="animate-print-appear flex h-full w-full items-center justify-center"
                    style={{ transform: `rotate(${proofAngle}deg)` }}
                  >
                    <StampPreview
                      design={liveDesign}
                      showGuideWhenNoBorder={false}
                      roughInk={!universe.isInkless}
                      embossed={Boolean(universe.isInkless)}
                      autoFitText={true}
                      fillArea={true}
                      className="h-full w-full"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleStampPress}
                  className="desk-btn inline-flex min-h-[46px] items-center justify-center rounded-full px-4 py-2 text-xs font-bold tracking-[0.12em] uppercase"
                  style={{
                    backgroundColor: universe.ctaBg,
                    color: universe.ctaText,
                  }}
                >
                  Stamp it
                </button>
                <Link
                  href={fullDesignerHref}
                  className="desk-btn inline-flex min-h-[46px] items-center justify-center rounded-full border border-white/30 bg-white/14 px-4 py-2 text-xs font-semibold tracking-[0.1em] text-white uppercase hover:bg-white/22"
                >
                  Full designer
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM NAVIGATION: 8-Stamp Circular Mini-Thumbnail Switcher (01 / 08, scroll-safe at 390px) */}
        <div className="mt-7 flex flex-col items-center justify-center gap-3 md:flex-row md:justify-between">
          <span
            data-testid="hero-slide-counter"
            className={`font-mono text-xs tracking-[0.18em] uppercase ${
              isLightSlide ? "text-[#3d2e17]" : "text-white/90"
            }`}
          >
            {universe.indexLabel} /{" "}
            {String(STAMP_UNIVERSES.length).padStart(2, "0")} · {universe.title}
          </span>

          <div className="flex max-w-full items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label="Previous stamp universe"
              onClick={() => selectUniverse(selectedIndex - 1, -1)}
              className="desk-btn inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/48 text-white backdrop-blur-md transition-transform hover:scale-105 hover:bg-black/68"
            >
              &larr;
            </button>

            <div
              ref={stripRef}
              data-testid="hero-thumb-strip"
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              className="no-scrollbar relative flex max-w-[calc(100vw-136px)] snap-x snap-proximity items-center gap-2 overflow-x-auto px-1.5 py-2 sm:max-w-none sm:gap-2.5 sm:overflow-visible"
              role="group"
              aria-label="Switch stamp edition"
            >
              {STAMP_UNIVERSES.map((u, idx) => {
                const isCurrent = idx === selectedIndex;
                return (
                  <button
                    key={u.id}
                    ref={(el) => {
                      thumbRefs.current[idx] = el;
                    }}
                    type="button"
                    aria-label={`${u.title} (${u.indexLabel})`}
                    aria-pressed={isCurrent}
                    onClick={(e) => selectUniverse(idx, undefined, e.currentTarget)}
                    className={`relative h-10 w-10 shrink-0 snap-center overflow-hidden rounded-full border-2 transition-all duration-300 sm:h-11 sm:w-11 ${
                      isCurrent
                        ? isLightSlide
                          ? "scale-110 border-[#1c1711] ring-4 ring-[#1c1711]/20"
                          : "scale-110 border-white ring-4 ring-white/25"
                        : isLightSlide
                          ? "border-[#4a371a]/45 opacity-85 hover:scale-105 hover:opacity-100"
                          : "border-white/35 opacity-80 hover:scale-105 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: u.swatchHex }}
                  >
                    <Image
                      src={u.image}
                      alt=""
                      aria-hidden="true"
                      width={44}
                      height={44}
                      sizes="44px"
                      loading="lazy"
                      className="h-full w-full scale-115 object-cover"
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Next stamp universe"
              onClick={() => selectUniverse(selectedIndex + 1, 1)}
              className="desk-btn inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/48 text-white backdrop-blur-md transition-transform hover:scale-105 hover:bg-black/68"
            >
              &rarr;
            </button>
          </div>

          <span
            className={`hidden font-mono text-xs tracking-[0.18em] uppercase md:inline ${
              isLightSlide ? "text-[#3d2e17]" : "text-white/80"
            }`}
          >
            Swipe or use arrows
          </span>
        </div>
      </div>
    </section>
  );
}
