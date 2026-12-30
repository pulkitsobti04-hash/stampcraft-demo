import { InkColor, StampType } from "@/lib/stampTypes";

export const PT_TO_MM = 0.3528;

export type EditorShape = "rectangle" | "square" | "round" | "oval";

export type FrameStyle =
  | "none"
  | "single"
  | "double"
  | "thick-thin"
  | "dashed"
  | "dotted"
  | "scalloped"
  | "rope"
  | "perforated";

export type LineStyle = "solid" | "dashed" | "dotted" | "double" | "wavy";

export type ShapeKind =
  | "rectangle"
  | "rounded-rectangle"
  | "circle"
  | "oval"
  | "star"
  | "shield"
  | "ribbon"
  | "date-box"
  | "signature-line"
  | "write-line";

export type TextCaseMode = "none" | "uppercase" | "title";
export type TextAlignMode = "left" | "center" | "right";
export type CurvedPlacement = "top" | "bottom";

export interface BaseEditorObject {
  id: string;
  name: string;
  type:
    | "text"
    | "curved-text"
    | "image"
    | "icon"
    | "line"
    | "shape"
    | "border"
    | "qr";
  /** Position in mm from stamp left edge */
  x: number;
  /** Position in mm from stamp top edge */
  y: number;
  /** Width in mm */
  width: number;
  /** Height in mm */
  height: number;
  /** Rotation in degrees */
  rotation: number;
  /** Layer stacking order (higher renders on top) */
  zIndex: number;
  groupId?: string;
  locked: boolean;
  hidden: boolean;
}

export interface TextEditorObject extends BaseEditorObject {
  type: "text";
  text: string;
  fontId: string;
  fontSizePt: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  align: TextAlignMode;
  letterSpacingMm: number;
  lineHeight: number;
  scaleX: number; // 0.6 to 1.5 horizontal stretch
  textCase: TextCaseMode;
  inverted: boolean; // white text on solid ink fill bar
}

export interface CurvedTextEditorObject extends BaseEditorObject {
  type: "curved-text";
  text: string;
  fontId: string;
  fontSizePt: number;
  fontWeight: number;
  italic: boolean;
  placement: CurvedPlacement;
  /** Radius in mm from center of this object's circle */
  radiusMm: number;
  /** Angle offset in degrees along the circle (0 = exact 12 o'clock for top / 6 o'clock for bottom) */
  startAngleDeg: number;
  /** Visual arc guide sweep in degrees */
  arcSweepDeg: number;
  letterSpacingMm: number;
  flip: boolean;
  textCase: TextCaseMode;
}

export interface ImageEditorObject extends BaseEditorObject {
  type: "image";
  fileName: string;
  /** Original uploaded image data URL (never rendered as inline SVG HTML) */
  originalDataUrl: string;
  /** Processed/tinted PNG data URL */
  processedDataUrl?: string;
  naturalWidth: number;
  naturalHeight: number;
  /** Normalized crop box 0..1 */
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  removeWhiteBg: boolean;
  /** 0..255 B&W threshold; 0 = smooth alpha tint, >0 = crisp pure B&W ink threshold */
  threshold: number;
  invert: boolean;
  flipX: boolean;
  flipY: boolean;
}

export interface IconEditorObject extends BaseEditorObject {
  type: "icon";
  iconId: string;
  flipX: boolean;
  flipY: boolean;
}

export interface LineEditorObject extends BaseEditorObject {
  type: "line";
  lineStyle: LineStyle;
  strokeMm: number;
}

export interface ShapeEditorObject extends BaseEditorObject {
  type: "shape";
  shapeKind: ShapeKind;
  strokeMm: number;
  filled: boolean;
  cornerRadiusMm: number;
  label?: string;
}

export interface BorderEditorObject extends BaseEditorObject {
  type: "border";
  frameStyle: FrameStyle;
  strokeMm: number;
  gapMm: number;
  insetMm: number;
  cornerRadiusMm: number;
}

export interface QrEditorObject extends BaseEditorObject {
  type: "qr";
  value: string;
  errorCorrection: "L" | "M" | "Q" | "H";
}

export type EditorObject =
  | TextEditorObject
  | CurvedTextEditorObject
  | ImageEditorObject
  | IconEditorObject
  | LineEditorObject
  | ShapeEditorObject
  | BorderEditorObject
  | QrEditorObject;

export interface EditorDocument {
  version: 2;
  designName: string;
  editionId?: string;
  stampType: StampType;
  shape: EditorShape;
  widthMm: number;
  heightMm: number;
  cornerRadiusMm: number;
  inkColor: InkColor;
  objects: EditorObject[];
}

export const EDITOR_SHAPE_LABELS: Record<EditorShape, string> = {
  rectangle: "Rectangle",
  square: "Square",
  round: "Round",
  oval: "Oval",
};

export const EDITOR_SIZE_PRESETS: Record<
  EditorShape,
  { id: string; label: string; widthMm: number; heightMm: number }[]
> = {
  rectangle: [
    { id: "r-38-14", label: "38 × 14 mm", widthMm: 38, heightMm: 14 },
    { id: "r-47-18", label: "47 × 18 mm", widthMm: 47, heightMm: 18 },
    { id: "r-58-22", label: "58 × 22 mm", widthMm: 58, heightMm: 22 },
    { id: "r-70-30", label: "70 × 30 mm", widthMm: 70, heightMm: 30 },
  ],
  square: [
    { id: "s-30", label: "30 × 30 mm", widthMm: 30, heightMm: 30 },
    { id: "s-40", label: "40 × 40 mm", widthMm: 40, heightMm: 40 },
    { id: "s-50", label: "50 × 50 mm", widthMm: 50, heightMm: 50 },
  ],
  round: [
    { id: "c-30", label: "30 mm", widthMm: 30, heightMm: 30 },
    { id: "c-40", label: "40 mm", widthMm: 40, heightMm: 40 },
    { id: "c-45", label: "45 mm", widthMm: 45, heightMm: 45 },
    { id: "c-52", label: "52 mm", widthMm: 52, heightMm: 52 },
  ],
  oval: [
    { id: "o-45-30", label: "45 × 30 mm", widthMm: 45, heightMm: 30 },
    { id: "o-55-35", label: "55 × 35 mm", widthMm: 55, heightMm: 35 },
    { id: "o-65-40", label: "65 × 40 mm", widthMm: 65, heightMm: 40 },
  ],
};

export function ptToMm(pt: number): number {
  return pt * PT_TO_MM;
}

export function applyTextCase(text: string, mode: TextCaseMode): string {
  if (mode === "uppercase") return text.toUpperCase();
  if (mode === "title") {
    return text.replace(
      /\b([a-zA-Z])([a-zA-Z]*)/g,
      (_, first: string, rest: string) => first.toUpperCase() + rest.toLowerCase()
    );
  }
  return text;
}
