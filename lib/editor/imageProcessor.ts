import { INK_COLORS, InkColor } from "@/lib/stampTypes";
import {
  sanitizeImageDataUrl,
  validateImagePixelLimits,
} from "@/lib/security/uploadSecurity";

export interface ImageProcessOptions {
  originalDataUrl: string;
  inkColor: InkColor;
  cropX: number; // 0..1
  cropY: number; // 0..1
  cropW: number; // 0..1
  cropH: number; // 0..1
  removeWhiteBg: boolean;
  threshold: number; // 0 = smooth alpha tint, 1..255 = pure B&W ink threshold
  invert: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Safely processes an uploaded PNG, JPG, or SVG data URL via an HTMLImageElement
 * onto an offscreen canvas (NEVER injecting SVG uploads as inline HTML).
 * Supports normalized crop, white background removal, pure B&W threshold slider,
 * inversion, and single-colour ink tinting.
 */
export function processUploadedStampImage(
  opts: ImageProcessOptions
): Promise<{ dataUrl: string; naturalWidth: number; naturalHeight: number }> {
  return new Promise((resolve, reject) => {
    const safeSource = sanitizeImageDataUrl(opts.originalDataUrl);
    if (!safeSource) {
      reject(new Error("Unsupported or unsafe image data."));
      return;
    }

    const img = new Image();
    img.decoding = "async";

    img.onload = () => {
      try {
        const natW = img.naturalWidth || 300;
        const natH = img.naturalHeight || 300;
        const pxCheck = validateImagePixelLimits(natW, natH);
        if (!pxCheck.ok) {
          reject(new Error(pxCheck.error));
          return;
        }

        const sx = Math.max(0, Math.min(natW - 1, Math.round(opts.cropX * natW)));
        const sy = Math.max(0, Math.min(natH - 1, Math.round(opts.cropY * natH)));
        const sw = Math.max(1, Math.min(natW - sx, Math.round(opts.cropW * natW)));
        const sh = Math.max(1, Math.min(natH - sy, Math.round(opts.cropH * natH)));

        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(sw, sh));
        const outW = Math.max(1, Math.round(sw * scale));
        const outH = Math.max(1, Math.round(sh * scale));

        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }

        ctx.clearRect(0, 0, outW, outH);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

        const imgData = ctx.getImageData(0, 0, outW, outH);
        const data = imgData.data;

        let transparentPx = 0;
        const totalPx = outW * outH;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 245) transparentPx++;
        }
        const hasAlpha = transparentPx > totalPx * 0.02;

        const [inkR, inkG, inkB] = hexToRgb(INK_COLORS[opts.inkColor].hex);

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          if (a === 0 && !opts.invert) continue;

          let lum255 = 0.299 * r + 0.587 * g + 0.114 * b;
          if (opts.invert) {
            lum255 = 255 - lum255;
          }

          let inkAlpha: number;
          if (opts.threshold > 0) {
            // Pure printable 1-bit B&W threshold
            if (hasAlpha && a < 80 && !opts.invert) {
              inkAlpha = 0;
            } else {
              inkAlpha = lum255 < opts.threshold ? 255 : 0;
            }
          } else if (opts.removeWhiteBg) {
            if (hasAlpha && !opts.invert) {
              inkAlpha =
                lum255 > 240 ? Math.round(a * ((255 - lum255) / 15)) : a;
            } else {
              const strength = Math.max(0, Math.min(1, (232 - lum255) / 165));
              inkAlpha = Math.round(255 * strength);
            }
          } else {
            const strength = Math.max(0, Math.min(1, (255 - lum255) / 255));
            inkAlpha = hasAlpha
              ? Math.round(a * Math.max(0.25, strength))
              : Math.round(255 * strength);
          }

          data[i] = inkR;
          data[i + 1] = inkG;
          data[i + 2] = inkB;
          data[i + 3] = Math.max(0, Math.min(255, inkAlpha));
        }

        ctx.putImageData(imgData, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL("image/png"),
          naturalWidth: natW,
          naturalHeight: natH,
        });
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => reject(new Error("Could not decode uploaded image"));
    img.src = safeSource;
  });
}
