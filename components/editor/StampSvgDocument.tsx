"use client";

import {
  RefObject,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { INK_COLORS } from "@/lib/stampTypes";
import { getStampUniverseForDesign } from "@/lib/stampUniverses";
import { getIconById } from "@/lib/editor/elements";
import {
  getFontById,
  getFontLoadRevision,
  getNearestSupportedWeight,
  isFontLoadedInDocument,
  loadFontVariant,
  loadFontsUsedInObjects,
  subscribeFontLoads,
} from "@/lib/editor/fonts";
import {
  BorderEditorObject,
  CurvedTextEditorObject,
  EditorDocument,
  EditorObject,
  PT_TO_MM,
  QrEditorObject,
  ShapeEditorObject,
  TextEditorObject,
  applyTextCase,
} from "@/lib/editor/types";
import { formatLocalTodayStampDate } from "@/lib/editor/stampDefaults";

interface StampSvgDocumentProps {
  doc: EditorDocument;
  svgRef?: RefObject<SVGSVGElement | null>;
  roughInk?: boolean;
  embossed?: boolean;
  className?: string;
  showCutGuide?: boolean;
  /** Show editor-only guides such as the dashed yellow reserved date/number band box. Never true in Test Press or previews. */
  showEditorGuides?: boolean;
  /** Optional ink colour hex override (e.g. gold relief preview on dark espresso card) */
  inkHexOverride?: string;
  /** Optional live text for reserved date or 6-digit number band */
  bandTextOverride?: string;
  /** Load exact /api/font-file TTF binaries (used in Designer for 1:1 HarfBuzz export parity; kept false on marketing pages for fast LCP). */
  loadExactExportFonts?: boolean;
  /** Optional width/height in CSS px when mounted inside the calibrated editor canvas */
  widthPx?: number;
  heightPx?: number;
  onObjectPointerDown?: (
    e: React.PointerEvent<SVGGElement>,
    obj: EditorObject
  ) => void;
  onObjectDoubleClick?: (obj: EditorObject) => void;
  editingTextId?: string | null;
}

function buildScallopedPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  bumps: number,
  depth: number
): string {
  const pts: string[] = [];
  const total = bumps * 8;
  for (let i = 0; i <= total; i++) {
    const a = (i / total) * Math.PI * 2;
    const wave = Math.sin(a * bumps) * depth;
    const px = cx + (rx + wave) * Math.cos(a);
    const py = cy + (ry + wave) * Math.sin(a);
    pts.push(`${i === 0 ? "M" : "L"}${px.toFixed(3)},${py.toFixed(3)}`);
  }
  return `${pts.join(" ")} Z`;
}

function buildRectScallopedPath(
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  depth: number
): string {
  const pts: string[] = [];
  const nX = Math.max(6, Math.round(w / step));
  const nY = Math.max(4, Math.round(h / step));
  const dx = w / nX;
  const dy = h / nY;
  pts.push(`M${x.toFixed(2)},${y.toFixed(2)}`);
  for (let i = 0; i < nX; i++) {
    const mx = x + (i + 0.5) * dx;
    const ex = x + (i + 1) * dx;
    pts.push(`Q${mx.toFixed(2)},${(y - depth).toFixed(2)} ${ex.toFixed(2)},${y.toFixed(2)}`);
  }
  for (let i = 0; i < nY; i++) {
    const my = y + (i + 0.5) * dy;
    const ey = y + (i + 1) * dy;
    pts.push(`Q${(x + w + depth).toFixed(2)},${my.toFixed(2)} ${(x + w).toFixed(2)},${ey.toFixed(2)}`);
  }
  for (let i = nX - 1; i >= 0; i--) {
    const mx = x + (i + 0.5) * dx;
    const ex = x + i * dx;
    pts.push(`Q${mx.toFixed(2)},${(y + h + depth).toFixed(2)} ${ex.toFixed(2)},${(y + h).toFixed(2)}`);
  }
  for (let i = nY - 1; i >= 0; i--) {
    const my = y + (i + 0.5) * dy;
    const ey = y + i * dy;
    pts.push(`Q${(x - depth).toFixed(2)},${my.toFixed(2)} ${x.toFixed(2)},${ey.toFixed(2)}`);
  }
  return `${pts.join(" ")} Z`;
}

function buildStarPath(cx: number, cy: number, rx: number, ry: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const scale = i % 2 === 0 ? 1 : 0.42;
    const px = cx + Math.cos(angle) * rx * scale;
    const py = cy + Math.sin(angle) * ry * scale;
    pts.push(`${i === 0 ? "M" : "L"}${px.toFixed(2)},${py.toFixed(2)}`);
  }
  return `${pts.join(" ")} Z`;
}

type QrLib = typeof import("qrcode");
let qrLibCache: QrLib | null = null;

function buildQrSvgPath(lib: QrLib, obj: QrEditorObject): string {
  try {
    const qr = lib.create(
      obj.value.trim() || "https://stampcraft-demo.vercel.app",
      {
        errorCorrectionLevel: obj.errorCorrection,
      }
    );
    const count = qr.modules.size;
    const cellW = obj.width / count;
    const cellH = obj.height / count;
    let d = "";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          const x = obj.x + c * cellW;
          const y = obj.y + r * cellH;
          d += `M${x.toFixed(3)},${y.toFixed(3)}h${cellW.toFixed(3)}v${cellH.toFixed(3)}h${(-cellW).toFixed(3)}z`;
        }
      }
    }
    return d;
  } catch {
    return "";
  }
}

function QrVectorNode({ obj, inkHex }: { obj: QrEditorObject; inkHex: string }) {
  const [qrLib, setQrLib] = useState<QrLib | null>(qrLibCache);

  useEffect(() => {
    if (qrLib) return;
    let active = true;
    void import("qrcode").then((mod) => {
      const lib = (mod.default ?? mod) as QrLib;
      qrLibCache = lib;
      if (active) setQrLib(lib);
    });
    return () => {
      active = false;
    };
  }, [qrLib]);

  const qrPath = qrLib ? buildQrSvgPath(qrLib, obj) : "";

  return <path d={qrPath} fill={inkHex} />;
}

function renderBorderObject(
  b: BorderEditorObject,
  doc: EditorDocument,
  inkHex: string
) {
  if (b.frameStyle === "none") return null;
  const inset = Math.max(0.3, b.insetMm);
  const sw = Math.max(0.12, b.strokeMm);
  const gap = Math.max(0.2, b.gapMm);
  const cx = doc.widthMm / 2;
  const cy = doc.heightMm / 2;
  const isRound = doc.shape === "round";
  const isOval = doc.shape === "oval";

  const drawFrame = (
    offset: number,
    strokeWidth: number,
    dash?: string,
    lineCap?: "round" | "butt"
  ) => {
    if (isRound) {
      const r = Math.max(2, doc.widthMm / 2 - offset - strokeWidth / 2);
      return (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={inkHex}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
          strokeLinecap={lineCap}
        />
      );
    }
    if (isOval) {
      const rx = Math.max(2, doc.widthMm / 2 - offset - strokeWidth / 2);
      const ry = Math.max(2, doc.heightMm / 2 - offset - strokeWidth / 2);
      return (
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke={inkHex}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
          strokeLinecap={lineCap}
        />
      );
    }
    const x = offset + strokeWidth / 2;
    const y = offset + strokeWidth / 2;
    const w = Math.max(2, doc.widthMm - offset * 2 - strokeWidth);
    const h = Math.max(2, doc.heightMm - offset * 2 - strokeWidth);
    const rx = Math.max(0, b.cornerRadiusMm - offset * 0.4);
    return (
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={rx}
        fill="none"
        stroke={inkHex}
        strokeWidth={strokeWidth}
        strokeDasharray={dash}
        strokeLinecap={lineCap}
      />
    );
  };

  switch (b.frameStyle) {
    case "single":
      return drawFrame(inset, sw);
    case "double":
      return (
        <g>
          {drawFrame(inset, sw)}
          {drawFrame(inset + sw + gap, Math.max(0.25, sw * 0.65))}
        </g>
      );
    case "thick-thin":
      return (
        <g>
          {drawFrame(inset, sw * 1.45)}
          {drawFrame(inset + sw * 1.45 + gap, Math.max(0.25, sw * 0.45))}
        </g>
      );
    case "dashed":
      return drawFrame(inset, sw, `${(sw * 3.2).toFixed(2)} ${(sw * 2).toFixed(2)}`);
    case "dotted":
      return drawFrame(
        inset,
        sw,
        `0.05 ${(sw * 2.2).toFixed(2)}`,
        "round"
      );
    case "perforated":
      return (
        <g>
          {drawFrame(inset, sw * 0.85, `${(sw * 2.1).toFixed(2)} ${(sw * 1.9).toFixed(2)}`)}
          {drawFrame(inset + sw + gap * 0.8, Math.max(0.25, sw * 0.45))}
        </g>
      );
    case "rope":
      return (
        <g>
          {drawFrame(inset, sw * 1.15, `${(sw * 2.5).toFixed(2)} ${(sw * 1.2).toFixed(2)}`, "round")}
          {drawFrame(inset + sw * 0.55, sw * 0.45)}
        </g>
      );
    case "scalloped": {
      const outerPad = inset + sw * 0.5 + 0.55;
      const d =
        isRound || isOval
          ? buildScallopedPath(
              cx,
              cy,
              Math.max(4, doc.widthMm / 2 - outerPad),
              Math.max(4, doc.heightMm / 2 - outerPad),
              isRound ? 28 : 26,
              0.48
            )
          : buildRectScallopedPath(
              outerPad,
              outerPad,
              Math.max(4, doc.widthMm - outerPad * 2),
              Math.max(4, doc.heightMm - outerPad * 2),
              3.2,
              0.48
            );
      const innerPad = outerPad + 0.55 + gap;
      return (
        <g>
          <path
            d={d}
            fill="none"
            stroke={inkHex}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          {gap >= 0.3 &&
            doc.widthMm - innerPad * 2 > 8 &&
            doc.heightMm - innerPad * 2 > 8 &&
            drawFrame(innerPad, Math.max(0.28, sw * 0.55))}
        </g>
      );
    }
    default:
      return drawFrame(inset, sw);
  }
}

function renderShapeObject(s: ShapeEditorObject, inkHex: string) {
  const { x, y, width: w, height: h, strokeMm: sw, filled } = s;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const fillVal = filled ? inkHex : "none";
  const strokeVal = inkHex;

  switch (s.shapeKind) {
    case "rectangle":
      return (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill={fillVal}
          stroke={strokeVal}
          strokeWidth={sw}
        />
      );
    case "rounded-rectangle":
      return (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={Math.min(w / 2, h / 2, Math.max(0.8, s.cornerRadiusMm))}
          fill={fillVal}
          stroke={strokeVal}
          strokeWidth={sw}
        />
      );
    case "circle":
      return (
        <circle
          cx={cx}
          cy={cy}
          r={Math.min(w, h) / 2}
          fill={fillVal}
          stroke={strokeVal}
          strokeWidth={sw}
        />
      );
    case "oval":
      return (
        <ellipse
          cx={cx}
          cy={cy}
          rx={w / 2}
          ry={h / 2}
          fill={fillVal}
          stroke={strokeVal}
          strokeWidth={sw}
        />
      );
    case "star":
      return (
        <path
          d={buildStarPath(cx, cy, w / 2, h / 2)}
          fill={fillVal}
          stroke={strokeVal}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      );
    case "shield": {
      const d = `M${x},${y + h * 0.14} Q${cx},${y - h * 0.04} ${x + w},${y + h * 0.14} L${x + w},${y + h * 0.56} Q${x + w},${y + h * 0.88} ${cx},${y + h} Q${x},${y + h * 0.88} ${x},${y + h * 0.56} Z`;
      return (
        <path
          d={d}
          fill={fillVal}
          stroke={strokeVal}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      );
    }
    case "ribbon": {
      const notch = Math.min(w * 0.14, h * 0.45);
      const d = `M${x},${y} L${x + w},${y} L${x + w - notch},${cy} L${x + w},${y + h} L${x},${y + h} L${x + notch},${cy} Z`;
      return (
        <path
          d={d}
          fill={fillVal}
          stroke={strokeVal}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      );
    }
    case "date-box":
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={0.9}
            fill="none"
            stroke={strokeVal}
            strokeWidth={sw}
          />
          <text
            x={cx}
            y={cy}
            fill={inkHex}
            fontFamily="Courier New, monospace"
            fontSize={Math.max(1.8, Math.min(3.1, h * 0.38))}
            fontWeight={600}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {s.label || "DATE: ____ / ____ / 20__"}
          </text>
        </g>
      );
    case "signature-line":
      return (
        <g>
          <line
            x1={x}
            y1={y + h * 0.75}
            x2={x + w}
            y2={y + h * 0.75}
            stroke={strokeVal}
            strokeWidth={sw}
            strokeDasharray="1.2 0.9"
          />
          <text
            x={x + 0.5}
            y={y + h * 0.45}
            fill={inkHex}
            fontFamily="Arial, sans-serif"
            fontSize={Math.max(1.5, Math.min(2.4, h * 0.5))}
            fontWeight={700}
          >
            ✕
          </text>
        </g>
      );
    case "write-line":
      return (
        <line
          x1={x}
          y1={cy}
          x2={x + w}
          y2={cy}
          stroke={strokeVal}
          strokeWidth={sw}
        />
      );
  }
}

const emptyDateSubscribe = () => () => {};
let cachedClientTodayDate: string | null = null;
function getClientTodayDateSnapshot(): string {
  if (!cachedClientTodayDate) {
    cachedClientTodayDate = formatLocalTodayStampDate();
  }
  return cachedClientTodayDate;
}

export function StampSvgDocument({
  doc,
  svgRef,
  roughInk = true,
  embossed = false,
  className = "",
  showCutGuide = false,
  showEditorGuides = false,
  inkHexOverride,
  bandTextOverride,
  loadExactExportFonts = false,
  widthPx,
  heightPx,
  onObjectPointerDown,
  onObjectDoubleClick,
  editingTextId,
}: StampSvgDocumentProps) {
  const uid = useId().replace(/:/g, "");
  const clientTodayDate = useSyncExternalStore(
    emptyDateSubscribe,
    getClientTodayDateSnapshot,
    () => null
  );
  // Subscribe to exact FontFace load events; both server snapshot and initial client state start unloaded (false)
  useSyncExternalStore(subscribeFontLoads, getFontLoadRevision, () => 0);
  useEffect(() => {
    if (loadExactExportFonts) {
      void loadFontsUsedInObjects(doc.objects);
      return;
    }
    // Outside Designer, avoid downloading 1+ MB of /api/font-file TTFs for standard Inter/Playfair previews;
    // only load custom/Hindi fonts if a user explicitly saved one.
    const customObjs = doc.objects.filter(
      (o) =>
        !o.hidden &&
        (o.type === "text" || o.type === "curved-text") &&
        o.fontId !== "inter" &&
        o.fontId !== "playfair-display"
    );
    if (customObjs.length > 0) {
      customObjs.forEach((o) => {
        if (o.type === "text" || o.type === "curved-text") {
          void loadFontVariant(o.fontId, o.fontWeight ?? 400, Boolean(o.italic));
        }
      });
    }
  }, [doc.objects, loadExactExportFonts]);

  const universe = useMemo(() => getStampUniverseForDesign(doc), [doc]);
  useEffect(() => {
    if (loadExactExportFonts && universe.reservedZone) {
      void loadFontVariant("courier-prime", 700, false);
    }
  }, [loadExactExportFonts, universe.reservedZone]);
  const isEmbosser = Boolean(universe.isInkless || doc.stampType === "embosser");
  const showRaisedEmboss = Boolean(isEmbosser && embossed && !inkHexOverride);
  // For Ivory Embosser: use crisp warm bronze-taupe relief tones so blind-embossed lettering
  // and scalloped rings stay unmistakable AND razor-sharp readable on cream/white paper.
  const inkHex =
    inkHexOverride ??
    (isEmbosser
      ? showRaisedEmboss
        ? "#6b5638"
        : "#685538"
      : INK_COLORS[doc.inkColor].hex);

  const sortedObjects = useMemo(
    () =>
      [...doc.objects]
        .filter((o) => !o.hidden)
        .sort((a, b) => a.zIndex - b.zIndex),
    [doc.objects]
  );

  const filterId = `stamp-rough-${uid}`;
  const embossFilterId = `stamp-emboss-${uid}`;

  const renderTextObject = (t: TextEditorObject) => {
    const font = getFontById(t.fontId);
    const resolvedWeight = getNearestSupportedWeight(t.fontId, t.fontWeight);
    const resolvedItalic = Boolean(t.italic && font.hasItalic);
    const fontReady =
      typeof document !== "undefined" &&
      isFontLoadedInDocument(t.fontId, resolvedWeight, resolvedItalic);
    const fontSizeMm = t.fontSizePt * PT_TO_MM;
    const displayText = applyTextCase(t.text, t.textCase);
    const lines = displayText.split("\n");
    const lineStepMm = fontSizeMm * (t.lineHeight || 1.2);
    const totalH = lines.length * lineStepMm;
    const startY = t.y + (t.height - totalH) / 2 + lineStepMm / 2;

    let anchor: "start" | "middle" | "end" = "middle";
    let anchorX = t.x + t.width / 2;
    if (t.align === "left") {
      anchor = "start";
      anchorX = t.x + (t.inverted ? 1.2 : 0.3);
    } else if (t.align === "right") {
      anchor = "end";
      anchorX = t.x + t.width - (t.inverted ? 1.2 : 0.3);
    }

    const isBeingEdited = editingTextId === t.id;
    const scaleXTransform =
      Math.abs((t.scaleX ?? 1) - 1) > 0.01
        ? `translate(${anchorX}, 0) scale(${t.scaleX}, 1) translate(${-anchorX}, 0)`
        : undefined;

    return (
      <g
        data-font-loaded={loadExactExportFonts ? (fontReady ? "true" : "false") : undefined}
        opacity={isBeingEdited ? 0.15 : 1}
      >
        {t.inverted && (
          <rect
            x={t.x}
            y={t.y}
            width={t.width}
            height={t.height}
            rx={0.7}
            fill={inkHex}
          />
        )}
        <g transform={scaleXTransform}>
          {lines.map((ln, idx) => (
            <text
              key={`${t.id}-ln-${idx}`}
              x={anchorX}
              y={startY + idx * lineStepMm}
              fill={t.inverted ? "#ffffff" : inkHex}
              fontFamily={font.cssFamily}
              fontSize={fontSizeMm}
              fontWeight={resolvedWeight}
              fontStyle={resolvedItalic ? "italic" : "normal"}
              style={{ fontKerning: "normal" }}
              textDecoration={t.underline ? "underline" : undefined}
              letterSpacing={t.letterSpacingMm ? `${t.letterSpacingMm}` : undefined}
              textAnchor={anchor}
              dominantBaseline="central"
              xmlSpace="preserve"
            >
              {ln}
            </text>
          ))}
        </g>
      </g>
    );
  };

  const renderCurvedTextObject = (c: CurvedTextEditorObject) => {
    const font = getFontById(c.fontId);
    const resolvedWeight = getNearestSupportedWeight(c.fontId, c.fontWeight);
    const resolvedItalic = Boolean(c.italic && font.hasItalic);
    const fontReady =
      typeof document !== "undefined" &&
      isFontLoadedInDocument(c.fontId, resolvedWeight, resolvedItalic);
    const fontSizeMm = c.fontSizePt * PT_TO_MM;
    const displayText = applyTextCase(c.text, c.textCase);
    const cx = c.x + c.width / 2;
    const cy = c.y + c.height / 2;
    const r = Math.max(4, c.radiusMm);
    const pathId = `curve-${uid}-${c.id}`;
    const isTop = c.flip ? c.placement !== "top" : c.placement === "top";

    // Two clean semicircles so startOffset="50%" lands at exact 12 o'clock (top) or 6 o'clock (bottom)
    const d = isTop
      ? `M ${cx} ${cy + r} A ${r} ${r} 0 0 1 ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r}`
      : `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${r} ${r} 0 0 0 ${cx} ${cy - r}`;

    const isBeingEdited = editingTextId === c.id;

    return (
      <g
        data-font-loaded={loadExactExportFonts ? (fontReady ? "true" : "false") : undefined}
        transform={
          c.startAngleDeg
            ? `rotate(${c.startAngleDeg} ${cx} ${cy})`
            : undefined
        }
        opacity={isBeingEdited ? 0.15 : 1}
      >
        <defs>
          <path id={pathId} d={d} />
        </defs>
        <text
          fill={inkHex}
          fontFamily={font.cssFamily}
          fontSize={fontSizeMm}
          fontWeight={resolvedWeight}
          fontStyle={resolvedItalic ? "italic" : "normal"}
          style={{ fontKerning: "normal" }}
          letterSpacing={c.letterSpacingMm ? `${c.letterSpacingMm}` : undefined}
        >
          <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
            {displayText}
          </textPath>
        </text>
      </g>
    );
  };

  const renderLineObject = (
    l: Extract<EditorObject, { type: "line" }>
  ) => {
    const cy = l.y + l.height / 2;
    const sw = Math.max(0.12, l.strokeMm);
    if (l.lineStyle === "double") {
      return (
        <g>
          <line x1={l.x} y1={cy - sw * 0.9} x2={l.x + l.width} y2={cy - sw * 0.9} stroke={inkHex} strokeWidth={sw} />
          <line x1={l.x} y1={cy + sw * 0.9} x2={l.x + l.width} y2={cy + sw * 0.9} stroke={inkHex} strokeWidth={sw * 0.65} />
        </g>
      );
    }
    if (l.lineStyle === "wavy") {
      const amp = Math.max(0.4, Math.min(1.4, l.height * 0.35));
      const waves = Math.max(3, Math.round(l.width / 3));
      const seg = l.width / waves;
      let d = `M${l.x},${cy}`;
      for (let i = 0; i < waves; i++) {
        const x1 = l.x + (i + 0.25) * seg;
        const x2 = l.x + (i + 0.5) * seg;
        const x3 = l.x + (i + 0.75) * seg;
        const x4 = l.x + (i + 1) * seg;
        d += ` Q${x1.toFixed(2)},${(cy - amp).toFixed(2)} ${x2.toFixed(2)},${cy.toFixed(2)} Q${x3.toFixed(2)},${(cy + amp).toFixed(2)} ${x4.toFixed(2)},${cy.toFixed(2)}`;
      }
      return <path d={d} fill="none" stroke={inkHex} strokeWidth={sw} strokeLinecap="round" />;
    }
    const dash =
      l.lineStyle === "dashed"
        ? `${(sw * 3).toFixed(2)} ${(sw * 2).toFixed(2)}`
        : l.lineStyle === "dotted"
          ? `0.05 ${(sw * 2.4).toFixed(2)}`
          : undefined;
    return (
      <line
        x1={l.x}
        y1={cy}
        x2={l.x + l.width}
        y2={cy}
        stroke={inkHex}
        strokeWidth={sw}
        strokeDasharray={dash}
        strokeLinecap={l.lineStyle === "dotted" ? "round" : "butt"}
      />
    );
  };

  const renderIconObject = (
    ico: Extract<EditorObject, { type: "icon" }>
  ) => {
    const def = getIconById(ico.iconId);
    const scaleX = (ico.width / 24) * (ico.flipX ? -1 : 1);
    const scaleY = (ico.height / 24) * (ico.flipY ? -1 : 1);
    const tx = ico.flipX ? ico.x + ico.width : ico.x;
    const ty = ico.flipY ? ico.y + ico.height : ico.y;

    return (
      <g transform={`translate(${tx}, ${ty}) scale(${scaleX}, ${scaleY})`}>
        {def.paths.map((p, idx) => (
          <path
            key={idx}
            d={p.d}
            fill={p.fill ? inkHex : "none"}
            stroke={p.fill ? "none" : inkHex}
            strokeWidth={p.strokeWidth ?? 2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>
    );
  };

  const renderImageObject = (
    img: Extract<EditorObject, { type: "image" }>
  ) => {
    const src = img.processedDataUrl ?? img.originalDataUrl;
    const cx = img.x + img.width / 2;
    const cy = img.y + img.height / 2;
    const sx = img.flipX ? -1 : 1;
    const sy = img.flipY ? -1 : 1;
    const flipTransform =
      img.flipX || img.flipY
        ? `translate(${cx}, ${cy}) scale(${sx}, ${sy}) translate(${-cx}, ${-cy})`
        : undefined;

    return (
      <g transform={flipTransform}>
        {/* Strictly rendered as SVG <image> — NEVER inline SVG HTML */}
        <image
          href={src}
          x={img.x}
          y={img.y}
          width={img.width}
          height={img.height}
          preserveAspectRatio="xMidYMid meet"
        />
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${doc.widthMm} ${doc.heightMm}`}
      width={widthPx}
      height={heightPx}
      role="img"
      aria-label={`Stamp design: ${doc.designName}, ${doc.shape}, ${doc.widthMm} by ${doc.heightMm} millimetres, ${isEmbosser ? "No ink blind embossed impression" : `${INK_COLORS[doc.inkColor].label} ink`}`}
      className={`block select-none ${widthPx ? "" : "max-h-full max-w-full"} ${className}`}
    >
      <defs>
        {roughInk && !isEmbosser && (
          <filter
            id={filterId}
            x="-4%"
            y="-4%"
            width="108%"
            height="108%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.45"
              numOctaves="2"
              seed="7"
              result="inkNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="inkNoise"
              scale="0.09"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        )}
        {showRaisedEmboss && (
          <filter
            id={embossFilterId}
            x="-8%"
            y="-8%"
            width="116%"
            height="116%"
          >
            {/* Tactile blind-emboss highlight (top-left) + sculpted paper shadow (bottom-right) */}
            <feDropShadow
              dx="-0.14"
              dy="-0.14"
              stdDeviation="0.08"
              floodColor="#fffdf8"
              floodOpacity="0.92"
              result="hi"
            />
            <feDropShadow
              in="hi"
              dx="0.18"
              dy="0.22"
              stdDeviation="0.14"
              floodColor="#4d3d24"
              floodOpacity="0.38"
            />
          </filter>
        )}
      </defs>

      {/* Raised paper disc backdrop for Ivory Embosser */}
      {showRaisedEmboss && doc.shape === "round" && (
        <circle
          cx={doc.widthMm / 2}
          cy={doc.heightMm / 2}
          r={doc.widthMm / 2 - 0.3}
          fill="#f2ead9"
          stroke="#b8a481"
          strokeWidth="0.3"
        />
      )}

      {/* Optional subtle physical cut boundary guide (stripped from export) */}
      {showCutGuide && (
        <g data-editor-only="true" pointerEvents="none">
          {doc.shape === "round" ? (
            <circle
              cx={doc.widthMm / 2}
              cy={doc.heightMm / 2}
              r={doc.widthMm / 2 - 0.1}
              fill="none"
              stroke="#9ca3af"
              strokeWidth="0.2"
              strokeDasharray="1.2 1.2"
            />
          ) : doc.shape === "oval" ? (
            <ellipse
              cx={doc.widthMm / 2}
              cy={doc.heightMm / 2}
              rx={doc.widthMm / 2 - 0.1}
              ry={doc.heightMm / 2 - 0.1}
              fill="none"
              stroke="#9ca3af"
              strokeWidth="0.2"
              strokeDasharray="1.2 1.2"
            />
          ) : (
            <rect
              x="0.1"
              y="0.1"
              width={doc.widthMm - 0.2}
              height={doc.heightMm - 0.2}
              rx={doc.cornerRadiusMm}
              fill="none"
              stroke="#9ca3af"
              strokeWidth="0.2"
              strokeDasharray="1.2 1.2"
            />
          )}
        </g>
      )}

      <g
        filter={
          showRaisedEmboss
            ? `url(#${embossFilterId})`
            : roughInk && !isEmbosser
              ? `url(#${filterId})`
              : undefined
        }
      >
        {/* Reserved mechanical centre band (Amber Dater date bands / Violet Counter 6-digit bands) */}
        {universe.reservedZone && (() => {
          const z = universe.reservedZone;
          const zx = (doc.widthMm - z.widthMm) / 2;
          const zy = (doc.heightMm - z.heightMm) / 2;
          const liveBandText =
            bandTextOverride?.trim() ||
            (z.kind === "date"
              ? clientTodayDate ?? z.sampleText
              : z.sampleText);
          return (
            <g data-reserved-band={z.kind} pointerEvents="none">
              {showEditorGuides && (
                <rect
                  data-editor-only="true"
                  x={zx}
                  y={zy}
                  width={z.widthMm}
                  height={z.heightMm}
                  rx={0.6}
                  fill="#fef3c7"
                  fillOpacity="0.45"
                  stroke="#b45309"
                  strokeWidth="0.22"
                  strokeDasharray="0.9 0.7"
                />
              )}
              <text
                x={doc.widthMm / 2}
                y={doc.heightMm / 2}
                fill={inkHex}
                fillOpacity={showEditorGuides ? "0.92" : "1"}
                fontFamily='"Courier Prime", "Courier New", monospace'
                fontSize={Math.min(3.3, z.heightMm * 0.54)}
                fontWeight="700"
                letterSpacing="0.32"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {liveBandText}
              </text>
            </g>
          );
        })()}

        {sortedObjects.map((obj) => {
          const cx = obj.x + obj.width / 2;
          const cy = obj.y + obj.height / 2;
          const rotTransform =
            obj.rotation && obj.type !== "border"
              ? `rotate(${obj.rotation} ${cx} ${cy})`
              : undefined;

          return (
            <g
              key={obj.id}
              data-obj-id={obj.id}
              transform={rotTransform}
              onPointerDown={
                onObjectPointerDown
                  ? (e) => onObjectPointerDown(e, obj)
                  : undefined
              }
              onDoubleClick={
                onObjectDoubleClick
                  ? (e) => {
                      e.stopPropagation();
                      onObjectDoubleClick(obj);
                    }
                  : undefined
              }
              style={{
                cursor:
                  onObjectPointerDown && obj.type !== "border" && !obj.locked
                    ? "move"
                    : undefined,
              }}
            >
              {obj.type === "border" && renderBorderObject(obj, doc, inkHex)}
              {obj.type === "text" && renderTextObject(obj)}
              {obj.type === "curved-text" && renderCurvedTextObject(obj)}
              {obj.type === "line" && renderLineObject(obj)}
              {obj.type === "shape" && renderShapeObject(obj, inkHex)}
              {obj.type === "icon" && renderIconObject(obj)}
              {obj.type === "image" && renderImageObject(obj)}
              {obj.type === "qr" && <QrVectorNode obj={obj} inkHex={inkHex} />}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
