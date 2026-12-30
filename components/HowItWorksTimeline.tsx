"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface ProcessStepItem {
  code: string;
  title: string;
  detail: string;
  href: string;
  linkLabel: string;
}

function Step1Visual() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) return;
    const id = window.setInterval(() => {
      setActive((n) => (n + 1) % 3);
    }, 1700);
    return () => window.clearInterval(id);
  }, []);

  const labels = ["Pre-inked", "Rubber", "Self-inking"];

  return (
    <div
      aria-hidden="true"
      className="flex h-[76px] items-center justify-between rounded-xl border border-line bg-[#faf8f4] px-3.5"
    >
      <div className="flex items-center gap-2.5">
        {/* Silhouette 1: Pre-inked */}
        <svg
          viewBox="0 0 36 42"
          className={`h-10 w-8 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            active === 0 ? "scale-110 opacity-100" : "scale-95 opacity-30"
          }`}
          fill="none"
        >
          <path
            d="M12 6c0-2.5 2.5-4 6-4s6 1.5 6 4l-1.5 12h-9L12 6z"
            fill="#14141a"
          />
          <rect x="13" y="18" width="10" height="4" rx="1" fill="#525466" />
          <rect x="4" y="23" width="28" height="14" rx="3" fill="#14141a" />
        </svg>
        {/* Silhouette 2: Walnut Rubber */}
        <svg
          viewBox="0 0 38 42"
          className={`h-10 w-9 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            active === 1 ? "scale-110 opacity-100" : "scale-95 opacity-30"
          }`}
          fill="none"
        >
          <circle cx="19" cy="9" r="6" fill="#5c3620" />
          <path d="M16 14h6l-1 10h-4l-1-10z" fill="#5c3620" />
          <rect x="15" y="22" width="8" height="4" fill="#c79b3b" />
          <rect x="3" y="26" width="32" height="10" rx="2" fill="#5c3620" />
        </svg>
        {/* Silhouette 3: Self-inking */}
        <svg
          viewBox="0 0 36 42"
          className={`h-10 w-8 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            active === 2 ? "scale-110 opacity-100" : "scale-95 opacity-30"
          }`}
          fill="none"
        >
          <rect x="7" y="4" width="22" height="11" rx="4" fill="#204282" />
          <rect x="4" y="11" width="4" height="22" rx="1.5" fill="#525466" />
          <rect x="28" y="11" width="4" height="22" rx="1.5" fill="#525466" />
          <rect
            x="8"
            y="24"
            width="20"
            height="13"
            rx="2"
            stroke="#525466"
            strokeWidth="2"
          />
          <rect x="11" y="33" width="14" height="3" fill="#14141a" />
        </svg>
      </div>
      <span className="rounded-full border border-line bg-sheet px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
        {labels[active]}
      </span>
    </div>
  );
}

function Step2Visual() {
  const sample = "KAVERI PRINT";
  const [len, setLen] = useState(sample.length);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) return;
    let count = 4;
    const id = window.setInterval(() => {
      count = count >= sample.length ? 3 : count + 1;
      setLen(count);
    }, 260);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="flex h-[76px] flex-col justify-between overflow-hidden rounded-xl border border-line bg-[#faf8f4] p-2.5"
    >
      {/* Mini mm ruler */}
      <div className="flex items-end justify-between border-b border-line-strong pb-1 font-mono text-[9px] text-ink-muted">
        <span>0</span>
        <span className="h-1.5 w-px bg-line-strong" />
        <span>20</span>
        <span className="h-1.5 w-px bg-line-strong" />
        <span>40</span>
        <span className="h-1.5 w-px bg-line-strong" />
        <span className="font-semibold text-ink">58 mm</span>
      </div>
      {/* Typed preview */}
      <div className="flex items-center justify-center rounded-md border border-violet/45 bg-sheet px-2 py-1 font-mono text-[11px] font-bold tracking-wider text-violet">
        <span>{sample.slice(0, len)}</span>
        <span className="ml-0.5 inline-block h-3.5 w-0.5 bg-violet opacity-80" />
      </div>
    </div>
  );
}

function Step3Visual() {
  const [stamped, setStamped] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) return;
    const id = window.setInterval(() => {
      setStamped((prev) => !prev);
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="relative flex h-[76px] items-center justify-between overflow-hidden rounded-xl border border-line bg-[#faf8f4] px-3.5"
    >
      <div className="space-y-1.5">
        <div className="h-1.5 w-16 rounded-full bg-ink/25" />
        <div className="h-1.5 w-24 rounded-full bg-ink/15" />
        <div className="h-1.5 w-12 rounded-full bg-ink/15" />
      </div>
      <div
        className={`rounded border-2 border-violet px-2 py-1 font-mono text-[9px] font-bold tracking-wider text-violet uppercase transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          stamped
            ? "scale-100 -rotate-6 opacity-100"
            : "scale-125 -rotate-12 opacity-0"
        }`}
      >
        Request ready
      </div>
    </div>
  );
}

export function HowItWorksTimeline({ steps }: { steps: ProcessStepItem[] }) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) {
      queueMicrotask(() => setProgress(1));
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.88;
      const end = vh * 0.28;
      const raw = (start - rect.top) / Math.max(1, start - end);
      setProgress(Math.max(0, Math.min(1, raw)));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const visuals = [
    <Step1Visual key="v1" />,
    <Step2Visual key="v2" />,
    <Step3Visual key="v3" />,
  ];

  const stampMarkVisible = progress >= 0.86;

  return (
    <div ref={sectionRef} className="relative">
      {/* Desktop horizontal dashed scroll-drawn progress line ending in an ink stamp mark */}
      <div
        aria-hidden="true"
        className="mb-5 hidden items-center gap-3 px-6 md:flex"
      >
        <div className="relative h-4 flex-1">
          <svg
            viewBox="0 0 1000 16"
            preserveAspectRatio="none"
            className="h-4 w-full overflow-visible"
          >
            <line
              x1="0"
              y1="8"
              x2="1000"
              y2="8"
              stroke="#d6d8e0"
              strokeWidth="2"
              strokeDasharray="8 8"
            />
            <line
              x1="0"
              y1="8"
              x2="1000"
              y2="8"
              stroke="#2b4594"
              strokeWidth="2.5"
              strokeDasharray="8 8"
              style={{
                clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
              }}
            />
          </svg>
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded border-2 border-violet px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-violet uppercase transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            stampMarkVisible
              ? "scale-100 -rotate-3 opacity-100"
              : "scale-110 -rotate-6 opacity-25"
          }`}
        >
          Stamped Proof
        </span>
      </div>

      {/* Mobile vertical timeline wrapper */}
      <div className="relative pl-7 md:pl-0">
        {/* Vertical dashed scroll line on mobile */}
        <div
          aria-hidden="true"
          className="absolute top-2 bottom-4 left-2.5 w-0.5 md:hidden"
        >
          <div className="h-full w-full border-l-2 border-dashed border-line-strong" />
          <div
            className="absolute top-0 left-0 w-full origin-top border-l-2 border-dashed border-violet"
            style={{
              height: "100%",
              transform: `scaleY(${progress})`,
            }}
          />
          <span
            className={`absolute -bottom-2 -left-[9px] inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-violet bg-sheet font-mono text-[9px] font-bold text-violet transition-[opacity,transform] duration-300 ${
              stampMarkVisible ? "scale-100 opacity-100" : "scale-75 opacity-35"
            }`}
          >
            &#10003;
          </span>
        </div>

        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-0 md:overflow-hidden md:rounded-[20px] md:border md:border-line-strong md:bg-sheet">
          {steps.map((item, idx) => (
            <li
              key={item.code}
              className={`relative rounded-[18px] border border-line-strong bg-sheet md:rounded-none md:border-0 ${
                idx > 0
                  ? "md:border-l md:border-dashed md:border-line-strong"
                  : ""
              }`}
            >
              {/* Mobile timeline node dot */}
              <span
                aria-hidden="true"
                className="absolute top-6 -left-[25px] inline-block h-3.5 w-3.5 rounded-full border-2 border-violet bg-sheet md:hidden"
              />

              <Link
                href={item.href}
                className="group flex h-full flex-col justify-between p-6 transition-colors duration-200 hover:bg-[#faf8f4] sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex rounded-full bg-paper px-3 py-1 font-mono text-xs font-semibold text-ink">
                      Step {item.code}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-violet transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1">
                      {item.linkLabel} &rarr;
                    </span>
                  </div>

                  {/* Live step visual */}
                  <div className="mt-4">{visuals[idx]}</div>

                  <h3 className="font-editorial mt-5 text-2xl font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-base leading-relaxed text-ink-muted">
                    {item.detail}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
