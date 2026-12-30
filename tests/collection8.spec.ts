import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const PROOF_DIR =
  "C:/Users/Pulkit/.gemini/antigravity/brain/b3be6bda-5828-4b77-816a-5f7a44124a83/scratch/collection8-proofs";
fs.mkdirSync(PROOF_DIR, { recursive: true });

const ALL_8_EDITIONS = [
  {
    id: "emerald-flash",
    title: "Emerald Flash",
    widthMm: "47",
    heightMm: "18",
    quoteType: "Pre-inked stamp",
    quoteInkMethod: "Built-in micro-porous gel die",
    has360: true,
    isInkless: false,
  },
  {
    id: "walnut-craft",
    title: "Walnut Heritage",
    widthMm: "58",
    heightMm: "22",
    quoteType: "Rubber stamp",
    quoteInkMethod: "External ink pad (paper, fabric, kraft)",
    has360: true,
    isInkless: false,
  },
  {
    id: "cobalt-press",
    title: "Cobalt Press",
    widthMm: "58",
    heightMm: "22",
    quoteType: "Self-inking stamp",
    quoteInkMethod: "180° flip built-in ink pad",
    has360: true,
    isInkless: false,
  },
  {
    id: "crimson-seal",
    title: "Crimson Seal",
    widthMm: "45",
    heightMm: "45",
    quoteType: "Pre-inked stamp",
    quoteInkMethod: "Built-in micro-porous round die",
    has360: true,
    isInkless: false,
  },
  {
    id: "amber-dater",
    title: "Amber Dater",
    widthMm: "58",
    heightMm: "22",
    quoteType: "Date stamp",
    quoteInkMethod: "Built-in pad with adjustable date bands",
    has360: true,
    isInkless: false,
    reservedBand: "date",
  },
  {
    id: "slate-pocket",
    title: "Slate Pocket",
    widthMm: "38",
    heightMm: "14",
    quoteType: "Pocket self-inking stamp",
    quoteInkMethod: "Built-in pad in a folding body",
    has360: true,
    isInkless: false,
  },
  {
    id: "violet-counter",
    title: "Violet Counter",
    widthMm: "47",
    heightMm: "18",
    quoteType: "Numbering stamp",
    quoteInkMethod: "Built-in pad with rotating number bands",
    has360: true,
    isInkless: false,
    reservedBand: "counter",
  },
  {
    id: "ivory-embosser",
    title: "Ivory Embosser",
    widthMm: "40",
    heightMm: "40",
    quoteType: "Embosser",
    quoteInkMethod: "No ink — raised paper impression",
    has360: true,
    isInkless: true,
  },
];

test.describe("8-Stamp Collection, Designer & Quote Verification", () => {
  test("Collection page at 1440, 768, 390px: 8 cards, filter chips, comparison table, 360 badges, inspect tabs, zero overflow", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });

    for (const vp of [
      { w: 1440, h: 900, expectedCols: 4 },
      { w: 768, h: 1024, expectedCols: 2 },
      { w: 390, h: 844, expectedCols: 1 },
    ]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto("/products", { waitUntil: "networkidle" });
      await page.waitForTimeout(500);

      const layout = await page.evaluate(() => {
        const cards = Array.from(
          document.querySelectorAll("[data-edition-card]")
        );
        const ids = cards.map((c) => c.getAttribute("data-edition-card"));
        const rects = cards.map((c) => c.getBoundingClientRect());
        const imgs = cards.map((c) => {
          const img = c.querySelector("img");
          return {
            src: img?.getAttribute("src"),
            ok: Boolean(img && img.complete && img.naturalWidth > 0),
          };
        });
        const badge360 = cards.map((c) => ({
          id: c.getAttribute("data-edition-card"),
          hasBadge: (c.textContent || "").includes("360° Ready"),
        }));
        const firstRowY = Math.round(rects[0]?.top ?? 0);
        const colsInRow1 = rects.filter(
          (r) => Math.abs(Math.round(r.top) - firstRowY) < 8
        ).length;
        // Equal heights within first row
        const row1Heights = rects
          .filter((r) => Math.abs(Math.round(r.top) - firstRowY) < 8)
          .map((r) => Math.round(r.height));
        const maxDiff =
          Math.max(...row1Heights) - Math.min(...row1Heights);

        return {
          count: cards.length,
          ids,
          imgs,
          badge360,
          colsInRow1,
          maxDiff,
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          compareHeading:
            document.getElementById("edition-compare-heading")?.textContent?.trim() ??
            "",
          inspectTabsCount: document.querySelectorAll(
            '[data-testid="inspect-build-tabs"] button'
          ).length,
        };
      });

      expect(layout.count).toBe(8);
      expect(layout.ids).toEqual(ALL_8_EDITIONS.map((e) => e.id));
      expect(layout.imgs.every((i) => i.ok)).toBe(true);
      expect(layout.colsInRow1).toBe(vp.expectedCols);
      expect(layout.maxDiff).toBeLessThanOrEqual(4);
      expect(layout.overflowX).toBe(false);
      expect(layout.compareHeading).toBe("Compare all eight builds");
      expect(layout.inspectTabsCount).toBe(8);

      // 360° Ready shown on all 8 stamps (every stamp now has a real 360° 3D model)
      for (const e of ALL_8_EDITIONS) {
        const entry = layout.badge360.find((b) => b.id === e.id);
        expect(entry?.hasBadge, `360 badge on ${e.id}`).toBe(e.has360);
      }

      if (vp.w === 1440) {
        await page.screenshot({
          path: path.join(PROOF_DIR, "01-collection-1440.png"),
          fullPage: false,
        });
        await page
          .locator('[data-edition-card="ivory-embosser"]')
          .scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await page.screenshot({
          path: path.join(PROOF_DIR, "02-collection-row2-1440.png"),
          fullPage: false,
        });
      } else if (vp.w === 768) {
        await page.screenshot({
          path: path.join(PROOF_DIR, "03-collection-768.png"),
          fullPage: false,
        });
      } else if (vp.w === 390) {
        await page.screenshot({
          path: path.join(PROOF_DIR, "04-collection-390.png"),
          fullPage: false,
        });
      }
    }

    // Filter chips test at 1440px
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/products", { waitUntil: "networkidle" });
    await page.waitForTimeout(300);

    const filterGroup = page.getByRole("group", {
      name: "Filter stamp builds by category",
    });
    const chipChecks: [RegExp, number][] = [
      [/Date & number/i, 2],
      [/Embosser/i, 1],
      [/Self-inking/i, 2],
      [/Pre-inked/i, 2],
      [/Rubber/i, 1],
      [/All/i, 8],
    ];
    for (const [label, expected] of chipChecks) {
      await filterGroup.getByRole("button", { name: label }).click();
      await page.waitForTimeout(150);
      await expect(page.locator("[data-edition-card]")).toHaveCount(expected);
    }

    expect(errors).toEqual([]);
  });

  test("All 8 stamps end-to-end: Collection > Customize > Designer (special rules + confirmation) > Quote", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });

    for (const ed of ALL_8_EDITIONS) {
      // Clear localStorage before each clean-flow check so each edition opens directly
      await page.goto("/products", { waitUntil: "networkidle" });
      await page.evaluate(() => localStorage.clear());
      await page.waitForTimeout(150);

      const card = page.locator(`[data-edition-card="${ed.id}"]`);
      await card.getByRole("link", { name: /Customize/i }).click();
      await page.waitForURL(`**/designer?edition=${ed.id}`, {
        timeout: 10_000,
      });
      await page.waitForTimeout(350);

      // Verify exact dimensions & edition loaded
      const artboard = page.locator('[data-testid="stamp-artboard"]');
      await expect(artboard).toHaveAttribute("data-width-mm", ed.widthMm);
      await expect(artboard).toHaveAttribute("data-height-mm", ed.heightMm);

      // Check special behaviours per new stamp
      if (ed.reservedBand) {
        await expect(
          page.locator(`[data-reserved-band="${ed.reservedBand}"]`)
        ).toBeVisible();

        // Add a QR code / shape right over the centre reserved band -> Print check must warn!
        await page.getByRole("button", { name: "Elements", exact: true }).click();
        await page.waitForTimeout(120);
        await page.getByRole("button", { name: "Star", exact: true }).click();
        await page.waitForTimeout(200);
        const rightAside = page.locator(
          'aside[aria-label="Object properties and print check"]'
        );
        await expect(rightAside).toContainText(/Overlaps reserved/i);
        // Undo adding the star so Quote gets the clean stamp
        await page.keyboard.press("Control+z");
        await page.waitForTimeout(150);
      }

      if (ed.id === "slate-pocket") {
        // Test compact 38x14mm small-size text limit (< 7 pt warns)
        await page.getByRole("button", { name: "Text", exact: true }).click();
        await page.waitForTimeout(120);
        await page.getByRole("button", { name: "Add text" }).click();
        await page.waitForTimeout(150);
        // Set size to 6 pt via right inspector preset
        await page
          .locator('aside[aria-label="Object properties and print check"]')
          .getByRole("button", { name: "6", exact: true })
          .click();
        await page.waitForTimeout(150);
        await expect(
          page.locator('aside[aria-label="Object properties and print check"]')
        ).toContainText(/Pocket text under 7 pt/i);
        await page.keyboard.press("Control+z");
        await page.keyboard.press("Control+z");
        await page.waitForTimeout(150);
      }

      if (ed.id === "ivory-embosser") {
        // Stamp tab must hide ink colour pads & show No ink required notice
        await page.getByRole("button", { name: "Stamp", exact: true }).click();
        await page.waitForTimeout(150);
        await expect(
          page.locator('[data-testid="embosser-no-ink-notice"]')
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Blue ink" })
        ).toHaveCount(0);

        // Test press shows raised inkless impression ("Emboss paper" button + emboss filter)
        await page.getByRole("button", { name: "Test press" }).click();
        await page.waitForTimeout(300);
        await expect(
          page.getByRole("button", { name: "Emboss paper" })
        ).toBeVisible();
        await page.screenshot({
          path: path.join(PROOF_DIR, "05-ivory-embosser-test-press.png"),
        });
        await page.getByRole("button", { name: "Edit", exact: true }).click();
        await page.waitForTimeout(200);
      }

      // Send to Quote page and verify Type, Size, Ink method (and "No ink" for Embosser)
      await page.getByRole("button", { name: /Request a quote/i }).click();
      await page.waitForURL("**/quote", { timeout: 10_000 });
      await page.waitForTimeout(250);

      const quoteText = await page.locator("body").innerText();
      expect(quoteText).toContain(ed.title);
      expect(quoteText).toContain(ed.quoteType);
      expect(quoteText).toContain(ed.quoteInkMethod);
      if (ed.isInkless) {
        await expect(
          page.locator('[data-testid="quote-ink-colour"]').first()
        ).toHaveText("No ink");
        await page.screenshot({
          path: path.join(PROOF_DIR, "06-ivory-embosser-quote.png"),
        });
      }
    }

    // Verify edited-design confirmation guard (never silently overwrite!)
    await page.goto("/designer?edition=amber-dater", {
      waitUntil: "networkidle",
    });
    await page.waitForTimeout(250);
    // Notice localStorage already has ivory-embosser saved from the loop above!
    const confirmBar = page.getByRole("alertdialog", {
      name: "Replace edited design confirmation",
    });
    await expect(confirmBar).toBeVisible();
    await expect(confirmBar).toContainText("Amber Dater");
    await confirmBar.getByRole("button", { name: "Keep my design" }).click();
    await expect(confirmBar).toBeHidden();
    // Design must remain 40x40 Ivory Embosser!
    await expect(page.locator('[data-testid="stamp-artboard"]')).toHaveAttribute(
      "data-width-mm",
      "40"
    );

    // Home page still keeps original 4 cards untouched
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const homeCardIds = await page.evaluate(() =>
      Array.from(document.querySelectorAll("[data-edition-card]")).map((c) =>
        c.getAttribute("data-edition-card")
      )
    );
    expect(homeCardIds).toEqual(ALL_8_EDITIONS.map((e) => e.id));

    expect(errors).toEqual([]);
  });
});
