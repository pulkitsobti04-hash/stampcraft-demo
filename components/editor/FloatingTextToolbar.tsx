"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Copy,
  Italic,
  Maximize2,
  Minus,
  Plus,
  Trash2,
  Underline,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  getFontById,
  getNearestSupportedWeight,
} from "@/lib/editor/fonts";
import {
  CurvedTextEditorObject,
  PT_TO_MM,
  TextEditorObject,
} from "@/lib/editor/types";
import { useEditorStore } from "@/lib/editor/useEditorStore";

interface FloatingTextToolbarProps {
  obj: TextEditorObject | CurvedTextEditorObject;
  stampRectPx: { left: number; top: number; width: number; height: number };
  viewportW: number;
  viewportH: number;
  isDragging: boolean;
}

const TOOLBAR_HEIGHT = 40;
const CLEARANCE_PX = 18;

export function FloatingTextToolbar({
  obj,
  stampRectPx,
  viewportW,
  viewportH,
  isDragging,
}: FloatingTextToolbarProps) {
  const doc = useEditorStore((s) => s.document);
  const updateObject = useEditorStore((s) => s.updateObject);
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);
  const requestFontPickerFocus = useEditorStore(
    (s) => s.requestFontPickerFocus
  );

  const barRef = useRef<HTMLDivElement | null>(null);
  const [barWidth, setBarWidth] = useState(420);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const w = el.getBoundingClientRect().width;
    if (w > 40) setBarWidth(w);
  }, [obj.type, obj.fontId]);

  if (isDragging) return null;

  const font = getFontById(obj.fontId);
  const hasBold = font.weights.some((w) => w >= 600);
  const isBold = obj.fontWeight >= 600;

  const toggleBold = () => {
    if (!hasBold) return;
    const nextW = isBold
      ? getNearestSupportedWeight(obj.fontId, 400)
      : getNearestSupportedWeight(obj.fontId, 700);
    updateObject(obj.id, { fontWeight: nextW });
  };

  const stepSize = (delta: number) => {
    const nextPt = Math.max(
      4,
      Math.min(72, Number((obj.fontSizePt + delta).toFixed(1)))
    );
    updateObject(obj.id, {
      fontSizePt: nextPt,
      ...(obj.type === "text"
        ? {
            height: Math.max(
              obj.height,
              Number((nextPt * PT_TO_MM * 1.35).toFixed(2))
            ),
          }
        : {}),
    });
  };

  const autoFitToStamp = () => {
    if (obj.type !== "text") return;
    const safeW = Math.max(8, doc.widthMm - 5);
    const charCount = Math.max(1, obj.text.trim().length);
    const targetFontMm = safeW / (charCount * 0.62);
    const targetPt = Math.max(
      6,
      Math.min(24, Number((targetFontMm / PT_TO_MM).toFixed(1)))
    );
    updateObject(obj.id, {
      x: Number(((doc.widthMm - safeW) / 2).toFixed(2)),
      width: Number(safeW.toFixed(2)),
      fontSizePt: targetPt,
      height: Number(Math.max(3.6, targetPt * PT_TO_MM * 1.35).toFixed(2)),
      scaleX: 1,
    });
  };

  // Place strictly OUTSIDE the stamp boundary (above if space allows, else flip below),
  // clamped within the canvas viewport so it never covers the stamp or rotate handle.
  const aboveTop = stampRectPx.top - TOOLBAR_HEIGHT - CLEARANCE_PX;
  const belowTop = stampRectPx.top + stampRectPx.height + CLEARANCE_PX;
  let finalTop: number;
  if (aboveTop >= 8) {
    finalTop = aboveTop;
  } else if (belowTop + TOOLBAR_HEIGHT <= viewportH - 8) {
    finalTop = belowTop;
  } else {
    // Tight viewport: pick whichever side has more clearance outside the stamp
    const spaceAbove = stampRectPx.top;
    const spaceBelow = viewportH - (stampRectPx.top + stampRectPx.height);
    finalTop =
      spaceBelow >= spaceAbove
        ? Math.max(8, viewportH - TOOLBAR_HEIGHT - 8)
        : 8;
  }

  const desiredCenterX = stampRectPx.left + stampRectPx.width / 2;
  const halfW = Math.min(barWidth / 2, Math.max(80, viewportW / 2 - 8));
  const clampedCenterX = Math.max(
    halfW + 8,
    Math.min(viewportW - halfW - 8, desiredCenterX)
  );

  return (
    <div
      ref={barRef}
      role="toolbar"
      aria-label="Quick text formatting"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        left: `${Math.round(clampedCenterX)}px`,
        top: `${Math.round(finalTop)}px`,
      }}
      className="pointer-events-auto absolute z-30 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-ink/20 bg-sheet px-2 py-1 shadow-lg md:inline-flex"
    >
      <button
        type="button"
        title="Open font picker"
        aria-label={`Change font (current: ${font.label})`}
        onClick={requestFontPickerFocus}
        style={{ fontFamily: font.cssFamily }}
        className="inline-flex h-7 max-w-[130px] items-center gap-1 rounded-full px-2 text-xs font-semibold text-ink hover:bg-paper hover:text-violet"
      >
        <span className="truncate">{font.label}</span>
        <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
      </button>

      <span aria-hidden="true" className="h-4 w-px bg-line" />

      <button
        type="button"
        title="Decrease font size"
        aria-label="Decrease font size"
        onClick={() => stepSize(-0.5)}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink hover:bg-paper"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        data-testid="toolbar-font-size"
        className="min-w-[38px] text-center font-mono text-[11px] font-semibold text-ink"
      >
        {obj.fontSizePt}pt
      </span>
      <button
        type="button"
        title="Increase font size"
        aria-label="Increase font size"
        onClick={() => stepSize(0.5)}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink hover:bg-paper"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>

      <span aria-hidden="true" className="h-4 w-px bg-line" />

      <button
        type="button"
        title={hasBold ? "Bold" : "This font has one weight only"}
        aria-label="Bold"
        aria-pressed={isBold}
        disabled={!hasBold}
        onClick={toggleBold}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full disabled:opacity-30 ${
          isBold ? "bg-ink text-white" : "text-ink hover:bg-paper"
        }`}
      >
        <Bold className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        title={font.hasItalic ? "Italic" : "No italic weight in this font"}
        aria-label="Italic"
        aria-pressed={obj.italic}
        disabled={!font.hasItalic}
        onClick={() => updateObject(obj.id, { italic: !obj.italic })}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full disabled:opacity-30 ${
          obj.italic ? "bg-ink text-white" : "text-ink hover:bg-paper"
        }`}
      >
        <Italic className="h-3.5 w-3.5" />
      </button>

      {obj.type === "text" && (
        <>
          <button
            type="button"
            title="Underline"
            aria-label="Underline"
            aria-pressed={obj.underline}
            onClick={() => updateObject(obj.id, { underline: !obj.underline })}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
              obj.underline ? "bg-ink text-white" : "text-ink hover:bg-paper"
            }`}
          >
            <Underline className="h-3.5 w-3.5" />
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-line" />

          {(
            [
              { v: "left", icon: AlignLeft, label: "Align left" },
              { v: "center", icon: AlignCenter, label: "Align centre" },
              { v: "right", icon: AlignRight, label: "Align right" },
            ] as const
          ).map(({ v, icon: Icon, label }) => (
            <button
              key={v}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={obj.align === v}
              onClick={() => updateObject(obj.id, { align: v })}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                obj.align === v
                  ? "bg-ink text-white"
                  : "text-ink hover:bg-paper"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}

          <button
            type="button"
            title="Auto-fit to stamp width"
            aria-label="Auto-fit to stamp width"
            onClick={autoFitToStamp}
            className="inline-flex h-7 items-center gap-1 rounded-full px-2 font-mono text-[10px] font-semibold text-violet hover:bg-paper"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Fit</span>
          </button>
        </>
      )}

      <span aria-hidden="true" className="h-4 w-px bg-line" />

      <button
        type="button"
        title="Duplicate (Ctrl+D)"
        aria-label="Duplicate"
        onClick={duplicateSelected}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink hover:bg-paper"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Delete"
        aria-label="Delete"
        onClick={deleteSelected}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-red-text hover:bg-red-50"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
