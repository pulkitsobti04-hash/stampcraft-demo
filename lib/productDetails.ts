import { STAMP_UNIVERSES, StampUniverse } from "./stampUniverses";

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ProductSizeOption {
  label: string;
  typicalUse: string;
}

export interface ProductDetailProfile {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  sampleSizes: ProductSizeOption[];
  bestUses: string[];
  whoShouldNotChoose: string[];
  careTips: string[];
  faqs: ProductFaq[];
  relatedIds: string[];
  recommendedGuideSlug: string;
  recommendedGuideTitle: string;
}

export const PRODUCT_DETAILS: Record<string, ProductDetailProfile> = {
  "emerald-flash": {
    slug: "emerald-flash",
    seoTitle: "Emerald Flash Pre-Inked Stamp (47 × 18 mm)",
    seoDescription:
      "Custom pre-inked flash gel stamp (47 × 18 mm sample size) for crisp company logos, signatures, and letterheads. Compare sizes, care tips, and design live.",
    sampleSizes: [
      { label: "38 × 14 mm (Sample)", typicalUse: "Compact 2-line name & designation" },
      { label: "47 × 18 mm (Default sample)", typicalUse: "Authorised signatory + company name" },
      { label: "58 × 22 mm (Sample)", typicalUse: "Logo + 3-line GST or office block" },
      { label: "70 × 30 mm (Sample)", typicalUse: "Detailed invoice & bank details block" },
    ],
    bestUses: [
      "Company logos with thin lines or clean vector icons where crisp edges matter.",
      "Authorised signatory, proprietor, and director desk stamps on uncoated office paper.",
      "Quiet, low-effort stamping without a separate ink pad on the table.",
    ],
    whoShouldNotChoose: [
      "Do not choose a pre-inked stamp for glossy laminated cartons, plastic pouches, or fabric — oil-based flash ink smudges on non-porous surfaces (pick Walnut Heritage with a quick-dry pad instead).",
      "Skip if you switch ink colours often; a pre-inked die stays locked to its first ink colour.",
    ],
    careTips: [
      "Snap the protective dust cap back on immediately after use so paper dust does not clog the micro-porous gel surface.",
      "Store flat and away from direct sunlight or heater vents so ink stays evenly distributed.",
      "Refill only with flash/pre-inked oil-based ink in the exact same colour — never pour water-based ink into a pre-inked die.",
    ],
    faqs: [
      {
        question: "How does a pre-inked stamp produce sharper logos than a regular stamp?",
        answer:
          "Instead of striking a separate cloth pad, a flash-exposed micro-porous foam die holds oil-based ink directly inside microscopic pores and transfers it evenly onto paper with light downward pressure.",
      },
      {
        question: "Can I refill the Emerald Flash when impressions start looking light?",
        answer:
          "Yes. Add a few drops of matching flash ink through the refill ports (or directly onto the die surface depending on the mount) and let it absorb for several hours before wiping excess ink on scrap paper. Exact impression counts before refilling vary by shop and paper stock (sample range: several thousand presses).",
      },
      {
        question: "What minimum text size works cleanly on a 47 × 18 mm pre-inked stamp?",
        answer:
          "Aim for at least 7–8 pt for crisp everyday reading and 6 pt as a hard floor (sample studio tolerance). Script or signature fonts should stay at 10 pt or bigger so fine hairlines print clearly.",
      },
    ],
    relatedIds: ["cobalt-press", "crimson-seal", "walnut-craft"],
    recommendedGuideSlug: "pre-inked-vs-self-inking-vs-rubber-stamps",
    recommendedGuideTitle: "Pre-inked vs self-inking vs rubber stamps: which one to choose",
  },
  "walnut-craft": {
    slug: "walnut-craft",
    seoTitle: "Walnut Heritage Wooden Rubber Stamp (58 × 22 mm)",
    seoDescription:
      "Deep-etched rubber die mounted on turned walnut with brass ferrule (58 × 22 mm sample). Ideal for kraft boxes, fabric bags, and custom ink colours.",
    sampleSizes: [
      { label: "47 × 18 mm (Sample)", typicalUse: "Compact packaging or return address" },
      { label: "58 × 22 mm (Default sample)", typicalUse: "GST & 3–4 line shop address seal" },
      { label: "70 × 30 mm (Sample)", typicalUse: "Full GSTIN, address & dispatch block" },
      { label: "90 × 45 mm (Sample)", typicalUse: "Large kraft carton & courier branding" },
    ],
    bestUses: [
      "Stamping kraft paper bags, corrugated mailer boxes, cotton pouches, and craft tags.",
      "Switching freely between ink colours or specialty quick-dry, waterproof, and textile pads.",
      "Large or bold layouts where mechanical self-inking housings cannot fit the footprint.",
    ],
    whoShouldNotChoose: [
      "Skip if your billing counter stamps hundreds of invoices per hour — dipping on a separate pad slows rapid repetitive desk work (pick Cobalt Press instead).",
      "Not ideal for carrying loose in a shirt pocket without a pouch because residual ink stays exposed on the rubber face.",
    ],
    careTips: [
      "Wipe the rubber die gently on a damp lint-free cloth after each session, especially before switching ink colours.",
      "Never soak the walnut wood handle in water or harsh solvents; wipe the timber dry if ink splatters on it.",
      "Keep external ink pads closed flat when idle so the pad does not dry out.",
    ],
    faqs: [
      {
        question: "Does Walnut Heritage come with an ink pad built inside?",
        answer:
          "No. Traditional wooden rubber stamps pair with a separate external ink pad, which lets you choose standard water-based office pads, archival pads, textile ink, or quick-dry solvent pads for coated packaging.",
      },
      {
        question: "Can I use one wooden stamp with multiple ink colours?",
        answer:
          "Yes. Clean the rubber die thoroughly on a damp cloth and blot it dry on scrap paper before pressing onto a second colour pad so the lighter pad does not get contaminated.",
      },
      {
        question: "Why choose deep-etched rubber for cardboard and textured paper?",
        answer:
          "Deep rubber relief keeps the background well clear of uneven kraft fibres and corrugated flutes, reducing unwanted edge smudges on textured packaging.",
      },
    ],
    relatedIds: ["emerald-flash", "cobalt-press", "amber-dater"],
    recommendedGuideSlug: "stamp-care-re-inking-cleaning-storage",
    recommendedGuideTitle: "Stamp care: re-inking, cleaning and storage",
  },
  "cobalt-press": {
    slug: "cobalt-press",
    seoTitle: "Cobalt Press Self-Inking Desk Stamp (58 × 22 mm)",
    seoDescription:
      "Fast 180-degree flip self-inking office stamp (58 × 22 mm sample) with swappable ink pad and clear alignment skirt for daily billing and dispatch.",
    sampleSizes: [
      { label: "38 × 14 mm (Sample)", typicalUse: "2-line designation or PAID mark" },
      { label: "47 × 18 mm (Sample)", typicalUse: "3-line company & desk seal" },
      { label: "58 × 22 mm (Default sample)", typicalUse: "4-line billing, GSTIN & dispatch" },
      { label: "70 × 30 mm (Sample)", typicalUse: "Full address + bank/GST block" },
    ],
    bestUses: [
      "High-volume billing counters, dispatch desks, and warehouse challans.",
      "One-handed stamping on stacks of invoices, delivery notes, and office registers.",
      "Clean alignment inside narrow form boxes using the clear bottom positioning frame.",
    ],
    whoShouldNotChoose: [
      "Skip if you need ultra-fine halftone logos or hairline script signatures — Emerald Flash pre-inked dies reproduce finer strokes.",
      "Avoid on glossy laminated surfaces or curved bottles where standard water-based self-inking pads slip or smear.",
    ],
    careTips: [
      "Lock the housing slightly depressed only while sliding out the ink pad cartridge; store unlocked so the die rests evenly on the pad.",
      "Replace or re-ink the snap-out pad using water-based self-inking stamp ink (never oil-based flash ink).",
      "Clear paper lint from the side rails occasionally with a dry soft brush.",
    ],
    faqs: [
      {
        question: "How is a self-inking stamp different from a pre-inked stamp?",
        answer:
          "A self-inking stamp has a spring-loaded rubber die that flips 180 degrees against an internal water-based pad between every press. It is built for fast repetitive desk work and uses inexpensive snap-out replacement pads.",
      },
      {
        question: "Can I swap the ink colour later on Cobalt Press?",
        answer:
          "Yes, if you clean the rubber plate thoroughly first and slide in a fresh replacement cartridge pad of the new colour.",
      },
      {
        question: "How many lines fit comfortably on the 58 × 22 mm size?",
        answer:
          "Usually 3 to 4 crisp lines at 8–11 pt fit comfortably with clean breathing room around the border. If you need a 5- or 6-line full GST and street address block, step up to 70 × 30 mm (sample size).",
      },
    ],
    relatedIds: ["emerald-flash", "amber-dater", "slate-pocket"],
    recommendedGuideSlug: "what-to-put-on-company-gst-address-stamp",
    recommendedGuideTitle: "What to put on a company, GST or address stamp",
  },
  "crimson-seal": {
    slug: "crimson-seal",
    seoTitle: "Crimson Seal Round Pre-Inked Company Stamp (45 mm)",
    seoDescription:
      "45 mm round pre-inked company seal with curved top and bottom rim text and double border. Design official director, LLP, and studio seals online.",
    sampleSizes: [
      { label: "32 mm round (Sample)", typicalUse: "Compact initials, monogram or quality mark" },
      { label: "40 mm round (Sample)", typicalUse: "Standard round seal for short company names" },
      { label: "45 mm round (Default sample)", typicalUse: "Company name on top arc + city/PIN below" },
      { label: "52 mm round (Sample)", typicalUse: "Longer legal names, registration numbers & logo" },
    ],
    bestUses: [
      "Round company seals with curved top and bottom text and a centred designation (such as Director or Partner).",
      "Brand quality-checked, verified, and studio workshop seals on letterheads and certificates.",
      "Clean bilingual English-and-Hindi circular seals using fine micro-porous gel reproduction.",
    ],
    whoShouldNotChoose: [
      "Skip if your layout is mainly a long 4-line street address or GSTIN table — rectangular stamps (Cobalt Press or Walnut Heritage) keep multi-line addresses far easier to read.",
      "Do not use on coated glossy cartons where oil-based flash ink takes too long to dry.",
    ],
    careTips: [
      "Always press straight down on a flat padded desk surface (a thin notebook under the sheet helps round seals print evenly all around the ring).",
      "Keep the bottom cap seated tightly between uses to protect the circular gel face from dust.",
      "Top up only with matching-colour flash ink drops when the outer ring begins to lighten.",
    ],
    faqs: [
      {
        question: "How many characters fit around the rim of a 45 mm round stamp?",
        answer:
          "Around 22 to 32 characters along the top arc at 8–9 pt stay legible without crowding. Longer company names should step up to 50–52 mm diameter (sample recommendation) or use a cleaner condensed font.",
      },
      {
        question: "Is a round company seal legally mandatory in India?",
        answer:
          "Requirements vary by entity type, bank, and document. Under the Companies (Amendment) Act, 2015, a common seal became optional for many Indian companies, though banks, tenders, and counterparties still request rubber seals in practice. Always confirm exact wording with your Chartered Accountant (CA), Company Secretary, or bank.",
      },
      {
        question: "Can I add stars or dots between the top and bottom curved text?",
        answer:
          "Yes. Open Crimson Seal in the Designer, switch to the Elements tab, and drop star, dot, or diamond separators onto the left and right rim positions.",
      },
    ],
    relatedIds: ["ivory-embosser", "emerald-flash", "cobalt-press"],
    recommendedGuideSlug: "round-seal-layout-guide",
    recommendedGuideTitle: "Round seal layout guide: curved text, spacing and minimum text size",
  },
  "amber-dater": {
    slug: "amber-dater",
    seoTitle: "Amber Dater Self-Inking Date Stamp (58 × 22 mm)",
    seoDescription:
      "Adjustable self-inking date stamp (58 × 22 mm sample) with rotating DD MMM YYYY bands and custom upper/lower text for RECEIVED, PAID, and dispatch logs.",
    sampleSizes: [
      { label: "47 × 18 mm (Sample)", typicalUse: "Compact 1-line header + date band" },
      { label: "58 × 22 mm (Default sample)", typicalUse: "Custom header, centre date band & desk footer" },
      { label: "68 × 30 mm (Sample)", typicalUse: "Multi-line accounts voucher + date band" },
    ],
    bestUses: [
      "Marking RECEIVED, PAID, DISPATCHED, or CHECKED alongside today's date in one click.",
      "Accounts payable trays, courier inward registers, pharmacy logs, and office mailrooms.",
      "Standardising date stamps cleanly so handwritten dates are never misread during audits.",
    ],
    whoShouldNotChoose: [
      "Skip if you want a large centred logo or multi-line address block — the mechanical date wheels permanently reserve a clear strip across the centre of the stamp.",
      "Not suited for pocket travel; choose Slate Pocket if you need a compact field stamp.",
    ],
    careTips: [
      "Use the knurled plastic thumb wheels (never fingernails directly on the rubber digits) to advance the day, month, and year cleanly.",
      "Wipe dried ink buildup off the date bands with a slightly damp cloth every few weeks so numerals stay sharp.",
      "Re-ink the internal pad with water-based self-inking ink or replace the snap-in pad cartridge.",
    ],
    faqs: [
      {
        question: "Why does the Designer show a reserved box in the middle of Amber Dater?",
        answer:
          "That 30 × 6.2 mm centre window marks the physical cutout where the adjustable rubber date bands sit. The live Print Check warns you if any custom text or icon overlaps the date wheels.",
      },
      {
        question: "Can I put custom text both above and below the date?",
        answer:
          "Yes. Typical layouts place a bold action word like RECEIVED or PAID above the date band and your company or department name below it.",
      },
      {
        question: "How many years do the date bands usually cover?",
        answer:
          "Most office dater wheels cover roughly 10 to 12 years from manufacture (sample specification — confirm exact year range with the shop before ordering).",
      },
    ],
    relatedIds: ["violet-counter", "cobalt-press", "walnut-craft"],
    recommendedGuideSlug: "stamp-size-guide-mm",
    recommendedGuideTitle: "Stamp size guide in mm, with to-scale diagrams",
  },
  "slate-pocket": {
    slug: "slate-pocket",
    seoTitle: "Slate Pocket Folding Self-Inking Stamp (38 × 14 mm)",
    seoDescription:
      "Compact 38 × 14 mm folding pocket self-inking stamp with clip for doctors, engineers, chartered accountants, and field staff.",
    sampleSizes: [
      { label: "38 × 14 mm (Default sample)", typicalUse: "2 to 3 crisp lines: name, degree & reg. no." },
      { label: "47 × 18 mm (Sample)", typicalUse: "3 to 4 lines: name, clinic & contact" },
    ],
    bestUses: [
      "Doctors, physiotherapists, and consultants carrying a clean stamp on hospital rounds.",
      "Site engineers, auditors, CAs, and field supervisors signing inspection sheets away from a desk.",
      "One-handed pocket clipping with a sealed body that keeps ink off shirts and bags.",
    ],
    whoShouldNotChoose: [
      "Skip if you need a full 5-line street address, QR code, or detailed company crest — 38 × 14 mm is intentionally compact for 2–3 short lines.",
      "Not meant for high-speed desk batching of hundreds of bills; Cobalt Press is sturdier for fixed counter work.",
    ],
    careTips: [
      "Always fold the body fully shut until it clicks so the internal pad stays sealed from dry air and lint.",
      "Keep designs to 2 or 3 concise lines at 7 pt or larger (the Designer enforces compact pocket tolerances automatically).",
      "Press on a flat surface such as a clipboard rather than loose sheets held in mid-air.",
    ],
    faqs: [
      {
        question: "Will a pocket stamp leak ink inside my coat pocket or laptop bag?",
        answer:
          "No, as long as the folding housing is closed properly. The rubber die stays tucked against the internal pad inside a sealed shell.",
      },
      {
        question: "How many lines of text fit cleanly on 38 × 14 mm?",
        answer:
          "Two to three short lines (for example: Name, Qualification/Designation, and Registration Number) at 7–9 pt give the cleanest result. Squeezing four or more lines crowds the small die.",
      },
      {
        question: "Can doctors include a registration number on Slate Pocket?",
        answer:
          "Yes — that is its most common layout. Confirm the exact details required on prescriptions with your state medical council or clinic guidelines.",
      },
    ],
    relatedIds: ["cobalt-press", "emerald-flash", "amber-dater"],
    recommendedGuideSlug: "stamp-size-guide-mm",
    recommendedGuideTitle: "Stamp size guide in mm, with to-scale diagrams",
  },
  "violet-counter": {
    slug: "violet-counter",
    seoTitle: "Violet Counter 6-Digit Numbering Stamp (47 × 18 mm)",
    seoDescription:
      "Self-inking 6-digit numbering stamp (47 × 18 mm sample) with rotating serial bands and custom text above and below for invoices, tokens, and batch tracking.",
    sampleSizes: [
      { label: "47 × 18 mm (Default sample)", typicalUse: "Prefix/title + 6-digit rotating serials" },
      { label: "58 × 22 mm (Sample)", typicalUse: "Voucher heading, 6-digit band & department line" },
    ],
    bestUses: [
      "Numbering physical invoice books, delivery challans, job cards, and gate passes.",
      "Tracking manufacturing lot codes, QC batch slips, or repair-shop service tickets.",
      "Pairing a fixed company or department header directly with rotating 6-digit serial numbers.",
    ],
    whoShouldNotChoose: [
      "Skip if you need calendar dates (DD MMM YYYY) instead of numeric serials — choose Amber Dater.",
      "Not suitable for square logos or round seals because the 6-digit wheel housing occupies the middle strip.",
    ],
    careTips: [
      "Advance the rotating wheels carefully without forcing them past sticky ink; wipe the bands clean periodically.",
      "Test one press on scrap paper after changing the number sequence to confirm all six digits align level.",
      "Refill with water-based self-inking ink matched to the pad colour.",
    ],
    faqs: [
      {
        question: "Does Violet Counter leave space for my own text around the 6-digit numbers?",
        answer:
          "Yes. The Designer highlights the reserved 22 × 5.8 mm 6-digit band area in the centre so you can safely position a title above it and a department or branch name below it.",
      },
      {
        question: "Does the number advance automatically or manually?",
        answer:
          "Standard rubber-band numbering stamps use manual thumb wheels so you can set exact invoice or batch codes freely. If you need an all-metal automatic sequential pager, mention it in the Quote notes.",
      },
      {
        question: "What happens if my text overlaps the reserved number band in the Designer?",
        answer:
          "The live Print Check flags an error immediately and gives you a one-tap 'Move clear of band' button so your layout stays production-safe.",
      },
    ],
    relatedIds: ["amber-dater", "cobalt-press", "emerald-flash"],
    recommendedGuideSlug: "what-to-put-on-company-gst-address-stamp",
    recommendedGuideTitle: "What to put on a company, GST or address stamp",
  },
  "ivory-embosser": {
    slug: "ivory-embosser",
    seoTitle: "Ivory Embosser 40 mm Blind Paper Seal (No Ink)",
    seoDescription:
      "Inkless 40 mm round brass-jaw paper embosser for certificates, diplomas, wedding stationery, and heavy letterheads. Raises tactile relief with zero ink.",
    sampleSizes: [
      { label: "40 mm round (Default sample)", typicalUse: "Certificates, diplomas, bookplates & letterheads" },
      { label: "45 mm round (Sample)", typicalUse: "Larger architectural seals & presentation folders" },
    ],
    bestUses: [
      "Raising crisp, inkless tactile seals on training certificates, diplomas, and awards.",
      "Adding a high-craft blind mark to heavy letterheads, invitation envelopes, and studio packaging sleeves.",
      "Creating photocopy-resistant official impressions without ever buying ink refills.",
    ],
    whoShouldNotChoose: [
      "Skip if you stamp thin 60–70 GSM newsprint, carbonless bill books, or corrugated cardboard — embossers work best on crisp 80–160 GSM uncoated paper (sample range) and cannot crimp thick rigid board.",
      "Do not choose if your seal must show up clearly in black-and-white phone scans or photocopies (use Crimson Seal with dark ink instead).",
    ],
    careTips: [
      "Always match the paper orientation (top, bottom, left, or right reach) before ordering so your curved text reads right-side up when crimped from the sheet edge.",
      "Keep the brass die jaws clean and dry; never apply ink or oil to the embossing plates.",
      "Apply one firm, steady squeeze rather than bouncing the handle so paper fibres raise crisply without tearing.",
    ],
    faqs: [
      {
        question: "Does the Ivory Embosser use any ink at all?",
        answer:
          "No. A matched upper and lower solid brass die pinches the paper fibres between them to form a raised 3D relief seal with zero ink, smudges, or refills.",
      },
      {
        question: "What paper thickness works best with a 40 mm handheld embosser?",
        answer:
          "Uncoated papers around 80 to 160 GSM (sample studio guideline) give the sharpest raised impression. Very thin paper can crease, while heavy 300+ GSM card may need a heavier desk press.",
      },
      {
        question: "Can I preview how the inkless raised seal looks before requesting a quote?",
        answer:
          "Yes. Open Ivory Embosser in the Designer — ink colour pads are hidden automatically, and Test Press renders a realistic raised inkless paper relief.",
      },
    ],
    relatedIds: ["crimson-seal", "emerald-flash", "walnut-craft"],
    recommendedGuideSlug: "round-seal-layout-guide",
    recommendedGuideTitle: "Round seal layout guide: curved text, spacing and minimum text size",
  },
};

export function getProductDetailBySlug(slug: string): {
  universe: StampUniverse;
  detail: ProductDetailProfile;
} | null {
  const universe = STAMP_UNIVERSES.find((u) => u.id === slug);
  if (!universe) return null;
  const detail = PRODUCT_DETAILS[universe.id];
  if (!detail) return null;
  return { universe, detail };
}
