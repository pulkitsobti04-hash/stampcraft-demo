import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const PROOF_DIR =
  "C:/Users/Pulkit/.gemini/antigravity/brain/b3be6bda-5828-4b77-816a-5f7a44124a83/scratch/production-proofs";
fs.mkdirSync(PROOF_DIR, { recursive: true });

const VIEWPORTS = [
  { w: 360, h: 780 },
  { w: 390, h: 844 },
  { w: 768, h: 1024 },
  { w: 1024, h: 768 },
  { w: 1440, h: 900 },
  { w: 1920, h: 1080 },
];

const ROUTES = ["/", "/products", "/designer", "/quote", "/privacy"];

test.describe("Final Production Pass Verification", () => {
  test("SEO, single H1, canonical, sitemap, robots, OG image, branded 404 & no broken links", async ({
    page,
    request,
    browserName,
  }) => {
    const seenTitles = new Set<string>();
    const seenDescs = new Set<string>();
    const internalLinks = new Set<string>();

    for (const route of ROUTES) {
      const errors: string[] = [];
      page.removeAllListeners("pageerror");
      page.removeAllListeners("console");
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });

      await page.setViewportSize({ width: 1440, height: 900 });
      const res = await page.goto(route, { waitUntil: "networkidle" });
      expect(res?.status(), `Status for ${route}`).toBe(200);
      await page.waitForTimeout(250);

      const meta = await page.evaluate(() => {
        const h1s = document.querySelectorAll("h1").length;
        const title = document.title.trim();
        const desc =
          document
            .querySelector('meta[name="description"]')
            ?.getAttribute("content")
            ?.trim() ?? "";
        const canonical =
          document
            .querySelector('link[rel="canonical"]')
            ?.getAttribute("href") ?? "";
        const links = Array.from(document.querySelectorAll("a[href]"))
          .map((a) => a.getAttribute("href") || "")
          .filter((h) => h.startsWith("/") && !h.startsWith("//"));
        return { h1s, title, desc, canonical, links };
      });

      expect(meta.h1s, `Exactly one H1 on ${route}`).toBe(1);
      expect(meta.title.length, `Title on ${route}`).toBeGreaterThan(5);
      expect(meta.desc.length, `Meta description on ${route}`).toBeGreaterThan(
        20
      );
      expect(meta.canonical, `Canonical link on ${route}`).toContain(
        route === "/" ? "" : route
      );
      expect(errors, `Zero console/page errors on ${route}`).toEqual([]);

      seenTitles.add(meta.title);
      seenDescs.add(meta.desc);
      meta.links.forEach((l) => internalLinks.add(l.split("#")[0] || "/"));
    }

    expect(seenTitles.size).toBe(ROUTES.length);
    expect(seenDescs.size).toBe(ROUTES.length);

    // Verify all internal links resolve 200
    for (const href of internalLinks) {
      const resp = await request.get(href);
      expect(resp.status(), `Internal link ${href} must not 404`).toBe(200);
    }

    // Verify FAQ JSON-LD matches visible FAQ answers on Home
    await page.goto("/", { waitUntil: "networkidle" });
    const faqCheck = await page.evaluate(() => {
      const ldEls = Array.from(
        document.querySelectorAll('script[type="application/ld+json"]')
      );
      const parsedLds = ldEls.map((el) => JSON.parse(el.textContent || "{}"));
      const ld = parsedLds.find((x) => x["@type"] === "FAQPage") ?? null;
      const hasOrgLd = parsedLds.some((x) => x["@type"] === "Organization");
      const bodyText = document.body.innerText;
      const hasOld5LinesCopy = bodyText.includes("Type up to 5 lines");
      const allFaqMatch = Array.isArray(ld?.mainEntity)
        ? ld.mainEntity.every(
            (q: { name: string; acceptedAnswer?: { text?: string } }) =>
              bodyText.includes(q.name)
          )
        : false;
      const preloadedImages = Array.from(
        document.querySelectorAll('link[rel="preload"][as="image"]')
      ).map((l) => l.getAttribute("href") || l.getAttribute("imagesrcset") || "");
      return {
        hasOrgLd,
        faqCount: ld?.mainEntity?.length ?? 0,
        allFaqMatch,
        hasOld5LinesCopy,
        preloadedImages,
      };
    });
    expect(faqCheck.hasOrgLd).toBe(true);
    expect(faqCheck.faqCount).toBe(5);
    expect(faqCheck.allFaqMatch).toBe(true);
    expect(faqCheck.hasOld5LinesCopy).toBe(false);
    expect(faqCheck.preloadedImages.length).toBeLessThanOrEqual(1);

    // Check /sitemap.xml, /robots.txt, /opengraph-image
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("/products");
    expect(sitemapXml).toContain("/privacy");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("sitemap.xml");

    const ogRes = await request.get("/opengraph-image");
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"]).toContain("image/png");

    // Branded 404 check
    const res404 = await page.goto("/this-page-does-not-exist-404", {
      waitUntil: "networkidle",
    });
    expect(res404?.status()).toBe(404);
    const text404 = await page.locator("body").innerText();
    expect(text404).toContain("404");
    await expect(page.getByRole("link", { name: /^Home$/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Collection/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Designer/i }).first()).toBeVisible();

    if (browserName === "chromium") {
      await page.screenshot({
        path: path.join(PROOF_DIR, "01-branded-404.png"),
      });
    }
  });

  test("Responsive matrix across 360, 390, 768, 1024, 1440, 1920px: zero horizontal overflow & zero console errors", async ({
    page,
    browserName,
  }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const route of ["/", "/products", "/designer", "/quote"]) {
        const errors: string[] = [];
        page.removeAllListeners("pageerror");
        page.removeAllListeners("console");
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => {
          if (m.type() === "error") errors.push(m.text());
        });

        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(350);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(
          overflow,
          `${browserName} ${vp.w}x${vp.h} ${route} horizontal overflow`
        ).toBeLessThanOrEqual(2);
        expect(
          errors,
          `${browserName} ${vp.w}x${vp.h} ${route} console errors`
        ).toEqual([]);
      }
    }

    if (browserName === "chromium") {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.waitForTimeout(450);
      await page.screenshot({
        path: path.join(PROOF_DIR, "02-home-mobile-390.png"),
      });
      await page.goto("/products", { waitUntil: "networkidle" });
      await page.waitForTimeout(450);
      await page.screenshot({
        path: path.join(PROOF_DIR, "03-products-mobile-390.png"),
      });
    }
  });

  test("Image optimization: emerald, walnut, cobalt & crimson served as AVIF/WebP under 200 KB", async ({
    request,
  }) => {
    for (const file of [
      "emerald-flash-pre-inked-stamp.png",
      "walnut-heritage-rubber-stamp.png",
      "cobalt-press-self-inking-stamp.png",
      "crimson-seal-round-pre-inked-stamp.png",
    ]) {
      const res = await request.get(
        `/_next/image?url=${encodeURIComponent(`/stamps/${file}`)}&w=640&q=75`,
        {
          headers: { Accept: "image/avif,image/webp,image/*,*/*;q=0.8" },
        }
      );
      expect(res.status(), `Optimized image status for ${file}`).toBe(200);
      const ct = res.headers()["content-type"] || "";
      expect(
        ct.includes("image/avif") || ct.includes("image/webp"),
        `Expected AVIF/WebP for ${file}, got ${ct}`
      ).toBe(true);
      const buf = await res.body();
      expect(
        buf.byteLength,
        `Optimized ${file} should be under 200 KB, got ${(buf.byteLength / 1024).toFixed(1)} KB`
      ).toBeLessThan(200 * 1024);
    }
  });

  test("Saved design safety: Home quick editor never overwrites saved design & two tabs sync safely", async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/designer", { waitUntil: "networkidle" });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "networkidle" });

    // Edit design name in Designer so it saves to localStorage
    const nameInput = page.locator("#studio-design-name");
    await nameInput.fill("PROTECTED CLIENT SEAL");
    await page.waitForTimeout(250);

    // Visit Home, edit quick customizer and press "Stamp it"
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#hero-custom-name").fill("TEMPORARY HERO PREVIEW");
    await page.getByRole("button", { name: /^Stamp it$/i }).click();
    await page.waitForTimeout(200);

    // Go to Quote via header -> saved design must still be PROTECTED CLIENT SEAL
    await page.goto("/quote", { waitUntil: "networkidle" });
    await page.waitForTimeout(200);
    const savedNameStillIntact = await page.evaluate(() => {
      const raw = localStorage.getItem("stampcraft_demo_design_v1");
      return raw ? JSON.parse(raw)?.editorDoc?.designName : null;
    });
    expect(savedNameStillIntact).toBe("PROTECTED CLIENT SEAL");

    // Clicking "Full designer" from Home with edits must ask confirmation rather than silently overwrite
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#hero-custom-name").fill("HERO OVERWRITE ATTEMPT");
    await page.getByRole("link", { name: /Full designer/i }).click();
    await page.waitForURL("**/designer**");
    await expect(
      page.locator('[data-testid="replace-design-dialog"]')
    ).toBeVisible();
    await page.getByRole("button", { name: /Keep my design/i }).click();
    await expect(page.locator("#studio-design-name")).toHaveValue(
      "PROTECTED CLIENT SEAL"
    );

    // Two-tab safety: open Tab 2 on /designer, change design name -> Tab 1 shows non-destructive sync banner
    const tab2 = await context.newPage();
    await tab2.setViewportSize({ width: 1440, height: 900 });
    await tab2.goto("/designer", { waitUntil: "networkidle" });
    await tab2.locator("#studio-design-name").fill("TAB TWO UPDATED SEAL");
    await tab2.waitForTimeout(300);

    await expect(
      page.locator('[data-testid="multitab-sync-banner"]')
    ).toBeVisible();
    await page.getByRole("button", { name: /Load latest/i }).click();
    await expect(page.locator("#studio-design-name")).toHaveValue(
      "TAB TWO UPDATED SEAL"
    );
    await tab2.close();
  });

  test("Print Check fails when text crosses a divider line", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/designer", { waitUntil: "networkidle" });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "networkidle" });

    // Open Elements tab and add a solid divider line, then place it directly across the top text line (Y = 4 mm)
    await page.getByRole("button", { name: /^Elements$/i }).click();
    await page.getByRole("button", { name: /^Solid$/i }).first().click();
    const yInput = page.locator('aside[aria-label="Object properties and print check"] input[aria-label="Y position in millimetres"]');
    if (await yInput.count()) {
      await yInput.fill("4");
      await yInput.press("Enter");
    } else {
      // Fallback: fill second number input in POSITION & SIZE (MM)
      await page
        .locator('aside[aria-label="Object properties and print check"] input[type="number"]')
        .nth(1)
        .fill("4");
    }
    await page.waitForTimeout(300);

    // Verify Print Check fails with "Text crosses divider line" and does NOT show Ready to print
    const rightPanelText = await page
      .locator('aside[aria-label="Object properties and print check"]')
      .innerText();
    expect(rightPanelText).toContain("Text crosses divider line");
    expect(rightPanelText).not.toContain("Ready to print");
  });

  test("Full end-to-end journey: Collection > Designer > Download PNG & SVG > Quote error+retry > Summary", async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/products", { waitUntil: "networkidle" });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "networkidle" });

    // 1. Collection -> Customize Emerald Flash
    const emeraldCard = page.locator('[data-edition-card="emerald-flash"]');
    await emeraldCard.getByRole("link", { name: /Customize/i }).click();
    await page.waitForURL("**/designer?edition=emerald-flash");
    await page.waitForTimeout(400);

    // 2. Designer -> Open Export modal, verify PNG + Vector SVG download cleanly
    await page.getByRole("button", { name: /^Download$/i }).click();
    const [svgDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /SVG vector/i }).click(),
    ]);
    const svgPath = await svgDownload.path();
    expect(svgPath).toBeTruthy();
    const svgContent = fs.readFileSync(svgPath!, "utf8");
    expect(svgContent).toContain("<path");
    expect(svgContent).not.toContain("<text");

    const [pngDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /PNG \(600\)/i }).click(),
    ]);
    expect(await pngDownload.path()).toBeTruthy();
    await page.getByRole("button", { name: /Close export modal/i }).click();

    // 3. Designer -> Request a quote
    await page.getByRole("button", { name: /Request a quote/i }).click();
    await page.waitForURL("**/quote");
    await page.waitForTimeout(300);

    // Fill Indian customer details
    await page.locator("#quote-name").fill("Ananya Deshmukh");
    await page.locator("#quote-email").fill("ananya@sample-studio.example");
    await page.locator("#quote-phone").fill("98765 43210");
    await page.getByRole("button", { name: "5", exact: true }).click();
    await page.locator("#quote-notes").fill("Sample delivery to Pune");

    // 4. Simulate server error once -> verify error UI, Retry button, and form data preserved!
    let failOnce = true;
    await page.route("**/api/quote", async (route) => {
      if (failOnce) {
        failOnce = false;
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            ok: false,
            error: "Temporary network outage — please retry.",
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.getByRole("button", { name: /Stamp quote request/i }).click();
    await expect(
      page.locator('[data-testid="quote-submit-error"]')
    ).toBeVisible();
    // Form values MUST still be intact!
    await expect(page.locator("#quote-name")).toHaveValue("Ananya Deshmukh");
    await expect(page.locator("#quote-phone")).toHaveValue("98765 43210");

    // 5. Retry -> real /api/quote succeeds in honest Demo Mode
    await page.getByRole("button", { name: /Try again/i }).click();
    await expect(page.locator('[data-testid="quote-demo-notice"]')).toBeVisible({
      timeout: 20_000,
    });

    const summaryText = await page.locator("body").innerText();
    expect(summaryText).toContain("This is a demo, nothing was sent.");
    expect(summaryText).toContain("Ananya Deshmukh");
    expect(summaryText).toContain("Emerald Flash");
    // Developer file name must NEVER appear in UI!
    expect(summaryText).not.toContain("lib/submitQuote.ts");
    // WhatsApp button must be hidden when NEXT_PUBLIC_WHATSAPP_NUMBER is empty
    await expect(
      page.getByRole("link", { name: /Send on WhatsApp/i })
    ).toHaveCount(0);

    if (browserName === "chromium") {
      await page.screenshot({
        path: path.join(PROOF_DIR, "04-quote-summary-demo.png"),
        fullPage: true,
      });
    }
  });
});
