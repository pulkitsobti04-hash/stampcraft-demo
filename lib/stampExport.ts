import { INK_COLORS, InkColor, StampDesign, formatDimensions } from "./stampTypes";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Safely renders any uploaded image (PNG, JPG, or SVG data URL) through an
 * HTMLImageElement onto an offscreen canvas and recolours it to the active
 * stamp ink colour. SVG uploads are NEVER parsed or injected as inline HTML.
 */
export function tintLogoDataUrl(
  originalDataUrl: string,
  inkColor: InkColor
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";

    img.onload = () => {
      try {
        const maxDim = 480;
        const naturalW = img.naturalWidth || 240;
        const naturalH = img.naturalHeight || 240;
        const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
        const width = Math.max(1, Math.round(naturalW * scale));
        const height = Math.max(1, Math.round(naturalH * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          reject(new Error("Canvas context unavailable"));
          return;
        }

        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        // Check whether the image already uses transparency (common for PNG/SVG)
        let transparentPixels = 0;
        const totalPixels = width * height;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 245) transparentPixels++;
        }
        const hasTransparency = transparentPixels > totalPixels * 0.02;

        const [inkR, inkG, inkB] = hexToRgb(INK_COLORS[inkColor].hex);

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          if (a === 0) continue;

          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

          let inkAlpha: number;
          if (hasTransparency) {
            // Preserve crisp vector/PNG shapes and knock out near-white cutouts
            if (lum > 0.94) {
              inkAlpha = Math.round(a * ((1 - lum) / 0.06));
            } else {
              inkAlpha = a;
            }
          } else {
            // Opaque image (e.g. JPG on white background): map white -> transparent, dark -> ink
            const strength = Math.max(0, Math.min(1, (0.9 - lum) / 0.62));
            inkAlpha = Math.round(255 * strength);
          }

          data[i] = inkR;
          data[i + 1] = inkG;
          data[i + 2] = inkB;
          data[i + 3] = Math.max(0, Math.min(255, inkAlpha));
        }

        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      reject(new Error("Could not decode the uploaded image file."));
    };

    img.src = originalDataUrl;
  });
}

/**
 * Renders the live SVG stamp preview to a high-resolution PNG Blob.
 */
export function generateStampPngBlob(
  svgElement: SVGSVGElement,
  design: StampDesign
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const clone = svgElement.cloneNode(true) as SVGSVGElement;
      const viewBox = svgElement.viewBox.baseVal;
      const vbW = viewBox.width || 500;
      const vbH = viewBox.height || 240;

      const exportStampW = 1100;
      const exportStampH = Math.round((vbH / vbW) * exportStampW);
      const padX = 72;
      const padTop = 64;
      const footerH = 64;

      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", String(exportStampW));
      clone.setAttribute("height", String(exportStampH));

      const serializer = new XMLSerializer();
      const svgMarkup = serializer.serializeToString(clone);
      const svgBlob = new Blob([svgMarkup], {
        type: "image/svg+xml;charset=utf-8",
      });
      const objectUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = exportStampW + padX * 2;
          canvas.height = exportStampH + padTop + footerH + 24;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("Canvas unavailable"));
            return;
          }

          ctx.fillStyle = "#fffdf9";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, padX, padTop, exportStampW, exportStampH);

          ctx.fillStyle = "#5c564f";
          ctx.font = '500 22px Arial, Helvetica, sans-serif';
          ctx.textAlign = "center";
          const caption = `StampCraft Demo · ${formatDimensions(design)} · ${INK_COLORS[design.inkColor].label} Ink`;
          ctx.fillText(caption, canvas.width / 2, canvas.height - 26);

          URL.revokeObjectURL(objectUrl);

          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error("PNG blob conversion failed"));
              return;
            }
            resolve(blob);
          }, "image/png");
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          reject(err);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Failed to render SVG preview to PNG"));
      };

      img.src = objectUrl;
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Exports the live SVG stamp preview to a high-resolution PNG file.
 */
export async function downloadStampPng(
  svgElement: SVGSVGElement,
  design: StampDesign
): Promise<void> {
  const blob = await generateStampPngBlob(svgElement, design);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `stampcraft-${design.shape}-${design.widthMm}x${design.heightMm}mm.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
