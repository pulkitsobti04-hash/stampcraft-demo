import { GuideDiagramType } from "@/lib/guides";

/**
 * Pure Server-Side SVG diagrams for /guides/[slug] — zero client JS, crisp at any zoom.
 */
export function GuideDiagram({ type }: { type: GuideDiagramType }) {
  if (type === "none") return null;

  if (type === "size-scale-mm") {
    // 1 mm = 4 SVG units across the entire diagram so every stamp footprint is strictly proportional to scale!
    return (
      <figure className="my-8 overflow-hidden rounded-[20px] border border-line-strong bg-sheet p-5 sm:p-6">
        <figcaption className="mb-4 font-mono text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Proportional to-scale comparison (1 mm = 4 SVG units · sample sizes)
        </figcaption>
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 680 390"
            role="img"
            aria-label="To-scale millimetre stamp size comparison diagram showing 38 by 14 mm, 47 by 18 mm, 58 by 22 mm, 70 by 30 mm rectangular stamps alongside 40 mm and 45 mm round seals"
            className="h-auto w-full min-w-[560px]"
          >
            {/* Reference 0–100 mm ruler bar (400 SVG units = 100 mm) */}
            <g>
              <line x1="20" y1="26" x2="420" y2="26" stroke="#16161d" strokeWidth="1.5" />
              {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((mm) => (
                <g key={mm} transform={`translate(${20 + mm * 4}, 26)`}>
                  <line x1="0" y1="0" x2="0" y2={mm % 20 === 0 ? -10 : -6} stroke="#16161d" strokeWidth="1.2" />
                  {mm % 20 === 0 && (
                    <text x="0" y="-13" textAnchor="middle" fill="#4f5260" fontSize="10" fontFamily="monospace">
                      {mm} mm
                    </text>
                  )}
                </g>
              ))}
            </g>

            {/* 38 x 14 mm (152 x 56 units) */}
            <g transform="translate(20, 48)">
              <rect x="0" y="0" width="152" height="56" rx="4" fill="#f7f5f0" stroke="#16161d" strokeWidth="2" />
              <rect x="6" y="6" width="140" height="44" rx="2" fill="none" stroke="#9aa0ae" strokeDasharray="4 3" strokeWidth="1" />
              <text x="76" y="25" textAnchor="middle" fill="#16161d" fontSize="11" fontWeight="700" fontFamily="sans-serif">
                38 × 14 mm
              </text>
              <text x="76" y="40" textAnchor="middle" fill="#525666" fontSize="9.5" fontFamily="monospace">
                Pocket · 2–3 lines
              </text>
            </g>

            {/* 47 x 18 mm (188 x 72 units) */}
            <g transform="translate(20, 120)">
              <rect x="0" y="0" width="188" height="72" rx="4" fill="#f7f5f0" stroke="#183d2d" strokeWidth="2" />
              <rect x="6" y="6" width="176" height="60" rx="2" fill="none" stroke="#183d2d" strokeOpacity="0.4" strokeDasharray="4 3" strokeWidth="1" />
              <text x="94" y="32" textAnchor="middle" fill="#183d2d" fontSize="12" fontWeight="700" fontFamily="sans-serif">
                47 × 18 mm
              </text>
              <text x="94" y="48" textAnchor="middle" fill="#525666" fontSize="10" fontFamily="monospace">
                Signatory · 2–3 lines
              </text>
            </g>

            {/* 58 x 22 mm (232 x 88 units) */}
            <g transform="translate(20, 208)">
              <rect x="0" y="0" width="232" height="88" rx="5" fill="#f7f5f0" stroke="#132957" strokeWidth="2" />
              <rect x="6" y="6" width="220" height="76" rx="3" fill="none" stroke="#132957" strokeOpacity="0.4" strokeDasharray="4 3" strokeWidth="1" />
              <text x="116" y="40" textAnchor="middle" fill="#132957" fontSize="13" fontWeight="700" fontFamily="sans-serif">
                58 × 22 mm
              </text>
              <text x="116" y="57" textAnchor="middle" fill="#525666" fontSize="10.5" fontFamily="monospace">
                Billing / Dater · 3–4 lines
              </text>
            </g>

            {/* 70 x 30 mm (280 x 120 units) */}
            <g transform="translate(280, 48)">
              <rect x="0" y="0" width="280" height="120" rx="6" fill="#f7f5f0" stroke="#572c12" strokeWidth="2" />
              <rect x="6" y="6" width="268" height="108" rx="3" fill="none" stroke="#572c12" strokeOpacity="0.4" strokeDasharray="4 3" strokeWidth="1" />
              <text x="140" y="54" textAnchor="middle" fill="#572c12" fontSize="14" fontWeight="700" fontFamily="sans-serif">
                70 × 30 mm
              </text>
              <text x="140" y="73" textAnchor="middle" fill="#525666" fontSize="11" fontFamily="monospace">
                Full GSTIN + address + logo / QR
              </text>
            </g>

            {/* Exact 1 mm = 4 SVG units: 40 mm diameter = 160 units (r=80), 45 mm diameter = 180 units (r=90) */}
            <g transform="translate(362, 286)">
              <circle cx="0" cy="0" r="80" fill="#fbf8f1" stroke="#7c5b22" strokeWidth="2" />
              <circle cx="0" cy="0" r="74" fill="none" stroke="#7c5b22" strokeOpacity="0.45" strokeDasharray="4 3" strokeWidth="1" />
              <text x="0" y="-4" textAnchor="middle" fill="#5a4218" fontSize="13" fontWeight="700" fontFamily="sans-serif">
                40 mm
              </text>
              <text x="0" y="14" textAnchor="middle" fill="#525666" fontSize="10" fontFamily="monospace">
                Embosser / Seal
              </text>
            </g>

            <g transform="translate(566, 286)">
              <circle cx="0" cy="0" r="90" fill="#faf5f5" stroke="#841c23" strokeWidth="2" />
              <circle cx="0" cy="0" r="84" fill="none" stroke="#841c23" strokeOpacity="0.5" strokeWidth="1" />
              <text x="0" y="-4" textAnchor="middle" fill="#841c23" fontSize="13.5" fontWeight="700" fontFamily="sans-serif">
                45 mm
              </text>
              <text x="0" y="14" textAnchor="middle" fill="#525666" fontSize="10" fontFamily="monospace">
                Company Round Seal
              </text>
            </g>
          </svg>
        </div>
        <p className="mt-3 font-mono text-xs text-ink-muted">
          Dashed inner boxes represent the 1.5 mm safe margin (sample guideline). Use Calibrate in the Designer to view exact 1:1 physical size on your screen.
        </p>
      </figure>
    );
  }

  if (type === "round-seal-anatomy") {
    return (
      <figure className="my-8 overflow-hidden rounded-[20px] border border-line-strong bg-sheet p-5 sm:p-6">
        <figcaption className="mb-4 font-mono text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Annotated 45 mm round seal anatomy (sample dimensions)
        </figcaption>
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 640 270"
            role="img"
            aria-label="Annotated anatomy diagram of a 45 mm round company seal showing outer cut margin, double border ring, top clockwise curved text, bottom upright curved text, side star separators, and centre designation"
            className="h-auto w-full min-w-[500px]"
          >
            <defs>
              <path id="guide-top-arc" d="M 190 212 A 77 77 0 0 1 190 58 A 77 77 0 0 1 190 212" />
              <path id="guide-bot-arc" d="M 190 58 A 77 77 0 0 0 190 212 A 77 77 0 0 0 190 58" />
            </defs>

            {/* Outer cut guide */}
            <circle cx="190" cy="135" r="108" fill="#faf9f6" stroke="#9aa0ae" strokeDasharray="5 4" strokeWidth="1.2" />
            {/* Double border */}
            <circle cx="190" cy="135" r="98" fill="none" stroke="#841c23" strokeWidth="3.5" />
            <circle cx="190" cy="135" r="90" fill="none" stroke="#841c23" strokeWidth="1.4" />
            {/* Inner ring */}
            <circle cx="190" cy="135" r="56" fill="none" stroke="#841c23" strokeOpacity="0.45" strokeWidth="1" />

            {/* Top curved text */}
            <text fill="#841c23" fontSize="12.5" fontWeight="700" fontFamily="Georgia, serif" letterSpacing="1.6">
              <textPath href="#guide-top-arc" startOffset="50%" textAnchor="middle">
                SAMPLE PRINT WORKS LLP
              </textPath>
            </text>
            {/* Bottom curved text */}
            <text fill="#841c23" fontSize="11.5" fontWeight="600" fontFamily="sans-serif" letterSpacing="1.4">
              <textPath href="#guide-bot-arc" startOffset="50%" textAnchor="middle">
                SAMPLE CITY · INDIA
              </textPath>
            </text>
            {/* Side star separators */}
            <text x="112" y="140" textAnchor="middle" fill="#841c23" fontSize="14">★</text>
            <text x="268" y="140" textAnchor="middle" fill="#841c23" fontSize="14">★</text>
            {/* Centre text */}
            <text x="190" y="139" textAnchor="middle" fill="#841c23" fontSize="13.5" fontWeight="800" fontFamily="sans-serif" letterSpacing="1">
              DIRECTOR
            </text>

            {/* Callout lines & labels */}
            <g stroke="#16161d" strokeWidth="1">
              <line x1="286" y1="68" x2="365" y2="48" />
              <line x1="252" y1="90" x2="365" y2="96" />
              <line x1="274" y1="135" x2="365" y2="144" />
              <line x1="230" y1="135" x2="365" y2="192" />
              <line x1="238" y1="210" x2="365" y2="236" />
            </g>
            <g fill="#16161d" fontSize="12" fontFamily="sans-serif">
              <text x="374" y="52" fontWeight="700">1. Outer ring &amp; 1.5 mm safe margin</text>
              <text x="374" y="100" fontWeight="700">2. Clockwise top curve (8–9.5 pt)</text>
              <text x="374" y="148" fontWeight="700">3. Side separators at 9 &amp; 3 o&apos;clock</text>
              <text x="374" y="196" fontWeight="700">4. Clean centre designation</text>
              <text x="374" y="240" fontWeight="700">5. Upright bottom curve (left to right)</text>
            </g>
          </svg>
        </div>
      </figure>
    );
  }

  // logo-prep-contrast
  return (
    <figure className="my-8 overflow-hidden rounded-[20px] border border-line-strong bg-sheet p-5 sm:p-6">
      <figcaption className="mb-4 font-mono text-xs font-semibold tracking-wider text-ink-muted uppercase">
        Good vs poor logo artwork for single-colour stamp dies
      </figcaption>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-red-300 bg-red-50/60 p-4">
          <p className="font-mono text-xs font-bold text-red-900 uppercase">
            Avoid · Low-contrast &amp; gradients
          </p>
          <svg
            viewBox="0 0 240 100"
            role="img"
            aria-label="Example of poor stamp logo with soft grey gradient, drop shadow, and ultra-thin hairlines"
            className="mt-3 h-24 w-full rounded-lg border border-red-200 bg-white"
          >
            <defs>
              <linearGradient id="bad-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#d1d5db" />
                <stop offset="100%" stopColor="#9ca3af" />
              </linearGradient>
            </defs>
            <circle cx="52" cy="50" r="28" fill="url(#bad-grad)" />
            <circle cx="52" cy="50" r="20" fill="none" stroke="#e5e7eb" strokeWidth="0.6" />
            <text x="95" y="45" fill="#9ca3af" fontSize="14" fontFamily="serif">Soft Grey Mark</text>
            <text x="95" y="62" fill="#d1d5db" fontSize="7" fontFamily="sans-serif">Hairline 0.1 mm subtitle disappears</text>
          </svg>
        </div>

        <div className="rounded-xl border border-emerald-700/35 bg-emerald-50/70 p-4">
          <p className="font-mono text-xs font-bold text-emerald-950 uppercase">
            Print-ready · Solid 1-colour black
          </p>
          <svg
            viewBox="0 0 240 100"
            role="img"
            aria-label="Example of print-ready stamp logo in pure solid black with clear white spacing and strokes above 0.25 mm"
            className="mt-3 h-24 w-full rounded-lg border border-emerald-700/25 bg-white"
          >
            <circle cx="52" cy="50" r="26" fill="none" stroke="#16161d" strokeWidth="3.5" />
            <polygon points="52,32 57,45 70,45 59,53 63,66 52,58 41,66 45,53 34,45 47,45" fill="#16161d" />
            <text x="94" y="47" fill="#16161d" fontSize="15" fontWeight="800" fontFamily="sans-serif">CRISP MARK</text>
            <text x="94" y="65" fill="#16161d" fontSize="10" fontWeight="600" fontFamily="monospace">≥ 0.25 mm strokes</text>
          </svg>
        </div>
      </div>
    </figure>
  );
}
