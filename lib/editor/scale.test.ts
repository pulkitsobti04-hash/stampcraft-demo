import { describe, expect, it } from "vitest";
import {
  BANK_CARD_WIDTH_MM,
  DEFAULT_CSS_PX_PER_MM,
  computeFitZoom,
  getEffectivePxPerMm,
  measureStampSpanOnRulerMm,
  mmToScreenPx,
  pxPerMmFromBankCardWidthPx,
  screenPxToMm,
} from "./scale";
import { migrateLegacyDesignToEditorDoc } from "./migration";
import { createDefaultDesign } from "@/lib/stampTypes";

describe("Stamp Studio shared mm-to-pixel ruler accuracy", () => {
  const ZOOM_LEVELS = [25, 50, 75, 100, 125, 150, 200, 300, 400];
  const PAN_OFFSETS = [-140, -37.5, 0, 42.25, 185];

  it("measures a 52 mm round stamp as exactly 52.00 mm on both top and left rulers at every zoom level", () => {
    for (const zoom of ZOOM_LEVELS) {
      for (const pan of PAN_OFFSETS) {
        const horiz = measureStampSpanOnRulerMm(52, 920, zoom, pan);
        const vert = measureStampSpanOnRulerMm(52, 640, zoom, pan);

        expect(horiz.startMm).toBeCloseTo(0, 6);
        expect(horiz.endMm).toBeCloseTo(52, 6);
        expect(horiz.measuredMm).toBeCloseTo(52, 6);

        expect(vert.startMm).toBeCloseTo(0, 6);
        expect(vert.endMm).toBeCloseTo(52, 6);
        expect(vert.measuredMm).toBeCloseTo(52, 6);
      }
    }
  });

  it("measures a 70 x 30 mm rectangular stamp as exactly 70 mm wide and 30 mm tall at every zoom level", () => {
    for (const zoom of ZOOM_LEVELS) {
      const horiz = measureStampSpanOnRulerMm(70, 1100, zoom, 0);
      const vert = measureStampSpanOnRulerMm(30, 700, zoom, 0);
      expect(horiz.measuredMm).toBeCloseTo(70, 6);
      expect(vert.measuredMm).toBeCloseTo(30, 6);
    }
  });

  it("preserves exact 52 mm ruler measurement after bank-card (85.6 x 54 mm) screen calibration", () => {
    const calibrated = pxPerMmFromBankCardWidthPx(360); // e.g., high-DPI calibrated monitor
    expect(calibrated * BANK_CARD_WIDTH_MM).toBeCloseTo(360, 6);

    for (const zoom of ZOOM_LEVELS) {
      const span = measureStampSpanOnRulerMm(52, 900, zoom, 15, calibrated);
      expect(span.measuredMm).toBeCloseTo(52, 6);
      expect(span.renderedPx).toBeCloseTo(
        52 * getEffectivePxPerMm(zoom, calibrated),
        6
      );
    }
  });

  it("round-trips mmToScreenPx and screenPxToMm without drift", () => {
    for (const zoom of ZOOM_LEVELS) {
      const px = mmToScreenPx(52, zoom, DEFAULT_CSS_PX_PER_MM);
      const mm = screenPxToMm(px, zoom, DEFAULT_CSS_PX_PER_MM);
      expect(mm).toBeCloseTo(52, 6);
    }
  });

  it("computes valid Fit zoom within 25%..400% for both mobile and desktop viewports", () => {
    const fitMobile = computeFitZoom(360, 420, 52, 52);
    const fitDesktop = computeFitZoom(960, 680, 70, 30);
    expect(fitMobile).toBeGreaterThanOrEqual(25);
    expect(fitMobile).toBeLessThanOrEqual(400);
    expect(fitDesktop).toBeGreaterThanOrEqual(25);
    expect(fitDesktop).toBeLessThanOrEqual(400);
  });

  it("migrates legacy saved StampDesign into EditorDocument without losing text lines or dimensions", () => {
    const legacy = createDefaultDesign("self-inking", "KAVERI PRINT WORKS");
    const migrated = migrateLegacyDesignToEditorDoc(legacy);
    expect(migrated.version).toBe(2);
    expect(migrated.widthMm).toBe(legacy.widthMm);
    expect(migrated.heightMm).toBe(legacy.heightMm);
    const textCount = migrated.objects.filter((o) => o.type === "text").length;
    expect(textCount).toBe(legacy.lines.length);
  });
});
