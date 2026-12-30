"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { StampPreview } from "@/components/StampPreview";
import {
  getDesignSnapshot,
  getServerDesignSnapshot,
  subscribeDesignStore,
} from "@/lib/stampStorage";
import { STAMP_TYPE_LABELS, formatDimensions } from "@/lib/stampTypes";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Section 5 — FINAL CTA (Unique Transition: Die to Print)
 * The headline appears mirrored & raised like a carved rubber die, turns over once on
 * scroll, and becomes the right-reading inked headline printed onto paper. Then the
 * buttons appear and hold completely still to read.
 * Screen readers and no-JS visitors ALWAYS receive normal un-mirrored heading text.
 */
export function ClosingStudioBanner() {
  const snapshot = useSyncExternalStore(
    subscribeDesignStore,
    getDesignSnapshot,
    getServerDesignSnapshot
  );
  const design = snapshot.design;
  const hasSaved = snapshot.hasSavedDesign;

  const sectionRef = useRef<HTMLElement | null>(null);
  // Default flip = 1 so SSR, no-JS, and prefers-reduced-motion show the final inked print & buttons cleanly
  const [flipProgress, setFlipProgress] = useState(1);

  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) {
      queueMicrotask(() => setFlipProgress(1));
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const nearBottom =
        window.scrollY + vh >= document.documentElement.scrollHeight - 96;
      // Completes smoothly as section enters view — and ALWAYS settles to 1.0 near page bottom so it never sticks edge-on!
      const raw = nearBottom
        ? 1
        : clamp01((vh * 0.94 - rect.top) / (vh * 0.36));
      setFlipProgress(raw);
    };

    const scheduleUpdate = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  const easedFlip = easeInOutCubic(flipProgress);
  const rotateDeg = easedFlip * 180;
  const actionsReady = flipProgress >= 0.45;

  return (
    <section
      ref={sectionRef}
      id="final-cta"
      data-testid="home-final-cta"
      aria-labelledby="final-cta-heading"
      className="relative w-full overflow-x-clip border-t border-[#16161d]/12 bg-[#efe9dc] py-24 text-[#151411] sm:py-32"
    >
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
        <p className="font-mono text-xs tracking-[0.22em] text-[#6d5d46] uppercase">
          05 · From rubber die to inked print
        </p>

        {/* Accessible semantic heading always readable as normal text by screen readers */}
        <h2 id="final-cta-heading" className="sr-only">
          Design your stamp to the millimetre.
        </h2>

        {/* Visual Die-to-Print 3D Turnover Slab (mirrored rubber die -> inked headline on paper) */}
        <div
          aria-hidden="true"
          data-testid="die-to-print-stage"
          data-flip-progress={flipProgress.toFixed(2)}
          className="mx-auto mt-6 max-w-4xl"
          style={{ perspective: "1200px" }}
        >
          <div
            className="relative w-full"
            style={{
              transformStyle: "preserve-3d",
              transform: `rotateY(${rotateDeg.toFixed(1)}deg)`,
              willChange: "transform",
            }}
          >
            {/* FRONT FACE (0deg): Raised, mirrored carved rubber die */}
            <div
              className="rounded-2xl border-2 border-[#3c1b18] bg-[#241312] px-6 py-10 shadow-[0_24px_48px_rgba(24,14,12,0.28)] sm:px-12 sm:py-14"
              style={{ backfaceVisibility: "hidden" }}
            >
              <span className="inline-block font-mono text-[10px] tracking-[0.24em] text-[#d6a79e] uppercase">
                Mirrored Rubber Die
              </span>
              <p
                className="font-editorial mt-4 text-[clamp(2.2rem,5.8vw,4.5rem)] leading-[1.02] font-semibold tracking-[-0.025em] text-[#a8453a] select-none"
                style={{
                  transform: "scaleX(-1)",
                  textShadow:
                    "-1.5px -1.5px 0 rgba(235,148,136,0.38), 2px 3px 0 rgba(14,6,5,0.92)",
                }}
              >
                Design your stamp to the millimetre.
              </p>
            </div>

            {/* BACK FACE (180deg): Correct right-reading inked print on cream archival paper */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-[#18357a]/25 bg-[#fcf9f2] px-6 py-10 shadow-[0_18px_38px_rgba(22,20,16,0.12)] sm:px-12 sm:py-14"
              style={{
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              <span className="inline-block font-mono text-[10px] tracking-[0.24em] text-[#233f94] uppercase">
                Inked Proof on Paper
              </span>
              <p className="font-editorial mt-4 text-[clamp(2.2rem,5.8vw,4.5rem)] leading-[1.02] font-semibold tracking-[-0.025em] text-[#172b64]">
                Design your stamp to the millimetre.
              </p>
            </div>
          </div>
        </div>

        {/* Buttons & saved/sample proof appear after the die turns over, then hold still */}
        <div
          data-testid="final-cta-actions"
          style={{
            opacity: actionsReady ? 1 : 0,
            transform: actionsReady
              ? "translate3d(0, 0, 0)"
              : "translate3d(0, 12px, 0)",
            transition:
              "opacity 280ms cubic-bezier(0.16, 1, 0.3, 1), transform 280ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
          className="mt-9 flex flex-col items-center gap-7"
        >
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/designer"
              className="desk-btn inline-flex min-h-[52px] items-center justify-center rounded-full bg-[#172b64] px-8 py-3 text-sm font-bold tracking-[0.12em] text-white uppercase hover:bg-[#11204b]"
            >
              Open Stamp Designer
            </Link>
            <Link
              href="/products"
              className="desk-btn inline-flex min-h-[52px] items-center justify-center rounded-full border-2 border-[#16161d] bg-transparent px-7 py-3 text-sm font-semibold tracking-[0.12em] text-[#16161d] uppercase hover:bg-[#16161d] hover:text-white"
            >
              Explore Collection
            </Link>
          </div>

          <div className="inline-flex max-w-full items-center gap-4 rounded-xl border border-[#16161d]/15 bg-[#fcf9f2] px-4 py-3 text-left">
            <div className="flex h-[56px] w-[120px] shrink-0 items-center justify-center rounded-lg border border-[#16161d]/10 bg-white p-1.5">
              <StampPreview
                design={design}
                showGuideWhenNoBorder={false}
                roughInk={true}
                autoFitText={true}
                className="h-full w-full"
              />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#233f94] uppercase">
                {hasSaved ? "Your saved design" : "Sample design"}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#4a4338]">
                {STAMP_TYPE_LABELS[design.stampType]} ·{" "}
                {formatDimensions(design)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
