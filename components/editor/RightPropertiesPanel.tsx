"use client";

import {
  AlertTriangle,
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Grid,
  Group,
  Italic,
  Lock,
  Magnet,
  Maximize2,
  Minus,
  Plus,
  Trash2,
  Underline,
  Ungroup,
  Unlock,
  Wrench,
} from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  areDocumentFontsLoaded,
  getFontById,
  getFontLoadRevision,
  getNearestSupportedWeight,
  loadFontsUsedInObjects,
  subscribeFontLoads,
} from "@/lib/editor/fonts";
import { processUploadedStampImage } from "@/lib/editor/imageProcessor";
import { resolveStampProfile } from "@/lib/editor/migration";
import { runPrintCheck } from "@/lib/editor/printLimits";
import {
  CurvedTextEditorObject,
  FrameStyle,
  ImageEditorObject,
  LineStyle,
  PT_TO_MM,
  TextCaseMode,
  TextEditorObject,
} from "@/lib/editor/types";
import { useEditorStore } from "@/lib/editor/useEditorStore";

const SIZE_PRESETS = [6, 8, 9, 10, 12, 14, 18];
const WEIGHT_NAMES: Record<number, string> = {
  400: "Regular (400)",
  500: "Medium (500)",
  600: "SemiBold (600)",
  700: "Bold (700)",
  800: "ExtraBold (800)",
  900: "Black (900)",
};

export function RightPropertiesPanel() {
  const doc = useEditorStore((s) => s.document);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const gridEnabled = useEditorStore((s) => s.gridEnabled);
  const gridSnapEnabled = useEditorStore((s) => s.gridSnapEnabled);
  const smartSnapEnabled = useEditorStore((s) => s.smartSnapEnabled);

  const selectIds = useEditorStore((s) => s.selectIds);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const updateObject = useEditorStore((s) => s.updateObject);
  const bringForward = useEditorStore((s) => s.bringForward);
  const sendBackward = useEditorStore((s) => s.sendBackward);
  const bringToFront = useEditorStore((s) => s.bringToFront);
  const sendToBack = useEditorStore((s) => s.sendToBack);
  const alignSelected = useEditorStore((s) => s.alignSelected);
  const distributeSelected = useEditorStore((s) => s.distributeSelected);
  const flipSelected = useEditorStore((s) => s.flipSelected);
  const groupSelected = useEditorStore((s) => s.groupSelected);
  const ungroupSelected = useEditorStore((s) => s.ungroupSelected);
  const toggleLock = useEditorStore((s) => s.toggleLock);
  const toggleHidden = useEditorStore((s) => s.toggleHidden);
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);
  const applyPrintFix = useEditorStore((s) => s.applyPrintFix);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);
  const toggleGridSnap = useEditorStore((s) => s.toggleGridSnap);
  const toggleSmartSnap = useEditorStore((s) => s.toggleSmartSnap);

  const [alignScope, setAlignScope] = useState<"stamp" | "selection">("stamp");
  const [printOpen, setPrintOpen] = useState(true);
  const [imageBusy, setImageBusy] = useState(false);

  const fontRev = useSyncExternalStore(
    subscribeFontLoads,
    getFontLoadRevision,
    () => 0
  );
  useEffect(() => {
    void loadFontsUsedInObjects(doc.objects);
  }, [doc.objects]);

  const fontsReady = useMemo(() => {
    void fontRev;
    if (typeof document === "undefined") return false;
    return areDocumentFontsLoaded(doc.objects);
  }, [doc.objects, fontRev]);

  const report = useMemo(() => {
    void fontRev;
    if (!fontsReady) {
      return { ready: false, issues: [] };
    }
    return runPrintCheck(doc);
  }, [doc, fontRev, fontsReady]);
  const profile = useMemo(() => resolveStampProfile(doc), [doc]);

  const selectedObjects = useMemo(
    () => doc.objects.filter((o) => selectedIds.includes(o.id)),
    [doc.objects, selectedIds]
  );
  const single = selectedObjects.length === 1 ? selectedObjects[0] : null;
  const hasGroup = selectedObjects.some((o) => Boolean(o.groupId));

  const reprocessImage = async (
    imgObj: ImageEditorObject,
    patch: Partial<ImageEditorObject>
  ) => {
    const next = { ...imgObj, ...patch };
    setImageBusy(true);
    try {
      const processed = await processUploadedStampImage({
        originalDataUrl: next.originalDataUrl,
        inkColor: doc.inkColor,
        cropX: next.cropX,
        cropY: next.cropY,
        cropW: next.cropW,
        cropH: next.cropH,
        removeWhiteBg: next.removeWhiteBg,
        threshold: next.threshold,
        invert: next.invert,
      });
      updateObject(imgObj.id, {
        ...patch,
        processedDataUrl: processed.dataUrl,
      });
    } finally {
      setImageBusy(false);
    }
  };

  const handleAutoFitText = (obj: TextEditorObject) => {
    const chars = Math.max(4, obj.text.trim().length);
    const usableW = Math.max(8, doc.widthMm - 5);
    const estPt = Math.max(
      6,
      Math.min(20, Number((usableW / (chars * 0.56 * PT_TO_MM)).toFixed(1)))
    );
    const nextH = Math.max(3.6, Number((estPt * PT_TO_MM * 1.4).toFixed(2)));
    updateObject(obj.id, {
      fontSizePt: estPt,
      width: Number(usableW.toFixed(2)),
      height: nextH,
      x: Number(((doc.widthMm - usableW) / 2).toFixed(2)),
      scaleX: 1,
    });
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white">
      {/* 1. PRINT CHECK PANEL */}
      <div className="border-b border-ink/10 p-3">
        <button
          type="button"
          onClick={() => setPrintOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2">
            {!fontsReady ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-violet border-t-transparent" />
            ) : report.ready ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            )}
            <span
              className={`text-xs font-semibold ${
                !fontsReady
                  ? "text-ink/70"
                  : report.ready
                    ? "text-emerald-800"
                    : "text-ink"
              }`}
            >
              {!fontsReady
                ? "Loading fonts…"
                : report.ready
                  ? "Ready to print"
                  : `Print check · ${report.issues.length} ${
                      report.issues.length === 1 ? "issue" : "issues"
                    }`}
            </span>
          </div>
          {printOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-ink/50" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-ink/50" />
          )}
        </button>

        {printOpen && (
          <div className="mt-2">
            {report.ready ? (
              <p className="rounded bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-900">
                All text sizes, line weights, margins, and artwork pass sample shop tolerances.
              </p>
            ) : (
              <div className="space-y-1.5">
                {report.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className={`rounded border p-2 text-[11px] ${
                      issue.severity === "error"
                        ? "border-amber-400 bg-butter/40 text-ink"
                        : "border-ink/15 bg-ink/[0.03] text-ink"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (issue.objectId) selectIds([issue.objectId]);
                      }}
                      className="block w-full text-left"
                    >
                      <p className="font-semibold text-ink">{issue.title}</p>
                      <p className="mt-0.5 text-[10px] leading-snug text-ink/75">
                        {issue.detail}
                      </p>
                    </button>
                    {issue.fixLabel && issue.objectId && (
                      <button
                        type="button"
                        onClick={() => applyPrintFix(issue)}
                        className="mt-1.5 inline-flex items-center gap-1 rounded bg-ink px-2 py-1 text-[10px] font-semibold text-white hover:bg-violet"
                      >
                        <Wrench className="h-2.5 w-2.5" />
                        {issue.fixLabel}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. NO SELECTION STATE */}
      {selectedObjects.length === 0 && (
        <div className="space-y-4 p-3">
          <div className="rounded border border-ink/12 bg-ink/[0.02] p-3">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/55 uppercase">
              Active stamp
            </p>
            <p className="mt-1 text-xs font-semibold text-ink">
              {profile.editionName}
            </p>
            <p className="font-mono text-[11px] text-ink/70">
              {profile.typeLabel} · {profile.sizeLabel}
            </p>
          </div>

          <div>
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/55 uppercase">
              Canvas guides &amp; snapping
            </p>
            <div className="mt-2 space-y-1.5">
              <button
                type="button"
                onClick={toggleGrid}
                className={`flex w-full items-center justify-between rounded border px-2.5 py-2 text-xs font-medium ${
                  gridEnabled
                    ? "border-violet bg-violet/8 text-violet"
                    : "border-ink/15 bg-white text-ink"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Grid className="h-3.5 w-3.5" /> Show mm grid
                </span>
                <span className="font-mono text-[10px]">
                  {gridEnabled ? "ON" : "OFF"}
                </span>
              </button>
              <button
                type="button"
                onClick={toggleGridSnap}
                className={`flex w-full items-center justify-between rounded border px-2.5 py-2 text-xs font-medium ${
                  gridSnapEnabled
                    ? "border-violet bg-violet/8 text-violet"
                    : "border-ink/15 bg-white text-ink"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Magnet className="h-3.5 w-3.5" /> Snap to grid
                </span>
                <span className="font-mono text-[10px]">
                  {gridSnapEnabled ? "ON" : "OFF"}
                </span>
              </button>
              <button
                type="button"
                onClick={toggleSmartSnap}
                className={`flex w-full items-center justify-between rounded border px-2.5 py-2 text-xs font-medium ${
                  smartSnapEnabled
                    ? "border-violet bg-violet/8 text-violet"
                    : "border-ink/15 bg-white text-ink"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Magnet className="h-3.5 w-3.5" /> Smart center &amp; margin snap
                </span>
                <span className="font-mono text-[10px]">
                  {smartSnapEnabled ? "ON" : "OFF"}
                </span>
              </button>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-ink/55">
            Click any object on the stamp to edit its exact mm position, typography, borders, or image contrast. Double-click text to edit directly on the canvas.
          </p>
        </div>
      )}

      {/* 3. SELECTION ARRANGE & TRANSFORM */}
      {selectedObjects.length > 0 && (
        <div className="space-y-4 p-3">
          {/* Quick Arrange Toolbar with real Lucide icons & tooltips */}
          <div>
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                Arrange ({selectedObjects.length})
              </p>
              <div className="flex items-center gap-0.5">
                {selectedObjects.length >= 2 && (
                  <button
                    type="button"
                    title="Group selected (Ctrl+G)"
                    aria-label="Group selected"
                    onClick={groupSelected}
                    className="rounded p-1.5 text-ink hover:bg-ink/8"
                  >
                    <Group className="h-3.5 w-3.5" />
                  </button>
                )}
                {hasGroup && (
                  <button
                    type="button"
                    title="Ungroup"
                    aria-label="Ungroup"
                    onClick={ungroupSelected}
                    className="rounded p-1.5 text-ink hover:bg-ink/8"
                  >
                    <Ungroup className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  title="Flip horizontal"
                  aria-label="Flip horizontal"
                  onClick={() => flipSelected("x")}
                  className="rounded p-1.5 text-ink hover:bg-ink/8"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Flip vertical"
                  aria-label="Flip vertical"
                  onClick={() => flipSelected("y")}
                  className="rounded p-1.5 text-ink hover:bg-ink/8"
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Duplicate (Ctrl+D)"
                  aria-label="Duplicate selected"
                  onClick={duplicateSelected}
                  className="rounded p-1.5 text-ink hover:bg-ink/8"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete (Del)"
                  aria-label="Delete selected"
                  onClick={deleteSelected}
                  className="rounded p-1.5 text-red-ink hover:bg-red-ink/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Layer Order */}
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              <button
                type="button"
                title="Bring to front"
                aria-label="Bring to front"
                onClick={bringToFront}
                className="flex items-center justify-center gap-1 rounded border border-ink/15 py-1.5 text-[10px] font-medium text-ink hover:border-violet"
              >
                <ArrowUpToLine className="h-3 w-3" /> Front
              </button>
              <button
                type="button"
                title="Bring forward"
                aria-label="Bring forward"
                onClick={bringForward}
                className="flex items-center justify-center gap-1 rounded border border-ink/15 py-1.5 text-[10px] font-medium text-ink hover:border-violet"
              >
                <ChevronUp className="h-3 w-3" /> Up
              </button>
              <button
                type="button"
                title="Send backward"
                aria-label="Send backward"
                onClick={sendBackward}
                className="flex items-center justify-center gap-1 rounded border border-ink/15 py-1.5 text-[10px] font-medium text-ink hover:border-violet"
              >
                <ChevronDown className="h-3 w-3" /> Down
              </button>
              <button
                type="button"
                title="Send to back"
                aria-label="Send to back"
                onClick={sendToBack}
                className="flex items-center justify-center gap-1 rounded border border-ink/15 py-1.5 text-[10px] font-medium text-ink hover:border-violet"
              >
                <ArrowDownToLine className="h-3 w-3" /> Back
              </button>
            </div>

            {/* Alignment */}
            <div className="mt-2 flex items-center justify-between">
              <span className="font-mono text-[10px] text-ink/55">Align to</span>
              <div className="flex rounded border border-ink/15 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setAlignScope("stamp")}
                  className={`rounded px-1.5 py-0.5 font-medium ${
                    alignScope === "stamp"
                      ? "bg-ink text-white"
                      : "text-ink/70"
                  }`}
                >
                  Stamp
                </button>
                <button
                  type="button"
                  disabled={selectedObjects.length < 2}
                  onClick={() => setAlignScope("selection")}
                  className={`rounded px-1.5 py-0.5 font-medium disabled:opacity-35 ${
                    alignScope === "selection"
                      ? "bg-ink text-white"
                      : "text-ink/70"
                  }`}
                >
                  Selection
                </button>
              </div>
            </div>

            <div className="mt-1.5 grid grid-cols-6 gap-1">
              <button
                type="button"
                title="Align left"
                aria-label="Align left"
                onClick={() => alignSelected("left", alignScope)}
                className="flex h-8 items-center justify-center rounded border border-ink/15 text-ink hover:border-violet"
              >
                <AlignStartVertical className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Align center horizontally"
                aria-label="Align center horizontally"
                onClick={() => alignSelected("center", alignScope)}
                className="flex h-8 items-center justify-center rounded border border-ink/15 text-ink hover:border-violet"
              >
                <AlignCenterVertical className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Align right"
                aria-label="Align right"
                onClick={() => alignSelected("right", alignScope)}
                className="flex h-8 items-center justify-center rounded border border-ink/15 text-ink hover:border-violet"
              >
                <AlignEndVertical className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Align top"
                aria-label="Align top"
                onClick={() => alignSelected("top", alignScope)}
                className="flex h-8 items-center justify-center rounded border border-ink/15 text-ink hover:border-violet"
              >
                <AlignStartHorizontal className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Align middle vertically"
                aria-label="Align middle vertically"
                onClick={() => alignSelected("middle", alignScope)}
                className="flex h-8 items-center justify-center rounded border border-ink/15 text-ink hover:border-violet"
              >
                <AlignCenterHorizontal className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Align bottom"
                aria-label="Align bottom"
                onClick={() => alignSelected("bottom", alignScope)}
                className="flex h-8 items-center justify-center rounded border border-ink/15 text-ink hover:border-violet"
              >
                <AlignEndHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>

            {selectedObjects.length >= 3 && (
              <div className="mt-1.5 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  title="Distribute evenly horizontally"
                  aria-label="Distribute evenly horizontally"
                  onClick={() => distributeSelected("horizontal")}
                  className="flex items-center justify-center gap-1 rounded border border-ink/15 py-1.5 text-[10px] font-medium text-ink hover:border-violet"
                >
                  <AlignHorizontalDistributeCenter className="h-3.5 w-3.5" />
                  Distribute H
                </button>
                <button
                  type="button"
                  title="Distribute evenly vertically"
                  aria-label="Distribute evenly vertically"
                  onClick={() => distributeSelected("vertical")}
                  className="flex items-center justify-center gap-1 rounded border border-ink/15 py-1.5 text-[10px] font-medium text-ink hover:border-violet"
                >
                  <AlignVerticalDistributeCenter className="h-3.5 w-3.5" />
                  Distribute V
                </button>
              </div>
            )}
          </div>

          {/* Numeric X / Y / W / H / Angle in mm */}
          {single && (
            <div className="border-t border-ink/10 pt-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                  Position &amp; size (mm)
                </p>
                <div className="flex gap-1">
                  <button
                    type="button"
                    title={single.locked ? "Unlock" : "Lock"}
                    aria-label={single.locked ? "Unlock object" : "Lock object"}
                    onClick={() => toggleLock(single.id)}
                    className={`rounded p-1 ${
                      single.locked ? "bg-violet/15 text-violet" : "text-ink/50 hover:bg-ink/8"
                    }`}
                  >
                    {single.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    title={single.hidden ? "Show" : "Hide"}
                    aria-label={single.hidden ? "Show object" : "Hide object"}
                    onClick={() => toggleHidden(single.id)}
                    className="rounded p-1 text-ink/50 hover:bg-ink/8"
                  >
                    {single.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["X", "x", single.x],
                    ["Y", "y", single.y],
                    ["Angle°", "rotation", single.rotation],
                    ["W", "width", single.width],
                    ["H", "height", single.height],
                  ] as const
                ).map(([label, field, value]) => (
                  <label key={field} className="block">
                    <span className="font-mono text-[10px] text-ink/55">
                      {label}
                    </span>
                    <input
                      type="number"
                      step={field === "rotation" ? 1 : 0.2}
                      value={Number(value.toFixed(2))}
                      disabled={single.locked}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!Number.isFinite(v)) return;
                        if (
                          (field === "width" || field === "height") &&
                          v < 1
                        ) {
                          return;
                        }
                        updateObject(single.id, { [field]: v });
                      }}
                      className="mt-0.5 w-full rounded border border-ink/20 bg-white px-1.5 py-1 font-mono text-[11px] text-ink focus:border-violet focus:outline-none disabled:bg-ink/5"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* STRAIGHT TEXT PROPERTIES */}
          {single?.type === "text" && (() => {
            const tObj = single as TextEditorObject;
            const fontDef = getFontById(tObj.fontId);
            const maxW = Math.max(...fontDef.weights);
            const minW = Math.min(...fontDef.weights);
            const canBold = fontDef.weights.length > 1;
            const isBold = tObj.fontWeight >= 600;

            return (
              <div className="space-y-3 border-t border-ink/10 pt-3">
                <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                  Typography
                </p>

                <label className="block">
                  <span className="sr-only">Text content</span>
                  <textarea
                    rows={2}
                    value={tObj.text}
                    onChange={(e) =>
                      updateObject(tObj.id, {
                        text: e.target.value,
                        name: e.target.value.slice(0, 22) || "Text",
                      })
                    }
                    className="w-full rounded border border-ink/20 bg-white p-2 text-xs text-ink focus:border-violet focus:outline-none"
                  />
                </label>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("text")}
                    style={{ fontFamily: fontDef.cssFamily }}
                    className="flex-1 truncate rounded border border-ink/20 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-ink hover:border-violet"
                    title="Open font picker"
                  >
                    {fontDef.label}
                  </button>
                  <select
                    aria-label="Font weight"
                    value={getNearestSupportedWeight(
                      tObj.fontId,
                      tObj.fontWeight
                    )}
                    onChange={(e) =>
                      updateObject(tObj.id, {
                        fontWeight: Number(e.target.value),
                      })
                    }
                    className="rounded border border-ink/20 bg-white px-2 py-1.5 text-xs text-ink focus:border-violet focus:outline-none"
                  >
                    {fontDef.weights.map((w) => (
                      <option key={w} value={w}>
                        {WEIGHT_NAMES[w] ?? String(w)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Lucide Formatting Row */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    title={canBold ? "Bold" : "This font has only one weight"}
                    aria-label="Bold"
                    disabled={!canBold}
                    onClick={() =>
                      updateObject(tObj.id, {
                        fontWeight: isBold ? minW : maxW,
                      })
                    }
                    className={`flex h-8 w-8 items-center justify-center rounded border disabled:opacity-35 ${
                      isBold
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink hover:border-violet"
                    }`}
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title={
                      fontDef.hasItalic
                        ? "Italic"
                        : "This font does not include italic"
                    }
                    aria-label="Italic"
                    disabled={!fontDef.hasItalic}
                    onClick={() =>
                      updateObject(tObj.id, { italic: !tObj.italic })
                    }
                    className={`flex h-8 w-8 items-center justify-center rounded border disabled:opacity-35 ${
                      tObj.italic
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink hover:border-violet"
                    }`}
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Underline"
                    aria-label="Underline"
                    onClick={() =>
                      updateObject(tObj.id, { underline: !tObj.underline })
                    }
                    className={`flex h-8 w-8 items-center justify-center rounded border ${
                      tObj.underline
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink hover:border-violet"
                    }`}
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </button>

                  <span className="mx-0.5 h-5 w-px bg-ink/15" />

                  <button
                    type="button"
                    title="Align text left"
                    aria-label="Align text left"
                    onClick={() => updateObject(tObj.id, { align: "left" })}
                    className={`flex h-8 w-8 items-center justify-center rounded border ${
                      tObj.align === "left"
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink hover:border-violet"
                    }`}
                  >
                    <AlignLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Align text center"
                    aria-label="Align text center"
                    onClick={() => updateObject(tObj.id, { align: "center" })}
                    className={`flex h-8 w-8 items-center justify-center rounded border ${
                      tObj.align === "center"
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink hover:border-violet"
                    }`}
                  >
                    <AlignCenter className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Align text right"
                    aria-label="Align text right"
                    onClick={() => updateObject(tObj.id, { align: "right" })}
                    className={`flex h-8 w-8 items-center justify-center rounded border ${
                      tObj.align === "right"
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink hover:border-violet"
                    }`}
                  >
                    <AlignRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    title="Auto-fit text to stamp width"
                    aria-label="Auto-fit text width"
                    onClick={() => handleAutoFitText(tObj)}
                    className="ml-auto flex h-8 items-center gap-1 rounded border border-violet/40 bg-violet/8 px-2 text-[11px] font-semibold text-violet hover:bg-violet/15"
                  >
                    <Maximize2 className="h-3 w-3" /> Auto-fit
                  </button>
                </div>

                {/* Font Size stepper + presets */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-ink/60">
                      Size (pt)
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Decrease font size"
                        onClick={() =>
                          updateObject(tObj.id, {
                            fontSizePt: Math.max(
                              4,
                              Number((tObj.fontSizePt - 0.5).toFixed(1))
                            ),
                          })
                        }
                        className="flex h-6 w-6 items-center justify-center rounded border border-ink/20 hover:border-violet"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-11 text-center font-mono text-xs font-semibold">
                        {tObj.fontSizePt} pt
                      </span>
                      <button
                        type="button"
                        aria-label="Increase font size"
                        onClick={() =>
                          updateObject(tObj.id, {
                            fontSizePt: Math.min(
                              36,
                              Number((tObj.fontSizePt + 0.5).toFixed(1))
                            ),
                          })
                        }
                        className="flex h-6 w-6 items-center justify-center rounded border border-ink/20 hover:border-violet"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {SIZE_PRESETS.map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() =>
                          updateObject(tObj.id, {
                            fontSizePt: pt,
                            height: Math.max(
                              tObj.height,
                              Number((pt * PT_TO_MM * 1.35).toFixed(2))
                            ),
                          })
                        }
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                          tObj.fontSizePt === pt
                            ? "border-violet bg-violet text-white"
                            : "border-ink/15 text-ink/75 hover:border-violet"
                        }`}
                      >
                        {pt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Spacing, line-height, stretch */}
                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] text-ink/65">
                    <span>Letter spacing</span>
                    <span>{tObj.letterSpacingMm.toFixed(2)} mm</span>
                  </div>
                  <input
                    type="range"
                    min={-0.3}
                    max={2}
                    step={0.05}
                    value={tObj.letterSpacingMm}
                    onChange={(e) =>
                      updateObject(tObj.id, {
                        letterSpacingMm: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-violet"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] text-ink/65">
                    <span>Line height</span>
                    <span>{tObj.lineHeight.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.9}
                    max={2}
                    step={0.05}
                    value={tObj.lineHeight}
                    onChange={(e) =>
                      updateObject(tObj.id, {
                        lineHeight: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-violet"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] text-ink/65">
                    <span>Width stretch</span>
                    <span>{Math.round(tObj.scaleX * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={tObj.scaleX}
                    onChange={(e) =>
                      updateObject(tObj.id, { scaleX: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-violet"
                  />
                </label>

                {/* Case & Invert */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {(
                      [
                        ["none", "As typed"],
                        ["uppercase", "UPPER"],
                        ["title", "Title"],
                      ] as [TextCaseMode, string][]
                    ).map(([mode, lbl]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateObject(tObj.id, { textCase: mode })}
                        className={`rounded border px-2 py-1 text-[10px] font-semibold ${
                          tObj.textCase === mode
                            ? "border-violet bg-violet text-white"
                            : "border-ink/15 text-ink hover:border-violet"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateObject(tObj.id, { inverted: !tObj.inverted })
                    }
                    className={`rounded border px-2 py-1 text-[10px] font-semibold ${
                      tObj.inverted
                        ? "border-ink bg-ink text-white"
                        : "border-ink/20 text-ink hover:border-violet"
                    }`}
                  >
                    Invert bar
                  </button>
                </div>
              </div>
            );
          })()}

          {/* CURVED TEXT PROPERTIES */}
          {single?.type === "curved-text" && (() => {
            const cObj = single as CurvedTextEditorObject;
            const fontDef = getFontById(cObj.fontId);
            return (
              <div className="space-y-3 border-t border-ink/10 pt-3">
                <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                  Curved text arc
                </p>
                <input
                  type="text"
                  aria-label="Curved text content"
                  value={cObj.text}
                  onChange={(e) =>
                    updateObject(cObj.id, {
                      text: e.target.value,
                      name: `${cObj.placement === "top" ? "Top" : "Bottom"} arc · ${e.target.value.slice(0, 14)}`,
                    })
                  }
                  className="w-full rounded border border-ink/20 bg-white px-2 py-1.5 text-xs text-ink focus:border-violet focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateObject(cObj.id, { placement: "top" })}
                    className={`rounded border py-1.5 text-xs font-semibold ${
                      cObj.placement === "top"
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink"
                    }`}
                  >
                    Top edge
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateObject(cObj.id, { placement: "bottom" })
                    }
                    className={`rounded border py-1.5 text-xs font-semibold ${
                      cObj.placement === "bottom"
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink"
                    }`}
                  >
                    Bottom edge
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("text")}
                    style={{ fontFamily: fontDef.cssFamily }}
                    className="flex-1 truncate rounded border border-ink/20 px-2.5 py-1.5 text-left text-xs font-medium text-ink hover:border-violet"
                  >
                    {fontDef.label}
                  </button>
                  <input
                    type="number"
                    min={5}
                    max={24}
                    step={0.5}
                    aria-label="Curved text size in points"
                    value={cObj.fontSizePt}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= 4 && v <= 28) {
                        updateObject(cObj.id, { fontSizePt: v });
                      }
                    }}
                    className="w-16 rounded border border-ink/20 px-2 py-1.5 font-mono text-xs text-ink"
                  />
                </div>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] text-ink/65">
                    <span>Arc radius</span>
                    <span>{cObj.radiusMm.toFixed(1)} mm</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={Math.max(20, Math.round(doc.widthMm / 2))}
                    step={0.2}
                    value={cObj.radiusMm}
                    onChange={(e) => {
                      const r = Number(e.target.value);
                      const cx = cObj.x + cObj.width / 2;
                      const cy = cObj.y + cObj.height / 2;
                      updateObject(cObj.id, {
                        radiusMm: r,
                        x: Number((cx - r).toFixed(2)),
                        y: Number((cy - r).toFixed(2)),
                        width: Number((r * 2).toFixed(2)),
                        height: Number((r * 2).toFixed(2)),
                      });
                    }}
                    className="mt-1 w-full accent-violet"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] text-ink/65">
                    <span>Angle offset</span>
                    <span>{Math.round(cObj.startAngleDeg)}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={5}
                    value={cObj.startAngleDeg}
                    onChange={(e) =>
                      updateObject(cObj.id, {
                        startAngleDeg: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-violet"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] text-ink/65">
                    <span>Letter spacing</span>
                    <span>{cObj.letterSpacingMm.toFixed(2)} mm</span>
                  </div>
                  <input
                    type="range"
                    min={-0.2}
                    max={2.5}
                    step={0.05}
                    value={cObj.letterSpacingMm}
                    onChange={(e) =>
                      updateObject(cObj.id, {
                        letterSpacingMm: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-violet"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => updateObject(cObj.id, { flip: !cObj.flip })}
                  className={`w-full rounded border py-1.5 text-xs font-semibold ${
                    cObj.flip
                      ? "border-violet bg-violet text-white"
                      : "border-ink/20 text-ink hover:border-violet"
                  }`}
                >
                  Flip arc reading direction
                </button>
              </div>
            );
          })()}

          {/* UPLOADED IMAGE CONTROLS (Crop, Remove White BG, B&W Threshold, Invert) */}
          {single?.type === "image" && (() => {
            const imgObj = single as ImageEditorObject;
            return (
              <div className="space-y-3 border-t border-ink/10 pt-3">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                    Logo &amp; ink processing
                  </p>
                  {imageBusy && (
                    <span className="font-mono text-[10px] text-violet">
                      Tinting…
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void reprocessImage(imgObj, {
                        removeWhiteBg: !imgObj.removeWhiteBg,
                      })
                    }
                    className={`rounded border px-2 py-1.5 text-[11px] font-semibold ${
                      imgObj.removeWhiteBg
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink"
                    }`}
                  >
                    Remove white bg
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void reprocessImage(imgObj, { invert: !imgObj.invert })
                    }
                    className={`rounded border px-2 py-1.5 text-[11px] font-semibold ${
                      imgObj.invert
                        ? "border-ink bg-ink text-white"
                        : "border-ink/15 text-ink"
                    }`}
                  >
                    Invert tone
                  </button>
                </div>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] text-ink/65">
                    <span>Pure B&amp;W threshold</span>
                    <span>
                      {imgObj.threshold === 0
                        ? "Smooth"
                        : `${imgObj.threshold}/255`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={240}
                    step={5}
                    value={imgObj.threshold}
                    onChange={(e) =>
                      void reprocessImage(imgObj, {
                        threshold: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-violet"
                  />
                </label>

                {/* Crop sliders */}
                <div className="rounded border border-ink/12 bg-ink/[0.02] p-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-ink/65 uppercase">
                      Crop artwork
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void reprocessImage(imgObj, {
                          cropX: 0,
                          cropY: 0,
                          cropW: 1,
                          cropH: 1,
                        })
                      }
                      className="text-[10px] font-semibold text-violet hover:underline"
                    >
                      Reset crop
                    </button>
                  </div>
                  <label className="block">
                    <div className="flex justify-between font-mono text-[10px] text-ink/60">
                      <span>Horizontal trim</span>
                      <span>{Math.round(imgObj.cropW * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={1}
                      step={0.05}
                      value={imgObj.cropW}
                      onChange={(e) => {
                        const cropW = Number(e.target.value);
                        const cropX = Number(((1 - cropW) / 2).toFixed(2));
                        void reprocessImage(imgObj, { cropX, cropW });
                      }}
                      className="w-full accent-violet"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between font-mono text-[10px] text-ink/60">
                      <span>Vertical trim</span>
                      <span>{Math.round(imgObj.cropH * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={1}
                      step={0.05}
                      value={imgObj.cropH}
                      onChange={(e) => {
                        const cropH = Number(e.target.value);
                        const cropY = Number(((1 - cropH) / 2).toFixed(2));
                        void reprocessImage(imgObj, { cropY, cropH });
                      }}
                      className="w-full accent-violet"
                    />
                  </label>
                </div>
              </div>
            );
          })()}

          {/* LINE PROPERTIES */}
          {single?.type === "line" && (
            <div className="space-y-3 border-t border-ink/10 pt-3">
              <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                Line style
              </p>
              <div className="grid grid-cols-3 gap-1">
                {(
                  ["solid", "dashed", "dotted", "double", "wavy"] as LineStyle[]
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateObject(single.id, { lineStyle: st })}
                    className={`rounded border py-1 text-[11px] font-medium capitalize ${
                      single.lineStyle === st
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <label className="block">
                <div className="flex justify-between font-mono text-[10px] text-ink/65">
                  <span>Thickness</span>
                  <span>{single.strokeMm.toFixed(2)} mm</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2}
                  step={0.05}
                  value={single.strokeMm}
                  onChange={(e) =>
                    updateObject(single.id, {
                      strokeMm: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full accent-violet"
                />
              </label>
            </div>
          )}

          {/* SHAPE PROPERTIES */}
          {single?.type === "shape" && (
            <div className="space-y-3 border-t border-ink/10 pt-3">
              <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                Shape style
              </p>
              <label className="block">
                <div className="flex justify-between font-mono text-[10px] text-ink/65">
                  <span>Stroke width</span>
                  <span>{single.strokeMm.toFixed(2)} mm</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2}
                  step={0.05}
                  value={single.strokeMm}
                  onChange={(e) =>
                    updateObject(single.id, {
                      strokeMm: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full accent-violet"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  updateObject(single.id, { filled: !single.filled })
                }
                className={`w-full rounded border py-1.5 text-xs font-semibold ${
                  single.filled
                    ? "border-violet bg-violet text-white"
                    : "border-ink/20 text-ink"
                }`}
              >
                {single.filled ? "Solid ink fill" : "Outline only"}
              </button>
              {(single.shapeKind === "date-box" ||
                single.shapeKind === "signature-line" ||
                single.shapeKind === "write-line") && (
                <label className="block">
                  <span className="font-mono text-[10px] text-ink/60">
                    Label text
                  </span>
                  <input
                    type="text"
                    value={single.label ?? ""}
                    onChange={(e) =>
                      updateObject(single.id, { label: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-ink/20 px-2 py-1 text-xs"
                  />
                </label>
              )}
            </div>
          )}

          {/* BORDER PROPERTIES */}
          {single?.type === "border" && (
            <div className="space-y-3 border-t border-ink/10 pt-3">
              <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                Frame settings
              </p>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    "single",
                    "double",
                    "thick-thin",
                    "dashed",
                    "dotted",
                    "scalloped",
                    "rope",
                    "perforated",
                  ] as FrameStyle[]
                ).map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => updateObject(single.id, { frameStyle: fs })}
                    className={`rounded border py-1 text-[10px] font-medium capitalize ${
                      single.frameStyle === fs
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 text-ink"
                    }`}
                  >
                    {fs}
                  </button>
                ))}
              </div>
              <label className="block">
                <div className="flex justify-between font-mono text-[10px] text-ink/65">
                  <span>Thickness</span>
                  <span>{single.strokeMm.toFixed(2)} mm</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2}
                  step={0.05}
                  value={single.strokeMm}
                  onChange={(e) =>
                    updateObject(single.id, {
                      strokeMm: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full accent-violet"
                />
              </label>
              <label className="block">
                <div className="flex justify-between font-mono text-[10px] text-ink/65">
                  <span>Double gap</span>
                  <span>{single.gapMm.toFixed(2)} mm</span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={3}
                  step={0.1}
                  value={single.gapMm}
                  onChange={(e) =>
                    updateObject(single.id, { gapMm: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-violet"
                />
              </label>
            </div>
          )}

          {/* QR CODE PROPERTIES */}
          {single?.type === "qr" && (
            <div className="space-y-3 border-t border-ink/10 pt-3">
              <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                QR code data
              </p>
              <input
                type="text"
                aria-label="QR code URL or text"
                value={single.value}
                onChange={(e) =>
                  updateObject(single.id, { value: e.target.value })
                }
                placeholder="https://example.com or UPI link"
                className="w-full rounded border border-ink/20 px-2 py-1.5 text-xs text-ink focus:border-violet focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-ink/65">
                  Error correction
                </span>
                <div className="flex gap-1">
                  {(["L", "M", "Q", "H"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        updateObject(single.id, { errorCorrection: lvl })
                      }
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        single.errorCorrection === lvl
                          ? "border-violet bg-violet text-white"
                          : "border-ink/15 text-ink"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
