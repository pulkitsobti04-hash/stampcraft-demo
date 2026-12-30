import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_FONT_MAP,
  isAllowedFontFamily,
  isAllowedGstaticFontUrl,
} from "@/lib/security/fontUrlGuard";

const MAX_CACHE_ENTRIES = 120;
const MAX_FONT_BYTES = 5 * 1024 * 1024; // 5 MB max font binary
const FETCH_TIMEOUT_MS = 8_000;

// Bounded in-memory cache across warm serverless/dev requests
const ttfMemoryCache = new Map<string, ArrayBuffer>();

function hasValidFontSignature(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 1024 || buf.byteLength > MAX_FONT_BYTES) return false;
  const b = new Uint8Array(buf, 0, 4);
  // TrueType (00 01 00 00), OpenType CFF ('OTTO'), Apple TrueType ('true'), TTC ('ttcf')
  const isTtf = b[0] === 0x00 && b[1] === 0x01 && b[2] === 0x00 && b[3] === 0x00;
  const tag = String.fromCharCode(b[0], b[1], b[2], b[3]);
  return isTtf || tag === "OTTO" || tag === "true" || tag === "ttcf";
}

async function fetchWithTimeoutNoRedirect(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        ...init,
        redirect: "error",
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.status >= 500 && attempt < 2) {
        await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
      }
    }
  }
  throw lastError ?? new Error("Font fetch failed");
}

async function fetchGoogleFontTtfUrl(
  family: string,
  weight: number,
  italic: boolean
): Promise<string | null> {
  const familyParam = encodeURIComponent(family).replace(/%20/g, "+");
  const candidates = italic
    ? [
        `https://fonts.googleapis.com/css2?family=${familyParam}:ital,wght@1,${weight}`,
        `https://fonts.googleapis.com/css2?family=${familyParam}:wght@${weight}`,
        `https://fonts.googleapis.com/css2?family=${familyParam}`,
      ]
    : [
        `https://fonts.googleapis.com/css2?family=${familyParam}:wght@${weight}`,
        `https://fonts.googleapis.com/css2?family=${familyParam}`,
      ];

  for (const cssUrl of candidates) {
    const res = await fetchWithTimeoutNoRedirect(cssUrl, {
      headers: {
        // Legacy Java UA instructs Google Fonts to serve direct full .ttf URLs (not woff2)
        "User-Agent": "Java/1.8.0",
        Accept: "text/css,*/*;q=0.1",
      },
      cache: "force-cache",
    });
    if (!res.ok) continue;
    const css = await res.text();
    if (css.length > 200_000) continue;
    const match = css.match(
      /url\((https:\/\/fonts\.gstatic\.com\/[^)\s'"]+\.(?:ttf|otf))\)/i
    );
    if (match?.[1] && isAllowedGstaticFontUrl(match[1])) {
      return match[1];
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawFamily = searchParams.get("family") ?? "";
  const family = rawFamily.trim();

  // Strictly block path traversal, URLs, and any family outside our curated list
  if (!isAllowedFontFamily(family)) {
    return NextResponse.json(
      { error: "Requested font family is not supported." },
      { status: 400, headers: { "X-Content-Type-Options": "nosniff" } }
    );
  }

  const fontDef = ALLOWED_FONT_MAP.get(family)!;
  const weightRaw = Number(searchParams.get("weight") ?? "400");
  const requestedWeight = Number.isFinite(weightRaw)
    ? Math.max(100, Math.min(900, Math.round(weightRaw / 100) * 100))
    : 400;
  // Snap strictly to the font's declared weights
  const weight = fontDef.weights.reduce(
    (best, w) =>
      Math.abs(w - requestedWeight) < Math.abs(best - requestedWeight) ? w : best,
    fontDef.weights[0]
  );
  const italic = searchParams.get("italic") === "1" && fontDef.hasItalic;

  const cacheKey = `${family}:${weight}:${italic ? 1 : 0}`;
  const cached = ttfMemoryCache.get(cacheKey);
  if (cached) {
    return new NextResponse(cached, {
      status: 200,
      headers: {
        "Content-Type": "font/ttf",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  try {
    const ttfUrl = await fetchGoogleFontTtfUrl(family, weight, italic);
    if (!ttfUrl || !isAllowedGstaticFontUrl(ttfUrl)) {
      return NextResponse.json(
        { error: "Requested font file is currently unavailable." },
        { status: 404, headers: { "X-Content-Type-Options": "nosniff" } }
      );
    }

    const fontRes = await fetchWithTimeoutNoRedirect(ttfUrl, {
      cache: "force-cache",
    });
    if (!fontRes.ok) {
      return NextResponse.json(
        { error: "Unable to download requested font file." },
        { status: 502, headers: { "X-Content-Type-Options": "nosniff" } }
      );
    }

    const contentLength = Number(fontRes.headers.get("content-length") ?? "0");
    if (contentLength > MAX_FONT_BYTES) {
      return NextResponse.json(
        { error: "Font file exceeded maximum allowed size." },
        { status: 502, headers: { "X-Content-Type-Options": "nosniff" } }
      );
    }

    const buf = await fontRes.arrayBuffer();
    if (!hasValidFontSignature(buf)) {
      return NextResponse.json(
        { error: "Downloaded font file failed validation." },
        { status: 502, headers: { "X-Content-Type-Options": "nosniff" } }
      );
    }

    if (ttfMemoryCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = ttfMemoryCache.keys().next().value;
      if (oldestKey) ttfMemoryCache.delete(oldestKey);
    }
    ttfMemoryCache.set(cacheKey, buf);

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "font/ttf",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Font service is temporarily unavailable." },
      { status: 502, headers: { "X-Content-Type-Options": "nosniff" } }
    );
  }
}
