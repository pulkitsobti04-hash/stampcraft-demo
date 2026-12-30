import {
  fetchFontBinary,
  getFontById,
  getNearestSupportedWeight,
} from "./fonts";
import {
  CurvedTextEditorObject,
  PT_TO_MM,
  TextEditorObject,
  applyTextCase,
} from "./types";

export interface PathCmd {
  op: "M" | "L" | "Q" | "C" | "Z";
  vals: number[];
}

export interface VectorOutlineShape {
  commands: PathCmd[];
  d: string;
  fill: string;
}

export class FontOutlineError extends Error {
  fontLabel: string;
  constructor(fontLabel: string, reason: string) {
    super(`Cannot outline font "${fontLabel}": ${reason}`);
    this.name = "FontOutlineError";
    this.fontLabel = fontLabel;
  }
}

interface HbGlyphInfo {
  codepoint: number;
  cluster: number;
}
interface HbGlyphPos {
  xAdvance: number;
  yAdvance: number;
  xOffset: number;
  yOffset: number;
}
interface HbSvgCommand {
  type: string;
  values: number[];
}
interface HbFontInstance {
  hExtents?: { ascender: number; descender: number; lineGap: number };
  glyphToJson(gid: number): HbSvgCommand[];
  setVariations?(variations: Record<string, number>): void;
}
interface HbFaceInstance {
  upem: number;
}
interface HbBufferInstance {
  addText(text: string): void;
  guessSegmentProperties(): void;
  getGlyphInfos(): HbGlyphInfo[];
  getGlyphPositions(): HbGlyphPos[];
  destroy?(): void;
}
interface HbModule {
  Blob: new (data: ArrayBuffer) => unknown;
  Face: new (blob: unknown, index?: number) => HbFaceInstance;
  Font: new (face: HbFaceInstance) => HbFontInstance;
  Buffer: new () => HbBufferInstance;
  shape: (font: HbFontInstance, buffer: HbBufferInstance) => void;
}

let hbModulePromise: Promise<HbModule> | null = null;
const fontFaceCache = new Map<
  string,
  Promise<{ face: HbFaceInstance; font: HbFontInstance; upem: number }>
>();

async function getHarfBuzz(): Promise<HbModule> {
  if (!hbModulePromise) {
    hbModulePromise = (async () => {
      if (typeof window !== "undefined") {
        // Load static ESM + WASM directly from /public so Next.js Turbopack never mangles WASM URLs
        const url = `${window.location.origin}/harfbuzz-esm.mjs`;
        const mod = (await import(/* webpackIgnore: true */ url)) as unknown as HbModule;
        return mod;
      }
      const mod = (await import("harfbuzzjs")) as unknown as HbModule;
      return mod;
    })();
  }
  return hbModulePromise;
}

async function loadHarfBuzzFont(
  fontId: string,
  desiredWeight: number,
  italic: boolean
): Promise<{ face: HbFaceInstance; font: HbFontInstance; upem: number }> {
  const fontDef = getFontById(fontId);
  const weight = getNearestSupportedWeight(fontId, desiredWeight);
  const useItalic = Boolean(italic && fontDef.hasItalic);
  const cacheKey = `${fontDef.id}:${weight}:${useItalic ? 1 : 0}`;

  const existing = fontFaceCache.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const hb = await getHarfBuzz();
    let arrayBuffer: ArrayBuffer;
    if (typeof window !== "undefined") {
      try {
        // Share the exact same TTF binary buffer used by browser FontFace canvas rendering
        arrayBuffer = (await fetchFontBinary(fontDef.id, weight, useItalic)).slice(0);
      } catch {
        throw new FontOutlineError(
          fontDef.label,
          "Font file could not be loaded"
        );
      }
    } else {
      const apiUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
        fontDef.googleFamily
      ).replace(/%20/g, "+")}:wght@${weight}`;
      const cssRes = await fetch(apiUrl, {
        headers: { "User-Agent": "Java/1.8.0" },
      });
      if (!cssRes.ok) {
        throw new FontOutlineError(fontDef.label, `HTTP ${cssRes.status}`);
      }
      const css = await cssRes.text();
      const match = css.match(
        /url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.(?:ttf|otf))\)/i
      );
      if (!match?.[1]) {
        throw new FontOutlineError(fontDef.label, "TTF URL missing in CSS");
      }
      const fontRes = await fetch(match[1]);
      if (!fontRes.ok) {
        throw new FontOutlineError(fontDef.label, `TTF HTTP ${fontRes.status}`);
      }
      arrayBuffer = await fontRes.arrayBuffer();
    }

    if (arrayBuffer.byteLength < 1024) {
      throw new FontOutlineError(fontDef.label, "Received empty font data");
    }

    const blob = new hb.Blob(arrayBuffer);
    const face = new hb.Face(blob, 0);
    const upem = face.upem || 1000;
    const font = new hb.Font(face);
    try {
      font.setVariations?.({ wght: weight });
    } catch {
      // Static font without variation axes — safe to ignore
    }
    return { face, font, upem };
  })();

  fontFaceCache.set(cacheKey, promise);
  promise.catch(() => {
    fontFaceCache.delete(cacheKey);
  });
  return promise;
}

function fmt(n: number): string {
  return Number(n.toFixed(4)).toString();
}

export function commandsToSvgD(cmds: PathCmd[]): string {
  return cmds
    .map((c) =>
      c.op === "Z" ? "Z" : `${c.op}${c.vals.map((v) => fmt(v)).join(" ")}`
    )
    .join(" ");
}

function transformPoint(
  x: number,
  y: number,
  fn: (px: number, py: number) => [number, number]
): [number, number] {
  return fn(x, y);
}

function transformCommands(
  cmds: HbSvgCommand[],
  pointFn: (px: number, py: number) => [number, number]
): PathCmd[] {
  const out: PathCmd[] = [];
  for (const cmd of cmds) {
    const op = cmd.type.toUpperCase();
    const v = cmd.values;
    if (op === "M" && v.length >= 2) {
      const [x, y] = transformPoint(v[0], v[1], pointFn);
      out.push({ op: "M", vals: [x, y] });
    } else if (op === "L" && v.length >= 2) {
      const [x, y] = transformPoint(v[0], v[1], pointFn);
      out.push({ op: "L", vals: [x, y] });
    } else if (op === "Q" && v.length >= 4) {
      const [x1, y1] = transformPoint(v[0], v[1], pointFn);
      const [x, y] = transformPoint(v[2], v[3], pointFn);
      out.push({ op: "Q", vals: [x1, y1, x, y] });
    } else if (op === "C" && v.length >= 6) {
      const [x1, y1] = transformPoint(v[0], v[1], pointFn);
      const [x2, y2] = transformPoint(v[2], v[3], pointFn);
      const [x, y] = transformPoint(v[4], v[5], pointFn);
      out.push({ op: "C", vals: [x1, y1, x2, y2, x, y] });
    } else if (op === "Z") {
      out.push({ op: "Z", vals: [] });
    }
  }
  return out;
}

function rotatePointAround(
  x: number,
  y: number,
  cx: number,
  cy: number,
  deg: number
): [number, number] {
  if (!deg) return [x, y];
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = x - cx;
  const dy = y - cy;
  return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
}

function rectToCommands(
  x: number,
  y: number,
  w: number,
  h: number,
  rotCx: number,
  rotCy: number,
  rotDeg: number
): PathCmd[] {
  const pts: [number, number][] = [
    rotatePointAround(x, y, rotCx, rotCy, rotDeg),
    rotatePointAround(x + w, y, rotCx, rotCy, rotDeg),
    rotatePointAround(x + w, y + h, rotCx, rotCy, rotDeg),
    rotatePointAround(x, y + h, rotCx, rotCy, rotDeg),
  ];
  return [
    { op: "M", vals: [pts[0][0], pts[0][1]] },
    { op: "L", vals: [pts[1][0], pts[1][1]] },
    { op: "L", vals: [pts[2][0], pts[2][1]] },
    { op: "L", vals: [pts[3][0], pts[3][1]] },
    { op: "Z", vals: [] },
  ];
}

interface ShapedRun {
  infos: HbGlyphInfo[];
  positions: HbGlyphPos[];
  totalAdvanceMm: number;
  scale: number;
  baselineShiftMm: number;
  font: HbFontInstance;
}

async function shapeSingleLine(
  text: string,
  fontId: string,
  fontWeight: number,
  italic: boolean,
  fontSizeMm: number,
  letterSpacingMm: number
): Promise<ShapedRun> {
  const hb = await getHarfBuzz();
  const { font, upem } = await loadHarfBuzzFont(fontId, fontWeight, italic);
  const buf = new hb.Buffer();
  buf.addText(text);
  buf.guessSegmentProperties();
  hb.shape(font, buf);

  const infos = buf.getGlyphInfos();
  const positions = buf.getGlyphPositions();
  buf.destroy?.();

  const scale = fontSizeMm / upem;

  // Match SVG dominantBaseline="central" visually using HarfBuzz font extents (or cap-height midpoint)
  const hExt = font.hExtents;
  const ascender = hExt && hExt.ascender > 0 ? hExt.ascender : upem * 0.78;
  const descender = hExt && hExt.descender < 0 ? hExt.descender : -upem * 0.22;
  // Center of visual em-box sits ~32% of fontSize above baseline
  const baselineShiftMm = ((ascender + descender) * 0.5) * scale;

  let totalAdvanceMm = 0;
  for (let i = 0; i < infos.length; i++) {
    if (i > 0 && infos[i].cluster !== infos[i - 1].cluster) {
      totalAdvanceMm += letterSpacingMm;
    }
    totalAdvanceMm += positions[i].xAdvance * scale;
  }

  return { infos, positions, totalAdvanceMm, scale, baselineShiftMm, font };
}

/**
 * Outlines a straight TextEditorObject into exact stamp-mm vector <path> shapes
 * using HarfBuzz shaping (handles kerning, OpenType ligatures, and Hindi Devanagari conjuncts).
 */
export async function outlineTextObject(
  t: TextEditorObject,
  inkHex: string
): Promise<VectorOutlineShape[]> {
  const displayText = applyTextCase(t.text, t.textCase);
  const lines = displayText.split("\n");
  const fontSizeMm = t.fontSizePt * PT_TO_MM;
  const lineStepMm = fontSizeMm * (t.lineHeight || 1.2);
  const totalH = lines.length * lineStepMm;
  const startY = t.y + (t.height - totalH) / 2 + lineStepMm / 2;

  let anchorX = t.x + t.width / 2;
  if (t.align === "left") {
    anchorX = t.x + (t.inverted ? 1.2 : 0.3);
  } else if (t.align === "right") {
    anchorX = t.x + t.width - (t.inverted ? 1.2 : 0.3);
  }

  const rotCx = t.x + t.width / 2;
  const rotCy = t.y + t.height / 2;
  const rotDeg = t.rotation || 0;
  const stretchX = t.scaleX ?? 1;
  const textFill = t.inverted ? "#ffffff" : inkHex;

  const shapes: VectorOutlineShape[] = [];

  if (t.inverted) {
    const bgCmds = rectToCommands(
      t.x,
      t.y,
      t.width,
      t.height,
      rotCx,
      rotCy,
      rotDeg
    );
    shapes.push({
      commands: bgCmds,
      d: commandsToSvgD(bgCmds),
      fill: inkHex,
    });
  }

  const allGlyphCmds: PathCmd[] = [];

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const ln = lines[lineIdx];
    if (!ln.trim()) continue;

    const shaped = await shapeSingleLine(
      ln,
      t.fontId,
      t.fontWeight,
      t.italic,
      fontSizeMm,
      t.letterSpacingMm || 0
    );

    const visualCenterY = startY + lineIdx * lineStepMm;
    const baselineY = visualCenterY + shaped.baselineShiftMm;

    let cursorX = anchorX;
    if (t.align === "center") {
      cursorX = anchorX - (shaped.totalAdvanceMm * stretchX) / 2;
    } else if (t.align === "right") {
      cursorX = anchorX - shaped.totalAdvanceMm * stretchX;
    }

    const lineStartX = cursorX;
    for (let i = 0; i < shaped.infos.length; i++) {
      if (i > 0 && shaped.infos[i].cluster !== shaped.infos[i - 1].cluster) {
        cursorX += (t.letterSpacingMm || 0) * stretchX;
      }
      const info = shaped.infos[i];
      const pos = shaped.positions[i];
      const gx = cursorX + pos.xOffset * shaped.scale * stretchX;
      const gy = baselineY - pos.yOffset * shaped.scale;

      const rawCmds = shaped.font.glyphToJson(info.codepoint);
      if (rawCmds.length > 0) {
        const mapped = transformCommands(rawCmds, (px, py) => {
          const sx = gx + px * shaped.scale * stretchX;
          const sy = gy - py * shaped.scale;
          return rotatePointAround(sx, sy, rotCx, rotCy, rotDeg);
        });
        allGlyphCmds.push(...mapped);
      }

      cursorX += pos.xAdvance * shaped.scale * stretchX;
    }

    if (t.underline) {
      const ulThick = Math.max(0.18, fontSizeMm * 0.08);
      const ulY = baselineY + fontSizeMm * 0.14;
      const ulCmds = rectToCommands(
        lineStartX,
        ulY,
        shaped.totalAdvanceMm * stretchX,
        ulThick,
        rotCx,
        rotCy,
        rotDeg
      );
      allGlyphCmds.push(...ulCmds);
    }
  }

  if (allGlyphCmds.length > 0) {
    shapes.push({
      commands: allGlyphCmds,
      d: commandsToSvgD(allGlyphCmds),
      fill: textFill,
    });
  }

  return shapes;
}

/**
 * Outlines a CurvedTextEditorObject along its circular arc using HarfBuzz shaping.
 * Groups shaped glyphs by cluster so Devanagari conjuncts & matras rotate together
 * cleanly along the circle without breaking ligatures!
 */
export async function outlineCurvedTextObject(
  c: CurvedTextEditorObject,
  inkHex: string
): Promise<VectorOutlineShape[]> {
  const displayText = applyTextCase(c.text, c.textCase);
  if (!displayText.trim()) return [];

  const fontSizeMm = c.fontSizePt * PT_TO_MM;
  const shaped = await shapeSingleLine(
    displayText,
    c.fontId,
    c.fontWeight,
    c.italic,
    fontSizeMm,
    c.letterSpacingMm || 0
  );

  const cx = c.x + c.width / 2;
  const cy = c.y + c.height / 2;
  const r = Math.max(4, c.radiusMm);
  const isTop = c.flip ? c.placement !== "top" : c.placement === "top";
  const extraAngleRad = ((c.startAngleDeg || 0) * Math.PI) / 180;

  // Group glyphs by HarfBuzz cluster so Hindi matras stay bound to their base conjunct
  interface ClusterGroup {
    startS: number;
    advanceMm: number;
    glyphs: {
      gid: number;
      relX: number;
      yOff: number;
    }[];
  }

  const clusters: ClusterGroup[] = [];
  let runningS = 0;

  for (let i = 0; i < shaped.infos.length; i++) {
    const info = shaped.infos[i];
    const pos = shaped.positions[i];
    const advMm = pos.xAdvance * shaped.scale;
    const xOffMm = pos.xOffset * shaped.scale;
    const yOffMm = pos.yOffset * shaped.scale;

    const isNewCluster =
      i === 0 || info.cluster !== shaped.infos[i - 1].cluster;
    if (isNewCluster) {
      if (clusters.length > 0) {
        runningS += c.letterSpacingMm || 0;
      }
      clusters.push({
        startS: runningS,
        advanceMm: advMm,
        glyphs: [{ gid: info.codepoint, relX: xOffMm, yOff: yOffMm }],
      });
    } else {
      const grp = clusters[clusters.length - 1];
      grp.glyphs.push({
        gid: info.codepoint,
        relX: grp.advanceMm + xOffMm,
        yOff: yOffMm,
      });
      grp.advanceMm += advMm;
    }
    runningS += advMm;
  }

  const totalW = runningS;
  const allCmds: PathCmd[] = [];

  for (const grp of clusters) {
    const midS = grp.startS + grp.advanceMm / 2;
    const offsetFromCenter = midS - totalW / 2;
    const deltaAngle = offsetFromCenter / r;

    // SVG <textPath> geometry:
    // Top arc (clockwise): 12 o'clock is -PI/2; moving right increases angle (+deltaAngle), tangent angle = theta + PI/2
    // Bottom arc (counter-clockwise): 6 o'clock is +PI/2; moving right decreases angle (-deltaAngle), tangent angle = theta - PI/2
    const theta = isTop
      ? -Math.PI / 2 + deltaAngle + extraAngleRad
      : Math.PI / 2 - deltaAngle + extraAngleRad;
    const tangentRot = isTop ? theta + Math.PI / 2 : theta - Math.PI / 2;

    const anchorPx = cx + r * Math.cos(theta);
    const anchorPy = cy + r * Math.sin(theta);
    const cosT = Math.cos(tangentRot);
    const sinT = Math.sin(tangentRot);

    for (const g of grp.glyphs) {
      const rawCmds = shaped.font.glyphToJson(g.gid);
      if (rawCmds.length === 0) continue;

      const mapped = transformCommands(rawCmds, (px, py) => {
        // Local coords relative to cluster midpoint on baseline
        const lx = g.relX - grp.advanceMm / 2 + px * shaped.scale;
        const ly = -(g.yOff + py * shaped.scale); // SVG Y down
        const wx = anchorPx + lx * cosT - ly * sinT;
        const wy = anchorPy + lx * sinT + ly * cosT;
        return [wx, wy];
      });
      allCmds.push(...mapped);
    }
  }

  if (allCmds.length === 0) return [];
  return [
    {
      commands: allCmds,
      d: commandsToSvgD(allCmds),
      fill: inkHex,
    },
  ];
}

/** Outlines small helper labels inside Date Box / Signature Line / Write-in Line shapes. */
export async function outlineShapeLabel(
  text: string,
  x: number,
  y: number,
  fontSizeMm: number,
  align: "left" | "center",
  inkHex: string,
  rotCx: number,
  rotCy: number,
  rotDeg: number
): Promise<VectorOutlineShape[]> {
  if (!text.trim()) return [];
  const shaped = await shapeSingleLine(
    text,
    "inter",
    600,
    false,
    fontSizeMm,
    0.08
  );

  const startX = align === "center" ? x - shaped.totalAdvanceMm / 2 : x;
  const baselineY = y + shaped.baselineShiftMm * 0.4;
  let cursorX = startX;
  const cmds: PathCmd[] = [];

  for (let i = 0; i < shaped.infos.length; i++) {
    const info = shaped.infos[i];
    const pos = shaped.positions[i];
    const gx = cursorX + pos.xOffset * shaped.scale;
    const gy = baselineY - pos.yOffset * shaped.scale;
    const raw = shaped.font.glyphToJson(info.codepoint);
    if (raw.length > 0) {
      cmds.push(
        ...transformCommands(raw, (px, py) =>
          rotatePointAround(
            gx + px * shaped.scale,
            gy - py * shaped.scale,
            rotCx,
            rotCy,
            rotDeg
          )
        )
      );
    }
    cursorX += pos.xAdvance * shaped.scale;
  }

  if (cmds.length === 0) return [];
  return [{ commands: cmds, d: commandsToSvgD(cmds), fill: inkHex }];
}
