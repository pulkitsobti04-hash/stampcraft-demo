"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LiquidInkCanvas } from "@/components/LiquidInkCanvas";
import { Stage3DSkeleton } from "@/components/LoadingSkeletons";
import { StampPreview } from "@/components/StampPreview";
import { playUniqueStampSound } from "@/lib/stampAudio";
import { INK_COLORS, InkColor } from "@/lib/stampTypes";
import { STAMP_UNIVERSES } from "@/lib/stampUniverses";

const Hero3DStampStage = dynamic(
  () =>
    import("@/components/Hero3DStampStage").then((m) => m.Hero3DStampStage),
  {
    ssr: false,
    loading: () => <Stage3DSkeleton heightClass="h-[300px] sm:h-[370px]" />,
  }
);

const STUDIO_INKS: InkColor[] = ["green", "blue", "black", "red", "violet"];

export function ProductsStudioShowcase() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [inkOverride, setInkOverride] = useState<InkColor | null>(null);
  const [stageView, setStageView] = useState<"3d" | "studio">("studio");
  const [pointer, setPointer] = useState({ u: 0.5, v: 0.5, x: 0, y: 0 });
  const [pressSignal, setPressSignal] = useState(0);
  const [slamKey, setSlamKey] = useState<number | null>(null);
  const [warmAllImages, setWarmAllImages] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setWarmAllImages(true), 200);
    return () => window.clearTimeout(id);
  }, []);

  const universe = STAMP_UNIVERSES[selectedIdx];
  const activeInk = inkOverride ?? universe.defaultInk;
  const effectiveStageView: "3d" | "studio" = universe.has360View
    ? stageView
    : "studio";
  const isEspressoGold = universe.id === "ivory-embosser";
  const isLightStage = Boolean(universe.lightCard) && !isEspressoGold;

  const studioDesign = useMemo(() => {
    const base = universe.buildDesign();
    if (base.editorDoc && !universe.isInkless && activeInk !== base.inkColor) {
      return {
        ...base,
        inkColor: activeInk,
        editorDoc: { ...base.editorDoc, inkColor: activeInk },
      };
    }
    return { ...base, inkColor: activeInk };
  }, [universe, activeInk]);

  const triggerPress = () => {
    playUniqueStampSound(universe.id, universe.stampType);
    setPressSignal((n) => n + 1);
    const key = Date.now();
    setSlamKey(key);
    window.setTimeout(() => {
      setSlamKey((curr) => (curr === key ? null : curr));
    }, 560);
  };

  return (
    <section
      id={`inspect-${universe.id}`}
      aria-labelledby="studio-showcase-heading"
      className="overflow-hidden rounded-[24px] border border-line-strong bg-sheet"
    >
      <div className="flex flex-col gap-4 border-b border-line px-4 py-5 sm:px-8">
        <div>
          <p className="font-mono text-xs tracking-[0.16em] text-ink-muted uppercase">
            Interactive studio stage
          </p>
          <h2
            id="studio-showcase-heading"
            className="font-editorial mt-1 text-2xl font-semibold text-ink sm:text-3xl"
          >
            Inspect each build up close
          </h2>
        </div>

        {/* 8 tabs scroll horizontally on small screens with zero page overflow */}
        <div className="no-scrollbar w-full max-w-full overflow-x-auto pb-1">
          <div
            data-testid="inspect-build-tabs"
            className="inline-flex flex-nowrap gap-1.5 rounded-full border border-line bg-paper p-1"
            role="group"
            aria-label="Choose studio stamp edition"
          >
            {STAMP_UNIVERSES.map((u, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={u.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedIdx(idx);
                    setInkOverride(null);
                  }}
                  className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-ink text-white"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <span
                    className={`mr-1.5 font-mono text-xs ${
                      active ? "text-white/90" : "text-ink-muted"
                    }`}
                  >
                    {u.indexLabel}
                  </span>
                  {u.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Studio Visual + Live GLSL Liquid Ink Stage (or Warm Ivory Relief Stage for Embosser) */}
        <div
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const u = (e.clientX - rect.left) / rect.width;
            const v = (e.clientY - rect.top) / rect.height;
            setPointer({ u, v, x: (u - 0.5) * 2, y: (v - 0.5) * 2 });
          }}
          onMouseLeave={() => setPointer({ u: 0.5, v: 0.5, x: 0, y: 0 })}
          className={`relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden p-6 sm:min-h-[440px] lg:col-span-7 ${
            isLightStage
              ? "text-[#1c1711]"
              : isEspressoGold
                ? "text-[#F6EBD6]"
                : "text-white"
          }`}
          style={{
            background: isEspressoGold
              ? "radial-gradient(circle at 50% 38%, rgba(122, 88, 44, 0.44) 0%, rgba(30, 22, 16, 0) 60%), linear-gradient(150deg, #1E1610 0%, #372717 50%, #5A4020 100%)"
              : isLightStage
                ? `radial-gradient(circle at 50% 42%, ${universe.bgCenter} 0%, ${universe.bgMid} 65%, ${universe.bgEdge} 100%)`
                : universe.shaderDeep,
          }}
        >
          {!isLightStage && !isEspressoGold && (
            <LiquidInkCanvas
              colorDeep={universe.shaderDeep}
              colorMid={universe.shaderMid}
              colorHighlight={universe.shaderHighlight}
              mouseX={pointer.u}
              mouseY={pointer.v}
              shockSignal={pressSignal}
            />
          )}

          <span
            aria-hidden="true"
            className={`font-poster pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[clamp(3.2rem,8vw,6.5rem)] uppercase select-none ${
              isLightStage
                ? "text-[#4a371a]/10"
                : isEspressoGold
                  ? "text-[#F6EBD6]/12"
                  : "text-white/12"
            }`}
          >
            {universe.watermark}
          </span>

          {slamKey && (
            <div
              key={slamKey}
              aria-hidden="true"
              className="animate-shockwave pointer-events-none absolute top-1/2 left-1/2 z-10 h-56 w-56 rounded-full border-2"
              style={{ borderColor: universe.cardAccent }}
            />
          )}

          {effectiveStageView === "3d" ? (
            <div className="relative z-10 w-full max-w-[440px]">
              <Hero3DStampStage
                universe={universe}
                pressSignal={pressSignal}
                direction={1}
                parallaxX={pointer.x}
                parallaxY={pointer.y}
                heightClass="h-[300px] sm:h-[370px]"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={triggerPress}
              aria-label={`Press ${universe.title}`}
              className="relative z-10 flex cursor-pointer items-center justify-center focus-visible:outline-white"
              style={{
                transform: `perspective(1000px) rotateY(${pointer.x * 13}deg) rotateX(${-pointer.y * 9}deg)`,
                transition: "transform 180ms ease-out",
              }}
            >
              <div
                className={`relative flex items-center justify-center ${
                  slamKey ? "animate-hero-slam" : "animate-hero-float"
                }`}
              >
                {STAMP_UNIVERSES.map((u, idx) => {
                  const isActive = idx === selectedIdx;
                  if (!isActive && !warmAllImages) return null;
                  const isItemEspresso = u.id === "ivory-embosser";
                  return (
                    <Image
                      key={u.id}
                      src={u.image}
                      alt={isActive ? u.imageAlt : ""}
                      aria-hidden={!isActive}
                      width={340}
                      height={340}
                      sizes="(max-width: 640px) 270px, 340px"
                      loading="eager"
                      decoding="async"
                      className={`h-[270px] w-[270px] object-contain transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] sm:h-[340px] sm:w-[340px] ${
                        isItemEspresso
                          ? "drop-shadow-[0_22px_32px_rgba(12,8,4,0.65)]"
                          : "drop-shadow-[0_20px_28px_rgba(0,0,0,0.28)]"
                      } ${
                        isActive
                          ? "relative z-10 scale-100 rotate-0 opacity-100"
                          : "pointer-events-none absolute scale-95 -rotate-3 opacity-0"
                      }`}
                      draggable={false}
                    />
                  );
                })}
              </div>
            </button>
          )}

          <div className="relative z-20 mt-2 flex flex-wrap items-center justify-center gap-3">
            {universe.has360View && (
              <div className="inline-flex rounded-full border border-white/24 bg-black/52 p-0.5 backdrop-blur-md">
                <button
                  type="button"
                  aria-pressed={effectiveStageView === "3d"}
                  onClick={() => setStageView("3d")}
                  className={`min-h-[34px] cursor-pointer rounded-full px-3.5 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase transition-colors ${
                    effectiveStageView === "3d"
                      ? "bg-white text-[#14141a]"
                      : "text-white/85 hover:text-white"
                  }`}
                >
                  360° 3D model
                </button>
                <button
                  type="button"
                  aria-pressed={effectiveStageView === "studio"}
                  onClick={() => setStageView("studio")}
                  className={`min-h-[34px] cursor-pointer rounded-full px-3.5 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase transition-colors ${
                    effectiveStageView === "studio"
                      ? "bg-white text-[#14141a]"
                      : "text-white/85 hover:text-white"
                  }`}
                >
                  Studio photo
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={triggerPress}
              className="desk-btn inline-flex min-h-[40px] cursor-pointer items-center rounded-full px-5 py-1.5 text-xs font-bold tracking-wider uppercase"
              style={{
                backgroundColor: isEspressoGold ? "#D4AE5A" : universe.ctaBg,
                color: isEspressoGold ? "#1A130C" : universe.ctaText,
              }}
            >
              {universe.isInkless ? "Press embosser" : "Press stamp"}
            </button>
          </div>
        </div>

        {/* Specifications & Live Proof */}
        <div className="flex flex-col justify-between space-y-5 p-6 sm:p-8 lg:col-span-5">
          <div>
            <p className="font-mono text-xs text-ink-muted uppercase">
              {universe.eyebrow}
            </p>
            <h3 className="font-editorial mt-1.5 text-3xl font-semibold text-ink">
              {universe.title}
            </h3>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              {universe.description}
            </p>

            <ul className="mt-4 flex flex-wrap gap-1.5">
              {universe.specPills.map((pill) => (
                <li
                  key={pill}
                  className="rounded-full border border-line bg-paper px-3 py-1 font-mono text-[11px] text-ink"
                >
                  {pill}
                </li>
              ))}
            </ul>

            {universe.isInkless ? (
              <div className="mt-5 rounded-xl border border-[#b9a176]/45 bg-[#f7f2e7] px-3.5 py-2.5">
                <p className="font-mono text-[11px] font-semibold text-[#5a4218] uppercase">
                  No ink · Raised paper impression
                </p>
                <p className="mt-0.5 text-xs text-[#3b2f1d]">
                  Precision brass jaws crimp a crisp inkless relief directly
                  into certificates and thick stationery.
                </p>
              </div>
            ) : (
              <div className="mt-5">
                <p className="font-mono text-[11px] text-ink-muted uppercase">
                  Ink colour preview
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {STUDIO_INKS.map((ink) => {
                    const active = activeInk === ink;
                    return (
                      <button
                        key={ink}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setInkOverride(ink)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? "border-ink bg-ink text-white"
                            : "border-line-strong bg-sheet text-ink hover:bg-paper"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="inline-block h-2.5 w-2.5 rounded-full border border-white/40"
                          style={{ backgroundColor: INK_COLORS[ink].swatchBg }}
                        />
                        <span>{INK_COLORS[ink].label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5">
              <p className="font-mono text-[11px] text-ink-muted uppercase">
                Live impression sample
              </p>
              <div
                className={`mt-2 flex h-[128px] items-center justify-center rounded-xl border p-3 ${
                  isEspressoGold
                    ? "border-[#C9A25E]/75 bg-[#2A2018]"
                    : "border-line bg-[#faf9f6]"
                }`}
              >
                <StampPreview
                  design={studioDesign}
                  showGuideWhenNoBorder={false}
                  roughInk={!universe.isInkless}
                  embossed={Boolean(universe.isInkless) && !isEspressoGold}
                  inkHexOverride={isEspressoGold ? "#E8CB8E" : undefined}
                  autoFitText={true}
                  className="h-full w-full"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Link
              href={`/designer?edition=${universe.id}`}
              className="desk-btn inline-flex min-h-[48px] flex-1 items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-semibold tracking-wider text-white uppercase hover:bg-ink/85"
            >
              Customize {universe.title} &rarr;
            </Link>
            <Link
              href={`/products/${universe.id}`}
              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-line-strong bg-sheet px-5 py-3 text-xs font-semibold tracking-wider text-ink uppercase hover:border-ink"
            >
              Specs &amp; FAQs
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
