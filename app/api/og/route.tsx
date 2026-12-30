import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { SITE_CONFIG } from "@/lib/siteConfig";

const SAFE_HEX = /^#[0-9a-fA-F]{6}$/;
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

function sanitizeOgText(raw: string | null, fallback: string, maxLen: number): string {
  if (!raw) return fallback;
  // Strip control characters and external URL schemes; cap strictly to maxLen
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const title = sanitizeOgText(
    sp.get("title"),
    `${SITE_CONFIG.brandName} — Custom Studio Stamps`,
    90
  );
  const kicker = sanitizeOgText(
    sp.get("kicker"),
    "CUSTOM STAMP STUDIO",
    48
  ).toUpperCase();
  const subtitle = sanitizeOgText(
    sp.get("subtitle"),
    "Pre-inked, rubber, self-inking, pocket, dater, numbering & blind embosser stamps.",
    140
  );
  const bgRaw = (sp.get("bg") || "").trim();
  const accentRaw = (sp.get("accent") || "").trim();
  const bg = SAFE_HEX.test(bgRaw) ? bgRaw : "#183d2d";
  const accent = SAFE_HEX.test(accentRaw) ? accentRaw : "#d6f59e";

  // Dimensions are strictly fixed (1200x630) and never controlled by query params; no external images loaded.
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background: `radial-gradient(circle at 80% 30%, ${bg} 0%, #101319 88%)`,
          color: "#ffffff",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 22,
              fontFamily: "Arial, sans-serif",
              fontWeight: 800,
              letterSpacing: 3,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: "#f2cf5b",
                color: "#14141a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
              }}
            >
              S
            </div>
            <span>{SITE_CONFIG.brandName.toUpperCase()}</span>
          </div>
          <div
            style={{
              border: "2px solid rgba(255,255,255,0.28)",
              borderRadius: 999,
              padding: "9px 20px",
              fontSize: 15,
              fontFamily: "monospace",
              letterSpacing: 2,
              color: accent,
            }}
          >
            {kicker}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: title.length > 48 ? 54 : 68,
              lineHeight: 1.06,
              fontWeight: 700,
              maxWidth: 960,
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 24,
              fontFamily: "Arial, sans-serif",
              color: "rgba(255,255,255,0.84)",
              maxWidth: 880,
              lineHeight: 1.35,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.2)",
            paddingTop: 20,
            fontSize: 17,
            fontFamily: "monospace",
            color: "rgba(255,255,255,0.72)",
          }}
        >
          <span>Millimetre stamp designer · Print safety check</span>
          <span>{SITE_CONFIG.footerDemoLine}</span>
        </div>
      </div>
    ),
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    }
  );
}
