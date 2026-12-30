export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMAGE_WIDTH_PX = 4096;
export const MAX_IMAGE_HEIGHT_PX = 4096;
export const MAX_IMAGE_TOTAL_PIXELS = 16_000_000; // 16 MP decompression bomb cap

export type DetectedImageKind = "png" | "jpeg" | "svg";

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

/**
 * Inspects real file header bytes rather than trusting filename extensions or MIME types.
 * Returns "png", "jpeg", "svg", or null if the bytes are not a supported image format.
 */
export function detectImageSignature(bytes: Uint8Array): DetectedImageKind | null {
  if (!bytes || bytes.byteLength < 8) return null;

  // 1. PNG signature (8 bytes)
  let isPng = true;
  for (let i = 0; i < PNG_MAGIC.length; i++) {
    if (bytes[i] !== PNG_MAGIC[i]) {
      isPng = false;
      break;
    }
  }
  if (isPng) return "png";

  // 2. JPEG signature (SOI + marker prefix FF D8 FF)
  if (
    bytes[0] === JPEG_MAGIC[0] &&
    bytes[1] === JPEG_MAGIC[1] &&
    bytes[2] === JPEG_MAGIC[2]
  ) {
    return "jpeg";
  }

  // 3. SVG text signature: must be valid UTF-8 text (no NUL bytes) starting with optional
  // BOM / whitespace / XML prolog / comments, followed by `<svg`
  const probeLen = Math.min(bytes.byteLength, 4096);
  for (let i = 0; i < probeLen; i++) {
    if (bytes[i] === 0x00) return null;
  }
  const head = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.subarray(0, probeLen))
    .replace(/^\uFEFF/, "")
    .trimStart();

  // Reject HTML documents disguised as .svg
  if (/^<!doctype\s+html\b|^<html\b/i.test(head)) return null;

  // Strip optional XML prolog, DOCTYPE svg, and leading comments
  const stripped = head
    .replace(/^<\?xml[\s\S]*?\?>\s*/i, "")
    .replace(/^(?:<!--[\s\S]*?-->\s*)+/, "")
    .replace(/^<!doctype\s+svg\b[^>]*>\s*/i, "")
    .replace(/^(?:<!--[\s\S]*?-->\s*)+/, "");

  if (/^<svg(?:\s|>|\/)/i.test(stripped)) {
    return "svg";
  }

  return null;
}

/**
 * Reads PNG IHDR dimensions directly from raw bytes so decompression bombs
 * can be rejected BEFORE the browser decodes the bitmap into memory.
 */
export function readPngHeaderDimensions(
  bytes: Uint8Array
): { width: number; height: number } | null {
  if (bytes.byteLength < 24) return null;
  // Bytes 12..15 must be "IHDR"
  if (
    bytes[12] !== 0x49 ||
    bytes[13] !== 0x48 ||
    bytes[14] !== 0x44 ||
    bytes[15] !== 0x52
  ) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  return { width, height };
}

/**
 * Reads JPEG SOF0/SOF1/SOF2 frame dimensions directly from raw bytes so huge
 * compressed JPEGs can be rejected before canvas decoding.
 */
export function readJpegHeaderDimensions(
  bytes: Uint8Array
): { width: number; height: number } | null {
  if (bytes.byteLength < 12 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }
  let offset = 2;
  while (offset + 8 < bytes.byteLength) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    while (offset < bytes.byteLength && bytes[offset] === 0xff) offset++;
    if (offset >= bytes.byteLength) break;
    const marker = bytes[offset++];
    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > bytes.byteLength) break;
    const segLen = (bytes[offset] << 8) | bytes[offset + 1];
    if (segLen < 2 || offset + segLen > bytes.byteLength) break;

    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && offset + 7 < bytes.byteLength) {
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      return { width, height };
    }
    offset += segLen;
  }
  return null;
}

export function validateImagePixelLimits(
  width: number,
  height: number
): { ok: true } | { ok: false; error: string } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    return { ok: false, error: "Image dimensions are invalid." };
  }
  if (width > MAX_IMAGE_WIDTH_PX || height > MAX_IMAGE_HEIGHT_PX) {
    return {
      ok: false,
      error: `Image is too large (${width} × ${height} px). Maximum supported size is ${MAX_IMAGE_WIDTH_PX} × ${MAX_IMAGE_HEIGHT_PX} px.`,
    };
  }
  if (width * height > MAX_IMAGE_TOTAL_PIXELS) {
    return {
      ok: false,
      error: "Image exceeds the 16 megapixel safety limit. Please resize it first.",
    };
  }
  return { ok: true };
}

const FORBIDDEN_SVG_TAGS = new Set([
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "audio",
  "video",
  "link",
  "meta",
  "base",
  "applet",
  "form",
  "input",
  "button",
  "textarea",
  "select",
  "handler",
  "listener",
  "animate",
  "animatemotion",
  "animatetransform",
  "set",
]);

function isUnsafeSvgUrl(val: string): boolean {
  const cleaned = val
    .replace(/[\u0000-\u0020]+/g, "")
    .toLowerCase();
  if (!cleaned) return false;
  // Only internal `#fragment` references are safe inside uploaded SVGs
  if (cleaned.startsWith("#")) return false;
  return true;
}

function sanitizeSvgStyleValue(styleText: string): string {
  // Remove @import, external url(...), javascript:, expression(), behavior:, -moz-binding
  let out = styleText.replace(/@import[^;]*;?/gi, "");
  out = out.replace(/expression\s*\([^)]*\)/gi, "");
  out = out.replace(/behavior\s*:[^;]*;?/gi, "");
  out = out.replace(/-moz-binding\s*:[^;]*;?/gi, "");
  out = out.replace(/url\s*\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (full, _q, target) => {
    return isUnsafeSvgUrl(String(target)) ? "none" : full;
  });
  return out;
}

/**
 * Strips scripts, event handlers (`on*`), `<foreignObject>`, unsafe tags,
 * and all external links / `javascript:` URLs from an SVG string.
 * Works both in browser (DOMParser) and in Node tests (deterministic XML strip).
 */
export function sanitizeSvgMarkup(rawSvg: string): string | null {
  if (typeof rawSvg !== "string" || rawSvg.trim().length === 0) return null;
  if (rawSvg.length > MAX_UPLOAD_BYTES) return null;

  // Strip XML entity definitions / DOCTYPE (blocks XXE / billion laughs)
  let cleaned = rawSvg
    .replace(/^\uFEFF/, "")
    .replace(/<!DOCTYPE[\s\S]*?(?:\[[\s\S]*?\]\s*)?>/gi, "")
    .replace(/<!ENTITY[\s\S]*?>/gi, "");

  if (typeof DOMParser !== "undefined" && typeof XMLSerializer !== "undefined") {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(cleaned, "image/svg+xml");
      const root = doc.documentElement;
      if (
        !root ||
        root.nodeName.toLowerCase() !== "svg" ||
        doc.getElementsByTagName("parsererror").length > 0
      ) {
        return null;
      }

      const walk = (node: Element) => {
        const children = Array.from(node.children);
        for (const child of children) {
          const tag = child.localName?.toLowerCase() || child.tagName.toLowerCase();
          if (FORBIDDEN_SVG_TAGS.has(tag)) {
            child.remove();
            continue;
          }
          if (tag === "style") {
            child.textContent = sanitizeSvgStyleValue(child.textContent ?? "");
          }
          walk(child);
        }

        const attrs = Array.from(node.attributes);
        for (const attr of attrs) {
          const name = attr.name.toLowerCase();
          const val = attr.value;
          if (name.startsWith("on")) {
            node.removeAttribute(attr.name);
            continue;
          }
          if (
            name === "href" ||
            name === "xlink:href" ||
            name.endsWith(":href") ||
            name === "src" ||
            name === "action" ||
            name === "formaction"
          ) {
            if (isUnsafeSvgUrl(val)) {
              node.removeAttribute(attr.name);
            }
            continue;
          }
          if (name === "style") {
            const safeStyle = sanitizeSvgStyleValue(val);
            if (safeStyle.trim()) node.setAttribute(attr.name, safeStyle);
            else node.removeAttribute(attr.name);
            continue;
          }
          // Strip url(https://...) or javascript: inside presentation attributes (fill, filter, clip-path, etc.)
          if (/url\s*\(/i.test(val) || /javascript\s*:/i.test(val)) {
            const safeVal = sanitizeSvgStyleValue(val);
            if (/javascript\s*:/i.test(safeVal)) {
              node.removeAttribute(attr.name);
            } else {
              node.setAttribute(attr.name, safeVal);
            }
          }
        }
      };

      walk(root);
      if (!root.getAttribute("xmlns")) {
        root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      }
      return new XMLSerializer().serializeToString(root);
    } catch {
      return null;
    }
  }

  // Fallback sanitizer for non-DOM environments (Node unit tests & server-side checks)
  if (!/<svg(?:\s|>)/i.test(cleaned)) return null;

  const forbiddenList = Array.from(FORBIDDEN_SVG_TAGS).join("|");
  // Remove paired forbidden tags (loop to handle nested obfuscation)
  const pairedRe = new RegExp(
    `<(${forbiddenList})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`,
    "gi"
  );
  const selfClosingRe = new RegExp(`<(${forbiddenList})\\b[^>]*\\/?>`, "gi");
  let prev = "";
  while (prev !== cleaned) {
    prev = cleaned;
    cleaned = cleaned.replace(pairedRe, "").replace(selfClosingRe, "");
  }

  // Sanitize inline <style> blocks
  cleaned = cleaned.replace(
    /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi,
    (_m, css) => `<style>${sanitizeSvgStyleValue(String(css))}</style>`
  );

  // Strip on* event handler attributes
  cleaned = cleaned.replace(
    /\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
    ""
  );

  // Strip external / javascript href, xlink:href, src attributes
  cleaned = cleaned.replace(
    /\s+(?:xlink:)?(?:href|src|action|formaction)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, q1, q2, q3) => {
      const target = String(q1 ?? q2 ?? q3 ?? "");
      return isUnsafeSvgUrl(target) ? "" : match;
    }
  );

  // Sanitize style="..." attributes
  cleaned = cleaned.replace(
    /\s+style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
    (_m, q1, q2) => {
      const safe = sanitizeSvgStyleValue(String(q1 ?? q2 ?? ""));
      return safe.trim() ? ` style="${safe.replace(/"/g, "&quot;")}"` : "";
    }
  );

  // Strip javascript: anywhere in remaining attribute values
  cleaned = cleaned.replace(
    /\s+[a-z0-9_:-]+\s*=\s*(?:"[^"]*javascript:[^"]*"|'[^']*javascript:[^']*')/gi,
    ""
  );

  return cleaned.trim();
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Validates an uploaded File by real byte signature, file size (<= 2 MB),
 * header pixel limits (<= 4096x4096 / 16 MP), and sanitizes SVG uploads.
 * Returns a clean, safe data URL ready for image-element decoding.
 */
export async function validateAndSanitizeUploadedFile(
  file: File
): Promise<
  | { ok: true; kind: DetectedImageKind; safeDataUrl: string }
  | { ok: false; error: string }
> {
  if (!file || file.size <= 0) {
    return { ok: false, error: "The selected file is empty." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: "File exceeds the 2 MB maximum upload limit.",
    };
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return { ok: false, error: "Could not read the selected file." };
  }

  const kind = detectImageSignature(bytes);
  if (!kind) {
    return {
      ok: false,
      error:
        "Unsupported or invalid image file. Only genuine PNG, JPG, and SVG files are allowed.",
    };
  }

  if (kind === "png") {
    const dims = readPngHeaderDimensions(bytes);
    if (!dims) {
      return { ok: false, error: "PNG file header is invalid or corrupted." };
    }
    const pxCheck = validateImagePixelLimits(dims.width, dims.height);
    if (!pxCheck.ok) return pxCheck;
    return {
      ok: true,
      kind,
      safeDataUrl: `data:image/png;base64,${bytesToBase64(bytes)}`,
    };
  }

  if (kind === "jpeg") {
    const dims = readJpegHeaderDimensions(bytes);
    if (dims) {
      const pxCheck = validateImagePixelLimits(dims.width, dims.height);
      if (!pxCheck.ok) return pxCheck;
    }
    return {
      ok: true,
      kind,
      safeDataUrl: `data:image/jpeg;base64,${bytesToBase64(bytes)}`,
    };
  }

  // SVG: decode UTF-8 and run strict sanitizer before encoding as base64 data URL
  const rawSvg = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  const sanitizedSvg = sanitizeSvgMarkup(rawSvg);
  if (!sanitizedSvg) {
    return {
      ok: false,
      error: "SVG file could not be safely parsed. Try exporting a clean SVG or PNG.",
    };
  }
  const cleanBytes = new TextEncoder().encode(sanitizedSvg);
  return {
    ok: true,
    kind: "svg",
    safeDataUrl: `data:image/svg+xml;base64,${bytesToBase64(cleanBytes)}`,
  };
}

/**
 * Validates that an image data URL stored in a design or imported JSON is strictly
 * PNG, JPEG, or sanitized SVG (never javascript:, http:, data:text/html, or unsanitized SVG).
 */
export function sanitizeImageDataUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (trimmed.length < 24 || trimmed.length > 3_200_000) return null;

  if (/^data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }

  const svgBase64 = trimmed.match(/^data:image\/svg\+xml(?:;charset=[^;,]+)?;base64,([A-Za-z0-9+/=\s]+)$/i);
  if (svgBase64?.[1]) {
    try {
      const decoded =
        typeof Buffer !== "undefined"
          ? Buffer.from(svgBase64[1], "base64").toString("utf8")
          : decodeURIComponent(escape(atob(svgBase64[1].replace(/\s+/g, ""))));
      const clean = sanitizeSvgMarkup(decoded);
      if (!clean) return null;
      const cleanBytes = new TextEncoder().encode(clean);
      return `data:image/svg+xml;base64,${bytesToBase64(cleanBytes)}`;
    } catch {
      return null;
    }
  }

  const svgUtf8 = trimmed.match(/^data:image\/svg\+xml(?:;charset=[^;,]+)?,(.+)$/i);
  if (svgUtf8?.[1]) {
    try {
      const decoded = decodeURIComponent(svgUtf8[1]);
      const clean = sanitizeSvgMarkup(decoded);
      if (!clean) return null;
      const cleanBytes = new TextEncoder().encode(clean);
      return `data:image/svg+xml;base64,${bytesToBase64(cleanBytes)}`;
    } catch {
      return null;
    }
  }

  return null;
}
