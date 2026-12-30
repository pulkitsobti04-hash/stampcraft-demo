# StampCraft Demo

Interactive custom stamp studio and millimetre-accurate online designer built with Next.js, TypeScript, Tailwind CSS, Three.js, and HarfBuzz vector font shaping.

**Live Site:** [https://stampcraft-demo.vercel.app](https://stampcraft-demo.vercel.app)

## Highlights

- **8 Custom Stamp Editions:** Pre-inked (`Emerald Flash`, `Crimson Seal`), Heritage Rubber (`Walnut Heritage`), Self-inking (`Cobalt Press`, `Slate Pocket`), Date & Numbering (`Amber Dater`, `Violet Counter`), and Inkless Blind Embosser (`Ivory Embosser`).
- **Interactive 3D Studio & Scroll Showcase:** Real-time 360° 3D stamp models, scroll-scrubbed Walnut Press film (`#the-press`), stacked desk impressions (`#real-desks`), continuous millimetre ruler drafting (`#how-it-works`), and Die-to-Print reveal.
- **Millimetre Stamp Designer (`/designer`):** Exact mm ruler sizing, screen bank-card calibration, curved round-seal text, multi-script fonts including Hindi (`Noto Sans Devanagari`), live Print Check safety validation, Test Press sheet, and vector SVG / PNG / 1:1 mm PDF export.
- **Guided Buying & Quote Flow:** Practical stamp guides (`/guides`), side-by-side build comparison (`/products`), and auto-saved quote order slips (`/quote`) running in demo mode (`SITE_MODE=demo`).

## Main Routes

| Route | Description |
| --- | --- |
| `/` | Interactive hero desk, 8-stamp collection, 3D press film, desk stack, and FAQs |
| `/products` | Filterable 8-stamp catalog, comparison table, and interactive studio stage |
| `/products/[slug]` | Dedicated spec sheet, 360° 3D view, sample mm sizes, care tips, and FAQs |
| `/guides` | Practical stamp buying, sizing, GST wording, and logo prep guides |
| `/designer` | Full Canva-style millimetre stamp editor with SVG, PNG, and PDF export |
| `/quote` | Order slip summary and quote form carrying the active proof |

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
