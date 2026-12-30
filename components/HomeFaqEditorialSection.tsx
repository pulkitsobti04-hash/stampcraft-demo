"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { FaqEntry } from "@/components/FaqAccordion";

const UNIFIED_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

const FAQ_CLOSEUPS: Record<
  string,
  { src: string; alt: string; title: string; detail: string; bg: string }
> = {
  "01": {
    src: "/stamps/cobalt-press-self-inking-stamp.png",
    alt: "Close-up of Cobalt Press self-inking stamp build",
    title: "Eight Purpose-Built Bodies",
    detail: "Self-inking, pre-inked, rubber, pocket, dater, numberer & embosser",
    bg: "radial-gradient(ellipse 75% 75% at 50% 44%, #10265c 0%, #050a18 82%)",
  },
  "02": {
    src: "/stamps/emerald-flash-pre-inked-stamp.png",
    alt: "Close-up of Emerald Flash pre-inked stamp for sharp logos",
    title: "High-Contrast Logo Dies",
    detail: "PNG, JPG & sanitized SVG auto-tinted into active ink",
    bg: "radial-gradient(ellipse 75% 75% at 50% 44%, #0c3d28 0%, #04120c 82%)",
  },
  "03": {
    src: "/stamps/crimson-seal-round-pre-inked-stamp.png",
    alt: "Close-up of Crimson Seal round pre-inked company seal",
    title: "Round Curved-Text Seals",
    detail: "Top & bottom arc controls with vector outline export",
    bg: "radial-gradient(ellipse 75% 75% at 50% 44%, #520d18 0%, #140306 82%)",
  },
  "04": {
    src: "/stamps/slate-pocket-folding-stamp.png",
    alt: "Close-up of Slate Pocket folding stamp for fine compact typography",
    title: "Live Millimetre Print Check",
    detail: "Flags small text under 6 pt, thin strokes & overlapping layers",
    bg: "radial-gradient(ellipse 75% 75% at 50% 44%, #223040 0%, #070b10 82%)",
  },
  "05": {
    src: "/stamps/walnut-heritage-rubber-stamp.png",
    alt: "Close-up of Walnut Heritage wooden rubber stamp for custom orders",
    title: "Honest Quote Slip Flow",
    detail: "Carries exact mm dimensions, layout & proofs cleanly",
    bg: "radial-gradient(ellipse 75% 75% at 50% 44%, #452310 0%, #120804 82%)",
  },
};

function FaqInlineVisual({ type }: { type?: FaqEntry["visualType"] }) {
  if (!type) return null;

  if (type === "curved") {
    return (
      <div
        aria-hidden="true"
        className="mt-4 inline-flex items-center gap-4 rounded-xl border border-[#1a1814]/15 bg-[#fbf8f2] px-4 py-3"
      >
        <svg viewBox="0 0 110 110" className="h-20 w-20 shrink-0">
          <defs>
            <path
              id="ed-faq-top-arc"
              d="M 55 93 A 38 38 0 0 1 55 17 A 38 38 0 0 1 55 93"
            />
            <path
              id="ed-faq-bot-arc"
              d="M 55 17 A 38 38 0 0 0 55 93 A 38 38 0 0 0 55 17"
            />
          </defs>
          <circle
            cx="55"
            cy="55"
            r="50"
            fill="none"
            stroke="#244294"
            strokeWidth="2.5"
          />
          <circle
            cx="55"
            cy="55"
            r="44"
            fill="none"
            stroke="#244294"
            strokeWidth="1"
          />
          <text
            fill="#244294"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="Georgia, serif"
          >
            <textPath href="#ed-faq-top-arc" startOffset="50%" textAnchor="middle">
              TOP CURVE TEXT
            </textPath>
          </text>
          <text
            x="55"
            y="57"
            textAnchor="middle"
            fill="#244294"
            fontSize="9"
            fontWeight="700"
            fontFamily="Arial, sans-serif"
          >
            CENTER
          </text>
          <text
            fill="#244294"
            fontSize="8"
            fontWeight="600"
            fontFamily="Arial, sans-serif"
          >
            <textPath href="#ed-faq-bot-arc" startOffset="50%" textAnchor="middle">
              BOTTOM CURVE
            </textPath>
          </text>
        </svg>
        <p className="font-mono text-xs leading-relaxed text-[#4f483d]">
          Top &amp; bottom curved paths stay upright around a 45 mm round seal.
        </p>
      </div>
    );
  }

  if (type === "text-size") {
    return (
      <div
        aria-hidden="true"
        className="mt-4 grid max-w-md grid-cols-2 gap-3 rounded-xl border border-[#1a1814]/15 bg-[#fbf8f2] p-3"
      >
        <div className="rounded-lg border border-emerald-800/25 bg-white px-3 py-2">
          <span className="font-mono text-[11px] font-semibold text-emerald-900 uppercase">
            8 pt · Crisp print
          </span>
          <p className="mt-1 text-[13px] font-bold tracking-wide text-[#151411]">
            KAVERI STUDIO
          </p>
        </div>
        <div className="rounded-lg border border-amber-700/35 bg-[#fdf5d6] px-3 py-2">
          <span className="font-mono text-[11px] font-semibold text-amber-950 uppercase">
            5 pt · Too small
          </span>
          <p className="mt-1 text-[8px] font-medium tracking-tight text-[#5a5143] opacity-75">
            KAVERI STUDIO
          </p>
        </div>
      </div>
    );
  }

  if (type === "logo") {
    return (
      <div
        aria-hidden="true"
        className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#1a1814]/15 bg-[#fbf8f2] px-3.5 py-2.5 font-mono text-xs text-[#151411]"
      >
        <span className="rounded-md border border-[#1a1814]/18 bg-white px-2.5 py-0.5">
          PNG / JPG / SVG
        </span>
        <span className="text-[#5e5446]">&rarr;</span>
        <span className="rounded-md bg-[#26469c] px-2.5 py-0.5 text-white">
          Auto-tinted ink image
        </span>
      </div>
    );
  }

  return null;
}

export function HomeFaqEditorialSection({ items }: { items: FaqEntry[] }) {
  const [openIndex, setOpenIndex] = useState<string | null>(
    items[0]?.index ?? null
  );
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeKey = openIndex ?? items[0]?.index ?? "01";
  const closeup = FAQ_CLOSEUPS[activeKey] ?? FAQ_CLOSEUPS["01"];

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      buttonRefs.current[(idx + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      buttonRefs.current[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      buttonRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      buttonRefs.current[items.length - 1]?.focus();
    }
  };

  return (
    <section
      id="faq"
      data-testid="home-faq-editorial"
      aria-labelledby="faq-heading"
      className="relative w-full bg-[#f5f0e6] py-20 text-[#151411] sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* LEFT COLUMN: Large sticky macro stamp close-up */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <p className="font-mono text-xs tracking-[0.22em] text-[#6d5d46] uppercase">
              04 · Index file
            </p>
            <h2
              id="faq-heading"
              className="font-editorial mt-3 text-4xl leading-[0.98] font-semibold tracking-[-0.025em] text-[#141310] sm:text-5xl"
            >
              Common questions
            </h2>

            {/* Large editorial macro close-up frame */}
            <div
              className="relative mt-8 overflow-hidden rounded-[22px] p-6 text-white shadow-[0_28px_70px_rgba(20,16,10,0.2)] sm:p-8"
              style={{
                background: closeup.bg,
                transition: `background 520ms ${UNIFIED_EASE}`,
              }}
            >
              <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.18em] text-[#e6c484] uppercase">
                <span>Macro Study · {activeKey}</span>
                <span>Studio Close-Up</span>
              </div>

              <div className="relative mx-auto my-4 h-[260px] w-full max-w-[320px] sm:h-[320px]">
                <Image
                  key={closeup.src}
                  src={closeup.src}
                  alt={closeup.alt}
                  fill
                  sizes="(max-width: 1024px) 320px, 420px"
                  className="animate-hero-photo-swap scale-110 object-contain drop-shadow-[0_26px_36px_rgba(0,0,0,0.65)]"
                />
              </div>

              <div
                key={closeup.title}
                className="animate-hero-text-swap border-t border-white/15 pt-4"
              >
                <p className="font-editorial text-2xl font-semibold text-[#faf5ea]">
                  {closeup.title}
                </p>
                <p className="mt-1 text-sm text-white/80">{closeup.detail}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#151411]/15 pt-5">
              <p className="text-sm text-[#4a4236]">
                Need deeper help with millimetre sizes, GST wording, round
                seals, or logo prep?
              </p>
              <Link
                href="/guides"
                className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-[#233f94] underline decoration-1 underline-offset-4 hover:text-[#141310]"
              >
                <span>Browse all 6 stamp guides</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>

          {/* RIGHT COLUMN: Existing 5 FAQ questions & answers in clean architectural hairline rows */}
          <div className="border-t border-[#151411]/20 lg:col-span-7">
            {items.map((item, idx) => {
              const isOpen = openIndex === item.index;
              const panelId = `faq-panel-${item.index}`;
              const buttonId = `faq-btn-${item.index}`;

              return (
                <div
                  key={item.index}
                  className="border-b border-[#151411]/18"
                >
                  <h3>
                    <button
                      ref={(el) => {
                        buttonRefs.current[idx] = el;
                      }}
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenIndex((prev) =>
                          prev === item.index ? null : item.index
                        )
                      }
                      onKeyDown={(e) => handleKeyDown(e, idx)}
                      className="flex min-h-[76px] w-full cursor-pointer items-center justify-between gap-4 py-6 text-left text-xl font-semibold text-[#141310] transition-colors duration-[180ms] hover:text-[#233f94] sm:text-2xl"
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="font-mono text-xs font-semibold tracking-[0.16em] text-[#6d5d46]">
                          {item.index}
                        </span>
                        <span className="font-editorial">{item.question}</span>
                      </span>

                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-[180ms] ${
                          isOpen
                            ? "border-[#141310] bg-[#141310] text-[#faf5ea]"
                            : "border-[#141310]/25 bg-transparent text-[#141310]"
                        }`}
                      >
                        <span className="absolute h-0.5 w-3.5 rounded-full bg-current" />
                        <span
                          className={`absolute h-3.5 w-0.5 rounded-full bg-current transition-[transform,opacity] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isOpen
                              ? "rotate-90 scale-y-0 opacity-0"
                              : "scale-y-100 opacity-100"
                          }`}
                        />
                      </span>
                    </button>
                  </h3>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="grid transition-[grid-template-rows,opacity] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                    style={{
                      gridTemplateRows: isOpen ? "1fr" : "0fr",
                      opacity: isOpen ? 1 : 0,
                    }}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-6 pl-0 text-base leading-relaxed text-[#423b31] sm:pl-9">
                        <p>{item.answer}</p>
                        <FaqInlineVisual type={item.visualType} />
                        <div className="mt-4">
                          <Link
                            href={item.linkHref}
                            className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-[#233f94] underline decoration-1 underline-offset-4 hover:text-[#141310]"
                          >
                            <span>{item.linkLabel}</span>
                            <span aria-hidden="true">&rarr;</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
