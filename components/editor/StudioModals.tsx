"use client";

import {
  AlertTriangle,
  CreditCard,
  Download,
  FileCode2,
  FileImage,
  FileJson,
  FileText,
  FolderOpen,
  Keyboard,
  Share2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  BANK_CARD_HEIGHT_MM,
  BANK_CARD_WIDTH_MM,
  DEFAULT_CSS_PX_PER_MM,
  pxPerMmFromBankCardWidthPx,
} from "@/lib/editor/scale";
import { useEditorStore } from "@/lib/editor/useEditorStore";
import { FontOutlineError } from "@/lib/editor/vectorOutline";

/** Accessible dialog focus trap: traps Tab / Shift+Tab, closes on Escape, restores focus on close. */
function useDialogFocusTrap(
  open: boolean,
  containerRef: React.RefObject<HTMLDivElement | null>,
  onClose: () => void
) {
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const container = containerRef.current;

    const getFocusable = (): HTMLElement[] => {
      if (!container) return [];
      return Array.from(
        container.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.classList.contains("sr-only"));
    };

    const focusables = getFocusable();
    (focusables[0] ?? container)?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const list = getFocusable();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !container?.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !container?.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open, containerRef, onClose]);
}

/* ============================================================================
 * 1. EXPORT & PROJECT FILE MODAL (True HarfBuzz Vector Outlining)
 * ========================================================================== */
interface ExportModalProps {
  open: boolean;
  onClose: () => void;
}

export function ExportModal({ open, onClose }: ExportModalProps) {
  const doc = useEditorStore((s) => s.document);
  const bandDateText = useEditorStore((s) => s.bandDateText);
  const bandCounterText = useEditorStore((s) => s.bandCounterText);
  const loadDocumentFromFile = useEditorStore((s) => s.loadDocumentFromFile);
  const liveBandText =
    doc.stampType === "date-stamp"
      ? bandDateText || undefined
      : doc.stampType === "numbering-stamp"
        ? bandCounterText || undefined
        : undefined;

  const [dpi, setDpi] = useState<300 | 600 | 1200>(600);
  const [transparent, setTransparent] = useState(true);
  const [mirrored, setMirrored] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(open, dialogRef, onClose);

  if (!open) return null;

  const estPxW = Math.round((doc.widthMm / 25.4) * dpi);
  const estPxH = Math.round((doc.heightMm / 25.4) * dpi);

  const runExport = async (kind: "png" | "svg" | "pdf" | "share") => {
    setBusy(kind);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const {
        exportStampPdf,
        exportStampPng,
        exportStampSvg,
        renderStampToCanvas,
      } = await import("@/lib/editor/exportEngine");
      if (kind === "png") {
        const res = await exportStampPng(doc, {
          dpi,
          transparent,
          mirrored,
          bandText: liveBandText,
        });
        setStatusMsg(
          `Downloaded PNG (${res.widthPx} × ${res.heightPx} px at ${dpi} DPI, outlined fonts).`
        );
      } else if (kind === "svg") {
        const res = await exportStampSvg(doc, {
          mirrored,
          transparent,
          bandText: liveBandText,
        });
        setStatusMsg(
          `Downloaded vector SVG (${doc.widthMm} × ${doc.heightMm} mm, ${res.pathCount} vector paths, HarfBuzz-outlined text).`
        );
      } else if (kind === "pdf") {
        const res = await exportStampPdf(doc, {
          mirrored,
          bandText: liveBandText,
        });
        setStatusMsg(
          `Downloaded 1:1 mm vector PDF (${doc.widthMm} × ${doc.heightMm} mm, ${res.pathCount} vector paths + crop marks).`
        );
      } else if (kind === "share") {
        const canvas = await renderStampToCanvas(doc, {
          dpi: 300,
          transparent: false,
          mirrored: false,
          bandText: liveBandText,
        });
        const blob = await new Promise<Blob | null>((r) =>
          canvas.toBlob((b) => r(b), "image/png")
        );
        const summary = `StampCraft Demo proof · ${doc.designName} (${doc.widthMm} × ${doc.heightMm} mm)`;
        if (blob && typeof navigator !== "undefined" && "share" in navigator) {
          const file = new File([blob], "stampcraft-proof.png", {
            type: "image/png",
          });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              title: "StampCraft Proof",
              text: summary,
              files: [file],
            });
            setStatusMsg("Shared proof image.");
            return;
          }
        }
        window.open(
          `https://wa.me/?text=${encodeURIComponent(summary)}`,
          "_blank",
          "noopener,noreferrer"
        );
        setStatusMsg("Opened WhatsApp share with stamp summary.");
      }
    } catch (err) {
      if (err instanceof FontOutlineError) {
        setErrorMsg(
          `Could not outline font "${err.fontLabel}". Check your connection or choose another font — we never silently substitute a fallback font or embed a raster PNG.`
        );
      } else {
        setErrorMsg(
          "Export could not finish. Please check your design and try again."
        );
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export and save stamp design"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg rounded-md border-2 border-ink bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-ink/10 pb-3">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-violet" />
            <h2 className="text-base font-bold text-ink">
              Export &amp; project file
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close export modal"
            onClick={onClose}
            className="rounded p-1.5 text-ink/60 hover:bg-ink/8 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Physical readout */}
          <div className="flex items-center justify-between rounded bg-ink/[0.03] px-3 py-2 font-mono text-xs text-ink">
            <span>
              Physical size:{" "}
              <strong>
                {doc.widthMm} × {doc.heightMm} mm
              </strong>
            </span>
            <span className="text-ink/65">
              {estPxW} × {estPxH} px
            </span>
          </div>

          <p className="text-[11px] leading-relaxed text-ink/70">
            All text (including curved arcs and Hindi Devanagari) is shaped with
            HarfBuzz and converted to true vector glyph outlines so PNG, SVG,
            and 1:1 mm PDF match the canvas exactly.
          </p>

          {/* DPI Selector */}
          <div>
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
              PNG resolution
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {([300, 600, 1200] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setDpi(val)}
                  className={`rounded border py-2 font-mono text-xs font-semibold ${
                    dpi === val
                      ? "border-violet bg-violet text-white"
                      : "border-ink/20 text-ink hover:border-violet"
                  }`}
                >
                  {val} DPI
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center justify-between rounded border border-ink/15 px-3 py-2 text-xs">
              <span>Transparent background (PNG &amp; SVG)</span>
              <input
                type="checkbox"
                checked={transparent}
                onChange={(e) => setTransparent(e.target.checked)}
                className="h-4 w-4 accent-violet"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded border border-ink/15 px-3 py-2 text-xs">
              <div>
                <span className="font-medium text-ink">
                  Mirrored output for die making
                </span>
                <p className="text-[10px] text-ink/55">
                  Horizontally flips artwork for laser engraving / polymer die
                  exposure
                </p>
              </div>
              <input
                type="checkbox"
                checked={mirrored}
                onChange={(e) => setMirrored(e.target.checked)}
                className="h-4 w-4 accent-violet"
              />
            </label>
          </div>

          {/* Primary Export Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void runExport("png")}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded bg-violet px-3 py-2.5 text-xs font-semibold text-white hover:bg-violet/90 disabled:opacity-50"
            >
              <FileImage className="h-4 w-4" />
              {busy === "png" ? "Outlining…" : `PNG (${dpi})`}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void runExport("svg")}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded border-2 border-ink bg-white px-3 py-2.5 text-xs font-semibold text-ink hover:bg-ink/5 disabled:opacity-50"
            >
              <FileCode2 className="h-4 w-4" />
              {busy === "svg" ? "Outlining…" : "SVG vector"}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void runExport("pdf")}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded border-2 border-ink bg-white px-3 py-2.5 text-xs font-semibold text-ink hover:bg-ink/5 disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              {busy === "pdf" ? "Outlining…" : "PDF (1:1 mm)"}
            </button>
          </div>

          {/* Secondary: Share & Save/Reopen JSON */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  const { exportDesignJsonFile } = await import(
                    "@/lib/editor/exportEngine"
                  );
                  exportDesignJsonFile(doc);
                  setStatusMsg("Saved editable .stampcraft.json project file.");
                }}
                className="flex min-h-[44px] items-center gap-1.5 rounded border border-ink/20 px-3 py-1.5 text-xs font-medium text-ink hover:border-violet"
              >
                <FileJson className="h-3.5 w-3.5" /> Save file
              </button>
              <input
                ref={jsonInputRef}
                type="file"
                accept=".json,.stampcraft.json,application/json"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setStatusMsg(null);
                  setErrorMsg(null);
                  const { MAX_DESIGN_JSON_BYTES, parseAndValidateDesignJson } =
                    await import("@/lib/security/designSchema");
                  if (file.size > MAX_DESIGN_JSON_BYTES) {
                    setErrorMsg("Design file is too large (maximum 4 MB).");
                    return;
                  }
                  try {
                    const txt = await file.text();
                    const res = parseAndValidateDesignJson(txt);
                    if (res.ok) {
                      loadDocumentFromFile(res.document);
                      setStatusMsg(`Reopened "${res.document.designName}".`);
                    } else {
                      setErrorMsg(res.error);
                    }
                  } catch {
                    setErrorMsg("Could not read the selected design file.");
                  }
                }}
              />
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="flex min-h-[44px] items-center gap-1.5 rounded border border-ink/20 px-3 py-1.5 text-xs font-medium text-ink hover:border-violet"
              >
                <FolderOpen className="h-3.5 w-3.5" /> Reopen file
              </button>
            </div>
            <button
              type="button"
              onClick={() => void runExport("share")}
              className="flex items-center gap-1.5 rounded border border-emerald-700/30 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <Share2 className="h-3.5 w-3.5" /> WhatsApp / Share
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded border border-red-ink/40 bg-red-ink/10 px-3 py-2 text-xs font-medium text-red-ink"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusMsg && (
            <p
              role="status"
              className="rounded bg-violet/10 px-3 py-2 text-xs font-medium text-violet"
            >
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. BANK CARD SCREEN CALIBRATION MODAL (85.6 × 54 mm)
 * ========================================================================== */
interface CalibrationModalProps {
  open: boolean;
  onClose: () => void;
}

export function CalibrationModal({ open, onClose }: CalibrationModalProps) {
  const calibratedPxPerMm = useEditorStore((s) => s.calibratedPxPerMm);
  const setCalibratedPxPerMm = useEditorStore((s) => s.setCalibratedPxPerMm);
  const setZoom = useEditorStore((s) => s.setZoom);

  const [cardWidthPx, setCardWidthPx] = useState(() =>
    Math.round(BANK_CARD_WIDTH_MM * calibratedPxPerMm)
  );
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(open, dialogRef, onClose);

  if (!open) return null;

  const cardHeightPx = Math.round(
    (cardWidthPx / BANK_CARD_WIDTH_MM) * BANK_CARD_HEIGHT_MM
  );
  const computedPxPerMm = pxPerMmFromBankCardWidthPx(cardWidthPx);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Calibrate screen actual size using a bank card"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-xl rounded-md border-2 border-ink bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-ink/10 pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-violet" />
            <h2 className="text-base font-bold text-ink">
              Actual-size screen calibration
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close calibration modal"
            onClick={onClose}
            className="rounded p-1.5 text-ink/60 hover:bg-ink/8 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-ink/75">
          Hold any standard debit/credit card ({BANK_CARD_WIDTH_MM} ×{" "}
          {BANK_CARD_HEIGHT_MM} mm) gently against your screen and slide until
          the outline matches your card&apos;s exact width.
        </p>

        {/* Bank card interactive frame */}
        <div className="mt-4 flex min-h-[220px] items-center justify-center overflow-x-auto rounded border border-ink/15 bg-[#F3F4F7] p-4">
          <div
            style={{ width: cardWidthPx, height: cardHeightPx }}
            className="relative flex shrink-0 flex-col justify-between rounded-xl border-2 border-violet bg-white p-4 shadow-md transition-[width,height] duration-75"
          >
            <div className="flex items-center justify-between">
              <div className="h-6 w-8 rounded border border-amber-500/60 bg-amber-200/70" />
              <span className="font-mono text-[10px] font-semibold text-violet">
                {BANK_CARD_WIDTH_MM} × {BANK_CARD_HEIGHT_MM} mm
              </span>
            </div>
            <div>
              <p className="font-mono text-xs tracking-widest text-ink/40">
                0000 0000 0000 0000
              </p>
              <p className="mt-1 font-mono text-[10px] text-ink/55">
                STANDARD ISO/IEC 7810 ID-1 CARD
              </p>
            </div>
          </div>
        </div>

        <label className="mt-4 block">
          <div className="flex items-center justify-between font-mono text-xs text-ink">
            <span>Card outline width</span>
            <span>
              {cardWidthPx} px ({computedPxPerMm.toFixed(2)} px/mm)
            </span>
          </div>
          <input
            type="range"
            min={200}
            max={520}
            step={1}
            value={cardWidthPx}
            onChange={(e) => setCardWidthPx(Number(e.target.value))}
            className="mt-2 w-full accent-violet"
          />
        </label>

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              const defW = Math.round(
                BANK_CARD_WIDTH_MM * DEFAULT_CSS_PX_PER_MM
              );
              setCardWidthPx(defW);
              setCalibratedPxPerMm(DEFAULT_CSS_PX_PER_MM);
            }}
            className="rounded border border-ink/20 px-3 py-2 text-xs font-medium text-ink hover:bg-ink/5"
          >
            Reset default (96 DPI)
          </button>
          <button
            type="button"
            onClick={() => {
              setCalibratedPxPerMm(computedPxPerMm);
              setZoom(100);
              onClose();
            }}
            className="rounded bg-violet px-4 py-2 text-xs font-semibold text-white hover:bg-violet/90"
          >
            Save &amp; view at 100% actual size
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. KEYBOARD SHORTCUTS MODAL
 * ========================================================================== */
const SHORTCUT_ROWS: [string, string][] = [
  ["Ctrl + Z", "Undo (1 drag or edit = 1 step)"],
  ["Ctrl + Shift + Z", "Redo"],
  ["Ctrl + C / Ctrl + V", "Copy & paste selected objects"],
  ["Ctrl + D", "Duplicate selected"],
  ["Ctrl + A", "Select all unlocked objects"],
  ["Ctrl + G", "Group selected objects"],
  ["Delete / Backspace", "Delete selected"],
  ["Escape", "Cancel edit / clear selection"],
  ["Arrow keys", "Nudge 0.1 mm"],
  ["Shift + Arrow keys", "Nudge 1.0 mm"],
  ["Corner handle drag", "Scale text font size proportionally"],
  ["Rotate handle", "Snaps every 15°"],
  ["Double-click text", "Edit directly on stamp"],
];

export function ShortcutsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(open, dialogRef, onClose);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-md border-2 border-ink bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-ink/10 pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-violet" />
            <h2 className="text-base font-bold text-ink">Keyboard shortcuts</h2>
          </div>
          <button
            type="button"
            aria-label="Close shortcuts panel"
            onClick={onClose}
            className="rounded p-1.5 text-ink/60 hover:bg-ink/8 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 divide-y divide-ink/10">
          {SHORTCUT_ROWS.map(([keys, desc]) => (
            <div
              key={keys}
              className="flex items-center justify-between gap-3 py-2 text-xs"
            >
              <span className="text-ink/80">{desc}</span>
              <kbd className="shrink-0 rounded border border-ink/20 bg-ink/[0.04] px-2 py-0.5 font-mono text-[10px] font-semibold text-ink">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
