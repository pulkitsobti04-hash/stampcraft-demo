export type GuideDiagramType =
  | "none"
  | "size-scale-mm"
  | "round-seal-anatomy"
  | "logo-prep-contrast";

export interface GuideTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface StampGuide {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  readingTimeLabel: string;
  publishedIso: string;
  updatedIso: string;
  seoDescription: string;
  shortAnswer: string;
  sections: GuideSection[];
  table?: GuideTable;
  diagramType: GuideDiagramType;
  relatedSlugs: string[];
  templateId: string;
  templateButtonLabel: string;
  designerQuerySuffix?: string;
}

export const STAMP_GUIDES: StampGuide[] = [
  // =========================================================================
  // GUIDE 1: Pre-inked vs Self-inking vs Rubber
  // =========================================================================
  {
    slug: "pre-inked-vs-self-inking-vs-rubber-stamps",
    title: "Pre-inked vs self-inking vs rubber stamps: which one to choose",
    shortTitle: "Pre-inked vs self-inking vs rubber",
    category: "Buying guide",
    readingTimeLabel: "4 min read",
    publishedIso: "2026-12-01",
    updatedIso: "2026-12-27",
    seoDescription:
      "Compare pre-inked, self-inking, and wooden rubber stamps for Indian small businesses. Learn which stamp fits logos, daily billing, and packaging.",
    shortAnswer:
      "Pick a self-inking stamp for rapid daily billing and dispatch counters, a pre-inked stamp for razor-sharp company logos and director signatures on plain office paper, and a traditional wooden rubber stamp when you stamp kraft boxes, cotton bags, or need to switch ink colours freely.",
    diagramType: "none",
    table: {
      caption:
        "Side-by-side comparison of pre-inked, self-inking, and wooden rubber stamps (impression counts and refill intervals are sample workshop ranges).",
      headers: [
        "Factor",
        "Pre-inked (Flash gel)",
        "Self-inking (Auto-flip)",
        "Wooden rubber (External pad)",
      ],
      rows: [
        [
          "Best everyday job",
          "Fine logos, signatures, round seals",
          "Fast invoice & billing counters",
          "Packaging cartons, cloth bags, oversized seals",
        ],
        [
          "Ink location",
          "Oil-based ink held inside gel die",
          "Water-based snap-out pad inside body",
          "Separate desk ink pad",
        ],
        [
          "Print sharpness",
          "Highest detail for thin strokes",
          "Crisp everyday office text",
          "Strong bold text and large artwork",
        ],
        [
          "Repeat speed",
          "Fast, quiet downward press",
          "Fastest for stacks of 50+ bills",
          "Slower (requires dipping on pad)",
        ],
        [
          "Changing ink colour",
          "Locked to first colour",
          "Possible by cleaning die & swapping pad",
          "Switch colours anytime after wiping die",
        ],
        [
          "Sample refill cadence",
          "Several thousand presses before drops (sample)",
          "Few thousand presses per pad (sample)",
          "Depends on external pad size & ink type",
        ],
      ],
    },
    sections: [
      {
        id: "how-each-mechanism-works",
        heading: "How each stamp mechanism actually works",
        paragraphs: [
          "Many Indian shop owners ask for a rubber stamp when they really mean any custom office stamp. Under the hood, the three common builds transfer ink onto paper in completely different ways, and that mechanical difference determines how clean your logo looks, how fast your billing staff can work, and which surfaces you can stamp cleanly.",
          "A pre-inked flash stamp uses a micro-porous gel die exposed with light so only the artwork pores remain open. Oil-based ink sits inside the foam itself and seeps cleanly onto paper when you press straight down. Because there is no spring flip or cloth pad weave, thin lines and small company emblems print cleanly.",
          "A self-inking stamp holds a vulcanised or polymer rubber die on a spring-loaded flip bar. At rest, the die sits upside down against an internal water-based ink pad. Each downward press rotates the die 180 degrees onto the paper and flips it back onto the pad automatically.",
          "A traditional wooden rubber stamp mounts a deep-etched rubber die on a hardwood handle. It holds no ink on its own; you tap it onto a separate ink pad before each press. That simple structure has survived for over a century because it gives you complete control over ink chemistry and stamp size.",
        ],
      },
      {
        id: "when-to-pick-pre-inked",
        heading: "When a pre-inked stamp is the right choice",
        paragraphs: [
          "Choose a pre-inked stamp if your layout includes a detailed brand logo, fine serif lettering, a director signature, or a circular company seal with curved text around the rim. The micro-porous gel surface reproduces clean edges without the slight ink squish you sometimes see on heavily inked rubber dies.",
          "Pre-inked mounts are also quiet and compact, making them comfortable on client-facing desks, reception counters, and doctor or consultant chambers. Remember two practical limits before ordering: you cannot change the ink colour once the gel is charged, and standard oil-based flash ink dries slowly on glossy laminated paper or plastic courier sleeves.",
        ],
      },
      {
        id: "when-to-pick-self-inking",
        heading: "When a self-inking stamp saves hours every week",
        paragraphs: [
          "If your billing clerk stamps dozens or hundreds of GST invoices, delivery challans, gate passes, or warehouse registers every day, a self-inking mount is built for speed. One hand holds the paper stack while the other stamps rhythmically without moving back and forth to an external pad.",
          "Self-inking stamps also keep desks cleaner because the pad stays enclosed inside the housing. Replacement pads snap out from the side, so refreshing ink takes seconds. Just avoid pouring oil-based flash ink into a water-based self-inking pad — mixing ink bases clogs the pad permanently.",
        ],
      },
      {
        id: "when-to-pick-wooden-rubber",
        heading: "When a traditional wooden rubber stamp still wins",
        paragraphs: [
          "Wooden rubber stamps remain the smartest option for packaging, craft branding, and oversized layouts. Corrugated shipping boxes, kraft paper bags, cotton apparel pouches, and glossy product cartons often need quick-dry solvent ink or fabric ink that cannot run inside standard pre-inked or self-inking bodies.",
          "They are also economical when you need a very large footprint — such as a 70 × 40 mm or 90 × 45 mm carton logo (sample sizes) — or when one studio stamp needs to switch between black, red, and blue pads on different days. If you want an inkless raised mark on thick certificates instead of ink, consider a brass paper embosser.",
        ],
      },
      {
        id: "quick-decision-checklist",
        heading: "Quick decision checklist before you design",
        paragraphs: [
          "Before opening the designer, check three simple questions: what surface are you stamping, how many impressions do you make per day, and how intricate is your artwork. Matching the body to the surface prevents smudging far more reliably than pressing harder.",
        ],
        bullets: [
          "Plain office paper + fine logo or round seal → Pre-inked stamp.",
          "Plain office paper + high-volume billing, RECEIVED, or dispatch → Self-inking or date stamp.",
          "Kraft cartons, cloth bags, glossy sleeves, or multiple ink colours → Wooden rubber stamp with a surface-matched pad.",
          "Heavy certificates or letterheads with zero ink → 40 mm brass paper embosser.",
        ],
      },
    ],
    relatedSlugs: [
      "stamp-size-guide-mm",
      "stamp-care-re-inking-cleaning-storage",
      "how-to-prepare-logo-for-stamp",
    ],
    templateId: "tpl-auth-signatory",
    templateButtonLabel: "Open Authorised Signatory template in Designer",
  },

  // =========================================================================
  // GUIDE 2: Stamp Size Guide in mm (with to-scale diagrams)
  // =========================================================================
  {
    slug: "stamp-size-guide-mm",
    title: "Stamp size guide in mm, with to-scale diagrams",
    shortTitle: "Stamp size guide in mm",
    category: "Sizing & layout",
    readingTimeLabel: "4 min read",
    publishedIso: "2026-12-02",
    updatedIso: "2026-12-27",
    seoDescription:
      "Visual millimetre size guide for Indian business stamps: compare 38×14 mm, 47×18 mm, 58×22 mm, 70×30 mm, and 40–52 mm round seals with diagrams.",
    shortAnswer:
      "Most Indian office stamps fall into four practical rectangular sizes — 38 × 14 mm for 2–3 compact pocket lines, 47 × 18 mm for signatory stamps, 58 × 22 mm for everyday billing and GST blocks, and 70 × 30 mm for full addresses or logos — plus 40 to 52 mm for round company seals (all sample studio sizes).",
    diagramType: "size-scale-mm",
    table: {
      caption:
        "Sample rectangular and round stamp dimensions in millimetres with typical line capacities.",
      headers: [
        "Sample size (mm)",
        "Typical lines",
        "Recommended minimum text",
        "Common Indian business use",
      ],
      rows: [
        ["38 × 14 mm", "2–3 short lines", "7–9 pt (sample)", "Pocket doctor, CA, engineer, PAID mark"],
        ["47 × 18 mm", "2–3 lines", "8–10 pt (sample)", "For [Company] / Authorised Signatory, numbering"],
        ["58 × 22 mm", "3–4 lines", "8–11 pt (sample)", "GSTIN + short address, billing, date stamp"],
        ["70 × 30 mm", "4–6 lines + logo", "7.5–11 pt (sample)", "Full shop address, GSTIN, phone, QR or bilingual"],
        ["40 mm round", "Top + centre + bottom", "7.5–9 pt (sample)", "Short company name seal or 40 mm embosser"],
        ["45–52 mm round", "Full curved rim + centre", "8–10 pt (sample)", "Private Limited / LLP company seal with city"],
      ],
    },
    sections: [
      {
        id: "why-millimetres-matter",
        heading: "Why measuring in millimetres prevents cramped stamps",
        paragraphs: [
          "The most common mistake first-time buyers make is picking a tiny mount and trying to squeeze five lines of text inside it. On a computer screen, 5 pt text looks sharp because you can zoom in; on uncoated office paper, ink spreads slightly into paper fibres and small enclosed letters such as e, a, and 8 close up into solid blobs.",
          "Always measure the blank box on your actual printed invoice, voucher, or cheque leaf with a physical ruler before choosing a stamp footprint. Remember that the outer cut edge of a stamp mount needs roughly 1.5 mm of inner safe margin (sample tolerance) on every side so the border prints cleanly without clipping.",
        ],
      },
      {
        id: "choosing-rectangular-sizes",
        heading: "Choosing the right rectangular size (38 mm to 70 mm wide)",
        paragraphs: [
          "A 38 × 14 mm stamp (sample pocket footprint) leaves roughly 35 × 11 mm of usable inner print area. That fits two crisp lines — such as a doctor's name and registration number — or three short lines without a heavy border. Adding a logo or long address at this size forces text below legible limits.",
          "Stepping up to 47 × 18 mm gives enough vertical space for an Authorised Signatory stamp: the company name at the top, blank white space in the middle for a pen signature, and the title Authorised Signatory or Proprietor along the bottom. Make sure you leave at least 8 to 10 mm of clear signature height if you sign between the two lines.",
          "For everyday GST and billing desks, 58 × 22 mm is the workhorse size across Indian offices. It holds three to four balanced lines cleanly and also accommodates centre date bands on dater stamps. When you need a full four-line street address, GSTIN, email, bilingual Hindi line, or a scannable QR code (at least 14 × 14 mm, sample minimum), step up to 70 × 30 mm.",
        ],
      },
      {
        id: "choosing-round-and-oval-sizes",
        heading: "Round and oval stamp diameters explained",
        paragraphs: [
          "Round stamps are measured by diameter in millimetres. A 40 mm round stamp looks neat on certificates and blind embossers, and fits company names up to roughly 22 characters along the top arc. A 45 mm round seal is the most balanced standard for Indian Private Limited companies and LLPs because it gives curved rim letters room to breathe above a centred Director or Partner label.",
          "If your registered name exceeds 32 characters — for example, a multi-word trading or engineering company name — choose a 50 to 52 mm round mount (sample size) so the rim lettering does not shrink below 7.5 pt. Oval stamps such as 55 × 35 mm work well for decorative boutique seals and packaging emblems where a wider horizontal centre helps longer titles fit on one line.",
        ],
      },
      {
        id: "checking-actual-size-on-screen",
        heading: "How to check true physical size before ordering",
        paragraphs: [
          "Laptop and phone screens have different pixel densities, so a stamp at 100% browser zoom rarely matches a real ruler until calibrated. In our Designer, click Calibrate in the top bar and hold any standard debit or credit card (85.6 × 54 mm) against the outline to lock exact 1:1 millimetre scale on your monitor.",
          "You can also export a 1:1 mm PDF from the Designer and print it at 100% scale (turning off Fit to Page in your printer dialog). Placing that paper printout directly onto your invoice book or cheque leaf is the fastest way to verify size before you spend money.",
        ],
      },
    ],
    relatedSlugs: [
      "pre-inked-vs-self-inking-vs-rubber-stamps",
      "round-seal-layout-guide",
      "what-to-put-on-company-gst-address-stamp",
    ],
    templateId: "tpl-shop-address",
    templateButtonLabel: "Open 58 × 22 mm Shop Address template in Designer",
  },

  // =========================================================================
  // GUIDE 3: What to put on a company, GST or address stamp
  // =========================================================================
  {
    slug: "what-to-put-on-company-gst-address-stamp",
    title: "What to put on a company, GST or address stamp",
    shortTitle: "Company, GST & address stamp wording",
    category: "Business essentials",
    readingTimeLabel: "5 min read",
    publishedIso: "2026-12-03",
    updatedIso: "2026-12-27",
    seoDescription:
      "Practical wording examples for Indian company signatory stamps, GST address stamps, and proprietor seals — plus what to verify with your CA or bank.",
    shortAnswer:
      "Keep every business stamp focused on one job: signatory stamps usually carry 'For [Legal Name]' above a signing gap and a title below; GST and address stamps list the exact registered name, 15-character GSTIN, and concise address. Always verify exact wording rules with your Chartered Accountant (CA), Company Secretary, or bank.",
    diagramType: "none",
    table: {
      caption:
        "Common Indian business stamp layouts using clearly fictional sample data (confirm required wording with your CA or bank).",
      headers: [
        "Stamp purpose",
        "Typical wording structure (Sample)",
        "Suggested sample size",
        "Practical tip",
      ],
      rows: [
        [
          "Proprietor / Signatory",
          "For KAVERI TRADERS / [blank signature gap] / Proprietor",
          "47 × 18 mm or 58 × 22 mm",
          "Leave 8–10 mm clear white gap for pen signature",
        ],
        [
          "Company Authorised Signatory",
          "For KAVERI WORKS PVT. LTD. / [gap] / Authorised Signatory",
          "58 × 22 mm",
          "Match spelling exactly to bank account mandate",
        ],
        [
          "GST & Office Address",
          "Legal Name · GSTIN: 29XXXXX0000X1Z5 · Street, City - PIN",
          "70 × 30 mm",
          "Set GSTIN in a clear mono or sans font so 0/O and 1/I stay distinct",
        ],
        [
          "Round Company Seal",
          "Top arc: Company Name · Centre: Director · Bottom: City",
          "45 mm round",
          "Verify whether bank/tender expects full legal suffix",
        ],
        [
          "Bank Cheque Deposit",
          "A/C PAYEE ONLY · For SAMPLE ENTERPRISES · A/c No. (optional)",
          "47 × 18 mm",
          "Confirm with your branch before adding account numbers",
        ],
      ],
    },
    sections: [
      {
        id: "one-stamp-per-task",
        heading: "Keep one stamp for each job instead of cramming everything",
        paragraphs: [
          "A single stamp trying to hold your company name, GSTIN, full four-line address, phone number, email, and a signature space becomes oversized and hard to read. Most small businesses in India work smoothly with two or three focused stamps: a clean Authorised Signatory or Proprietor stamp for cheques and letters, a rectangular GST and address stamp for invoices and courier parcels, and optionally a round seal or RECEIVED date stamp for accounts.",
          "Before ordering any statutory or banking stamp, remember that stamp wording requirements depend on your business constitution (sole proprietorship, partnership, LLP, or private limited company) as well as your bank's internal account mandate. Treat the examples on this page as practical layout patterns and confirm exact wording with your Chartered Accountant (CA), Company Secretary, or bank branch.",
        ],
      },
      {
        id: "signatory-and-proprietor-stamps",
        heading: "Authorised signatory, partner, and proprietor stamps",
        paragraphs: [
          "The classic signing stamp places 'For' followed by your exact registered business name on the top line, leaves clean empty space across the middle for a wet ink signature, and prints your designation — such as Proprietor, Partner, Director, or Authorised Signatory — along the bottom.",
          "Double-check two small details before production: first, spell the business name identically to your bank account opening form (including Pvt. Ltd., LLP, or Enterprises where applicable). Second, avoid placing a heavy horizontal line right through the middle if your signature loops low — an open blank gap looks cleaner and keeps the signature legible.",
        ],
      },
      {
        id: "gst-and-address-block-stamps",
        heading: "GSTIN and shop address stamps",
        paragraphs: [
          "When creating a GST and address stamp for tax invoices, delivery challans, or transport bilty slips, put the registered business name on the top line in bold (10 to 11 pt, sample size), followed by the 15-character GSTIN on its own line in a clean monospace or geometric sans font. Clear fonts prevent tax clerks from confusing the digit zero with the letter O, or 1 with I.",
          "Keep the street address concise on two lines ending with the city and 6-digit PIN code. If your shop address is long, skip repeating landmark descriptions that are unnecessary on invoices, or choose a 70 × 30 mm mount so lines stay at 7.5 to 8 pt instead of shrinking to microscopic type.",
        ],
      },
      {
        id: "cheque-deposit-and-office-status-stamps",
        heading: "Cheque deposit, RECEIVED, and PAID desk stamps",
        paragraphs: [
          "Accounts counters frequently keep separate stamps for 'RECEIVED', 'PAID', 'CANCELLED', or 'ORIGINAL FOR RECIPIENT' in red or blue ink so staff can spot document status at a glance. Pairing RECEIVED or PAID with an adjustable centre date band (such as a 58 × 22 mm dater) removes manual date handwriting errors.",
          "If you order a bank deposit stamp, confirm with your bank branch whether they prefer only 'For [Account Name]' or also want your account number and branch printed. Never print sensitive personal details such as personal PAN or private mobile numbers on shared counter stamps unless you genuinely intend to share them on every stamped slip.",
        ],
      },
      {
        id: "proofreading-before-quote",
        heading: "Five-point proofreading check before requesting a quote",
        paragraphs: [
          "Once a die is laser-engraved or flash-exposed, spelling typos cannot be edited — a fresh die must be made. Spending sixty seconds checking your proof avoids unnecessary reprints.",
        ],
        bullets: [
          "Match exact legal spelling, punctuation, and LLP / Pvt. Ltd. suffix against your registration certificate.",
          "Verify every character of the 15-digit GSTIN (state code + PAN + entity code + Z + check character).",
          "Check PIN code, city spelling, and area code if a phone number is included.",
          "Confirm with your CA, Company Secretary, or bank if the stamp is for cheques, tenders, or filings.",
          "Run the Designer Print Check to make sure no text falls below 6 pt or crosses a border or divider line.",
        ],
      },
    ],
    relatedSlugs: [
      "stamp-size-guide-mm",
      "round-seal-layout-guide",
      "pre-inked-vs-self-inking-vs-rubber-stamps",
    ],
    templateId: "tpl-gst-block",
    templateButtonLabel: "Open GST & Address template in Designer",
  },

  // =========================================================================
  // GUIDE 4: Round Seal Layout Guide
  // =========================================================================
  {
    slug: "round-seal-layout-guide",
    title: "Round seal layout guide: curved text, spacing and minimum text size",
    shortTitle: "Round seal layout guide",
    category: "Design craft",
    readingTimeLabel: "4 min read",
    publishedIso: "2026-12-04",
    updatedIso: "2026-12-27",
    seoDescription:
      "How to design a clean round company seal: curved top and bottom text, border gaps, minimum pt sizes, separators, and balanced centre elements.",
    shortAnswer:
      "A legible round seal pairs a double border with a top curved company name, upright bottom curved city or title, star or dot separators at 3 and 9 o'clock, and a concise centre label. Keep curved text at 7.5 to 9 pt on a 45 mm seal (sample size) and leave at least 1.5 mm clear margin from the outer edge.",
    diagramType: "round-seal-anatomy",
    table: {
      caption:
        "Round seal diameter reference with sample curved character limits and border gaps.",
      headers: [
        "Sample diameter",
        "Comfortable top-arc text",
        "Suggested text size",
        "Best suited for",
      ],
      rows: [
        ["32 mm round", "12–18 characters", "7–8 pt (sample)", "Quality mark, initials, small monogram"],
        ["40 mm round", "18–24 characters", "7.5–8.5 pt (sample)", "Short firm name, 40 mm blind paper embosser"],
        ["45 mm round", "22–32 characters", "8–9.5 pt (sample)", "Standard Pvt. Ltd., LLP, director or partner seal"],
        ["52 mm round", "30–42 characters", "8–10 pt (sample)", "Long legal names, bilingual Hindi/English arcs"],
      ],
    },
    sections: [
      {
        id: "anatomy-of-balanced-round-seal",
        heading: "Anatomy of a clean, balanced round seal",
        paragraphs: [
          "A great circular seal looks effortless because every ring has a clear job. Working from the outside inward, you have the outer cut edge, a thin safe margin, the primary outer border (often a thick-thin or double ring), the curved text track, an optional inner ring or breathing gap, and the centre zone holding your designation, monogram, or short icon.",
          "When round seals look messy, it is almost always because text crowds the border or the top and bottom arcs run right into each other at the sides. Leaving crisp empty space between the outer ring, the letters, and the centre text makes the stamp look sharp even after thousands of impressions.",
        ],
      },
      {
        id: "top-and-bottom-curved-text",
        heading: "Keeping top and bottom curved text upright and readable",
        paragraphs: [
          "Your top curved line should follow a clockwise arc so readers scan naturally from left to right over 12 o'clock. Your bottom curved line should flip onto a counter-clockwise inner track so the letters remain upright from left to right at 6 o'clock — never upside down.",
          "Keep the top arc focused on your main business or institution name (ideally 16 to 30 characters on a 45 mm diameter, sample guideline). Put shorter supporting info such as your city, PIN code, or 'OFFICIAL SEAL' along the bottom arc. Place matching star, dot, or diamond separators at 9 o'clock and 3 o'clock so the two arcs feel intentionally separated.",
        ],
      },
      {
        id: "minimum-text-size-and-spacing",
        heading: "Minimum text size, letter spacing, and border gaps",
        paragraphs: [
          "Curved letters tilt slightly away from each other along the outer edge and pinch slightly closer together near the inner baseline. Adding a touch of positive letter spacing (around 0.2 to 0.5 mm, sample studio setting) stops thick uppercase letters from kissing along the inside of the curve.",
          "Keep body text at 7.5 to 9.5 pt on a 40–45 mm seal, and never drop below 6 pt (sample print limit). For double borders, leave at least 0.6 to 0.9 mm of white gap between the outer and inner circles (minimum 0.3 mm sample tolerance) so ink never bridges across the two rings on absorbent paper.",
        ],
      },
      {
        id: "choosing-diameter-and-centre-content",
        heading: "Picking diameter and what belongs in the centre",
        paragraphs: [
          "Choose diameter based on your longest curved string, not guesswork: 40 mm suits short names and 40 mm blind paper embossers; 45 mm is the versatile everyday round seal; 50 to 52 mm accommodates long Private Limited, LLP, or bilingual English-and-Hindi names without squeezing letters.",
          "Keep the centre uncluttered — one or two short lines such as 'DIRECTOR', 'PARTNER', 'EST. 2024', or a simple monochrome mark work far better than stuffing a full street address into the middle. Remember to confirm with your CA, Company Secretary, or bank if your round seal needs specific wording for official filings or account mandates.",
        ],
      },
      {
        id: "common-round-seal-mistakes-to-avoid",
        heading: "Common round seal mistakes and how to catch them early",
        paragraphs: [
          "The two mistakes that cause most round-seal reprints are mixing long words into a tiny 32 mm circle and forgetting to check curved Hindi conjuncts. When Devanagari text curves around a tight radius, overly tight arc tracking can break the top headline bar (shirorekha). Keeping Hindi curved lines on a 45 mm or 52 mm seal with clean Noto Sans Devanagari lettering preserves joined matras cleanly.",
          "Before requesting a quote, run the Designer Print Check and inspect your seal at 100% calibrated size. Confirm that curved text stays clear of the inner double ring, side stars sit evenly at 9 and 3 o'clock, and your centre label never collides with the top or bottom arcs.",
        ],
      },
    ],
    relatedSlugs: [
      "stamp-size-guide-mm",
      "how-to-prepare-logo-for-stamp",
      "what-to-put-on-company-gst-address-stamp",
    ],
    templateId: "tpl-round-company",
    templateButtonLabel: "Open 45 mm Company Round Seal template in Designer",
  },

  // =========================================================================
  // GUIDE 5: How to prepare a logo for a stamp
  // =========================================================================
  {
    slug: "how-to-prepare-logo-for-stamp",
    title: "How to prepare a logo for a stamp: formats, line thickness, contrast",
    shortTitle: "Preparing a logo for a stamp",
    category: "Artwork prep",
    readingTimeLabel: "4 min read",
    publishedIso: "2026-12-05",
    updatedIso: "2026-12-27",
    seoDescription:
      "Prepare your business logo for crisp custom rubber or pre-inked stamps: best file formats, pure black-and-white contrast, minimum 0.25 mm strokes, and DPI.",
    shortAnswer:
      "A stamp prints in a single solid ink colour with zero greys or gradients. Convert your logo to pure 100% black artwork on a clean white or transparent background, keep thin lines at least 0.25 mm thick (sample minimum), and upload a crisp SVG or high-resolution PNG (300+ DPI at print size).",
    diagramType: "logo-prep-contrast",
    table: {
      caption:
        "Logo artwork checklist for clean stamp die production (numeric tolerances are sample studio values).",
      headers: ["Property", "Recommended target", "Avoid", "Why it matters"],
      rows: [
        [
          "File format",
          "Clean SVG or crisp PNG (max 2 MB)",
          "Low-res WhatsApp screenshot JPG",
          "Sharp edges prevent ragged fuzzy borders",
        ],
        [
          "Colour mode",
          "Pure solid black on white / transparent",
          "Gradients, drop shadows, light pastel greys",
          "Stamps transfer one ink shade — mid-greys break into blotches",
        ],
        [
          "Minimum line thickness",
          "At least 0.25–0.35 mm at final print size (sample)",
          "Hairlines thinner than 0.2 mm",
          "Very thin strokes collapse on rubber or fail to hold ink",
        ],
        [
          "Minimum white gap",
          "At least 0.3–0.4 mm between dark shapes (sample)",
          "Tight parallel hatching or tiny negative text",
          "Narrow white gaps fill with ink on uncoated paper",
        ],
        [
          "Raster resolution",
          "300–600 DPI at actual mm print size (sample)",
          "Below 200 DPI scaled up",
          "Pixel staircases print directly onto the stamp die",
        ],
      ],
    },
    sections: [
      {
        id: "why-stamps-need-one-colour-contrast",
        heading: "Why stamps need pure 1-colour black-and-white contrast",
        paragraphs: [
          "A colour logo that looks polished on a website or visiting card often prints poorly on a stamp if uploaded directly. Unlike a colour laser printer, a custom stamp die is binary: raised areas transfer full-strength ink and recessed areas leave blank paper. There is no light grey, soft drop shadow, or smooth colour gradient.",
          "When light yellow or pastel grey parts of a full-colour logo are converted automatically, they either vanish completely or turn into noisy speckled dots. Preparing a dedicated one-colour solid silhouette of your mark takes only a few minutes and makes every impression look deliberate and sharp.",
        ],
      },
      {
        id: "best-file-formats-and-resolution",
        heading: "Best file formats: SVG, high-resolution PNG, or JPG",
        paragraphs: [
          "If your graphic designer gave you a vector SVG file with text already converted to outlines, upload that first. Vector artwork scales cleanly to any millimetre size without pixelation, and our Designer renders uploaded SVGs strictly as safe rasterized images tinted to your chosen ink colour.",
          "If you only have a PNG or JPG, check its pixel size before uploading. For a 15 × 15 mm logo printed cleanly at 300 DPI (sample studio target), you want at least 180 × 180 crisp pixels — and 500 × 500 pixels or higher gives even cleaner curves. Avoid screenshots cropped from WhatsApp thumbnails because compression adds fuzzy grey halos around dark lines.",
        ],
      },
      {
        id: "line-thickness-and-negative-space",
        heading: "Line thickness, solid fills, and negative white space",
        paragraphs: [
          "Before finalising your logo size on the stamp, check the thinnest stroke at true physical scale. Strokes below 0.25 mm (sample tolerance) can fail to expose cleanly on flash gel or wobble on soft rubber. Similarly, white gaps narrower than 0.3 mm inside crests or tiny reversed-out text tend to plug up with ink on porous bill paper.",
          "Large solid black blocks wider than 15–20 mm can sometimes look slightly mottled on textured kraft paper when stamped with a dry pad. If your logo sits inside a heavy solid badge, consider switching to an outlined crest version for rubber packaging stamps, or pick a pre-inked flash mount for dense solid fills on smooth office sheets.",
        ],
      },
      {
        id: "using-designer-upload-tools",
        heading: "Cleaning your logo directly inside the StampCraft Designer",
        paragraphs: [
          "You do not need expensive desktop software to clean up a clean dark logo on white paper. Open the Uploads tab in the Designer, drop your PNG, JPG, or SVG (up to 2 MB), and use the built-in controls to prepare it in seconds.",
        ],
        bullets: [
          "Turn on Remove white background so your logo sits cleanly beside text or inside a round border.",
          "Drag the Black & white threshold slider until thin edges look crisp without breaking apart.",
          "Use Crop to trim extra empty padding so the millimetre width readout reflects your real artwork.",
          "Check the Print Check panel for any low-DPI warnings before exporting or requesting a quote.",
        ],
      },
    ],
    relatedSlugs: [
      "pre-inked-vs-self-inking-vs-rubber-stamps",
      "round-seal-layout-guide",
      "stamp-size-guide-mm",
    ],
    templateId: "tpl-round-eco",
    templateButtonLabel: "Open Logo Seal template & Uploads tab",
    designerQuerySuffix: "&tab=uploads",
  },

  // =========================================================================
  // GUIDE 6: Stamp care: re-inking, cleaning and storage
  // =========================================================================
  {
    slug: "stamp-care-re-inking-cleaning-storage",
    title: "Stamp care: re-inking, cleaning and storage",
    shortTitle: "Stamp care, re-inking & storage",
    category: "Care & maintenance",
    readingTimeLabel: "4 min read",
    publishedIso: "2026-12-06",
    updatedIso: "2026-12-27",
    seoDescription:
      "Extend the life of pre-inked, self-inking, rubber, and date stamps in Indian weather: matching ink refills, gentle cleaning, and dust-free storage.",
    shortAnswer:
      "Match ink chemistry strictly to your stamp type — water-based ink for self-inking pads, oil-based flash ink for pre-inked gel dies, and never mix the two. Keep dust caps closed, wipe paper lint with a damp cloth, and store stamps upright away from Indian summer heat and direct sunlight.",
    diagramType: "none",
    table: {
      caption:
        "Maintenance and refill guide by stamp build (wait times are sample workshop guidelines).",
      headers: [
        "Stamp build",
        "Correct refill ink",
        "Never use",
        "Basic care habit",
      ],
      rows: [
        [
          "Pre-inked (Flash)",
          "Oil-based flash/pre-inked ink (same colour)",
          "Water-based office ink or alcohol cleaners",
          "Snap dust cap on; let refill drops soak overnight (sample)",
        ],
        [
          "Self-inking & Daters",
          "Water-based self-inking ink or fresh snap-in pad",
          "Oil-based flash ink or solvent inks",
          "Remove pad before adding drops; clean rail lint dry",
        ],
        [
          "Wooden rubber",
          "Match ink to external pad (water, pigment, or solvent)",
          "Soaking wood handle in water or acetone",
          "Wipe rubber face on damp cloth; close pad lid flat",
        ],
        [
          "Blind paper embosser",
          "None (completely inkless)",
          "Any ink, grease, or wet wipes on brass jaws",
          "Keep brass jaws dry and free of stray paper confetti",
        ],
      ],
    },
    sections: [
      {
        id: "matching-the-right-ink-bottle",
        heading: "Rule one: match the ink bottle to the stamp type",
        paragraphs: [
          "The fastest way to ruin a good custom stamp is pouring the wrong refill bottle into it. Self-inking desk stamps, folding pocket stamps, date stamps, and numbering stamps almost always use water-based dye ink inside a felt or foam cartridge pad. Pre-inked flash stamps use oil-based pigment or dye flash ink formulated specifically for micro-porous foam.",
          "If you pour water-based ink into a pre-inked flash mount, the two liquids separate and clog the microscopic pores permanently. Conversely, pouring thick oil-based flash ink onto a water-based self-inking pad turns the pad gummy and prevents the rubber die from picking up ink evenly. Always read the bottle label before adding a single drop.",
        ],
      },
      {
        id: "how-to-re-ink-without-flooding",
        heading: "How to re-ink cleanly without over-flooding",
        paragraphs: [
          "Over-inking causes messy blurred borders and ink puddles for weeks. Add ink sparingly: on a self-inking stamp, depress the body slightly, lock the side button, slide out the ink pad tray, and apply 4 to 8 small drops evenly across the pad surface (sample quantity — larger pads take slightly more). Wait 15 to 30 minutes for it to level out before sliding the pad back in.",
          "On a pre-inked flash mount, remove the handle or open the top refill ports (depending on the shell style) and add 3 to 5 drops of matching flash ink into each port (sample amount). Stand the stamp upright with its cap on overnight so gravity draws the oil-based ink evenly into the gel face, then press a few test prints onto scrap paper to lift any excess.",
        ],
      },
      {
        id: "cleaning-paper-dust-and-dried-ink",
        heading: "Cleaning paper dust, lint, and dried ink safely",
        paragraphs: [
          "Everyday office paper sheds microscopic fibres that gradually collect in the grooves of your letters, making crisp text look furry. For rubber, self-inking, and date stamps, wipe the die face gently on a slightly damp lint-free cloth or alcohol-free baby wipe, then blot dry on plain scrap paper.",
          "On pre-inked flash gel dies, avoid scrubbing with wet water cloths or stiff brushes — instead, press the gel face gently onto a strip of clean low-tack adhesive tape (like standard matte office tape) once or twice to lift stubborn paper dust cleanly without disturbing the ink pores.",
        ],
      },
      {
        id: "storage-in-indian-weather",
        heading: "Storing stamps in Indian heat and monsoon humidity",
        paragraphs: [
          "Heat dries out water-based pads quickly, while dusty open counters clog exposed rubber and gel faces. Keep dust caps snapped firmly onto pre-inked mounts, fold pocket stamps shut until they click, and close external rubber ink pads flat immediately after stamping.",
          "Never leave stamps on sunny window ledges, inside parked cars, or beside hot laser printer exhaust vents. Storing your stamps upright in a cool desk drawer keeps both the rubber mount adhesive and the ink pad stable for years. If a self-inking pad becomes hard or indented after heavy use, swapping in a fresh replacement pad restores crisp print quality immediately.",
        ],
      },
    ],
    relatedSlugs: [
      "pre-inked-vs-self-inking-vs-rubber-stamps",
      "how-to-prepare-logo-for-stamp",
      "stamp-size-guide-mm",
    ],
    templateId: "tpl-received",
    templateButtonLabel: "Open Received + Date template in Designer",
  },
];

export function getGuideBySlug(slug: string): StampGuide | undefined {
  return STAMP_GUIDES.find((g) => g.slug === slug);
}

/** Counts visible prose words across shortAnswer, headings, paragraphs, bullets & tables. */
export function countGuideWords(guide: StampGuide): number {
  const parts: string[] = [guide.shortAnswer];
  for (const s of guide.sections) {
    parts.push(s.heading, ...s.paragraphs);
    if (s.bullets) parts.push(...s.bullets);
  }
  if (guide.table) {
    parts.push(guide.table.caption, ...guide.table.headers);
    for (const row of guide.table.rows) parts.push(...row);
  }
  return parts
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}
