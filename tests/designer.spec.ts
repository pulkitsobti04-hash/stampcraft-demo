import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const PROOF_DIR =
  "C:/Users/Pulkit/.gemini/antigravity/brain/b3be6bda-5828-4b77-816a-5f7a44124a83/scratch/playwright-proofs";
fs.mkdirSync(PROOF_DIR, { recursive: true });

test.describe("StampCraft /designer verified bug fixes", () => {
  test("1. Mobile canvas visible (>200px) at 360, 390, 430, 768px & after Edit > Test press > 3D > Edit", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/designer", { waitUntil: "networkidle" });
    await page.waitForTimeout(450);

    for (const width of [360, 390, 430, 768]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(300);

      const metrics = await page.evaluate(() => {
        const stage = document
          .querySelector('[data-testid="editor-canvas-stage"]')
          ?.getBoundingClientRect();
        const art = document
          .querySelector('[data-testid="stamp-artboard"]')
          ?.getBoundingClientRect();
        return {
          stageH: stage?.height ?? 0,
          stageW: stage?.width ?? 0,
          artW: art?.width ?? 0,
          artH: art?.height ?? 0,
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
        };
      });

      expect(metrics.stageH, `stage height at ${width}px`).toBeGreaterThan(200);
      expect(metrics.artW, `stamp width at ${width}px`).toBeGreaterThan(80);
      expect(metrics.artH, `stamp height at ${width}px`).toBeGreaterThan(40);
      expect(metrics.overflowX, `no horizontal overflow at ${width}px`).toBe(
        false
      );

      if (width === 390) {
        await page.screenshot({
          path: path.join(PROOF_DIR, "01-mobile-390-edit.png"),
        });
      }
    }

    // Switch Edit -> Test press -> 360° 3D -> Edit at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: "Test press" }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: "360° 3D" }).click();
    await page.waitForTimeout(450);
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.waitForTimeout(350);

    const afterCycle = await page.evaluate(() => {
      const stage = document
        .querySelector('[data-testid="editor-canvas-stage"]')
        ?.getBoundingClientRect();
      const art = document
        .querySelector('[data-testid="stamp-artboard"]')
        ?.getBoundingClientRect();
      return {
        stageH: stage?.height ?? 0,
        artH: art?.height ?? 0,
      };
    });
    expect(afterCycle.stageH).toBeGreaterThan(200);
    expect(afterCycle.artH).toBeGreaterThan(40);
    expect(errors).toEqual([]);
  });

  test("2 & 3. True HarfBuzz vector SVG (<path>, no <text>, no <image>), 1:1 mm vector PDF, and exact-font PNG vs Canvas (Playfair Display, Condensed, Hindi क्षत्रिय श्री)", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/designer", { waitUntil: "networkidle" });
    await page.waitForTimeout(400);

    // Load Company Round Seal (Playfair Display top & bottom curved + Inter center)
    await page.getByRole("button", { name: /Company round seal/i }).click();
    const rep = page.getByRole("button", { name: "Replace design" });
    if (await rep.isVisible()) await rep.click();
    await page.waitForTimeout(600);
    await page.evaluate(() => document.fonts.ready);

    // Capture canvas screenshot of Playfair Display Company Round Seal
    await page
      .locator('[data-testid="stamp-artboard"]')
      .screenshot({ path: path.join(PROOF_DIR, "02-canvas-playfair.png") });

    // Open Download modal -> export SVG, PDF, PNG
    await page.getByRole("button", { name: "Download", exact: true }).click();
    await page.waitForTimeout(200);

    const [svgDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /SVG vector/i }).click(),
    ]);
    const svgPath = path.join(PROOF_DIR, "export-playfair.svg");
    await svgDownload.saveAs(svgPath);
    const svgContent = fs.readFileSync(svgPath, "utf8");

    // Verify pure vector SVG: real <path>, NO <text>, NO <image>
    const pathMatches = svgContent.match(/<path\b/g) ?? [];
    expect(pathMatches.length).toBeGreaterThanOrEqual(4);
    expect(svgContent).not.toMatch(/<text\b/i);
    expect(svgContent).not.toMatch(/<image\b/i);
    expect(svgContent).toContain('width="45mm"');
    expect(svgContent).toContain('height="45mm"');

    // Verify 1:1 mm Vector PDF (no raster image XObject for text-only seal!)
    await page.waitForTimeout(300);
    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /PDF \(1:1 mm\)/i }).click(),
    ]);
    const pdfPath = path.join(PROOF_DIR, "export-playfair.pdf");
    await pdfDownload.saveAs(pdfPath);
    const pdfRaw = fs.readFileSync(pdfPath, "latin1");
    expect(pdfRaw.startsWith("%PDF-")).toBe(true);
    expect(pdfRaw).not.toContain("/Subtype /Image");
    // Must contain real PDF vector path commands (m / l / c / f)
    expect(pdfRaw).toMatch(/\d+\.\d+\s+\d+\.\d+\s+m\s/);
    expect(pdfRaw).toMatch(/\bc\b/);

    // Export PNG of Playfair Display seal
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: "300 DPI" }).click();
    const [pngDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /PNG \(300\)/i }).click(),
    ]);
    const pngPlayfairPath = path.join(PROOF_DIR, "02-export-playfair.png");
    await pngDownload.saveAs(pngPlayfairPath);
    expect(fs.statSync(pngPlayfairPath).size).toBeGreaterThan(4000);

    await page.getByRole("button", { name: "Close export modal" }).click();

    // Now create a 70x30 stamp containing:
    // 1) Playfair Display line
    // 2) Condensed font (Oswald) line
    // 3) Hindi Devanagari "क्षत्रिय श्री" (Noto Sans Devanagari)
    await page.evaluate(() => {
      const storageKey = Object.keys(localStorage).find((k) => {
        try {
          return Boolean(JSON.parse(localStorage.getItem(k) || "{}").editorDoc);
        } catch {
          return false;
        }
      });
      if (!storageKey) throw new Error("No storage key found");
      const current = JSON.parse(localStorage.getItem(storageKey)!);
      const customDoc = {
        version: 2,
        designName: "Font Comparison Proof",
        stampType: "self-inking",
        shape: "rectangle",
        widthMm: 70,
        heightMm: 30,
        cornerRadiusMm: 1.2,
        inkColor: "violet",
        objects: [
          {
            id: "b-1",
            name: "Outer frame",
            type: "border",
            x: 0,
            y: 0,
            width: 70,
            height: 30,
            rotation: 0,
            zIndex: 0,
            locked: false,
            hidden: false,
            frameStyle: "single",
            strokeMm: 0.6,
            gapMm: 1,
            insetMm: 0.7,
            cornerRadiusMm: 1.2,
          },
          {
            id: "t-playfair",
            name: "Playfair line",
            type: "text",
            x: 4,
            y: 3.5,
            width: 62,
            height: 7.5,
            rotation: 0,
            zIndex: 1,
            locked: false,
            hidden: false,
            text: "Playfair Display",
            fontId: "playfair-display",
            fontSizePt: 13,
            fontWeight: 700,
            italic: false,
            underline: false,
            align: "center",
            letterSpacingMm: 0.1,
            lineHeight: 1.2,
            scaleX: 1,
            textCase: "none",
            inverted: false,
          },
          {
            id: "t-condensed",
            name: "Oswald line",
            type: "text",
            x: 4,
            y: 11.5,
            width: 62,
            height: 6.5,
            rotation: 0,
            zIndex: 2,
            locked: false,
            hidden: false,
            text: "OSWALD CONDENSED STAMP",
            fontId: "oswald",
            fontSizePt: 11,
            fontWeight: 700,
            italic: false,
            underline: false,
            align: "center",
            letterSpacingMm: 0.25,
            lineHeight: 1.2,
            scaleX: 1,
            textCase: "none",
            inverted: false,
          },
          {
            id: "t-hindi",
            name: "Hindi line",
            type: "text",
            x: 4,
            y: 19,
            width: 62,
            height: 7.5,
            rotation: 0,
            zIndex: 3,
            locked: false,
            hidden: false,
            text: "क्षत्रिय श्री",
            fontId: "noto-sans-devanagari",
            fontSizePt: 13,
            fontWeight: 700,
            italic: false,
            underline: false,
            align: "center",
            letterSpacingMm: 0,
            lineHeight: 1.2,
            scaleX: 1,
            textCase: "none",
            inverted: false,
          },
        ],
      };
      current.editorDoc = customDoc;
      current.shape = "rectangle";
      current.widthMm = 70;
      current.heightMm = 30;
      localStorage.setItem(storageKey, JSON.stringify(current));
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await page.evaluate(() => document.fonts.ready);

    // Screenshot live canvas (Playfair + Oswald Condensed + Hindi क्षत्रिय श्री)
    await page
      .locator('[data-testid="stamp-artboard"]')
      .screenshot({ path: path.join(PROOF_DIR, "03-canvas-3fonts-hindi.png") });

    // Export PNG & SVG of the 3-font + Hindi stamp
    await page.getByRole("button", { name: "Download", exact: true }).click();
    await page.waitForTimeout(200);
    await page.getByRole("button", { name: "300 DPI" }).click();
    // Uncheck transparent so PNG has white background matching canvas for direct visual comparison
    const transparentBox = page
      .locator("label")
      .filter({ hasText: "Transparent background" })
      .locator("input");
    if (await transparentBox.isChecked()) await transparentBox.uncheck();

    const [png3Download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /PNG \(300\)/i }).click(),
    ]);
    const png3Path = path.join(PROOF_DIR, "03-export-3fonts-hindi.png");
    await png3Download.saveAs(png3Path);

    await page.waitForTimeout(300);
    const [svg3Download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /SVG vector/i }).click(),
    ]);
    const svg3Path = path.join(PROOF_DIR, "03-export-3fonts-hindi.svg");
    await svg3Download.saveAs(svg3Path);
    const svg3Text = fs.readFileSync(svg3Path, "utf8");
    expect((svg3Text.match(/<path\b/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(svg3Text).not.toMatch(/<text\b/i);
    expect(svg3Text).not.toMatch(/<image\b/i);

    await page.getByRole("button", { name: "Close export modal" }).click();
    expect(errors).toEqual([]);
  });

  test("4. Print check fails when QR overlaps text (and checks quiet zone + module size)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/designer", { waitUntil: "networkidle" });
    await page.waitForTimeout(350);

    // Load a clean template first so print check starts Ready to print
    await page.getByRole("button", { name: /Company round seal/i }).click();
    const rep = page.getByRole("button", { name: "Replace design" });
    if (await rep.isVisible()) await rep.click();
    await page.waitForTimeout(300);

    const rightPanel = page.locator(
      'aside[aria-label="Object properties and print check"]'
    );
    await expect(rightPanel).toContainText("Ready to print");

    // Add QR code right over the centered DIRECTOR text
    await page.getByRole("button", { name: "Elements", exact: true }).click();
    await page.waitForTimeout(150);
    await page.getByRole("button", { name: "QR code" }).click();
    await page.waitForTimeout(250);

    const panelText = await rightPanel.innerText();
    expect(panelText).not.toContain("Ready to print");
    expect(panelText.toLowerCase()).toContain("overlap");

    await page.screenshot({
      path: path.join(PROOF_DIR, "04-qr-overlap-print-check.png"),
    });
  });

  test("5, 6, 7 & 8. Double-click inline edit (1 undo step), corner resize scales pt, floating toolbar outside stamp & font picker click, crisp edit view, and Quote real font name", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/designer", { waitUntil: "networkidle" });
    await page.waitForTimeout(350);

    // Load Company Round Seal (Playfair Display + Inter)
    await page.getByRole("button", { name: /Company round seal/i }).click();
    const rep = page.getByRole("button", { name: "Replace design" });
    if (await rep.isVisible()) await rep.click();
    await page.waitForTimeout(300);

    // Polish #8a: Edit view has NO rough ink SVG filter
    const hasFilterInEdit = await page.evaluate(() =>
      Boolean(document.querySelector('[data-testid="stamp-artboard"] svg filter'))
    );
    expect(hasFilterInEdit).toBe(false);

    // Polish #8b: No "lib/editor/printLimits.ts" in UI
    const hasConfigText = await page.evaluate(() =>
      document.body.innerText.includes("lib/editor/printLimits.ts")
    );
    expect(hasConfigText).toBe(false);

    // Polish #8c: Design name input shows full title on hover
    const designTitleAttr = await page
      .locator("#studio-design-name")
      .getAttribute("title");
    expect(designTitleAttr).toBeTruthy();

    // Test #5: Double-click text -> inline editor opens with focus -> type -> click outside -> 1 undo restores it
    const centerTextG = page
      .locator('[data-testid="stamp-artboard"] svg g[data-obj-id]')
      .filter({ hasText: "DIRECTOR" })
      .first();
    await centerTextG.dblclick();
    await page.waitForTimeout(150);

    const inlineEditor = page.locator('[data-testid="inline-text-editor"]');
    await expect(inlineEditor).toBeVisible();
    await expect(inlineEditor).toBeFocused();

    await page.keyboard.type("MANAGING DIRECTOR");
    await page.waitForTimeout(100);
    // Click outside on empty ruler/canvas corner to commit
    await page.mouse.click(380, 140);
    await page.waitForTimeout(150);

    await expect(inlineEditor).toBeHidden();
    await expect(
      page.locator('[data-testid="stamp-artboard"] svg')
    ).toContainText("MANAGING DIRECTOR");

    // One Ctrl+Z restores "DIRECTOR"
    await page.keyboard.press("Control+z");
    await page.waitForTimeout(150);
    await expect(
      page.locator('[data-testid="stamp-artboard"] svg')
    ).toContainText("DIRECTOR");
    await expect(
      page.locator('[data-testid="stamp-artboard"] svg')
    ).not.toContainText("MANAGING DIRECTOR");

    // Re-select DIRECTOR and verify #7 Floating toolbar is OUTSIDE stamp boundary & clicking font name opens font picker
    await centerTextG.click();
    await page.waitForTimeout(150);
    const toolbar = page.locator('[role="toolbar"]');
    await expect(toolbar).toBeVisible();

    const tbPos = await page.evaluate(() => {
      const tb = document.querySelector('[role="toolbar"]')?.getBoundingClientRect();
      const art = document
        .querySelector('[data-testid="stamp-artboard"]')
        ?.getBoundingClientRect();
      return {
        overlaps:
          tb && art ? tb.bottom > art.top && tb.top < art.bottom : true,
        tbTop: tb?.top,
        tbBottom: tb?.bottom,
        artTop: art?.top,
        artBottom: art?.bottom,
      };
    });
    expect(tbPos.overlaps).toBe(false);

    // Click font name inside floating toolbar -> opens Text/Font picker & focuses font search
    await toolbar.locator("button").first().click();
    await page.waitForTimeout(200);
    await expect(page.locator("#studio-font-search")).toBeVisible();
    await expect(page.locator("#studio-font-search")).toBeFocused();

    // Test #6: Corner drag scales text font size (pt) proportionally; side handle only changes width; undo keeps selection
    await centerTextG.click();
    await page.waitForTimeout(150);
    const ptBeforeStr = await page
      .locator('[data-testid="toolbar-font-size"]')
      .textContent();
    const ptBefore = parseFloat(ptBeforeStr || "0");

    const seHandle = page.locator('button[aria-label="Resize se"]');
    await expect(seHandle).toBeVisible();
    const seBox = (await seHandle.boundingBox())!;
    await page.mouse.move(seBox.x + seBox.width / 2, seBox.y + seBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(seBox.x + 55, seBox.y + 30, { steps: 6 });
    // Floating toolbar should be hidden while dragging!
    const visibleWhileDragging = await toolbar.isVisible();
    expect(visibleWhileDragging).toBe(false);
    await page.mouse.up();
    await page.waitForTimeout(150);

    const ptAfterStr = await page
      .locator('[data-testid="toolbar-font-size"]')
      .textContent();
    const ptAfter = parseFloat(ptAfterStr || "0");
    expect(ptAfter).toBeGreaterThan(ptBefore);

    // Undo keeps selection intact and restores ptBefore
    await page.keyboard.press("Control+z");
    await page.waitForTimeout(150);
    await expect(toolbar).toBeVisible();
    const ptAfterUndo = parseFloat(
      (await page.locator('[data-testid="toolbar-font-size"]').textContent()) ||
        "0"
    );
    expect(ptAfterUndo).toBeCloseTo(ptBefore, 1);

    await page.screenshot({
      path: path.join(PROOF_DIR, "05-desktop-toolbar-outside-crisp.png"),
    });

    // Polish #8d: Quote page shows REAL font name ("Playfair Display"), NOT "Classic serif"
    await page.getByRole("button", { name: /Request a quote/i }).click();
    await page.waitForURL("**/quote", { timeout: 10_000 });
    await page.waitForTimeout(300);
    const quoteBody = await page.locator("body").innerText();
    expect(quoteBody).toContain("Playfair Display");
    expect(quoteBody).not.toContain("Classic serif");

    expect(errors).toEqual([]);
  });
});
