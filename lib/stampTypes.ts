import type { EditorDocument } from "./editor/types";

export type StampType =
  | "rubber"
  | "pre-inked"
  | "self-inking"
  | "date-stamp"
  | "pocket-self-inking"
  | "numbering-stamp"
  | "embosser";
export type StampShape = "rectangle" | "square" | "round" | "oval";
export type BorderStyle = "none" | "single" | "double";
export type InkColor = "violet" | "black" | "blue" | "red" | "green";
export type StampFont = "serif" | "sans" | "heavy" | "mono" | "roman";
export type TextAlignment = "left" | "center" | "right";
export type RoundPlacement = "top-curve" | "center" | "bottom-curve";
export type LogoPresetPosition = "left" | "center" | "right" | "top" | "bottom";

export interface StampTextLine {
  id: string;
  text: string;
  font: StampFont;
  sizePt: number;
  bold: boolean;
  align: TextAlignment;
  roundPlacement: RoundPlacement;
}

export interface StampLogo {
  fileName: string;
  originalDataUrl: string;
  sizePercent: number;
  position: LogoPresetPosition;
  offsetXPercent: number;
  offsetYPercent: number;
}

export interface StampDesign {
  stampType: StampType;
  editionId?: string;
  shape: StampShape;
  widthMm: number;
  heightMm: number;
  border: BorderStyle;
  inkColor: InkColor;
  lines: StampTextLine[];
  logo: StampLogo | null;
  editorDoc?: EditorDocument;
}

export interface SizePreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export interface ProductSpec {
  id: StampType;
  name: string;
  shortName: string;
  shortTagline: string;
  description: string;
  bestUse: string;
  sampleSizes: string[];
  samplePrintTitle: string;
  samplePrintSub: string;
  defaultWidthMm: number;
  defaultHeightMm: number;
  defaultShape: StampShape;
}

export const STAMP_PRODUCTS: ProductSpec[] = [
  {
    id: "rubber",
    name: "Traditional rubber stamp",
    shortName: "Rubber",
    shortTagline: "Handle mount for use with a separate ink pad",
    description:
      "Deep-etched rubber die mounted on a solid wooden handle. Works with any colour ink pad, including fast-dry and fabric inks.",
    bestUse:
      "Large address blocks, GST and company seals, packaging bags, and occasional office use.",
    sampleSizes: ["38 x 14 mm", "58 x 22 mm", "70 x 30 mm", "40 mm round"],
    samplePrintTitle: "KAVERI PRINT WORKS",
    samplePrintSub: "58 x 22 mm · Rubber die",
    defaultWidthMm: 58,
    defaultHeightMm: 22,
    defaultShape: "rectangle",
  },
  {
    id: "pre-inked",
    name: "Pre-inked stamp",
    shortName: "Pre-inked",
    shortTagline: "Sharpest detail with ink held inside the foam die",
    description:
      "Flash-exposed micro-porous gel die holds ink inside the surface for clean fine lines, small type, and crisp logos with no separate pad.",
    bestUse:
      "Signature stamps, company logos, bank cheques, doctor or CA seals, and fine-detail artwork.",
    sampleSizes: ["38 x 14 mm", "47 x 18 mm", "40 mm round", "45 x 30 mm oval"],
    samplePrintTitle: "AUTHORIZED SEAL",
    samplePrintSub: "40 mm · Fine gel die",
    defaultWidthMm: 47,
    defaultHeightMm: 18,
    defaultShape: "rectangle",
  },
  {
    id: "self-inking",
    name: "Self-inking stamp",
    shortName: "Self-inking",
    shortTagline: "Built-in flip ink pad for fast repeat stamping",
    description:
      "Spring-loaded frame re-inks the rubber die against an internal pad after every press. Easy to refill or swap pads cleanly.",
    bestUse:
      "High-volume dispatch desks, invoices, received or paid marks, and daily office paperwork.",
    sampleSizes: ["38 x 14 mm", "47 x 18 mm", "58 x 22 mm", "45 mm round"],
    samplePrintTitle: "DISPATCHED · PAID",
    samplePrintSub: "47 x 18 mm · Auto-ink",
    defaultWidthMm: 47,
    defaultHeightMm: 18,
    defaultShape: "rectangle",
  },
];

export const STAMP_TYPE_LABELS: Record<StampType, string> = {
  rubber: "Rubber stamp",
  "pre-inked": "Pre-inked stamp",
  "self-inking": "Self-inking stamp",
  "date-stamp": "Date stamp",
  "pocket-self-inking": "Pocket self-inking stamp",
  "numbering-stamp": "Numbering stamp",
  embosser: "Embosser",
};

export const STAMP_SHAPE_LABELS: Record<StampShape, string> = {
  rectangle: "Rectangle",
  square: "Square",
  round: "Round",
  oval: "Oval",
};

export const BORDER_LABELS: Record<BorderStyle, string> = {
  none: "None",
  single: "Single",
  double: "Double",
};

export const INK_COLORS: Record<
  InkColor,
  { label: string; hex: string; swatchBg: string; padCase: string }
> = {
  violet: {
    label: "Violet",
    hex: "#3a2bdb",
    swatchBg: "#3a2bdb",
    padCase: "#eceef1",
  },
  black: {
    label: "Black",
    hex: "#16161d",
    swatchBg: "#16161d",
    padCase: "#eceef1",
  },
  blue: {
    label: "Blue",
    hex: "#1d4ed8",
    swatchBg: "#1d4ed8",
    padCase: "#eceef1",
  },
  red: {
    label: "Red",
    hex: "#ff4128",
    swatchBg: "#ff4128",
    padCase: "#eceef1",
  },
  green: {
    label: "Green",
    hex: "#15803d",
    swatchBg: "#15803d",
    padCase: "#eceef1",
  },
};

export const STAMP_FONTS: Record<
  StampFont,
  { label: string; cssFamily: string }
> = {
  sans: { label: "Clean sans", cssFamily: "Arial, Helvetica, sans-serif" },
  serif: {
    label: "Classic serif",
    cssFamily: 'Georgia, "Times New Roman", serif',
  },
  heavy: {
    label: "Bold display",
    cssFamily: '"Arial Black", "Helvetica Neue", Arial, sans-serif',
  },
  roman: {
    label: "Formal roman",
    cssFamily: '"Times New Roman", Times, serif',
  },
  mono: {
    label: "Typewriter",
    cssFamily: '"Courier New", Courier, monospace',
  },
};

export const SIZE_PRESETS: Record<StampShape, SizePreset[]> = {
  rectangle: [
    { id: "rect-38-14", label: "38 x 14 mm", widthMm: 38, heightMm: 14 },
    { id: "rect-47-18", label: "47 x 18 mm", widthMm: 47, heightMm: 18 },
    { id: "rect-58-22", label: "58 x 22 mm", widthMm: 58, heightMm: 22 },
    { id: "rect-70-30", label: "70 x 30 mm", widthMm: 70, heightMm: 30 },
  ],
  square: [
    { id: "sq-30", label: "30 x 30 mm", widthMm: 30, heightMm: 30 },
    { id: "sq-40", label: "40 x 40 mm", widthMm: 40, heightMm: 40 },
    { id: "sq-50", label: "50 x 50 mm", widthMm: 50, heightMm: 50 },
  ],
  round: [
    { id: "round-30", label: "30 mm", widthMm: 30, heightMm: 30 },
    { id: "round-40", label: "40 mm", widthMm: 40, heightMm: 40 },
    { id: "round-45", label: "45 mm", widthMm: 45, heightMm: 45 },
    { id: "round-52", label: "52 mm", widthMm: 52, heightMm: 52 },
  ],
  oval: [
    { id: "oval-45-30", label: "45 x 30 mm", widthMm: 45, heightMm: 30 },
    { id: "oval-55-35", label: "55 x 35 mm", widthMm: 55, heightMm: 35 },
    { id: "oval-65-40", label: "65 x 40 mm", widthMm: 65, heightMm: 40 },
  ],
};

export const MAX_TEXT_LINES = 5;
export const MIN_STAMP_MM = 14;
export const MAX_STAMP_MM = 90;
export const MIN_FONT_PT = 5;
export const MAX_FONT_PT = 24;
export const MIN_CLEAR_PRINT_PT = 8;

export const SVG_UNITS_PER_MM = 10;
export const PT_TO_MM = 0.352778;

export function ptToSvgUnits(pt: number): number {
  return pt * PT_TO_MM * SVG_UNITS_PER_MM;
}

export function isValidStampType(value: string | null): value is StampType {
  return (
    value === "rubber" ||
    value === "pre-inked" ||
    value === "self-inking" ||
    value === "date-stamp" ||
    value === "pocket-self-inking" ||
    value === "numbering-stamp" ||
    value === "embosser"
  );
}

export function createDefaultDesign(
  stampType: StampType = "self-inking",
  customLine1?: string
): StampDesign {
  return {
    stampType,
    shape: "rectangle",
    widthMm: 58,
    heightMm: 22,
    border: "single",
    inkColor: "violet",
    lines: [
      {
        id: "line-1",
        text: customLine1?.trim() || "KAVERI PRINT WORKS",
        font: "serif",
        sizePt: 11,
        bold: true,
        align: "center",
        roundPlacement: "top-curve",
      },
      {
        id: "line-2",
        text: "AUTHORIZED SIGNATORY",
        font: "sans",
        sizePt: 8.5,
        bold: false,
        align: "center",
        roundPlacement: "center",
      },
      {
        id: "line-3",
        text: "BENGALURU · SAMPLE SEAL",
        font: "sans",
        sizePt: 8,
        bold: false,
        align: "center",
        roundPlacement: "bottom-curve",
      },
    ],
    logo: null,
  };
}

export function formatDimensions(
  design: Pick<StampDesign, "shape" | "widthMm" | "heightMm">
): string {
  if (design.shape === "round") {
    return `${design.widthMm} mm`;
  }
  return `${design.widthMm} x ${design.heightMm} mm`;
}
