import {
  MIN_CLEAR_PRINT_PT,
  STAMP_FONTS,
  SVG_UNITS_PER_MM,
  StampDesign,
  StampTextLine,
  ptToSvgUnits,
} from "./stampTypes";

export interface StampWarning {
  id: string;
  severity: "warning";
  lineId?: string;
  area: "line" | "size" | "logo";
  message: string;
}

export interface ComputedLogoBox {
  x: number;
  y: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export const VIEWBOX_PADDING = 20; // 2 mm breathing room around outer edge

export function getBorderInsetUnits(design: StampDesign): number {
  if (design.border === "double") return 24; // 2.4 mm inset for double border + inner breathing room
  if (design.border === "single") return 16; // 1.6 mm inset for single border
  return 10; // 1.0 mm safe margin from cut edge
}

export function computeLogoBox(design: StampDesign): ComputedLogoBox | null {
  if (!design.logo) return null;

  const w = design.widthMm * SVG_UNITS_PER_MM;
  const h = design.heightMm * SVG_UNITS_PER_MM;
  const inset = getBorderInsetUnits(design);
  const innerW = Math.max(40, w - inset * 2);
  const innerH = Math.max(40, h - inset * 2);
  const minInner = Math.min(innerW, innerH);

  const logoSize = Math.max(24, (minInner * design.logo.sizePercent) / 100);

  let cx = VIEWBOX_PADDING + w / 2;
  let cy = VIEWBOX_PADDING + h / 2;

  switch (design.logo.position) {
    case "left":
      cx = VIEWBOX_PADDING + inset + logoSize / 2 + 8;
      break;
    case "right":
      cx = VIEWBOX_PADDING + w - inset - logoSize / 2 - 8;
      break;
    case "top":
      cy = VIEWBOX_PADDING + inset + logoSize / 2 + 8;
      break;
    case "bottom":
      cy = VIEWBOX_PADDING + h - inset - logoSize / 2 - 8;
      break;
    case "center":
    default:
      break;
  }

  cx += (innerW * design.logo.offsetXPercent) / 100;
  cy += (innerH * design.logo.offsetYPercent) / 100;

  return {
    x: cx - logoSize / 2,
    y: cy - logoSize / 2,
    width: logoSize,
    height: logoSize,
    cx,
    cy,
  };
}

let measureCanvas: HTMLCanvasElement | null = null;

export function measureLineWidthUnits(line: StampTextLine): number {
  const fontSize = ptToSvgUnits(line.sizePt);
  const text = line.text.trim();
  if (!text) return 0;

  if (typeof document !== "undefined") {
    if (!measureCanvas) {
      measureCanvas = document.createElement("canvas");
    }
    const ctx = measureCanvas.getContext("2d");
    if (ctx) {
      const weight = line.bold ? "700" : "400";
      const family = STAMP_FONTS[line.font].cssFamily;
      ctx.font = `${weight} ${fontSize}px ${family}`;
      return ctx.measureText(text).width;
    }
  }

  // Deterministic fallback for SSR
  const charFactor =
    line.font === "heavy" ? 0.68 : line.font === "mono" ? 0.62 : 0.56;
  const boldBoost = line.bold ? 1.07 : 1;
  return text.length * fontSize * charFactor * boldBoost;
}

export function getTextAreaBounds(design: StampDesign): {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
} {
  const w = design.widthMm * SVG_UNITS_PER_MM;
  const h = design.heightMm * SVG_UNITS_PER_MM;
  const inset = getBorderInsetUnits(design);

  let left = VIEWBOX_PADDING + inset + 6;
  let right = VIEWBOX_PADDING + w - inset - 6;
  const top = VIEWBOX_PADDING + inset + 4;
  const bottom = VIEWBOX_PADDING + h - inset - 4;

  // On rectangular stamps with a side logo near default position, shift text area cleanly beside logo
  if (design.shape === "rectangle" && design.logo) {
    const logoBox = computeLogoBox(design);
    if (logoBox) {
      if (design.logo.position === "left" && Math.abs(design.logo.offsetXPercent) <= 10) {
        left = Math.max(left, logoBox.x + logoBox.width + 12);
      } else if (design.logo.position === "right" && Math.abs(design.logo.offsetXPercent) <= 10) {
        right = Math.min(right, logoBox.x - 12);
      }
    }
  }

  return {
    left,
    right,
    top,
    bottom,
    width: Math.max(20, right - left),
    height: Math.max(20, bottom - top),
  };
}

export function validateStampDesign(design: StampDesign): StampWarning[] {
  const warnings: StampWarning[] = [];
  const w = design.widthMm * SVG_UNITS_PER_MM;
  const h = design.heightMm * SVG_UNITS_PER_MM;
  const cx = VIEWBOX_PADDING + w / 2;
  const cy = VIEWBOX_PADDING + h / 2;
  const inset = getBorderInsetUnits(design);

  // 1. Small text print clarity check
  design.lines.forEach((line, idx) => {
    if (!line.text.trim()) return;
    if (line.sizePt < MIN_CLEAR_PRINT_PT) {
      warnings.push({
        id: `small-${line.id}`,
        severity: "warning",
        lineId: line.id,
        area: "line",
        message: `Line ${idx + 1}: This line is too small to print. Try ${MIN_CLEAR_PRINT_PT} pt or bigger.`,
      });
    }
  });

  // 2. Shape-aware text overflow checks
  if (design.shape === "round") {
    const outerR = w / 2;
    const innerR = Math.max(25, outerR - inset);

    const topLines = design.lines
      .map((line, idx) => ({ line, idx }))
      .filter(({ line }) => line.text.trim() && line.roundPlacement === "top-curve");
    const bottomLines = design.lines
      .map((line, idx) => ({ line, idx }))
      .filter(({ line }) => line.text.trim() && line.roundPlacement === "bottom-curve");
    const centerLines = design.lines
      .map((line, idx) => ({ line, idx }))
      .filter(({ line }) => line.text.trim() && line.roundPlacement === "center");

    let topConsumed = 0;
    topLines.forEach(({ line, idx }) => {
      const fontSize = ptToSvgUnits(line.sizePt);
      const arcR = innerR - topConsumed - fontSize * 0.85;
      topConsumed += fontSize * 1.15;

      const textW = measureLineWidthUnits(line);
      const maxArcLen = Math.max(10, arcR * Math.PI * 1.05);
      if (arcR < 22 || textW > maxArcLen) {
        warnings.push({
          id: `overflow-${line.id}`,
          severity: "warning",
          lineId: line.id,
          area: "line",
          message: `Line ${idx + 1} is too wide for a ${design.widthMm} mm round stamp. Shorten the text or pick a bigger diameter.`,
        });
      }
    });

    let bottomConsumed = 0;
    bottomLines.forEach(({ line, idx }) => {
      const fontSize = ptToSvgUnits(line.sizePt);
      const arcR = innerR - bottomConsumed - fontSize * 0.25;
      bottomConsumed += fontSize * 1.15;

      const textW = measureLineWidthUnits(line);
      const maxArcLen = Math.max(10, arcR * Math.PI * 1.05);
      if (arcR < 22 || textW > maxArcLen) {
        warnings.push({
          id: `overflow-${line.id}`,
          severity: "warning",
          lineId: line.id,
          area: "line",
          message: `Line ${idx + 1} is too wide for the bottom curve. Shorten the text or try a smaller pt size.`,
        });
      }
    });

    const centerRadius = Math.max(
      18,
      innerR - Math.max(topConsumed, bottomConsumed) - 8
    );

    if (centerLines.length > 0) {
      const lineHeights = centerLines.map(({ line }) => ptToSvgUnits(line.sizePt) * 1.2);
      const totalH = lineHeights.reduce((sum, v) => sum + v, 0);
      if (totalH > centerRadius * 1.85) {
        warnings.push({
          id: "overflow-center-height",
          severity: "warning",
          area: "size",
          message: `Center lines touch the curved border text. Try a bigger diameter or fewer lines.`,
        });
      }

      let cursorY = -totalH / 2;
      centerLines.forEach(({ line, idx }, i) => {
        const lh = lineHeights[i];
        const midY = cursorY + lh / 2;
        cursorY += lh;
        const maxChord =
          Math.abs(midY) < centerRadius
            ? 2 * Math.sqrt(centerRadius * centerRadius - midY * midY) - 8
            : 0;
        const textW = measureLineWidthUnits(line);
        if (textW > maxChord) {
          warnings.push({
            id: `overflow-${line.id}`,
            severity: "warning",
            lineId: line.id,
            area: "line",
            message: `Line ${idx + 1} goes outside the inner circle. Shorten it or increase diameter.`,
          });
        }
      });
    }
  } else {
    // Rectangle or Oval
    const bounds = getTextAreaBounds(design);
    const activeLines = design.lines
      .map((line, idx) => ({ line, idx }))
      .filter(({ line }) => line.text.trim().length > 0);

    if (activeLines.length > 0) {
      const heights = activeLines.map(({ line }) => ptToSvgUnits(line.sizePt) * 1.24);
      const totalH = heights.reduce((sum, v) => sum + v, 0);

      if (totalH > bounds.height + 2) {
        warnings.push({
          id: "overflow-vertical",
          severity: "warning",
          area: "size",
          message: `Text is taller than ${design.heightMm} mm. Slide to a taller size or use fewer lines.`,
        });
      }

      const rx = Math.max(20, w / 2 - inset - 4);
      const ry = Math.max(15, h / 2 - inset - 4);

      let cursorY = cy - totalH / 2;
      activeLines.forEach(({ line, idx }, i) => {
        const lh = heights[i];
        const lineCenterY = cursorY + lh / 2;
        cursorY += lh;

        const textW = measureLineWidthUnits(line);
        let maxW = bounds.width;

        if (design.shape === "oval") {
          const dy = Math.abs(lineCenterY - cy) + ptToSvgUnits(line.sizePt) * 0.25;
          if (dy >= ry) {
            maxW = 0;
          } else {
            maxW = 2 * rx * Math.sqrt(1 - (dy * dy) / (ry * ry)) - 6;
          }
        }

        if (textW > maxW + 2) {
          warnings.push({
            id: `overflow-${line.id}`,
            severity: "warning",
            lineId: line.id,
            area: "line",
            message: `Line ${idx + 1} goes outside the border. Shorten the text or widen the stamp.`,
          });
        }
      });
    }
  }

  // 3. Logo bounds check
  if (design.logo) {
    const logoBox = computeLogoBox(design);
    if (logoBox) {
      let logoOutside = false;
      if (design.shape === "rectangle") {
        const minX = VIEWBOX_PADDING + inset;
        const maxX = VIEWBOX_PADDING + w - inset;
        const minY = VIEWBOX_PADDING + inset;
        const maxY = VIEWBOX_PADDING + h - inset;
        logoOutside =
          logoBox.x < minX - 2 ||
          logoBox.x + logoBox.width > maxX + 2 ||
          logoBox.y < minY - 2 ||
          logoBox.y + logoBox.height > maxY + 2;
      } else {
        const rx = w / 2 - inset;
        const ry = h / 2 - inset;
        const halfW = logoBox.width / 2;
        const halfH = logoBox.height / 2;
        const corners = [
          [logoBox.cx - halfW, logoBox.cy - halfH],
          [logoBox.cx + halfW, logoBox.cy - halfH],
          [logoBox.cx - halfW, logoBox.cy + halfH],
          [logoBox.cx + halfW, logoBox.cy + halfH],
        ];
        logoOutside = corners.some(([x, y]) => {
          const nx = (x - cx) / rx;
          const ny = (y - cy) / ry;
          return nx * nx + ny * ny > 1.05;
        });
      }

      if (logoOutside) {
        warnings.push({
          id: "overflow-logo",
          severity: "warning",
          area: "logo",
          message: "Logo crosses the border. Reduce logo size or nudge it back inside.",
        });
      }
    }
  }

  return warnings;
}
