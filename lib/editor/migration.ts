import {
  BorderStyle,
  STAMP_TYPE_LABELS,
  StampDesign,
  StampFont,
  StampLogo,
  StampShape,
  StampTextLine,
  StampType,
  createDefaultDesign,
  formatDimensions,
} from "@/lib/stampTypes";
import {
  StampUniverse,
  getStampUniverseForDesign,
} from "@/lib/stampUniverses";
import {
  BorderEditorObject,
  CurvedTextEditorObject,
  EditorDocument,
  EditorObject,
  EditorShape,
  ImageEditorObject,
  PT_TO_MM,
  TextEditorObject,
} from "./types";

function mapLegacyFontToEditorFont(font: StampFont): string {
  switch (font) {
    case "serif":
      return "playfair-display";
    case "roman":
      return "libre-baskerville";
    case "heavy":
      return "oswald";
    case "mono":
      return "courier-prime";
    case "sans":
    default:
      return "inter";
  }
}

function mapEditorFontToLegacy(fontId: string): StampFont {
  if (
    fontId.includes("serif") ||
    fontId === "playfair-display" ||
    fontId === "merriweather" ||
    fontId === "lora" ||
    fontId === "eb-garamond" ||
    fontId === "cinzel"
  ) {
    return "serif";
  }
  if (fontId === "libre-baskerville" || fontId === "roboto-slab") {
    return "roman";
  }
  if (
    fontId === "oswald" ||
    fontId === "bebas-neue" ||
    fontId === "anton" ||
    fontId.includes("condensed")
  ) {
    return "heavy";
  }
  if (
    fontId === "courier-prime" ||
    fontId === "special-elite" ||
    fontId === "ibm-plex-mono"
  ) {
    return "mono";
  }
  return "sans";
}

/**
 * Single source of truth for stamp hardware name, type label, size readout,
 * and matching studio universe (fixes the mismatch between header & preview).
 */
export function resolveStampProfile(doc: {
  editionId?: string;
  stampType: StampType;
  shape: EditorShape | StampShape;
  widthMm: number;
  heightMm: number;
}): {
  universe: StampUniverse;
  editionName: string;
  typeLabel: string;
  sizeLabel: string;
  summary: string;
} {
  const universe = getStampUniverseForDesign(doc);
  const typeLabel = STAMP_TYPE_LABELS[doc.stampType];
  const sizeLabel = formatDimensions({
    shape: doc.shape,
    widthMm: doc.widthMm,
    heightMm: doc.heightMm,
  });

  return {
    universe,
    editionName: universe.title,
    typeLabel,
    sizeLabel,
    summary: `${universe.title} · ${typeLabel} · ${sizeLabel}`,
  };
}

/**
 * Losslessly migrates any legacy StampDesign (lines + logo + border) into the
 * canonical mm-based EditorDocument object list. If design.editorDoc already
 * exists and is valid v2, returns a clean clone of it without losing anything.
 */
export function migrateLegacyDesignToEditorDoc(
  design: StampDesign
): EditorDocument {
  if (
    design.editorDoc &&
    design.editorDoc.version === 2 &&
    Array.isArray(design.editorDoc.objects) &&
    design.editorDoc.objects.length > 0
  ) {
    return structuredClone(design.editorDoc);
  }

  const shape: EditorShape = design.shape;
  const w = design.widthMm;
  const h = shape === "round" || shape === "square" ? w : design.heightMm;
  const objects: EditorObject[] = [];
  let z = 0;

  // 1. Border object
  if (design.border !== "none") {
    const borderObj: BorderEditorObject = {
      id: "border-main",
      name: "Stamp border",
      type: "border",
      x: 0,
      y: 0,
      width: w,
      height: h,
      rotation: 0,
      zIndex: z++,
      locked: false,
      hidden: false,
      frameStyle: design.border === "double" ? "double" : "single",
      strokeMm: 0.65,
      gapMm: 1.0,
      insetMm: 0.7,
      cornerRadiusMm: shape === "rectangle" || shape === "square" ? 1.2 : 0,
    };
    objects.push(borderObj);
  }

  // 2. Logo object (if present)
  if (design.logo) {
    const inset = design.border === "double" ? 2.6 : 1.8;
    const innerW = Math.max(8, w - inset * 2);
    const innerH = Math.max(8, h - inset * 2);
    const sizeMm = Math.max(
      4,
      Number(((Math.min(innerW, innerH) * design.logo.sizePercent) / 100).toFixed(2))
    );

    let cx = w / 2;
    let cy = h / 2;
    if (design.logo.position === "left") cx = inset + sizeMm / 2 + 1;
    else if (design.logo.position === "right") cx = w - inset - sizeMm / 2 - 1;
    else if (design.logo.position === "top") cy = inset + sizeMm / 2 + 1;
    else if (design.logo.position === "bottom") cy = h - inset - sizeMm / 2 - 1;

    cx += (innerW * design.logo.offsetXPercent) / 100;
    cy += (innerH * design.logo.offsetYPercent) / 100;

    const imgObj: ImageEditorObject = {
      id: "logo-migrated",
      name: design.logo.fileName || "Uploaded logo",
      type: "image",
      x: Number((cx - sizeMm / 2).toFixed(2)),
      y: Number((cy - sizeMm / 2).toFixed(2)),
      width: sizeMm,
      height: sizeMm,
      rotation: 0,
      zIndex: z++,
      locked: false,
      hidden: false,
      fileName: design.logo.fileName || "logo.png",
      originalDataUrl: design.logo.originalDataUrl,
      naturalWidth: 480,
      naturalHeight: 480,
      cropX: 0,
      cropY: 0,
      cropW: 1,
      cropH: 1,
      removeWhiteBg: true,
      threshold: 0,
      invert: false,
      flipX: false,
      flipY: false,
    };
    objects.push(imgObj);
  }

  // 3. Text lines
  const activeLines = design.lines.filter((l) => l.text.trim().length > 0);
  if (shape === "round") {
    const outerR = w / 2;
    const innerR = outerR - (design.border === "double" ? 3.2 : 2.2);
    const topLines = activeLines.filter((l) => l.roundPlacement === "top-curve");
    const botLines = activeLines.filter(
      (l) => l.roundPlacement === "bottom-curve"
    );
    const midLines = activeLines.filter((l) => l.roundPlacement === "center");

    let topOffset = 0;
    topLines.forEach((line, idx) => {
      const hMm = line.sizePt * PT_TO_MM;
      const radiusMm = Math.max(6, Number((innerR - topOffset - hMm * 0.9).toFixed(2)));
      topOffset += hMm * 1.25;
      const cObj: CurvedTextEditorObject = {
        id: line.id || `curved-top-${idx + 1}`,
        name: `Top arc · ${line.text.slice(0, 18)}`,
        type: "curved-text",
        x: Number((w / 2 - radiusMm).toFixed(2)),
        y: Number((h / 2 - radiusMm).toFixed(2)),
        width: Number((radiusMm * 2).toFixed(2)),
        height: Number((radiusMm * 2).toFixed(2)),
        rotation: 0,
        zIndex: z++,
        locked: false,
        hidden: false,
        text: line.text,
        fontId: mapLegacyFontToEditorFont(line.font),
        fontSizePt: line.sizePt,
        fontWeight: line.bold ? 700 : 400,
        italic: false,
        placement: "top",
        radiusMm,
        startAngleDeg: 0,
        arcSweepDeg: 150,
        letterSpacingMm: 0.25,
        flip: false,
        textCase: "none",
      };
      objects.push(cObj);
    });

    let botOffset = 0;
    botLines.forEach((line, idx) => {
      const hMm = line.sizePt * PT_TO_MM;
      const radiusMm = Math.max(6, Number((innerR - botOffset - hMm * 0.4).toFixed(2)));
      botOffset += hMm * 1.25;
      const cObj: CurvedTextEditorObject = {
        id: line.id || `curved-bot-${idx + 1}`,
        name: `Bottom arc · ${line.text.slice(0, 18)}`,
        type: "curved-text",
        x: Number((w / 2 - radiusMm).toFixed(2)),
        y: Number((h / 2 - radiusMm).toFixed(2)),
        width: Number((radiusMm * 2).toFixed(2)),
        height: Number((radiusMm * 2).toFixed(2)),
        rotation: 0,
        zIndex: z++,
        locked: false,
        hidden: false,
        text: line.text,
        fontId: mapLegacyFontToEditorFont(line.font),
        fontSizePt: line.sizePt,
        fontWeight: line.bold ? 700 : 400,
        italic: false,
        placement: "bottom",
        radiusMm,
        startAngleDeg: 0,
        arcSweepDeg: 140,
        letterSpacingMm: 0.25,
        flip: false,
        textCase: "none",
      };
      objects.push(cObj);
    });

    const boxW = Number((w * 0.62).toFixed(2));
    const fittedMidSizes = midLines.map((l) => {
      const chars = Math.max(4, l.text.trim().length);
      const maxPtForBox = boxW / (chars * 0.58 * PT_TO_MM);
      return Number(Math.max(6, Math.min(l.sizePt, maxPtForBox)).toFixed(1));
    });
    const midHeights = fittedMidSizes.map((pt) => Math.max(3.2, pt * PT_TO_MM * 1.35));
    const totalMidH = midHeights.reduce((a, b) => a + b, 0);
    let cy = h / 2 - totalMidH / 2;
    midLines.forEach((line, idx) => {
      const boxH = Number(midHeights[idx].toFixed(2));
      const tObj: TextEditorObject = {
        id: line.id || `text-center-${idx + 1}`,
        name: line.text.slice(0, 22) || `Text ${idx + 1}`,
        type: "text",
        x: Number(((w - boxW) / 2).toFixed(2)),
        y: Number(cy.toFixed(2)),
        width: boxW,
        height: boxH,
        rotation: 0,
        zIndex: z++,
        locked: false,
        hidden: false,
        text: line.text,
        fontId: mapLegacyFontToEditorFont(line.font),
        fontSizePt: fittedMidSizes[idx],
        fontWeight: line.bold ? 700 : 400,
        italic: false,
        underline: false,
        align: line.align,
        letterSpacingMm: 0.1,
        lineHeight: 1.2,
        scaleX: 1,
        textCase: "none",
        inverted: false,
      };
      cy += boxH;
      objects.push(tObj);
    });
  } else {
    const padX = design.border === "double" ? 3.8 : 2.8;
    const boxW = Math.max(10, Number((w - padX * 2).toFixed(2)));
    const heights = activeLines.map((l) => Math.max(3.4, l.sizePt * PT_TO_MM * 1.32));
    const universe = getStampUniverseForDesign(design);

    if (universe.reservedZone && activeLines.length >= 2) {
      // Place upper lines cleanly above the reserved centre date/counter window and lower lines below it!
      const bandTop = (h - universe.reservedZone.heightMm) / 2;
      const bandBot = (h + universe.reservedZone.heightMm) / 2;
      const topH = Math.min(heights[0], Math.max(3.2, bandTop - 1.8));
      const botH = Math.min(heights[1], Math.max(3.2, h - bandBot - 1.8));

      activeLines.forEach((line, idx) => {
        const boxH = Number((idx === 0 ? topH : botH).toFixed(2));
        const yPos =
          idx === 0
            ? Math.max(1.6, Number(((1.5 + bandTop - boxH) / 2).toFixed(2)))
            : Math.min(
                h - 1.6 - boxH,
                Number(((bandBot + h - 1.5 - boxH) / 2).toFixed(2))
              );
        const tObj: TextEditorObject = {
          id: line.id || `text-${idx + 1}`,
          name: line.text.slice(0, 22) || `Text ${idx + 1}`,
          type: "text",
          x: Number(padX.toFixed(2)),
          y: yPos,
          width: boxW,
          height: boxH,
          rotation: 0,
          zIndex: z++,
          locked: false,
          hidden: false,
          text: line.text,
          fontId: mapLegacyFontToEditorFont(line.font),
          fontSizePt: line.sizePt,
          fontWeight: line.bold ? 700 : 400,
          italic: false,
          underline: false,
          align: line.align,
          letterSpacingMm: 0.1,
          lineHeight: 1.2,
          scaleX: 1,
          textCase: "none",
          inverted: false,
        };
        objects.push(tObj);
      });
    } else {
      const totalH = heights.reduce((a, b) => a + b, 0);
      let curY = (h - totalH) / 2;

      activeLines.forEach((line, idx) => {
        const boxH = Number(heights[idx].toFixed(2));
        const tObj: TextEditorObject = {
          id: line.id || `text-${idx + 1}`,
          name: line.text.slice(0, 22) || `Text ${idx + 1}`,
          type: "text",
          x: Number(padX.toFixed(2)),
          y: Number(curY.toFixed(2)),
          width: boxW,
          height: boxH,
          rotation: 0,
          zIndex: z++,
          locked: false,
          hidden: false,
          text: line.text,
          fontId: mapLegacyFontToEditorFont(line.font),
          fontSizePt: line.sizePt,
          fontWeight: line.bold ? 700 : 400,
          italic: false,
          underline: false,
          align: line.align,
          letterSpacingMm: 0.1,
          lineHeight: 1.2,
          scaleX: 1,
          textCase: "none",
          inverted: false,
        };
        curY += boxH;
        objects.push(tObj);
      });
    }
  }

  return {
    version: 2,
    designName:
      activeLines[0]?.text.trim().slice(0, 32) || "Untitled Custom Stamp",
    editionId: design.editionId ?? getStampUniverseForDesign(design).id,
    stampType: design.stampType,
    shape,
    widthMm: w,
    heightMm: h,
    cornerRadiusMm: shape === "rectangle" || shape === "square" ? 1.2 : 0,
    inkColor: design.inkColor,
    objects,
  };
}

/**
 * Converts an EditorDocument into a backward-compatible StampDesign (with
 * full editorDoc embedded) so Quote page, Closing Banner, and Test Press all
 * read and render the exact same saved stamp.
 */
export function editorDocToLegacyStampDesign(doc: EditorDocument): StampDesign {
  const borderObj = doc.objects.find(
    (o): o is BorderEditorObject => o.type === "border" && !o.hidden
  );
  let border: BorderStyle = "none";
  if (borderObj && borderObj.frameStyle !== "none") {
    border =
      borderObj.frameStyle === "double" || borderObj.frameStyle === "thick-thin"
        ? "double"
        : "single";
  }

  const textObjs = doc.objects
    .filter(
      (o): o is TextEditorObject | CurvedTextEditorObject =>
        (o.type === "text" || o.type === "curved-text") &&
        !o.hidden &&
        o.text.trim().length > 0
    )
    .sort((a, b) => a.y - b.y);

  const lines: StampTextLine[] = textObjs.map((o) => ({
    id: o.id,
    text: o.text,
    font: mapEditorFontToLegacy(o.fontId),
    sizePt: o.fontSizePt,
    bold: o.fontWeight >= 600,
    align: o.type === "text" ? o.align : "center",
    roundPlacement:
      o.type === "curved-text"
        ? o.placement === "top"
          ? "top-curve"
          : "bottom-curve"
        : "center",
  }));

  const firstImg = doc.objects.find(
    (o): o is ImageEditorObject => o.type === "image" && !o.hidden
  );
  let logo: StampLogo | null = null;
  if (firstImg) {
    logo = {
      fileName: firstImg.fileName,
      originalDataUrl: firstImg.processedDataUrl ?? firstImg.originalDataUrl,
      sizePercent: Math.round(
        Math.min(85, Math.max(15, (firstImg.width / Math.max(1, doc.widthMm)) * 100))
      ),
      position: "center",
      offsetXPercent: 0,
      offsetYPercent: 0,
    };
  }

  return {
    editionId: doc.editionId,
    stampType: doc.stampType,
    shape: doc.shape,
    widthMm: doc.widthMm,
    heightMm: doc.heightMm,
    border,
    inkColor: doc.inkColor,
    lines: lines.length > 0 ? lines : createDefaultDesign(doc.stampType).lines,
    logo,
    editorDoc: structuredClone(doc),
  };
}
