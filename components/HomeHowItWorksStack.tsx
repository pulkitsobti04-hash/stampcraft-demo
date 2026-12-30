"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProcessStepItem } from "@/components/HowItWorksTimeline";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

const RULER_TICKS = Array.from({ length: 141 }, (_, i) => i);

/**
 * Section 3 — HOW IT WORKS (Unique Transition: Continuous Millimetre Ruler)
 * One continuous stamp object on a dark drafting surface, guided by a live millimetre ruler:
 * - Stage 1: Ruler moves and the 58 x 22 mm stamp outline is drawn cleanly.
 * - Stage 2: Inside that same outline, border & serif text appear.
 * - Stage 3: That same inked stamp lands directly onto a Quote Order Slip.
 * Reverses smoothly on scroll up; mobile & reduced-motion show the clean final state without pinning.
 */
export function HomeHowItWorksStack({ steps }: { steps: ProcessStepItem[] }) {
  const desktopWrapRef = useRef<HTMLDivElement | null>(null);
  // Default = 1 so SSR, no-JS, and prefers-reduced-motion show the complete final state cleanly
  const [progress, setProgress] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) {
      queueMicrotask(() => {
        setReducedMotion(true);
        setProgress(1);
      });
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = desktopWrapRef.current;
      if (!el || window.innerWidth < 768) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      setProgress(clamp01(-rect.top / scrollable));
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

  const p = reducedMotion ? 1 : progress;
  // Stage 1 (0..0.32): outline starts partially drafted (0.22) so the bench is NEVER blank on entry
  const outlineT = reducedMotion ? 1 : 0.22 + 0.78 * easeOutCubic(clamp01(p / 0.32));
  // Stage 2 (0.28..0.64): inner border & text ink in inside the same object
  const artworkT = easeOutCubic(clamp01((p - 0.28) / 0.34));
  // Stage 3 (0.62..0.94): quote slip slides into place and stamp lands onto it
  const slipT = easeOutCubic(clamp01((p - 0.62) / 0.3));

  const activeStep: 0 | 1 | 2 = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;

  // Millimetre ruler glides smoothly with scroll
  const rulerShiftPx = -p * 260;
  // Outer rect perimeter = 2*(260+104) = 728
  const outlinePerimeter = 728;
  const outlineOffset = outlinePerimeter * (1 - outlineT);
  // Stamp settles cleanly into the center of the quote slip at Stage 3
  const stampDropY = slipT * 8;
  const stampTiltDeg = slipT * -1.2;

  const scrollToStep = (idx: number) => {
    const el = desktopWrapRef.current;
    if (!el) return;
    const targets = [0.22, 0.56, 0.96];
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + scrollable * (targets[idx] ?? 0),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <section
      id="how-it-works"
      data-testid="home-how-it-works"
      aria-labelledby="how-heading"
      className="relative w-full bg-[#0e1017] text-[#f5efe2]"
    >
      {/* ====================================================================
          DESKTOP: Sticky Millimetre Ruler & Single Continuous Stamp Object
         ==================================================================== */}
      <div
        ref={desktopWrapRef}
        className={`relative hidden md:block ${reducedMotion ? "py-24" : "h-[185vh]"}`}
      >
        <div
          className={
            reducedMotion
              ? "mx-auto max-w-7xl px-6"
              : "sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden"
          }
        >
          <div className="mx-auto w-full max-w-7xl px-6 pt-[72px] pb-4">
            {/* Calm header row */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs tracking-[0.22em] text-[#e6c484] uppercase">
                  03 · How it works
                </p>
                <h2
                  id="how-heading"
                  className="font-editorial mt-2 text-4xl leading-[0.98] font-semibold tracking-[-0.025em] text-[#faf4e8] lg:text-5xl"
                >
                  From blank sheet to stamped proof.
                </h2>
              </div>
              <span className="font-mono text-xs tracking-[0.18em] text-[#c7c0b4] uppercase">
                Stage {String(activeStep + 1).padStart(2, "0")} / 03 · 58 × 22 mm
              </span>
            </div>

            {/* ONE CONTINUOUS MILLIMETRE RULER + STAMP DRAFTING BENCH */}
            <div
              data-testid="ruler-drafting-stage"
              className="relative mt-5 overflow-hidden rounded-2xl border border-white/14 bg-[#151822]"
            >
              {/* Moving Millimetre Ruler Track */}
              <div
                aria-hidden="true"
                data-testid="scroll-mm-ruler"
                className="relative h-11 w-full overflow-hidden border-b border-white/15 bg-[#1d212e]"
              >
                <div
                  className="absolute top-0 bottom-0 left-0 flex items-end"
                  style={{
                    transform: `translate3d(${rulerShiftPx.toFixed(1)}px, 0, 0)`,
                    willChange: "transform",
                  }}
                >
                  {RULER_TICKS.map((mm) => {
                    const isMajor = mm % 10 === 0;
                    const isMid = mm % 5 === 0 && !isMajor;
                    return (
                      <div
                        key={mm}
                        className="relative flex h-full w-[12px] shrink-0 flex-col items-start justify-end"
                      >
                        {isMajor && (
                          <span className="mb-1 pl-0.5 font-mono text-[9px] leading-none text-[#e6c484]">
                            {mm}
                          </span>
                        )}
                        <span
                          className={`block w-px ${
                            isMajor
                              ? "h-4 bg-[#e6c484]"
                              : isMid
                                ? "h-2.5 bg-white/45"
                                : "h-1.5 bg-white/22"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Single Continuous Object Area (Outline -> Text & Border -> Lands on Quote Slip) */}
              <div
                className="relative flex h-[280px] items-center justify-center px-8 py-5 lg:h-[316px]"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 50% 48%, rgba(230,196,132,0.08) 0%, rgba(21,24,34,0) 64%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
                  backgroundSize: "100% 100%, 24px 24px, 24px 24px",
                }}
              >
                {/* Underlying Quote Slip that slides in at Stage 3 to catch the continuous stamp */}
                <div
                  data-testid="ruler-quote-slip"
                  style={{
                    opacity: slipT,
                    transform: `translate3d(0, ${((1 - slipT) * 44).toFixed(1)}px, 0)`,
                    willChange: "transform, opacity",
                  }}
                  className="absolute inset-x-10 bottom-4 top-5 mx-auto flex max-w-[660px] flex-col justify-between rounded-xl border border-[#d6ccb8] bg-[#faf6ee] px-7 py-5 text-[#171613] shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                >
                  <div className="flex items-start justify-between border-b border-dashed border-[#c9bfa9] pb-3">
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.18em] text-[#6d5d46] uppercase">
                        Sample Quote Order Slip · 58 × 22 mm
                      </p>
                      <p className="font-editorial mt-0.5 text-xl font-semibold text-[#151411]">
                        Walnut Heritage · Black Ink
                      </p>
                    </div>
                    <span className="rounded border-2 border-[#233f94] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.16em] text-[#233f94] uppercase">
                      Request Ready
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 font-mono text-[11px] text-[#5e5240]">
                    <span>Proof box · 1:1 millimetre spec</span>
                    <span>Print Check: 0 issues</span>
                  </div>
                </div>

                {/* THE ONE CONTINUOUS STAMP OBJECT */}
                <div
                  data-testid="ruler-continuous-stamp"
                  style={{
                    transform: `translate3d(0, ${stampDropY.toFixed(1)}px, 0) rotate(${stampTiltDeg.toFixed(2)}deg)`,
                    willChange: "transform",
                  }}
                  className="relative z-10 w-full max-w-[296px]"
                >
                  {/* Dimension callouts visible while drafting (Stages 1 & 2) */}
                  <div
                    aria-hidden="true"
                    style={{ opacity: Math.max(0, 1 - slipT * 1.4) }}
                    className="mb-2 flex items-center justify-between font-mono text-[11px] text-[#e6c484]"
                  >
                    <span>0 mm</span>
                    <span>← 58 mm width →</span>
                    <span>22 mm H</span>
                  </div>

                  <svg
                    viewBox="0 0 280 124"
                    role="img"
                    aria-label="Continuous 58 by 22 millimetre stamp transitioning from outline to inked design on quote slip"
                    className="h-auto w-full"
                  >
                    {/* Subtle drafting guide plate in Stages 1–2, becomes transparent on cream slip in Stage 3 */}
                    <rect
                      x="10"
                      y="10"
                      width="260"
                      height="104"
                      rx="4"
                      fill={slipT > 0.45 ? "rgba(255,255,255,0)" : "#fbf8f1"}
                      fillOpacity={Math.max(0, (1 - slipT) * 0.96)}
                    />
                    {/* Faint blueprint registration dashed frame so Stage 1 always reads cleanly */}
                    <rect
                      x="10"
                      y="10"
                      width="260"
                      height="104"
                      rx="4"
                      fill="none"
                      stroke="#18357a"
                      strokeOpacity={Math.max(0, (1 - slipT) * 0.24)}
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />

                    {/* STAGE 1: Outer stamp outline drawn cleanly with scroll */}
                    <rect
                      x="10"
                      y="10"
                      width="260"
                      height="104"
                      rx="4"
                      fill="none"
                      stroke={slipT > 0.45 ? "#171613" : "#18357a"}
                      strokeWidth="3"
                      strokeDasharray={outlinePerimeter}
                      strokeDashoffset={outlineOffset}
                    />

                    {/* STAGE 2: Inner double border, serif company name, divider & subtitle appear inside the same outline */}
                    <g
                      style={{
                        opacity: artworkT,
                        transform: `scale(${(0.97 + artworkT * 0.03).toFixed(3)})`,
                        transformOrigin: "140px 62px",
                      }}
                    >
                      <rect
                        x="17"
                        y="17"
                        width="246"
                        height="90"
                        rx="2"
                        fill="none"
                        stroke={slipT > 0.45 ? "#171613" : "#18357a"}
                        strokeWidth="1.2"
                      />
                      <text
                        x="140"
                        y="46"
                        textAnchor="middle"
                        fill={slipT > 0.45 ? "#171613" : "#18357a"}
                        fontSize="16.5"
                        fontWeight="800"
                        fontFamily="Georgia, serif"
                        letterSpacing="1.1"
                      >
                        KAVERI PRINT WORKS
                      </text>
                      <line
                        x1="64"
                        y1="58"
                        x2="216"
                        y2="58"
                        stroke={slipT > 0.45 ? "#171613" : "#18357a"}
                        strokeWidth="1.4"
                      />
                      <text
                        x="140"
                        y="77"
                        textAnchor="middle"
                        fill={slipT > 0.45 ? "#171613" : "#18357a"}
                        fontSize="11.5"
                        fontWeight="700"
                        fontFamily="ui-sans-serif, system-ui, sans-serif"
                        letterSpacing="0.7"
                      >
                        GST &amp; Packaging Seal
                      </text>
                      <text
                        x="140"
                        y="96"
                        textAnchor="middle"
                        fill={slipT > 0.45 ? "#171613" : "#18357a"}
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="ui-monospace, monospace"
                        letterSpacing="1.1"
                      >
                        Bengaluru · Sample
                      </text>
                    </g>
                  </svg>
                </div>
              </div>
            </div>

            {/* 3 Clear Step Milestones below the single continuous object (not 3 cards) */}
            <ol className="mt-5 grid grid-cols-3 gap-6 border-t border-white/14 pt-5">
              {steps.map((step, idx) => {
                const isCurrent = idx === activeStep;
                return (
                  <li key={step.code} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => scrollToStep(idx)}
                      className="group flex cursor-pointer items-baseline gap-2.5 text-left"
                    >
                      <span
                        className={`font-mono text-xs font-bold tracking-[0.18em] uppercase transition-colors ${
                          isCurrent
                            ? "text-[#f2cf5b]"
                            : "text-white/55 group-hover:text-[#e6c484]"
                        }`}
                      >
                        {step.code}
                      </span>
                      <span
                        className={`font-editorial text-xl font-semibold transition-colors ${
                          isCurrent
                            ? "text-[#faf4e8]"
                            : "text-white/75 group-hover:text-white"
                        }`}
                      >
                        {step.title}
                      </span>
                    </button>
                    <p className="text-sm leading-relaxed text-[#cfc8bc]">
                      {step.detail}
                    </p>
                    <Link
                      href={step.href}
                      className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-[#f2cf5b] underline decoration-1 underline-offset-4 hover:text-white"
                    >
                      <span>{step.linkLabel}</span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      {/* ====================================================================
          MOBILE: Simple non-pinned continuous ruler + 3 clear steps (0vh pinning)
         ==================================================================== */}
      <div className="mx-auto max-w-2xl px-4 py-16 md:hidden">
        <p className="font-mono text-xs tracking-[0.2em] text-[#e6c484] uppercase">
          03 · How it works
        </p>
        <h2 className="font-editorial mt-2 text-3xl leading-[1.02] font-semibold text-[#faf4e8]">
          From blank sheet to stamped proof.
        </h2>

        <div className="mt-6 overflow-hidden rounded-xl border border-white/15 bg-[#151822]">
          <div
            aria-hidden="true"
            className="flex h-8 items-end justify-between border-b border-white/15 bg-[#1d212e] px-4 pb-1 font-mono text-[9px] text-[#e6c484]"
          >
            <span>0 mm</span>
            <span>20</span>
            <span>40</span>
            <span>58 mm</span>
          </div>
          <div className="p-4">
            <div className="rounded-lg border border-[#d6ccb8] bg-[#faf6ee] p-4 text-[#171613]">
              <div className="flex items-center justify-between border-b border-dashed border-[#c9bfa9] pb-2 font-mono text-[10px] text-[#6d5d46]">
                <span>58 × 22 MM PROOF</span>
                <span className="font-bold text-[#233f94]">REQUEST READY</span>
              </div>
              <svg
                viewBox="0 0 280 116"
                aria-label="Sample 58 by 22 mm stamp landed on quote slip"
                className="mx-auto mt-3 h-auto w-full max-w-[260px]"
              >
                <rect x="8" y="8" width="264" height="100" rx="3" fill="none" stroke="#171613" strokeWidth="3" />
                <rect x="15" y="15" width="250" height="86" rx="1.5" fill="none" stroke="#171613" strokeWidth="1.2" />
                <text x="140" y="45" textAnchor="middle" fill="#171613" fontSize="16" fontWeight="800" fontFamily="Georgia, serif">
                  KAVERI PRINT WORKS
                </text>
                <line x1="66" y1="56" x2="214" y2="56" stroke="#171613" strokeWidth="1.4" />
                <text x="140" y="75" textAnchor="middle" fill="#171613" fontSize="11.5" fontWeight="700" fontFamily="ui-sans-serif, system-ui, sans-serif">
                  GST &amp; Packaging Seal
                </text>
                <text x="140" y="93" textAnchor="middle" fill="#171613" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace">
                  Bengaluru · Sample
                </text>
              </svg>
            </div>
          </div>
        </div>

        <ol className="mt-7 space-y-6 border-t border-white/14 pt-6">
          {steps.map((step) => (
            <li key={step.code} className="space-y-1.5">
              <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#e6c484] uppercase">
                {step.code}
              </p>
              <h3 className="font-editorial text-2xl font-semibold text-[#faf4e8]">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#cfc8bc]">
                {step.detail}
              </p>
              <Link
                href={step.href}
                className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-[#f2cf5b] underline decoration-1 underline-offset-4"
              >
                <span>{step.linkLabel}</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
