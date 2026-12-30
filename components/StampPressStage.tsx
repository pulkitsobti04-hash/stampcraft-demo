"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CropMarks } from "@/components/DeskMarks";
import { StampPreview } from "@/components/StampPreview";
import { formatLocalTodayStampDate } from "@/lib/editor/stampDefaults";
import { playUniqueStampSound } from "@/lib/stampAudio";
import { INK_COLORS, StampDesign, formatDimensions } from "@/lib/stampTypes";

type PaperStockId = "white" | "cream" | "kraft";

const PAPER_STOCKS: {
  id: PaperStockId;
  label: string;
  bgClass: string;
}[] = [
  { id: "white", label: "White", bgClass: "bg-sheet" },
  { id: "cream", label: "Cream", bgClass: "bg-[#F5EFE2]" },
  { id: "kraft", label: "Kraft", bgClass: "bg-[#E2CBA8]" },
];

const emptySubscribe = () => () => {};
let cachedTodayStr: string | null = null;
function getTodayClientSnapshot(): string {
  if (!cachedTodayStr) {
    cachedTodayStr = formatLocalTodayStampDate();
  }
  return cachedTodayStr;
}

export interface StampedPrint {
  id: string;
  design: StampDesign;
  bandText?: string;
  xPx: number;
  yPx: number;
  widthPx: number;
  heightPx: number;
  angleDeg: number;
  inkOpacity: number;
}

const MAX_PRINTS = 6;
const HEADER_SAFE_TOP_PX = 34;
const SHEET_EDGE_PAD_PX = 14;

/** Computes accurate physical print size in px for the sheet so every stamp shows true relative mm size and fits fully inside. */
function computePrintBoxPx(
  design: StampDesign,
  sheetW: number,
  sheetH: number
): { widthPx: number; heightPx: number } {
  const usableW = Math.max(120, sheetW - SHEET_EDGE_PAD_PX * 2);
  const usableH = Math.max(
    100,
    sheetH - HEADER_SAFE_TOP_PX - SHEET_EDGE_PAD_PX
  );
  // Target a realistic ~145 x 95 mm desk sheet scale, bounded so even large stamps fit with room to stamp
  const basePxPerMm = Math.min(sheetW / 145, sheetH / 98);
  const maxFitPxPerMm = Math.min(
    (usableW * 0.72) / Math.max(10, design.widthMm),
    (usableH * 0.72) / Math.max(10, design.heightMm)
  );
  const minReadablePxPerMm = Math.min(
    (usableW * 0.55) / Math.max(10, design.widthMm),
    (usableH * 0.55) / Math.max(10, design.heightMm)
  );
  const pxPerMm = Math.max(
    Math.min(basePxPerMm, maxFitPxPerMm),
    Math.min(minReadablePxPerMm, 2.4)
  );
  return {
    widthPx: Math.round(design.widthMm * pxPerMm),
    heightPx: Math.round(design.heightMm * pxPerMm),
  };
}

/** Returns exact rotated half-extents so a stamped impression NEVER clips past any sheet edge. */
function rotatedHalfExtents(w: number, h: number, angleDeg: number) {
  const rad = (Math.abs(angleDeg) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    halfW: (w * cos + h * sin) / 2,
    halfH: (w * sin + h * cos) / 2,
  };
}

function clampCenterToSheet(
  xPx: number,
  yPx: number,
  wPx: number,
  hPx: number,
  angleDeg: number,
  sheetW: number,
  sheetH: number
): { xPx: number; yPx: number } {
  const { halfW, halfH } = rotatedHalfExtents(wPx, hPx, angleDeg);
  const minX = SHEET_EDGE_PAD_PX + halfW;
  const maxX = Math.max(minX, sheetW - SHEET_EDGE_PAD_PX - halfW);
  const minY = HEADER_SAFE_TOP_PX + halfH;
  const maxY = Math.max(minY, sheetH - SHEET_EDGE_PAD_PX - halfH);
  return {
    xPx: Number(Math.max(minX, Math.min(maxX, xPx)).toFixed(1)),
    yPx: Number(Math.max(minY, Math.min(maxY, yPx)).toFixed(1)),
  };
}

/** Picks a non-overlapping free spot on the sheet first; only overlaps once free space is full. */
function pickSmartFreeSpot(
  existing: StampedPrint[],
  wPx: number,
  hPx: number,
  angleDeg: number,
  sheetW: number,
  sheetH: number,
  attemptIndex: number
): { xPx: number; yPx: number } {
  const { halfW, halfH } = rotatedHalfExtents(wPx, hPx, angleDeg);
  const minX = SHEET_EDGE_PAD_PX + halfW;
  const maxX = Math.max(minX, sheetW - SHEET_EDGE_PAD_PX - halfW);
  const minY = HEADER_SAFE_TOP_PX + halfH;
  const maxY = Math.max(minY, sheetH - SHEET_EDGE_PAD_PX - halfH);
  const spanX = maxX - minX;
  const spanY = maxY - minY;

  if (existing.length === 0) {
    return {
      xPx: Number((minX + spanX * 0.5).toFixed(1)),
      yPx: Number((minY + spanY * 0.5).toFixed(1)),
    };
  }

  // Build candidate grid inside the guaranteed-safe interior
  const candidates: { x: number; y: number }[] = [];
  const cols = 5;
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const fx = c / (cols - 1);
      const fy = r / (rows - 1);
      candidates.push({
        x: minX + spanX * fx,
        y: minY + spanY * fy,
      });
    }
  }
  // Rotate starting preference slightly with each stamp so sequential prints feel natural
  const offset = (attemptIndex * 3) % candidates.length;
  const ordered = [
    ...candidates.slice(offset),
    ...candidates.slice(0, offset),
  ];

  const pad = 6;
  const calcOverlapArea = (cx: number, cy: number): number => {
    let totalOverlap = 0;
    const ax0 = cx - halfW - pad;
    const ax1 = cx + halfW + pad;
    const ay0 = cy - halfH - pad;
    const ay1 = cy + halfH + pad;
    for (const p of existing) {
      const ph = rotatedHalfExtents(p.widthPx, p.heightPx, p.angleDeg);
      const bx0 = p.xPx - ph.halfW;
      const bx1 = p.xPx + ph.halfW;
      const by0 = p.yPx - ph.halfH;
      const by1 = p.yPx + ph.halfH;
      const ox = Math.max(0, Math.min(ax1, bx1) - Math.max(ax0, bx0));
      const oy = Math.max(0, Math.min(ay1, by1) - Math.max(ay0, by0));
      totalOverlap += ox * oy;
    }
    return totalOverlap;
  };

  const minCenterDist = (cx: number, cy: number): number =>
    Math.min(...existing.map((p) => Math.hypot(cx - p.xPx, cy - p.yPx)));

  // 1. Prefer strictly non-overlapping candidates, maximizing spacing from existing prints
  let bestFree: { x: number; y: number; dist: number } | null = null;
  for (const cand of ordered) {
    if (calcOverlapArea(cand.x, cand.y) === 0) {
      const dist = minCenterDist(cand.x, cand.y);
      if (!bestFree || dist > bestFree.dist) {
        bestFree = { x: cand.x, y: cand.y, dist };
      }
    }
  }
  if (bestFree) {
    return {
      xPx: Number(bestFree.x.toFixed(1)),
      yPx: Number(bestFree.y.toFixed(1)),
    };
  }

  // 2. Sheet is full: pick candidate with least overlap
  let bestFallback = { x: ordered[0].x, y: ordered[0].y, area: Infinity };
  for (const cand of ordered) {
    const area = calcOverlapArea(cand.x, cand.y);
    if (area < bestFallback.area) {
      bestFallback = { x: cand.x, y: cand.y, area };
    }
  }
  return {
    xPx: Number(bestFallback.x.toFixed(1)),
    yPx: Number(bestFallback.y.toFixed(1)),
  };
}

interface StampPressStageProps {
  design: StampDesign;
  initialPrinted?: boolean;
  compact?: boolean;
  onPressExternalRef?: React.MutableRefObject<(() => void) | null>;
  showControls?: boolean;
  showPrimaryStampButton?: boolean;
  bandText?: string;
  onBandTextChange?: (next: string) => void;
}

export function StampPressStage({
  design,
  initialPrinted = true,
  compact = false,
  onPressExternalRef,
  showControls = true,
  showPrimaryStampButton = true,
  bandText,
  onBandTextChange,
}: StampPressStageProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [sheetSize, setSheetSize] = useState({ w: 540, h: compact ? 300 : 360 });
  const [localBandText, setLocalBandText] = useState<string>("");
  const clientTodayDate = useSyncExternalStore(
    emptySubscribe,
    getTodayClientSnapshot,
    () => ""
  );
  const isDateStamp = design.stampType === "date-stamp";
  const isCounterStamp = design.stampType === "numbering-stamp";

  const effectiveBandText = useMemo(() => {
    if (isDateStamp) {
      return bandText?.trim() || localBandText.trim() || clientTodayDate;
    }
    if (isCounterStamp) {
      return bandText?.trim() || localBandText.trim() || "001248";
    }
    return undefined;
  }, [isDateStamp, isCounterStamp, bandText, localBandText, clientTodayDate]);

  // Track real pixel size of the paper sheet so prints stay strictly inside bounds at every viewport
  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setSheetSize({
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stampIdentityKey = `${design.editionId ?? ""}|${design.stampType}|${design.shape}|${design.widthMm}x${design.heightMm}`;

  const [printState, setPrintState] = useState<{
    identityKey: string;
    items: StampedPrint[];
  }>(() => {
    if (!initialPrinted) return { identityKey: stampIdentityKey, items: [] };
    const box = computePrintBoxPx(design, 540, compact ? 300 : 360);
    const pos = clampCenterToSheet(
      270,
      compact ? 160 : 190,
      box.widthPx,
      box.heightPx,
      -1.2,
      540,
      compact ? 300 : 360
    );
    return {
      identityKey: stampIdentityKey,
      items: [
        {
          id: "initial-print",
          design,
          bandText:
            design.stampType === "date-stamp"
              ? bandText?.trim() || undefined
              : design.stampType === "numbering-stamp"
                ? bandText?.trim() || "001248"
                : undefined,
          xPx: pos.xPx,
          yPx: pos.yPx,
          widthPx: box.widthPx,
          heightPx: box.heightPx,
          angleDeg: -1.2,
          inkOpacity: design.stampType === "embosser" ? 1 : 0.94,
        },
      ],
    };
  });

  // Automatically clear old prints whenever stamp, size, or shape changes,
  // and clamp every full print strictly inside the current sheet bounds.
  const prints = useMemo(() => {
    if (printState.identityKey !== stampIdentityKey) return [];
    return printState.items.map((p) => {
      const box = computePrintBoxPx(p.design, sheetSize.w, sheetSize.h);
      const clamped = clampCenterToSheet(
        p.xPx,
        p.yPx,
        box.widthPx,
        box.heightPx,
        p.angleDeg,
        sheetSize.w,
        sheetSize.h
      );
      return {
        ...p,
        widthPx: box.widthPx,
        heightPx: box.heightPx,
        xPx: clamped.xPx,
        yPx: clamped.yPx,
      };
    });
  }, [printState, stampIdentityKey, sheetSize.w, sheetSize.h]);

  const [activePress, setActivePress] = useState<{
    key: number;
    identityKey: string;
    xPx: number;
    yPx: number;
    inkHex: string;
  } | null>(null);
  const visibleActivePress =
    activePress && activePress.identityKey === stampIdentityKey
      ? activePress
      : null;
  const [paperStock, setPaperStock] = useState<PaperStockId>("white");
  const activePaper =
    PAPER_STOCKS.find((s) => s.id === paperStock) ?? PAPER_STOCKS[0];

  const countRef = useRef(initialPrinted ? 1 : 0);
  const pressTimersRef = useRef<number[]>([]);

  const clearTimers = () => {
    pressTimersRef.current.forEach((id) => window.clearTimeout(id));
    pressTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  const triggerStampAt = useCallback(
    (customXPx?: number, customYPx?: number) => {
      clearTimers();
      countRef.current += 1;

      const angleDeg = Number(((Math.random() - 0.5) * 5.2).toFixed(1));
      const isEmboss = design.stampType === "embosser";
      const inkOpacity = isEmboss
        ? 1
        : Number((0.82 + Math.random() * 0.16).toFixed(2));
      const box = computePrintBoxPx(design, sheetSize.w, sheetSize.h);

      const snapshotDesign: StampDesign = {
        ...design,
        lines: design.lines.map((l) => ({ ...l })),
        logo: design.logo ? { ...design.logo } : null,
        ...(design.editorDoc
          ? { editorDoc: structuredClone(design.editorDoc) }
          : {}),
      };

      const targetPos =
        customXPx !== undefined && customYPx !== undefined
          ? clampCenterToSheet(
              customXPx,
              customYPx,
              box.widthPx,
              box.heightPx,
              angleDeg,
              sheetSize.w,
              sheetSize.h
            )
          : pickSmartFreeSpot(
              prints,
              box.widthPx,
              box.heightPx,
              angleDeg,
              sheetSize.w,
              sheetSize.h,
              countRef.current
            );

      const newPrint: StampedPrint = {
        id: `print-${Date.now()}-${countRef.current}`,
        design: snapshotDesign,
        bandText: effectiveBandText,
        xPx: targetPos.xPx,
        yPx: targetPos.yPx,
        widthPx: box.widthPx,
        heightPx: box.heightPx,
        angleDeg,
        inkOpacity,
      };

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const appendPrint = () => {
        setPrintState((prev) => {
          const baseItems =
            prev.identityKey === stampIdentityKey ? prev.items : [];
          return {
            identityKey: stampIdentityKey,
            items: [...baseItems.slice(-(MAX_PRINTS - 1)), newPrint],
          };
        });
      };

      // Play unique bass-rich stamp sound immediately with zero delay on click/press
      playUniqueStampSound(design.editionId, design.stampType);

      if (reducedMotion) {
        appendPrint();
        return;
      }

      const pressKey = Date.now();
      setActivePress({
        key: pressKey,
        identityKey: stampIdentityKey,
        xPx: targetPos.xPx,
        yPx: targetPos.yPx,
        inkHex: isEmboss ? "#b89b6a" : INK_COLORS[design.inkColor].hex,
      });

      const inkTimer = window.setTimeout(() => {
        appendPrint();
      }, 95);

      const endTimer = window.setTimeout(() => {
        setActivePress((curr) => (curr?.key === pressKey ? null : curr));
      }, 420);

      pressTimersRef.current = [inkTimer, endTimer];
    },
    [
      design,
      effectiveBandText,
      prints,
      sheetSize.h,
      sheetSize.w,
      stampIdentityKey,
    ]
  );

  const triggerStamp = useCallback(() => {
    triggerStampAt();
  }, [triggerStampAt]);

  useEffect(() => {
    if (!onPressExternalRef) return;
    onPressExternalRef.current = triggerStamp;
    return () => {
      onPressExternalRef.current = null;
    };
  }, [onPressExternalRef, triggerStamp]);

  const handleSheetClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPx = e.clientX - rect.left;
    const yPx = e.clientY - rect.top;
    triggerStampAt(xPx, yPx);
  };

  const handleClear = () => {
    clearTimers();
    setActivePress(null);
    setPrintState({ identityKey: stampIdentityKey, items: [] });
    countRef.current = 0;
  };

  const updateBand = (val: string) => {
    setLocalBandText(val);
    onBandTextChange?.(val);
  };

  const incrementCounter = () => {
    const cur = (effectiveBandText || "001248").replace(/\D/g, "") || "1248";
    const width = Math.max(6, cur.length);
    const next = String((parseInt(cur, 10) || 0) + 1).padStart(width, "0");
    updateBand(next);
  };

  const dimLabel =
    design.shape === "round"
      ? `${design.widthMm} mm round`
      : formatDimensions(design);

  return (
    <div className="flex flex-col">
      {/* Click-anywhere studio paper sheet (no editor guides, no yellow band box, no hint inside paper) */}
      <div
        ref={sheetRef}
        data-testid="test-press-sheet"
        role="button"
        tabIndex={0}
        aria-label={`Test paper sheet (${dimLabel}). Click or press Enter to stamp your design here.`}
        onClick={handleSheetClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerStamp();
          }
        }}
        className={`relative cursor-crosshair overflow-hidden rounded-[6px] border border-line-strong transition-colors duration-200 ${activePaper.bgClass} ${
          compact ? "h-[260px] sm:h-[330px]" : "h-[320px] sm:h-[390px]"
        }`}
      >
        <CropMarks />

        <div className="pointer-events-none absolute top-3 left-4 z-10 flex items-center gap-2 font-mono text-[11px] text-ink-muted">
          <span>Sheet 01</span>
          <span>·</span>
          <span data-testid="test-press-mm-label">{dimLabel}</span>
        </div>
        <div className="pointer-events-none absolute top-3 right-4 z-10 font-mono text-[11px] text-ink-muted">
          {prints.length}/{MAX_PRINTS} prints
        </div>

        {prints.length === 0 && !visibleActivePress && (
          <div className="flex h-full items-center justify-center px-6 text-center">
            <p className="font-mono text-xs text-ink-muted">
              Blank test sheet ready for {dimLabel}.
            </p>
          </div>
        )}

        {prints.map((p) => (
          <div
            key={p.id}
            data-testid="stamped-print-item"
            className="pointer-events-none absolute"
            style={{
              left: `${p.xPx}px`,
              top: `${p.yPx}px`,
              width: `${p.widthPx}px`,
              height: `${p.heightPx}px`,
              transform: `translate(-50%, -50%) rotate(${p.angleDeg}deg)`,
              opacity: p.inkOpacity,
            }}
          >
            <div className="animate-print-appear h-full w-full">
              <StampPreview
                design={p.design}
                bandTextOverride={p.bandText ?? effectiveBandText}
                showGuideWhenNoBorder={false}
                roughInk={p.design.stampType !== "embosser"}
                embossed={p.design.stampType === "embosser"}
                className="h-full w-full"
              />
            </div>
          </div>
        ))}

        {visibleActivePress && (
          <div
            key={visibleActivePress.key}
            aria-hidden="true"
            className="animate-stamp-press pointer-events-none absolute z-20 w-[124px] sm:w-[144px]"
            style={{
              left: `${visibleActivePress.xPx}px`,
              top: `${visibleActivePress.yPx}px`,
            }}
          >
            <svg
              viewBox="0 0 160 124"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-auto w-full"
            >
              <path
                d="M65 20 C65 9 95 9 95 20 C95 31 89 39 87 54 L73 54 C71 39 65 31 65 20 Z"
                fill="#DFC49C"
                stroke="#16161D"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <rect
                x="67"
                y="54"
                width="26"
                height="8"
                rx="2"
                fill="#D4D8E1"
                stroke="#16161D"
                strokeWidth="2"
              />
              <path
                d="M26 80 L40 62 H120 L134 80 Z"
                fill="#FFFFFF"
                stroke="#16161D"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <rect
                x="18"
                y="80"
                width="124"
                height="18"
                rx="3"
                fill="#ECEEF1"
                stroke="#16161D"
                strokeWidth="2.2"
              />
              <rect
                x="24"
                y="98"
                width="112"
                height="11"
                rx="2"
                fill={visibleActivePress.inkHex}
                stroke="#16161D"
                strokeWidth="2"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Hint placed cleanly OUTSIDE the paper sheet */}
      <p
        data-testid="test-press-outside-hint"
        className="mt-2 text-center font-mono text-[11px] text-ink-muted"
      >
        Click anywhere on the sheet above to stamp, or press &ldquo;
        {design.stampType === "embosser" ? "Emboss paper" : "Stamp it"}&rdquo;
        to use free space first.
      </p>

      {/* Adjustable live date / 6-digit number band control for Amber Dater & Violet Counter */}
      {(isDateStamp || isCounterStamp) && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-line-strong bg-sheet px-3 py-2">
          <label className="flex flex-1 items-center gap-2 font-mono text-[11px] text-ink">
            <span className="shrink-0 font-semibold uppercase">
              {isDateStamp ? "Date band:" : "Number band:"}
            </span>
            <input
              type="text"
              value={effectiveBandText ?? ""}
              onChange={(e) => updateBand(e.target.value)}
              aria-label={isDateStamp ? "Adjustable stamp date" : "Adjustable 6-digit number"}
              className="w-36 rounded border border-ink/25 bg-paper/40 px-2 py-1 font-mono text-xs font-bold text-ink uppercase focus:border-violet focus:bg-white focus:outline-none"
            />
          </label>
          {isDateStamp ? (
            <button
              type="button"
              onClick={() => updateBand(formatLocalTodayStampDate())}
              className="rounded border border-ink/20 bg-paper px-2.5 py-1 font-mono text-[10px] font-semibold text-ink hover:border-violet"
            >
              Today
            </button>
          ) : (
            <button
              type="button"
              onClick={incrementCounter}
              className="rounded border border-ink/20 bg-paper px-2.5 py-1 font-mono text-[10px] font-semibold text-ink hover:border-violet"
            >
              Next (+1)
            </button>
          )}
        </div>
      )}

      {showControls && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {showPrimaryStampButton && (
              <button
                type="button"
                onClick={triggerStamp}
                className="desk-btn inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-violet px-4 py-2 text-sm font-semibold text-white hover:bg-violet-hover"
              >
                {design.stampType === "embosser" ? "Emboss paper" : "Stamp it"}
              </button>
            )}
            <button
              type="button"
              onClick={handleClear}
              disabled={prints.length === 0}
              className="desk-btn inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-line-strong bg-sheet px-3.5 py-2 text-sm font-medium text-ink hover:bg-paper disabled:cursor-not-allowed disabled:opacity-45"
            >
              Clear sheet
            </button>
          </div>

          <button
            type="button"
            data-testid="paper-stock-toggle"
            onClick={() => {
              const idx = PAPER_STOCKS.findIndex((s) => s.id === paperStock);
              setPaperStock(PAPER_STOCKS[(idx + 1) % PAPER_STOCKS.length].id);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-line-strong bg-sheet px-3 py-2 font-mono text-xs font-medium text-ink transition-colors hover:bg-paper"
          >
            <span>Paper: {activePaper.label}</span>
          </button>
        </div>
      )}
    </div>
  );
}
