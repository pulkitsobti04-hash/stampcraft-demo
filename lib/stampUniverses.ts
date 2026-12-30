import {
  InkColor,
  StampDesign,
  StampShape,
  StampType,
} from "./stampTypes";
import { buildStampDefaultDesign } from "./editor/stampDefaults";

export type CollectionFilterId =
  | "all"
  | "rubber"
  | "pre-inked"
  | "self-inking"
  | "date-number"
  | "embosser";

export const COLLECTION_FILTERS: { id: CollectionFilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "rubber", label: "Rubber" },
  { id: "pre-inked", label: "Pre-inked" },
  { id: "self-inking", label: "Self-inking" },
  { id: "date-number", label: "Date & number" },
  { id: "embosser", label: "Embosser" },
];

export interface ReservedCenterZone {
  kind: "date" | "counter";
  label: string;
  sampleText: string;
  widthMm: number;
  heightMm: number;
}

export interface StampUniverse {
  id: string;
  indexLabel: string;
  watermark: string;
  eyebrow: string;
  title: string;
  tagline: string;
  description: string;
  stampType: StampType;
  typeLabel: string;
  filterCategory: Exclude<CollectionFilterId, "all">;
  bestFor: string;
  inkMethod: string;
  mountSubtitle: string;
  shape: StampShape;
  defaultWidthMm: number;
  defaultHeightMm: number;
  defaultInk: InkColor;
  specPills: string[];
  sampleSizeLabel: string;
  image: string;
  imageAlt: string;
  has360View: boolean;
  isInkless?: boolean;
  lightCard?: boolean;
  reservedZone?: ReservedCenterZone;
  compactMinFontPt?: number;
  // Matched to each studio photo's exact edge tone for seamless radial fusion with the GLSL liquid shader
  shaderDeep: string;
  shaderMid: string;
  shaderHighlight: string;
  bgCenter: string;
  bgMid: string;
  bgEdge: string;
  cardBg: string;
  cardAccent: string;
  swatchHex: string;
  ctaBg: string;
  ctaText: string;
  threeBodyHex: number;
  threeAccentHex: number;
  buildDesign: (customName?: string) => StampDesign;
}

export const STAMP_UNIVERSES: StampUniverse[] = [
  // =========================================================================
  // ORIGINAL 4 BUILDS (UNCHANGED COPY, ORDER, IMAGES, COLOURS & 360 MODELS)
  // =========================================================================
  {
    id: "emerald-flash",
    indexLabel: "01",
    watermark: "PRE-INKED",
    eyebrow: "01 — PRE-INKED FLASH SERIES",
    title: "Emerald Flash",
    tagline: "RAZOR-SHARP MICRO DETAIL.",
    description:
      "Ink held directly inside a flash-exposed micro-porous gel die. Crafted for fine company logos, signatures, and clean office proofs with zero external pad.",
    stampType: "pre-inked",
    typeLabel: "Pre-inked",
    filterCategory: "pre-inked",
    bestFor: "Logos and signatures",
    inkMethod: "Built-in micro-porous gel die",
    mountSubtitle: "Micro-gel · Crisp logos",
    shape: "rectangle",
    defaultWidthMm: 47,
    defaultHeightMm: 18,
    defaultInk: "green",
    specPills: ["47 × 18 MM", "FLASH GEL DIE", "NO PAD NEEDED"],
    sampleSizeLabel: "47 × 18 mm",
    image: "/stamps/emerald-flash-pre-inked-stamp.png",
    imageAlt:
      "Emerald Flash pre-inked custom stamp with matte forest-green handle, brushed chrome collar, and rectangular 47 x 18 mm flash-gel base",
    has360View: true,
    shaderDeep: "#03110B",
    shaderMid: "#0A3A26",
    shaderHighlight: "#1C7A4C",
    bgCenter: "#245842",
    bgMid: "#193f2e",
    bgEdge: "#0d2319",
    cardBg: "#183d2d",
    cardAccent: "#ccf5a6",
    swatchHex: "#245842",
    ctaBg: "#d6f59e",
    ctaText: "#0f261b",
    threeBodyHex: 0x1b2421,
    threeAccentHex: 0x2f7a57,
    buildDesign: (customName) =>
      buildStampDefaultDesign("emerald-flash", customName),
  },
  {
    id: "walnut-craft",
    indexLabel: "02",
    watermark: "RUBBER",
    eyebrow: "02 — HERITAGE WOODEN RUBBER",
    title: "Walnut Heritage",
    tagline: "WARM HAND-TURNED PRECISION.",
    description:
      "Deep-etched rubber die mounted on lathe-turned walnut with a solid brushed brass ferrule. Pairs with any ink pad, including fabric and kraft packaging inks.",
    stampType: "rubber",
    typeLabel: "Rubber",
    filterCategory: "rubber",
    bestFor: "Packaging",
    inkMethod: "External ink pad (paper, fabric, kraft)",
    mountSubtitle: "Wood mount · Any ink pad",
    shape: "rectangle",
    defaultWidthMm: 58,
    defaultHeightMm: 22,
    defaultInk: "black",
    specPills: ["58 × 22 MM", "WALNUT & BRASS", "ANY INK PAD"],
    sampleSizeLabel: "58 × 22 mm",
    image: "/stamps/walnut-heritage-rubber-stamp.png",
    imageAlt:
      "Walnut Heritage wooden rubber stamp with turned walnut handle, brushed brass ferrule, and 58 x 22 mm deep-etched rubber die",
    has360View: true,
    shaderDeep: "#120804",
    shaderMid: "#3B1D0C",
    shaderHighlight: "#8A4E22",
    bgCenter: "#7e4420",
    bgMid: "#592e14",
    bgEdge: "#2d1609",
    cardBg: "#572c12",
    cardAccent: "#f6d594",
    swatchHex: "#874a24",
    ctaBg: "#f6d594",
    ctaText: "#2c1406",
    threeBodyHex: 0xd1ad7d,
    threeAccentHex: 0xc59745,
    buildDesign: (customName) =>
      buildStampDefaultDesign("walnut-craft", customName),
  },
  {
    id: "cobalt-press",
    indexLabel: "03",
    watermark: "SELF-INK",
    eyebrow: "03 — AUTOMATIC DESK PRESS",
    title: "Cobalt Press",
    tagline: "ENGINEERED FOR BILLING DESKS.",
    description:
      "CNC-styled side rails and crystal acrylic alignment base flip the die onto a built-in ink pad after every press for crisp high-volume paperwork.",
    stampType: "self-inking",
    typeLabel: "Self-inking",
    filterCategory: "self-inking",
    bestFor: "Daily billing",
    inkMethod: "180° flip built-in ink pad",
    mountSubtitle: "Auto-flip · Fast desk",
    shape: "rectangle",
    defaultWidthMm: 58,
    defaultHeightMm: 22,
    defaultInk: "blue",
    specPills: ["58 × 22 MM", "180° FLIP DIE", "SWAPPABLE PAD"],
    sampleSizeLabel: "58 × 22 mm",
    image: "/stamps/cobalt-press-self-inking-stamp.png",
    imageAlt:
      "Cobalt Press self-inking rectangular desk stamp in cobalt blue with clear alignment skirt and built-in 180-degree flip ink pad",
    has360View: true,
    shaderDeep: "#030816",
    shaderMid: "#0B1F52",
    shaderHighlight: "#2A55B8",
    bgCenter: "#1f4185",
    bgMid: "#142b5c",
    bgEdge: "#0a1636",
    cardBg: "#132957",
    cardAccent: "#c2dcff",
    swatchHex: "#204691",
    ctaBg: "#cfe2ff",
    ctaText: "#0b1a3d",
    threeBodyHex: 0x294fa3,
    threeAccentHex: 0x2b55b8,
    buildDesign: (customName) =>
      buildStampDefaultDesign("cobalt-press", customName),
  },
  {
    id: "crimson-seal",
    indexLabel: "04",
    watermark: "ROUND SEAL",
    eyebrow: "04 — OFFICIAL COMPANY SEAL",
    title: "Crimson Seal",
    tagline: "CURVED TYPE AROUND THE RIM.",
    description:
      "Cylindrical anodized barrel with a brushed gold waist ring built for official round company seals, director stamps, and curved top-and-bottom layouts.",
    stampType: "pre-inked",
    typeLabel: "Pre-inked round",
    filterCategory: "pre-inked",
    bestFor: "Round company seals",
    inkMethod: "Built-in micro-porous round die",
    mountSubtitle: "Round barrel · Curved text",
    shape: "round",
    defaultWidthMm: 45,
    defaultHeightMm: 45,
    defaultInk: "red",
    specPills: ["45 MM ROUND", "CURVED RIM TEXT", "DOUBLE BORDER"],
    sampleSizeLabel: "45 mm round",
    image: "/stamps/crimson-seal-round-pre-inked-stamp.png",
    imageAlt:
      "Crimson Seal 45 mm round pre-inked company seal stamp with crimson anodized barrel and brushed gold ring",
    has360View: true,
    shaderDeep: "#140305",
    shaderMid: "#4A0B14",
    shaderHighlight: "#A02A36",
    bgCenter: "#841c23",
    bgMid: "#5b1016",
    bgEdge: "#2d0609",
    cardBg: "#5e1117",
    cardAccent: "#ffcdc7",
    swatchHex: "#962028",
    ctaBg: "#ffd4ce",
    ctaText: "#36070b",
    threeBodyHex: 0x1e191b,
    threeAccentHex: 0xb92c34,
    buildDesign: (customName) =>
      buildStampDefaultDesign("crimson-seal", customName),
  },

  // =========================================================================
  // NEW 4 BUILDS (05 AMBER DATER · 06 SLATE POCKET · 07 VIOLET COUNTER · 08 IVORY EMBOSSER)
  // =========================================================================
  {
    id: "amber-dater",
    indexLabel: "05",
    watermark: "DATE BAND",
    eyebrow: "05 — SELF-INKING DATE STAMP",
    title: "Amber Dater",
    tagline: "DIAL THE DATE. STAMP IN ONE PRESS.",
    description:
      "Heavy steel frame with knurled rubber day-month-year bands centred between your custom upper and lower text lines, fed by a built-in ink pad.",
    stampType: "date-stamp",
    typeLabel: "Date stamp",
    filterCategory: "date-number",
    bestFor: "Received and paid marks",
    inkMethod: "Built-in pad with adjustable date bands",
    mountSubtitle: "Adjustable date bands",
    shape: "rectangle",
    defaultWidthMm: 58,
    defaultHeightMm: 22,
    defaultInk: "red",
    specPills: ["58 × 22 MM", "ADJUSTABLE DATE", "BUILT-IN PAD"],
    sampleSizeLabel: "58 × 22 mm",
    image: "/stamps/amber-dater-date-stamp.png",
    imageAlt:
      "Amber Dater heavy-duty self-inking date stamp with adjustable day-month-year rubber wheels and 58 x 22 mm custom text plate",
    has360View: true,
    reservedZone: {
      kind: "date",
      label: "Date band area",
      sampleText: "27 DEC 2026",
      widthMm: 30,
      heightMm: 6.2,
    },
    shaderDeep: "#140A02",
    shaderMid: "#4A2806",
    shaderHighlight: "#A8641A",
    bgCenter: "#8c4a0d",
    bgMid: "#633308",
    bgEdge: "#2d1604",
    cardBg: "#5d3007",
    cardAccent: "#fde2b0",
    swatchHex: "#9b520f",
    ctaBg: "#fde2b0",
    ctaText: "#2c1604",
    threeBodyHex: 0x7c3f0a,
    threeAccentHex: 0xc2781e,
    buildDesign: (customName) =>
      buildStampDefaultDesign("amber-dater", customName),
  },
  {
    id: "slate-pocket",
    indexLabel: "06",
    watermark: "POCKET",
    eyebrow: "06 — FOLDING POCKET SELF-INKER",
    title: "Slate Pocket",
    tagline: "SLIM CLIP-ON PRECISION ANYWHERE.",
    description:
      "Compact folding self-inking body with brushed steel pocket clip and sealed internal pad. Slides open in one hand for clinical rounds and site visits.",
    stampType: "pocket-self-inking",
    typeLabel: "Pocket self-inking",
    filterCategory: "self-inking",
    bestFor: "Doctors and field staff",
    inkMethod: "Built-in pad in a folding body",
    mountSubtitle: "Folding pocket clip",
    shape: "rectangle",
    defaultWidthMm: 38,
    defaultHeightMm: 14,
    defaultInk: "blue",
    specPills: ["38 × 14 MM", "FOLDING BODY", "POCKET CLIP"],
    sampleSizeLabel: "38 × 14 mm",
    image: "/stamps/slate-pocket-folding-stamp.png",
    imageAlt:
      "Slate Pocket compact folding self-inking stamp with brushed steel pocket clip and 38 x 14 mm impression window",
    has360View: true,
    compactMinFontPt: 7,
    shaderDeep: "#06090D",
    shaderMid: "#1B2632",
    shaderHighlight: "#4C6072",
    bgCenter: "#3f4c5e",
    bgMid: "#2a3441",
    bgEdge: "#141a22",
    cardBg: "#28323f",
    cardAccent: "#dbe7f5",
    swatchHex: "#445266",
    ctaBg: "#e2ebf5",
    ctaText: "#141a22",
    threeBodyHex: 0x3a4452,
    threeAccentHex: 0x70839c,
    buildDesign: (customName) =>
      buildStampDefaultDesign("slate-pocket", customName),
  },
  {
    id: "violet-counter",
    indexLabel: "07",
    watermark: "NUMBERING",
    eyebrow: "07 — 6-DIGIT NUMBERING STAMP",
    title: "Violet Counter",
    tagline: "SEQUENTIAL SERIALS ON EVERY PRESS.",
    description:
      "Chrome steel yoke housing six engraved rotating number bands with built-in re-inking pad, leaving room above and below for your prefix or voucher title.",
    stampType: "numbering-stamp",
    typeLabel: "Numbering stamp",
    filterCategory: "date-number",
    bestFor: "Invoice and serial numbers",
    inkMethod: "Built-in pad with rotating number bands",
    mountSubtitle: "6 rotating number bands",
    shape: "rectangle",
    defaultWidthMm: 47,
    defaultHeightMm: 18,
    defaultInk: "violet",
    specPills: ["47 × 18 MM", "6-DIGIT BANDS", "BUILT-IN PAD"],
    sampleSizeLabel: "47 × 18 mm",
    image: "/stamps/violet-counter-numbering-stamp.png",
    imageAlt:
      "Violet Counter 6-digit self-inking numbering stamp with steel frame, rotating serial wheels, and 47 x 18 mm custom plate",
    has360View: true,
    reservedZone: {
      kind: "counter",
      label: "6-digit number area",
      sampleText: "001248",
      widthMm: 22,
      heightMm: 5.8,
    },
    shaderDeep: "#0A0418",
    shaderMid: "#2A1260",
    shaderHighlight: "#6A42C2",
    bgCenter: "#4d2da1",
    bgMid: "#331c6e",
    bgEdge: "#170c36",
    cardBg: "#311a69",
    cardAccent: "#e4d8ff",
    swatchHex: "#5533b3",
    ctaBg: "#e8ddff",
    ctaText: "#1a0d3d",
    threeBodyHex: 0x3b2278,
    threeAccentHex: 0x7654d4,
    buildDesign: (customName) =>
      buildStampDefaultDesign("violet-counter", customName),
  },
  {
    id: "ivory-embosser",
    indexLabel: "08",
    watermark: "EMBOSSER",
    eyebrow: "08 — BLIND PAPER SEAL EMBOSSER",
    title: "Ivory Embosser",
    tagline: "RAISED PAPER RELIEF. ZERO INK.",
    description:
      "Warm ivory lever press with precision-milled 40 mm solid brass jaws that crimp crisp tactile blind seals into certificates, diplomas, and heavy letterheads.",
    stampType: "embosser",
    typeLabel: "Embosser",
    filterCategory: "embosser",
    bestFor: "Certificates and letterheads",
    inkMethod: "No ink — raised paper impression",
    mountSubtitle: "Inkless · Raised paper seal",
    shape: "round",
    defaultWidthMm: 40,
    defaultHeightMm: 40,
    defaultInk: "black",
    specPills: ["40 MM ROUND", "SOLID BRASS DIE", "NO INK NEEDED"],
    sampleSizeLabel: "40 mm round",
    image: "/stamps/ivory-embosser-paper-seal.png",
    imageAlt:
      "Ivory Embosser inkless handheld paper seal embosser with warm ivory lever handle and 40 mm solid brass die jaws",
    has360View: true,
    isInkless: true,
    lightCard: true,
    shaderDeep: "#B79C73",
    shaderMid: "#EADCC2",
    shaderHighlight: "#FAF4E8",
    bgCenter: "#FAF4E8",
    bgMid: "#E6D5B8",
    bgEdge: "#B99E76",
    cardBg: "#efe8da",
    cardAccent: "#7c5b22",
    swatchHex: "#c9a86a",
    ctaBg: "#231d14",
    ctaText: "#fbf8f1",
    threeBodyHex: 0xf0e7d8,
    threeAccentHex: 0xb8924a,
    buildDesign: (customName) =>
      buildStampDefaultDesign("ivory-embosser", customName),
  },
];

export const HOME_HERO_UNIVERSES: StampUniverse[] = STAMP_UNIVERSES.slice(0, 4);

export function getStampUniverseById(id?: string | null): StampUniverse | undefined {
  if (!id) return undefined;
  return STAMP_UNIVERSES.find((u) => u.id === id);
}

export function getStampUniverseForDesign(doc: {
  editionId?: string;
  stampType: StampType;
  shape: StampShape;
}): StampUniverse {
  if (doc.editionId) {
    const exact = STAMP_UNIVERSES.find((u) => u.id === doc.editionId);
    if (exact) return exact;
  }
  if (doc.stampType === "date-stamp") {
    return STAMP_UNIVERSES.find((u) => u.id === "amber-dater")!;
  }
  if (doc.stampType === "pocket-self-inking") {
    return STAMP_UNIVERSES.find((u) => u.id === "slate-pocket")!;
  }
  if (doc.stampType === "numbering-stamp") {
    return STAMP_UNIVERSES.find((u) => u.id === "violet-counter")!;
  }
  if (doc.stampType === "embosser") {
    return STAMP_UNIVERSES.find((u) => u.id === "ivory-embosser")!;
  }
  if (doc.stampType === "rubber") {
    return STAMP_UNIVERSES.find((u) => u.id === "walnut-craft")!;
  }
  if (doc.stampType === "self-inking") {
    return STAMP_UNIVERSES.find((u) => u.id === "cobalt-press")!;
  }
  if (doc.shape === "round") {
    return STAMP_UNIVERSES.find((u) => u.id === "crimson-seal")!;
  }
  return STAMP_UNIVERSES[0];
}
