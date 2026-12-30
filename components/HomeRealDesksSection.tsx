"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface DeskShowcaseItem {
  id: "invoice" | "packaging" | "certificate" | "clinic";
  index: string;
  eyebrow: string;
  title: string;
  line: string;
  linkLabel: string;
  href: string;
  sizeLabel: string;
  restAngleDeg: number;
  enterFromX: number;
  enterFromY: number;
  enterStart: number;
  enterEnd: number;
}

const DESK_PAPERS: DeskShowcaseItem[] = [
  {
    id: "invoice",
    index: "01",
    eyebrow: "ACCOUNTS & GST BILLING",
    title: "GST Invoice",
    line: "Self-inking precision built for rapid tax invoices, delivery challans, and daily sign-off.",
    linkLabel: "Explore Cobalt Press",
    href: "/products/cobalt-press",
    sizeLabel: "58 × 22 mm",
    restAngleDeg: -2.1,
    enterFromX: 0,
    enterFromY: 0,
    enterStart: 0,
    enterEnd: 0,
  },
  {
    id: "packaging",
    index: "02",
    eyebrow: "RETAIL & STUDIO DISPATCH",
    title: "Packaging Label",
    line: "Turned walnut mounts carved for bold kraft cartons, paper bags, and courier parcels.",
    linkLabel: "Explore Walnut Heritage",
    href: "/products/walnut-craft",
    sizeLabel: "58 × 22 mm",
    restAngleDeg: 2.3,
    enterFromX: 440,
    enterFromY: 120,
    enterStart: 0.14,
    enterEnd: 0.4,
  },
  {
    id: "certificate",
    index: "03",
    eyebrow: "FORMAL CREDENTIALS",
    title: "Certificate",
    line: "Inkless solid-brass crimping that raises crisp 40 mm crests straight out of thick paper.",
    linkLabel: "Explore Ivory Embosser",
    href: "/products/ivory-embosser",
    sizeLabel: "40 mm round",
    restAngleDeg: -1.3,
    enterFromX: -420,
    enterFromY: 130,
    enterStart: 0.42,
    enterEnd: 0.68,
  },
  {
    id: "clinic",
    index: "04",
    eyebrow: "CLINICS & FIELD VISITS",
    title: "Clinic Letterhead",
    line: "Compact folding chassis engineered to sit flat in a coat pocket for crisp prescription marks.",
    linkLabel: "Explore Slate Pocket",
    href: "/products/slate-pocket",
    sizeLabel: "38 × 14 mm",
    restAngleDeg: 1.5,
    enterFromX: 420,
    enterFromY: 110,
    enterStart: 0.7,
    enterEnd: 0.94,
  },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function DeskDocumentSheet({ kind }: { kind: DeskShowcaseItem["id"] }) {
  if (kind === "invoice") {
    return (
      <div className="relative w-full overflow-hidden rounded-[6px] border border-[#d6ccb8] bg-[#fcfaf4] p-5 text-[#1f1e1b] sm:p-7">
        <div className="flex items-start justify-between border-b border-[#dfd7c7] pb-3.5">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#6a6255] uppercase">
              Sample Tax Invoice
            </p>
            <p className="font-editorial mt-0.5 text-lg font-semibold text-[#161512]">
              Kaveri Print Works
            </p>
            <p className="font-mono text-[10px] text-[#6a6255]">
              GSTIN: 29AAACK0000A1Z5 · Bengaluru (Sample)
            </p>
          </div>
          <div className="text-right font-mono text-[10px] text-[#5e564a]">
            <p>INV-2026-0418</p>
            <p className="mt-0.5">14 OCT 2026</p>
          </div>
        </div>

        <div className="mt-4 space-y-2 font-mono text-[11px] text-[#4c463d]">
          <div className="flex justify-between border-b border-dashed border-[#e4ddce] pb-1.5">
            <span>Custom Offset Brochures (500 pcs)</span>
            <span className="font-semibold text-[#1a1916]">Sample</span>
          </div>
          <div className="flex justify-between border-b border-dashed border-[#e4ddce] pb-1.5">
            <span>Matte Lamination &amp; Creasing</span>
            <span className="font-semibold text-[#1a1916]">Sample</span>
          </div>
          <div className="flex justify-between pt-1 text-[10px] text-[#6e6659]">
            <span>CGST + SGST (Sample breakdown)</span>
            <span>Included</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="font-mono text-[10px] text-[#6a6255]">
            <p>Receiver&apos;s copy</p>
            <div className="mt-3 h-px w-24 bg-[#c9bfa9] sm:mt-4" />
          </div>

          <svg
            viewBox="0 0 250 100"
            aria-label="Sample blue GST stamp impression"
            className="h-auto w-full max-w-[200px] self-end -rotate-1 opacity-92 sm:-rotate-2"
          >
            <g fill="#183c96" stroke="#183c96">
              <text
                x="125"
                y="28"
                textAnchor="middle"
                stroke="none"
                fontSize="14"
                fontWeight="800"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
                letterSpacing="0.7"
              >
                For KAVERI PRINT WORKS
              </text>
              <line x1="42" y1="68" x2="208" y2="68" strokeWidth="1.6" />
              <text
                x="125"
                y="84"
                textAnchor="middle"
                stroke="none"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
                letterSpacing="0.6"
              >
                Authorised Signatory
              </text>
            </g>
          </svg>
        </div>
      </div>
    );
  }

  if (kind === "packaging") {
    return (
      <div
        className="relative w-full overflow-hidden rounded-[6px] border border-[#967652] p-6 text-[#2d1e12] sm:p-7"
        style={{
          background:
            "linear-gradient(145deg, #c9a57c 0%, #b99166 52%, #a87f55 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "repeating-linear-gradient(12deg, rgba(62,38,16,0.18) 0px, rgba(62,38,16,0.18) 1px, transparent 1px, transparent 5px)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-8 w-[5px] bg-[#dfd0b4]/85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-6 h-[4px] bg-[#dfd0b4]/80"
        />

        <div className="relative z-10 pl-7">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-[#432b17] uppercase">
            <span>Kraft Packaging Label</span>
            <span>Sample Carton</span>
          </div>

          <div className="mt-5 flex justify-center">
            <svg
              viewBox="0 0 280 116"
              aria-label="Sample espresso rubber stamp impression on kraft packaging"
              className="h-auto w-full max-w-[270px] -rotate-1 opacity-92"
            >
              <g fill="#221208" stroke="#221208">
                <rect
                  x="6"
                  y="6"
                  width="268"
                  height="104"
                  rx="3"
                  fill="none"
                  strokeWidth="3.2"
                />
                <rect
                  x="13"
                  y="13"
                  width="254"
                  height="90"
                  rx="1.5"
                  fill="none"
                  strokeWidth="1.2"
                />
                <text
                  x="140"
                  y="42"
                  textAnchor="middle"
                  stroke="none"
                  fontSize="17"
                  fontWeight="800"
                  fontFamily="Georgia, serif"
                  letterSpacing="1.2"
                >
                  KAVERI PRINT WORKS
                </text>
                <line x1="62" y1="54" x2="218" y2="54" strokeWidth="1.5" />
                <text
                  x="140"
                  y="73"
                  textAnchor="middle"
                  stroke="none"
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                  letterSpacing="0.8"
                >
                  GST &amp; Packaging Seal
                </text>
                <text
                  x="140"
                  y="92"
                  textAnchor="middle"
                  stroke="none"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="ui-monospace, monospace"
                  letterSpacing="1.2"
                >
                  Bengaluru · Sample
                </text>
              </g>
            </svg>
          </div>

          <div className="mt-4 flex items-center justify-between pb-3 font-mono text-[10px] tracking-[0.14em] text-[#432b17] uppercase">
            <span>Oil or solvent pad ready</span>
            <span>58 × 22 mm</span>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "certificate") {
    return (
      <div className="relative w-full overflow-hidden rounded-[6px] border border-[#d6ccb4] bg-[#faf4e8] p-6 text-[#231d14] sm:p-7">
        <div className="border border-[#c7b590] p-4 sm:p-5">
          <p className="text-center font-mono text-[10px] tracking-[0.26em] text-[#6d5a3b] uppercase">
            Sample Presentation Sheet
          </p>
          <p className="font-editorial mt-2 text-center text-2xl font-semibold tracking-tight text-[#1c1710]">
            Certificate of Merit
          </p>
          <p className="mt-2 text-center text-xs leading-relaxed text-[#514635]">
            Awarded to <span className="font-semibold text-[#1c1710]">Meera Kulkarni</span> for
            completing the studio printmaking workshop.
          </p>

          <div className="mt-5 flex items-end justify-between gap-4">
            <div className="font-mono text-[10px] text-[#63533d]">
              <div className="h-px w-24 bg-[#bca884]" />
              <p className="mt-1.5 tracking-[0.14em] uppercase">Director · Sample</p>
            </div>

            <svg
              viewBox="0 0 140 140"
              aria-label="Sample blind-embossed circular seal on cream paper"
              className="h-[96px] w-[96px] shrink-0 sm:h-[106px] sm:w-[106px]"
            >
              <defs>
                <radialGradient id="stack-emboss-dome" cx="35%" cy="32%" r="72%">
                  <stop offset="0%" stopColor="#fffdf8" />
                  <stop offset="68%" stopColor="#f2e9d6" />
                  <stop offset="100%" stopColor="#dfd1b6" />
                </radialGradient>
                <path
                  id="stack-cert-top-arc"
                  d="M 70 110 A 40 40 0 0 1 70 30 A 40 40 0 0 1 70 110"
                />
                <path
                  id="stack-cert-bot-arc"
                  d="M 70 30 A 40 40 0 0 0 70 110 A 40 40 0 0 0 70 30"
                />
              </defs>
              <circle cx="72" cy="73" r="59" fill="rgba(128,104,68,0.22)" />
              <circle
                cx="70"
                cy="70"
                r="58"
                fill="url(#stack-emboss-dome)"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <circle
                cx="71.4"
                cy="71.6"
                r="52"
                fill="none"
                stroke="rgba(116,92,58,0.42)"
                strokeWidth="2.2"
              />
              <circle
                cx="69.2"
                cy="69.2"
                r="52"
                fill="none"
                stroke="rgba(255,254,250,0.95)"
                strokeWidth="1.6"
              />
              <text
                fontSize="8.2"
                fontWeight="700"
                letterSpacing="1.3"
                fontFamily="Georgia, serif"
                fill="rgba(104,82,50,0.58)"
                transform="translate(0.9,1.1)"
              >
                <textPath href="#stack-cert-top-arc" startOffset="50%" textAnchor="middle">
                  KAVERI PRINT WORKS
                </textPath>
              </text>
              <text
                fontSize="8.2"
                fontWeight="700"
                letterSpacing="1.3"
                fontFamily="Georgia, serif"
                fill="#fffdf8"
              >
                <textPath href="#stack-cert-top-arc" startOffset="50%" textAnchor="middle">
                  KAVERI PRINT WORKS
                </textPath>
              </text>
              <text
                x="70"
                y="73"
                textAnchor="middle"
                fontSize="9.2"
                fontWeight="700"
                fontFamily="Georgia, serif"
                fill="rgba(96,74,44,0.62)"
              >
                OFFICIAL SEAL
              </text>
              <text
                fontSize="7.6"
                fontWeight="700"
                letterSpacing="2"
                fontFamily="ui-monospace, monospace"
                fill="rgba(104,82,50,0.54)"
                transform="translate(0.8,1)"
              >
                <textPath href="#stack-cert-bot-arc" startOffset="50%" textAnchor="middle">
                  SAMPLE
                </textPath>
              </text>
            </svg>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-[6px] border border-[#cfd5de] bg-[#fbfcfe] p-5 text-[#171c26] sm:p-7">
      <div className="flex items-start justify-between border-b-2 border-[#2a3950] pb-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#46566f] uppercase">
            Sample Clinic Letterhead
          </p>
          <p className="font-editorial mt-0.5 text-lg font-semibold text-[#131822]">
            Indiranagar Family Clinic
          </p>
        </div>
        <span
          aria-hidden="true"
          className="font-editorial text-2xl font-bold text-[#2a3950]"
        >
          Rx
        </span>
      </div>

      <div className="mt-4 space-y-2.5 font-mono text-[11px] text-[#515e72]">
        <div className="flex justify-between">
          <span>Patient: Sample Entry</span>
          <span>Date: 14/10/2026</span>
        </div>
        <div className="h-px w-full bg-[#e3e8f0]" />
        <div className="h-px w-4/5 bg-[#e3e8f0]" />
        <div className="h-px w-3/5 bg-[#e3e8f0]" />
      </div>

      <div className="mt-6 flex justify-end">
        <svg
          viewBox="0 0 220 72"
          aria-label="Sample pocket doctor stamp impression on clinic letterhead"
          className="h-auto w-full max-w-[192px] rotate-1 opacity-92"
        >
          <g fill="#263854">
            <text
              x="110"
              y="30"
              textAnchor="middle"
              fontSize="15"
              fontWeight="800"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              letterSpacing="0.9"
            >
              DR. ANANYA RAO
            </text>
            <text
              x="110"
              y="52"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              letterSpacing="0.8"
            >
              REG. SAMPLE-408
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * Section 2 — MADE FOR REAL DESKS (Unique Transition: Physical Paper Stack)
 * Desktop: GST invoice, packaging label, certificate & clinic letterhead slide in
 * one by one on scroll and land on each other at slight angles with contact shadows,
 * then hold still to read. Smoothly reverses on scroll up.
 * Mobile & prefers-reduced-motion: calm stacked sheets with zero pinning (>0vh).
 */
export function HomeRealDesksSection() {
  const desktopSectionRef = useRef<HTMLDivElement | null>(null);
  // Default progress = 1 so SSR, no-JS, and prefers-reduced-motion render the full settled stack immediately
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
      const el = desktopSectionRef.current;
      if (!el || window.innerWidth < 768) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / scrollable);
      setProgress(p);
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

  const activeIdx =
    progress < 0.28 ? 0 : progress < 0.55 ? 1 : progress < 0.82 ? 2 : 3;

  const scrollToPaper = (idx: number) => {
    const el = desktopSectionRef.current;
    if (!el) return;
    const targets = [0.02, 0.42, 0.7, 0.98];
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + scrollable * (targets[idx] ?? 0),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <section
      id="real-desks"
      data-testid="home-real-desks"
      aria-labelledby="real-desks-heading"
      className="relative w-full bg-[#f4efe5] text-[#171613]"
    >
      {/* ====================================================================
          DESKTOP: Sticky Paper Stack (185vh snappy scroll -> 4 sheets land & settle)
         ==================================================================== */}
      <div
        ref={desktopSectionRef}
        className={`relative hidden md:block ${reducedMotion ? "py-24" : "h-[185vh]"}`}
      >
        <div
          className={
            reducedMotion
              ? "mx-auto max-w-7xl px-6"
              : "sticky top-0 flex h-[100svh] items-center overflow-hidden"
          }
        >
          <div className="mx-auto grid w-full max-w-7xl grid-cols-12 items-center gap-10 px-6 pt-[72px] pb-6">
            {/* Left column: calm editorial header + all 4 readable paper index entries */}
            <div className="col-span-5">
              <p className="font-mono text-xs tracking-[0.22em] text-[#6d5d46] uppercase">
                02 · Made for real desks
              </p>
              <h2
                id="real-desks-heading"
                className="font-editorial mt-2.5 text-4xl leading-[0.98] font-semibold tracking-[-0.025em] text-[#151411] lg:text-[3.3rem]"
              >
                Four papers, four real impressions.
              </h2>

              <ol className="mt-7 space-y-2 border-t border-[#171613]/15 pt-4">
                {DESK_PAPERS.map((paper, idx) => {
                  const isActive = idx === activeIdx;
                  const isLanded =
                    reducedMotion ||
                    idx === 0 ||
                    progress >= paper.enterEnd - 0.05;
                  return (
                    <li
                      key={paper.id}
                      className={`rounded-xl border px-4 py-3 transition-colors duration-200 ${
                        isActive
                          ? "border-[#171613]/25 bg-[#fbf8f1] shadow-[0_6px_16px_-10px_rgba(24,18,10,0.18)]"
                          : "border-transparent bg-transparent hover:border-[#171613]/12 hover:bg-[#fbf8f1]/55"
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => scrollToPaper(idx)}
                          className="flex cursor-pointer items-baseline gap-2.5 text-left"
                        >
                          <span className="font-mono text-xs font-semibold text-[#6d5d46]">
                            {paper.index}
                          </span>
                          <span
                            className={`font-editorial text-xl font-semibold ${
                              isLanded ? "text-[#151411]" : "text-[#6d6558]"
                            }`}
                          >
                            {paper.title}
                          </span>
                        </button>
                        <span className="font-mono text-[11px] text-[#6d5d46]">
                          {paper.sizeLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-snug text-[#4d463b]">
                        {paper.line}
                      </p>
                      <Link
                        href={paper.href}
                        className="mt-1.5 inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#233f94] underline decoration-1 underline-offset-4 hover:text-[#151411]"
                      >
                        <span>{paper.linkLabel}</span>
                        <span aria-hidden="true">&rarr;</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Right column: physical Paper Stack landing one by one with contact shadows */}
            <div className="col-span-7 flex items-center justify-center">
              <div
                data-testid="real-desks-paper-stack"
                className="relative h-[430px] w-full max-w-[520px]"
              >
                {/* Calm subtle desk mat underneath stack */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 rounded-2xl border border-[#171613]/10 bg-[#eae3d5]"
                />

                {DESK_PAPERS.map((paper, idx) => {
                  const rawT =
                    reducedMotion || idx === 0
                      ? 1
                      : clamp01(
                          (progress - paper.enterStart) /
                            Math.max(0.01, paper.enterEnd - paper.enterStart)
                        );
                  const eased = easeOutCubic(rawT);
                  // Subtle depth recession on earlier sheets as newer papers land on top
                  const depthAhead = Math.max(0, activeIdx - idx);
                  const tx = paper.enterFromX * (1 - eased);
                  const ty = paper.enterFromY * (1 - eased) + idx * 4 - depthAhead * 5;
                  const angle =
                    paper.restAngleDeg +
                    (1 - eased) * (paper.enterFromX >= 0 ? 7 : -7);
                  const scale = 1 + (1 - eased) * 0.06 - depthAhead * 0.018;
                  const opacity = idx === 0 ? 1 : clamp01(rawT * 3.4);
                  // Shadow tightens from airborne drop shadow to crisp physical contact shadow as sheet lands
                  const liftShadow =
                    eased > 0.92
                      ? "0 8px 18px rgba(24,18,10,0.16), 0 2px 4px rgba(24,18,10,0.12)"
                      : "0 30px 56px rgba(24,18,10,0.24), 0 6px 14px rgba(24,18,10,0.14)";

                  return (
                    <article
                      key={paper.id}
                      data-testid={`paper-stack-item-${paper.id}`}
                      style={{
                        zIndex: 10 + idx,
                        opacity,
                        transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                        boxShadow: liftShadow,
                        willChange: "transform, opacity",
                      }}
                      className="absolute top-1/2 left-1/2 w-[90%] max-w-[450px] -translate-x-1/2 -translate-y-1/2 rounded-[6px]"
                    >
                      <DeskDocumentSheet kind={paper.id} />
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          MOBILE: Simple non-pinned stacked sheets (0vh pinning, 0 overflow at 390px)
         ==================================================================== */}
      <div className="mx-auto max-w-2xl px-4 py-16 md:hidden">
        <p className="font-mono text-xs tracking-[0.2em] text-[#6d5d46] uppercase">
          02 · Made for real desks
        </p>
        <h2 className="font-editorial mt-2 text-3xl leading-[1.02] font-semibold text-[#151411]">
          Four papers, four real impressions.
        </h2>

        <div className="mt-8 space-y-8">
          {DESK_PAPERS.map((paper, idx) => (
            <article key={paper.id} className="space-y-3">
              <div
                style={{
                  transform: `rotate(${idx % 2 === 0 ? -1.1 : 1.1}deg)`,
                  boxShadow:
                    "0 10px 22px rgba(24,18,10,0.14), 0 2px 4px rgba(24,18,10,0.1)",
                }}
                className="rounded-[6px]"
              >
                <DeskDocumentSheet kind={paper.id} />
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-1">
                <h3 className="font-editorial text-2xl font-semibold text-[#151411]">
                  {paper.title}
                </h3>
                <span className="font-mono text-xs text-[#6d5d46]">
                  {paper.sizeLabel}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#4d463b]">
                {paper.line}
              </p>
              <Link
                href={paper.href}
                className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-[#233f94] underline decoration-1 underline-offset-4"
              >
                <span>{paper.linkLabel}</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
