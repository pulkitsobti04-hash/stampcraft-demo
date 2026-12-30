import type { jsPDF as JsPdfInstance } from "jspdf";
import { INK_COLORS } from "@/lib/stampTypes";
import { getStampUniverseForDesign } from "@/lib/stampUniverses";
import { parseAndValidateDesignJson } from "@/lib/security/designSchema";
import { sanitizeImageDataUrl } from "@/lib/security/uploadSecurity";
import { getIconById } from "./elements";
import { getDefaultBandValue } from "./stampDefaults";
import {
  BorderEditorObject,
  EditorDocument,
  IconEditorObject,
  ImageEditorObject,
  LineEditorObject,
  PT_TO_MM,
  QrEditorObject,
  ShapeEditorObject,
  TextEditorObject,
} from "./types";
import {
  PathCmd,
  commandsToSvgD,
  outlineCurvedTextObject,
  outlineShapeLabel,
  outlineTextObject,
} from "./vectorOutline";

export interface ExportOptions {
  dpi: 300 | 600 | 1200;
  transparent: boolean;
  mirrored: boolean;
}

interface VectorPrimitive {
  kind: "path" | "image";
  commands?: PathCmd[];
  d?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: number[];
  strokeLinecap?: "butt" | "round";
  strokeLinejoin?: "miter" | "round";
  // Only populated for genuine user-uploaded photo/logo objects
  imageHref?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  flipX?: boolean;
  flipY?: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rotatePt(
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

function mirrorCommandsX(cmds: PathCmd[], docW: number): PathCmd[] {
  return cmds.map((c) => {
    if (c.op === "Z") return c;
    const vals = [...c.vals];
    for (let i = 0; i < vals.length; i += 2) {
      vals[i] = docW - vals[i];
    }
    return { op: c.op, vals };
  });
}

function ellipseToCommands(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotCx = cx,
  rotCy = cy,
  rotDeg = 0
): PathCmd[] {
  const k = 0.5522847498;
  const ox = rx * k;
  const oy = ry * k;
  const p = (x: number, y: number) => rotatePt(x, y, rotCx, rotCy, rotDeg);
  const [p0x, p0y] = p(cx + rx, cy);
  const [c1x, c1y] = p(cx + rx, cy + oy);
  const [c2x, c2y] = p(cx + ox, cy + ry);
  const [p1x, p1y] = p(cx, cy + ry);
  const [c3x, c3y] = p(cx - ox, cy + ry);
  const [c4x, c4y] = p(cx - rx, cy + oy);
  const [p2x, p2y] = p(cx - rx, cy);
  const [c5x, c5y] = p(cx - rx, cy - oy);
  const [c6x, c6y] = p(cx - ox, cy - ry);
  const [p3x, p3y] = p(cx, cy - ry);
  const [c7x, c7y] = p(cx + ox, cy - ry);
  const [c8x, c8y] = p(cx + rx, cy - oy);

  return [
    { op: "M", vals: [p0x, p0y] },
    { op: "C", vals: [c1x, c1y, c2x, c2y, p1x, p1y] },
    { op: "C", vals: [c3x, c3y, c4x, c4y, p2x, p2y] },
    { op: "C", vals: [c5x, c5y, c6x, c6y, p3x, p3y] },
    { op: "C", vals: [c7x, c7y, c8x, c8y, p0x, p0y] },
    { op: "Z", vals: [] },
  ];
}

function roundedRectToCommands(
  x: number,
  y: number,
  w: number,
  h: number,
  rxRaw: number,
  rotCx = x + w / 2,
  rotCy = y + h / 2,
  rotDeg = 0
): PathCmd[] {
  const r = Math.max(0, Math.min(rxRaw, w / 2, h / 2));
  const p = (px: number, py: number) => rotatePt(px, py, rotCx, rotCy, rotDeg);
  if (r < 0.05) {
    const a = p(x, y);
    const b = p(x + w, y);
    const c = p(x + w, y + h);
    const d = p(x, y + h);
    return [
      { op: "M", vals: [a[0], a[1]] },
      { op: "L", vals: [b[0], b[1]] },
      { op: "L", vals: [c[0], c[1]] },
      { op: "L", vals: [d[0], d[1]] },
      { op: "Z", vals: [] },
    ];
  }
  const k = 0.5522847498 * r;
  const cmds: PathCmd[] = [];
  const pushM = (px: number, py: number) => {
    const [tx, ty] = p(px, py);
    cmds.push({ op: "M", vals: [tx, ty] });
  };
  const pushL = (px: number, py: number) => {
    const [tx, ty] = p(px, py);
    cmds.push({ op: "L", vals: [tx, ty] });
  };
  const pushC = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number
  ) => {
    const [t1x, t1y] = p(x1, y1);
    const [t2x, t2y] = p(x2, y2);
    const [t3x, t3y] = p(x3, y3);
    cmds.push({ op: "C", vals: [t1x, t1y, t2x, t2y, t3x, t3y] });
  };

  pushM(x + r, y);
  pushL(x + w - r, y);
  pushC(x + w - r + k, y, x + w, y + r - k, x + w, y + r);
  pushL(x + w, y + h - r);
  pushC(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h);
  pushL(x + r, y + h);
  pushC(x + r - k, y + h, x, y + h - r + k, x, y + h - r);
  pushL(x, y + r);
  pushC(x, y + r - k, x + r - k, y, x + r, y);
  cmds.push({ op: "Z", vals: [] });
  return cmds;
}

function buildScallopedCommands(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  bumps: number,
  depth: number
): PathCmd[] {
  const cmds: PathCmd[] = [];
  const total = bumps * 8;
  for (let i = 0; i <= total; i++) {
    const a = (i / total) * Math.PI * 2;
    const wave = Math.sin(a * bumps) * depth;
    const px = cx + (rx + wave) * Math.cos(a);
    const py = cy + (ry + wave) * Math.sin(a);
    cmds.push({ op: i === 0 ? "M" : "L", vals: [px, py] });
  }
  cmds.push({ op: "Z", vals: [] });
  return cmds;
}

function buildRectScallopedCommands(
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  depth: number
): PathCmd[] {
  const cmds: PathCmd[] = [{ op: "M", vals: [x, y] }];
  const nx = Math.max(4, Math.round(w / step));
  const ny = Math.max(2, Math.round(h / step));
  const dx = w / nx;
  const dy = h / ny;
  for (let i = 0; i < nx; i++) {
    cmds.push({
      op: "Q",
      vals: [x + (i + 0.5) * dx, y - depth, x + (i + 1) * dx, y],
    });
  }
  for (let i = 0; i < ny; i++) {
    cmds.push({
      op: "Q",
      vals: [x + w + depth, y + (i + 0.5) * dy, x + w, y + (i + 1) * dy],
    });
  }
  for (let i = nx - 1; i >= 0; i--) {
    cmds.push({
      op: "Q",
      vals: [x + (i + 0.5) * dx, y + h + depth, x + i * dx, y + h],
    });
  }
  for (let i = ny - 1; i >= 0; i--) {
    cmds.push({
      op: "Q",
      vals: [x - depth, y + (i + 0.5) * dy, x, y + i * dy],
    });
  }
  cmds.push({ op: "Z", vals: [] });
  return cmds;
}

/** Parses standard SVG path `d` strings (M/m, L/l, H/h, V/v, Q/q, C/c, A/a, Z/z) into absolute PathCmd[]. */
function parseSvgPathToAbsoluteCommands(
  d: string,
  mapPt: (x: number, y: number) => [number, number]
): PathCmd[] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return [];
  const out: PathCmd[] = [];
  let idx = 0;
  let cmd = "";
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;

  const nextNum = () => Number(tokens[idx++]);
  const isNum = () => idx < tokens.length && !/^[a-zA-Z]$/.test(tokens[idx]);

  while (idx < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[idx])) {
      cmd = tokens[idx++];
    }
    if (cmd === "Z" || cmd === "z") {
      out.push({ op: "Z", vals: [] });
      cx = sx;
      cy = sy;
      continue;
    }

    if (cmd === "M" || cmd === "m") {
      let first = true;
      while (isNum()) {
        const x = nextNum() + (cmd === "m" ? cx : 0);
        const y = nextNum() + (cmd === "m" ? cy : 0);
        cx = x;
        cy = y;
        if (first) {
          sx = x;
          sy = y;
          const [mx, my] = mapPt(x, y);
          out.push({ op: "M", vals: [mx, my] });
          first = false;
        } else {
          const [lx, ly] = mapPt(x, y);
          out.push({ op: "L", vals: [lx, ly] });
        }
      }
    } else if (cmd === "L" || cmd === "l") {
      while (isNum()) {
        const x = nextNum() + (cmd === "l" ? cx : 0);
        const y = nextNum() + (cmd === "l" ? cy : 0);
        cx = x;
        cy = y;
        const [lx, ly] = mapPt(x, y);
        out.push({ op: "L", vals: [lx, ly] });
      }
    } else if (cmd === "H" || cmd === "h") {
      while (isNum()) {
        const x = nextNum() + (cmd === "h" ? cx : 0);
        cx = x;
        const [lx, ly] = mapPt(cx, cy);
        out.push({ op: "L", vals: [lx, ly] });
      }
    } else if (cmd === "V" || cmd === "v") {
      while (isNum()) {
        const y = nextNum() + (cmd === "v" ? cy : 0);
        cy = y;
        const [lx, ly] = mapPt(cx, cy);
        out.push({ op: "L", vals: [lx, ly] });
      }
    } else if (cmd === "Q" || cmd === "q") {
      while (isNum()) {
        const x1 = nextNum() + (cmd === "q" ? cx : 0);
        const y1 = nextNum() + (cmd === "q" ? cy : 0);
        const x = nextNum() + (cmd === "q" ? cx : 0);
        const y = nextNum() + (cmd === "q" ? cy : 0);
        cx = x;
        cy = y;
        const [p1x, p1y] = mapPt(x1, y1);
        const [px, py] = mapPt(x, y);
        out.push({ op: "Q", vals: [p1x, p1y, px, py] });
      }
    } else if (cmd === "C" || cmd === "c") {
      while (isNum()) {
        const x1 = nextNum() + (cmd === "c" ? cx : 0);
        const y1 = nextNum() + (cmd === "c" ? cy : 0);
        const x2 = nextNum() + (cmd === "c" ? cx : 0);
        const y2 = nextNum() + (cmd === "c" ? cy : 0);
        const x = nextNum() + (cmd === "c" ? cx : 0);
        const y = nextNum() + (cmd === "c" ? cy : 0);
        cx = x;
        cy = y;
        const [p1x, p1y] = mapPt(x1, y1);
        const [p2x, p2y] = mapPt(x2, y2);
        const [px, py] = mapPt(x, y);
        out.push({ op: "C", vals: [p1x, p1y, p2x, p2y, px, py] });
      }
    } else if (cmd === "S" || cmd === "s") {
      while (isNum()) {
        const x2 = nextNum() + (cmd === "s" ? cx : 0);
        const y2 = nextNum() + (cmd === "s" ? cy : 0);
        const x = nextNum() + (cmd === "s" ? cx : 0);
        const y = nextNum() + (cmd === "s" ? cy : 0);
        const [p1x, p1y] = mapPt(cx, cy);
        const [p2x, p2y] = mapPt(x2, y2);
        const [px, py] = mapPt(x, y);
        cx = x;
        cy = y;
        out.push({ op: "C", vals: [p1x, p1y, p2x, p2y, px, py] });
      }
    } else if (cmd === "A" || cmd === "a") {
      while (isNum()) {
        const rx = Math.abs(nextNum());
        const ry = Math.abs(nextNum());
        const xAxisRot = (nextNum() * Math.PI) / 180;
        const largeArc = nextNum() !== 0;
        const sweep = nextNum() !== 0;
        const x = nextNum() + (cmd === "a" ? cx : 0);
        const y = nextNum() + (cmd === "a" ? cy : 0);

        // Approximate SVG elliptical arc into smooth polyline segments for universal SVG & PDF accuracy
        const dx2 = (cx - x) / 2;
        const dy2 = (cy - y) / 2;
        const cosA = Math.cos(xAxisRot);
        const sinA = Math.sin(xAxisRot);
        const x1p = cosA * dx2 + sinA * dy2;
        const y1p = -sinA * dx2 + cosA * dy2;

        if (rx > 0.001 && ry > 0.001) {
          let rxAdj = rx;
          let ryAdj = ry;
          const lam = (x1p * x1p) / (rxAdj * rxAdj) + (y1p * y1p) / (ryAdj * ryAdj);
          if (lam > 1) {
            const s = Math.sqrt(lam);
            rxAdj *= s;
            ryAdj *= s;
          }
          const num = Math.max(
            0,
            rxAdj * rxAdj * ryAdj * ryAdj -
              rxAdj * rxAdj * y1p * y1p -
              ryAdj * ryAdj * x1p * x1p
          );
          const den =
            rxAdj * rxAdj * y1p * y1p + ryAdj * ryAdj * x1p * x1p || 1;
          const factor = (largeArc === sweep ? -1 : 1) * Math.sqrt(num / den);
          const cxp = (factor * rxAdj * y1p) / ryAdj;
          const cyp = (-factor * ryAdj * x1p) / rxAdj;
          const acx = cosA * cxp - sinA * cyp + (cx + x) / 2;
          const acy = sinA * cxp + cosA * cyp + (cy + y) / 2;

          const startAng = Math.atan2((y1p - cyp) / ryAdj, (x1p - cxp) / rxAdj);
          let deltaAng =
            Math.atan2((-y1p - cyp) / ryAdj, (-x1p - cxp) / rxAdj) - startAng;
          if (!sweep && deltaAng > 0) deltaAng -= Math.PI * 2;
          if (sweep && deltaAng < 0) deltaAng += Math.PI * 2;

          const steps = Math.max(8, Math.ceil((Math.abs(deltaAng) / Math.PI) * 16));
          for (let s = 1; s <= steps; s++) {
            const ang = startAng + (deltaAng * s) / steps;
            const ex = rxAdj * Math.cos(ang);
            const ey = ryAdj * Math.sin(ang);
            const px = acx + cosA * ex - sinA * ey;
            const py = acy + sinA * ex + cosA * ey;
            const [tx, ty] = mapPt(px, py);
            out.push({ op: "L", vals: [tx, ty] });
          }
        } else {
          const [tx, ty] = mapPt(x, y);
          out.push({ op: "L", vals: [tx, ty] });
        }
        cx = x;
        cy = y;
      }
    } else {
      break;
    }
  }
  return out;
}

function buildBorderPrimitives(
  border: BorderEditorObject,
  doc: EditorDocument,
  inkHex: string
): VectorPrimitive[] {
  if (border.frameStyle === "none") return [];
  const sw = Math.max(0.2, border.strokeMm);
  const gap = Math.max(0.3, border.gapMm);
  const inset = Math.max(0.4, border.insetMm);
  const cx = doc.widthMm / 2;
  const cy = doc.heightMm / 2;
  const isRound = doc.shape === "round";
  const isOval = doc.shape === "oval";
  const rx = Math.max(0, Math.min(border.cornerRadiusMm, 12));

  const makeRing = (
    pad: number,
    strokeW: number,
    dash?: number[],
    linecap?: "butt" | "round"
  ): VectorPrimitive => {
    const cmds = isRound
      ? ellipseToCommands(cx, cy, Math.max(3, doc.widthMm / 2 - pad), Math.max(3, doc.widthMm / 2 - pad))
      : isOval
        ? ellipseToCommands(cx, cy, Math.max(3, doc.widthMm / 2 - pad), Math.max(3, doc.heightMm / 2 - pad))
        : roundedRectToCommands(
            pad,
            pad,
            Math.max(4, doc.widthMm - pad * 2),
            Math.max(4, doc.heightMm - pad * 2),
            Math.max(0, rx - (pad - inset))
          );
    return {
      kind: "path",
      commands: cmds,
      d: commandsToSvgD(cmds),
      fill: "none",
      stroke: inkHex,
      strokeWidth: strokeW,
      strokeDasharray: dash,
      strokeLinecap: linecap,
    };
  };

  switch (border.frameStyle) {
    case "single":
      return [makeRing(inset, sw)];
    case "double":
      return [
        makeRing(inset, sw),
        makeRing(inset + sw + gap, Math.max(0.25, sw * 0.65)),
      ];
    case "thick-thin":
      return [
        makeRing(inset + sw * 0.25, sw * 1.45),
        makeRing(inset + sw * 1.45 + gap, Math.max(0.25, sw * 0.5)),
      ];
    case "dashed":
      return [makeRing(inset, sw, [sw * 3.2, sw * 2.1])];
    case "dotted":
      return [makeRing(inset, sw, [0.1, sw * 2.4], "round")];
    case "perforated":
      return [
        makeRing(inset, Math.max(0.25, sw * 0.7), [1.1, 1.3], "round"),
        makeRing(inset + sw + gap * 0.8, Math.max(0.25, sw * 0.5)),
      ];
    case "rope":
      return [
        makeRing(inset, sw * 1.15, [sw * 2.4, sw * 1.2], "round"),
        makeRing(inset + sw * 0.75, sw * 0.55, [sw * 1.4, sw * 1.6]),
      ];
    case "scalloped": {
      const outerPad = inset + sw * 0.5 + 0.55;
      const cmds =
        isRound || isOval
          ? buildScallopedCommands(
              cx,
              cy,
              Math.max(4, doc.widthMm / 2 - outerPad),
              Math.max(4, doc.heightMm / 2 - outerPad),
              isRound ? 28 : 26,
              0.48
            )
          : buildRectScallopedCommands(
              outerPad,
              outerPad,
              Math.max(4, doc.widthMm - outerPad * 2),
              Math.max(4, doc.heightMm - outerPad * 2),
              3.2,
              0.48
            );
      const out: VectorPrimitive[] = [
        {
          kind: "path",
          commands: cmds,
          d: commandsToSvgD(cmds),
          fill: "none",
          stroke: inkHex,
          strokeWidth: sw,
          strokeLinejoin: "round",
        },
      ];
      const innerPad = outerPad + 0.55 + gap;
      if (
        gap >= 0.3 &&
        doc.widthMm - innerPad * 2 > 8 &&
        doc.heightMm - innerPad * 2 > 8
      ) {
        out.push(makeRing(innerPad, Math.max(0.28, sw * 0.55)));
      }
      return out;
    }
    default:
      return [makeRing(inset, sw)];
  }
}

function buildLinePrimitives(
  l: LineEditorObject,
  inkHex: string
): VectorPrimitive[] {
  const cy = l.y + l.height / 2;
  const cx = l.x + l.width / 2;
  const sw = Math.max(0.12, l.strokeMm);
  const rot = l.rotation || 0;
  const p = (x: number, y: number) => rotatePt(x, y, cx, cy, rot);

  if (l.lineStyle === "double") {
    const a1 = p(l.x, cy - sw * 0.9);
    const a2 = p(l.x + l.width, cy - sw * 0.9);
    const b1 = p(l.x, cy + sw * 0.9);
    const b2 = p(l.x + l.width, cy + sw * 0.9);
    const c1: PathCmd[] = [
      { op: "M", vals: [a1[0], a1[1]] },
      { op: "L", vals: [a2[0], a2[1]] },
    ];
    const c2: PathCmd[] = [
      { op: "M", vals: [b1[0], b1[1]] },
      { op: "L", vals: [b2[0], b2[1]] },
    ];
    return [
      { kind: "path", commands: c1, d: commandsToSvgD(c1), fill: "none", stroke: inkHex, strokeWidth: sw },
      { kind: "path", commands: c2, d: commandsToSvgD(c2), fill: "none", stroke: inkHex, strokeWidth: sw * 0.65 },
    ];
  }

  if (l.lineStyle === "wavy") {
    const amp = Math.max(0.4, Math.min(1.4, l.height * 0.35));
    const waves = Math.max(3, Math.round(l.width / 3));
    const seg = l.width / waves;
    const s0 = p(l.x, cy);
    const cmds: PathCmd[] = [{ op: "M", vals: [s0[0], s0[1]] }];
    for (let i = 0; i < waves; i++) {
      const q1 = p(l.x + (i + 0.25) * seg, cy - amp);
      const e1 = p(l.x + (i + 0.5) * seg, cy);
      const q2 = p(l.x + (i + 0.75) * seg, cy + amp);
      const e2 = p(l.x + (i + 1) * seg, cy);
      cmds.push({ op: "Q", vals: [q1[0], q1[1], e1[0], e1[1]] });
      cmds.push({ op: "Q", vals: [q2[0], q2[1], e2[0], e2[1]] });
    }
    return [
      {
        kind: "path",
        commands: cmds,
        d: commandsToSvgD(cmds),
        fill: "none",
        stroke: inkHex,
        strokeWidth: sw,
        strokeLinecap: "round",
      },
    ];
  }

  const s1 = p(l.x, cy);
  const s2 = p(l.x + l.width, cy);
  const cmds: PathCmd[] = [
    { op: "M", vals: [s1[0], s1[1]] },
    { op: "L", vals: [s2[0], s2[1]] },
  ];
  const dash =
    l.lineStyle === "dashed"
      ? [sw * 3, sw * 2]
      : l.lineStyle === "dotted"
        ? [0.05, sw * 2.4]
        : undefined;
  return [
    {
      kind: "path",
      commands: cmds,
      d: commandsToSvgD(cmds),
      fill: "none",
      stroke: inkHex,
      strokeWidth: sw,
      strokeDasharray: dash,
      strokeLinecap: l.lineStyle === "dotted" ? "round" : "butt",
    },
  ];
}

async function buildShapePrimitives(
  s: ShapeEditorObject,
  inkHex: string
): Promise<VectorPrimitive[]> {
  const { x, y, width: w, height: h, strokeMm: sw, filled } = s;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rot = s.rotation || 0;
  const fillVal = filled ? inkHex : "none";
  const p = (px: number, py: number) => rotatePt(px, py, cx, cy, rot);

  if (s.shapeKind === "rectangle" || s.shapeKind === "rounded-rectangle") {
    const r =
      s.shapeKind === "rounded-rectangle"
        ? Math.min(w / 2, h / 2, Math.max(0.8, s.cornerRadiusMm))
        : 0;
    const cmds = roundedRectToCommands(x, y, w, h, r, cx, cy, rot);
    return [
      { kind: "path", commands: cmds, d: commandsToSvgD(cmds), fill: fillVal, stroke: inkHex, strokeWidth: sw },
    ];
  }
  if (s.shapeKind === "circle") {
    const r = Math.min(w, h) / 2;
    const cmds = ellipseToCommands(cx, cy, r, r, cx, cy, rot);
    return [
      { kind: "path", commands: cmds, d: commandsToSvgD(cmds), fill: fillVal, stroke: inkHex, strokeWidth: sw },
    ];
  }
  if (s.shapeKind === "oval") {
    const cmds = ellipseToCommands(cx, cy, w / 2, h / 2, cx, cy, rot);
    return [
      { kind: "path", commands: cmds, d: commandsToSvgD(cmds), fill: fillVal, stroke: inkHex, strokeWidth: sw },
    ];
  }
  if (s.shapeKind === "star") {
    const rx = w / 2;
    const ry = h / 2;
    const cmds: PathCmd[] = [];
    for (let i = 0; i < 10; i++) {
      const rFactor = i % 2 === 0 ? 1 : 0.42;
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const [px, py] = p(cx + rx * rFactor * Math.cos(angle), cy + ry * rFactor * Math.sin(angle));
      cmds.push({ op: i === 0 ? "M" : "L", vals: [px, py] });
    }
    cmds.push({ op: "Z", vals: [] });
    return [
      { kind: "path", commands: cmds, d: commandsToSvgD(cmds), fill: fillVal, stroke: inkHex, strokeWidth: sw, strokeLinejoin: "round" },
    ];
  }
  if (s.shapeKind === "shield") {
    const pts: PathCmd[] = [
      { op: "M", vals: p(cx, y) },
      { op: "L", vals: p(x + w, y + h * 0.18) },
      { op: "L", vals: p(x + w, y + h * 0.56) },
      { op: "Q", vals: [...p(x + w, y + h * 0.85), ...p(cx, y + h)] },
      { op: "Q", vals: [...p(x, y + h * 0.85), ...p(x, y + h * 0.56)] },
      { op: "L", vals: p(x, y + h * 0.18) },
      { op: "Z", vals: [] },
    ];
    return [
      { kind: "path", commands: pts, d: commandsToSvgD(pts), fill: fillVal, stroke: inkHex, strokeWidth: sw, strokeLinejoin: "round" },
    ];
  }
  if (s.shapeKind === "ribbon") {
    const notch = Math.min(w * 0.12, h * 0.45);
    const pts: PathCmd[] = [
      { op: "M", vals: p(x, y) },
      { op: "L", vals: p(x + w, y) },
      { op: "L", vals: p(x + w - notch, cy) },
      { op: "L", vals: p(x + w, y + h) },
      { op: "L", vals: p(x, y + h) },
      { op: "L", vals: p(x + notch, cy) },
      { op: "Z", vals: [] },
    ];
    return [
      { kind: "path", commands: pts, d: commandsToSvgD(pts), fill: fillVal, stroke: inkHex, strokeWidth: sw, strokeLinejoin: "round" },
    ];
  }

  // Date box, signature line, write-line — outline their labels via HarfBuzz too!
  const out: VectorPrimitive[] = [];
  if (s.shapeKind === "date-box") {
    const boxCmds = roundedRectToCommands(x, y, w, h, 0.8, cx, cy, rot);
    const div1 = p(x + w * 0.34, y);
    const div2 = p(x + w * 0.34, y + h);
    const divCmds: PathCmd[] = [
      { op: "M", vals: [div1[0], div1[1]] },
      { op: "L", vals: [div2[0], div2[1]] },
    ];
    out.push(
      { kind: "path", commands: boxCmds, d: commandsToSvgD(boxCmds), fill: "none", stroke: inkHex, strokeWidth: sw },
      { kind: "path", commands: divCmds, d: commandsToSvgD(divCmds), fill: "none", stroke: inkHex, strokeWidth: sw * 0.8 }
    );
    const lblShapes = await outlineShapeLabel(
      s.label || "DATE",
      x + w * 0.17,
      cy,
      Math.max(2.1, Math.min(3.0, h * 0.36)),
      "center",
      inkHex,
      cx,
      cy,
      rot
    );
    lblShapes.forEach((ls) =>
      out.push({ kind: "path", commands: ls.commands, d: ls.d, fill: ls.fill })
    );
    return out;
  }

  if (s.shapeKind === "signature-line") {
    const a = p(x, y + h * 0.52);
    const b = p(x + w, y + h * 0.52);
    const lineCmds: PathCmd[] = [
      { op: "M", vals: [a[0], a[1]] },
      { op: "L", vals: [b[0], b[1]] },
    ];
    out.push({
      kind: "path",
      commands: lineCmds,
      d: commandsToSvgD(lineCmds),
      fill: "none",
      stroke: inkHex,
      strokeWidth: sw,
      strokeDasharray: [1.1, 0.8],
    });
    const lblShapes = await outlineShapeLabel(
      s.label || "Authorized Signatory",
      cx,
      y + h * 0.84,
      Math.max(2.0, Math.min(2.8, h * 0.32)),
      "center",
      inkHex,
      cx,
      cy,
      rot
    );
    lblShapes.forEach((ls) =>
      out.push({ kind: "path", commands: ls.commands, d: ls.d, fill: ls.fill })
    );
    return out;
  }

  // write-line
  const a = p(x + (s.label ? Math.min(w * 0.32, 12) : 0), y + h * 0.72);
  const b = p(x + w, y + h * 0.72);
  const lineCmds: PathCmd[] = [
    { op: "M", vals: [a[0], a[1]] },
    { op: "L", vals: [b[0], b[1]] },
  ];
  out.push({
    kind: "path",
    commands: lineCmds,
    d: commandsToSvgD(lineCmds),
    fill: "none",
    stroke: inkHex,
    strokeWidth: sw,
  });
  if (s.label) {
    const lblShapes = await outlineShapeLabel(
      s.label,
      x,
      y + h * 0.65,
      Math.max(2.1, Math.min(3.0, h * 0.45)),
      "left",
      inkHex,
      cx,
      cy,
      rot
    );
    lblShapes.forEach((ls) =>
      out.push({ kind: "path", commands: ls.commands, d: ls.d, fill: ls.fill })
    );
  }
  return out;
}

function buildIconPrimitives(
  ico: IconEditorObject,
  inkHex: string
): VectorPrimitive[] {
  const def = getIconById(ico.iconId);
  const sx = (ico.width / 24) * (ico.flipX ? -1 : 1);
  const sy = (ico.height / 24) * (ico.flipY ? -1 : 1);
  const tx = ico.flipX ? ico.x + ico.width : ico.x;
  const ty = ico.flipY ? ico.y + ico.height : ico.y;
  const cx = ico.x + ico.width / 2;
  const cy = ico.y + ico.height / 2;
  const rot = ico.rotation || 0;
  const avgScale = (Math.abs(sx) + Math.abs(sy)) / 2;

  return def.paths.map((p) => {
    const cmds = parseSvgPathToAbsoluteCommands(p.d, (ix, iy) =>
      rotatePt(tx + ix * sx, ty + iy * sy, cx, cy, rot)
    );
    return {
      kind: "path",
      commands: cmds,
      d: commandsToSvgD(cmds),
      fill: p.fill ? inkHex : "none",
      stroke: p.fill ? "none" : inkHex,
      strokeWidth: p.fill ? 0 : (p.strokeWidth ?? 2) * avgScale,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    };
  });
}

async function buildQrPrimitives(
  obj: QrEditorObject,
  inkHex: string
): Promise<VectorPrimitive[]> {
  const qrMod = await import("qrcode");
  const QRCode = qrMod.default ?? qrMod;
  const qr = QRCode.create(obj.value || "https://stampcraft-demo.example", {
    errorCorrectionLevel: obj.errorCorrection,
  });
  const count = qr.modules.size;
  const quiet = 1;
  const total = count + quiet * 2;
  const cellW = obj.width / total;
  const cellH = obj.height / total;
  const cx = obj.x + obj.width / 2;
  const cy = obj.y + obj.height / 2;
  const rot = obj.rotation || 0;
  const p = (x: number, y: number) => rotatePt(x, y, cx, cy, rot);

  const cmds: PathCmd[] = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.modules.get(row, col)) {
        const mx = obj.x + (col + quiet) * cellW;
        const my = obj.y + (row + quiet) * cellH;
        const mw = cellW + 0.015;
        const mh = cellH + 0.015;
        const p0 = p(mx, my);
        const p1 = p(mx + mw, my);
        const p2 = p(mx + mw, my + mh);
        const p3 = p(mx, my + mh);
        cmds.push(
          { op: "M", vals: [p0[0], p0[1]] },
          { op: "L", vals: [p1[0], p1[1]] },
          { op: "L", vals: [p2[0], p2[1]] },
          { op: "L", vals: [p3[0], p3[1]] },
          { op: "Z", vals: [] }
        );
      }
    }
  }
  return [
    {
      kind: "path",
      commands: cmds,
      d: commandsToSvgD(cmds),
      fill: inkHex,
    },
  ];
}

/**
 * Compiles the entire EditorDocument into pure vector primitives using HarfBuzz
 * for every text and curved-text object. NEVER silently falls back to browser fonts
 * or embeds a PNG for text/vector designs!
 */
async function compileDocumentToVectorPrimitives(
  doc: EditorDocument,
  mirrored: boolean,
  bandTextOverride?: string
): Promise<VectorPrimitive[]> {
  const universe = getStampUniverseForDesign(doc);
  const isEmbosser = Boolean(universe.isInkless || doc.stampType === "embosser");
  const inkHex = isEmbosser ? "#7b6c52" : INK_COLORS[doc.inkColor].hex;
  const sorted = [...doc.objects]
    .filter((o) => !o.hidden)
    .sort((a, b) => a.zIndex - b.zIndex);

  const primitives: VectorPrimitive[] = [];

  // Outline live date / 6-digit number band text as pure vector ink (NEVER export yellow guide box)
  if (universe.reservedZone) {
    const z = universe.reservedZone;
    const bandValue =
      bandTextOverride?.trim() || getDefaultBandValue(z.kind);
    const fontSizeMm = Math.min(3.3, z.heightMm * 0.54);
    const bandTextObj: TextEditorObject = {
      id: "band-export",
      name: z.label,
      type: "text",
      x: (doc.widthMm - z.widthMm) / 2,
      y: (doc.heightMm - z.heightMm) / 2,
      width: z.widthMm,
      height: z.heightMm,
      rotation: 0,
      zIndex: 0,
      locked: true,
      hidden: false,
      text: bandValue,
      fontId: "courier-prime",
      fontSizePt: Number((fontSizeMm / PT_TO_MM).toFixed(2)),
      fontWeight: 700,
      italic: false,
      underline: false,
      align: "center",
      letterSpacingMm: 0.32,
      lineHeight: 1.15,
      scaleX: 1,
      textCase: "uppercase",
      inverted: false,
    };
    const bandShapes = await outlineTextObject(bandTextObj, inkHex);
    bandShapes.forEach((s) =>
      primitives.push({
        kind: "path",
        commands: s.commands,
        d: s.d,
        fill: s.fill,
      })
    );
  }

  for (const obj of sorted) {
    if (obj.type === "border") {
      primitives.push(...buildBorderPrimitives(obj, doc, inkHex));
    } else if (obj.type === "text") {
      const shapes = await outlineTextObject(obj, inkHex);
      shapes.forEach((s) =>
        primitives.push({
          kind: "path",
          commands: s.commands,
          d: s.d,
          fill: s.fill,
        })
      );
    } else if (obj.type === "curved-text") {
      const shapes = await outlineCurvedTextObject(obj, inkHex);
      shapes.forEach((s) =>
        primitives.push({
          kind: "path",
          commands: s.commands,
          d: s.d,
          fill: s.fill,
        })
      );
    } else if (obj.type === "line") {
      primitives.push(...buildLinePrimitives(obj, inkHex));
    } else if (obj.type === "shape") {
      primitives.push(...(await buildShapePrimitives(obj, inkHex)));
    } else if (obj.type === "icon") {
      primitives.push(...buildIconPrimitives(obj, inkHex));
    } else if (obj.type === "qr") {
      primitives.push(...(await buildQrPrimitives(obj, inkHex)));
    } else if (obj.type === "image") {
      const img = obj as ImageEditorObject;
      primitives.push({
        kind: "image",
        imageHref: img.processedDataUrl ?? img.originalDataUrl,
        x: img.x,
        y: img.y,
        width: img.width,
        height: img.height,
        rotation: img.rotation,
        flipX: img.flipX,
        flipY: img.flipY,
      });
    }
  }

  if (!mirrored) return primitives;

  return primitives.map((prim) => {
    if (prim.kind === "path" && prim.commands) {
      const mirroredCmds = mirrorCommandsX(prim.commands, doc.widthMm);
      return {
        ...prim,
        commands: mirroredCmds,
        d: commandsToSvgD(mirroredCmds),
      };
    }
    if (prim.kind === "image" && prim.x !== undefined && prim.width !== undefined) {
      return {
        ...prim,
        x: doc.widthMm - prim.x - prim.width,
        flipX: !prim.flipX,
        rotation: -(prim.rotation ?? 0),
      };
    }
    return prim;
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Builds a 100% pure-vector SVG string with all text converted to HarfBuzz <path> outlines. */
export async function buildOutlinedSvgString(
  doc: EditorDocument,
  options: { mirrored: boolean; transparent: boolean; bandText?: string }
): Promise<{ svg: string; primitives: VectorPrimitive[] }> {
  const primitives = await compileDocumentToVectorPrimitives(
    doc,
    options.mirrored,
    options.bandText
  );

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.widthMm}mm" height="${doc.heightMm}mm" viewBox="0 0 ${doc.widthMm} ${doc.heightMm}">`,
    `<title>${escapeXml(doc.designName)} (${doc.widthMm}x${doc.heightMm}mm${options.mirrored ? " Mirrored" : ""})</title>`,
  ];

  if (!options.transparent) {
    parts.push(
      `<rect x="0" y="0" width="${doc.widthMm}" height="${doc.heightMm}" fill="#ffffff"/>`
    );
  }

  for (const prim of primitives) {
    if (prim.kind === "path" && prim.d) {
      const attrs = [
        `d="${prim.d}"`,
        `fill="${prim.fill ?? "none"}"`,
      ];
      if (prim.stroke && prim.stroke !== "none" && prim.strokeWidth) {
        attrs.push(`stroke="${prim.stroke}"`);
        attrs.push(`stroke-width="${Number(prim.strokeWidth.toFixed(3))}"`);
      }
      if (prim.strokeDasharray && prim.strokeDasharray.length > 0) {
        attrs.push(
          `stroke-dasharray="${prim.strokeDasharray.map((n) => Number(n.toFixed(2))).join(" ")}"`
        );
      }
      if (prim.strokeLinecap) {
        attrs.push(`stroke-linecap="${prim.strokeLinecap}"`);
      }
      if (prim.strokeLinejoin) {
        attrs.push(`stroke-linejoin="${prim.strokeLinejoin}"`);
      }
      parts.push(`<path ${attrs.join(" ")}/>`);
    } else if (
      prim.kind === "image" &&
      prim.imageHref &&
      prim.x !== undefined &&
      prim.y !== undefined &&
      prim.width !== undefined &&
      prim.height !== undefined
    ) {
      const safeHref = sanitizeImageDataUrl(prim.imageHref);
      if (safeHref) {
        const cx = prim.x + prim.width / 2;
        const cy = prim.y + prim.height / 2;
        const transforms: string[] = [];
        if (prim.rotation) transforms.push(`rotate(${prim.rotation} ${cx} ${cy})`);
        if (prim.flipX || prim.flipY) {
          transforms.push(
            `translate(${cx} ${cy}) scale(${prim.flipX ? -1 : 1} ${prim.flipY ? -1 : 1}) translate(${-cx} ${-cy})`
          );
        }
        const tfAttr =
          transforms.length > 0 ? ` transform="${transforms.join(" ")}"` : "";
        parts.push(
          `<image href="${escapeXml(safeHref)}" x="${prim.x}" y="${prim.y}" width="${prim.width}" height="${prim.height}" preserveAspectRatio="xMidYMid meet"${tfAttr}/>`
        );
      }
    }
  }

  parts.push("</svg>");
  return { svg: parts.join("\n"), primitives };
}

/**
 * Rasterizes the HarfBuzz-outlined vector SVG onto a calibrated physical-DPI canvas.
 * Because every glyph is already a true vector <path>, PNG exports NEVER fall back
 * to wrong system fonts and match the live canvas for every font & Hindi conjunct!
 */
export async function renderStampToCanvas(
  doc: EditorDocument,
  options: {
    dpi: 300 | 600 | 1200;
    transparent: boolean;
    mirrored: boolean;
    bandText?: string;
  }
): Promise<HTMLCanvasElement> {
  const { svg } = await buildOutlinedSvgString(doc, {
    mirrored: options.mirrored,
    transparent: options.transparent,
    bandText: options.bandText,
  });

  const pxW = Math.max(64, Math.round((doc.widthMm / 25.4) * options.dpi));
  const pxH = Math.max(64, Math.round((doc.heightMm / 25.4) * options.dpi));

  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = pxW;
        canvas.height = pxH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error("Canvas context unavailable"));
          return;
        }
        if (!options.transparent) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, pxW, pxH);
        }
        ctx.drawImage(img, 0, 0, pxW, pxH);
        URL.revokeObjectURL(url);
        resolve(canvas);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to rasterize outlined stamp SVG"));
    };
    img.src = url;
  });
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export async function exportStampPng(
  doc: EditorDocument,
  options: {
    dpi: 300 | 600 | 1200;
    transparent: boolean;
    mirrored: boolean;
    bandText?: string;
  }
): Promise<{ widthPx: number; heightPx: number }> {
  const canvas = await renderStampToCanvas(doc, options);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG encoding failed"))),
      "image/png"
    );
  });
  const suffix = `${options.dpi}dpi${options.mirrored ? "-mirrored" : ""}`;
  triggerDownload(
    blob,
    `stampcraft-${doc.shape}-${doc.widthMm}x${doc.heightMm}mm-${suffix}.png`
  );
  return { widthPx: canvas.width, heightPx: canvas.height };
}

/** Exports true vector SVG with all text outlined via HarfBuzz (<path> elements, zero <text>, zero fake <image>). */
export async function exportStampSvg(
  doc: EditorDocument,
  options: { mirrored: boolean; transparent: boolean; bandText?: string }
): Promise<{ pathCount: number }> {
  const { svg, primitives } = await buildOutlinedSvgString(doc, {
    mirrored: options.mirrored,
    transparent: options.transparent,
    bandText: options.bandText,
  });
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  triggerDownload(
    blob,
    `stampcraft-${doc.shape}-${doc.widthMm}x${doc.heightMm}mm-vector${options.mirrored ? "-mirrored" : ""}.svg`
  );
  return {
    pathCount: primitives.filter((p) => p.kind === "path").length,
  };
}

/** Draws an array of PathCmd directly as native 1:1 mm PDF vector paths in jsPDF. */
function drawCommandsToJsPdf(
  pdf: JsPdfInstance,
  cmds: PathCmd[],
  offsetX: number,
  offsetY: number,
  fill: string | undefined,
  stroke: string | undefined,
  strokeWidth: number | undefined,
  dash?: number[],
  linecap?: "butt" | "round",
  linejoin?: "miter" | "round"
) {
  const doFill = Boolean(fill && fill !== "none");
  const doStroke = Boolean(stroke && stroke !== "none" && strokeWidth && strokeWidth > 0);
  if (!doFill && !doStroke) return;

  if (doFill && fill) {
    const [r, g, b] = hexToRgb(fill);
    pdf.setFillColor(r, g, b);
  }
  if (doStroke && stroke && strokeWidth) {
    const [r, g, b] = hexToRgb(stroke);
    pdf.setDrawColor(r, g, b);
    pdf.setLineWidth(strokeWidth);
    pdf.setLineDashPattern(dash && dash.length > 0 ? dash : [], 0);
    pdf.setLineCap(linecap === "round" ? "round" : "butt");
    pdf.setLineJoin(linejoin === "round" ? "round" : "miter");
  }

  let curX = 0;
  let curY = 0;
  let subStartX = 0;
  let subStartY = 0;
  let hasSubpath = false;

  for (const c of cmds) {
    if (c.op === "M") {
      curX = offsetX + c.vals[0];
      curY = offsetY + c.vals[1];
      subStartX = curX;
      subStartY = curY;
      pdf.moveTo(curX, curY);
      hasSubpath = true;
    } else if (c.op === "L") {
      curX = offsetX + c.vals[0];
      curY = offsetY + c.vals[1];
      pdf.lineTo(curX, curY);
    } else if (c.op === "Q") {
      // Exact quadratic-to-cubic Bezier degree elevation for PDF native `c` operator
      const qx = offsetX + c.vals[0];
      const qy = offsetY + c.vals[1];
      const ex = offsetX + c.vals[2];
      const ey = offsetY + c.vals[3];
      const c1x = curX + (2 / 3) * (qx - curX);
      const c1y = curY + (2 / 3) * (qy - curY);
      const c2x = ex + (2 / 3) * (qx - ex);
      const c2y = ey + (2 / 3) * (qy - ey);
      pdf.curveTo(c1x, c1y, c2x, c2y, ex, ey);
      curX = ex;
      curY = ey;
    } else if (c.op === "C") {
      const c1x = offsetX + c.vals[0];
      const c1y = offsetY + c.vals[1];
      const c2x = offsetX + c.vals[2];
      const c2y = offsetY + c.vals[3];
      const ex = offsetX + c.vals[4];
      const ey = offsetY + c.vals[5];
      pdf.curveTo(c1x, c1y, c2x, c2y, ex, ey);
      curX = ex;
      curY = ey;
    } else if (c.op === "Z") {
      pdf.close();
      curX = subStartX;
      curY = subStartY;
    }
  }

  if (!hasSubpath) return;
  if (doFill && doStroke) {
    pdf.fillStroke();
  } else if (doFill) {
    pdf.fill();
  } else {
    pdf.stroke();
  }
}

/** Exports an exact physical 1:1 mm PURE VECTOR PDF (every glyph, border, QR & icon is a real PDF vector path). */
export async function exportStampPdf(
  doc: EditorDocument,
  options: { mirrored: boolean; bandText?: string }
): Promise<{ pathCount: number }> {
  const primitives = await compileDocumentToVectorPrimitives(
    doc,
    options.mirrored,
    options.bandText
  );

  const marginMm = 8;
  const pageW = doc.widthMm + marginMm * 2;
  const pageH = doc.heightMm + marginMm * 2 + 8;

  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({
    orientation: pageW >= pageH ? "landscape" : "portrait",
    unit: "mm",
    format: [pageW, pageH],
    compress: false,
  });

  // Render every primitive natively as PDF vector geometry at exact 1:1 mm scale
  let pathCount = 0;
  for (const prim of primitives) {
    if (prim.kind === "path" && prim.commands && prim.commands.length > 0) {
      drawCommandsToJsPdf(
        pdf,
        prim.commands,
        marginMm,
        marginMm,
        prim.fill,
        prim.stroke,
        prim.strokeWidth,
        prim.strokeDasharray,
        prim.strokeLinecap,
        prim.strokeLinejoin
      );
      pathCount++;
    } else if (
      prim.kind === "image" &&
      prim.imageHref &&
      prim.x !== undefined &&
      prim.y !== undefined &&
      prim.width !== undefined &&
      prim.height !== undefined
    ) {
      pdf.addImage(
        prim.imageHref,
        "PNG",
        marginMm + prim.x,
        marginMm + prim.y,
        prim.width,
        prim.height
      );
    }
  }

  // Precision hairline vector crop marks at exact physical stamp corners
  pdf.setLineDashPattern([], 0);
  pdf.setDrawColor(140, 140, 150);
  pdf.setLineWidth(0.15);
  const c = 3;
  const x0 = marginMm;
  const y0 = marginMm;
  const x1 = marginMm + doc.widthMm;
  const y1 = marginMm + doc.heightMm;
  pdf.line(x0 - c, y0, x0 - 1, y0);
  pdf.line(x0, y0 - c, x0, y0 - 1);
  pdf.line(x1 + 1, y0, x1 + c, y0);
  pdf.line(x1, y0 - c, x1, y0 - 1);
  pdf.line(x0 - c, y1, x0 - 1, y1);
  pdf.line(x0, y1 + 1, x0, y1 + c);
  pdf.line(x1 + 1, y1, x1 + c, y1);
  pdf.line(x1, y1 + 1, x1, y1 + c);

  // Physical spec footer
  pdf.setFontSize(6.5);
  pdf.setTextColor(90, 92, 106);
  pdf.text(
    `StampCraft Demo · ${doc.widthMm} x ${doc.heightMm} mm (${doc.shape})${options.mirrored ? " · MIRRORED FOR DIE" : ""}`,
    pageW / 2,
    pageH - 3,
    { align: "center" }
  );

  pdf.save(
    `stampcraft-${doc.shape}-${doc.widthMm}x${doc.heightMm}mm${options.mirrored ? "-mirrored" : ""}.pdf`
  );
  return { pathCount };
}

export function exportDesignJsonFile(doc: EditorDocument): void {
  const payload = JSON.stringify(doc, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  triggerDownload(
    blob,
    `${doc.designName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "stamp"}-${doc.widthMm}x${doc.heightMm}mm.stampcraft.json`
  );
}

export function parseDesignJsonFile(text: string): EditorDocument | null {
  const result = parseAndValidateDesignJson(text);
  return result.ok ? result.document : null;
}

export function parseDesignJsonFileDetailed(text: string) {
  return parseAndValidateDesignJson(text);
}
