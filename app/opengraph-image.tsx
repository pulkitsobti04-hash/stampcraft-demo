import { ImageResponse } from "next/og";

export const alt = "StampCraft Demo — Custom Studio Stamps";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "radial-gradient(circle at 75% 38%, #1d4a36 0%, #0e241a 55%, #091510 100%)",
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
              fontSize: 24,
              fontFamily: "Arial, sans-serif",
              fontWeight: 800,
              letterSpacing: 3,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: "#f2cf5b",
                color: "#14141a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
              }}
            >
              S
            </div>
            <span>STAMPCRAFT DEMO</span>
          </div>
          <div
            style={{
              border: "2px solid rgba(255,255,255,0.3)",
              borderRadius: 999,
              padding: "10px 22px",
              fontSize: 16,
              fontFamily: "monospace",
              letterSpacing: 2,
              color: "#d6f59e",
            }}
          >
            LIVE MM DESIGNER · 360° 3D
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 78,
              lineHeight: 1.02,
              fontWeight: 700,
              maxWidth: 820,
            }}
          >
            Design your custom stamp to the millimetre.
          </div>
          <div
            style={{
              fontSize: 26,
              fontFamily: "Arial, sans-serif",
              color: "rgba(255,255,255,0.82)",
              maxWidth: 780,
            }}
          >
            Pre-inked, walnut rubber, self-inking, pocket, dater, counter &amp;
            blind paper embosser with instant vector proofs and quote slips.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.2)",
            paddingTop: 22,
            fontSize: 18,
            fontFamily: "monospace",
            color: "rgba(255,255,255,0.7)",
          }}
        >
          <span>47 × 18 mm · 58 × 22 mm · 45 mm round</span>
          <span>Demo project with sample data</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
