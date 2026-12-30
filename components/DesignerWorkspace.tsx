"use client";

import {
  ArrowRight,
  Box,
  Check,
  CreditCard,
  Download,
  Keyboard,
  Layers,
  LayoutTemplate,
  Maximize,
  Minus,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Shapes,
  SlidersHorizontal,
  Stamp,
  Type,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ComponentType,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { EditorCanvas } from "@/components/editor/EditorCanvas";
import { LeftSidebarPanels } from "@/components/editor/LeftSidebarPanels";
import { RightPropertiesPanel } from "@/components/editor/RightPropertiesPanel";
import {
  CalibrationModal,
  ExportModal,
  ShortcutsModal,
} from "@/components/editor/StudioModals";
import { StampPressStage } from "@/components/StampPressStage";
import { Stage3DSkeleton } from "@/components/LoadingSkeletons";
import { processUploadedStampImage } from "@/lib/editor/imageProcessor";
import {
  editorDocToLegacyStampDesign,
  resolveStampProfile,
} from "@/lib/editor/migration";
import {
  buildStampDefaultEditorDoc,
  refitDocumentForTarget,
} from "@/lib/editor/stampDefaults";
import { computeFitZoom } from "@/lib/editor/scale";
import { STAMP_TEMPLATES, StampTemplateDef } from "@/lib/editor/templates";
import { EditorShape, ImageEditorObject } from "@/lib/editor/types";
import {
  StudioLeftTab,
  StudioPreviewMode,
  useEditorStore,
} from "@/lib/editor/useEditorStore";
import { INK_COLORS, InkColor, isValidStampType } from "@/lib/stampTypes";
import { playUniqueStampSound } from "@/lib/stampAudio";
import { DESIGN_STORAGE_KEY } from "@/lib/stampStorage";
import {
  StampUniverse,
  getStampUniverseById,
} from "@/lib/stampUniverses";

const Hero3DStampStage = dynamic(
  () =>
    import("@/components/Hero3DStampStage").then((m) => m.Hero3DStampStage),
  {
    ssr: false,
    loading: () => (
      <Stage3DSkeleton
        heightClass="h-full min-h-[320px]"
        surfaceClass="bg-[#14141A]"
      />
    ),
  }
);

const LEFT_TABS: {
  id: StudioLeftTab;
  label: string;
  Icon: ComponentType<{ className?: string }>;
}[] = [
  { id: "templates", label: "Templates", Icon: LayoutTemplate },
  { id: "text", label: "Text", Icon: Type },
  { id: "elements", label: "Elements", Icon: Shapes },
  { id: "uploads", label: "Uploads", Icon: Upload },
  { id: "stamp", label: "Stamp", Icon: Stamp },
  { id: "layers", label: "Layers", Icon: Layers },
];

type MobileSheetTab = StudioLeftTab | "properties" | null;

export function DesignerWorkspace() {
  const router = useRouter();

  const hydrated = useEditorStore((s) => s.hydrated);
  const doc = useEditorStore((s) => s.document);
  const activeTab = useEditorStore((s) => s.activeTab);
  const previewMode = useEditorStore((s) => s.previewMode);
  const zoom = useEditorStore((s) => s.zoom);
  const calibratedPxPerMm = useEditorStore((s) => s.calibratedPxPerMm);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const editingTextId = useEditorStore((s) => s.editingTextId);
  const savedNoticeAt = useEditorStore((s) => s.savedNoticeAt);
  const quotaExceeded = useEditorStore((s) => s.quotaExceeded);
  const dirty = useEditorStore((s) => s.dirty);
  const switchedFromEditedEditionId = useEditorStore(
    (s) => s.switchedFromEditedEditionId
  );
  const bandDateText = useEditorStore((s) => s.bandDateText);
  const bandCounterText = useEditorStore((s) => s.bandCounterText);
  const pastLen = useEditorStore((s) => s.past.length);
  const futureLen = useEditorStore((s) => s.future.length);
  const fontPickerFocusTick = useEditorStore((s) => s.fontPickerFocusTick);

  const hydrateFromStorage = useEditorStore((s) => s.hydrateFromStorage);
  const reloadFromStorage = useEditorStore((s) => s.reloadFromStorage);
  const persistNow = useEditorStore((s) => s.persistNow);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const setPreviewMode = useEditorStore((s) => s.setPreviewMode);
  const setZoom = useEditorStore((s) => s.setZoom);
  const resetView = useEditorStore((s) => s.resetView);
  const setDesignName = useEditorStore((s) => s.setDesignName);
  const setStampType = useEditorStore((s) => s.setStampType);
  const setStampShape = useEditorStore((s) => s.setStampShape);
  const applyEditionSample = useEditorStore((s) => s.applyEditionSample);
  const dismissEditionSamplePrompt = useEditorStore(
    (s) => s.dismissEditionSamplePrompt
  );
  const setBandDateText = useEditorStore((s) => s.setBandDateText);
  const setBandCounterText = useEditorStore((s) => s.setBandCounterText);
  const applyTemplate = useEditorStore((s) => s.applyTemplate);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const copySelected = useEditorStore((s) => s.copySelected);
  const pasteClipboard = useEditorStore((s) => s.pasteClipboard);
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);
  const selectAll = useEditorStore((s) => s.selectAll);
  const groupSelected = useEditorStore((s) => s.groupSelected);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const nudgeSelected = useEditorStore((s) => s.nudgeSelected);
  const updateObjectsBatch = useEditorStore((s) => s.updateObjectsBatch);
  const resetDesign = useEditorStore((s) => s.resetDesign);

  const [exportOpen, setExportOpen] = useState(false);
  const [calibrateOpen, setCalibrateOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<MobileSheetTab>(null);
  const [desktopDrawerOpen, setDesktopDrawerOpen] = useState(true);
  const [pressSignal3D, setPressSignal3D] = useState(0);
  const [pendingEdition, setPendingEdition] = useState<{
    universe?: StampUniverse;
    template?: StampTemplateDef;
    customName?: string;
    shapeOverride?: EditorShape;
    inkOverride?: InkColor;
  } | null>(null);
  const [externalTabUpdate, setExternalTabUpdate] = useState(false);

  const canvasSvgRef = useRef<SVGSVGElement | null>(null);
  const centerStageRef = useRef<HTMLDivElement | null>(null);
  const queryAppliedRef = useRef(false);
  const lastTintedInkRef = useRef<string | null>(null);
  const prevFontTickRef = useRef(fontPickerFocusTick);

  // Open the Text/Font picker drawer (desktop) or sheet (mobile) when toolbar font name is clicked
  useEffect(() => {
    if (fontPickerFocusTick === prevFontTickRef.current) return;
    prevFontTickRef.current = fontPickerFocusTick;
    queueMicrotask(() => {
      if (window.innerWidth >= 1024) {
        setDesktopDrawerOpen(true);
      } else {
        setMobileSheet("text");
      }
    });
  }, [fontPickerFocusTick]);

  // 1. Hydrate Zustand store once on client mount
  useEffect(() => {
    if (!hydrated) {
      hydrateFromStorage();
    }
  }, [hydrated, hydrateFromStorage]);

  // 1b. Handle two open browser tabs safely via the storage event — never silently clobber
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DESIGN_STORAGE_KEY) return;
      setExternalTabUpdate(true);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Build starter document from an edition or template + optional Home quick-editor overrides
  const buildStarterFromIntent = useCallback(
    (intent: {
      universe?: StampUniverse;
      template?: StampTemplateDef;
      customName?: string;
      shapeOverride?: EditorShape;
      inkOverride?: InkColor;
    }) => {
      if (intent.template) {
        return structuredClone(intent.template.doc);
      }
      const u = intent.universe!;
      const baseDoc = buildStampDefaultEditorDoc(u.id, intent.customName);
      const nextShape = intent.shapeOverride ?? baseDoc.shape;
      const nextW =
        nextShape === "round"
          ? intent.shapeOverride
            ? 45
            : baseDoc.widthMm
          : nextShape === "oval"
            ? 55
            : baseDoc.widthMm;
      const nextH =
        nextShape === "round"
          ? nextW
          : nextShape === "oval"
            ? 35
            : baseDoc.heightMm;
      const nextInk =
        intent.inkOverride && !u.isInkless
          ? intent.inkOverride
          : baseDoc.inkColor;

      if (
        nextShape !== baseDoc.shape ||
        nextW !== baseDoc.widthMm ||
        nextH !== baseDoc.heightMm ||
        nextInk !== baseDoc.inkColor
      ) {
        return refitDocumentForTarget(baseDoc, {
          editionId: u.id,
          stampType: u.stampType,
          shape: nextShape,
          widthMm: nextW,
          heightMm: nextH,
          inkColor: nextInk,
          isInkless: u.isInkless,
          compactMinFontPt: u.compactMinFontPt,
          reservedZone: u.reservedZone ?? null,
        });
      }
      return baseDoc;
    },
    []
  );

  // 2. Apply deep-link query params (?template=, ?edition=, ?name=, ?ink=, ?type=, ?shape=, ?tab=) once after hydration
  //    Never silently overwrite an already-edited saved design — prompt with confirmation!
  useEffect(() => {
    if (!hydrated || queryAppliedRef.current) return;
    queryAppliedRef.current = true;

    const sp =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    const editionParam = sp.get("edition");
    const templateParam = sp.get("template");
    const nameParam = sp.get("name");
    const inkParam = sp.get("ink");
    const typeParam = sp.get("type");
    const shapeParam = sp.get("shape");
    const tabParam = sp.get("tab");

    const requestedTemplate = templateParam
      ? STAMP_TEMPLATES.find((t) => t.id === templateParam)
      : undefined;
    const requestedEdition = getStampUniverseById(editionParam);
    const validShape =
      shapeParam &&
      (["rectangle", "square", "round", "oval"] as EditorShape[]).includes(
        shapeParam as EditorShape
      )
        ? (shapeParam as EditorShape)
        : undefined;
    const validInk =
      inkParam && inkParam in INK_COLORS ? (inkParam as InkColor) : undefined;
    const cleanName =
      nameParam
        ?.replace(/[\u0000-\u001F\u007F]/g, "")
        .trim()
        .slice(0, 60) || undefined;

    if (requestedTemplate) {
      const intent = { template: requestedTemplate };
      if (dirty) {
        queueMicrotask(() => setPendingEdition(intent));
      } else {
        applyTemplate(buildStarterFromIntent(intent));
      }
    } else if (requestedEdition) {
      const intent = {
        universe: requestedEdition,
        customName: cleanName,
        shapeOverride: validShape,
        inkOverride: validInk,
      };
      const hasCustomOverride = Boolean(cleanName || validShape || validInk);
      if (dirty && (doc.editionId !== requestedEdition.id || hasCustomOverride)) {
        queueMicrotask(() => setPendingEdition(intent));
      } else if (doc.editionId !== requestedEdition.id || hasCustomOverride) {
        applyTemplate(buildStarterFromIntent(intent));
      }
    } else if (!dirty) {
      if (typeParam && isValidStampType(typeParam)) {
        setStampType(typeParam);
      }
      if (validShape) {
        setStampShape(validShape);
      }
    }

    if (
      tabParam &&
      (
        [
          "templates",
          "text",
          "elements",
          "uploads",
          "stamp",
          "layers",
        ] as StudioLeftTab[]
      ).includes(tabParam as StudioLeftTab)
    ) {
      setActiveTab(tabParam as StudioLeftTab);
    }
  }, [
    hydrated,
    dirty,
    doc.editionId,
    applyTemplate,
    buildStarterFromIntent,
    setStampType,
    setStampShape,
    setActiveTab,
  ]);

  // 3. Re-tint uploaded images automatically whenever inkColor changes
  useEffect(() => {
    if (!hydrated) return;
    if (lastTintedInkRef.current === doc.inkColor) return;
    lastTintedInkRef.current = doc.inkColor;

    const images = doc.objects.filter(
      (o): o is ImageEditorObject => o.type === "image"
    );
    if (images.length === 0) return;

    let cancelled = false;
    void (async () => {
      const patches: { id: string; patch: Partial<ImageEditorObject> }[] = [];
      for (const imgObj of images) {
        try {
          const res = await processUploadedStampImage({
            originalDataUrl: imgObj.originalDataUrl,
            inkColor: doc.inkColor,
            cropX: imgObj.cropX,
            cropY: imgObj.cropY,
            cropW: imgObj.cropW,
            cropH: imgObj.cropH,
            removeWhiteBg: imgObj.removeWhiteBg,
            threshold: imgObj.threshold,
            invert: imgObj.invert,
          });
          patches.push({
            id: imgObj.id,
            patch: { processedDataUrl: res.dataUrl },
          });
        } catch {
          // ignore individual decode failure
        }
      }
      if (!cancelled && patches.length > 0) {
        updateObjectsBatch(patches);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated, doc.inkColor, doc.objects, updateObjectsBatch]);

  // 4. Auto-fit zoom helper
  const handleFitZoom = useCallback(() => {
    const el = centerStageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const fit = computeFitZoom(
      rect.width - 26,
      rect.height - 26,
      doc.widthMm,
      doc.heightMm,
      calibratedPxPerMm,
      0.76
    );
    setZoom(fit);
    resetView();
  }, [doc.widthMm, doc.heightMm, calibratedPxPerMm, setZoom, resetView]);

  // Fit nicely on initial mount & when stamp size changes significantly
  useEffect(() => {
    if (!hydrated) return;
    const raf = window.requestAnimationFrame(() => {
      handleFitZoom();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [hydrated, doc.widthMm, doc.heightMm, handleFitZoom]);

  // 5. Global keyboard shortcuts (never fire while typing in form inputs!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isFormField || editingTextId !== null) return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && key === "c") {
        if (selectedIds.length > 0) {
          e.preventDefault();
          copySelected();
        }
        return;
      }
      if (mod && key === "v") {
        e.preventDefault();
        pasteClipboard();
        return;
      }
      if (mod && key === "d") {
        if (selectedIds.length > 0) {
          e.preventDefault();
          duplicateSelected();
        }
        return;
      }
      if (mod && key === "a") {
        e.preventDefault();
        selectAll();
        return;
      }
      if (mod && key === "g") {
        if (selectedIds.length >= 2) {
          e.preventDefault();
          groupSelected();
        }
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedIds.length > 0) {
          e.preventDefault();
          deleteSelected();
        }
        return;
      }
      if (e.key === "Escape") {
        setExportOpen(false);
        setCalibrateOpen(false);
        setShortcutsOpen(false);
        clearSelection();
        return;
      }

      if (
        selectedIds.length > 0 &&
        (e.key === "ArrowUp" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight")
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 1 : 0.1;
        if (e.key === "ArrowLeft") nudgeSelected(-step, 0);
        if (e.key === "ArrowRight") nudgeSelected(step, 0);
        if (e.key === "ArrowUp") nudgeSelected(0, -step);
        if (e.key === "ArrowDown") nudgeSelected(0, step);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    editingTextId,
    selectedIds.length,
    undo,
    redo,
    copySelected,
    pasteClipboard,
    duplicateSelected,
    selectAll,
    groupSelected,
    deleteSelected,
    clearSelection,
    nudgeSelected,
  ]);

  const profile = useMemo(() => resolveStampProfile(doc), [doc]);
  const legacyDesign = useMemo(() => editorDocToLegacyStampDesign(doc), [doc]);
  const effectivePreviewMode: StudioPreviewMode =
    previewMode === "3d" && !profile.universe.has360View
      ? "edit"
      : previewMode;

  const handleRequestQuote = () => {
    persistNow(doc);
    router.push("/quote");
  };

  return (
    <div className="flex w-full max-w-full flex-col overflow-x-clip bg-paper text-ink lg:h-[calc(100dvh-66px)] lg:min-h-[620px]">
      {/* ====================================================================
          SLIM TOP STUDIO BAR (Design name · Undo/Redo · Zoom · Modes · Quote)
         ==================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/15 bg-white px-2.5 py-2 sm:px-4">
        {/* Left: Design Name + Single Source of Truth Profile Badge */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <label className="sr-only" htmlFor="studio-design-name">
            Stamp design name
          </label>
          <input
            id="studio-design-name"
            type="text"
            value={doc.designName}
            title={doc.designName}
            onChange={(e) => setDesignName(e.target.value)}
            aria-label="Design name"
            className="w-32 min-w-0 truncate rounded border border-transparent bg-ink/[0.04] px-2 py-1 text-xs font-semibold text-ink hover:border-ink/20 focus:border-violet focus:bg-white focus:outline-none sm:w-40 sm:text-sm 2xl:w-48"
          />

          <span
            data-testid="stamp-profile-summary"
            title={profile.summary}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-ink/12 bg-ink/[0.03] px-2 py-1 font-mono text-[11px] text-ink/80 xl:inline-flex"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: profile.universe.swatchHex }}
            />
            {profile.summary}
          </span>

          {savedNoticeAt && (
            <span className="hidden items-center gap-1 font-mono text-[10px] text-emerald-700 md:inline-flex">
              <Check className="h-3 w-3" /> Saved
            </span>
          )}
        </div>

        {/* Center: Undo / Redo + Zoom + Preview Mode */}
        <div className="flex items-center gap-1.5">
          {/* Undo / Redo */}
          <div className="flex items-center rounded border border-ink/20 bg-white">
            <button
              type="button"
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              disabled={pastLen === 0}
              onClick={undo}
              className="flex h-8 w-8 items-center justify-center text-ink hover:bg-ink/8 disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <span className="h-4 w-px bg-ink/15" />
            <button
              type="button"
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
              disabled={futureLen === 0}
              onClick={redo}
              className="flex h-8 w-8 items-center justify-center text-ink hover:bg-ink/8 disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Zoom Controls (desktop / tablet) */}
          <div className="hidden items-center gap-0.5 rounded border border-ink/20 bg-white px-1 py-0.5 md:flex">
            <button
              type="button"
              title="Zoom out"
              aria-label="Zoom out"
              onClick={() => setZoom(zoom - 25)}
              className="flex h-7 w-7 items-center justify-center rounded text-ink hover:bg-ink/8"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span
              data-testid="studio-zoom-readout"
              className="w-11 text-center font-mono text-[11px] font-semibold text-ink"
            >
              {Math.round(zoom)}%
            </span>
            <button
              type="button"
              title="Zoom in"
              aria-label="Zoom in"
              onClick={() => setZoom(zoom + 25)}
              className="flex h-7 w-7 items-center justify-center rounded text-ink hover:bg-ink/8"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <span className="mx-0.5 h-4 w-px bg-ink/15" />
            <button
              type="button"
              title="Fit stamp to canvas"
              aria-label="Fit zoom"
              onClick={handleFitZoom}
              className="rounded px-1.5 py-1 font-mono text-[10px] font-semibold text-ink hover:bg-ink/8"
            >
              Fit
            </button>
            <button
              type="button"
              title="Actual 100% physical scale"
              aria-label="100 percent actual size"
              onClick={() => {
                setZoom(100);
                resetView();
              }}
              className={`rounded px-1.5 py-1 font-mono text-[10px] font-semibold ${
                Math.round(zoom) === 100
                  ? "bg-violet text-white"
                  : "text-ink hover:bg-ink/8"
              }`}
            >
              100%
            </button>
            <button
              type="button"
              title="Calibrate screen actual size with a bank card (85.6 × 54 mm)"
              aria-label="Calibrate screen size"
              onClick={() => setCalibrateOpen(true)}
              className="flex items-center gap-1 rounded px-1.5 py-1 font-mono text-[10px] font-medium text-violet hover:bg-violet/10"
            >
              <CreditCard className="h-3 w-3" />
              <span className="hidden 2xl:inline">Calibrate</span>
            </button>
          </div>

          {/* Preview Switcher: Edit | Test press | 360° 3D (shown only on stamps with a working 360 view) */}
          <div className="hidden items-center rounded border border-ink/20 bg-ink/[0.03] p-0.5 sm:flex">
            {(
              [
                ["edit", "Edit", Pencil],
                ["press", "Test press", Stamp],
                ...(profile.universe.has360View
                  ? ([["3d", "360° 3D", Box]] as const)
                  : []),
              ] as [
                StudioPreviewMode,
                string,
                ComponentType<{ className?: string }>,
              ][]
            ).map(([mode, lbl, Icon]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPreviewMode(mode)}
                className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
                  effectivePreviewMode === mode
                    ? "bg-ink text-white"
                    : "text-ink/75 hover:text-ink"
                }`}
              >
                <Icon className="h-3 w-3" />
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Shortcuts, Reset, Export, Request Quote */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            title="Keyboard shortcuts"
            aria-label="Keyboard shortcuts"
            onClick={() => setShortcutsOpen(true)}
            className="hidden h-8 w-8 items-center justify-center rounded border border-ink/20 text-ink hover:border-violet sm:flex"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Reset stamp to default"
            aria-label="Reset stamp"
            onClick={() => resetDesign(doc.stampType)}
            className="hidden h-8 w-8 items-center justify-center rounded border border-ink/20 text-ink hover:border-red-ink hover:text-red-ink md:flex"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Download or export stamp"
            aria-label="Download"
            onClick={() => setExportOpen(true)}
            className="flex h-8 items-center gap-1.5 rounded border border-ink/25 bg-white px-2.5 text-xs font-semibold text-ink hover:border-violet"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>
          <button
            type="button"
            onClick={handleRequestQuote}
            className="flex h-8 items-center gap-1 rounded bg-violet px-3 text-xs font-semibold text-white hover:bg-violet/90"
          >
            <span>Request a quote</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {externalTabUpdate && (
        <div
          role="status"
          data-testid="multitab-sync-banner"
          className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-violet bg-violet/10 px-4 py-2.5 text-ink"
        >
          <p className="text-xs font-semibold">
            Your saved stamp was updated in another open tab. Load the latest
            version or keep editing this tab.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                reloadFromStorage();
                setExternalTabUpdate(false);
              }}
              className="rounded bg-violet px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet/90"
            >
              Load latest
            </button>
            <button
              type="button"
              onClick={() => setExternalTabUpdate(false)}
              className="rounded border border-ink/30 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-ink/5"
            >
              Keep this tab
            </button>
          </div>
        </div>
      )}

      {pendingEdition && (
        <div
          role="alertdialog"
          data-testid="replace-design-dialog"
          aria-label="Replace edited design confirmation"
          className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink bg-butter px-4 py-2.5 text-ink"
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold">
              Replace your saved design with &ldquo;
              {pendingEdition.template
                ? pendingEdition.template.name
                : pendingEdition.customName
                  ? `${pendingEdition.universe?.title} — ${pendingEdition.customName}`
                  : pendingEdition.universe?.title}
              &rdquo;
              {pendingEdition.universe
                ? ` (${pendingEdition.universe.sampleSizeLabel})`
                : ""}
              ?
            </p>
            <p className="text-xs text-ink/80">
              You can press Undo (Ctrl+Z) anytime to restore your previous
              layout.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                applyTemplate(buildStarterFromIntent(pendingEdition));
                setPendingEdition(null);
              }}
              className="rounded bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink/90"
            >
              Replace design
            </button>
            <button
              type="button"
              onClick={() => setPendingEdition(null)}
              className="rounded border border-ink/35 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-ink/5"
            >
              Keep my design
            </button>
          </div>
        </div>
      )}

      {switchedFromEditedEditionId && (
        <div
          role="status"
          data-testid="refit-sample-banner"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/20 bg-[#f6f4ee] px-4 py-2 text-ink"
        >
          <p className="text-xs font-medium">
            Kept your text and logo and refitted them for{" "}
            <strong>{profile.universe.title}</strong> ({profile.sizeLabel}).
            Press Undo (Ctrl+Z) anytime to revert.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-testid="use-stamp-sample-btn"
              onClick={() => applyEditionSample(profile.universe.id)}
              className="rounded bg-ink px-3 py-1 text-xs font-semibold text-white hover:bg-ink/90"
            >
              Use this stamp&apos;s sample
            </button>
            <button
              type="button"
              onClick={dismissEditionSamplePrompt}
              className="rounded border border-ink/25 bg-white px-2.5 py-1 text-xs font-medium text-ink hover:bg-ink/5"
            >
              Keep mine
            </button>
          </div>
        </div>
      )}

      {quotaExceeded && (
        <div
          role="status"
          className="border-b border-amber-400 bg-butter px-4 py-1.5 text-xs font-medium text-ink"
        >
          Large logo exceeded browser localStorage quota — layout and settings remain saved.
        </div>
      )}

      {/* ====================================================================
          MAIN 3-PANE DESKTOP WORKSPACE / CANVAS-FIRST MOBILE WORKSPACE
         ==================================================================== */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* DESKTOP LEFT ICON RAIL */}
        <nav
          aria-label="Editor tools"
          className="hidden w-[70px] shrink-0 flex-col items-center gap-1 border-r border-ink/15 bg-white py-2 lg:flex"
        >
          {LEFT_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id && desktopDrawerOpen;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (activeTab === id && desktopDrawerOpen) {
                    setDesktopDrawerOpen(false);
                  } else {
                    setActiveTab(id);
                    setDesktopDrawerOpen(true);
                  }
                }}
                aria-pressed={active}
                className={`flex w-[58px] flex-col items-center justify-center gap-1 rounded py-2 text-[10px] font-semibold transition-colors ${
                  active
                    ? "bg-violet text-white"
                    : "text-ink/75 hover:bg-ink/6 hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* DESKTOP LEFT EXPANDED TOOL PANEL */}
        {desktopDrawerOpen && (
          <aside
            aria-label={`${activeTab} panel`}
            className="hidden w-[290px] shrink-0 flex-col border-r border-ink/15 bg-white lg:flex"
          >
            <LeftSidebarPanels activeTab={activeTab} />
          </aside>
        )}

        {/* CENTER CANVAS STAGE (Fills cleanly down to bottom tab bar on mobile with guaranteed min-height!) */}
        <section
          ref={centerStageRef}
          aria-label="Stamp canvas stage"
          className="relative flex min-h-[380px] w-full min-w-0 flex-1 flex-col overflow-hidden bg-[#ECEEF1] lg:h-auto lg:min-h-0 lg:flex-1"
        >
          {/* Mobile quick strip for stamp info + zoom Fit + preview mode */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-ink/10 bg-white/90 px-2.5 py-1.5 text-[11px] lg:hidden">
            <span className="truncate font-mono text-[10px] font-medium text-ink/80">
              {profile.typeLabel} · {profile.sizeLabel}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Fit stamp to screen"
                onClick={handleFitZoom}
                className="flex items-center gap-1 rounded border border-ink/20 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink"
              >
                <Maximize className="h-3 w-3" /> {Math.round(zoom)}%
              </button>
              <button
                type="button"
                onClick={() =>
                  setPreviewMode(
                    effectivePreviewMode === "edit"
                      ? "press"
                      : effectivePreviewMode === "press" &&
                          profile.universe.has360View
                        ? "3d"
                        : "edit"
                  )
                }
                className="rounded bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold text-white"
              >
                {effectivePreviewMode === "edit"
                  ? "Test press"
                  : effectivePreviewMode === "press" &&
                      profile.universe.has360View
                    ? "360° 3D"
                    : "Edit"}
              </button>
            </div>
          </div>

          {/* Active Center View — explicit flex container so EditorCanvas always fills 100% */}
          <div className="relative flex min-h-[320px] flex-1 flex-col lg:min-h-0">
            {effectivePreviewMode === "edit" && (
              <EditorCanvas svgRef={canvasSvgRef} />
            )}

            {effectivePreviewMode === "press" && (
              <div className="flex h-full w-full items-center justify-center overflow-y-auto p-4">
                <div className="w-full max-w-xl">
                  <StampPressStage
                    design={legacyDesign}
                    initialPrinted={true}
                    showControls={true}
                    showPrimaryStampButton={true}
                    bandText={
                      doc.stampType === "date-stamp"
                        ? bandDateText
                        : doc.stampType === "numbering-stamp"
                          ? bandCounterText
                          : undefined
                    }
                    onBandTextChange={(val) => {
                      if (doc.stampType === "date-stamp") setBandDateText(val);
                      else if (doc.stampType === "numbering-stamp")
                        setBandCounterText(val);
                    }}
                  />
                </div>
              </div>
            )}

            {effectivePreviewMode === "3d" && profile.universe.has360View && (
              <div
                className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-4"
                style={{
                  background: `radial-gradient(circle at 50% 42%, ${profile.universe.bgCenter}, ${profile.universe.bgEdge})`,
                }}
              >
                <div className="h-full max-h-[460px] w-full max-w-xl">
                  <Hero3DStampStage
                    universe={profile.universe}
                    pressSignal={pressSignal3D}
                    direction={1}
                    parallaxX={0}
                    parallaxY={0}
                    heightClass="h-full min-h-[300px]"
                  />
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <span className="rounded border border-white/25 bg-black/55 px-3 py-1 font-mono text-[11px] text-white">
                    {profile.summary}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playUniqueStampSound(profile.universe.id, doc.stampType);
                      setPressSignal3D((n) => n + 1);
                    }}
                    className="rounded bg-white px-3 py-1 text-xs font-semibold text-ink hover:bg-white/90"
                  >
                    Press 3D stamp
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* DESKTOP RIGHT PROPERTIES INSPECTOR */}
        <aside
          aria-label="Object properties and print check"
          className="hidden w-[292px] shrink-0 flex-col border-l border-ink/15 bg-white lg:flex"
        >
          <RightPropertiesPanel />
        </aside>

        {/* ====================================================================
            MOBILE BOTTOM SHEET (Never hides the canvas / selected object!)
           ==================================================================== */}
        {mobileSheet && (
          <div
            role="region"
            aria-label={`${mobileSheet} mobile sheet`}
            className="fixed inset-x-0 bottom-[60px] z-30 flex h-[34dvh] max-h-[300px] flex-col border-t-2 border-ink bg-white shadow-2xl lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-3 py-1.5">
              <span className="font-mono text-[11px] font-bold tracking-wider text-ink uppercase">
                {mobileSheet === "properties" ? "Properties & Print Check" : mobileSheet}
              </span>
              <button
                type="button"
                aria-label="Close tool panel"
                onClick={() => setMobileSheet(null)}
                className="flex h-8 w-8 items-center justify-center rounded text-ink/70 hover:bg-ink/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {mobileSheet === "properties" ? (
                <RightPropertiesPanel />
              ) : (
                <LeftSidebarPanels
                  activeTab={mobileSheet}
                  onActionCompleteMobile={() => setMobileSheet(null)}
                />
              )}
            </div>
          </div>
        )}

        {/* MOBILE FIXED BOTTOM ICON TOOLBAR (44px+ touch targets) */}
        <nav
          aria-label="Mobile studio tools"
          className="fixed inset-x-0 bottom-0 z-40 grid h-[60px] grid-cols-7 border-t-2 border-ink bg-white lg:hidden"
        >
          {LEFT_TABS.map(({ id, label, Icon }) => {
            const active = mobileSheet === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileSheet(active ? null : id);
                }}
                aria-label={label}
                aria-pressed={active}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[9px] font-semibold ${
                  active ? "bg-violet text-white" : "text-ink/80"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() =>
              setMobileSheet(mobileSheet === "properties" ? null : "properties")
            }
            aria-label="Properties"
            aria-pressed={mobileSheet === "properties"}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[9px] font-semibold ${
              mobileSheet === "properties" ? "bg-violet text-white" : "text-ink/80"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Props</span>
          </button>
        </nav>

        {/* Bottom spacer on mobile so fixed bar doesn't overlap footer */}
        <div className="h-[62px] lg:hidden" aria-hidden="true" />
      </div>

      {/* Modals */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
      />
      <CalibrationModal
        open={calibrateOpen}
        onClose={() => setCalibrateOpen(false)}
      />
      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
