"use client";

import Link from "next/link";
import { useRef, useState } from "react";

export interface FaqEntry {
  index: string;
  question: string;
  answer: string;
  linkLabel: string;
  linkHref: string;
  visualType?: "builds" | "logo" | "curved" | "text-size" | "demo-slip";
}

function FaqInlineVisual({ type }: { type?: FaqEntry["visualType"] }) {
  if (!type) return null;

  if (type === "curved") {
    return (
      <div
        aria-hidden="true"
        className="mt-3.5 inline-flex items-center gap-4 rounded-xl border border-line bg-[#faf8f4] px-4 py-3"
      >
        <svg viewBox="0 0 110 110" className="h-20 w-20 shrink-0">
          <defs>
            <path
              id="faq-top-arc"
              d="M 55 93 A 38 38 0 0 1 55 17 A 38 38 0 0 1 55 93"
            />
            <path
              id="faq-bot-arc"
              d="M 55 17 A 38 38 0 0 0 55 93 A 38 38 0 0 0 55 17"
            />
          </defs>
          <circle
            cx="55"
            cy="55"
            r="50"
            fill="none"
            stroke="#2b4594"
            strokeWidth="2.5"
          />
          <circle
            cx="55"
            cy="55"
            r="44"
            fill="none"
            stroke="#2b4594"
            strokeWidth="1"
          />
          <text
            fill="#2b4594"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="Georgia, serif"
          >
            <textPath
              href="#faq-top-arc"
              startOffset="50%"
              textAnchor="middle"
            >
              TOP CURVE TEXT
            </textPath>
          </text>
          <text
            x="55"
            y="57"
            textAnchor="middle"
            fill="#2b4594"
            fontSize="9"
            fontWeight="700"
            fontFamily="Arial, sans-serif"
          >
            CENTER
          </text>
          <text
            fill="#2b4594"
            fontSize="8"
            fontWeight="600"
            fontFamily="Arial, sans-serif"
          >
            <textPath
              href="#faq-bot-arc"
              startOffset="50%"
              textAnchor="middle"
            >
              BOTTOM CURVE
            </textPath>
          </text>
        </svg>
        <p className="font-mono text-[11px] leading-relaxed text-ink-muted">
          Top &amp; bottom curved paths stay upright around a 45 mm round seal.
        </p>
      </div>
    );
  }

  if (type === "text-size") {
    return (
      <div
        aria-hidden="true"
        className="mt-3.5 grid max-w-md grid-cols-2 gap-2.5 rounded-xl border border-line bg-[#faf8f4] p-3"
      >
        <div className="rounded-lg border border-emerald-700/25 bg-sheet px-3 py-2">
          <span className="font-mono text-[10px] font-semibold text-emerald-800 uppercase">
            8 pt · Crisp print
          </span>
          <p className="mt-1 text-[13px] font-bold tracking-wide text-ink">
            KAVERI STUDIO
          </p>
        </div>
        <div className="rounded-lg border border-amber-600/35 bg-butter-soft/70 px-3 py-2">
          <span className="font-mono text-[10px] font-semibold text-amber-900 uppercase">
            5 pt · Too small
          </span>
          <p className="mt-1 text-[8px] font-medium tracking-tight text-ink-muted opacity-75">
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
        className="mt-3.5 inline-flex flex-wrap items-center gap-2 rounded-xl border border-line bg-[#faf8f4] px-3.5 py-2.5 font-mono text-[11px] text-ink"
      >
        <span className="rounded-md border border-line bg-sheet px-2 py-0.5">
          PNG / JPG / SVG
        </span>
        <span className="text-ink-muted">&rarr;</span>
        <span className="rounded-md bg-violet px-2 py-0.5 text-white">
          Auto-tinted ink image
        </span>
      </div>
    );
  }

  return null;
}

export function FaqAccordion({ items }: { items: FaqEntry[] }) {
  const [openIndex, setOpenIndex] = useState<string | null>(items[0]?.index ?? null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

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
    <div className="mt-6 overflow-hidden rounded-[18px] border border-line-strong bg-sheet">
      {items.map((item, idx) => {
        const isOpen = openIndex === item.index;
        const panelId = `faq-panel-${item.index}`;
        const buttonId = `faq-btn-${item.index}`;

        return (
          <div
            key={item.index}
            className={idx > 0 ? "border-t border-line" : ""}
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
                className={`flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold text-ink transition-colors duration-200 hover:bg-paper/60 ${
                  isOpen ? "bg-paper/80" : ""
                }`}
              >
                <span className="flex items-center gap-4">
                  <span className="font-mono text-xs text-ink-muted">
                    {item.index}
                  </span>
                  <span>{item.question}</span>
                </span>

                {/* Smooth 180ms plus-to-minus morph (transform & opacity only) */}
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-sheet transition-colors duration-[180ms] ${
                    isOpen
                      ? "border-ink text-ink"
                      : "border-line-strong text-ink-muted"
                  }`}
                >
                  <span className="absolute h-0.5 w-3 rounded-full bg-current" />
                  <span
                    className={`absolute h-3 w-0.5 rounded-full bg-current transition-[transform,opacity] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isOpen ? "rotate-90 scale-y-0 opacity-0" : "scale-y-100 opacity-100"
                    }`}
                  />
                </span>
              </button>
            </h3>

            {/* Smooth 180ms height animation */}
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className="grid transition-[grid-template-rows,opacity] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                gridTemplateRows: isOpen ? "1fr" : "0fr",
                opacity: isOpen ? 1 : 0,
              }}
            >
              <div className="overflow-hidden">
                <div className="border-t border-line bg-sheet px-6 py-4 text-base text-ink-muted sm:pl-16">
                  <p className="leading-relaxed">{item.answer}</p>
                  <FaqInlineVisual type={item.visualType} />
                  <div className="mt-3.5">
                    <Link
                      href={item.linkHref}
                      className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-violet underline decoration-1 underline-offset-4 hover:text-ink"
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
  );
}
