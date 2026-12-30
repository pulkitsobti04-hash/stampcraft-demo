import {
  buildStampDefaultDesign,
  resolveEditionIdForStampType,
} from "./editor/stampDefaults";
import type { EditorDocument } from "./editor/types";
import { validateEditorDocumentObject } from "./security/designSchema";
import { sanitizeImageDataUrl } from "./security/uploadSecurity";
import {
  BorderStyle,
  InkColor,
  LogoPresetPosition,
  MAX_FONT_PT,
  MAX_STAMP_MM,
  MAX_TEXT_LINES,
  MIN_FONT_PT,
  MIN_STAMP_MM,
  StampDesign,
  StampFont,
  StampLogo,
  StampShape,
  StampTextLine,
  StampType,
  createDefaultDesign,
  isValidStampType,
} from "./stampTypes";

export const DESIGN_STORAGE_KEY = "stampcraft_demo_design_v1";
const STORAGE_KEY = DESIGN_STORAGE_KEY;

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function isStampType(v: unknown): v is StampType {
  return typeof v === "string" && isValidStampType(v);
}

function isShape(v: unknown): v is StampShape {
  return v === "rectangle" || v === "square" || v === "round" || v === "oval";
}

function isBorder(v: unknown): v is BorderStyle {
  return v === "none" || v === "single" || v === "double";
}

function isInk(v: unknown): v is InkColor {
  return (
    v === "violet" ||
    v === "black" ||
    v === "blue" ||
    v === "red" ||
    v === "green"
  );
}

function isFont(v: unknown): v is StampFont {
  return (
    v === "sans" ||
    v === "serif" ||
    v === "heavy" ||
    v === "roman" ||
    v === "mono"
  );
}

function sanitizeLine(raw: unknown, index: number): StampTextLine | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const align =
    r.align === "left" || r.align === "right" || r.align === "center"
      ? r.align
      : "center";
  const roundPlacement =
    r.roundPlacement === "top-curve" ||
    r.roundPlacement === "bottom-curve" ||
    r.roundPlacement === "center"
      ? r.roundPlacement
      : index === 0
        ? "top-curve"
        : "center";

  return {
    id: typeof r.id === "string" && r.id ? r.id : `line-${index + 1}`,
    text: typeof r.text === "string" ? r.text.slice(0, 80) : "",
    font: isFont(r.font) ? r.font : "sans",
    sizePt: clamp(Number(r.sizePt) || 9, MIN_FONT_PT, MAX_FONT_PT),
    bold: Boolean(r.bold),
    align,
    roundPlacement,
  };
}

export function loadSavedDesign(): StampDesign | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;

    const fallback = createDefaultDesign();
    const shape: StampShape = isShape(parsed.shape)
      ? parsed.shape
      : fallback.shape;
    const widthMm = clamp(
      Number(parsed.widthMm) || fallback.widthMm,
      MIN_STAMP_MM,
      MAX_STAMP_MM
    );
    const heightMm =
      shape === "round" || shape === "square"
        ? widthMm
        : clamp(
            Number(parsed.heightMm) || fallback.heightMm,
            MIN_STAMP_MM,
            MAX_STAMP_MM
          );

    const rawLines = Array.isArray(parsed.lines) ? parsed.lines : [];
    const lines = rawLines
      .slice(0, MAX_TEXT_LINES)
      .map((item, idx) => sanitizeLine(item, idx))
      .filter((item): item is StampTextLine => item !== null);

    let logo: StampLogo | null = null;
    if (parsed.logo && typeof parsed.logo === "object") {
      const l = parsed.logo as Record<string, unknown>;
      const safeLogoUrl = sanitizeImageDataUrl(l.originalDataUrl);
      if (safeLogoUrl) {
        const position: LogoPresetPosition =
          l.position === "left" ||
          l.position === "center" ||
          l.position === "right" ||
          l.position === "top" ||
          l.position === "bottom"
            ? l.position
            : "left";
        logo = {
          fileName:
            typeof l.fileName === "string"
              ? l.fileName.slice(0, 120)
              : "logo",
          originalDataUrl: safeLogoUrl,
          sizePercent: clamp(Number(l.sizePercent) || 55, 15, 85),
          position,
          offsetXPercent: clamp(Number(l.offsetXPercent) || 0, -40, 40),
          offsetYPercent: clamp(Number(l.offsetYPercent) || 0, -40, 40),
        };
      }
    }

    const validatedEditorDoc = parsed.editorDoc
      ? validateEditorDocumentObject(parsed.editorDoc)
      : null;
    const editorDoc: EditorDocument | undefined =
      validatedEditorDoc && validatedEditorDoc.ok
        ? validatedEditorDoc.document
        : undefined;

    return {
      ...(typeof parsed.editionId === "string" && parsed.editionId
        ? { editionId: parsed.editionId }
        : {}),
      stampType: isStampType(parsed.stampType)
        ? parsed.stampType
        : fallback.stampType,
      shape,
      widthMm,
      heightMm,
      border: isBorder(parsed.border) ? parsed.border : fallback.border,
      inkColor: isInk(parsed.inkColor) ? parsed.inkColor : fallback.inkColor,
      lines: lines.length > 0 ? lines : fallback.lines,
      logo,
      ...(editorDoc ? { editorDoc } : {}),
    };
  } catch {
    return null;
  }
}

export interface StoredDesignSnapshot {
  design: StampDesign;
  hasSavedDesign: boolean;
  quotaExceeded: boolean;
}

const SERVER_SNAPSHOT: StoredDesignSnapshot = {
  design: buildStampDefaultDesign("cobalt-press"),
  hasSavedDesign: false,
  quotaExceeded: false,
};

let clientSnapshot: StoredDesignSnapshot | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function subscribeDesignStore(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const reloaded = loadSavedDesign();
        clientSnapshot = {
          design: reloaded ?? buildStampDefaultDesign("cobalt-press"),
          hasSavedDesign: reloaded !== null,
          quotaExceeded: false,
        };
        notifyListeners();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

export function getDesignSnapshot(): StoredDesignSnapshot {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  if (!clientSnapshot) {
    const saved = loadSavedDesign();
    clientSnapshot = {
      design: saved ?? buildStampDefaultDesign("cobalt-press"),
      hasSavedDesign: saved !== null,
      quotaExceeded: false,
    };
  }
  return clientSnapshot;
}

/** Force-reloads the latest design from localStorage (used when another browser tab updates it). */
export function refreshDesignSnapshot(): StoredDesignSnapshot {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const saved = loadSavedDesign();
  clientSnapshot = {
    design: saved ?? buildStampDefaultDesign("cobalt-press"),
    hasSavedDesign: saved !== null,
    quotaExceeded: false,
  };
  notifyListeners();
  return clientSnapshot;
}

export function getServerDesignSnapshot(): StoredDesignSnapshot {
  return SERVER_SNAPSHOT;
}

export function saveDesign(design: StampDesign): { saved: boolean; quotaExceeded?: boolean } {
  if (typeof window === "undefined") return { saved: false };
  let quotaExceeded = false;
  let saved = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(design));
    saved = true;
  } catch {
    quotaExceeded = true;
    try {
      const withoutLogo: StampDesign = { ...design, logo: null };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutLogo));
      saved = true;
    } catch {
      saved = false;
    }
  }

  clientSnapshot = {
    design,
    hasSavedDesign: true,
    quotaExceeded,
  };
  notifyListeners();
  return { saved, quotaExceeded };
}

export function clearSavedDesign(defaultType: StampType = "self-inking"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  clientSnapshot = {
    design: buildStampDefaultDesign(resolveEditionIdForStampType(defaultType)),
    hasSavedDesign: false,
    quotaExceeded: false,
  };
  notifyListeners();
}
