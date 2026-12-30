#!/usr/bin/env node
/**
 * Full-site link, anchor, image, download, sitemap & 404 verifier for StampCraft Demo.
 * Usage:
 *   npm run check:links
 *   CHECK_LINKS_BASE_URL=http://localhost:3001 npm run check:links
 */

const BASE_URL = (
  process.env.CHECK_LINKS_BASE_URL || "http://localhost:3001"
).replace(/\/+$/, "");

const UNKNOWN_404_PROBES = [
  "/this-route-does-not-exist-404",
  "/products/nonexistent-stamp-404",
  "/guides/nonexistent-guide-404",
];

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function normalizeInternalPath(rawUrl, currentPath = "/") {
  const cleaned = decodeHtmlEntities(rawUrl).trim();
  if (
    !cleaned ||
    cleaned.startsWith("mailto:") ||
    cleaned.startsWith("tel:") ||
    cleaned.startsWith("javascript:") ||
    cleaned.startsWith("data:")
  ) {
    return null;
  }

  try {
    const base = new URL(currentPath, `${BASE_URL}/`);
    const resolved = new URL(cleaned, base);
    const baseOrigin = new URL(BASE_URL).origin;
    if (resolved.origin !== baseOrigin) {
      return { external: true, url: resolved.href };
    }
    return {
      external: false,
      path: `${resolved.pathname}${resolved.search}`,
      pathname: resolved.pathname,
      hash: resolved.hash ? resolved.hash.slice(1) : "",
    };
  } catch {
    return null;
  }
}

function extractAttributes(html, tagRegex, attrName) {
  const out = [];
  const attrRegex = new RegExp(
    `${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,
    "i"
  );
  let match;
  while ((match = tagRegex.exec(html)) !== null) {
    const tag = match[0];
    const attrMatch = attrRegex.exec(tag);
    if (attrMatch) {
      const val = attrMatch[1] ?? attrMatch[2] ?? "";
      if (val) out.push({ value: decodeHtmlEntities(val), tag });
    }
  }
  return out;
}

function extractIds(html) {
  const ids = new Set();
  const re = /\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    ids.add(decodeHtmlEntities(m[1] ?? m[2]));
  }
  return ids;
}

function parseSrcSet(srcset) {
  return srcset
    .split(",")
    .map((part) => part.trim().split(/\s+/)[0])
    .filter(Boolean);
}

async function fetchWithTimeout(url, opts = {}, timeoutMs = 10_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      ...opts,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  console.log(`\n=== StampCraft Link, Anchor, Image & Sitemap Check ===`);
  console.log(`Target: ${BASE_URL}\n`);

  const failures = [];
  const warnings = [];

  // 1. Check robots.txt
  let robotsStatus = 0;
  try {
    const r = await fetchWithTimeout(`${BASE_URL}/robots.txt`);
    robotsStatus = r.status;
    if (r.status !== 200) {
      failures.push(`/robots.txt returned HTTP ${r.status}`);
    }
  } catch (err) {
    failures.push(`/robots.txt fetch error: ${err.message}`);
  }

  // 2. Check sitemap.xml and extract all URLs
  const sitemapPaths = [];
  let sitemapStatus = 0;
  try {
    const r = await fetchWithTimeout(`${BASE_URL}/sitemap.xml`);
    sitemapStatus = r.status;
    if (r.status !== 200) {
      failures.push(`/sitemap.xml returned HTTP ${r.status}`);
    } else {
      const xml = await r.text();
      const locRe = /<loc>([^<]+)<\/loc>/gi;
      let m;
      while ((m = locRe.exec(xml)) !== null) {
        const loc = decodeHtmlEntities(m[1].trim());
        try {
          const u = new URL(loc);
          sitemapPaths.push(`${u.pathname}${u.search}`);
        } catch {
          failures.push(`Invalid <loc> in sitemap.xml: ${loc}`);
        }
      }
      if (sitemapPaths.length === 0) {
        failures.push(`/sitemap.xml contains 0 <loc> entries`);
      }
    }
  } catch (err) {
    failures.push(`/sitemap.xml fetch error: ${err.message}`);
  }

  // 3. BFS crawl all internal pages seeded from / and sitemap.xml
  const queue = ["/", ...sitemapPaths];
  const visitedPages = new Map(); // path -> { status, ids, title, h1 }
  const anchorChecks = []; // { from, toPath, hash }
  const imageUrls = new Set();
  const downloadUrls = new Set(["/harfbuzz.wasm", "/opengraph-image", "/icon"]);
  const externalUrls = new Set();

  while (queue.length > 0) {
    const pagePath = queue.shift();
    if (!pagePath || visitedPages.has(pagePath)) continue;

    let res;
    try {
      res = await fetchWithTimeout(`${BASE_URL}${pagePath}`);
    } catch (err) {
      visitedPages.set(pagePath, { status: 0, ids: new Set() });
      failures.push(`Internal page ${pagePath} fetch failed: ${err.message}`);
      continue;
    }

    const ct = res.headers.get("content-type") || "";
    if (res.status !== 200) {
      visitedPages.set(pagePath, { status: res.status, ids: new Set() });
      failures.push(`Internal page ${pagePath} returned HTTP ${res.status}`);
      continue;
    }

    if (!ct.includes("text/html")) {
      visitedPages.set(pagePath, { status: res.status, ids: new Set() });
      continue;
    }

    const html = await res.text();
    const ids = extractIds(html);
    visitedPages.set(pagePath, { status: res.status, ids });

    // Extract <a href>
    const anchors = extractAttributes(html, /<a\b[^>]*>/gi, "href");
    for (const { value, tag } of anchors) {
      const parsed = normalizeInternalPath(value, pagePath);
      if (!parsed) continue;
      if (parsed.external) {
        externalUrls.add(parsed.url);
        continue;
      }

      const isDownload =
        /\bdownload\b/i.test(tag) ||
        /\.(pdf|png|jpg|jpeg|webp|avif|svg|wasm|zip|json)$/i.test(
          parsed.pathname
        );
      if (isDownload) {
        downloadUrls.add(parsed.path);
        continue;
      }

      if (parsed.hash) {
        anchorChecks.push({
          from: pagePath,
          toPath: parsed.path || pagePath,
          hash: parsed.hash,
        });
      }

      if (!visitedPages.has(parsed.path)) {
        queue.push(parsed.path);
      }
    }

    // Extract <img src> & <img srcset>
    const imgSrcs = extractAttributes(html, /<img\b[^>]*>/gi, "src");
    for (const { value } of imgSrcs) {
      const parsed = normalizeInternalPath(value, pagePath);
      if (parsed && !parsed.external) imageUrls.add(parsed.path);
      else if (parsed && parsed.external) externalUrls.add(parsed.url);
    }
    const imgSrcSets = extractAttributes(html, /<img\b[^>]*>/gi, "srcset");
    for (const { value } of imgSrcSets) {
      for (const candidate of parseSrcSet(value)) {
        const parsed = normalizeInternalPath(candidate, pagePath);
        if (parsed && !parsed.external) imageUrls.add(parsed.path);
      }
    }

    // Extract og:image & twitter:image meta tags (map siteUrl origin to BASE_URL)
    const ogMetas = extractAttributes(
      html,
      /<meta\b[^>]*(?:og:image|twitter:image)[^>]*>/gi,
      "content"
    );
    for (const { value } of ogMetas) {
      try {
        const u = new URL(value, BASE_URL);
        if (
          u.pathname.startsWith("/opengraph-image") ||
          u.pathname.startsWith("/api/og") ||
          u.pathname.startsWith("/stamps/")
        ) {
          imageUrls.add(`${u.pathname}${u.search}`);
        }
      } catch {
        // ignore
      }
    }
  }

  // 4. Verify every #anchor fragment exists in target page HTML
  let anchorsPassed = 0;
  for (const check of anchorChecks) {
    const target = visitedPages.get(check.toPath);
    if (!target || target.status !== 200) {
      failures.push(
        `Anchor target page missing: ${check.toPath}#${check.hash} (from ${check.from})`
      );
      continue;
    }
    if (!target.ids.has(check.hash)) {
      failures.push(
        `Broken #anchor: ${check.toPath}#${check.hash} not found in HTML (linked from ${check.from})`
      );
    } else {
      anchorsPassed++;
    }
  }

  // 5. Verify every image & OG share image URL
  let imagesPassed = 0;
  for (const imgPath of imageUrls) {
    try {
      const r = await fetchWithTimeout(`${BASE_URL}${imgPath}`, {
        headers: { Accept: "image/avif,image/webp,image/*,*/*;q=0.8" },
      });
      if (r.status !== 200) {
        failures.push(`Broken image ${imgPath}: HTTP ${r.status}`);
      } else {
        const buf = await r.arrayBuffer();
        if (buf.byteLength === 0) {
          failures.push(`Empty image response: ${imgPath}`);
        } else {
          imagesPassed++;
        }
      }
    } catch (err) {
      failures.push(`Image fetch error ${imgPath}: ${err.message}`);
    }
  }

  // 6. Verify download/static asset endpoints
  let downloadsPassed = 0;
  for (const dlPath of downloadUrls) {
    try {
      const r = await fetchWithTimeout(`${BASE_URL}${dlPath}`);
      if (r.status !== 200) {
        failures.push(`Broken download/asset ${dlPath}: HTTP ${r.status}`);
      } else {
        const buf = await r.arrayBuffer();
        if (buf.byteLength === 0) {
          failures.push(`Empty download/asset: ${dlPath}`);
        } else {
          downloadsPassed++;
        }
      }
    } catch (err) {
      failures.push(`Download/asset fetch error ${dlPath}: ${err.message}`);
    }
  }

  // 7. Check external links (report statuses clearly)
  let externalOk = 0;
  for (const ext of externalUrls) {
    try {
      let r = await fetchWithTimeout(ext, { method: "HEAD" }, 8000);
      if (r.status === 405 || r.status === 403) {
        r = await fetchWithTimeout(ext, { method: "GET" }, 8000);
      }
      if (r.status >= 200 && r.status < 400) {
        externalOk++;
      } else {
        warnings.push(`External link returned HTTP ${r.status}: ${ext}`);
      }
    } catch (err) {
      warnings.push(`External link unreachable (${err.message}): ${ext}`);
    }
  }

  // 8. Verify unknown URLs return a REAL HTTP 404 status
  let probes404Passed = 0;
  for (const probe of UNKNOWN_404_PROBES) {
    try {
      const r = await fetchWithTimeout(`${BASE_URL}${probe}`);
      if (r.status !== 404) {
        failures.push(
          `Unknown URL ${probe} returned HTTP ${r.status} instead of 404`
        );
      } else {
        probes404Passed++;
      }
    } catch (err) {
      failures.push(`404 probe error ${probe}: ${err.message}`);
    }
  }

  // Summary output
  console.log(`Internal pages crawled : ${visitedPages.size}`);
  for (const [p, info] of [...visitedPages.entries()].sort()) {
    console.log(`  [${info.status}] ${p}`);
  }
  console.log(`\nSitemap URLs verified  : ${sitemapPaths.length} (HTTP ${sitemapStatus})`);
  console.log(`robots.txt status      : HTTP ${robotsStatus}`);
  console.log(`#Anchor checks passed  : ${anchorsPassed} / ${anchorChecks.length}`);
  console.log(`Images & OG verified   : ${imagesPassed} / ${imageUrls.size}`);
  console.log(`Downloads/assets OK    : ${downloadsPassed} / ${downloadUrls.size}`);
  console.log(`External links checked : ${externalOk} / ${externalUrls.size}`);
  console.log(`Real 404 probes passed : ${probes404Passed} / ${UNKNOWN_404_PROBES.length}`);

  if (warnings.length > 0) {
    console.log(`\nWarnings (${warnings.length}):`);
    warnings.forEach((w) => console.log(`  - ${w}`));
  }

  if (failures.length > 0) {
    console.error(`\nFAILED (${failures.length} issues):`);
    failures.forEach((f) => console.error(`  ✗ ${f}`));
    process.exit(1);
  }

  console.log(`\nALL LINK, ANCHOR, IMAGE, SITEMAP & 404 CHECKS PASSED!\n`);
}

main().catch((err) => {
  console.error("Fatal check:links error:", err);
  process.exit(1);
});
