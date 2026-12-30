"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Lock,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Trash2,
  Type,
  Unlock,
  Upload,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { StampSvgDocument } from "@/components/editor/StampSvgDocument";
import { PRINTABLE_ICONS } from "@/lib/editor/elements";
import {
  EDITOR_FONTS,
  FONT_CATEGORY_LABELS,
  FontCategory,
  getFontById,
  getFontLoadRevision,
  getNearestSupportedWeight,
  getRecentFonts,
  loadFontVariant,
  loadGoogleFont,
  pushRecentFont,
  subscribeFontLoads,
} from "@/lib/editor/fonts";
import { processUploadedStampImage } from "@/lib/editor/imageProcessor";
import { validateAndSanitizeUploadedFile } from "@/lib/security/uploadSecurity";
import { SAMPLE_PRINT_LIMITS } from "@/lib/editor/printLimits";
import { formatLocalTodayStampDate } from "@/lib/editor/stampDefaults";
import {
  STAMP_TEMPLATES,
  StampTemplateDef,
  TEMPLATE_CATEGORY_LABELS,
  TemplateCategory,
} from "@/lib/editor/templates";
import {
  BorderEditorObject,
  EDITOR_SHAPE_LABELS,
  EDITOR_SIZE_PRESETS,
  EditorShape,
  FrameStyle,
  LineStyle,
  ShapeKind,
} from "@/lib/editor/types";
import { StudioLeftTab, useEditorStore } from "@/lib/editor/useEditorStore";
import {
  INK_COLORS,
  InkColor,
  formatDimensions,
} from "@/lib/stampTypes";
import {
  STAMP_UNIVERSES,
  getStampUniverseForDesign,
} from "@/lib/stampUniverses";

interface UploadedAsset {
  id: string;
  fileName: string;
  originalDataUrl: string;
  processedDataUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

const QUICK_FIELDS: {
  label: string;
  text: string;
  fontId: string;
  sizePt: number;
  weight: number;
}[] = [
  {
    label: "Company name",
    text: "KAVERI PRINT WORKS LLP",
    fontId: "playfair-display",
    sizePt: 11,
    weight: 700,
  },
  {
    label: "Address",
    text: "14 Industrial Estate, Sample Nagar, Bengaluru 560001",
    fontId: "inter",
    sizePt: 7.5,
    weight: 400,
  },
  {
    label: "GSTIN",
    text: "GSTIN: 29XXXXX0000X1Z5",
    fontId: "ibm-plex-mono",
    sizePt: 8.5,
    weight: 600,
  },
  {
    label: "Phone",
    text: "Mob: +91 90000 00000 (Sample)",
    fontId: "inter",
    sizePt: 8,
    weight: 500,
  },
  {
    label: "Email",
    text: "desk@sample-business.example",
    fontId: "inter",
    sizePt: 8,
    weight: 500,
  },
  {
    label: "Designation",
    text: "Authorized Signatory",
    fontId: "inter",
    sizePt: 9,
    weight: 600,
  },
  {
    label: "Date",
    text: "Date: ____ / ____ / 202_",
    fontId: "ibm-plex-mono",
    sizePt: 8.5,
    weight: 600,
  },
];

const LINE_STYLES: { id: LineStyle; label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "dashed", label: "Dashed" },
  { id: "dotted", label: "Dotted" },
  { id: "double", label: "Double" },
  { id: "wavy", label: "Wavy" },
];

const SHAPE_OPTIONS: { kind: ShapeKind; label: string }[] = [
  { kind: "rectangle", label: "Rectangle" },
  { kind: "rounded-rectangle", label: "Rounded" },
  { kind: "circle", label: "Circle" },
  { kind: "oval", label: "Oval" },
  { kind: "star", label: "Star" },
  { kind: "shield", label: "Shield" },
  { kind: "ribbon", label: "Ribbon" },
];

const FRAME_STYLES: { id: FrameStyle; label: string }[] = [
  { id: "none", label: "None" },
  { id: "single", label: "Single" },
  { id: "double", label: "Double" },
  { id: "thick-thin", label: "Thick-thin" },
  { id: "dashed", label: "Dashed" },
  { id: "dotted", label: "Dotted" },
  { id: "scalloped", label: "Scalloped" },
  { id: "rope", label: "Rope" },
  { id: "perforated", label: "Perforated" },
];

const INKS: InkColor[] = ["violet", "black", "blue", "red", "green"];
const EDITOR_SHAPES: EditorShape[] = ["rectangle", "square", "round", "oval"];

interface LeftSidebarPanelsProps {
  activeTab: StudioLeftTab;
  onActionCompleteMobile?: () => void;
}

export function LeftSidebarPanels({
  activeTab,
  onActionCompleteMobile,
}: LeftSidebarPanelsProps) {
  const doc = useEditorStore((s) => s.document);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const dirty = useEditorStore((s) => s.dirty);
  const switchedFromEditedEditionId = useEditorStore(
    (s) => s.switchedFromEditedEditionId
  );
  const bandDateText = useEditorStore((s) => s.bandDateText);
  const bandCounterText = useEditorStore((s) => s.bandCounterText);
  const applyTemplate = useEditorStore((s) => s.applyTemplate);
  const applyEditionSample = useEditorStore((s) => s.applyEditionSample);
  const setBandDateText = useEditorStore((s) => s.setBandDateText);
  const setBandCounterText = useEditorStore((s) => s.setBandCounterText);
  const addObject = useEditorStore((s) => s.addObject);
  const updateObject = useEditorStore((s) => s.updateObject);
  const selectIds = useEditorStore((s) => s.selectIds);
  const toggleSelectId = useEditorStore((s) => s.toggleSelectId);
  const selectStampEdition = useEditorStore((s) => s.selectStampEdition);
  const setStampShape = useEditorStore((s) => s.setStampShape);
  const setStampDimensions = useEditorStore((s) => s.setStampDimensions);
  const setCornerRadius = useEditorStore((s) => s.setCornerRadius);
  const setPrimaryBorder = useEditorStore((s) => s.setPrimaryBorder);
  const setPrimaryFrameStyle = useEditorStore((s) => s.setPrimaryFrameStyle);
  const setInkColor = useEditorStore((s) => s.setInkColor);
  const reorderLayer = useEditorStore((s) => s.reorderLayer);
  const toggleLock = useEditorStore((s) => s.toggleLock);
  const toggleHidden = useEditorStore((s) => s.toggleHidden);
  const renameObject = useEditorStore((s) => s.renameObject);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);
  const fontPickerFocusTick = useEditorStore((s) => s.fontPickerFocusTick);
  const fontSearchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (fontPickerFocusTick === 0 || activeTab !== "text") return;
    const raf = window.requestAnimationFrame(() => {
      fontSearchInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [fontPickerFocusTick, activeTab]);

  // Templates state
  const [tplCategory, setTplCategory] = useState<TemplateCategory>("all");
  const [tplSearch, setTplSearch] = useState("");
  const [pendingTemplate, setPendingTemplate] =
    useState<StampTemplateDef | null>(null);

  // Fonts state
  const [fontCategory, setFontCategory] = useState<FontCategory | "all">("all");
  const [fontSearch, setFontSearch] = useState("");
  const [fontPreviewText, setFontPreviewText] = useState("");
  const [recentFonts, setRecentFonts] = useState<string[]>(() =>
    getRecentFonts()
  );

  // Elements search state
  const [elementSearch, setElementSearch] = useState("");

  // Uploads state
  const [uploads, setUploads] = useState<UploadedAsset[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Layers drag & rename state
  const [dragLayerId, setDragLayerId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const selectedTextObj = useMemo(() => {
    if (selectedIds.length !== 1) return null;
    const found = doc.objects.find((o) => o.id === selectedIds[0]);
    if (found && (found.type === "text" || found.type === "curved-text")) {
      return found;
    }
    return null;
  }, [doc.objects, selectedIds]);

  const primaryBorder = useMemo(
    () =>
      doc.objects.find(
        (o): o is BorderEditorObject => o.type === "border"
      ) ?? null,
    [doc.objects]
  );

  // ---------------- TEMPLATES TAB ----------------
  const filteredTemplates = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    return STAMP_TEMPLATES.filter((t) => {
      if (tplCategory !== "all" && t.category !== tplCategory) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.doc.shape.toLowerCase().includes(q)
      );
    });
  }, [tplCategory, tplSearch]);

  const handleSelectTemplate = (tpl: StampTemplateDef) => {
    if (dirty) {
      setPendingTemplate(tpl);
      return;
    }
    applyTemplate(tpl.doc);
    onActionCompleteMobile?.();
  };

  // ---------------- TEXT & FONTS TAB ----------------
  // Subscribe to FontFace loads so picker rows repaint in their real typeface as soon as loaded
  useSyncExternalStore(subscribeFontLoads, getFontLoadRevision, () => 0);

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return EDITOR_FONTS.filter((f) => {
      if (fontCategory !== "all" && f.category !== fontCategory) return false;
      if (!q) return true;
      return (
        f.label.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [fontCategory, fontSearch]);

  // Load real /api/font-file preview weights for visible picker fonts when the Text tab is open
  useEffect(() => {
    if (activeTab !== "text") return;
    filteredFonts.forEach((f) => {
      void loadFontVariant(f.id, 400, false);
      const semi = getNearestSupportedWeight(f.id, 600);
      if (semi !== 400) void loadFontVariant(f.id, semi, false);
    });
  }, [activeTab, filteredFonts]);

  const addStraightText = (
    text = "New stamp line",
    fontId = "inter",
    fontSizePt = 10,
    fontWeight = 700
  ) => {
    loadGoogleFont(fontId);
    const boxW = Math.max(14, Number((doc.widthMm - 6).toFixed(1)));
    const boxH = Math.max(4.5, Number((fontSizePt * 0.3528 * 1.45).toFixed(1)));
    addObject({
      type: "text",
      name: text.slice(0, 22),
      x: Number(((doc.widthMm - boxW) / 2).toFixed(2)),
      y: Number(((doc.heightMm - boxH) / 2).toFixed(2)),
      width: boxW,
      height: boxH,
      rotation: 0,
      locked: false,
      hidden: false,
      text,
      fontId,
      fontSizePt,
      fontWeight: getNearestSupportedWeight(fontId, fontWeight),
      italic: false,
      underline: false,
      align: "center",
      letterSpacingMm: 0.1,
      lineHeight: 1.2,
      scaleX: 1,
      textCase: "none",
      inverted: false,
    });
    onActionCompleteMobile?.();
  };

  const addCurvedText = (placement: "top" | "bottom") => {
    const minDim = Math.min(doc.widthMm, doc.heightMm);
    const radiusMm = Math.max(7, Number((minDim / 2 - 4.2).toFixed(1)));
    addObject({
      type: "curved-text",
      name: placement === "top" ? "Top curved text" : "Bottom curved text",
      x: Number((doc.widthMm / 2 - radiusMm).toFixed(2)),
      y: Number((doc.heightMm / 2 - radiusMm).toFixed(2)),
      width: Number((radiusMm * 2).toFixed(2)),
      height: Number((radiusMm * 2).toFixed(2)),
      rotation: 0,
      locked: false,
      hidden: false,
      text: placement === "top" ? "FOR KAVERI PRINT WORKS" : "BENGALURU · INDIA",
      fontId: "inter",
      fontSizePt: 8.5,
      fontWeight: 700,
      italic: false,
      placement,
      radiusMm,
      startAngleDeg: 0,
      arcSweepDeg: 145,
      letterSpacingMm: 0.25,
      flip: false,
      textCase: "uppercase",
    });
    onActionCompleteMobile?.();
  };

  const applyFontChoice = (fontId: string) => {
    loadGoogleFont(fontId);
    setRecentFonts(pushRecentFont(fontId));
    const fontDef = getFontById(fontId);

    if (selectedTextObj) {
      const nextWeight = getNearestSupportedWeight(
        fontId,
        selectedTextObj.fontWeight
      );
      const nextSize =
        fontDef.category === "signature" &&
        selectedTextObj.fontSizePt < SAMPLE_PRINT_LIMITS.minSignatureFontPt
          ? SAMPLE_PRINT_LIMITS.minSignatureFontPt
          : selectedTextObj.fontSizePt;
      updateObject(selectedTextObj.id, {
        fontId,
        fontWeight: nextWeight,
        fontSizePt: nextSize,
        italic: fontDef.hasItalic ? selectedTextObj.italic : false,
      });
    } else {
      addStraightText(
        fontDef.sampleText ?? "Kaveri Print Works",
        fontId,
        fontDef.category === "signature" ? 12 : 10,
        fontDef.weights[fontDef.weights.length - 1] ?? 400
      );
    }
  };

  // ---------------- ELEMENTS TAB ----------------
  const filteredIcons = useMemo(() => {
    const q = elementSearch.trim().toLowerCase();
    return PRINTABLE_ICONS.filter((ic) => {
      if (ic.category === "separator") return false;
      if (!q) return true;
      return (
        ic.label.toLowerCase().includes(q) ||
        ic.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [elementSearch]);

  const separatorIcons = useMemo(
    () => PRINTABLE_ICONS.filter((ic) => ic.category === "separator"),
    []
  );

  const addLineElement = (lineStyle: LineStyle) => {
    const w = Math.max(12, Number((doc.widthMm * 0.68).toFixed(1)));
    addObject({
      type: "line",
      name: `${lineStyle[0].toUpperCase()}${lineStyle.slice(1)} line`,
      x: Number(((doc.widthMm - w) / 2).toFixed(2)),
      y: Number((doc.heightMm / 2 - 1).toFixed(2)),
      width: w,
      height: 2,
      rotation: 0,
      locked: false,
      hidden: false,
      lineStyle,
      strokeMm: 0.45,
    });
    onActionCompleteMobile?.();
  };

  const addShapeElement = (kind: ShapeKind, label?: string) => {
    const isWide =
      kind === "date-box" ||
      kind === "signature-line" ||
      kind === "write-line" ||
      kind === "ribbon";
    const w = isWide
      ? Math.max(16, Number((doc.widthMm * 0.62).toFixed(1)))
      : Math.min(14, Number((Math.min(doc.widthMm, doc.heightMm) * 0.36).toFixed(1)));
    const h =
      kind === "signature-line" || kind === "write-line"
        ? 6
        : kind === "date-box"
        ? 8.5
        : kind === "ribbon"
        ? 8
        : w;

    addObject({
      type: "shape",
      name: label ?? kind.replace("-", " "),
      x: Number(((doc.widthMm - w) / 2).toFixed(2)),
      y: Number(((doc.heightMm - h) / 2).toFixed(2)),
      width: w,
      height: h,
      rotation: 0,
      locked: false,
      hidden: false,
      shapeKind: kind,
      strokeMm: 0.45,
      filled: kind === "star",
      cornerRadiusMm: kind === "rounded-rectangle" ? 2 : 0.8,
      label:
        kind === "date-box"
          ? "DATE"
          : kind === "signature-line"
          ? "Authorized Signatory"
          : kind === "write-line"
          ? "No."
          : undefined,
    });
    onActionCompleteMobile?.();
  };

  const addIconElement = (iconId: string, label: string, sizeMm = 7) => {
    addObject({
      type: "icon",
      name: label,
      x: Number(((doc.widthMm - sizeMm) / 2).toFixed(2)),
      y: Number(((doc.heightMm - sizeMm) / 2).toFixed(2)),
      width: sizeMm,
      height: sizeMm,
      rotation: 0,
      locked: false,
      hidden: false,
      iconId,
      flipX: false,
      flipY: false,
    });
    onActionCompleteMobile?.();
  };

  const addSeparatorPair = (iconId: string, label: string) => {
    const size = 3.6;
    const minDim = Math.min(doc.widthMm, doc.heightMm);
    const offset = Math.max(6, minDim * 0.32);
    const cy = doc.heightMm / 2 - size / 2;
    addObject({
      type: "icon",
      name: `${label} left`,
      x: Number((doc.widthMm / 2 - offset - size / 2).toFixed(2)),
      y: Number(cy.toFixed(2)),
      width: size,
      height: size,
      rotation: 0,
      locked: false,
      hidden: false,
      iconId,
      flipX: false,
      flipY: false,
    });
    addObject({
      type: "icon",
      name: `${label} right`,
      x: Number((doc.widthMm / 2 + offset - size / 2).toFixed(2)),
      y: Number(cy.toFixed(2)),
      width: size,
      height: size,
      rotation: 0,
      locked: false,
      hidden: false,
      iconId,
      flipX: false,
      flipY: false,
    });
    onActionCompleteMobile?.();
  };

  const addQrElement = () => {
    const size = Math.max(
      SAMPLE_PRINT_LIMITS.minQrMm,
      Math.min(18, Math.floor(Math.min(doc.widthMm, doc.heightMm) - 4))
    );
    const finalSize = Math.max(SAMPLE_PRINT_LIMITS.minQrMm, size);
    addObject({
      type: "qr",
      name: "QR Code",
      x: Number(((doc.widthMm - finalSize) / 2).toFixed(2)),
      y: Number(((doc.heightMm - finalSize) / 2).toFixed(2)),
      width: finalSize,
      height: finalSize,
      rotation: 0,
      locked: false,
      hidden: false,
      value: "https://stampcraft-demo.example",
      errorCorrection: "M",
    });
    onActionCompleteMobile?.();
  };

  // ---------------- UPLOADS TAB ----------------
  const insertUploadedAsset = (asset: UploadedAsset) => {
    const aspect = asset.naturalWidth / Math.max(1, asset.naturalHeight);
    const targetMax = Math.min(
      14,
      Math.max(8, Math.min(doc.widthMm, doc.heightMm) * 0.42)
    );
    const w = aspect >= 1 ? targetMax : Number((targetMax * aspect).toFixed(2));
    const h = aspect >= 1 ? Number((targetMax / aspect).toFixed(2)) : targetMax;

    addObject({
      type: "image",
      name: asset.fileName.replace(/\.[^.]+$/, "").slice(0, 22) || "Logo",
      x: Number(((doc.widthMm - w) / 2).toFixed(2)),
      y: Number(((doc.heightMm - h) / 2).toFixed(2)),
      width: w,
      height: h,
      rotation: 0,
      locked: false,
      hidden: false,
      fileName: asset.fileName,
      originalDataUrl: asset.originalDataUrl,
      processedDataUrl: asset.processedDataUrl,
      naturalWidth: asset.naturalWidth,
      naturalHeight: asset.naturalHeight,
      cropX: 0,
      cropY: 0,
      cropW: 1,
      cropH: 1,
      removeWhiteBg: true,
      threshold: 0,
      invert: false,
      flipX: false,
      flipY: false,
    });
    onActionCompleteMobile?.();
  };

  const handleFilesSelected = async (files: FileList | File[]) => {
    setUploadError(null);
    const list = Array.from(files);
    if (list.length === 0) return;

    setUploading(true);
    try {
      for (const file of list) {
        const checked = await validateAndSanitizeUploadedFile(file);
        if (!checked.ok) {
          setUploadError(checked.error);
          continue;
        }

        const originalDataUrl = checked.safeDataUrl;

        const processed = await processUploadedStampImage({
          originalDataUrl,
          inkColor: doc.inkColor,
          cropX: 0,
          cropY: 0,
          cropW: 1,
          cropH: 1,
          removeWhiteBg: true,
          threshold: 0,
          invert: false,
        });

        const asset: UploadedAsset = {
          id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name.slice(0, 120),
          originalDataUrl,
          processedDataUrl: processed.dataUrl,
          naturalWidth: processed.naturalWidth,
          naturalHeight: processed.naturalHeight,
        };

        setUploads((prev) => [asset, ...prev]);
        insertUploadedAsset(asset);
      }
    } catch {
      setUploadError(
        "Could not process one of the files. Try a valid PNG, JPG, or SVG under 2 MB."
      );
    } finally {
      setUploading(false);
    }
  };

  // ---------------- LAYERS TAB ----------------
  const layersTopDown = useMemo(
    () => [...doc.objects].sort((a, b) => b.zIndex - a.zIndex),
    [doc.objects]
  );

  // =========================================================================
  // RENDER ACTIVE TAB CONTENT
  // =========================================================================

  if (activeTab === "templates") {
    return (
      <div className="flex h-full flex-col">
        <div className="border-b border-ink/10 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink/45" />
            <input
              type="search"
              value={tplSearch}
              onChange={(e) => setTplSearch(e.target.value)}
              placeholder="Search 24 templates…"
              aria-label="Search stamp templates"
              className="w-full rounded border border-ink/20 bg-white py-1.5 pr-2.5 pl-8 text-xs text-ink focus:border-violet focus:outline-none"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1">
            {(Object.keys(TEMPLATE_CATEGORY_LABELS) as TemplateCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTplCategory(cat)}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    tplCategory === cat
                      ? "bg-violet text-white"
                      : "bg-ink/5 text-ink/75 hover:bg-ink/10"
                  }`}
                >
                  {TEMPLATE_CATEGORY_LABELS[cat]}
                </button>
              )
            )}
          </div>
        </div>

        {pendingTemplate && (
          <div
            role="alertdialog"
            aria-label="Replace edited design confirmation"
            className="mx-3 mt-3 rounded border-2 border-ink bg-butter p-3 text-ink"
          >
            <p className="text-xs font-semibold">
              Replace current edited design with &ldquo;{pendingTemplate.name}&rdquo;?
            </p>
            <p className="mt-1 text-[11px] text-ink/80">
              You can press Undo (Ctrl+Z) anytime to restore your previous layout.
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  applyTemplate(pendingTemplate.doc);
                  setPendingTemplate(null);
                  onActionCompleteMobile?.();
                }}
                className="rounded bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink/90"
              >
                Replace design
              </button>
              <button
                type="button"
                onClick={() => setPendingTemplate(null)}
                className="rounded border border-ink/30 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-ink/5"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
          {filteredTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleSelectTemplate(tpl)}
              className="group block w-full rounded border border-ink/15 bg-white p-2.5 text-left transition-all hover:border-violet hover:shadow-sm"
            >
              <div className="flex h-24 w-full items-center justify-center rounded bg-[#F7F7F9] p-2">
                <StampSvgDocument
                  doc={tpl.doc}
                  roughInk={false}
                  className="max-h-20 max-w-full"
                />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-ink group-hover:text-violet">
                  {tpl.name}
                </span>
                <span className="shrink-0 rounded bg-ink/5 px-1.5 py-0.5 font-mono text-[10px] text-ink/70">
                  {formatDimensions({
                    shape: tpl.doc.shape,
                    widthMm: tpl.doc.widthMm,
                    heightMm: tpl.doc.heightMm,
                  })}
                </span>
              </div>
            </button>
          ))}
          {filteredTemplates.length === 0 && (
            <p className="py-6 text-center text-xs text-ink/55">
              No templates match &ldquo;{tplSearch}&rdquo;.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === "text") {
    const activePreviewStr =
      fontPreviewText.trim() ||
      selectedTextObj?.text ||
      "Kaveri Print Works";

    return (
      <div className="flex h-full flex-col overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => addStraightText()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded bg-violet px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet/90"
          >
            <Plus className="h-3.5 w-3.5" />
            Add text
          </button>
          <button
            type="button"
            onClick={() => addCurvedText("top")}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded border border-ink/25 bg-white px-2.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-violet hover:text-violet"
          >
            <Type className="h-3.5 w-3.5" />
            Curved arc
          </button>
        </div>

        {(doc.shape === "round" || doc.shape === "oval") && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => addCurvedText("top")}
              className="rounded border border-ink/15 bg-ink/[0.03] px-2 py-1.5 text-[11px] font-medium text-ink hover:border-violet"
            >
              + Top curved text
            </button>
            <button
              type="button"
              onClick={() => addCurvedText("bottom")}
              className="rounded border border-ink/15 bg-ink/[0.03] px-2 py-1.5 text-[11px] font-medium text-ink hover:border-violet"
            >
              + Bottom curved text
            </button>
          </div>
        )}

        {/* Quick smart fields */}
        <div className="mt-4">
          <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
            Quick fields (sample)
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {QUICK_FIELDS.map((qf) => (
              <button
                key={qf.label}
                type="button"
                onClick={() =>
                  addStraightText(qf.text, qf.fontId, qf.sizePt, qf.weight)
                }
                className="rounded border border-ink/15 bg-white px-2 py-1 text-[11px] font-medium text-ink hover:border-violet hover:bg-violet/5"
              >
                + {qf.label}
              </button>
            ))}
          </div>
        </div>

        {/* Searchable Google Font Picker */}
        <div className="mt-5 border-t border-ink/10 pt-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
              Font picker ({EDITOR_FONTS.length})
            </p>
            {selectedTextObj && (
              <span className="truncate font-mono text-[10px] text-violet">
                Editing: {selectedTextObj.name.slice(0, 14)}
              </span>
            )}
          </div>

          <div className="relative mt-2">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink/45" />
            <input
              ref={fontSearchInputRef}
              id="studio-font-search"
              type="search"
              value={fontSearch}
              onChange={(e) => setFontSearch(e.target.value)}
              placeholder="Search fonts (e.g. Noto, Oswald)…"
              aria-label="Search fonts"
              className="w-full rounded border border-ink/20 bg-white py-1.5 pr-2.5 pl-8 text-xs text-ink focus:border-violet focus:outline-none"
            />
          </div>

          <input
            type="text"
            value={fontPreviewText}
            onChange={(e) => setFontPreviewText(e.target.value)}
            placeholder="Type sample preview text…"
            aria-label="Font preview text"
            className="mt-1.5 w-full rounded border border-ink/15 bg-ink/[0.02] px-2.5 py-1 text-[11px] text-ink focus:border-violet focus:outline-none"
          />

          <div className="mt-2 flex flex-wrap gap-1">
            {(
              Object.keys(FONT_CATEGORY_LABELS) as (FontCategory | "all")[]
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFontCategory(cat)}
                className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                  fontCategory === cat
                    ? "bg-ink text-white"
                    : "bg-ink/5 text-ink/75 hover:bg-ink/10"
                }`}
              >
                {FONT_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {/* Recent fonts */}
          {recentFonts.length > 0 && !fontSearch && fontCategory === "all" && (
            <div className="mt-2.5">
              <p className="font-mono text-[10px] text-ink/50 uppercase">
                Recent
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {recentFonts.map((fid) => {
                  const f = getFontById(fid);
                  return (
                    <button
                      key={fid}
                      type="button"
                      onMouseEnter={() => {
                        void loadFontVariant(f.id, 400, false);
                        void loadFontVariant(
                          f.id,
                          getNearestSupportedWeight(f.id, 600),
                          false
                        );
                      }}
                      onClick={() => applyFontChoice(f.id)}
                      style={{ fontFamily: f.cssFamily }}
                      className={`rounded border px-2 py-0.5 text-xs ${
                        selectedTextObj?.fontId === f.id
                          ? "border-violet bg-violet/10 text-violet"
                          : "border-ink/15 bg-white text-ink hover:border-ink/40"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Font list */}
          <div className="mt-3 space-y-1.5">
            {filteredFonts.map((f) => {
              const isSelected = selectedTextObj?.fontId === f.id;
              const isSigWarning =
                f.category === "signature" &&
                selectedTextObj &&
                selectedTextObj.fontSizePt <
                  SAMPLE_PRINT_LIMITS.minSignatureFontPt;

              return (
                <button
                  key={f.id}
                  type="button"
                  onMouseEnter={() => {
                    void loadFontVariant(f.id, 400, false);
                    void loadFontVariant(
                      f.id,
                      getNearestSupportedWeight(f.id, 600),
                      false
                    );
                  }}
                  onFocus={() => {
                    void loadFontVariant(f.id, 400, false);
                    void loadFontVariant(
                      f.id,
                      getNearestSupportedWeight(f.id, 600),
                      false
                    );
                  }}
                  onClick={() => applyFontChoice(f.id)}
                  className={`block w-full rounded border px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? "border-violet bg-violet/8"
                      : "border-ink/12 bg-white hover:border-ink/35"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ fontFamily: f.cssFamily }}
                      className="text-sm font-semibold text-ink"
                    >
                      {f.label}
                    </span>
                    <span className="font-mono text-[10px] text-ink/50">
                      {FONT_CATEGORY_LABELS[f.category]}
                    </span>
                  </div>
                  <p
                    style={{ fontFamily: f.cssFamily }}
                    className="mt-0.5 truncate text-xs text-ink/70"
                  >
                    {f.category === "hindi" && !fontPreviewText.trim()
                      ? f.sampleText
                      : activePreviewStr}
                  </p>
                  {f.category === "signature" && (
                    <p
                      className={`mt-1 flex items-center gap-1 text-[10px] ${
                        isSigWarning
                          ? "font-semibold text-red-ink"
                          : "text-ink/55"
                      }`}
                    >
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      Best printed at {SAMPLE_PRINT_LIMITS.minSignatureFontPt} pt or larger
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "elements") {
    return (
      <div className="flex h-full flex-col overflow-y-auto p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink/45" />
          <input
            type="search"
            value={elementSearch}
            onChange={(e) => setElementSearch(e.target.value)}
            placeholder="Search icons & elements…"
            aria-label="Search printable icons and elements"
            className="w-full rounded border border-ink/20 bg-white py-1.5 pr-2.5 pl-8 text-xs text-ink focus:border-violet focus:outline-none"
          />
        </div>

        {/* Special printable blocks & QR */}
        {!elementSearch && (
          <div className="mt-3.5">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
              Stamp blocks &amp; QR
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => addShapeElement("date-box", "Date box")}
                className="flex min-h-[40px] items-center justify-center rounded border border-ink/15 bg-white px-2 py-1.5 text-xs font-medium text-ink hover:border-violet hover:bg-violet/5"
              >
                Date box
              </button>
              <button
                type="button"
                onClick={() =>
                  addShapeElement("signature-line", "Signature line")
                }
                className="flex min-h-[40px] items-center justify-center rounded border border-ink/15 bg-white px-2 py-1.5 text-xs font-medium text-ink hover:border-violet hover:bg-violet/5"
              >
                Signature line
              </button>
              <button
                type="button"
                onClick={() => addShapeElement("write-line", "Write-in line")}
                className="flex min-h-[40px] items-center justify-center rounded border border-ink/15 bg-white px-2 py-1.5 text-xs font-medium text-ink hover:border-violet hover:bg-violet/5"
              >
                Write-in line
              </button>
              <button
                type="button"
                onClick={addQrElement}
                className="flex min-h-[40px] items-center justify-center gap-1 rounded border border-violet/35 bg-violet/5 px-2 py-1.5 text-xs font-semibold text-violet hover:bg-violet/10"
              >
                <QrCode className="h-3.5 w-3.5" />
                QR code
              </button>
            </div>
          </div>
        )}

        {/* Lines */}
        {!elementSearch && (
          <div className="mt-4">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
              Lines
            </p>
            <div className="mt-1.5 grid grid-cols-5 gap-1">
              {LINE_STYLES.map((ls) => (
                <button
                  key={ls.id}
                  type="button"
                  title={`Add ${ls.label} line`}
                  onClick={() => addLineElement(ls.id)}
                  className="flex flex-col items-center justify-center gap-1 rounded border border-ink/15 bg-white px-1 py-2 text-[10px] font-medium text-ink hover:border-violet"
                >
                  <svg viewBox="0 0 36 10" className="h-2.5 w-8" aria-hidden="true">
                    {ls.id === "solid" && (
                      <line x1="2" y1="5" x2="34" y2="5" stroke="#16161D" strokeWidth="2" />
                    )}
                    {ls.id === "dashed" && (
                      <line x1="2" y1="5" x2="34" y2="5" stroke="#16161D" strokeWidth="2" strokeDasharray="5 3" />
                    )}
                    {ls.id === "dotted" && (
                      <line x1="2" y1="5" x2="34" y2="5" stroke="#16161D" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.5 4" />
                    )}
                    {ls.id === "double" && (
                      <>
                        <line x1="2" y1="3" x2="34" y2="3" stroke="#16161D" strokeWidth="1.4" />
                        <line x1="2" y1="7" x2="34" y2="7" stroke="#16161D" strokeWidth="1.4" />
                      </>
                    )}
                    {ls.id === "wavy" && (
                      <path d="M2,5 Q6,1 10,5 T18,5 T26,5 T34,5" fill="none" stroke="#16161D" strokeWidth="1.6" />
                    )}
                  </svg>
                  {ls.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Shapes */}
        {!elementSearch && (
          <div className="mt-4">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
              Shapes
            </p>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {SHAPE_OPTIONS.map((sh) => (
                <button
                  key={sh.kind}
                  type="button"
                  onClick={() => addShapeElement(sh.kind, sh.label)}
                  className="flex flex-col items-center justify-center gap-1 rounded border border-ink/15 bg-white px-1 py-2 text-[10px] font-medium text-ink hover:border-violet"
                >
                  <svg viewBox="0 0 28 22" className="h-5 w-6" fill="none" stroke="#16161D" strokeWidth="1.8" aria-hidden="true">
                    {sh.kind === "rectangle" && <rect x="3" y="4" width="22" height="14" />}
                    {sh.kind === "rounded-rectangle" && <rect x="3" y="4" width="22" height="14" rx="4" />}
                    {sh.kind === "circle" && <circle cx="14" cy="11" r="8" />}
                    {sh.kind === "oval" && <ellipse cx="14" cy="11" rx="11" ry="7" />}
                    {sh.kind === "star" && (
                      <polygon
                        points="14,2 17,8 24,9 19,13 20,20 14,16 8,20 9,13 4,9 11,8"
                        fill="#16161D"
                      />
                    )}
                    {sh.kind === "shield" && (
                      <path d="M14,2 L23,5 V12 C23,16 19,19 14,21 C9,19 5,16 5,12 V5 Z" />
                    )}
                    {sh.kind === "ribbon" && (
                      <path d="M2,7 H26 L23,11 L26,15 H2 L5,11 Z" />
                    )}
                  </svg>
                  {sh.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Outer frames */}
        {!elementSearch && (
          <div className="mt-4">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
              Stamp frames
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {FRAME_STYLES.map((fr) => {
                const active =
                  (primaryBorder?.frameStyle ?? "none") === fr.id;
                return (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => setPrimaryFrameStyle(fr.id)}
                    className={`rounded border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      active
                        ? "border-violet bg-violet text-white"
                        : "border-ink/15 bg-white text-ink hover:border-violet"
                    }`}
                  >
                    {fr.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Round-seal separators */}
        {!elementSearch && (
          <div className="mt-4">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
              Round-seal separators
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {separatorIcons.map((sep) => (
                <button
                  key={sep.id}
                  type="button"
                  onClick={() => addSeparatorPair(sep.id, sep.label)}
                  title={`Insert matching left & right ${sep.label}`}
                  className="flex flex-col items-center gap-1 rounded border border-ink/15 bg-white p-2 text-[10px] font-medium text-ink hover:border-violet"
                >
                  <svg viewBox={sep.viewBox} className="h-4 w-4" aria-hidden="true">
                    {sep.paths.map((p, idx) => (
                      <path key={idx} d={p.d} fill="#16161D" />
                    ))}
                  </svg>
                  {sep.label.replace(" separator", "")} pair
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Printable icons */}
        <div className="mt-4">
          <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
            Printable icons ({filteredIcons.length})
          </p>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {filteredIcons.map((ic) => (
              <button
                key={ic.id}
                type="button"
                title={ic.label}
                aria-label={`Add ${ic.label} icon`}
                onClick={() => addIconElement(ic.id, ic.label)}
                className="flex flex-col items-center justify-center gap-1 rounded border border-ink/15 bg-white p-2 text-[10px] font-medium text-ink hover:border-violet hover:bg-violet/5"
              >
                <svg viewBox={ic.viewBox} className="h-5 w-5" aria-hidden="true">
                  {ic.paths.map((p, i) => (
                    <path
                      key={i}
                      d={p.d}
                      fill={p.fill ? "#16161D" : "none"}
                      stroke={p.fill ? "none" : "#16161D"}
                      strokeWidth={p.strokeWidth ?? 2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </svg>
                <span className="w-full truncate text-center">{ic.label}</span>
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-[10px] leading-snug text-ink/50">
            Single-colour printable icons only. Government emblems and bank logos are intentionally excluded.
          </p>
        </div>
      </div>
    );
  }

  if (activeTab === "uploads") {
    return (
      <div className="flex h-full flex-col overflow-y-auto p-3">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            if (e.dataTransfer.files?.length) {
              void handleFilesSelected(e.dataTransfer.files);
            }
          }}
          className={`flex flex-col items-center justify-center rounded border-2 border-dashed p-5 text-center transition-colors ${
            isDragOver
              ? "border-violet bg-violet/8"
              : "border-ink/25 bg-ink/[0.02]"
          }`}
        >
          <Upload className="h-6 w-6 text-violet" />
          <p className="mt-2 text-xs font-semibold text-ink">
            Drop logo or artwork here
          </p>
          <p className="mt-0.5 text-[11px] text-ink/60">
            PNG, JPG, or SVG · Max 2 MB · Multi-file
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/svg+xml"
            aria-label="Upload logo files"
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) void handleFilesSelected(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 flex min-h-[40px] items-center gap-1.5 rounded bg-violet px-4 py-1.5 text-xs font-semibold text-white hover:bg-violet/90 disabled:opacity-50"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {uploading ? "Processing…" : "Choose files"}
          </button>
        </div>

        {uploadError && (
          <p
            role="alert"
            className="mt-2.5 rounded border border-red-ink/40 bg-red-ink/10 p-2 text-xs font-medium text-red-ink"
          >
            {uploadError}
          </p>
        )}

        <p className="mt-3 text-[11px] leading-relaxed text-ink/65">
          Uploaded logos are automatically tinted to your chosen stamp ink colour. Select the placed image on the canvas to crop, remove white background, adjust pure B&amp;W threshold, or invert.
        </p>

        {uploads.length > 0 && (
          <div className="mt-4">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
              Uploaded ({uploads.length})
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {uploads.map((up) => (
                <button
                  key={up.id}
                  type="button"
                  onClick={() => insertUploadedAsset(up)}
                  className="group flex flex-col items-center rounded border border-ink/15 bg-white p-2 hover:border-violet"
                >
                  {/* Safe <img> tag only — SVG uploads are NEVER inserted as inline HTML */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={up.processedDataUrl}
                    alt={up.fileName}
                    className="h-14 w-full object-contain"
                  />
                  <span className="mt-1.5 w-full truncate text-[10px] text-ink/70 group-hover:text-violet">
                    {up.fileName}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === "stamp") {
    const presets = EDITOR_SIZE_PRESETS[doc.shape];
    const activeUniverse = getStampUniverseForDesign(doc);
    return (
      <div className="flex h-full flex-col space-y-5 overflow-y-auto p-3">
        {/* All 8 stamp builds from shared STAMP_UNIVERSES */}
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
            Stamp build ({STAMP_UNIVERSES.length})
          </p>
          <div className="mt-2 space-y-1.5">
            {STAMP_UNIVERSES.map((u) => {
              const active = activeUniverse.id === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => selectStampEdition(u)}
                  className={`flex w-full items-center gap-2.5 rounded border p-1.5 text-left transition-colors ${
                    active
                      ? "border-violet bg-violet/8 ring-1 ring-violet"
                      : "border-ink/15 bg-white hover:border-ink/35"
                  }`}
                >
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded border border-black/10"
                    style={{ backgroundColor: u.cardBg }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={u.image}
                      alt={u.title}
                      className="h-10 w-10 object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-1">
                      <p className="truncate text-xs font-semibold text-ink">
                        {u.title}
                      </p>
                      <span className="shrink-0 font-mono text-[9px] text-ink/55">
                        {u.sampleSizeLabel}
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-ink/65">
                      {u.typeLabel} · {u.mountSubtitle}
                    </p>
                  </div>
                  {active && (
                    <Check className="h-4 w-4 shrink-0 text-violet" />
                  )}
                </button>
              );
            })}
          </div>

          {switchedFromEditedEditionId === activeUniverse.id && (
            <div className="mt-2.5 rounded border border-violet/35 bg-violet/6 px-2.5 py-2 text-[11px] text-ink">
              <p className="leading-snug text-ink/85">
                Your design was refitted to {activeUniverse.title}. Want the
                default layout instead?
              </p>
              <button
                type="button"
                onClick={() => applyEditionSample(activeUniverse.id)}
                className="mt-1.5 rounded bg-ink px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-ink/90"
              >
                Use this stamp&apos;s sample
              </button>
            </div>
          )}

          {activeUniverse.reservedZone && (
            <div className="mt-2.5 rounded border border-amber-400/70 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-950">
              <p className="font-semibold">
                Reserved {activeUniverse.reservedZone.label}
              </p>
              <p className="mt-0.5 text-[10px] leading-snug text-amber-900">
                Centre {activeUniverse.reservedZone.widthMm} ×{" "}
                {activeUniverse.reservedZone.heightMm} mm is reserved for
                adjustable mechanical bands. Keep custom text above or below.
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="text"
                  aria-label={
                    activeUniverse.reservedZone.kind === "date"
                      ? "Date band value"
                      : "6-digit number band value"
                  }
                  value={
                    activeUniverse.reservedZone.kind === "date"
                      ? bandDateText || formatLocalTodayStampDate()
                      : bandCounterText
                  }
                  onChange={(e) => {
                    if (activeUniverse.reservedZone?.kind === "date") {
                      setBandDateText(e.target.value);
                    } else {
                      setBandCounterText(e.target.value);
                    }
                  }}
                  className="min-w-0 flex-1 rounded border border-amber-700/35 bg-white px-2 py-1 font-mono text-[11px] font-bold text-ink uppercase focus:border-violet focus:outline-none"
                />
                {activeUniverse.reservedZone.kind === "date" ? (
                  <button
                    type="button"
                    onClick={() => setBandDateText(formatLocalTodayStampDate())}
                    className="shrink-0 rounded border border-amber-800/30 bg-white px-2 py-1 font-mono text-[10px] font-semibold text-amber-950 hover:bg-amber-100"
                  >
                    Today
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const cur = bandCounterText.replace(/\D/g, "") || "1248";
                      const next = String((parseInt(cur, 10) || 0) + 1).padStart(
                        Math.max(6, cur.length),
                        "0"
                      );
                      setBandCounterText(next);
                    }}
                    className="shrink-0 rounded border border-amber-800/30 bg-white px-2 py-1 font-mono text-[10px] font-semibold text-amber-950 hover:bg-amber-100"
                  >
                    +1
                  </button>
                )}
              </div>
            </div>
          )}

          {activeUniverse.compactMinFontPt && (
            <div className="mt-2.5 rounded border border-slate-300 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-800">
              <p className="font-semibold">Compact pocket limits active</p>
              <p className="mt-0.5 text-[10px] leading-snug text-slate-700">
                Minimum {activeUniverse.compactMinFontPt} pt font size and up to
                3 lines recommended for {activeUniverse.sampleSizeLabel}.
              </p>
            </div>
          )}
        </div>

        {/* Shape outlines */}
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
            Shape
          </p>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {EDITOR_SHAPES.map((sh) => {
              const active = doc.shape === sh;
              const stroke = active ? "#FFFFFF" : "#16161D";
              return (
                <button
                  key={sh}
                  type="button"
                  onClick={() => setStampShape(sh)}
                  className={`flex flex-col items-center justify-center gap-1 rounded border py-2 text-[10px] font-semibold transition-colors ${
                    active
                      ? "border-violet bg-violet text-white"
                      : "border-ink/15 bg-white text-ink hover:border-violet"
                  }`}
                >
                  <svg viewBox="0 0 36 24" className="h-5 w-8" fill="none" aria-hidden="true">
                    {sh === "rectangle" && (
                      <rect x="3" y="5" width="30" height="14" rx="2" stroke={stroke} strokeWidth="2" />
                    )}
                    {sh === "square" && (
                      <rect x="9" y="3" width="18" height="18" rx="2" stroke={stroke} strokeWidth="2" />
                    )}
                    {sh === "round" && (
                      <circle cx="18" cy="12" r="9" stroke={stroke} strokeWidth="2" />
                    )}
                    {sh === "oval" && (
                      <ellipse cx="18" cy="12" rx="14" ry="8" stroke={stroke} strokeWidth="2" />
                    )}
                  </svg>
                  {EDITOR_SHAPE_LABELS[sh]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Size presets + custom mm */}
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
            Size in millimetres
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {presets.map((p) => {
              const active =
                doc.widthMm === p.widthMm && doc.heightMm === p.heightMm;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setStampDimensions(p.widthMm, p.heightMm)}
                  className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors ${
                    active
                      ? "border-violet bg-violet text-white"
                      : "border-ink/15 bg-white text-ink hover:border-violet"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="font-mono text-[10px] text-ink/65">
                {doc.shape === "round" ? "Diameter (mm)" : "Width (mm)"}
              </span>
              <input
                type="number"
                min={12}
                max={120}
                value={doc.widthMm}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val >= 12 && val <= 120) {
                    setStampDimensions(val, doc.heightMm);
                  }
                }}
                className="mt-1 w-full rounded border border-ink/20 bg-white px-2 py-1.5 font-mono text-xs text-ink focus:border-violet focus:outline-none"
              />
            </label>
            {doc.shape !== "round" && doc.shape !== "square" && (
              <label className="block">
                <span className="font-mono text-[10px] text-ink/65">
                  Height (mm)
                </span>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={doc.heightMm}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (Number.isFinite(val) && val >= 10 && val <= 120) {
                      setStampDimensions(doc.widthMm, val);
                    }
                  }}
                  className="mt-1 w-full rounded border border-ink/20 bg-white px-2 py-1.5 font-mono text-xs text-ink focus:border-violet focus:outline-none"
                />
              </label>
            )}
          </div>
        </div>

        {/* Corner radius & Border thickness/gap */}
        <div className="space-y-3 border-t border-ink/10 pt-3">
          {(doc.shape === "rectangle" || doc.shape === "square") && (
            <label className="block">
              <div className="flex items-center justify-between font-mono text-[10px] text-ink/70">
                <span>Corner radius</span>
                <span>{doc.cornerRadiusMm.toFixed(1)} mm</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={doc.cornerRadiusMm}
                onChange={(e) => setCornerRadius(Number(e.target.value))}
                className="mt-1 w-full accent-violet"
              />
            </label>
          )}

          {primaryBorder && primaryBorder.frameStyle !== "none" && (
            <>
              <label className="block">
                <div className="flex items-center justify-between font-mono text-[10px] text-ink/70">
                  <span>Border thickness</span>
                  <span>{primaryBorder.strokeMm.toFixed(2)} mm</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2}
                  step={0.05}
                  value={primaryBorder.strokeMm}
                  onChange={(e) =>
                    setPrimaryBorder({ strokeMm: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-violet"
                />
              </label>
              {(primaryBorder.frameStyle === "double" ||
                primaryBorder.frameStyle === "thick-thin") && (
                <label className="block">
                  <div className="flex items-center justify-between font-mono text-[10px] text-ink/70">
                    <span>Double border gap</span>
                    <span>{primaryBorder.gapMm.toFixed(2)} mm</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={3}
                    step={0.1}
                    value={primaryBorder.gapMm}
                    onChange={(e) =>
                      setPrimaryBorder({ gapMm: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-violet"
                  />
                </label>
              )}
            </>
          )}
        </div>

        {/* Tactile Ink Pads — hidden for inkless Ivory Embosser */}
        <div className="border-t border-ink/10 pt-3">
          {activeUniverse.isInkless ? (
            <div
              data-testid="embosser-no-ink-notice"
              className="rounded border border-[#b9a176]/55 bg-[#f7f2e7] p-3 text-xs text-[#2b2216]"
            >
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#6e5220] uppercase">
                No ink required
              </p>
              <p className="mt-1 text-[11px] leading-relaxed">
                Ivory Embosser presses a raised, inkless relief directly into
                paper. Switch to <strong>Test press</strong> to preview the
                raised paper impression.
              </p>
            </div>
          ) : (
            <>
              <p className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
                Ink pad colour
              </p>
              <div className="mt-2 grid grid-cols-5 gap-1.5">
                {INKS.map((ink) => {
                  const meta = INK_COLORS[ink];
                  const active = doc.inkColor === ink;
                  return (
                    <button
                      key={ink}
                      type="button"
                      onClick={() => setInkColor(ink)}
                      aria-label={`${meta.label} ink`}
                      aria-pressed={active}
                      className={`flex flex-col items-center gap-1 rounded border p-1.5 text-[10px] font-medium transition-colors ${
                        active
                          ? "border-violet bg-violet/10 text-violet ring-1 ring-violet"
                          : "border-ink/15 bg-white text-ink hover:border-ink/40"
                      }`}
                    >
                      <span
                        className="h-6 w-full rounded-sm border border-black/15 shadow-inner"
                        style={{ backgroundColor: meta.hex }}
                      />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // ---------------- LAYERS TAB ----------------
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-ink/10 px-3 py-2.5">
        <span className="font-mono text-[10px] font-semibold tracking-wider text-ink/60 uppercase">
          Layers ({layersTopDown.length})
        </span>
        <span className="font-mono text-[10px] text-ink/45">
          Drag grip to reorder
        </span>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
        {layersTopDown.map((layer, visualIdx) => {
          const isSelected = selectedIds.includes(layer.id);
          const isRenaming = renamingId === layer.id;

          return (
            <div
              key={layer.id}
              draggable
              onDragStart={() => setDragLayerId(layer.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragLayerId && dragLayerId !== layer.id) {
                  reorderLayer(dragLayerId, layer.id);
                }
                setDragLayerId(null);
              }}
              onDragEnd={() => setDragLayerId(null)}
              onClick={(e) => {
                if (e.shiftKey) toggleSelectId(layer.id);
                else selectIds([layer.id]);
              }}
              className={`group flex items-center gap-1.5 rounded border px-1.5 py-1.5 text-xs transition-colors ${
                isSelected
                  ? "border-violet bg-violet/10 text-ink"
                  : "border-ink/12 bg-white text-ink hover:border-ink/30"
              } ${layer.hidden ? "opacity-50" : ""}`}
            >
              <span
                className="cursor-grab text-ink/40 active:cursor-grabbing"
                title="Drag to reorder layer"
                aria-hidden="true"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>

              <div className="min-w-0 flex-1">
                {isRenaming ? (
                  <input
                    autoFocus
                    type="text"
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={() => {
                      renameObject(layer.id, renameDraft);
                      setRenamingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        renameObject(layer.id, renameDraft);
                        setRenamingId(null);
                      } else if (e.key === "Escape") {
                        setRenamingId(null);
                      }
                    }}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Rename layer"
                    className="w-full rounded border border-violet bg-white px-1 py-0.5 text-xs focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setRenamingId(layer.id);
                      setRenameDraft(layer.name);
                    }}
                    className="block w-full truncate text-left font-medium"
                    title="Double-click to rename"
                  >
                    {layer.name}
                  </button>
                )}
                <span className="font-mono text-[9px] text-ink/45 uppercase">
                  {layer.type}
                  {layer.groupId ? " · grouped" : ""}
                </span>
              </div>

              {/* Keyboard-accessible up/down reorder */}
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  title="Move layer up"
                  aria-label={`Move ${layer.name} up`}
                  disabled={visualIdx === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (visualIdx > 0) {
                      reorderLayer(layer.id, layersTopDown[visualIdx - 1].id);
                    }
                  }}
                  className="rounded p-1 text-ink/50 hover:bg-ink/10 hover:text-ink disabled:opacity-25"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Move layer down"
                  aria-label={`Move ${layer.name} down`}
                  disabled={visualIdx === layersTopDown.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (visualIdx < layersTopDown.length - 1) {
                      reorderLayer(layer.id, layersTopDown[visualIdx + 1].id);
                    }
                  }}
                  className="rounded p-1 text-ink/50 hover:bg-ink/10 hover:text-ink disabled:opacity-25"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title={layer.locked ? "Unlock layer" : "Lock layer"}
                  aria-label={
                    layer.locked
                      ? `Unlock ${layer.name}`
                      : `Lock ${layer.name}`
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLock(layer.id);
                  }}
                  className={`rounded p-1 hover:bg-ink/10 ${
                    layer.locked ? "text-violet" : "text-ink/45"
                  }`}
                >
                  {layer.locked ? (
                    <Lock className="h-3 w-3" />
                  ) : (
                    <Unlock className="h-3 w-3" />
                  )}
                </button>
                <button
                  type="button"
                  title={layer.hidden ? "Show layer" : "Hide layer"}
                  aria-label={
                    layer.hidden
                      ? `Show ${layer.name}`
                      : `Hide ${layer.name}`
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleHidden(layer.id);
                  }}
                  className="rounded p-1 text-ink/50 hover:bg-ink/10 hover:text-ink"
                >
                  {layer.hidden ? (
                    <EyeOff className="h-3 w-3" />
                  ) : (
                    <Eye className="h-3 w-3" />
                  )}
                </button>
                <button
                  type="button"
                  title="Delete layer"
                  aria-label={`Delete ${layer.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectIds([layer.id]);
                    deleteSelected();
                  }}
                  className="rounded p-1 text-ink/45 hover:bg-red-ink/10 hover:text-red-ink"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}

        {layersTopDown.length === 0 && (
          <div className="flex flex-col items-center py-8 text-center text-xs text-ink/55">
            <Sparkles className="h-5 w-5 text-ink/30" />
            <p className="mt-2">Blank stamp canvas</p>
          </div>
        )}
      </div>
    </div>
  );
}
