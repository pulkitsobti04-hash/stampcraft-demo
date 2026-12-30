import { EDITOR_FONTS } from "@/lib/editor/fonts";

export const ALLOWED_FONT_MAP = new Map(
  EDITOR_FONTS.map((f) => [f.googleFamily, f])
);

export function isAllowedFontFamily(rawFamily: string): boolean {
  const family = rawFamily.trim();
  if (!family || family.length > 64) return false;
  if (/[\\/:.?#%&]|\.\./.test(family)) return false;
  return ALLOWED_FONT_MAP.has(family);
}

export function isAllowedGstaticFontUrl(rawUrl: string): boolean {
  if (
    !rawUrl ||
    rawUrl.includes("..") ||
    rawUrl.includes("\\") ||
    /%2e|%2f|%5c/i.test(rawUrl)
  ) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.hostname !== "fonts.gstatic.com") return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    return /^\/s\/[A-Za-z0-9/_.-]+\.(?:ttf|otf)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}
