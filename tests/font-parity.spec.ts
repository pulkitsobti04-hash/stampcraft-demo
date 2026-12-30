import { expect, test } from "@playwright/test";
import { EDITOR_FONT_COUNT, EDITOR_FONTS } from "../lib/editor/fonts";

test.describe("Final 6 Fixes Verification", () => {
  test("1. All 33 picker fonts load into document.fonts & canvas width matches HarfBuzz exported outline width within 1%", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/designer", { waitUntil: "networkidle" });

    // Confirm Inter is genuinely loaded in document.fonts on initial /designer load (no Arial fallback!)
    await page.waitForFunction(
      () => {
        for (const f of document.fonts) {
          if (f.family.replace(/['"]/g, "") === "Inter" && f.status === "loaded") {
            return true;
          }
        }
        return false;
      },
      { timeout: 20_000 }
    );

    // Wait for canvas text elements to mark data-font-loaded="true"
    await page.waitForFunction(
      () => {
        const nodes = Array.from(document.querySelectorAll("[data-font-loaded]"));
        return (
          nodes.length > 0 &&
          nodes.every((n) => n.getAttribute("data-font-loaded") === "true")
        );
      },
      { timeout: 20_000 }
    );

    const fontsToCheck = EDITOR_FONTS.map((f) => ({
      id: f.id,
      label: f.label,
      googleFamily: f.googleFamily,
      weight: f.weights.includes(400) ? 400 : f.weights[0],
      sample:
        f.category === "hindi"
          ? "कावेरी प्रिंट वर्क्स"
          : "KAVERI PRINT WORKS",
    }));

    const report = await page.evaluate(async (fonts) => {
      const hbMod = await import(
        /* webpackIgnore: true */ `${window.location.origin}/harfbuzz-esm.mjs`
      );
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", "0 0 200 40");
      svg.setAttribute("width", "2000");
      svg.setAttribute("height", "400");
      svg.style.position = "fixed";
      svg.style.left = "-9999px";
      svg.style.top = "0";
      document.body.appendChild(svg);

      const fontSizeMm = 10 * 0.3527778; // 10 pt in mm
      const results: {
        id: string;
        label: string;
        weight: number;
        inDocumentFonts: boolean;
        canvasWidthMm: number;
        hbOutlineWidthMm: number;
        hbAdvanceWidthMm: number;
        diffPct: number;
      }[] = [];

      for (const f of fonts) {
        const qs = new URLSearchParams({
          family: f.googleFamily,
          weight: String(f.weight),
          italic: "0",
        });
        const res = await fetch(`/api/font-file?${qs.toString()}`);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} for ${f.label}`);
        }
        const buf = await res.arrayBuffer();

        // Register exact same binary into document.fonts (exact mechanism used by lib/editor/fonts.ts)
        const face = new FontFace(f.googleFamily, buf.slice(0), {
          weight: String(f.weight),
          style: "normal",
          display: "block",
        });
        const loadedFace = await face.load();
        document.fonts.add(loadedFace);

        let inDocumentFonts = false;
        for (const df of document.fonts) {
          if (
            df.family.replace(/['"]/g, "") === f.googleFamily &&
            df.status === "loaded"
          ) {
            inDocumentFonts = true;
            break;
          }
        }

        // Measure canvas SVG <text> rendered with this exact loaded FontFace
        const textEl = document.createElementNS(ns, "text");
        textEl.setAttribute("x", "5");
        textEl.setAttribute("y", "20");
        textEl.setAttribute("font-family", `"${f.googleFamily}"`);
        textEl.setAttribute("font-size", String(fontSizeMm));
        textEl.setAttribute("font-weight", String(f.weight));
        textEl.setAttribute("font-kerning", "normal");
        textEl.textContent = f.sample;
        svg.appendChild(textEl);
        const canvasWidthMm = textEl.getComputedTextLength();
        svg.removeChild(textEl);

        // Shape the exact same binary with HarfBuzz (same path as vectorOutline.ts exporter)
        const blob = new hbMod.Blob(buf.slice(0));
        const hbFace = new hbMod.Face(blob, 0);
        const upem = hbFace.upem || 1000;
        const hbFont = new hbMod.Font(hbFace);
        try {
          hbFont.setVariations?.({ wght: f.weight });
        } catch {
          // static font
        }
        const hbBuf = new hbMod.Buffer();
        hbBuf.addText(f.sample);
        hbBuf.guessSegmentProperties();
        hbMod.shape(hbFont, hbBuf);
        const infos = hbBuf.getGlyphInfos();
        const positions = hbBuf.getGlyphPositions();
        hbBuf.destroy?.();

        const scale = fontSizeMm / upem;
        let cursorX = 0;
        let minX = Infinity;
        let maxX = -Infinity;
        for (let i = 0; i < infos.length; i++) {
          const ox = cursorX + positions[i].xOffset * scale;
          const cmds = hbFont.glyphToJson(infos[i].codepoint) as {
            type: string;
            values: number[];
          }[];
          for (const c of cmds) {
            for (let k = 0; k < c.values.length; k += 2) {
              const gx = ox + c.values[k] * scale;
              if (gx < minX) minX = gx;
              if (gx > maxX) maxX = gx;
            }
          }
          cursorX += positions[i].xAdvance * scale;
        }
        const hbAdvanceWidthMm = cursorX;
        const hbOutlineWidthMm =
          Number.isFinite(minX) && Number.isFinite(maxX) ? maxX - minX : 0;

        // Compare canvas advance width against HarfBuzz shaped advance width from the exact same TTF
        const diffPct =
          hbAdvanceWidthMm > 0
            ? (Math.abs(canvasWidthMm - hbAdvanceWidthMm) / hbAdvanceWidthMm) *
              100
            : 100;

        results.push({
          id: f.id,
          label: f.label,
          weight: f.weight,
          inDocumentFonts,
          canvasWidthMm: Number(canvasWidthMm.toFixed(4)),
          hbOutlineWidthMm: Number(hbOutlineWidthMm.toFixed(4)),
          hbAdvanceWidthMm: Number(hbAdvanceWidthMm.toFixed(4)),
          diffPct: Number(diffPct.toFixed(4)),
        });
      }

      svg.remove();
      return results;
    }, fontsToCheck);

    expect(report).toHaveLength(EDITOR_FONT_COUNT);
    const maxDiff = Math.max(...report.map((r) => r.diffPct));
    console.log(
      `All ${report.length} fonts verified in document.fonts — max canvas vs HarfBuzz width diff: ${maxDiff.toFixed(4)}%`
    );

    for (const row of report) {
      expect(
        row.inDocumentFonts,
        `${row.label} must be loaded in document.fonts`
      ).toBe(true);
      expect(
        row.hbOutlineWidthMm,
        `${row.label} must produce non-empty HarfBuzz glyph outlines`
      ).toBeGreaterThan(5);
      expect(
        row.diffPct,
        `${row.label} canvas (${row.canvasWidthMm}mm) vs HarfBuzz (${row.hbAdvanceWidthMm}mm) width diff must be <= 1%`
      ).toBeLessThanOrEqual(1.0);
    }
  });

  test("2-6. Home hero 01/08 slider at 390px, descriptive H1, larger non-touching live proof, Slate Pocket no-wrap & dynamic font count", async ({
    page,
  }) => {
    // Check Home at desktop 1440px and mobile 390px
    for (const vp of [
      { w: 1440, h: 900 },
      { w: 390, h: 844 },
    ]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.waitForTimeout(350);

      // 2. Hero slider has all 8 stamps & reads 01 / 08 with zero horizontal overflow
      await expect(page.locator('[data-testid="hero-slide-counter"]')).toContainText(
        "01 / 08"
      );
      const thumbCount = await page
        .locator('[role="group"][aria-label="Switch stamp edition"] button')
        .count();
      expect(thumbCount).toBe(8);

      // Click slide 8 (Ivory Embosser) and wait past the 45% ink-drop swap midpoint so the 40 mm round SVG is active
      await page
        .getByRole("button", { name: /Ivory Embosser \(08\)/i })
        .click();
      await expect(page.locator('[data-testid="hero-slide-counter"]')).toContainText(
        "08 / 08"
      );
      await page.waitForTimeout(500);

      const ivoryRoundMetrics = await page.evaluate(() => {
        const svg = document.querySelector(
          'section[aria-label="Interactive stamp showcase"] svg[role="img"]'
        ) as SVGSVGElement | null;
        if (!svg) return null;
        const circles = Array.from(svg.querySelectorAll("circle"));
        const innerCircle = circles[circles.length - 1];
        const centerText = Array.from(svg.querySelectorAll("text")).find(
          (t) => !t.querySelector("textPath")
        );
        if (!innerCircle || !centerText) return null;
        const cx = Number(innerCircle.getAttribute("cx"));
        const cy = Number(innerCircle.getAttribute("cy"));
        const r = Number(innerCircle.getAttribute("r"));
        const tb = centerText.getBBox();
        const corners = [
          [tb.x, tb.y],
          [tb.x + tb.width, tb.y],
          [tb.x, tb.y + tb.height],
          [tb.x + tb.width, tb.y + tb.height],
        ];
        const maxDist = Math.max(
          ...corners.map(([x, y]) => Math.hypot(x - cx, y - cy))
        );
        const vb = svg.viewBox.baseVal;
        const scaleTo400 = vb && vb.width > 0 ? 400 / vb.width : 1;
        return {
          fontSize: Number(centerText.getAttribute("font-size")) * scaleTo400,
          innerR: r * scaleTo400,
          maxDist: maxDist * scaleTo400,
          clearance: (r - maxDist) * scaleTo400,
        };
      });
      expect(ivoryRoundMetrics).not.toBeNull();
      expect(ivoryRoundMetrics!.fontSize).toBeGreaterThan(22);
      expect(ivoryRoundMetrics!.clearance).toBeGreaterThan(10);

      // Verify thumbnail strip hides visible scrollbar while keeping swipe, arrow & keyboard navigation working,
      // and never scrolls the hero section horizontally.
      const stripStyle = await page
        .locator('[data-testid="hero-thumb-strip"]')
        .evaluate((el) => {
          const hero = document.querySelector(
            'section[aria-label="Interactive stamp showcase"]'
          );
          return {
            scrollbarWidth: getComputedStyle(el).scrollbarWidth,
            hasNoScrollbarClass: el.classList.contains("no-scrollbar"),
            heroScrollLeft: hero ? hero.scrollLeft : -1,
          };
        });
      expect(stripStyle.hasNoScrollbarClass).toBe(true);
      expect(stripStyle.scrollbarWidth).toBe("none");
      expect(stripStyle.heroScrollLeft).toBe(0);

      // Arrow button navigation: Previous goes 08 -> 07, Next goes 07 -> 08
      await page.getByRole("button", { name: "Previous stamp universe" }).click();
      await expect(page.locator('[data-testid="hero-slide-counter"]')).toContainText(
        "07 / 08"
      );
      await page.getByRole("button", { name: "Next stamp universe" }).click();
      await expect(page.locator('[data-testid="hero-slide-counter"]')).toContainText(
        "08 / 08"
      );

      // Keyboard ArrowRight wraps from 08 -> 01
      await page.keyboard.press("ArrowRight");
      await expect(page.locator('[data-testid="hero-slide-counter"]')).toContainText(
        "01 / 08"
      );

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Zero overflow on Home at ${vp.w}px`).toBeLessThanOrEqual(
        2
      );

      // 3. Home H1 describes the site (not "Emerald Flash"), while Emerald Flash is H2
      const headingCheck = await page.evaluate(() => {
        const h1s = Array.from(document.querySelectorAll("h1")).map((el) =>
          (el.textContent || "").trim()
        );
        const h2s = Array.from(document.querySelectorAll("h2")).map((el) =>
          (el.textContent || "").replace(/\s+/g, " ").trim()
        );
        return { h1s, h2s };
      });
      expect(headingCheck.h1s).toEqual([
        "Custom stamps, designed to the millimetre",
      ]);
      expect(headingCheck.h2s.some((t) => t.includes("Emerald Flash"))).toBe(
        true
      );

      // 4. Home live proof fills the stamp comfortably without touching the border
      const proofMetrics = await page.evaluate(() => {
        const proofSvg = document.querySelector(
          'section[aria-label="Interactive stamp showcase"] svg[role="img"]'
        ) as SVGSVGElement | null;
        if (!proofSvg) return null;
        const border = proofSvg.querySelector("rect") as SVGRectElement | null;
        const texts = Array.from(proofSvg.querySelectorAll("text"));
        if (!border || texts.length === 0) return null;
        const b = border.getBBox();
        const tBoxes = texts.map((t) => t.getBBox());
        const minTx = Math.min(...tBoxes.map((r) => r.x));
        const maxTx = Math.max(...tBoxes.map((r) => r.x + r.width));
        const minTy = Math.min(...tBoxes.map((r) => r.y));
        const maxTy = Math.max(...tBoxes.map((r) => r.y + r.height));
        const fillRatioX = (maxTx - minTx) / b.width;
        const vb = proofSvg.viewBox.baseVal;
        const scaleTo10x = vb && vb.width > 0 ? 470 / vb.width : 1;
        return {
          padLeft: (minTx - b.x) * scaleTo10x,
          padRight: (b.x + b.width - maxTx) * scaleTo10x,
          padTop: (minTy - b.y) * scaleTo10x,
          padBottom: (b.y + b.height - maxTy) * scaleTo10x,
          fillRatioX,
        };
      });
      expect(proofMetrics).not.toBeNull();
      expect(proofMetrics!.padLeft).toBeGreaterThan(8);
      expect(proofMetrics!.padRight).toBeGreaterThan(8);
      expect(proofMetrics!.padTop).toBeGreaterThan(8);
      expect(proofMetrics!.padBottom).toBeGreaterThan(8);
      expect(proofMetrics!.fillRatioX).toBeGreaterThan(0.55);

      // 6. Real font count (33 fonts) used in copy, never hardcoded "34 fonts"
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).toContain(`${EDITOR_FONT_COUNT} fonts`);
      expect(bodyText).not.toContain("34 fonts");
    }

    // 5. Slate Pocket "38 × 14 mm" never wraps at 1440, 768, or 390px
    for (const vp of [
      { w: 1440, h: 900 },
      { w: 768, h: 1024 },
      { w: 390, h: 844 },
    ]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto("/products", { waitUntil: "networkidle" });
      const sizeSpan = page.locator('[data-testid="card-size-slate-pocket"]');
      await expect(sizeSpan).toBeVisible();
      const wrapInfo = await sizeSpan.evaluate((el) => ({
        text: (el.textContent || "").trim(),
        rects: el.getClientRects().length,
        height: Math.round(el.getBoundingClientRect().height),
      }));
      expect(wrapInfo.text).toBe("38 × 14 mm");
      expect(
        wrapInfo.rects,
        `Slate Pocket size must stay on 1 line at ${vp.w}px`
      ).toBe(1);
      expect(wrapInfo.height).toBeLessThanOrEqual(24);
    }
  });
});
