import { InkColor, StampType } from "@/lib/stampTypes";
import {
  BorderEditorObject,
  CurvedTextEditorObject,
  EditorDocument,
  EditorObject,
  EditorShape,
  FrameStyle,
  IconEditorObject,
  LineEditorObject,
  ShapeEditorObject,
  TextEditorObject,
} from "./types";

export type TemplateCategory =
  | "all"
  | "round-seal"
  | "business-gst"
  | "signatory"
  | "office-status"
  | "packaging"
  | "professional"
  | "hindi-bilingual";

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  all: "All (24)",
  "round-seal": "Round seals",
  "business-gst": "GST & address",
  signatory: "Signatory",
  "office-status": "Office marks",
  packaging: "Packaging",
  professional: "Professionals",
  "hindi-bilingual": "Hindi & bilingual",
};

export interface StampTemplateDef {
  id: string;
  name: string;
  category: Exclude<TemplateCategory, "all">;
  doc: EditorDocument;
}

function makeBorder(
  w: number,
  h: number,
  frameStyle: FrameStyle,
  strokeMm = 0.65,
  gapMm = 1.0,
  cornerRadiusMm = 1.2
): BorderEditorObject {
  return {
    id: "b-main",
    name: "Outer frame",
    type: "border",
    x: 0,
    y: 0,
    width: w,
    height: h,
    rotation: 0,
    zIndex: 0,
    locked: false,
    hidden: false,
    frameStyle,
    strokeMm,
    gapMm,
    insetMm: 0.7,
    cornerRadiusMm,
  };
}

function makeText(
  id: string,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  opts: Partial<TextEditorObject> = {}
): TextEditorObject {
  return {
    id,
    name: text.slice(0, 22),
    type: "text",
    x,
    y,
    width,
    height,
    rotation: 0,
    zIndex: 2,
    locked: false,
    hidden: false,
    text,
    fontId: "inter",
    fontSizePt: 9,
    fontWeight: 600,
    italic: false,
    underline: false,
    align: "center",
    letterSpacingMm: 0.1,
    lineHeight: 1.2,
    scaleX: 1,
    textCase: "none",
    inverted: false,
    ...opts,
  };
}

function makeCurve(
  id: string,
  text: string,
  diameterMm: number,
  radiusMm: number,
  placement: "top" | "bottom",
  opts: Partial<CurvedTextEditorObject> = {}
): CurvedTextEditorObject {
  return {
    id,
    name: `${placement === "top" ? "Top" : "Bottom"} arc`,
    type: "curved-text",
    x: Number((diameterMm / 2 - radiusMm).toFixed(2)),
    y: Number((diameterMm / 2 - radiusMm).toFixed(2)),
    width: Number((radiusMm * 2).toFixed(2)),
    height: Number((radiusMm * 2).toFixed(2)),
    rotation: 0,
    zIndex: 3,
    locked: false,
    hidden: false,
    text,
    fontId: "playfair-display",
    fontSizePt: 9,
    fontWeight: 700,
    italic: false,
    placement,
    radiusMm,
    startAngleDeg: 0,
    arcSweepDeg: 150,
    letterSpacingMm: 0.25,
    flip: false,
    textCase: "none",
    ...opts,
  };
}

function makeIcon(
  id: string,
  iconId: string,
  x: number,
  y: number,
  size: number,
  zIndex = 4
): IconEditorObject {
  return {
    id,
    name: iconId,
    type: "icon",
    x,
    y,
    width: size,
    height: size,
    rotation: 0,
    zIndex,
    locked: false,
    hidden: false,
    iconId,
    flipX: false,
    flipY: false,
  };
}

function makeLine(
  id: string,
  x: number,
  y: number,
  width: number,
  opts: Partial<LineEditorObject> = {}
): LineEditorObject {
  return {
    id,
    name: "Divider line",
    type: "line",
    x,
    y,
    width,
    height: 1.5,
    rotation: 0,
    zIndex: 2,
    locked: false,
    hidden: false,
    lineStyle: "solid",
    strokeMm: 0.45,
    ...opts,
  };
}

function makeShape(
  id: string,
  shapeKind: ShapeEditorObject["shapeKind"],
  x: number,
  y: number,
  width: number,
  height: number,
  opts: Partial<ShapeEditorObject> = {}
): ShapeEditorObject {
  return {
    id,
    name: shapeKind,
    type: "shape",
    x,
    y,
    width,
    height,
    rotation: 0,
    zIndex: 2,
    locked: false,
    hidden: false,
    shapeKind,
    strokeMm: 0.5,
    filled: false,
    cornerRadiusMm: 1,
    ...opts,
  };
}

function doc(
  designName: string,
  stampType: StampType,
  shape: EditorShape,
  widthMm: number,
  heightMm: number,
  inkColor: InkColor,
  objects: EditorObject[]
): EditorDocument {
  return {
    version: 2,
    designName,
    stampType,
    shape,
    widthMm,
    heightMm,
    cornerRadiusMm: shape === "rectangle" || shape === "square" ? 1.2 : 0,
    inkColor,
    objects: objects.map((o, i) => ({ ...o, zIndex: i })),
  };
}

/** 24 categorized Indian print-shop templates using clearly fake sample details. */
export const STAMP_TEMPLATES: StampTemplateDef[] = [
  // 1-4: ROUND SEALS
  {
    id: "tpl-round-company",
    name: "Company round seal",
    category: "round-seal",
    doc: doc("Company Round Seal", "pre-inked", "round", 45, 45, "violet", [
      makeBorder(45, 45, "double", 0.7, 1.1, 0),
      makeCurve("c1", "FOR KAVERI PRINT WORKS", 45, 16.5, "top", { fontSizePt: 8.5 }),
      makeCurve("c2", "SAMPLE CITY · INDIA", 45, 16.5, "bottom", { fontId: "inter", fontSizePt: 8 }),
      makeIcon("i1", "star", 6.2, 20.5, 3.8),
      makeIcon("i2", "star", 35.0, 20.5, 3.8),
      makeText("t1", "DIRECTOR", 10.5, 19.6, 24, 5.8, { fontId: "inter", fontSizePt: 9.5, fontWeight: 700 }),
    ]),
  },
  {
    id: "tpl-round-common-seal",
    name: "LLP common seal",
    category: "round-seal",
    doc: doc("LLP Common Seal", "pre-inked", "round", 52, 52, "blue", [
      makeBorder(52, 52, "thick-thin", 0.9, 1.2, 0),
      makeCurve("c1", "SAMPLE TEXTILES LLP", 52, 19.5, "top", { fontId: "cinzel", fontSizePt: 9 }),
      makeCurve("c2", "COMMON SEAL", 52, 19.5, "bottom", { fontId: "inter", fontSizePt: 8.5 }),
      makeIcon("i1", "diamond", 7.2, 24.0, 3.6),
      makeIcon("i2", "diamond", 41.2, 24.0, 3.6),
      makeText("t1", "EST. SAMPLE", 12, 23.2, 28, 5.6, { fontId: "playfair-display", fontSizePt: 9 }),
    ]),
  },
  {
    id: "tpl-round-verified",
    name: "Quality verified seal",
    category: "round-seal",
    doc: doc("Quality Verified Seal", "self-inking", "round", 40, 40, "green", [
      makeBorder(40, 40, "scalloped", 0.65, 1.0, 0),
      makeCurve("c1", "QUALITY CHECKED", 40, 14.2, "top", { fontId: "oswald", fontSizePt: 8.5 }),
      makeCurve("c2", "SAMPLE STUDIO", 40, 14.2, "bottom", { fontId: "inter", fontSizePt: 7.5 }),
      makeIcon("i1", "tick", 16.5, 16.5, 7),
    ]),
  },
  {
    id: "tpl-round-eco",
    name: "Handmade studio seal",
    category: "round-seal",
    doc: doc("Handmade Studio Seal", "rubber", "round", 45, 45, "black", [
      makeBorder(45, 45, "rope", 0.7, 1.0, 0),
      makeCurve("c1", "CRAFTED WITH CARE", 45, 16.4, "top", { fontId: "lora", fontSizePt: 8.5 }),
      makeCurve("c2", "SAMPLE WORKSHOP", 45, 16.4, "bottom", { fontId: "inter", fontSizePt: 7.5 }),
      makeIcon("i1", "leaf", 18.5, 18.5, 8),
    ]),
  },

  // 5-8: BUSINESS & GST
  {
    id: "tpl-gst-block",
    name: "GST & address block",
    category: "business-gst",
    doc: doc("GST & Address Block", "rubber", "rectangle", 70, 30, "black", [
      makeBorder(70, 30, "single", 0.65, 1, 1.2),
      makeText("t1", "KAVERI PRINT WORKS LLP", 4, 3.5, 62, 5.5, { fontId: "playfair-display", fontSizePt: 11, fontWeight: 700, align: "left" }),
      makeText("t2", "GSTIN: 29XXXXX0000X1Z5", 4, 10.2, 62, 4.5, { fontId: "courier-prime", fontSizePt: 9, fontWeight: 700, align: "left" }),
      makeLine("l1", 4, 15.6, 62, { strokeMm: 0.35 }),
      makeText("t3", "PLOT 12, SAMPLE INDUSTRIAL LAYOUT", 4, 17.5, 62, 4.2, { fontId: "inter", fontSizePt: 8, fontWeight: 500, align: "left" }),
      makeText("t4", "SAMPLE CITY - 560000 · INDIA", 4, 22.0, 62, 4.2, { fontId: "inter", fontSizePt: 8, fontWeight: 500, align: "left" }),
    ]),
  },
  {
    id: "tpl-shop-address",
    name: "Shop address stamp",
    category: "business-gst",
    doc: doc("Shop Address Stamp", "self-inking", "rectangle", 58, 22, "blue", [
      makeBorder(58, 22, "double", 0.55, 0.8, 1),
      makeText("t1", "MEERA STATIONERY HOUSE", 4, 3.5, 50, 4.8, { fontId: "montserrat", fontSizePt: 9.5, fontWeight: 700 }),
      makeText("t2", "NO. 8, SAMPLE MARKET ROAD", 4, 9.2, 50, 4.2, { fontId: "inter", fontSizePt: 8, fontWeight: 500 }),
      makeText("t3", "SAMPLE TOWN · hello@demo.example", 4, 14.0, 50, 4.2, { fontId: "inter", fontSizePt: 7.5, fontWeight: 400 }),
    ]),
  },
  {
    id: "tpl-return-address",
    name: "Return address",
    category: "business-gst",
    doc: doc("Return Address", "self-inking", "rectangle", 58, 22, "black", [
      makeBorder(58, 22, "dashed", 0.5, 0.8, 1.5),
      makeText("t1", "IF UNDELIVERED RETURN TO:", 4, 3.0, 50, 3.8, { fontId: "inter", fontSizePt: 7, fontWeight: 700, align: "left" }),
      makeText("t2", "SAMPLE DESIGN STUDIO", 4, 7.6, 50, 4.8, { fontId: "merriweather", fontSizePt: 9.5, fontWeight: 700, align: "left" }),
      makeText("t3", "SECTOR 4, SAMPLE NAGAR - 110000", 4, 13.5, 50, 4.2, { fontId: "inter", fontSizePt: 8, fontWeight: 500, align: "left" }),
    ]),
  },
  {
    id: "tpl-bank-deposit",
    name: "For deposit / A/C payee",
    category: "business-gst",
    doc: doc("Account Reference Stamp", "pre-inked", "rectangle", 47, 18, "blue", [
      makeBorder(47, 18, "single", 0.55, 0.8, 0.8),
      makeText("t1", "A/C PAYEE ONLY", 3.5, 3.5, 40, 4.8, { fontId: "oswald", fontSizePt: 10, fontWeight: 700 }),
      makeLine("l1", 6, 9.4, 35, { lineStyle: "double", strokeMm: 0.35 }),
      makeText("t2", "SAMPLE ENTERPRISES", 3.5, 11.4, 40, 4.0, { fontId: "inter", fontSizePt: 8, fontWeight: 600 }),
    ]),
  },

  // 9-11: SIGNATORY & PROPRIETOR
  {
    id: "tpl-auth-signatory",
    name: "Authorised signatory",
    category: "signatory",
    doc: doc("Authorised Signatory", "pre-inked", "rectangle", 58, 22, "violet", [
      makeText("t1", "For KAVERI PRINT WORKS", 4, 2.5, 50, 4.8, { fontId: "playfair-display", fontSizePt: 10, fontWeight: 700 }),
      makeShape("s1", "signature-line", 10, 11.5, 38, 2.5, { strokeMm: 0.35 }),
      makeText("t2", "Authorised Signatory", 4, 15.2, 50, 4.2, { fontId: "inter", fontSizePt: 8.5, fontWeight: 600 }),
    ]),
  },
  {
    id: "tpl-proprietor",
    name: "Proprietor stamp",
    category: "signatory",
    doc: doc("Proprietor Stamp", "pre-inked", "rectangle", 58, 22, "blue", [
      makeBorder(58, 22, "single", 0.5, 0.8, 1),
      makeText("t1", "For SAMPLE TRADERS", 4, 3.2, 50, 4.6, { fontId: "libre-baskerville", fontSizePt: 9.5, fontWeight: 700 }),
      makeText("t2", "Proprietor", 4, 14.5, 50, 4.2, { fontId: "inter", fontSizePt: 8.5, fontWeight: 600 }),
    ]),
  },
  {
    id: "tpl-signature-script",
    name: "Script signature stamp",
    category: "signatory",
    doc: doc("Signature Stamp", "pre-inked", "rectangle", 47, 18, "blue", [
      makeText("t1", "Aarav Sample", 3, 2.5, 41, 8.2, { fontId: "dancing-script", fontSizePt: 16, fontWeight: 600 }),
      makeLine("l1", 8, 11.2, 31, { strokeMm: 0.35 }),
      makeText("t2", "MANAGING PARTNER", 3, 12.6, 41, 3.6, { fontId: "inter", fontSizePt: 7, fontWeight: 600 }),
    ]),
  },

  // 12-15: OFFICE STATUS
  {
    id: "tpl-received",
    name: "Received + date box",
    category: "office-status",
    doc: doc("Received With Date", "self-inking", "rectangle", 58, 22, "blue", [
      makeBorder(58, 22, "thick-thin", 0.75, 0.9, 1),
      makeText("t1", "RECEIVED", 4, 3.2, 50, 5.4, { fontId: "oswald", fontSizePt: 12, fontWeight: 700, inverted: true }),
      makeShape("s1", "date-box", 6, 10.5, 46, 8.2, { strokeMm: 0.4, label: "DATE: ____ / ____ / 20__" }),
    ]),
  },
  {
    id: "tpl-paid",
    name: "Paid & settled",
    category: "office-status",
    doc: doc("Paid Stamp", "self-inking", "rectangle", 47, 18, "red", [
      makeBorder(47, 18, "double", 0.65, 0.85, 0.8),
      makeText("t1", "PAID", 4, 2.8, 39, 7.2, { fontId: "anton", fontSizePt: 15, fontWeight: 400 }),
      makeText("t2", "ACCOUNTS DESK · SAMPLE", 4, 11.2, 39, 3.8, { fontId: "ibm-plex-mono", fontSizePt: 7.5, fontWeight: 600 }),
    ]),
  },
  {
    id: "tpl-dispatch",
    name: "Dispatched stamp",
    category: "office-status",
    doc: doc("Dispatched Stamp", "self-inking", "rectangle", 58, 22, "green", [
      makeBorder(58, 22, "single", 0.65, 0.8, 1),
      makeIcon("i1", "truck", 5.5, 6.2, 9.5),
      makeText("t1", "DISPATCHED", 17, 4.2, 36, 5.8, { fontId: "oswald", fontSizePt: 11.5, fontWeight: 700, align: "left" }),
      makeText("t2", "COURIER ID: ______________", 17, 12.2, 36, 4.4, { fontId: "courier-prime", fontSizePt: 7.5, fontWeight: 700, align: "left" }),
    ]),
  },
  {
    id: "tpl-approved",
    name: "Approved stamp",
    category: "office-status",
    doc: doc("Approved Stamp", "self-inking", "rectangle", 47, 18, "green", [
      makeBorder(47, 18, "single", 0.7, 0.8, 1.4),
      makeIcon("i1", "tick", 5.5, 5.2, 7.6),
      makeText("t1", "APPROVED", 14.5, 4.2, 28, 5.5, { fontId: "montserrat", fontSizePt: 10.5, fontWeight: 800, align: "left" }),
      makeText("t2", "SIGN: ____________", 14.5, 11.0, 28, 3.8, { fontId: "inter", fontSizePt: 7, fontWeight: 600, align: "left" }),
    ]),
  },

  // 16-18: PROFESSIONALS (Doctor, School, Shop)
  {
    id: "tpl-doctor",
    name: "Doctor clinic stamp",
    category: "professional",
    doc: doc("Doctor Clinic Stamp", "pre-inked", "rectangle", 58, 22, "blue", [
      makeBorder(58, 22, "single", 0.55, 0.8, 1),
      makeText("t1", "Dr. ANANYA SAMPLE", 4, 3.2, 50, 5.0, { fontId: "merriweather", fontSizePt: 10, fontWeight: 700 }),
      makeText("t2", "MBBS, MD (SAMPLE CLINIC)", 4, 9.0, 50, 4.0, { fontId: "inter", fontSizePt: 8, fontWeight: 600 }),
      makeText("t3", "Reg. No. SAMPLE-00000", 4, 14.0, 50, 3.8, { fontId: "ibm-plex-mono", fontSizePt: 7.5, fontWeight: 500 }),
    ]),
  },
  {
    id: "tpl-school",
    name: "School library / office",
    category: "professional",
    doc: doc("School Office Stamp", "rubber", "oval", 55, 35, "violet", [
      makeBorder(55, 35, "double", 0.65, 1.0, 0),
      makeText("t1", "SAMPLE PUBLIC SCHOOL", 8, 8.2, 39, 5.2, { fontId: "playfair-display", fontSizePt: 9.5, fontWeight: 700 }),
      makeLine("l1", 13, 14.6, 29, { strokeMm: 0.4 }),
      makeText("t2", "PRINCIPAL OFFICE", 10, 16.5, 35, 4.6, { fontId: "inter", fontSizePt: 8.5, fontWeight: 700 }),
      makeText("t3", "SAMPLE CITY", 12, 22.0, 31, 4.0, { fontId: "inter", fontSizePt: 7.5, fontWeight: 500 }),
    ]),
  },
  {
    id: "tpl-shop-loyalty",
    name: "Cafe / boutique square",
    category: "professional",
    doc: doc("Boutique Loyalty Stamp", "pre-inked", "square", 30, 30, "black", [
      makeBorder(30, 30, "dotted", 0.6, 0.8, 2),
      makeIcon("i1", "heart", 11.2, 4.5, 7.6),
      makeText("t1", "SAMPLE CAFE", 3, 13.8, 24, 4.6, { fontId: "montserrat", fontSizePt: 8.5, fontWeight: 800 }),
      makeText("t2", "FREE BREW CARD", 3, 19.4, 24, 4.0, { fontId: "inter", fontSizePt: 6.8, fontWeight: 600 }),
    ]),
  },

  // 19-21: PACKAGING
  {
    id: "tpl-packaging-kraft",
    name: "Kraft bag branding",
    category: "packaging",
    doc: doc("Kraft Packaging Stamp", "rubber", "rectangle", 70, 30, "black", [
      makeBorder(70, 30, "perforated", 0.7, 1.0, 1.5),
      makeIcon("i1", "leaf", 6.5, 9.5, 10.5),
      makeText("t1", "KAVERI CRAFT STUDIO", 19, 6.2, 45, 6.4, { fontId: "playfair-display", fontSizePt: 12, fontWeight: 700, align: "left" }),
      makeText("t2", "SMALL-BATCH GOODS · SAMPLE CITY", 19, 14.4, 45, 4.4, { fontId: "inter", fontSizePt: 8, fontWeight: 600, align: "left" }),
      makeText("t3", "HAND-PACKED IN RECYCLED KRAFT", 19, 20.0, 45, 4.0, { fontId: "courier-prime", fontSizePt: 7.5, fontWeight: 700, align: "left" }),
    ]),
  },
  {
    id: "tpl-fragile",
    name: "Fragile handle with care",
    category: "packaging",
    doc: doc("Fragile Shipping Stamp", "rubber", "rectangle", 70, 30, "red", [
      makeBorder(70, 30, "thick-thin", 0.9, 1.0, 1),
      makeIcon("i1", "fragile", 6, 7.5, 14),
      makeText("t1", "FRAGILE", 21, 5.5, 43, 8.6, { fontId: "anton", fontSizePt: 18, fontWeight: 400, align: "left" }),
      makeText("t2", "HANDLE WITH CARE · DO NOT STACK", 21, 16.5, 43, 5.2, { fontId: "oswald", fontSizePt: 9.5, fontWeight: 700, align: "left" }),
    ]),
  },
  {
    id: "tpl-thank-you",
    name: "Thank you packaging",
    category: "packaging",
    doc: doc("Thank You Stamp", "rubber", "square", 40, 40, "black", [
      makeBorder(40, 40, "scalloped", 0.65, 0.8, 3),
      makeIcon("i1", "heart", 16.2, 5.5, 7.6),
      makeText("t1", "Thank you", 4, 14.5, 32, 8.0, { fontId: "great-vibes", fontSizePt: 16, fontWeight: 400 }),
      makeText("t2", "FOR SUPPORTING SMALL CRAFT", 4, 24.5, 32, 4.2, { fontId: "inter", fontSizePt: 6.8, fontWeight: 700 }),
      makeText("t3", "SAMPLE STUDIO", 4, 29.8, 32, 3.8, { fontId: "inter", fontSizePt: 7, fontWeight: 500 }),
    ]),
  },

  // 22-24: HINDI & BILINGUAL
  {
    id: "tpl-bilingual-gst",
    name: "Bilingual GST (70×30)",
    category: "hindi-bilingual",
    doc: doc("Bilingual GST Stamp", "rubber", "rectangle", 70, 30, "blue", [
      makeBorder(70, 30, "double", 0.65, 0.9, 1.2),
      makeText("t1", "कावेरी प्रिंट वर्क्स", 4, 3.2, 62, 5.8, { fontId: "noto-sans-devanagari", fontSizePt: 11, fontWeight: 700 }),
      makeText("t2", "KAVERI PRINT WORKS · SAMPLE", 4, 9.8, 62, 4.6, { fontId: "montserrat", fontSizePt: 9, fontWeight: 700 }),
      makeLine("l1", 6, 15.2, 58, { strokeMm: 0.35 }),
      makeText("t3", "GSTIN: 29XXXXX0000X1Z5", 4, 16.8, 62, 4.4, { fontId: "courier-prime", fontSizePt: 8.5, fontWeight: 700 }),
      makeText("t4", "सैंपल नगर · SAMPLE CITY", 4, 21.8, 62, 4.4, { fontId: "noto-sans-devanagari", fontSizePt: 8, fontWeight: 500 }),
    ]),
  },
  {
    id: "tpl-hindi-signatory",
    name: "Hindi authorised seal",
    category: "hindi-bilingual",
    doc: doc("Hindi Signatory Seal", "pre-inked", "rectangle", 58, 22, "violet", [
      makeBorder(58, 22, "single", 0.55, 0.8, 1),
      makeText("t1", "कृते कावेरी प्रिंट वर्क्स", 4, 3.0, 50, 5.2, { fontId: "noto-serif-devanagari", fontSizePt: 10, fontWeight: 700 }),
      makeShape("s1", "signature-line", 11, 11.4, 36, 2.2, { strokeMm: 0.35 }),
      makeText("t2", "अधिकृत हस्ताक्षरकर्ता", 4, 14.8, 50, 4.8, { fontId: "noto-sans-devanagari", fontSizePt: 9, fontWeight: 600 }),
    ]),
  },
  {
    id: "tpl-hindi-round",
    name: "Hindi round office seal",
    category: "hindi-bilingual",
    doc: doc("Hindi Round Seal", "pre-inked", "round", 45, 45, "red", [
      makeBorder(45, 45, "double", 0.65, 1.0, 0),
      makeCurve("c1", "कावेरी प्रिंट वर्क्स", 45, 16.2, "top", { fontId: "noto-sans-devanagari", fontSizePt: 9.5, fontWeight: 700 }),
      makeCurve("c2", "सैंपल नगर · भारत", 45, 16.2, "bottom", { fontId: "noto-sans-devanagari", fontSizePt: 8.5, fontWeight: 600 }),
      makeIcon("i1", "dot", 6.8, 21.0, 3),
      makeIcon("i2", "dot", 35.2, 21.0, 3),
      makeText("t1", "प्रमाणित", 11, 19.5, 23, 6.0, { fontId: "noto-serif-devanagari", fontSizePt: 10, fontWeight: 700 }),
    ]),
  },
];
