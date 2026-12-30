import {
  InkColor,
  StampDesign,
  StampType,
} from "@/lib/stampTypes";
import {
  BorderEditorObject,
  CurvedTextEditorObject,
  EditorDocument,
  EditorObject,
  EditorShape,
  FrameStyle,
  IconEditorObject,
  ImageEditorObject,
  LineEditorObject,
  PT_TO_MM,
  QrEditorObject,
  TextEditorObject,
  applyTextCase,
} from "./types";
import { editorDocToLegacyStampDesign } from "./migration";

const SAFE_MARGIN_MM = 1.5;
const MIN_FONT_PT = 6;
const MIN_STROKE_MM = 0.25;
const MIN_GAP_MM = 0.3;
const MIN_QR_MM = 14;

const MONTHS_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

/** Formats today's date in the user's local time zone, e.g. "29 DEC 2026". */
export function formatLocalTodayStampDate(now: Date = new Date()): string {
  const day = String(now.getDate()).padStart(2, "0");
  const mon = MONTHS_SHORT[now.getMonth()] ?? "JAN";
  const year = now.getFullYear();
  return `${day} ${mon} ${year}`;
}

export function getReservedBandSpec(editionId?: string, stampType?: StampType): {
  kind: "date" | "counter";
  widthMm: number;
  heightMm: number;
} | null {
  if (editionId === "amber-dater" || stampType === "date-stamp") {
    return { kind: "date", widthMm: 30, heightMm: 6.2 };
  }
  if (editionId === "violet-counter" || stampType === "numbering-stamp") {
    return { kind: "counter", widthMm: 22, heightMm: 5.8 };
  }
  return null;
}

export function getDefaultBandValue(
  kind: "date" | "counter",
  now?: Date
): string {
  return kind === "date" ? formatLocalTodayStampDate(now) : "001248";
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

/**
 * Estimates single-line text width in mm at scaleX = 1 (never stretched).
 * Slightly conservative so letters stay cleanly clear of borders & rings.
 */
function estimateLineWidthMm(
  text: string,
  fontSizePt: number,
  letterSpacingMm: number,
  textCase: TextEditorObject["textCase"] = "none",
  isSerif = false
): number {
  const rendered = applyTextCase(text, textCase).trim();
  if (!rendered) return 0;
  const fontSizeMm = fontSizePt * PT_TO_MM;
  const isHindi = hasDevanagari(rendered);
  const isUpper = rendered === rendered.toUpperCase() && /[A-Z]/.test(rendered);
  const charFactor = isHindi
    ? 0.68
    : isUpper
      ? isSerif
        ? 0.66
        : 0.64
      : isSerif
        ? 0.56
        : 0.54;
  return (
    rendered.length * fontSizeMm * charFactor +
    Math.max(0, rendered.length - 1) * Math.max(0, letterSpacingMm)
  );
}

/**
 * Fits text to a target horizontal width strictly by lowering fontSizePt down to minPt,
 * and shortening ONLY if needed at minPt. Never squeezes or stretches letters (scaleX stays 1).
 */
function fitStraightTextToWidth(
  rawText: string,
  maxWidthMm: number,
  preferredPt: number,
  minPt: number,
  letterSpacingMm: number,
  textCase: TextEditorObject["textCase"],
  isSerif: boolean,
  allowShorten = true
): { text: string; fontSizePt: number; letterSpacingMm: number } {
  const clean = rawText.trim();
  if (!clean) {
    return { text: clean, fontSizePt: preferredPt, letterSpacingMm };
  }

  let pt = preferredPt;
  let ls = letterSpacingMm;
  while (
    pt > minPt &&
    estimateLineWidthMm(clean, pt, ls, textCase, isSerif) > maxWidthMm
  ) {
    pt = Math.max(minPt, Number((pt - 0.5).toFixed(1)));
  }
  if (
    estimateLineWidthMm(clean, pt, ls, textCase, isSerif) > maxWidthMm &&
    ls > 0.05
  ) {
    ls = 0.05;
  }

  let finalText = clean;
  if (
    allowShorten &&
    estimateLineWidthMm(finalText, pt, ls, textCase, isSerif) > maxWidthMm
  ) {
    while (
      finalText.length > 4 &&
      estimateLineWidthMm(finalText, pt, ls, textCase, isSerif) > maxWidthMm
    ) {
      finalText = finalText.slice(0, -1).trimEnd();
    }
  }

  return { text: finalText, fontSizePt: pt, letterSpacingMm: ls };
}

/**
 * Fits curved text cleanly inside a safe arc sweep (max ~145° so top and bottom curves
 * never collide at 3 & 9 o'clock) without stretching letters.
 */
function fitCurvedTextToArc(
  rawText: string,
  radiusMm: number,
  preferredPt: number,
  minPt: number,
  letterSpacingMm: number,
  textCase: CurvedTextEditorObject["textCase"],
  isSerif: boolean,
  maxArcDeg = 142,
  allowShorten = true
): { text: string; fontSizePt: number; letterSpacingMm: number } {
  const maxArcLen = (radiusMm * maxArcDeg * Math.PI) / 180;
  return fitStraightTextToWidth(
    rawText,
    maxArcLen,
    preferredPt,
    minPt,
    letterSpacingMm,
    textCase,
    isSerif,
    allowShorten
  );
}

function makeBorder(
  widthMm: number,
  heightMm: number,
  frameStyle: FrameStyle,
  strokeMm: number,
  gapMm: number,
  insetMm: number,
  cornerRadiusMm: number
): BorderEditorObject {
  return {
    id: "b-main",
    name: "Outer frame",
    type: "border",
    x: 0,
    y: 0,
    width: widthMm,
    height: heightMm,
    rotation: 0,
    zIndex: 0,
    locked: true,
    hidden: false,
    frameStyle,
    strokeMm,
    gapMm,
    insetMm,
    cornerRadiusMm,
  };
}

function makeTextObj(
  partial: Omit<
    TextEditorObject,
    "type" | "rotation" | "locked" | "hidden" | "italic" | "underline" | "align" | "lineHeight" | "scaleX" | "inverted"
  > &
    Partial<
      Pick<
        TextEditorObject,
        "rotation" | "locked" | "hidden" | "italic" | "underline" | "align" | "lineHeight" | "scaleX" | "inverted"
      >
    >
): TextEditorObject {
  return {
    type: "text",
    rotation: 0,
    locked: false,
    hidden: false,
    italic: false,
    underline: false,
    align: "center",
    lineHeight: 1.18,
    scaleX: 1,
    inverted: false,
    ...partial,
  };
}

function makeCurvedObj(
  partial: Omit<
    CurvedTextEditorObject,
    "type" | "rotation" | "locked" | "hidden" | "italic" | "startAngleDeg" | "arcSweepDeg" | "flip"
  > &
    Partial<
      Pick<
        CurvedTextEditorObject,
        "rotation" | "locked" | "hidden" | "italic" | "startAngleDeg" | "arcSweepDeg" | "flip"
      >
    >
): CurvedTextEditorObject {
  return {
    type: "curved-text",
    rotation: 0,
    locked: false,
    hidden: false,
    italic: false,
    startAngleDeg: 0,
    arcSweepDeg: 140,
    flip: false,
    ...partial,
  };
}

function makeLineObj(
  id: string,
  name: string,
  x: number,
  y: number,
  width: number,
  strokeMm: number,
  zIndex: number
): LineEditorObject {
  return {
    id,
    name,
    type: "line",
    x: round2(x),
    y: round2(y),
    width: round2(width),
    height: 0.8,
    rotation: 0,
    zIndex,
    locked: false,
    hidden: false,
    lineStyle: "solid",
    strokeMm,
  };
}

function makeStarIcon(
  id: string,
  name: string,
  cx: number,
  cy: number,
  sizeMm: number,
  zIndex: number
): IconEditorObject {
  return {
    id,
    name,
    type: "icon",
    x: round2(cx - sizeMm / 2),
    y: round2(cy - sizeMm / 2),
    width: round2(sizeMm),
    height: round2(sizeMm),
    rotation: 0,
    zIndex,
    locked: false,
    hidden: false,
    iconId: "star",
    flipX: false,
    flipY: false,
  };
}

export const ALL_EDITION_IDS = [
  "emerald-flash",
  "walnut-craft",
  "cobalt-press",
  "crimson-seal",
  "amber-dater",
  "slate-pocket",
  "violet-counter",
  "ivory-embosser",
] as const;

export type StampEditionId = (typeof ALL_EDITION_IDS)[number];

export function resolveEditionIdForStampType(
  stampType: StampType,
  shape: EditorShape = "rectangle"
): StampEditionId {
  switch (stampType) {
    case "pre-inked":
      return shape === "round" ? "crimson-seal" : "emerald-flash";
    case "rubber":
      return "walnut-craft";
    case "self-inking":
      return "cobalt-press";
    case "date-stamp":
      return "amber-dater";
    case "pocket-self-inking":
      return "slate-pocket";
    case "numbering-stamp":
      return "violet-counter";
    case "embosser":
      return "ivory-embosser";
  }
}

/**
 * Single source of truth for the canonical default EditorDocument of all 8 stamps.
 * Used identically across Home live proof, Collection cards, Designer, Test Press,
 * Quote, and PNG/SVG/PDF exports. Every default passes Print Check with 0 issues.
 */
export function buildStampDefaultEditorDoc(
  editionId: string,
  customName?: string
): EditorDocument {
  const cleanCustom = customName?.trim() || "";

  switch (editionId) {
    // 1. Emerald Flash 47x18: thin single border. "KAVERI PRINT WORKS" bold,
    //    "Authorised Signatory" below, short divider between.
    case "emerald-flash": {
      const company = fitStraightTextToWidth(
        cleanCustom || "KAVERI PRINT WORKS",
        41,
        9.5,
        6,
        0.12,
        "uppercase",
        false
      );
      return {
        version: 2,
        designName: "Emerald Flash",
        editionId: "emerald-flash",
        stampType: "pre-inked",
        shape: "rectangle",
        widthMm: 47,
        heightMm: 18,
        cornerRadiusMm: 1.0,
        inkColor: "green",
        objects: [
          makeBorder(47, 18, "single", 0.4, 0.8, 0.7, 1.0),
          makeTextObj({
            id: "txt-company",
            name: "Company name",
            x: 2.5,
            y: 2.6,
            width: 42,
            height: 4.8,
            zIndex: 1,
            text: company.text,
            fontId: "inter",
            fontSizePt: company.fontSizePt,
            fontWeight: 700,
            letterSpacingMm: company.letterSpacingMm,
            textCase: "uppercase",
          }),
          makeLineObj("ln-divider", "Divider", 14.5, 8.6, 18, 0.32, 2),
          makeTextObj({
            id: "txt-role",
            name: "Role",
            x: 2.5,
            y: 10.6,
            width: 42,
            height: 4.2,
            zIndex: 3,
            text: "Authorised Signatory",
            fontId: "inter",
            fontSizePt: 7.5,
            fontWeight: 500,
            letterSpacingMm: 0.08,
            textCase: "none",
          }),
        ],
      };
    }

    // 2. Walnut Heritage 58x22: double border. Company name in serif, divider,
    //    "GST & Packaging Seal", "Bengaluru · Sample".
    case "walnut-craft": {
      const company = fitStraightTextToWidth(
        cleanCustom || "KAVERI PRINT WORKS",
        49,
        10.5,
        6,
        0.14,
        "uppercase",
        true
      );
      return {
        version: 2,
        designName: "Walnut Heritage",
        editionId: "walnut-craft",
        stampType: "rubber",
        shape: "rectangle",
        widthMm: 58,
        heightMm: 22,
        cornerRadiusMm: 0.8,
        inkColor: "black",
        objects: [
          makeBorder(58, 22, "double", 0.55, 0.7, 0.7, 0.8),
          makeTextObj({
            id: "txt-company",
            name: "Company name",
            x: 3.5,
            y: 3.4,
            width: 51,
            height: 5.0,
            zIndex: 1,
            text: company.text,
            fontId: "playfair-display",
            fontSizePt: company.fontSizePt,
            fontWeight: 700,
            letterSpacingMm: company.letterSpacingMm,
            textCase: "uppercase",
          }),
          makeLineObj("ln-divider", "Divider", 13.0, 9.2, 32, 0.35, 2),
          makeTextObj({
            id: "txt-subtitle",
            name: "Seal purpose",
            x: 3.5,
            y: 10.8,
            width: 51,
            height: 3.6,
            zIndex: 3,
            text: "GST & Packaging Seal",
            fontId: "inter",
            fontSizePt: 7.5,
            fontWeight: 600,
            letterSpacingMm: 0.06,
            textCase: "none",
          }),
          makeTextObj({
            id: "txt-city",
            name: "Location",
            x: 3.5,
            y: 15.0,
            width: 51,
            height: 3.4,
            zIndex: 4,
            text: "Bengaluru · Sample",
            fontId: "inter",
            fontSizePt: 6.8,
            fontWeight: 400,
            letterSpacingMm: 0.08,
            textCase: "none",
          }),
        ],
      };
    }

    // 3. Cobalt Press 58x22: no border. "For KAVERI PRINT WORKS" at top,
    //    clear signature space, line, "Authorised Signatory" at bottom.
    case "cobalt-press": {
      const rawTop = cleanCustom
        ? cleanCustom.toLowerCase().startsWith("for ")
          ? cleanCustom
          : `For ${cleanCustom.toUpperCase()}`
        : "For KAVERI PRINT WORKS";
      const top = fitStraightTextToWidth(
        rawTop,
        51,
        9.5,
        6,
        0.08,
        "none",
        false
      );
      return {
        version: 2,
        designName: "Cobalt Press",
        editionId: "cobalt-press",
        stampType: "self-inking",
        shape: "rectangle",
        widthMm: 58,
        heightMm: 22,
        cornerRadiusMm: 1.0,
        inkColor: "blue",
        objects: [
          makeBorder(58, 22, "none", 0.55, 0.9, 0.7, 1.0),
          makeTextObj({
            id: "txt-for-company",
            name: "For company",
            x: 2.5,
            y: 2.0,
            width: 53,
            height: 4.6,
            zIndex: 1,
            text: top.text,
            fontId: "inter",
            fontSizePt: top.fontSizePt,
            fontWeight: 700,
            letterSpacingMm: top.letterSpacingMm,
            textCase: "none",
          }),
          makeLineObj("ln-signature", "Signature line", 11.0, 14.0, 36, 0.35, 2),
          makeTextObj({
            id: "txt-signatory",
            name: "Signatory",
            x: 2.5,
            y: 15.8,
            width: 53,
            height: 4.0,
            zIndex: 3,
            text: "Authorised Signatory",
            fontId: "inter",
            fontSizePt: 7.5,
            fontWeight: 500,
            letterSpacingMm: 0.06,
            textCase: "none",
          }),
        ],
      };
    }

    // 4. Crimson Seal 45 round: double ring. Company name curved on top,
    //    "BENGALURU · SAMPLE" curved below, "DIRECTOR" in the centre, two small stars at sides.
    case "crimson-seal": {
      const topR = 15.8;
      const botR = 16.0;
      const top = fitCurvedTextToArc(
        cleanCustom || "KAVERI PRINT WORKS",
        topR,
        8.5,
        6,
        0.32,
        "uppercase",
        true,
        136
      );
      return {
        version: 2,
        designName: "Crimson Seal",
        editionId: "crimson-seal",
        stampType: "pre-inked",
        shape: "round",
        widthMm: 45,
        heightMm: 45,
        cornerRadiusMm: 0,
        inkColor: "red",
        objects: [
          makeBorder(45, 45, "double", 0.6, 0.85, 0.8, 0),
          makeCurvedObj({
            id: "ct-top",
            name: "Top curved name",
            x: round2(22.5 - topR),
            y: round2(22.5 - topR),
            width: round2(topR * 2),
            height: round2(topR * 2),
            zIndex: 1,
            text: top.text,
            fontId: "playfair-display",
            fontSizePt: top.fontSizePt,
            fontWeight: 700,
            placement: "top",
            radiusMm: topR,
            letterSpacingMm: top.letterSpacingMm,
            textCase: "uppercase",
          }),
          makeCurvedObj({
            id: "ct-bottom",
            name: "Bottom curved city",
            x: round2(22.5 - botR),
            y: round2(22.5 - botR),
            width: round2(botR * 2),
            height: round2(botR * 2),
            zIndex: 2,
            text: "BENGALURU · SAMPLE",
            fontId: "inter",
            fontSizePt: 7.5,
            fontWeight: 600,
            placement: "bottom",
            radiusMm: botR,
            letterSpacingMm: 0.28,
            textCase: "uppercase",
          }),
          makeStarIcon("ic-star-l", "Left star", 22.5 - topR, 22.5, 2.5, 3),
          makeStarIcon("ic-star-r", "Right star", 22.5 + topR, 22.5, 2.5, 4),
          makeTextObj({
            id: "txt-center",
            name: "Centre title",
            x: 11.5,
            y: 20.1,
            width: 22,
            height: 4.8,
            zIndex: 5,
            text: "DIRECTOR",
            fontId: "inter",
            fontSizePt: 9.5,
            fontWeight: 700,
            letterSpacingMm: 0.25,
            textCase: "uppercase",
          }),
        ],
      };
    }

    // 5. Amber Dater 58x22: single border. Company name above the date band,
    //    "RECEIVED" below it. Nothing inside the band (y in [7.9, 14.1]).
    case "amber-dater": {
      const company = fitStraightTextToWidth(
        cleanCustom || "KAVERI PRINT WORKS",
        50,
        9.0,
        6,
        0.14,
        "uppercase",
        false
      );
      return {
        version: 2,
        designName: "Amber Dater",
        editionId: "amber-dater",
        stampType: "date-stamp",
        shape: "rectangle",
        widthMm: 58,
        heightMm: 22,
        cornerRadiusMm: 1.0,
        inkColor: "red",
        objects: [
          makeBorder(58, 22, "single", 0.45, 0.8, 0.7, 1.0),
          makeTextObj({
            id: "txt-top",
            name: "Company name",
            x: 3.5,
            y: 2.3,
            width: 51,
            height: 4.4,
            zIndex: 1,
            text: company.text,
            fontId: "inter",
            fontSizePt: company.fontSizePt,
            fontWeight: 700,
            letterSpacingMm: company.letterSpacingMm,
            textCase: "uppercase",
          }),
          makeTextObj({
            id: "txt-bottom",
            name: "Status line",
            x: 3.5,
            y: 15.3,
            width: 51,
            height: 4.4,
            zIndex: 2,
            text: "RECEIVED",
            fontId: "inter",
            fontSizePt: 9.0,
            fontWeight: 700,
            letterSpacingMm: 0.35,
            textCase: "uppercase",
          }),
        ],
      };
    }

    // 6. Slate Pocket 38x14: no border. Name and one short line only, large enough to read (>= 7 pt).
    case "slate-pocket": {
      const name = fitStraightTextToWidth(
        cleanCustom || "DR. ANANYA RAO",
        33,
        9.0,
        7,
        0.1,
        "uppercase",
        false
      );
      return {
        version: 2,
        designName: "Slate Pocket",
        editionId: "slate-pocket",
        stampType: "pocket-self-inking",
        shape: "rectangle",
        widthMm: 38,
        heightMm: 14,
        cornerRadiusMm: 0.8,
        inkColor: "blue",
        objects: [
          makeBorder(38, 14, "none", 0.45, 0.8, 0.6, 0.8),
          makeTextObj({
            id: "txt-name",
            name: "Name",
            x: 2.0,
            y: 2.2,
            width: 34,
            height: 4.4,
            zIndex: 1,
            text: name.text,
            fontId: "inter",
            fontSizePt: name.fontSizePt,
            fontWeight: 700,
            letterSpacingMm: name.letterSpacingMm,
            textCase: "uppercase",
          }),
          makeTextObj({
            id: "txt-sub",
            name: "Short detail",
            x: 2.0,
            y: 7.8,
            width: 34,
            height: 3.8,
            zIndex: 2,
            text: "REG. SAMPLE-408",
            fontId: "inter",
            fontSizePt: 7.5,
            fontWeight: 600,
            letterSpacingMm: 0.08,
            textCase: "uppercase",
          }),
        ],
      };
    }

    // 7. Violet Counter 47x18: single border. "INVOICE NO." above the number band,
    //    company name below it. Nothing inside the band (y in [6.1, 11.9]).
    case "violet-counter": {
      const company = fitStraightTextToWidth(
        cleanCustom || "KAVERI PRINT WORKS",
        41,
        7.0,
        6,
        0.1,
        "uppercase",
        false
      );
      return {
        version: 2,
        designName: "Violet Counter",
        editionId: "violet-counter",
        stampType: "numbering-stamp",
        shape: "rectangle",
        widthMm: 47,
        heightMm: 18,
        cornerRadiusMm: 0.9,
        inkColor: "violet",
        objects: [
          makeBorder(47, 18, "single", 0.4, 0.8, 0.65, 0.9),
          makeTextObj({
            id: "txt-top",
            name: "Prefix",
            x: 2.5,
            y: 1.9,
            width: 42,
            height: 3.4,
            zIndex: 1,
            text: "INVOICE NO.",
            fontId: "inter",
            fontSizePt: 7.5,
            fontWeight: 700,
            letterSpacingMm: 0.2,
            textCase: "uppercase",
          }),
          makeTextObj({
            id: "txt-bottom",
            name: "Company name",
            x: 2.5,
            y: 12.7,
            width: 42,
            height: 3.4,
            zIndex: 2,
            text: company.text,
            fontId: "inter",
            fontSizePt: company.fontSizePt,
            fontWeight: 600,
            letterSpacingMm: company.letterSpacingMm,
            textCase: "uppercase",
          }),
        ],
      };
    }

    // 8. Ivory Embosser 40 round: scalloped outer ring, thin inner ring,
    //    curved company name, "OFFICIAL SEAL" in the centre, "SAMPLE" curved below.
    case "ivory-embosser": {
      const topR = 13.6;
      const botR = 13.8;
      const top = fitCurvedTextToArc(
        cleanCustom || "KAVERI PRINT WORKS",
        topR,
        7.5,
        6,
        0.24,
        "uppercase",
        true,
        136
      );
      return {
        version: 2,
        designName: "Ivory Embosser",
        editionId: "ivory-embosser",
        stampType: "embosser",
        shape: "round",
        widthMm: 40,
        heightMm: 40,
        cornerRadiusMm: 0,
        inkColor: "black",
        objects: [
          makeBorder(40, 40, "scalloped", 0.55, 0.85, 0.7, 0),
          makeCurvedObj({
            id: "ct-top",
            name: "Top curved name",
            x: round2(20 - topR),
            y: round2(20 - topR),
            width: round2(topR * 2),
            height: round2(topR * 2),
            zIndex: 1,
            text: top.text,
            fontId: "playfair-display",
            fontSizePt: top.fontSizePt,
            fontWeight: 700,
            placement: "top",
            radiusMm: topR,
            letterSpacingMm: top.letterSpacingMm,
            textCase: "uppercase",
          }),
          makeTextObj({
            id: "txt-center",
            name: "Centre title",
            x: 9.0,
            y: 18.0,
            width: 22.0,
            height: 4.0,
            zIndex: 2,
            text: "OFFICIAL SEAL",
            fontId: "playfair-display",
            fontSizePt: 8.0,
            fontWeight: 700,
            letterSpacingMm: 0.14,
            textCase: "uppercase",
          }),
          makeCurvedObj({
            id: "ct-bottom",
            name: "Bottom curved text",
            x: round2(20 - botR),
            y: round2(20 - botR),
            width: round2(botR * 2),
            height: round2(botR * 2),
            zIndex: 3,
            text: "SAMPLE",
            fontId: "inter",
            fontSizePt: 7.5,
            fontWeight: 600,
            placement: "bottom",
            radiusMm: botR,
            letterSpacingMm: 0.5,
            textCase: "uppercase",
          }),
        ],
      };
    }

    default:
      return buildStampDefaultEditorDoc("cobalt-press", customName);
  }
}

export function buildStampDefaultDesign(
  editionId: string,
  customName?: string
): StampDesign {
  const doc = buildStampDefaultEditorDoc(editionId, customName);
  return editorDocToLegacyStampDesign(doc);
}

/**
 * Checks whether a document is still identical to its edition's untouched default
 * (used to safely decide between loading a new stamp's default vs refitting edited work).
 */
export function isDocumentMatchingDefault(doc: EditorDocument): boolean {
  const ed =
    doc.editionId ?? resolveEditionIdForStampType(doc.stampType, doc.shape);
  const canonical = buildStampDefaultEditorDoc(ed);
  if (
    doc.designName.trim() !== canonical.designName.trim() ||
    doc.stampType !== canonical.stampType ||
    doc.shape !== canonical.shape ||
    doc.widthMm !== canonical.widthMm ||
    doc.heightMm !== canonical.heightMm ||
    doc.inkColor !== canonical.inkColor ||
    doc.objects.length !== canonical.objects.length
  ) {
    return false;
  }
  const sortObj = (arr: EditorObject[]) =>
    [...arr].sort((a, b) => a.zIndex - b.zIndex);
  const aObjs = sortObj(doc.objects);
  const bObjs = sortObj(canonical.objects);
  for (let i = 0; i < aObjs.length; i++) {
    const a = aObjs[i];
    const b = bObjs[i];
    if (a.type !== b.type || a.hidden !== b.hidden) return false;
    if (a.type === "text" && b.type === "text") {
      if (
        a.text !== b.text ||
        a.fontId !== b.fontId ||
        Math.abs(a.fontSizePt - b.fontSizePt) > 0.05 ||
        Math.abs(a.x - b.x) > 0.2 ||
        Math.abs(a.y - b.y) > 0.2
      ) {
        return false;
      }
    } else if (a.type === "curved-text" && b.type === "curved-text") {
      if (
        a.text !== b.text ||
        a.fontId !== b.fontId ||
        a.placement !== b.placement ||
        Math.abs(a.fontSizePt - b.fontSizePt) > 0.05 ||
        Math.abs(a.radiusMm - b.radiusMm) > 0.2
      ) {
        return false;
      }
    } else if (a.type === "border" && b.type === "border") {
      if (
        a.frameStyle !== b.frameStyle ||
        Math.abs(a.strokeMm - b.strokeMm) > 0.05
      ) {
        return false;
      }
    } else if (a.type === "line" && b.type === "line") {
      if (Math.abs(a.y - b.y) > 0.2 || Math.abs(a.width - b.width) > 0.2) {
        return false;
      }
    } else if (a.type === "icon" && b.type === "icon") {
      if (a.iconId !== b.iconId || Math.abs(a.x - b.x) > 0.2) return false;
    } else {
      return false;
    }
  }
  return true;
}

// =============================================================================
// SMART REFIT ENGINE (Preserves edited text & logos across any stamp/shape/size)
// =============================================================================

export interface RefitTargetSpec {
  editionId?: string;
  stampType: StampType;
  shape: EditorShape;
  widthMm: number;
  heightMm: number;
  inkColor?: InkColor;
  isInkless?: boolean;
  compactMinFontPt?: number;
  reservedZone?: {
    kind: "date" | "counter";
    widthMm: number;
    heightMm: number;
  } | null;
  preferredFrameStyle?: FrameStyle;
  designName?: string;
}

interface ExtractedTextItem {
  id: string;
  name: string;
  text: string;
  fontId: string;
  fontSizePt: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  align: TextEditorObject["align"];
  letterSpacingMm: number;
  lineHeight: number;
  textCase: TextEditorObject["textCase"];
  inverted: boolean;
  locked: boolean;
}

function extractOrderedTextItems(objects: EditorObject[]): ExtractedTextItem[] {
  const visible = objects.filter((o) => !o.hidden);
  const topCurves = visible
    .filter(
      (o): o is CurvedTextEditorObject =>
        o.type === "curved-text" && o.placement === "top" && o.text.trim().length > 0
    )
    .sort((a, b) => a.radiusMm - b.radiusMm);

  const straight = visible
    .filter(
      (o): o is TextEditorObject =>
        o.type === "text" && o.text.trim().length > 0
    )
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const bottomCurves = visible
    .filter(
      (o): o is CurvedTextEditorObject =>
        o.type === "curved-text" &&
        o.placement === "bottom" &&
        o.text.trim().length > 0
    )
    .sort((a, b) => b.radiusMm - a.radiusMm);

  const out: ExtractedTextItem[] = [];
  for (const c of topCurves) {
    out.push({
      id: c.id,
      name: c.name,
      text: c.text,
      fontId: c.fontId,
      fontSizePt: c.fontSizePt,
      fontWeight: c.fontWeight,
      italic: c.italic,
      underline: false,
      align: "center",
      letterSpacingMm: c.letterSpacingMm,
      lineHeight: 1.18,
      textCase: c.textCase,
      inverted: false,
      locked: c.locked,
    });
  }
  for (const t of straight) {
    out.push({
      id: t.id,
      name: t.name,
      text: t.text,
      fontId: t.fontId,
      fontSizePt: t.fontSizePt,
      fontWeight: t.fontWeight,
      italic: t.italic,
      underline: t.underline,
      align: t.align,
      letterSpacingMm: t.letterSpacingMm,
      lineHeight: t.lineHeight,
      textCase: t.textCase,
      inverted: t.inverted,
      locked: t.locked,
    });
  }
  for (const c of bottomCurves) {
    out.push({
      id: c.id,
      name: c.name,
      text: c.text,
      fontId: c.fontId,
      fontSizePt: c.fontSizePt,
      fontWeight: c.fontWeight,
      italic: c.italic,
      underline: false,
      align: "center",
      letterSpacingMm: c.letterSpacingMm,
      lineHeight: 1.18,
      textCase: c.textCase,
      inverted: false,
      locked: c.locked,
    });
  }
  return out;
}

function borderInnerClearanceMm(border: BorderEditorObject): number {
  if (border.frameStyle === "none") return SAFE_MARGIN_MM;
  const sw = Math.max(0.25, border.strokeMm);
  const gap = Math.max(0.3, border.gapMm);
  const inset = Math.max(0.5, border.insetMm);
  let innerEdge = inset + sw;
  if (
    border.frameStyle === "double" ||
    border.frameStyle === "thick-thin" ||
    border.frameStyle === "perforated"
  ) {
    innerEdge = inset + sw * 1.65 + gap + sw * 0.5;
  } else if (border.frameStyle === "scalloped") {
    innerEdge = inset + sw * 0.5 + 1.1 + gap + 0.35;
  } else if (border.frameStyle === "rope") {
    innerEdge = inset + sw * 1.6;
  }
  return Math.max(SAFE_MARGIN_MM + 0.25, innerEdge + 0.55);
}

/**
 * Refits an edited user design cleanly into a new stamp edition, shape, or dimensions:
 * - Never drops user text or uploaded logos
 * - Never squeezes/stretches letters (scaleX always 1)
 * - Rectangle -> Round: 1st line -> top curve, last line -> bottom curve, middle -> centre
 * - Round -> Rectangle/Oval/Square: unwraps curves cleanly into stacked straight lines
 * - Reserved band (Amber Dater / Violet Counter): splits text above & below band, places logo clear of band
 * - Compact pocket (Slate Pocket): respects 7 pt min font and <= 3 text objects
 */
export function refitDocumentForTarget(
  doc: EditorDocument,
  target: RefitTargetSpec
): EditorDocument {
  const nextW = Math.max(14, Math.min(120, Math.round(target.widthMm)));
  const nextH =
    target.shape === "round" || target.shape === "square"
      ? nextW
      : Math.max(10, Math.min(120, Math.round(target.heightMm)));

  const minFontPt =
    target.compactMinFontPt ?? MIN_FONT_PT;
  const reserved =
    target.reservedZone !== undefined
      ? target.reservedZone
      : getReservedBandSpec(target.editionId, target.stampType);

  const existingBorder = doc.objects.find(
    (o): o is BorderEditorObject => o.type === "border"
  );
  const nextCornerRadius =
    target.shape === "rectangle" || target.shape === "square"
      ? doc.cornerRadiusMm || 1.0
      : 0;

  // Keep user's border style if compatible; give scalloped ring when switching to Ivory Embosser with default single/double
  const resolvedFrameStyle: FrameStyle =
    target.preferredFrameStyle &&
    (!existingBorder || existingBorder.frameStyle === "none")
      ? target.preferredFrameStyle
      : existingBorder
        ? existingBorder.frameStyle
        : target.preferredFrameStyle ?? "single";

  const nextBorder: BorderEditorObject = {
    id: existingBorder?.id ?? "b-main",
    name: existingBorder?.name ?? "Outer frame",
    type: "border",
    x: 0,
    y: 0,
    width: nextW,
    height: nextH,
    rotation: 0,
    zIndex: 0,
    locked: existingBorder?.locked ?? true,
    hidden: existingBorder?.hidden ?? false,
    frameStyle: resolvedFrameStyle,
    strokeMm: Math.max(
      MIN_STROKE_MM,
      existingBorder?.strokeMm ?? 0.5
    ),
    gapMm: Math.max(
      MIN_GAP_MM,
      existingBorder?.gapMm ?? 0.8
    ),
    insetMm: existingBorder?.insetMm ?? 0.7,
    cornerRadiusMm: nextCornerRadius,
  };

  const textItems = extractOrderedTextItems(doc.objects);
  const images = doc.objects.filter(
    (o): o is ImageEditorObject => o.type === "image" && !o.hidden
  );
  const qrs = doc.objects.filter(
    (o): o is QrEditorObject => o.type === "qr" && !o.hidden
  );
  const hiddenNonBorder = doc.objects.filter(
    (o) => o.hidden && o.type !== "border"
  );

  const nextObjects: EditorObject[] = [nextBorder];
  let z = 1;
  const clear = borderInnerClearanceMm(nextBorder);

  // ---------------------------------------------------------------------------
  // MODE 1: ROUND TARGET (Rect -> Round or Round -> Round)
  // ---------------------------------------------------------------------------
  if (target.shape === "round") {
    const cx = nextW / 2;
    const cy = nextH / 2;
    const R = nextW / 2;
    const safeR = R - SAFE_MARGIN_MM;
    const innerR = Math.min(safeR, R - clear + 0.35);

    const topItem = textItems.length >= 1 ? textItems[0] : null;
    const bottomItem = textItems.length >= 2 ? textItems[textItems.length - 1] : null;
    const middleItems = textItems.length >= 3 ? textItems.slice(1, -1) : [];

    // Curve radius sits cleanly inside inner border ring AND inside safeR
    const baseCurveR = Math.max(7.5, round2(innerR - 2.35));

    let maxCurveFontMm = 0;

    if (topItem) {
      const isSerif = /serif|playfair|garamond|lora|merriweather|cinzel|baskerville/i.test(
        topItem.fontId
      );
      const prefPt = Math.max(
        minFontPt,
        Math.min(topItem.fontSizePt, nextW >= 45 ? 8.5 : 7.5)
      );
      const fitted = fitCurvedTextToArc(
        topItem.text,
        baseCurveR,
        prefPt,
        minFontPt,
        Math.min(topItem.letterSpacingMm || 0.2, 0.3),
        topItem.textCase,
        isSerif,
        138,
        false
      );
      const fontMm = fitted.fontSizePt * PT_TO_MM;
      const topR = round2(
        Math.min(baseCurveR, safeR - fontMm * 0.65 - 0.3)
      );
      maxCurveFontMm = Math.max(maxCurveFontMm, fontMm);

      nextObjects.push({
        id: topItem.id,
        name: topItem.name,
        type: "curved-text",
        x: round2(cx - topR),
        y: round2(cy - topR),
        width: round2(topR * 2),
        height: round2(topR * 2),
        rotation: 0,
        zIndex: z++,
        locked: topItem.locked,
        hidden: false,
        text: fitted.text,
        fontId: topItem.fontId,
        fontSizePt: fitted.fontSizePt,
        fontWeight: topItem.fontWeight,
        italic: topItem.italic,
        placement: "top",
        radiusMm: topR,
        startAngleDeg: 0,
        arcSweepDeg: 140,
        letterSpacingMm: fitted.letterSpacingMm,
        flip: false,
        textCase: topItem.textCase,
      });
    }

    if (bottomItem) {
      const isSerif = /serif|playfair|garamond|lora|merriweather|cinzel|baskerville/i.test(
        bottomItem.fontId
      );
      const prefPt = Math.max(
        minFontPt,
        Math.min(bottomItem.fontSizePt, nextW >= 45 ? 8.0 : 7.2)
      );
      const fitted = fitCurvedTextToArc(
        bottomItem.text,
        baseCurveR,
        prefPt,
        minFontPt,
        Math.min(bottomItem.letterSpacingMm || 0.2, 0.3),
        bottomItem.textCase,
        isSerif,
        134,
        false
      );
      const fontMm = fitted.fontSizePt * PT_TO_MM;
      const botR = round2(
        Math.min(baseCurveR + 0.2, safeR - fontMm * 0.65 - 0.3)
      );
      maxCurveFontMm = Math.max(maxCurveFontMm, fontMm);

      nextObjects.push({
        id: bottomItem.id,
        name: bottomItem.name,
        type: "curved-text",
        x: round2(cx - botR),
        y: round2(cy - botR),
        width: round2(botR * 2),
        height: round2(botR * 2),
        rotation: 0,
        zIndex: z++,
        locked: bottomItem.locked,
        hidden: false,
        text: fitted.text,
        fontId: bottomItem.fontId,
        fontSizePt: fitted.fontSizePt,
        fontWeight: bottomItem.fontWeight,
        italic: bottomItem.italic,
        placement: "bottom",
        radiusMm: botR,
        startAngleDeg: 0,
        arcSweepDeg: 136,
        letterSpacingMm: fitted.letterSpacingMm,
        flip: false,
        textCase: bottomItem.textCase,
      });
    }

    // Center zone strictly inside the inner curve radius (guaranteed zero overlap with curved text)
    const centerR = Math.max(
      4.5,
      baseCurveR - maxCurveFontMm * 0.75 - 1.35
    );
    const hasLogo = images.length > 0;
    const hasCenterText = middleItems.length > 0;

    // Combine extra middle lines if >2 so center stays spacious & inside centerR
    const centerLines: ExtractedTextItem[] =
      middleItems.length <= 2
        ? middleItems
        : [
            middleItems[0],
            {
              ...middleItems[1],
              text: middleItems
                .slice(1)
                .map((m) => m.text.trim())
                .join(" · "),
            },
          ];

    // Reserve vertical bands inside the center circle for logo + center text(s)
    const primaryLogo = images[0];
    if (hasLogo && hasCenterText && primaryLogo) {
      const aspect =
        primaryLogo.naturalWidth / Math.max(1, primaryLogo.naturalHeight);
      const maxLogoH = Math.min(centerR * 0.72, 6.2);
      const maxLogoW = Math.min(centerR * 1.1, 10.5);
      let lw = aspect >= 1 ? maxLogoW : maxLogoH * aspect;
      let lh = aspect >= 1 ? maxLogoW / aspect : maxLogoH;
      if (lh > maxLogoH) {
        const s = maxLogoH / lh;
        lw *= s;
        lh *= s;
      }
      if (lw > maxLogoW) {
        const s = maxLogoW / lw;
        lw *= s;
        lh *= s;
      }

      const line = centerLines[0];
      const textMaxW = Math.max(10, centerR * 1.65);
      const fitted = fitStraightTextToWidth(
        centerLines.map((c) => c.text.trim()).join(" · "),
        textMaxW,
        Math.min(line.fontSizePt, 8.0),
        minFontPt,
        0.1,
        line.textCase,
        false,
        false
      );
      const th = round2(Math.max(3.0, fitted.fontSizePt * PT_TO_MM * 1.32));
      const gapY = 0.85;
      const totalH = lh + gapY + th;
      const startY = cy - totalH / 2;

      // Ensure logo box corners stay inside centerR
      const logoTop = startY;
      const logoYCenter = logoTop + lh / 2;
      const maxHalfXAtLogo = Math.sqrt(
        Math.max(4, centerR * centerR - Math.pow(Math.abs(logoTop - cy), 2))
      );
      const clampedLw = Math.min(lw, maxHalfXAtLogo * 1.85);

      nextObjects.push({
        ...primaryLogo,
        x: round2(cx - clampedLw / 2),
        y: round2(logoYCenter - lh / 2),
        width: round2(clampedLw),
        height: round2(lh),
        rotation: 0,
        zIndex: z++,
      });

      const textY = round2(startY + lh + gapY);
      const maxHalfXAtText = Math.sqrt(
        Math.max(
          9,
          centerR * centerR - Math.pow(Math.abs(textY + th - cy), 2)
        )
      );
      const boxW = round2(Math.min(textMaxW, maxHalfXAtText * 1.88));
      nextObjects.push(
        makeTextObj({
          id: line.id,
          name: line.name,
          x: round2(cx - boxW / 2),
          y: textY,
          width: boxW,
          height: th,
          zIndex: z++,
          text: fitted.text,
          fontId: line.fontId,
          fontSizePt: fitted.fontSizePt,
          fontWeight: line.fontWeight,
          italic: line.italic,
          underline: line.underline,
          align: "center",
          letterSpacingMm: fitted.letterSpacingMm,
          textCase: line.textCase,
          inverted: false,
          locked: line.locked,
        })
      );
    } else if (hasLogo && primaryLogo) {
      const aspect =
        primaryLogo.naturalWidth / Math.max(1, primaryLogo.naturalHeight);
      const diagLimit = centerR * 1.32;
      let lw = aspect >= 1 ? diagLimit : diagLimit * aspect;
      let lh = aspect >= 1 ? diagLimit / aspect : diagLimit;
      const cornerR = Math.hypot(lw / 2, lh / 2);
      if (cornerR > centerR * 0.92) {
        const s = (centerR * 0.92) / cornerR;
        lw *= s;
        lh *= s;
      }
      nextObjects.push({
        ...primaryLogo,
        x: round2(cx - lw / 2),
        y: round2(cy - lh / 2),
        width: round2(lw),
        height: round2(lh),
        rotation: 0,
        zIndex: z++,
      });
    } else if (hasCenterText) {
      const gapY = 0.8;
      const lineBoxes = centerLines.map((ln) => {
        const maxW = Math.max(10, centerR * 1.72);
        const fitted = fitStraightTextToWidth(
          ln.text,
          maxW,
          Math.min(ln.fontSizePt, centerLines.length === 1 ? 9.0 : 7.5),
          minFontPt,
          Math.min(ln.letterSpacingMm || 0.15, 0.25),
          ln.textCase,
          false,
          false
        );
        const h = round2(Math.max(3.0, fitted.fontSizePt * PT_TO_MM * 1.35));
        return { ln, fitted, h };
      });
      const totalH =
        lineBoxes.reduce((acc, b) => acc + b.h, 0) +
        Math.max(0, lineBoxes.length - 1) * gapY;
      let curY = cy - totalH / 2;

      for (const b of lineBoxes) {
        const farY = Math.max(Math.abs(curY - cy), Math.abs(curY + b.h - cy));
        const chordHalf = Math.sqrt(
          Math.max(9, centerR * centerR - farY * farY)
        );
        const boxW = round2(Math.min(nextW - clear * 2, chordHalf * 1.85));
        nextObjects.push(
          makeTextObj({
            id: b.ln.id,
            name: b.ln.name,
            x: round2(cx - boxW / 2),
            y: round2(curY),
            width: boxW,
            height: b.h,
            zIndex: z++,
            text: b.fitted.text,
            fontId: b.ln.fontId,
            fontSizePt: b.fitted.fontSizePt,
            fontWeight: b.ln.fontWeight,
            italic: b.ln.italic,
            underline: b.ln.underline,
            align: "center",
            letterSpacingMm: b.fitted.letterSpacingMm,
            textCase: b.ln.textCase,
            inverted: false,
            locked: b.ln.locked,
          })
        );
        curY += b.h + gapY;
      }
    }

    // Preserve any hidden layers
    hiddenNonBorder.forEach((hObj) =>
      nextObjects.push({ ...hObj, zIndex: z++ })
    );

    return {
      ...doc,
      designName: target.designName ?? doc.designName,
      editionId: target.editionId ?? doc.editionId,
      stampType: target.stampType,
      shape: target.shape,
      widthMm: nextW,
      heightMm: nextH,
      cornerRadiusMm: 0,
      inkColor: target.isInkless
        ? "black"
        : (target.inkColor ?? doc.inkColor),
      objects: nextObjects,
    };
  }

  // ---------------------------------------------------------------------------
  // MODE 2: RESERVED CENTRE BAND TARGET (Amber Dater 58x22 / Violet Counter 47x18)
  // ---------------------------------------------------------------------------
  if (reserved) {
    const bandTop = (nextH - reserved.heightMm) / 2;
    const bandBot = (nextH + reserved.heightMm) / 2;
    const bandLeft = (nextW - reserved.widthMm) / 2;
    const safeX = Math.max(SAFE_MARGIN_MM + 0.3, clear);
    const safeY = Math.max(SAFE_MARGIN_MM + 0.15, clear - 0.15);

    const topSlotY0 = safeY;
    const topSlotH = Math.max(2.6, bandTop - 0.45 - topSlotY0);
    const botSlotY0 = bandBot + 0.45;
    const botSlotH = Math.max(2.6, nextH - safeY - botSlotY0);

    // If user uploaded a logo, place it cleanly in the left clear pocket aligned with the band!
    // (Zero overlap with band, top text, or bottom text!)
    const primaryLogo = images[0];
    if (primaryLogo) {
      const availW = Math.max(3.5, bandLeft - safeX - 0.8);
      const availH = Math.max(3.5, reserved.heightMm);
      const aspect =
        primaryLogo.naturalWidth / Math.max(1, primaryLogo.naturalHeight);
      let lw = availW;
      let lh = lw / aspect;
      if (lh > availH) {
        lh = availH;
        lw = lh * aspect;
      }
      if (lw > availW) {
        lw = availW;
        lh = lw / aspect;
      }
      nextObjects.push({
        ...primaryLogo,
        x: round2(safeX + (availW - lw) / 2),
        y: round2(nextH / 2 - lh / 2),
        width: round2(lw),
        height: round2(lh),
        rotation: 0,
        zIndex: z++,
      });
    }

    const textX = safeX;
    const textW = round2(nextW - safeX * 2);

    const topLine = textItems[0] ?? null;
    const bottomTextMerged: ExtractedTextItem | null =
      textItems.length >= 2
        ? {
            ...textItems[1],
            text: textItems
              .slice(1)
              .map((t) => t.text.trim())
              .join(" · "),
          }
        : null;

    if (topLine) {
      const maxPtBySlot = Math.max(
        minFontPt,
        Number(((topSlotH * 0.78) / PT_TO_MM).toFixed(1))
      );
      const fitted = fitStraightTextToWidth(
        topLine.text,
        textW - 1,
        Math.min(topLine.fontSizePt, maxPtBySlot, 9.0),
        minFontPt,
        Math.min(topLine.letterSpacingMm || 0.1, 0.2),
        topLine.textCase,
        false,
        false
      );
      const boxH = round2(
        Math.min(topSlotH, Math.max(2.6, fitted.fontSizePt * PT_TO_MM * 1.25))
      );
      nextObjects.push(
        makeTextObj({
          id: topLine.id,
          name: topLine.name,
          x: round2(textX),
          y: round2(topSlotY0 + (topSlotH - boxH) / 2),
          width: textW,
          height: boxH,
          zIndex: z++,
          text: fitted.text,
          fontId: topLine.fontId,
          fontSizePt: fitted.fontSizePt,
          fontWeight: topLine.fontWeight,
          italic: topLine.italic,
          underline: topLine.underline,
          align: "center",
          letterSpacingMm: fitted.letterSpacingMm,
          textCase: topLine.textCase,
          inverted: false,
          locked: topLine.locked,
        })
      );
    }

    if (bottomTextMerged) {
      const maxPtBySlot = Math.max(
        minFontPt,
        Number(((botSlotH * 0.78) / PT_TO_MM).toFixed(1))
      );
      const fitted = fitStraightTextToWidth(
        bottomTextMerged.text,
        textW - 1,
        Math.min(bottomTextMerged.fontSizePt, maxPtBySlot, 8.5),
        minFontPt,
        Math.min(bottomTextMerged.letterSpacingMm || 0.1, 0.2),
        bottomTextMerged.textCase,
        false,
        false
      );
      const boxH = round2(
        Math.min(botSlotH, Math.max(2.6, fitted.fontSizePt * PT_TO_MM * 1.25))
      );
      nextObjects.push(
        makeTextObj({
          id: bottomTextMerged.id,
          name: bottomTextMerged.name,
          x: round2(textX),
          y: round2(botSlotY0 + (botSlotH - boxH) / 2),
          width: textW,
          height: boxH,
          zIndex: z++,
          text: fitted.text,
          fontId: bottomTextMerged.fontId,
          fontSizePt: fitted.fontSizePt,
          fontWeight: bottomTextMerged.fontWeight,
          italic: bottomTextMerged.italic,
          underline: bottomTextMerged.underline,
          align: "center",
          letterSpacingMm: fitted.letterSpacingMm,
          textCase: bottomTextMerged.textCase,
          inverted: false,
          locked: bottomTextMerged.locked,
        })
      );
    }

    hiddenNonBorder.forEach((hObj) =>
      nextObjects.push({ ...hObj, zIndex: z++ })
    );

    return {
      ...doc,
      designName: target.designName ?? doc.designName,
      editionId: target.editionId ?? doc.editionId,
      stampType: target.stampType,
      shape: target.shape,
      widthMm: nextW,
      heightMm: nextH,
      cornerRadiusMm: nextCornerRadius,
      inkColor: target.isInkless
        ? "black"
        : (target.inkColor ?? doc.inkColor),
      objects: nextObjects,
    };
  }

  // ---------------------------------------------------------------------------
  // MODE 3: RECTANGLE / SQUARE / OVAL (No reserved centre band)
  // ---------------------------------------------------------------------------
  // For oval, inscribe the safe box cleanly inside the ellipse (dx^2/rx^2 + dy^2/ry^2 <= 1)
  const isOval = target.shape === "oval";
  const innerX0 = isOval
    ? round2(nextW / 2 - (nextW / 2 - clear) * 0.72)
    : round2(clear);
  const innerY0 = isOval
    ? round2(nextH / 2 - (nextH / 2 - clear) * 0.72)
    : round2(clear);
  const innerW = round2(nextW - innerX0 * 2);
  const innerH = round2(nextH - innerY0 * 2);

  let textAreaX = innerX0;
  let textAreaW = innerW;

  // Reserve a clean left column for uploaded logo (or QR) so it never overlaps text
  const primaryLogo = images[0];
  if (primaryLogo) {
    const aspect =
      primaryLogo.naturalWidth / Math.max(1, primaryLogo.naturalHeight);
    const maxLW = Math.min(innerW * 0.26, innerH * 0.92);
    const maxLH = innerH * 0.92;
    let lw = maxLW;
    let lh = lw / aspect;
    if (lh > maxLH) {
      lh = maxLH;
      lw = lh * aspect;
    }
    if (lw > maxLW) {
      lw = maxLW;
      lh = lw / aspect;
    }
    nextObjects.push({
      ...primaryLogo,
      x: round2(innerX0),
      y: round2(innerY0 + (innerH - lh) / 2),
      width: round2(lw),
      height: round2(lh),
      rotation: 0,
      zIndex: z++,
    });
    const colGap = 1.2;
    textAreaX = round2(innerX0 + lw + colGap);
    textAreaW = round2(Math.max(10, innerW - lw - colGap));
  } else if (qrs.length > 0 && innerW >= 28 && innerH >= 17) {
    const qr = qrs[0];
    const qrSize = Math.max(
      MIN_QR_MM,
      Math.min(qr.width, innerH - 0.8, innerW * 0.36)
    );
    nextObjects.push({
      ...qr,
      x: round2(innerX0 + 0.4),
      y: round2(innerY0 + (innerH - qrSize) / 2),
      width: round2(qrSize),
      height: round2(qrSize),
      rotation: 0,
      zIndex: z++,
    });
    const colGap = 1.6;
    textAreaX = round2(innerX0 + qrSize + colGap + 0.4);
    textAreaW = round2(Math.max(10, innerW - qrSize - colGap - 0.4));
  }

  // On compact pocket stamps (38x14, compactMinFontPt=7), cap stacked boxes to 2-3 lines without losing text
  let workingLines = textItems;
  const maxStackCount = target.compactMinFontPt
    ? innerH < 12
      ? 2
      : 3
    : Math.max(2, Math.floor(innerH / (minFontPt * PT_TO_MM * 1.35 + 0.6)));

  if (workingLines.length > maxStackCount && maxStackCount >= 2) {
    workingLines = [
      ...workingLines.slice(0, maxStackCount - 1),
      {
        ...workingLines[maxStackCount - 1],
        text: workingLines
          .slice(maxStackCount - 1)
          .map((t) => t.text.trim())
          .join(" · "),
      },
    ];
  }

  if (workingLines.length > 0) {
    const minGap = workingLines.length > 1 ? 0.7 : 0;
    const perLineBudgetH =
      (innerH - minGap * (workingLines.length - 1)) / workingLines.length;
    const maxPtByHeight = Math.max(
      minFontPt,
      Number(((perLineBudgetH * 0.78) / PT_TO_MM).toFixed(1))
    );

    const sized = workingLines.map((ln, idx) => {
      const isSerif = /serif|playfair|garamond|lora|merriweather|cinzel|baskerville/i.test(
        ln.fontId
      );
      const preferred = Math.min(
        ln.fontSizePt,
        maxPtByHeight,
        idx === 0 ? 10.5 : 8.5
      );
      const fitted = fitStraightTextToWidth(
        ln.text,
        Math.max(8, textAreaW - 0.8),
        Math.max(minFontPt, preferred),
        minFontPt,
        Math.min(ln.letterSpacingMm || 0.08, 0.2),
        ln.textCase,
        isSerif,
        false
      );
      const boxH = round2(
        Math.min(
          perLineBudgetH,
          Math.max(minFontPt * PT_TO_MM * 1.18, fitted.fontSizePt * PT_TO_MM * 1.3)
        )
      );
      return { ln, fitted, boxH };
    });

    const totalH = sized.reduce((acc, s) => acc + s.boxH, 0);
    const availGapSpace = Math.max(0, innerH - totalH);
    const gap =
      sized.length > 1
        ? Math.min(2.2, Math.max(0.55, availGapSpace / (sized.length + 1)))
        : 0;
    const blockH = totalH + gap * Math.max(0, sized.length - 1);
    let curY = innerY0 + Math.max(0, (innerH - blockH) / 2);

    for (const s of sized) {
      nextObjects.push(
        makeTextObj({
          id: s.ln.id,
          name: s.ln.name,
          x: textAreaX,
          y: round2(curY),
          width: textAreaW,
          height: s.boxH,
          zIndex: z++,
          text: s.fitted.text,
          fontId: s.ln.fontId,
          fontSizePt: s.fitted.fontSizePt,
          fontWeight: s.ln.fontWeight,
          italic: s.ln.italic,
          underline: s.ln.underline,
          align: primaryLogo ? "left" : s.ln.align,
          letterSpacingMm: s.fitted.letterSpacingMm,
          textCase: s.ln.textCase,
          inverted: s.ln.inverted,
          locked: s.ln.locked,
        })
      );
      curY += s.boxH + gap;
    }
  }

  hiddenNonBorder.forEach((hObj) =>
    nextObjects.push({ ...hObj, zIndex: z++ })
  );

  return {
    ...doc,
    designName: target.designName ?? doc.designName,
    editionId: target.editionId ?? doc.editionId,
    stampType: target.stampType,
    shape: target.shape,
    widthMm: nextW,
    heightMm: nextH,
    cornerRadiusMm: nextCornerRadius,
    inkColor: target.isInkless
      ? "black"
      : (target.inkColor ?? doc.inkColor),
    objects: nextObjects,
  };
}
