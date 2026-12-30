/**
 * Printable single-colour SVG icons & round-seal separators for Stamp Studio.
 * Intentionally excludes government emblems, Indian State Emblem, and bank logos.
 */

export interface PrintableIconDef {
  id: string;
  label: string;
  category: "business" | "shipping" | "separator" | "lifestyle";
  keywords: string[];
  /** SVG path/shape primitives in a 0..24 viewBox (rendered strictly in stamp ink colour) */
  viewBox: string;
  paths: {
    d: string;
    fill?: boolean;
    strokeWidth?: number;
  }[];
}

export const PRINTABLE_ICONS: PrintableIconDef[] = [
  {
    id: "tick",
    label: "Tick",
    category: "business",
    keywords: ["check", "ok", "verified", "approved", "done", "tick"],
    viewBox: "0 0 24 24",
    paths: [{ d: "M4 12.5l5.2 5.2L20 6.8", strokeWidth: 2.6 }],
  },
  {
    id: "cross",
    label: "Cross",
    category: "business",
    keywords: ["cancel", "reject", "no", "x", "cross", "void"],
    viewBox: "0 0 24 24",
    paths: [{ d: "M5 5l14 14M19 5L5 19", strokeWidth: 2.6 }],
  },
  {
    id: "phone",
    label: "Phone",
    category: "business",
    keywords: ["call", "mobile", "telephone", "contact", "phone"],
    viewBox: "0 0 24 24",
    paths: [
      {
        d: "M6.5 3.5h3l1.6 4-2 1.6a13 13 0 0 0 5.8 5.8l1.6-2 4 1.6v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z",
        strokeWidth: 2,
      },
    ],
  },
  {
    id: "email",
    label: "Email",
    category: "business",
    keywords: ["mail", "envelope", "contact", "email", "inbox"],
    viewBox: "0 0 24 24",
    paths: [
      { d: "M3 6h18v12H3z", strokeWidth: 2 },
      { d: "M3 7l9 6 9-6", strokeWidth: 2 },
    ],
  },
  {
    id: "location",
    label: "Location",
    category: "business",
    keywords: ["pin", "map", "address", "shop", "location"],
    viewBox: "0 0 24 24",
    paths: [
      {
        d: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z",
        strokeWidth: 2,
      },
      { d: "M12 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z", fill: true },
    ],
  },
  {
    id: "truck",
    label: "Truck",
    category: "shipping",
    keywords: ["delivery", "dispatch", "courier", "shipping", "truck"],
    viewBox: "0 0 24 24",
    paths: [
      { d: "M2 6h12v10H2z", strokeWidth: 2 },
      { d: "M14 9h4.5l3 3.5V16H14", strokeWidth: 2 },
      { d: "M6.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", fill: true },
      { d: "M17.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", fill: true },
    ],
  },
  {
    id: "fragile",
    label: "Fragile",
    category: "shipping",
    keywords: ["glass", "handle with care", "break", "packaging", "fragile"],
    viewBox: "0 0 24 24",
    paths: [
      { d: "M7 3h10l-1 7a4 4 0 0 1-8 0L7 3z", strokeWidth: 2 },
      { d: "M12 14v7M8 21h8", strokeWidth: 2 },
      { d: "M11.5 3l-1.2 3 2.2 1.2-1 2.3", strokeWidth: 1.5 },
    ],
  },
  {
    id: "this-side-up",
    label: "This side up",
    category: "shipping",
    keywords: ["arrows", "up", "box", "cargo", "this side up", "packaging"],
    viewBox: "0 0 24 24",
    paths: [
      { d: "M8 16V5M4.8 8.2L8 5l3.2 3.2", strokeWidth: 2.1 },
      { d: "M16 16V5M12.8 8.2L16 5l3.2 3.2", strokeWidth: 2.1 },
      { d: "M4 20h16", strokeWidth: 2.4 },
    ],
  },
  {
    id: "recycle",
    label: "Recycle",
    category: "shipping",
    keywords: ["eco", "green", "paper", "box", "recycle"],
    viewBox: "0 0 24 24",
    paths: [
      { d: "M7 10l4.5-6.5L15 8.5", strokeWidth: 2 },
      { d: "M14 5.5l1.3 3.2-3.4.3", strokeWidth: 1.8 },
      { d: "M16.5 11.5L20 17.5h-6", strokeWidth: 2 },
      { d: "M15.8 15.2L13.5 17.5l2.3 2.2", strokeWidth: 1.8 },
      { d: "M10.5 17.5H4l3-5.2", strokeWidth: 2 },
      { d: "M4.5 13.8l2.5-1.5.5 2.8", strokeWidth: 1.8 },
    ],
  },
  {
    id: "scissors",
    label: "Scissors",
    category: "lifestyle",
    keywords: ["cut", "tailor", "craft", "salon", "scissors"],
    viewBox: "0 0 24 24",
    paths: [
      { d: "M6.5 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", strokeWidth: 2 },
      { d: "M6.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", strokeWidth: 2 },
      { d: "M8.8 7.6L19.5 17.5M8.8 16.4L19.5 6.5", strokeWidth: 2 },
    ],
  },
  {
    id: "heart",
    label: "Heart",
    category: "lifestyle",
    keywords: ["love", "thank you", "handmade", "gift", "heart"],
    viewBox: "0 0 24 24",
    paths: [
      {
        d: "M12 20.5s-7.5-4.7-9-9.2C1.9 7.8 4.4 4.5 7.8 4.5c2 0 3.4 1.1 4.2 2.4.8-1.3 2.2-2.4 4.2-2.4 3.4 0 5.9 3.3 4.8 6.8-1.5 4.5-9 9.2-9 9.2z",
        fill: true,
      },
    ],
  },
  {
    id: "leaf",
    label: "Leaf",
    category: "lifestyle",
    keywords: ["organic", "herbal", "eco", "natural", "leaf"],
    viewBox: "0 0 24 24",
    paths: [
      {
        d: "M5 19C5 10.5 11.5 5 20 4c-.8 8.5-6.2 15-15 15z",
        strokeWidth: 2,
      },
      { d: "M5 19l9.5-9.5", strokeWidth: 1.8 },
    ],
  },
  // Round-seal separators
  {
    id: "star",
    label: "Star separator",
    category: "separator",
    keywords: ["star", "seal", "separator", "round", "rating"],
    viewBox: "0 0 24 24",
    paths: [
      {
        d: "M12 2.5l2.7 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8 6.3 20l1.4-6.4L2.8 9.2l6.5-.7L12 2.5z",
        fill: true,
      },
    ],
  },
  {
    id: "dot",
    label: "Dot separator",
    category: "separator",
    keywords: ["dot", "bullet", "circle", "separator", "round"],
    viewBox: "0 0 24 24",
    paths: [{ d: "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z", fill: true }],
  },
  {
    id: "diamond",
    label: "Diamond separator",
    category: "separator",
    keywords: ["diamond", "rhombus", "separator", "round"],
    viewBox: "0 0 24 24",
    paths: [{ d: "M12 3l8 9-8 9-8-9 8-9z", fill: true }],
  },
];

export function getIconById(iconId: string): PrintableIconDef {
  return (
    PRINTABLE_ICONS.find((i) => i.id === iconId) ?? PRINTABLE_ICONS[0]
  );
}
