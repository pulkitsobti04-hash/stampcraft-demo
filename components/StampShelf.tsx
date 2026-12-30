"use client";

import Link from "next/link";
import { useState } from "react";
import { RulerStrip } from "@/components/DeskMarks";
import { StampTypeIllustration } from "@/components/StampIllustrations";
import { STAMP_PRODUCTS, StampType } from "@/lib/stampTypes";

export function StampShelf() {
  const [pressedId, setPressedId] = useState<StampType>("self-inking");

  return (
    <div className="overflow-hidden rounded-[6px] border border-line-strong bg-sheet">
      {/* Three SVG stamp bodies on one long studio shelf */}
      <div className="grid grid-cols-1 md:grid-cols-3">
        {STAMP_PRODUCTS.map((product, index) => {
          const isPressed = pressedId === product.id;
          return (
            <div
              key={product.id}
              onMouseEnter={() => setPressedId(product.id)}
              className={`group flex flex-col justify-between ${
                index > 0 ? "border-t border-line md:border-t-0 md:border-l" : ""
              }`}
            >
              <button
                type="button"
                aria-expanded={isPressed}
                onClick={() => setPressedId(product.id)}
                className="flex w-full flex-col items-center px-6 pt-7 pb-5 text-left transition-colors hover:bg-[#FAFBFD] focus-visible:outline-offset-[-2px]"
              >
                <div className="flex w-full items-center justify-between font-mono text-[11px] text-ink-muted">
                  <span>0{index + 1}</span>
                  <span>{product.sampleSizes[0]}</span>
                </div>

                <div
                  className={`shelf-stamp mt-4 w-[176px] transition-transform duration-150 ease-out ${
                    isPressed ? "translate-y-2.5" : "group-hover:translate-y-2.5"
                  }`}
                >
                  <StampTypeIllustration type={product.id} />
                </div>

                <div className="mt-5 w-full">
                  <h3 className="studio-heading text-xl text-ink">
                    {product.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-ink-muted">
                    {product.shortTagline}
                  </p>
                </div>
              </button>

              {/* Paper test print strip beneath the shelf */}
              <div className="border-t border-line bg-[#F7F8FA] px-6 py-4">
                <div
                  className={`rounded-[4px] border bg-sheet px-3.5 py-3 text-center transition-all duration-150 ${
                    isPressed
                      ? "border-violet opacity-100"
                      : "border-line opacity-65 group-hover:border-violet group-hover:opacity-100"
                  }`}
                  style={{
                    transform:
                      index === 0
                        ? "rotate(-1deg)"
                        : index === 2
                          ? "rotate(1deg)"
                          : "none",
                  }}
                >
                  <p className="font-serif text-sm font-bold tracking-wide text-violet">
                    {product.samplePrintTitle}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                    {product.samplePrintSub}
                  </p>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-ink-muted">
                    {isPressed ? "Pressed" : "Hover or tap"}
                  </span>
                  <Link
                    href={`/designer?type=${product.id}`}
                    className="inline-flex min-h-[40px] items-center rounded-[6px] border border-line-strong bg-sheet px-3.5 py-1.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-paper"
                  >
                    Customize
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subtle millimetre ruler ledge */}
      <RulerStrip maxMm={90} stepMm={10} className="border-t border-b-0" />
    </div>
  );
}
