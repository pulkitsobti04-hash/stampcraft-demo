export type FontCategory =
  | "sans"
  | "condensed"
  | "serif"
  | "typewriter"
  | "signature"
  | "hindi";

export interface EditorFontDef {
  id: string;
  label: string;
  googleFamily: string;
  cssFamily: string;
  category: FontCategory;
  weights: number[];
  hasItalic: boolean;
  sampleText?: string;
}

export const FONT_CATEGORY_LABELS: Record<FontCategory | "all", string> = {
  all: "All",
  sans: "Sans",
  condensed: "Condensed",
  serif: "Serif",
  typewriter: "Typewriter",
  signature: "Signature",
  hindi: "Hindi",
};

export const EDITOR_FONTS: EditorFontDef[] = [
  // Sans
  {
    id: "inter",
    label: "Inter",
    googleFamily: "Inter",
    cssFamily: '"Inter", Arial, sans-serif',
    category: "sans",
    weights: [400, 500, 600, 700, 800],
    hasItalic: true,
  },
  {
    id: "roboto",
    label: "Roboto",
    googleFamily: "Roboto",
    cssFamily: '"Roboto", Arial, sans-serif',
    category: "sans",
    weights: [400, 500, 700, 900],
    hasItalic: true,
  },
  {
    id: "open-sans",
    label: "Open Sans",
    googleFamily: "Open Sans",
    cssFamily: '"Open Sans", Arial, sans-serif',
    category: "sans",
    weights: [400, 600, 700, 800],
    hasItalic: true,
  },
  {
    id: "montserrat",
    label: "Montserrat",
    googleFamily: "Montserrat",
    cssFamily: '"Montserrat", Arial, sans-serif',
    category: "sans",
    weights: [400, 500, 600, 700, 800],
    hasItalic: true,
  },
  {
    id: "poppins",
    label: "Poppins",
    googleFamily: "Poppins",
    cssFamily: '"Poppins", Arial, sans-serif',
    category: "sans",
    weights: [400, 500, 600, 700, 800],
    hasItalic: true,
  },
  {
    id: "work-sans",
    label: "Work Sans",
    googleFamily: "Work Sans",
    cssFamily: '"Work Sans", Arial, sans-serif',
    category: "sans",
    weights: [400, 500, 600, 700],
    hasItalic: true,
  },
  {
    id: "barlow",
    label: "Barlow",
    googleFamily: "Barlow",
    cssFamily: '"Barlow", Arial, sans-serif',
    category: "sans",
    weights: [400, 500, 600, 700, 800],
    hasItalic: true,
  },
  {
    id: "archivo",
    label: "Archivo",
    googleFamily: "Archivo",
    cssFamily: '"Archivo", Arial, sans-serif',
    category: "sans",
    weights: [400, 500, 600, 700, 800],
    hasItalic: true,
  },

  // Condensed
  {
    id: "oswald",
    label: "Oswald",
    googleFamily: "Oswald",
    cssFamily: '"Oswald", Arial Narrow, sans-serif',
    category: "condensed",
    weights: [400, 500, 600, 700],
    hasItalic: false,
  },
  {
    id: "bebas-neue",
    label: "Bebas Neue",
    googleFamily: "Bebas Neue",
    cssFamily: '"Bebas Neue", Impact, sans-serif',
    category: "condensed",
    weights: [400],
    hasItalic: false,
  },
  {
    id: "barlow-condensed",
    label: "Barlow Condensed",
    googleFamily: "Barlow Condensed",
    cssFamily: '"Barlow Condensed", Arial Narrow, sans-serif',
    category: "condensed",
    weights: [400, 500, 600, 700],
    hasItalic: true,
  },
  {
    id: "roboto-condensed",
    label: "Roboto Condensed",
    googleFamily: "Roboto Condensed",
    cssFamily: '"Roboto Condensed", Arial Narrow, sans-serif',
    category: "condensed",
    weights: [400, 600, 700],
    hasItalic: true,
  },
  {
    id: "anton",
    label: "Anton",
    googleFamily: "Anton",
    cssFamily: '"Anton", Impact, sans-serif',
    category: "condensed",
    weights: [400],
    hasItalic: false,
  },

  // Serif
  {
    id: "merriweather",
    label: "Merriweather",
    googleFamily: "Merriweather",
    cssFamily: '"Merriweather", Georgia, serif',
    category: "serif",
    weights: [400, 700, 900],
    hasItalic: true,
  },
  {
    id: "lora",
    label: "Lora",
    googleFamily: "Lora",
    cssFamily: '"Lora", Georgia, serif',
    category: "serif",
    weights: [400, 500, 600, 700],
    hasItalic: true,
  },
  {
    id: "playfair-display",
    label: "Playfair Display",
    googleFamily: "Playfair Display",
    cssFamily: '"Playfair Display", Georgia, serif',
    category: "serif",
    weights: [400, 600, 700, 800],
    hasItalic: true,
  },
  {
    id: "eb-garamond",
    label: "EB Garamond",
    googleFamily: "EB Garamond",
    cssFamily: '"EB Garamond", Garamond, Georgia, serif',
    category: "serif",
    weights: [400, 500, 600, 700],
    hasItalic: true,
  },
  {
    id: "libre-baskerville",
    label: "Libre Baskerville",
    googleFamily: "Libre Baskerville",
    cssFamily: '"Libre Baskerville", Georgia, serif',
    category: "serif",
    weights: [400, 700],
    hasItalic: true,
  },
  {
    id: "cinzel",
    label: "Cinzel",
    googleFamily: "Cinzel",
    cssFamily: '"Cinzel", Georgia, serif',
    category: "serif",
    weights: [400, 600, 700, 800],
    hasItalic: false,
  },
  {
    id: "roboto-slab",
    label: "Roboto Slab",
    googleFamily: "Roboto Slab",
    cssFamily: '"Roboto Slab", Georgia, serif',
    category: "serif",
    weights: [400, 500, 600, 700],
    hasItalic: false,
  },

  // Typewriter
  {
    id: "courier-prime",
    label: "Courier Prime",
    googleFamily: "Courier Prime",
    cssFamily: '"Courier Prime", "Courier New", monospace',
    category: "typewriter",
    weights: [400, 700],
    hasItalic: true,
  },
  {
    id: "special-elite",
    label: "Special Elite",
    googleFamily: "Special Elite",
    cssFamily: '"Special Elite", "Courier New", monospace',
    category: "typewriter",
    weights: [400],
    hasItalic: false,
  },
  {
    id: "ibm-plex-mono",
    label: "IBM Plex Mono",
    googleFamily: "IBM Plex Mono",
    cssFamily: '"IBM Plex Mono", "Courier New", monospace',
    category: "typewriter",
    weights: [400, 500, 600, 700],
    hasItalic: true,
  },

  // Signature
  {
    id: "great-vibes",
    label: "Great Vibes",
    googleFamily: "Great Vibes",
    cssFamily: '"Great Vibes", cursive',
    category: "signature",
    weights: [400],
    hasItalic: false,
  },
  {
    id: "dancing-script",
    label: "Dancing Script",
    googleFamily: "Dancing Script",
    cssFamily: '"Dancing Script", cursive',
    category: "signature",
    weights: [400, 600, 700],
    hasItalic: false,
  },
  {
    id: "allura",
    label: "Allura",
    googleFamily: "Allura",
    cssFamily: '"Allura", cursive',
    category: "signature",
    weights: [400],
    hasItalic: false,
  },
  {
    id: "sacramento",
    label: "Sacramento",
    googleFamily: "Sacramento",
    cssFamily: '"Sacramento", cursive',
    category: "signature",
    weights: [400],
    hasItalic: false,
  },

  // Hindi (Devanagari — renders conjuncts / matras cleanly with HarfBuzz)
  {
    id: "noto-sans-devanagari",
    label: "Noto Sans Devanagari",
    googleFamily: "Noto Sans Devanagari",
    cssFamily: '"Noto Sans Devanagari", sans-serif',
    category: "hindi",
    weights: [400, 500, 600, 700],
    hasItalic: false,
    sampleText: "कावेरी प्रिंट वर्क्स",
  },
  {
    id: "noto-serif-devanagari",
    label: "Noto Serif Devanagari",
    googleFamily: "Noto Serif Devanagari",
    cssFamily: '"Noto Serif Devanagari", serif',
    category: "hindi",
    weights: [400, 600, 700],
    hasItalic: false,
    sampleText: "अधिकृत हस्ताक्षरकर्ता",
  },
  {
    id: "hind",
    label: "Hind",
    googleFamily: "Hind",
    cssFamily: '"Hind", sans-serif',
    category: "hindi",
    weights: [400, 500, 600, 700],
    hasItalic: false,
    sampleText: "कावेरी प्रिंट वर्क्स",
  },
  {
    id: "mukta",
    label: "Mukta",
    googleFamily: "Mukta",
    cssFamily: '"Mukta", sans-serif',
    category: "hindi",
    weights: [400, 500, 600, 700],
    hasItalic: false,
    sampleText: "प्रमाणित प्रति",
  },
  {
    id: "tiro-devanagari-hindi",
    label: "Tiro Devanagari Hindi",
    googleFamily: "Tiro Devanagari Hindi",
    cssFamily: '"Tiro Devanagari Hindi", serif',
    category: "hindi",
    weights: [400],
    hasItalic: true,
    sampleText: "प्राधिकृत मोहर",
  },
  {
    id: "baloo-2",
    label: "Baloo 2",
    googleFamily: "Baloo 2",
    cssFamily: '"Baloo 2", sans-serif',
    category: "hindi",
    weights: [400, 500, 600, 700, 800],
    hasItalic: false,
    sampleText: "भुगतान प्राप्त",
  },
];

export const EDITOR_FONT_COUNT = EDITOR_FONTS.length;

const FONT_MAP = new Map<string, EditorFontDef>(
  EDITOR_FONTS.map((f) => [f.id, f])
);

const fontBinaryCache = new Map<string, Promise<ArrayBuffer>>();
const fontFacePromiseCache = new Map<string, Promise<boolean>>();
const loadedFaceKeys = new Set<string>();
const fontLoadListeners = new Set<() => void>();
let fontLoadRevision = 0;

function notifyFontLoadListeners(): void {
  fontLoadRevision += 1;
  fontLoadListeners.forEach((cb) => cb());
}

export function subscribeFontLoads(cb: () => void): () => void {
  fontLoadListeners.add(cb);
  return () => {
    fontLoadListeners.delete(cb);
  };
}

export function getFontLoadRevision(): number {
  return fontLoadRevision;
}

export function getFontById(fontId: string): EditorFontDef {
  return FONT_MAP.get(fontId) ?? EDITOR_FONTS[0];
}

export function getNearestSupportedWeight(
  fontId: string,
  desiredWeight: number
): number {
  const font = getFontById(fontId);
  return font.weights.reduce((best, w) =>
    Math.abs(w - desiredWeight) < Math.abs(best - desiredWeight) ? w : best
  );
}

export function getFontVariantKey(
  fontId: string,
  desiredWeight = 400,
  italic = false
): string {
  const font = getFontById(fontId);
  const weight = getNearestSupportedWeight(font.id, desiredWeight);
  const useItalic = Boolean(italic && font.hasItalic);
  return `${font.id}:${weight}:${useItalic ? 1 : 0}`;
}

export function getFontFileApiUrl(
  fontId: string,
  desiredWeight = 400,
  italic = false
): string {
  const font = getFontById(fontId);
  const weight = getNearestSupportedWeight(font.id, desiredWeight);
  const useItalic = Boolean(italic && font.hasItalic);
  const qs = new URLSearchParams({
    family: font.googleFamily,
    weight: String(weight),
    italic: useItalic ? "1" : "0",
  });
  return `/api/font-file?${qs.toString()}`;
}

/**
 * Fetches & caches the exact TTF binary from /api/font-file — shared by BOTH the
 * browser FontFace canvas renderer AND HarfBuzz vector exporter so glyph metrics match 1:1.
 */
export function fetchFontBinary(
  fontId: string,
  desiredWeight = 400,
  italic = false
): Promise<ArrayBuffer> {
  const key = getFontVariantKey(fontId, desiredWeight, italic);
  const existing = fontBinaryCache.get(key);
  if (existing) return existing;

  const font = getFontById(fontId);
  const url = getFontFileApiUrl(fontId, desiredWeight, italic);
  const promise = (async () => {
    const res = await fetch(url);
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(
        errData?.error || `HTTP ${res.status} loading font binary for ${font.label}`
      );
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 1024) {
      throw new Error(`Received empty font binary for ${font.label}`);
    }
    return buf;
  })();

  fontBinaryCache.set(key, promise);
  promise.catch(() => {
    fontBinaryCache.delete(key);
  });
  return promise;
}

/**
 * Loads one exact (fontId, weight, italic) TTF from /api/font-file and registers it
 * directly into document.fonts via FontFace so Canvas/SVG uses the exact exporter font file.
 */
export function loadFontVariant(
  fontId: string,
  desiredWeight = 400,
  italic = false
): Promise<boolean> {
  if (typeof window === "undefined" || typeof FontFace === "undefined") {
    return Promise.resolve(true);
  }
  const font = getFontById(fontId);
  const weight = getNearestSupportedWeight(font.id, desiredWeight);
  const useItalic = Boolean(italic && font.hasItalic);
  const key = `${font.id}:${weight}:${useItalic ? 1 : 0}`;

  if (loadedFaceKeys.has(key)) {
    return Promise.resolve(true);
  }
  const pending = fontFacePromiseCache.get(key);
  if (pending) return pending;

  const promise = (async () => {
    try {
      const buf = await fetchFontBinary(font.id, weight, useItalic);
      const face = new FontFace(font.googleFamily, buf.slice(0), {
        weight: String(weight),
        style: useItalic ? "italic" : "normal",
        display: "block",
      });
      const loaded = await face.load();
      document.fonts.add(loaded);
      loadedFaceKeys.add(key);
      notifyFontLoadListeners();
      return true;
    } catch {
      fontFacePromiseCache.delete(key);
      return false;
    }
  })();

  fontFacePromiseCache.set(key, promise);
  return promise;
}

/**
 * Loads a font from /api/font-file into document.fonts.
 * - When weight is omitted, loads ALL supported weights for that font (and italic when requested).
 * - When weight is provided, loads that exact weight variant.
 */
export function loadGoogleFont(
  fontId: string,
  weight?: number,
  italic = false
): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(true);
  const font = getFontById(fontId);
  if (weight !== undefined) {
    return loadFontVariant(font.id, weight, italic);
  }
  const tasks: Promise<boolean>[] = font.weights.map((w) =>
    loadFontVariant(font.id, w, false)
  );
  if (italic && font.hasItalic) {
    font.weights.forEach((w) => {
      tasks.push(loadFontVariant(font.id, w, true));
    });
  }
  return Promise.all(tasks).then((results) => results.every(Boolean));
}

export function isFontLoadedInDocument(
  fontId: string,
  desiredWeight = 400,
  italic = false
): boolean {
  if (typeof document === "undefined") return true;
  const key = getFontVariantKey(fontId, desiredWeight, italic);
  return loadedFaceKeys.has(key);
}

export function areDocumentFontsLoaded(
  objects: {
    type: string;
    hidden?: boolean;
    text?: string;
    fontId?: string;
    fontWeight?: number;
    italic?: boolean;
  }[]
): boolean {
  if (typeof document === "undefined") return true;
  for (const o of objects) {
    if (o.hidden) continue;
    if ((o.type === "text" || o.type === "curved-text") && o.fontId && o.text?.trim()) {
      if (!isFontLoadedInDocument(o.fontId, o.fontWeight ?? 400, Boolean(o.italic))) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Loads every exact (fontId, weight, italic) used by visible objects immediately,
 * and resolves once all active faces are registered in document.fonts.
 * Also preloads sibling weights of used families in the background so weight toggles are instant.
 */
export function loadFontsUsedInObjects(
  objects: {
    type: string;
    hidden?: boolean;
    fontId?: string;
    fontWeight?: number;
    italic?: boolean;
  }[]
): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(true);
  const activeTasks: Promise<boolean>[] = [];
  const usedFamilies = new Set<string>();

  for (const o of objects) {
    if ((o.type === "text" || o.type === "curved-text") && o.fontId) {
      activeTasks.push(
        loadFontVariant(o.fontId, o.fontWeight ?? 400, Boolean(o.italic))
      );
      usedFamilies.add(o.fontId);
    }
  }

  // Preload all other weights of each active family in the background
  usedFamilies.forEach((fid) => {
    const def = getFontById(fid);
    def.weights.forEach((w) => {
      void loadFontVariant(def.id, w, false);
    });
  });

  return Promise.all(activeTasks).then((res) => res.every(Boolean));
}

const RECENT_FONTS_KEY = "stampcraft_recent_fonts_v1";

export function getRecentFonts(): string[] {
  if (typeof window === "undefined") return ["inter", "playfair-display"];
  try {
    const raw = window.localStorage.getItem(RECENT_FONTS_KEY);
    if (!raw) return ["inter", "playfair-display", "noto-sans-devanagari"];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === "string" && FONT_MAP.has(id)).slice(0, 6);
    }
  } catch {
    // ignore
  }
  return ["inter", "playfair-display", "noto-sans-devanagari"];
}

export function pushRecentFont(fontId: string): string[] {
  const curr = getRecentFonts().filter((id) => id !== fontId);
  const next = [fontId, ...curr].slice(0, 6);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RECENT_FONTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
