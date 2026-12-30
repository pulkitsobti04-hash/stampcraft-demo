import QRCode from "qrcode";
import { getStampUniverseForDesign } from "@/lib/stampUniverses";
import {
  BorderEditorObject,
  CurvedTextEditorObject,
  EditorDocument,
  EditorObject,
  LineEditorObject,
  PT_TO_MM,
  QrEditorObject,
  ShapeEditorObject,
} from "./types";
import { getFontById, isFontLoadedInDocument } from "./fonts";

/**
 * SAMPLE PRINT SHOP SAFETY LIMITS
 * ---------------------------------------------------------------------------
 * Sample rubber/pre-inked die manufacturing tolerances for StampCraft Demo.
 */
export const SAMPLE_PRINT_LIMITS = {
  /** Minimum readable text size (pt) */
  minFontPt: 6,
  /** Warning threshold for script/signature fonts (pt) */
  minSignatureFontPt: 10,
  /** Minimum printable stroke width (mm) */
  minStrokeMm: 0.25,
  /** Minimum gap between double borders or closely stacked lines (mm) */
  minGapMm: 0.3,
  /** Safe inset margin from the outer cut edge (mm) */
  safeMarginMm: 1.5,
  /** Minimum effective image resolution for crisp dies (DPI) */
  minImageDpi: 200,
  /** Minimum scan-safe QR code physical width/height (mm) */
  minQrMm: 14,
  /** Minimum individual QR module width for rubber/flash stamp ink clarity (mm) */
  minQrModuleMm: 0.45,
  /** Minimum clear quiet zone around a QR code (mm) */
  minQrQuietZoneMm: 1.2,
} as const;

export type PrintIssueCode =
  | "text-too-small"
  | "signature-too-small"
  | "line-too-thin"
  | "gap-too-small"
  | "outside-safe-margin"
  | "overlapping-objects"
  | "overlapping-text"
  | "low-res-image"
  | "qr-too-small"
  | "qr-module-too-small"
  | "qr-quiet-zone"
  | "overlaps-reserved-band"
  | "compact-too-many-lines"
  | "missing-font";

export interface PrintCheckIssue {
  id: string;
  code: PrintIssueCode;
  severity: "error" | "warning";
  objectId?: string;
  title: string;
  detail: string;
  fixLabel?: string;
}

export interface PrintCheckReport {
  ready: boolean;
  issues: PrintCheckIssue[];
}

interface Box2D {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Shapes that act as decorative containers/frames around other objects (ignored for overlap). */
const CONTAINER_SHAPE_KINDS = new Set<ShapeEditorObject["shapeKind"]>([
  "rectangle",
  "rounded-rectangle",
  "circle",
  "oval",
  "shield",
  "ribbon",
  "date-box",
]);

function isContainerFrame(obj: EditorObject): boolean {
  if (obj.type === "border") return true;
  if (obj.type === "shape" && !obj.filled && CONTAINER_SHAPE_KINDS.has(obj.shapeKind)) {
    return true;
  }
  return false;
}

function getQrMetrics(qr: QrEditorObject): {
  modules: number;
  moduleSizeMm: number;
  quietZoneMm: number;
} {
  try {
    const data = QRCode.create(qr.value || "https://stampcraft-demo.example", {
      errorCorrectionLevel: qr.errorCorrection,
    });
    const modules = data.modules.size || 21;
    // StampSvgDocument renders 1 module internal quiet margin on each side
    const moduleSizeMm = Math.min(qr.width, qr.height) / (modules + 2);
    const quietZoneMm = Math.max(
      SAMPLE_PRINT_LIMITS.minQrQuietZoneMm,
      moduleSizeMm * 2
    );
    return { modules, moduleSizeMm, quietZoneMm };
  } catch {
    return {
      modules: 21,
      moduleSizeMm: Math.min(qr.width, qr.height) / 23,
      quietZoneMm: SAMPLE_PRINT_LIMITS.minQrQuietZoneMm,
    };
  }
}

/** Returns tight visual bounding box in mm for non-curved objects (accounting for rotation). */
function getObjectVisualBox(obj: EditorObject): Box2D {
  const x0 = obj.x;
  let y0 = obj.y;
  const x1 = obj.x + obj.width;
  let y1 = obj.y + obj.height;

  if (obj.type === "line") {
    const cy = obj.y + obj.height / 2;
    const half = Math.max(0.35, obj.strokeMm * 1.1);
    y0 = cy - half;
    y1 = cy + half;
  } else if (obj.type === "text") {
    // Tighten slightly to actual text ink height when box is taller than text
    const lines = obj.text.split("\n").length;
    const inkH = Math.min(
      obj.height,
      Math.max(obj.fontSizePt * PT_TO_MM * 1.15 * lines, obj.fontSizePt * PT_TO_MM)
    );
    const cy = obj.y + obj.height / 2;
    y0 = cy - inkH / 2;
    y1 = cy + inkH / 2;
  }

  if (obj.rotation && Math.abs(obj.rotation % 360) > 0.5) {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const rad = (obj.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const corners: [number, number][] = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
    let rx0 = Infinity;
    let ry0 = Infinity;
    let rx1 = -Infinity;
    let ry1 = -Infinity;
    for (const [px, py] of corners) {
      const rx = cx + (px - cx) * cos - (py - cy) * sin;
      const ry = cy + (px - cx) * sin + (py - cy) * cos;
      if (rx < rx0) rx0 = rx;
      if (ry < ry0) ry0 = ry;
      if (rx > rx1) rx1 = rx;
      if (ry > ry1) ry1 = ry;
    }
    return { x0: rx0, y0: ry0, x1: rx1, y1: ry1 };
  }

  return { x0, y0, x1, y1 };
}

function boxesIntersect(a: Box2D, b: Box2D, pad = 0.15): boolean {
  return (
    a.x0 + pad < b.x1 - pad &&
    a.x1 - pad > b.x0 + pad &&
    a.y0 + pad < b.y1 - pad &&
    a.y1 - pad > b.y0 + pad
  );
}

/**
 * Samples the REAL glyph arc band of a CurvedTextEditorObject (annular sector,
 * NOT the entire 2*r × 2*r bounding box!) so objects centered inside a round seal
 * do not false-positive, while anything actually hitting the curved letters does.
 */
function sampleCurvedTextGlyphCells(c: CurvedTextEditorObject): Box2D[] {
  const txt = c.text.trim();
  if (!txt) return [];
  const cx = c.x + c.width / 2;
  const cy = c.y + c.height / 2;
  const r = Math.max(4, c.radiusMm);
  const glyphH = c.fontSizePt * PT_TO_MM;
  const charW = glyphH * 0.56 + (c.letterSpacingMm || 0);
  const arcLen = Math.min(Math.PI * 1.85 * r, Math.max(glyphH, txt.length * charW));
  const halfAngle = arcLen / (2 * r);

  const isTop = c.flip ? c.placement !== "top" : c.placement === "top";
  const baseAngle =
    (isTop ? -Math.PI / 2 : Math.PI / 2) + ((c.startAngleDeg || 0) * Math.PI) / 180;

  const steps = Math.max(6, Math.min(28, Math.ceil(txt.length * 1.2)));
  const cellHalf = glyphH * 0.42;
  const cells: Box2D[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = baseAngle - halfAngle + t * halfAngle * 2;
    const px = cx + r * Math.cos(angle);
    const py = cy + r * Math.sin(angle);
    cells.push({
      x0: px - cellHalf,
      y0: py - cellHalf,
      x1: px + cellHalf,
      y1: py + cellHalf,
    });
  }
  return cells;
}

/** Exact segment-vs-AABB intersection (Liang-Barsky) with stroke half-width clearance. */
function segmentIntersectsBox(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  box: Box2D
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const checks: [number, number][] = [
    [-dx, x1 - box.x0],
    [dx, box.x1 - x1],
    [-dy, y1 - box.y0],
    [dy, box.y1 - y1],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

function lineEndpoints(line: LineEditorObject): [number, number, number, number] {
  const cx = line.x + line.width / 2;
  const cy = line.y + line.height / 2;
  const halfLen = line.width / 2;
  const rad = ((line.rotation || 0) * Math.PI) / 180;
  const dx = halfLen * Math.cos(rad);
  const dy = halfLen * Math.sin(rad);
  return [cx - dx, cy - dy, cx + dx, cy + dy];
}

function lineIntersectsBox(line: LineEditorObject, box: Box2D): boolean {
  const [x1, y1, x2, y2] = lineEndpoints(line);
  const pad = Math.max(0.18, line.strokeMm * 0.55);
  const expanded: Box2D = {
    x0: box.x0 - pad,
    y0: box.y0 - pad,
    x1: box.x1 + pad,
    y1: box.y1 + pad,
  };
  return segmentIntersectsBox(x1, y1, x2, y2, expanded);
}

function objectsOverlap(a: EditorObject, b: EditorObject): boolean {
  // Expand QR box slightly by its required quiet zone clearance when checking overlaps
  const expandQr = (o: EditorObject, box: Box2D): Box2D => {
    if (o.type !== "qr") return box;
    const { quietZoneMm } = getQrMetrics(o);
    const q = Math.min(1.2, quietZoneMm * 0.5);
    return {
      x0: box.x0 - q,
      y0: box.y0 - q,
      x1: box.x1 + q,
      y1: box.y1 + q,
    };
  };

  // Exact divider-line intersection so text crossing or touching a line NEVER false-passes
  if (a.type === "line" && b.type === "curved-text") {
    return sampleCurvedTextGlyphCells(b).some((cb) => lineIntersectsBox(a, cb));
  }
  if (b.type === "line" && a.type === "curved-text") {
    return sampleCurvedTextGlyphCells(a).some((ca) => lineIntersectsBox(b, ca));
  }
  if (a.type === "line" && b.type !== "line") {
    return lineIntersectsBox(a, expandQr(b, getObjectVisualBox(b)));
  }
  if (b.type === "line" && a.type !== "line") {
    return lineIntersectsBox(b, expandQr(a, getObjectVisualBox(a)));
  }

  if (a.type === "curved-text" && b.type === "curved-text") {
    const cellsA = sampleCurvedTextGlyphCells(a);
    const cellsB = sampleCurvedTextGlyphCells(b);
    return cellsA.some((ca) => cellsB.some((cb) => boxesIntersect(ca, cb, 0.1)));
  }

  if (a.type === "curved-text") {
    const cellsA = sampleCurvedTextGlyphCells(a);
    const boxB = expandQr(b, getObjectVisualBox(b));
    return cellsA.some((ca) => boxesIntersect(ca, boxB, 0.1));
  }

  if (b.type === "curved-text") {
    const boxA = expandQr(a, getObjectVisualBox(a));
    const cellsB = sampleCurvedTextGlyphCells(b);
    return cellsB.some((cb) => boxesIntersect(boxA, cb, 0.1));
  }

  const boxA = expandQr(a, getObjectVisualBox(a));
  const boxB = expandQr(b, getObjectVisualBox(b));
  return boxesIntersect(boxA, boxB, 0.2);
}

function isObjectOutsideSafeMargin(
  obj: EditorObject,
  doc: EditorDocument
): boolean {
  if (obj.type === "border") return false;
  const margin = SAMPLE_PRINT_LIMITS.safeMarginMm;

  if (doc.shape === "round") {
    const cx = doc.widthMm / 2;
    const cy = doc.heightMm / 2;
    const safeR = Math.max(4, doc.widthMm / 2 - margin);

    if (obj.type === "curved-text") {
      const textH = obj.fontSizePt * PT_TO_MM;
      return obj.radiusMm + textH * 0.6 > safeR + 0.4;
    }

    const box = getObjectVisualBox(obj);
    const corners: [number, number][] = [
      [box.x0, box.y0],
      [box.x1, box.y0],
      [box.x0, box.y1],
      [box.x1, box.y1],
    ];
    return corners.some(
      ([px, py]) => Math.hypot(px - cx, py - cy) > safeR + 0.4
    );
  }

  if (doc.shape === "oval") {
    const cx = doc.widthMm / 2;
    const cy = doc.heightMm / 2;
    const rx = Math.max(4, doc.widthMm / 2 - margin);
    const ry = Math.max(4, doc.heightMm / 2 - margin);
    const box = getObjectVisualBox(obj);
    const corners: [number, number][] = [
      [box.x0, box.y0],
      [box.x1, box.y0],
      [box.x0, box.y1],
      [box.x1, box.y1],
    ];
    return corners.some(([px, py]) => {
      const nx = (px - cx) / rx;
      const ny = (py - cy) / ry;
      return nx * nx + ny * ny > 1.06;
    });
  }

  const box = getObjectVisualBox(obj);
  return (
    box.x0 < margin - 0.3 ||
    box.y0 < margin - 0.3 ||
    box.x1 > doc.widthMm - margin + 0.3 ||
    box.y1 > doc.heightMm - margin + 0.3
  );
}

export function runPrintCheck(doc: EditorDocument): PrintCheckReport {
  const issues: PrintCheckIssue[] = [];
  const visibleObjects = doc.objects.filter((o) => !o.hidden);
  const universe = getStampUniverseForDesign(doc);
  const effectiveMinFontPt =
    universe.compactMinFontPt ?? SAMPLE_PRINT_LIMITS.minFontPt;

  // Reserved centre band box for Amber Dater (date bands) & Violet Counter (6-digit bands)
  const reservedBandBox: Box2D | null = universe.reservedZone
    ? {
        x0: (doc.widthMm - universe.reservedZone.widthMm) / 2,
        y0: (doc.heightMm - universe.reservedZone.heightMm) / 2,
        x1: (doc.widthMm + universe.reservedZone.widthMm) / 2,
        y1: (doc.heightMm + universe.reservedZone.heightMm) / 2,
      }
    : null;

  for (const obj of visibleObjects) {
    // 1. Text & curved text checks (honouring Slate Pocket small-size minimum)
    if (obj.type === "text" || obj.type === "curved-text") {
      if (obj.text.trim().length > 0) {
        if (obj.fontSizePt < effectiveMinFontPt) {
          issues.push({
            id: `small-${obj.id}`,
            code: "text-too-small",
            severity: "error",
            objectId: obj.id,
            title: universe.compactMinFontPt
              ? `Pocket text under ${effectiveMinFontPt} pt`
              : `Text under ${effectiveMinFontPt} pt`,
            detail: universe.compactMinFontPt
              ? `"${obj.name}" is ${obj.fontSizePt} pt. Compact ${doc.widthMm} × ${doc.heightMm} mm pocket dies need at least ${effectiveMinFontPt} pt for crisp printing.`
              : `"${obj.name}" is ${obj.fontSizePt} pt. Letters under ${effectiveMinFontPt} pt can fill with ink.`,
            fixLabel: `Set to ${Math.max(effectiveMinFontPt, 8)} pt`,
          });
        }

        const fontMeta = getFontById(obj.fontId);
        if (
          fontMeta?.category === "signature" &&
          obj.fontSizePt < SAMPLE_PRINT_LIMITS.minSignatureFontPt
        ) {
          issues.push({
            id: `sig-${obj.id}`,
            code: "signature-too-small",
            severity: "warning",
            objectId: obj.id,
            title: `Signature script under ${SAMPLE_PRINT_LIMITS.minSignatureFontPt} pt`,
            detail: `"${obj.name}" uses ${fontMeta.label} at ${obj.fontSizePt} pt — fine strokes may break.`,
            fixLabel: `Raise to ${SAMPLE_PRINT_LIMITS.minSignatureFontPt} pt`,
          });
        }

        if (!isFontLoadedInDocument(obj.fontId, obj.fontWeight, Boolean(obj.italic))) {
          issues.push({
            id: `font-${obj.id}`,
            code: "missing-font",
            severity: "warning",
            objectId: obj.id,
            title: "Font still loading",
            detail: `"${fontMeta?.label ?? obj.fontId}" (${obj.fontWeight}) is not loaded yet in the browser.`,
            fixLabel: "Load font now",
          });
        }
      }
    }

    // 2. Thin line / shape / border stroke check (< 0.25 mm)
    if (
      (obj.type === "line" || obj.type === "shape" || obj.type === "border") &&
      !(obj.type === "border" && obj.frameStyle === "none") &&
      obj.strokeMm < SAMPLE_PRINT_LIMITS.minStrokeMm
    ) {
      issues.push({
        id: `stroke-${obj.id}`,
        code: "line-too-thin",
        severity: "error",
        objectId: obj.id,
        title: `Line thinner than ${SAMPLE_PRINT_LIMITS.minStrokeMm} mm`,
        detail: `"${obj.name}" has ${obj.strokeMm.toFixed(2)} mm stroke width.`,
        fixLabel: `Set to ${SAMPLE_PRINT_LIMITS.minStrokeMm} mm`,
      });
    }

    // 3. Border double-line gap check (< 0.3 mm)
    if (
      obj.type === "border" &&
      (obj.frameStyle === "double" || obj.frameStyle === "thick-thin")
    ) {
      const b = obj as BorderEditorObject;
      if (b.gapMm < SAMPLE_PRINT_LIMITS.minGapMm) {
        issues.push({
          id: `gap-${obj.id}`,
          code: "gap-too-small",
          severity: "error",
          objectId: obj.id,
          title: `Border gap under ${SAMPLE_PRINT_LIMITS.minGapMm} mm`,
          detail: `"${obj.name}" gap is ${b.gapMm.toFixed(2)} mm and may bleed together.`,
          fixLabel: "Set gap to 0.8 mm",
        });
      }
    }

    // 4. Image effective DPI check
    if (obj.type === "image" && obj.width > 0 && obj.height > 0) {
      const dpiX = (obj.naturalWidth * obj.cropW) / (obj.width / 25.4);
      const dpiY = (obj.naturalHeight * obj.cropH) / (obj.height / 25.4);
      const effDpi = Math.round(Math.min(dpiX, dpiY));
      if (Number.isFinite(effDpi) && effDpi < SAMPLE_PRINT_LIMITS.minImageDpi) {
        issues.push({
          id: `dpi-${obj.id}`,
          code: "low-res-image",
          severity: "warning",
          objectId: obj.id,
          title: `Low-resolution artwork (${effDpi} DPI)`,
          detail: `"${obj.name}" is below ${SAMPLE_PRINT_LIMITS.minImageDpi} DPI at ${obj.width.toFixed(1)} × ${obj.height.toFixed(1)} mm.`,
          fixLabel: "Shrink to crisp size",
        });
      }
    }

    // 5. QR scan-safe size, minimum module size & quiet zone check
    if (obj.type === "qr") {
      const { modules, moduleSizeMm, quietZoneMm } = getQrMetrics(obj);
      const minSide = Math.min(obj.width, obj.height);
      if (minSide < SAMPLE_PRINT_LIMITS.minQrMm) {
        issues.push({
          id: `qr-${obj.id}`,
          code: "qr-too-small",
          severity: "error",
          objectId: obj.id,
          title: `QR code smaller than ${SAMPLE_PRINT_LIMITS.minQrMm} mm`,
          detail: `"${obj.name}" is ${minSide.toFixed(1)} mm — phones may fail to scan it.`,
          fixLabel: `Resize to ${SAMPLE_PRINT_LIMITS.minQrMm} mm`,
        });
      } else if (moduleSizeMm < SAMPLE_PRINT_LIMITS.minQrModuleMm) {
        const recommendedMm = Math.ceil((modules + 2) * SAMPLE_PRINT_LIMITS.minQrModuleMm);
        issues.push({
          id: `qr-mod-${obj.id}`,
          code: "qr-module-too-small",
          severity: "error",
          objectId: obj.id,
          title: `QR dots too small (${moduleSizeMm.toFixed(2)} mm)`,
          detail: `At ${modules}×${modules} modules, each dot is below ${SAMPLE_PRINT_LIMITS.minQrModuleMm} mm and may blur with stamp ink. Shorten the URL or enlarge to ${recommendedMm} mm.`,
          fixLabel: `Resize to ${Math.min(Math.floor(Math.min(doc.widthMm, doc.heightMm) - 3), recommendedMm)} mm`,
        });
      }

      // Quiet zone check against outer border / edges
      const border = visibleObjects.find(
        (o): o is BorderEditorObject => o.type === "border" && o.frameStyle !== "none"
      );
      const borderInset = border
        ? border.insetMm +
          border.strokeMm +
          (border.frameStyle === "double" || border.frameStyle === "thick-thin"
            ? border.gapMm + border.strokeMm * 0.65
            : 0)
        : 0.4;
      const minClear = borderInset + quietZoneMm;
      if (
        obj.x < minClear - 0.1 ||
        obj.y < minClear - 0.1 ||
        obj.x + obj.width > doc.widthMm - minClear + 0.1 ||
        obj.y + obj.height > doc.heightMm - minClear + 0.1
      ) {
        issues.push({
          id: `qr-qz-${obj.id}`,
          code: "qr-quiet-zone",
          severity: "error",
          objectId: obj.id,
          title: "QR quiet zone too tight",
          detail: `"${obj.name}" needs at least ${quietZoneMm.toFixed(1)} mm of blank space from the border to scan reliably.`,
          fixLabel: "Move inside quiet zone",
        });
      }
    }

    // 6. Outside safe margin check
    if (isObjectOutsideSafeMargin(obj, doc)) {
      issues.push({
        id: `margin-${obj.id}`,
        code: "outside-safe-margin",
        severity: "error",
        objectId: obj.id,
        title: "Outside safe margin",
        detail: `"${obj.name}" extends past the ${SAMPLE_PRINT_LIMITS.safeMarginMm} mm inner safe margin.`,
        fixLabel: "Fit inside margin",
      });
    }

    // 6b. Reserved centre date / 6-digit number band overlap check
    if (
      reservedBandBox &&
      universe.reservedZone &&
      !isContainerFrame(obj) &&
      !((obj.type === "text" || obj.type === "curved-text") && !obj.text.trim())
    ) {
      const hitsBand =
        obj.type === "curved-text"
          ? sampleCurvedTextGlyphCells(obj).some((cell) =>
              boxesIntersect(cell, reservedBandBox, 0.1)
            )
          : boxesIntersect(getObjectVisualBox(obj), reservedBandBox, 0.15);

      if (hitsBand) {
        issues.push({
          id: `reserved-${obj.id}`,
          code: "overlaps-reserved-band",
          severity: "error",
          objectId: obj.id,
          title: `Overlaps reserved ${universe.reservedZone.label}`,
          detail: `"${obj.name}" enters the centre ${universe.reservedZone.widthMm} × ${universe.reservedZone.heightMm} mm ${universe.reservedZone.label}. Keep text above or below the bands.`,
          fixLabel: "Move clear of band",
        });
      }
    }
  }

  // 6c. Compact pocket stamp line density check (Slate Pocket 38 x 14 mm)
  if (universe.compactMinFontPt) {
    const visibleTextCount = visibleObjects.filter(
      (o) =>
        (o.type === "text" || o.type === "curved-text") &&
        o.text.trim().length > 0
    ).length;
    if (visibleTextCount > 3) {
      issues.push({
        id: "compact-lines-limit",
        code: "compact-too-many-lines",
        severity: "warning",
        title: "Too many lines for compact pocket stamp",
        detail: `${visibleTextCount} text lines are crowded for a ${doc.widthMm} × ${doc.heightMm} mm pocket body. Keep 2–3 lines for clean impressions.`,
      });
    }
  }

  // 7. Full pairwise overlap check across ALL visible non-frame object types
  //    (text, curved-text, qr, icon, image, filled shape, line)
  const overlapCandidates = visibleObjects.filter((o) => {
    if (isContainerFrame(o)) return false;
    if ((o.type === "text" || o.type === "curved-text") && !o.text.trim()) {
      return false;
    }
    return true;
  });

  const reportedPairs = new Set<string>();
  for (let i = 0; i < overlapCandidates.length; i++) {
    for (let j = i + 1; j < overlapCandidates.length; j++) {
      const a = overlapCandidates[i];
      const b = overlapCandidates[j];
      if (!objectsOverlap(a, b)) continue;

      const pairKey = [a.id, b.id].sort().join("|");
      if (reportedPairs.has(pairKey)) continue;
      reportedPairs.add(pairKey);

      const involvesQr = a.type === "qr" || b.type === "qr";
      const bothStraightText = a.type === "text" && b.type === "text";
      const textCrossingLine =
        (a.type === "line" && (b.type === "text" || b.type === "curved-text")) ||
        (b.type === "line" && (a.type === "text" || a.type === "curved-text"));
      const target =
        b.type === "qr"
          ? b
          : a.type === "qr"
            ? a
            : textCrossingLine
              ? a.type === "line"
                ? b
                : a
              : b;

      issues.push({
        id: `overlap-${pairKey}`,
        code: bothStraightText ? "overlapping-text" : "overlapping-objects",
        severity: "error",
        objectId: target.id,
        title: involvesQr
          ? `QR overlaps "${a.type === "qr" ? b.name : a.name}"`
          : textCrossingLine
            ? "Text crosses divider line"
            : "Overlapping elements",
        detail: textCrossingLine
          ? `"${(a.type === "line" ? b : a).name}" crosses "${(a.type === "line" ? a : b).name}" and will print over the divider line.`
          : `"${a.name}" and "${b.name}" overlap on the stamp and will print on top of each other.`,
        fixLabel: bothStraightText
          ? "Separate lines"
          : textCrossingLine
            ? "Move clear of line"
            : "Move apart",
      });
    }
  }

  return {
    ready: issues.length === 0,
    issues,
  };
}
