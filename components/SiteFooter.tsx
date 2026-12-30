import Link from "next/link";
import { SITE_CONFIG } from "@/lib/siteConfig";

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t border-white/10 bg-[#14141a] text-white">
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand column (all original copy & demo footer line locked) */}
          <div className="md:col-span-4">
            <p className="font-poster text-xl tracking-wide text-white uppercase">
              {SITE_CONFIG.brandName}
            </p>
            <p className="mt-1.5 max-w-xs text-sm text-white/80">
              {SITE_CONFIG.tagline}
            </p>
            <p className="mt-3 font-mono text-xs text-white/75">
              {SITE_CONFIG.footerDemoLine}
            </p>
            <nav
              aria-label="Footer"
              className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-white/85"
            >
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center hover:text-white"
              >
                Home
              </Link>
              <Link
                href="/products"
                className="inline-flex min-h-[44px] items-center hover:text-white"
              >
                Collection
              </Link>
              <Link
                href="/guides"
                className="inline-flex min-h-[44px] items-center hover:text-white"
              >
                Guides
              </Link>
              <Link
                href="/designer"
                className="inline-flex min-h-[44px] items-center hover:text-white"
              >
                Designer
              </Link>
              <Link
                href="/quote"
                className="inline-flex min-h-[44px] items-center hover:text-white"
              >
                Request a quote
              </Link>
              <Link
                href="/privacy"
                className="inline-flex min-h-[44px] items-center hover:text-white"
              >
                Privacy
              </Link>
            </nav>
          </div>

          {/* Sample Business Hours */}
          <div className="md:col-span-3">
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-white uppercase">
                Business hours
              </h2>
              {SITE_CONFIG.isSampleData && (
                <span className="rounded-full border border-white/25 bg-white/10 px-2 py-0.5 font-mono text-xs tracking-wider text-white/90 uppercase">
                  Sample
                </span>
              )}
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-white/80">
              <li>{SITE_CONFIG.hours.weekdays}</li>
              <li>{SITE_CONFIG.hours.weekend}</li>
              <li className="font-mono text-xs text-white/70">
                {SITE_CONFIG.hours.note}
              </li>
            </ul>
          </div>

          {/* Sample Service Area */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-white uppercase">
                Service area
              </h2>
              {SITE_CONFIG.isSampleData && (
                <span className="rounded-full border border-white/25 bg-white/10 px-2 py-0.5 font-mono text-xs tracking-wider text-white/90 uppercase">
                  Sample
                </span>
              )}
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-white/80">
              <li>{SITE_CONFIG.serviceArea.pickup}</li>
              <li>{SITE_CONFIG.serviceArea.shipping}</li>
              <li className="font-mono text-xs text-white/70">
                {SITE_CONFIG.serviceArea.note}
              </li>
            </ul>
          </div>

          {/* Sample Contact (no real phone number or real address) */}
          <div className="md:col-span-3">
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-white uppercase">
                Contact
              </h2>
              {SITE_CONFIG.isSampleData && (
                <span className="rounded-full border border-white/25 bg-white/10 px-2 py-0.5 font-mono text-xs tracking-wider text-white/90 uppercase">
                  Sample
                </span>
              )}
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-white/80">
              <li>{SITE_CONFIG.contact.email}</li>
              <li>{SITE_CONFIG.contact.address}</li>
              <li className="font-mono text-xs text-white/70">
                {SITE_CONFIG.contact.note}
              </li>
            </ul>
          </div>
        </div>

        {/* Large STAMPCRAFT wordmark stamped into the footer */}
        <div
          aria-hidden="true"
          className="mt-12 flex justify-center border-t border-white/10 pt-8 select-none"
        >
          <svg
            viewBox="0 0 920 150"
            className="h-auto w-full max-w-[820px] opacity-25"
            style={{ transform: "rotate(-1.2deg)" }}
          >
            <defs>
              <filter
                id="footer-stamp-rough"
                x="-3%"
                y="-5%"
                width="106%"
                height="110%"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.04"
                  numOctaves="2"
                  seed="19"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="2.4"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>
            <g filter="url(#footer-stamp-rough)">
              <rect
                x="12"
                y="12"
                width="896"
                height="126"
                rx="10"
                fill="none"
                stroke="#ffffff"
                strokeWidth="4.5"
              />
              <rect
                x="24"
                y="24"
                width="872"
                height="102"
                rx="6"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeDasharray="10 6"
              />
              <text
                x="460"
                y="104"
                textAnchor="middle"
                fill="#ffffff"
                fontFamily="Impact, Arial Black, sans-serif"
                fontSize="84"
                letterSpacing="16"
              >
                STAMPCRAFT
              </text>
            </g>
          </svg>
        </div>
      </div>
    </footer>
  );
}
