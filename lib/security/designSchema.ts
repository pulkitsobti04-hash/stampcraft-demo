import { PRINTABLE_ICONS } from "@/lib/editor/elements";
import { EDITOR_FONTS } from "@/lib/editor/fonts";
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
  LineStyle,
  QrEditorObject,
  ShapeEditorObject,
  ShapeKind,
  TextEditorObject,
} from "@/lib/editor/types";

type TextCase = TextEditorObject["textCase"];
import {
  INK_COLORS,
  InkColor,
  MAX_STAMP_MM,
  MIN_STAMP_MM,
  isValidStampType,
} from "@/lib/stampTypes";
import { STAMP_UNIVERSES } from "@/lib/stampUniverses";
import { sanitizeImageDataUrl } from "./uploadSecurity";

export const MAX_DESIGN_JSON_BYTES = 4 * 1024 * 1024; // 4 MB max .stampcraft.json file
export const MAX_DESIGN_OBJECTS = 60;
export const MAX_TEXT_LENGTH = 500;
export const MAX_QR_LENGTH = 512;

const ALLOWED_SHAPES = new Set<EditorShape>([
  "rectangle",
  "square",
  "round",
  "oval",
]);
const ALLOWED_FRAME_STYLES = new Set<FrameStyle>([
  "none",
  "single",
  "double",
  "thick-thin",
  "dashed",
  "dotted",
  "scalloped",
  "rope",
  "perforated",
]);
const ALLOWED_LINE_STYLES = new Set<LineStyle>([
  "solid",
  "dashed",
  "dotted",
  "double",
  "wavy",
]);
const ALLOWED_SHAPE_KINDS = new Set<ShapeKind>([
  "rectangle",
  "rounded-rectangle",
  "circle",
  "oval",
  "star",
  "shield",
  "ribbon",
  "date-box",
  "signature-line",
  "write-line",
]);
const ALLOWED_TEXT_CASES = new Set<TextCase>(["none", "uppercase", "title"]);
const ALLOWED_FONT_IDS = new Set(EDITOR_FONTS.map((f) => f.id));
const ALLOWED_ICON_IDS = new Set(PRINTABLE_ICONS.map((ic) => ic.id));
const ALLOWED_EDITION_IDS = new Set(STAMP_UNIVERSES.map((u) => u.id));
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function hasForbiddenKeysDeep(v: unknown, depth = 0): boolean {
  if (depth > 16 || !v || typeof v !== "object") return false;
  if (Array.isArray(v)) {
    return v.some((item) => hasForbiddenKeysDeep(item, depth + 1));
  }
  for (const key of Object.keys(v as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasForbiddenKeysDeep((v as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

function stripControlChars(s: string, keepNewlines = false): string {
  return keepNewlines
    ? s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    : s.replace(/[\u0000-\u001F\u007F]/g, "");
}

function finiteInRange(
  v: unknown,
  min: number,
  max: number
): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  if (v < min || v > max) return null;
  return v;
}

function clampFinite(
  v: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function validateEditorObject(
  raw: unknown,
  index: number
): { ok: true; obj: EditorObject } | { ok: false; error: string } {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: `Object #${index + 1} is malformed.` };
  }

  const type = raw.type;
  const idRaw = typeof raw.id === "string" ? stripControlChars(raw.id).trim() : "";
  const id = idRaw.slice(0, 64) || `obj-${index + 1}`;
  const nameRaw =
    typeof raw.name === "string" ? stripControlChars(raw.name).trim() : "";
  const name = nameRaw.slice(0, 80) || `Layer ${index + 1}`;

  const x = finiteInRange(raw.x, -200, 300);
  const y = finiteInRange(raw.y, -200, 300);
  const width = finiteInRange(raw.width, 0.2, 250);
  const height = finiteInRange(raw.height, 0.2, 250);
  if (x === null || y === null || width === null || height === null) {
    return {
      ok: false,
      error: `Object "${name}" has invalid coordinates or dimensions.`,
    };
  }

  const base = {
    id,
    name,
    x,
    y,
    width,
    height,
    rotation: clampFinite(raw.rotation, -360, 360, 0),
    zIndex: Math.round(clampFinite(raw.zIndex, -100, 1000, index)),
    locked: Boolean(raw.locked),
    hidden: Boolean(raw.hidden),
    ...(typeof raw.groupId === "string" && raw.groupId.trim()
      ? { groupId: stripControlChars(raw.groupId).trim().slice(0, 64) }
      : {}),
  };

  if (type === "text") {
    if (typeof raw.text !== "string" || raw.text.length > MAX_TEXT_LENGTH) {
      return { ok: false, error: `Text layer "${name}" has invalid text.` };
    }
    const fontId =
      typeof raw.fontId === "string" && ALLOWED_FONT_IDS.has(raw.fontId)
        ? raw.fontId
        : "inter";
    const align =
      raw.align === "left" || raw.align === "right" || raw.align === "center"
        ? raw.align
        : "center";
    const textCase =
      typeof raw.textCase === "string" &&
      ALLOWED_TEXT_CASES.has(raw.textCase as TextCase)
        ? (raw.textCase as TextCase)
        : "none";

    const obj: TextEditorObject = {
      ...base,
      type: "text",
      text: stripControlChars(raw.text, true),
      fontId,
      fontSizePt: clampFinite(raw.fontSizePt, 3, 72, 10),
      fontWeight: Math.round(clampFinite(raw.fontWeight, 100, 900, 400)),
      italic: Boolean(raw.italic),
      underline: Boolean(raw.underline),
      align,
      letterSpacingMm: clampFinite(raw.letterSpacingMm, -1, 10, 0),
      lineHeight: clampFinite(raw.lineHeight, 0.8, 3, 1.2),
      scaleX: clampFinite(raw.scaleX, 0.5, 2, 1),
      textCase,
      inverted: Boolean(raw.inverted),
    };
    return { ok: true, obj };
  }

  if (type === "curved-text") {
    if (typeof raw.text !== "string" || raw.text.length > MAX_TEXT_LENGTH) {
      return { ok: false, error: `Curved text "${name}" has invalid text.` };
    }
    const fontId =
      typeof raw.fontId === "string" && ALLOWED_FONT_IDS.has(raw.fontId)
        ? raw.fontId
        : "inter";
    const placement = raw.placement === "bottom" ? "bottom" : "top";
    const textCase =
      typeof raw.textCase === "string" &&
      ALLOWED_TEXT_CASES.has(raw.textCase as TextCase)
        ? (raw.textCase as TextCase)
        : "none";

    const obj: CurvedTextEditorObject = {
      ...base,
      type: "curved-text",
      text: stripControlChars(raw.text, false),
      fontId,
      fontSizePt: clampFinite(raw.fontSizePt, 3, 72, 9),
      fontWeight: Math.round(clampFinite(raw.fontWeight, 100, 900, 600)),
      italic: Boolean(raw.italic),
      placement,
      radiusMm: clampFinite(raw.radiusMm, 4, 80, 16),
      startAngleDeg: clampFinite(raw.startAngleDeg, -180, 180, 0),
      arcSweepDeg: clampFinite(raw.arcSweepDeg, 20, 350, 150),
      letterSpacingMm: clampFinite(raw.letterSpacingMm, -1, 10, 0.2),
      flip: Boolean(raw.flip),
      textCase,
    };
    return { ok: true, obj };
  }

  if (type === "border") {
    const frameStyle =
      typeof raw.frameStyle === "string" &&
      ALLOWED_FRAME_STYLES.has(raw.frameStyle as FrameStyle)
        ? (raw.frameStyle as FrameStyle)
        : "single";
    const obj: BorderEditorObject = {
      ...base,
      type: "border",
      frameStyle,
      strokeMm: clampFinite(raw.strokeMm, 0.1, 6, 0.65),
      gapMm: clampFinite(raw.gapMm, 0.2, 10, 1),
      insetMm: clampFinite(raw.insetMm, 0.2, 15, 0.7),
      cornerRadiusMm: clampFinite(raw.cornerRadiusMm, 0, 20, 1.2),
    };
    return { ok: true, obj };
  }

  if (type === "line") {
    const lineStyle =
      typeof raw.lineStyle === "string" &&
      ALLOWED_LINE_STYLES.has(raw.lineStyle as LineStyle)
        ? (raw.lineStyle as LineStyle)
        : "solid";
    const obj: LineEditorObject = {
      ...base,
      type: "line",
      lineStyle,
      strokeMm: clampFinite(raw.strokeMm, 0.1, 6, 0.45),
    };
    return { ok: true, obj };
  }

  if (type === "shape") {
    const shapeKind =
      typeof raw.shapeKind === "string" &&
      ALLOWED_SHAPE_KINDS.has(raw.shapeKind as ShapeKind)
        ? (raw.shapeKind as ShapeKind)
        : "rectangle";
    const obj: ShapeEditorObject = {
      ...base,
      type: "shape",
      shapeKind,
      strokeMm: clampFinite(raw.strokeMm, 0.1, 6, 0.45),
      filled: Boolean(raw.filled),
      cornerRadiusMm: clampFinite(raw.cornerRadiusMm, 0, 20, 0.8),
      ...(typeof raw.label === "string"
        ? { label: stripControlChars(raw.label).slice(0, 60) }
        : {}),
    };
    return { ok: true, obj };
  }

  if (type === "icon") {
    if (typeof raw.iconId !== "string" || !ALLOWED_ICON_IDS.has(raw.iconId)) {
      return { ok: false, error: `Icon layer "${name}" uses an unknown icon.` };
    }
    const obj: IconEditorObject = {
      ...base,
      type: "icon",
      iconId: raw.iconId,
      flipX: Boolean(raw.flipX),
      flipY: Boolean(raw.flipY),
    };
    return { ok: true, obj };
  }

  if (type === "qr") {
    if (typeof raw.value !== "string" || raw.value.length > MAX_QR_LENGTH) {
      return { ok: false, error: `QR layer "${name}" has an invalid payload.` };
    }
    const ec =
      raw.errorCorrection === "L" ||
      raw.errorCorrection === "M" ||
      raw.errorCorrection === "Q" ||
      raw.errorCorrection === "H"
        ? raw.errorCorrection
        : "M";
    const obj: QrEditorObject = {
      ...base,
      type: "qr",
      value: stripControlChars(raw.value, false),
      errorCorrection: ec,
    };
    return { ok: true, obj };
  }

  if (type === "image") {
    const safeOrig = sanitizeImageDataUrl(raw.originalDataUrl);
    if (!safeOrig) {
      return {
        ok: false,
        error: `Image layer "${name}" contains an invalid or unsafe image URL.`,
      };
    }
    const safeProc =
      raw.processedDataUrl !== undefined
        ? sanitizeImageDataUrl(raw.processedDataUrl)
        : undefined;
    if (raw.processedDataUrl !== undefined && !safeProc) {
      return {
        ok: false,
        error: `Image layer "${name}" contains an unsafe processed image URL.`,
      };
    }
    const obj: ImageEditorObject = {
      ...base,
      type: "image",
      fileName:
        typeof raw.fileName === "string"
          ? stripControlChars(raw.fileName).slice(0, 120) || "logo.png"
          : "logo.png",
      originalDataUrl: safeOrig,
      ...(safeProc ? { processedDataUrl: safeProc } : {}),
      naturalWidth: Math.round(clampFinite(raw.naturalWidth, 1, 4096, 400)),
      naturalHeight: Math.round(clampFinite(raw.naturalHeight, 1, 4096, 400)),
      cropX: clampFinite(raw.cropX, 0, 0.95, 0),
      cropY: clampFinite(raw.cropY, 0, 0.95, 0),
      cropW: clampFinite(raw.cropW, 0.05, 1, 1),
      cropH: clampFinite(raw.cropH, 0.05, 1, 1),
      removeWhiteBg: Boolean(raw.removeWhiteBg),
      threshold: Math.round(clampFinite(raw.threshold, 0, 255, 0)),
      invert: Boolean(raw.invert),
      flipX: Boolean(raw.flipX),
      flipY: Boolean(raw.flipY),
    };
    return { ok: true, obj };
  }

  return {
    ok: false,
    error: `Object "${name}" has an unsupported layer type.`,
  };
}

/**
 * Strictly validates an already-parsed object as an EditorDocument v2.
 * Rejects prototype-pollution keys, invalid types, oversized object lists,
 * out-of-range measurements, and unsafe image URLs.
 */
export function validateEditorDocumentObject(
  raw: unknown
): { ok: true; document: EditorDocument } | { ok: false; error: string } {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: "Design file must be a JSON object." };
  }
  if (hasForbiddenKeysDeep(raw)) {
    return {
      ok: false,
      error: "Design file contains forbidden property names and was rejected.",
    };
  }
  if (raw.version !== 2) {
    return {
      ok: false,
      error: "Unsupported design file version. Expected StampCraft v2.",
    };
  }
  if (typeof raw.stampType !== "string" || !isValidStampType(raw.stampType)) {
    return { ok: false, error: "Invalid stamp type in design file." };
  }
  if (
    typeof raw.shape !== "string" ||
    !ALLOWED_SHAPES.has(raw.shape as EditorShape)
  ) {
    return { ok: false, error: "Invalid stamp shape in design file." };
  }
  const widthMm = finiteInRange(raw.widthMm, MIN_STAMP_MM, MAX_STAMP_MM);
  const heightMm = finiteInRange(raw.heightMm, MIN_STAMP_MM, MAX_STAMP_MM);
  if (widthMm === null || heightMm === null) {
    return {
      ok: false,
      error: `Stamp size must be between ${MIN_STAMP_MM} mm and ${MAX_STAMP_MM} mm.`,
    };
  }
  if (typeof raw.inkColor !== "string" || !(raw.inkColor in INK_COLORS)) {
    return { ok: false, error: "Invalid ink colour in design file." };
  }
  if (!Array.isArray(raw.objects)) {
    return { ok: false, error: "Design file is missing its layers list." };
  }
  if (raw.objects.length > MAX_DESIGN_OBJECTS) {
    return {
      ok: false,
      error: `Design file has too many layers (maximum ${MAX_DESIGN_OBJECTS}).`,
    };
  }

  const objects: EditorObject[] = [];
  for (let i = 0; i < raw.objects.length; i++) {
    const res = validateEditorObject(raw.objects[i], i);
    if (!res.ok) return res;
    objects.push(res.obj);
  }

  const designName =
    typeof raw.designName === "string" && raw.designName.trim().length > 0
      ? stripControlChars(raw.designName).trim().slice(0, 80)
      : "Imported Stamp Design";

  const editionId =
    typeof raw.editionId === "string" && ALLOWED_EDITION_IDS.has(raw.editionId)
      ? raw.editionId
      : undefined;

  const shape = raw.shape as EditorShape;
  const normalizedHeight =
    shape === "round" || shape === "square" ? widthMm : heightMm;

  const doc: EditorDocument = {
    version: 2,
    designName,
    ...(editionId ? { editionId } : {}),
    stampType: raw.stampType,
    shape,
    widthMm,
    heightMm: normalizedHeight,
    cornerRadiusMm: clampFinite(raw.cornerRadiusMm, 0, 20, 1.2),
    inkColor: raw.inkColor as InkColor,
    objects,
  };

  return { ok: true, document: doc };
}

/**
 * Parses and strictly validates a `.stampcraft.json` string with size limits,
 * prototype-pollution blocking (even on raw JSON keys like `"__proto__"`),
 * and full per-object schema validation.
 */
export function parseAndValidateDesignJson(
  text: string
): { ok: true; document: EditorDocument } | { ok: false; error: string } {
  if (typeof text !== "string" || text.trim().length === 0) {
    return { ok: false, error: "Design file is empty." };
  }
  if (text.length > MAX_DESIGN_JSON_BYTES) {
    return {
      ok: false,
      error: "Design file is too large (maximum 4 MB).",
    };
  }

  // Detect raw __proto__ / constructor / prototype JSON keys BEFORE JSON.parse can mutate anything
  let sawForbiddenKey = false;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text, (key, value) => {
      if (FORBIDDEN_KEYS.has(key)) {
        sawForbiddenKey = true;
        return undefined;
      }
      return value;
    });
  } catch {
    return {
      ok: false,
      error: "File is not valid JSON. Please choose a valid .stampcraft.json file.",
    };
  }

  if (sawForbiddenKey) {
    return {
      ok: false,
      error: "Design file contains forbidden property names and was rejected.",
    };
  }

  return validateEditorDocumentObject(parsed);
}
