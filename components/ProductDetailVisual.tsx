"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import { Stage3DSkeleton } from "@/components/LoadingSkeletons";
import { getStampUniverseById } from "@/lib/stampUniverses";

const Hero3DStampStage = dynamic(
  () =>
    import("@/components/Hero3DStampStage").then((m) => m.Hero3DStampStage),
  {
    ssr: false,
    loading: () => <Stage3DSkeleton heightClass="h-[270px] sm:h-[340px]" />,
  }
);

export function ProductDetailVisual({ slug }: { slug: string }) {
  const universe = getStampUniverseById(slug);
  const [viewMode, setViewMode] = useState<"studio" | "3d">("studio");
  const [hasDragged, setHasDragged] = useState(false);

  if (!universe) return null;
  const isEspressoGold = universe.id === "ivory-embosser";
  const isLight = Boolean(universe.lightCard) && !isEspressoGold;

  return (
    <div
      className={`relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-[24px] p-6 sm:min-h-[440px] sm:p-8 lg:col-span-6 ${
        isLight
          ? "border border-[#b9a176]/55 text-[#1c1711]"
          : isEspressoGold
            ? "border border-[#d8b464]/28 text-[#F6EBD6]"
            : "text-white"
      }`}
      style={{
        background: isEspressoGold
          ? "radial-gradient(circle at 50% 38%, rgba(122, 88, 44, 0.42) 0%, rgba(30, 22, 16, 0) 60%), linear-gradient(150deg, #1E1610 0%, #372717 50%, #5A4020 100%)"
          : isLight
            ? "radial-gradient(ellipse 64% 60% at 50% 42%, #FAF4E8 0%, #EADCC2 48%, #CBB38D 82%, #A88D64 100%)"
            : `radial-gradient(circle at 50% 42%, ${universe.shaderMid} 0%, ${universe.shaderDeep} 72%, #020305 100%)`,
      }}
    >
      {universe.has360View && (
        <span
          className={`absolute top-4 right-4 z-20 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase ${
            isLight
              ? "border-[#5a4626]/35 bg-[#5a4626]/12 text-[#2d2110]"
              : isEspressoGold
                ? "border-[#F6EBD6]/28 bg-[#1E1610]/55 text-[#F6EBD6]"
                : "border-white/25 bg-black/45 text-white"
          }`}
        >
          360° Ready
        </span>
      )}

      <span
        aria-hidden="true"
        className={`font-poster pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[clamp(3.2rem,9vw,6.2rem)] uppercase select-none ${
          isLight
            ? "text-[#4a371a]/10"
            : isEspressoGold
              ? "text-[#F6EBD6]/12"
              : "text-white/14"
        }`}
      >
        {universe.watermark}
      </span>

      {viewMode === "studio" || !universe.has360View ? (
        <Image
          src={universe.image}
          alt={universe.imageAlt}
          width={380}
          height={380}
          priority
          sizes="(max-width: 640px) 280px, (max-width: 1024px) 360px, 380px"
          className={`relative z-10 h-[260px] w-[260px] object-contain sm:h-[340px] sm:w-[340px] ${
            isEspressoGold
              ? "drop-shadow-[0_18px_28px_rgba(12,8,4,0.62)]"
              : ""
          }`}
        />
      ) : (
        <div className="relative z-10 flex w-full flex-col items-center">
          <Hero3DStampStage
            universe={universe}
            pressSignal={0}
            direction={1}
            parallaxX={0}
            parallaxY={0}
            heightClass="h-[270px] sm:h-[340px]"
            onFirstDrag={() => setHasDragged(true)}
          />
          <p
            className={`pointer-events-none -mt-3 mb-2 rounded-full border border-white/24 bg-black/55 px-3 py-1 font-mono text-[10px] font-medium tracking-[0.16em] text-white uppercase backdrop-blur-md transition-opacity duration-300 ${
              hasDragged ? "opacity-75" : "opacity-100"
            }`}
          >
            &larr; Drag to rotate 360° &rarr;
          </p>
        </div>
      )}

      {universe.has360View && (
        <div className="relative z-20 mt-3 inline-flex rounded-full border border-white/24 bg-black/58 p-0.5 backdrop-blur-md">
          <button
            type="button"
            aria-pressed={viewMode === "studio"}
            onClick={() => setViewMode("studio")}
            className={`min-h-[44px] rounded-full px-4 py-1 font-mono text-xs font-semibold tracking-wider uppercase transition-colors ${
              viewMode === "studio"
                ? "bg-white text-[#14141a]"
                : "text-white/90 hover:text-white"
            }`}
          >
            Studio hero
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "3d"}
            onClick={() => setViewMode("3d")}
            className={`min-h-[44px] rounded-full px-4 py-1 font-mono text-xs font-semibold tracking-wider uppercase transition-colors ${
              viewMode === "3d"
                ? "bg-white text-[#14141a]"
                : "text-white/90 hover:text-white"
            }`}
          >
            360° 3D model
          </button>
        </div>
      )}
    </div>
  );
}
