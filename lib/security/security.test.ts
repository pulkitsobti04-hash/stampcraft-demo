import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getFontFile } from "@/app/api/font-file/route";
import { GET as getQuoteMethod } from "@/app/api/quote/route";
import { buildOutlinedSvgString } from "@/lib/editor/exportEngine";
import { EditorDocument } from "@/lib/editor/types";
import { escapeHtml, handleQuotePost } from "@/lib/quoteHandler";
import { clearIdempotencyStoreForTest } from "@/lib/quoteIdempotency";
import { resetQuoteRateLimitForTest } from "@/lib/quoteRateLimit";
import { parseAndValidateDesignJson } from "@/lib/security/designSchema";
import {
  isAllowedFontFamily,
  isAllowedGstaticFontUrl,
} from "@/lib/security/fontUrlGuard";
import { safeJsonLdStringify } from "@/lib/security/safeJsonLd";
import {
  MAX_UPLOAD_BYTES,
  detectImageSignature,
  readPngHeaderDimensions,
  sanitizeImageDataUrl,
  sanitizeSvgMarkup,
  validateAndSanitizeUploadedFile,
  validateImagePixelLimits,
} from "@/lib/security/uploadSecurity";
import { createDefaultDesign } from "@/lib/stampTypes";

function makePngBytes(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(24);
  // PNG magic
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  // IHDR length = 13
  buf.set([0x00, 0x00, 0x00, 0x0d], 8);
  // "IHDR"
  buf.set([0x49, 0x48, 0x44, 0x52], 12);
  const view = new DataView(buf.buffer);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return buf;
}

function makeQuoteReq(
  body: unknown,
  headers: Record<string, string> = {}
): NextRequest {
  const payload = typeof body === "string" ? body : JSON.stringify(body);
  return new NextRequest("http://localhost:3001/api/quote", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.77",
      ...headers,
    },
    body: payload,
  });
}

function makeValidQuoteBody(overrides?: {
  customer?: Record<string, unknown>;
  design?: Record<string, unknown>;
}) {
  return {
    customer: {
      name: "Ananya Sharma",
      email: "ananya@sample-studio.example",
      phone: "9876543210",
      quantity: 2,
      neededBy: "2026-12-31",
      notes: "Urgent dispatch",
      ...(overrides?.customer ?? {}),
    },
    design: {
      ...createDefaultDesign("pre-inked"),
      ...(overrides?.design ?? {}),
    },
  };
}

describe("Security Audit Regression Suite", () => {
  beforeEach(() => {
    resetQuoteRateLimitForTest();
    clearIdempotencyStoreForTest();
  });

  // =========================================================================
  // 1. XSS ESCAPING
  // =========================================================================
  describe("1. XSS escaping", () => {
    it("escapes HTML special chars including single quotes in quote email HTML", async () => {
      const xss = `<script>alert('xss')</script><img src=x onerror="alert(1)">`;
      expect(escapeHtml(xss)).toBe(
        "&lt;script&gt;alert(&#39;xss&#39;)&lt;/script&gt;&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"
      );

      let capturedHtml = "";
      const mockFetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
        const parsed = JSON.parse(String(init?.body ?? "{}"));
        capturedHtml = String(parsed.html ?? "");
        return new Response(JSON.stringify({ id: "email_xss_1" }), {
          status: 200,
        });
      });

      const res = await handleQuotePost(
        makeQuoteReq(
          makeValidQuoteBody({
            customer: {
              name: `Rohan <b>"Test"</b>`,
              notes: xss,
            },
            design: {
              lines: [
                {
                  id: "l1",
                  text: `<svg onload=alert(1)>'Stamp'`,
                  font: "sans",
                  sizePt: 10,
                  bold: true,
                  align: "center",
                },
              ],
            },
          })
        ),
        {
          fetchFn: mockFetch as unknown as typeof fetch,
          logSink: () => {},
          env: {
            resendApiKey: "re_test_dummy_key_for_unit_test",
            quoteToEmail: "desk@sample.example",
          },
        }
      );

      expect(res.status).toBe(200);
      expect(capturedHtml).not.toContain("<script>");
      expect(capturedHtml).not.toContain("<img ");
      expect(capturedHtml).not.toContain("<svg ");
      expect(capturedHtml).toContain("&lt;script&gt;alert(&#39;xss&#39;)&lt;/script&gt;");
      expect(capturedHtml).toContain("&lt;svg onload=alert(1)&gt;&#39;Stamp&#39;");
    });

    it("escapes </script> in JSON-LD serialization", () => {
      const out = safeJsonLdStringify({ name: `</script><script>alert(1)</script>` });
      expect(out).not.toContain("</script>");
      expect(out).toContain("\\u003c/script\\u003e");
    });

    it("escapes designName and drops unsafe javascript:/https: image hrefs in exported SVG", async () => {
      const doc: EditorDocument = {
        version: 2,
        designName: `Evil </title><script>alert('x')</script>`,
        stampType: "pre-inked",
        shape: "rectangle",
        widthMm: 47,
        heightMm: 18,
        cornerRadiusMm: 1,
        inkColor: "black",
        objects: [
          {
            id: "img-evil",
            name: "Evil Logo",
            type: "image",
            x: 2,
            y: 2,
            width: 10,
            height: 10,
            rotation: 0,
            zIndex: 1,
            locked: false,
            hidden: false,
            fileName: "evil.svg",
            originalDataUrl: "javascript:alert(1)",
            processedDataUrl: "https://evil.example/tracker.png",
            naturalWidth: 100,
            naturalHeight: 100,
            cropX: 0,
            cropY: 0,
            cropW: 1,
            cropH: 1,
            removeWhiteBg: true,
            threshold: 0,
            invert: false,
            flipX: false,
            flipY: false,
          },
        ],
      };

      const { svg } = await buildOutlinedSvgString(doc, {
        mirrored: false,
        transparent: true,
      });

      expect(svg).not.toContain("<script>");
      expect(svg).toContain("&lt;/title&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;");
      expect(svg).not.toContain("javascript:");
      expect(svg).not.toContain("https://evil.example");
      expect(svg).not.toContain("<image ");
    });
  });

  // =========================================================================
  // 2. UPLOADS (FILE SIGNATURES, SIZE/PIXEL LIMITS, SVG SANITIZER)
  // =========================================================================
  describe("2. Upload signature, pixel limit, and SVG sanitization", () => {
    it("detects real PNG/JPEG/SVG signatures and rejects disguised HTML/EXE files", () => {
      expect(detectImageSignature(makePngBytes(200, 200))).toBe("png");
      expect(
        detectImageSignature(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46]))
      ).toBe("jpeg");
      expect(
        detectImageSignature(
          new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>`)
        )
      ).toBe("svg");

      // Fake PNG actually containing HTML/JS or Windows EXE header
      expect(
        detectImageSignature(
          new TextEncoder().encode(`<!DOCTYPE html><html><script>alert(1)</script></html>`)
        )
      ).toBeNull();
      expect(
        detectImageSignature(new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]))
      ).toBeNull();
    });

    it("rejects decompression-bomb PNG dimensions before decoding", async () => {
      const bombBytes = makePngBytes(10000, 10000);
      expect(readPngHeaderDimensions(bombBytes)).toEqual({
        width: 10000,
        height: 10000,
      });
      expect(validateImagePixelLimits(10000, 10000).ok).toBe(false);
      expect(validateImagePixelLimits(512, 512).ok).toBe(true);

      const bombFile = new File([bombBytes as unknown as BlobPart], "bomb.png", {
        type: "image/png",
      });
      const res = await validateAndSanitizeUploadedFile(bombFile);
      expect(res.ok).toBe(false);
    });

    it("rejects uploads larger than 2 MB", async () => {
      const huge = new Uint8Array(MAX_UPLOAD_BYTES + 16);
      huge.set(makePngBytes(100, 100), 0);
      const hugeFile = new File([huge], "huge.png", { type: "image/png" });
      const res = await validateAndSanitizeUploadedFile(hugeFile);
      expect(res.ok).toBe(false);
    });

    it("strips scripts, event handlers, foreignObject, and external links from SVG uploads", () => {
      const maliciousSvg = `
        <!DOCTYPE svg [ <!ENTITY xxe SYSTEM "file:///etc/passwd"> ]>
        <svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)" viewBox="0 0 100 100">
          <style>@import url("https://evil.example/a.css"); .a { fill: url(https://evil.example/bg); }</style>
          <script>alert('pwned')</script>
          <foreignObject width="100" height="100"><body xmlns="http://www.w3.org/1999/xhtml"><script>alert(2)</script></body></foreignObject>
          <image href="https://evil.example/leak.png" xlink:href="javascript:alert(3)" width="50" height="50"/>
          <a href="javascript:alert(4)"><circle cx="50" cy="50" r="30" onclick="alert(5)" fill="#000"/></a>
        </svg>
      `;

      const cleaned = sanitizeSvgMarkup(maliciousSvg);
      expect(cleaned).not.toBeNull();
      expect(cleaned!).toContain("<circle");
      expect(cleaned!).not.toMatch(/<script/i);
      expect(cleaned!).not.toMatch(/<foreignObject/i);
      expect(cleaned!).not.toMatch(/\bonload=/i);
      expect(cleaned!).not.toMatch(/\bonclick=/i);
      expect(cleaned!).not.toMatch(/javascript:/i);
      expect(cleaned!).not.toMatch(/https:\/\/evil\.example/i);
      expect(cleaned!).not.toMatch(/@import/i);
      expect(cleaned!).not.toMatch(/<!ENTITY/i);

      // Data URL sanitizer re-sanitizes base64 SVG URLs too
      const rawDataUrl = `data:image/svg+xml;base64,${Buffer.from(maliciousSvg).toString("base64")}`;
      const safeDataUrl = sanitizeImageDataUrl(rawDataUrl);
      expect(safeDataUrl).not.toBeNull();
      const decodedBack = Buffer.from(
        safeDataUrl!.split(",")[1],
        "base64"
      ).toString("utf8");
      expect(decodedBack).not.toMatch(/<script|<foreignObject|onload=|javascript:/i);
    });
  });

  // =========================================================================
  // 3. .STAMPCRAFT.JSON IMPORT VALIDATION & PROTOTYPE POLLUTION
  // =========================================================================
  describe("3. .stampcraft.json strict schema & prototype pollution blocking", () => {
    it("blocks prototype pollution payloads without mutating Object.prototype", () => {
      const payload = `{
        "version": 2,
        "designName": "Clean",
        "stampType": "pre-inked",
        "shape": "rectangle",
        "widthMm": 47,
        "heightMm": 18,
        "cornerRadiusMm": 1,
        "inkColor": "black",
        "__proto__": { "polluted": true },
        "objects": []
      }`;

      const res = parseAndValidateDesignJson(payload);
      expect(res.ok).toBe(false);
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    });

    it("rejects oversized object lists, out-of-range dimensions, and unsafe image URLs", () => {
      const tooMany = {
        version: 2,
        designName: "Flood",
        stampType: "pre-inked",
        shape: "rectangle",
        widthMm: 47,
        heightMm: 18,
        cornerRadiusMm: 1,
        inkColor: "black",
        objects: Array.from({ length: 65 }, (_, i) => ({
          id: `t-${i}`,
          name: `Line ${i}`,
          type: "text",
          x: 2,
          y: 2,
          width: 20,
          height: 5,
          rotation: 0,
          zIndex: i,
          locked: false,
          hidden: false,
          text: "Hi",
          fontId: "inter",
          fontSizePt: 10,
          fontWeight: 400,
          italic: false,
          underline: false,
          align: "center",
          letterSpacingMm: 0,
          lineHeight: 1.2,
          scaleX: 1,
          textCase: "none",
          inverted: false,
        })),
      };
      expect(parseAndValidateDesignJson(JSON.stringify(tooMany)).ok).toBe(false);

      const badImg = {
        ...tooMany,
        objects: [
          {
            id: "i1",
            name: "Bad",
            type: "image",
            x: 1,
            y: 1,
            width: 10,
            height: 10,
            rotation: 0,
            zIndex: 1,
            locked: false,
            hidden: false,
            fileName: "x.png",
            originalDataUrl: "javascript:alert(1)",
            naturalWidth: 100,
            naturalHeight: 100,
            cropX: 0,
            cropY: 0,
            cropW: 1,
            cropH: 1,
            removeWhiteBg: true,
            threshold: 0,
            invert: false,
            flipX: false,
            flipY: false,
          },
        ],
      };
      expect(parseAndValidateDesignJson(JSON.stringify(badImg)).ok).toBe(false);
    });

    it("accepts a valid v2 .stampcraft.json file cleanly", () => {
      const valid = {
        version: 2,
        designName: "Valid GST Stamp",
        stampType: "pre-inked",
        shape: "rectangle",
        widthMm: 58,
        heightMm: 22,
        cornerRadiusMm: 1.2,
        inkColor: "blue",
        objects: [
          {
            id: "t1",
            name: "Title",
            type: "text",
            x: 4,
            y: 5,
            width: 50,
            height: 6,
            rotation: 0,
            zIndex: 1,
            locked: false,
            hidden: false,
            text: "क्षत्रिय श्री",
            fontId: "noto-sans-devanagari",
            fontSizePt: 11,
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
      const res = parseAndValidateDesignJson(JSON.stringify(valid));
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.document.designName).toBe("Valid GST Stamp");
        expect(res.document.objects).toHaveLength(1);
      }
    });
  });

  // =========================================================================
  // 4. /api/font-file ALLOWLIST, TRAVERSAL & URL GUARDS
  // =========================================================================
  describe("4. /api/font-file allowlist & SSRF guards", () => {
    it("blocks path traversal, external URLs, and unknown font families without echoing input", async () => {
      expect(isAllowedFontFamily("Inter")).toBe(true);
      expect(isAllowedFontFamily("Noto Sans Devanagari")).toBe(true);
      expect(isAllowedFontFamily("../../etc/passwd")).toBe(false);
      expect(isAllowedFontFamily("https://evil.example/font.ttf")).toBe(false);
      expect(isAllowedFontFamily("Comic Sans MS")).toBe(false);

      expect(
        isAllowedGstaticFontUrl("https://fonts.gstatic.com/s/inter/v18/a.ttf")
      ).toBe(true);
      expect(
        isAllowedGstaticFontUrl("http://fonts.gstatic.com/s/inter/v18/a.ttf")
      ).toBe(false);
      expect(
        isAllowedGstaticFontUrl("https://fonts.gstatic.com.evil.com/a.ttf")
      ).toBe(false);
      expect(
        isAllowedGstaticFontUrl("https://fonts.gstatic.com/../secret.ttf")
      ).toBe(false);

      const req = new NextRequest(
        "http://localhost:3001/api/font-file?family=../../etc/passwd"
      );
      const res = await getFontFile(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(String(json.error)).not.toContain("etc/passwd");
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    });
  });

  // =========================================================================
  // 5. /api/quote STRICT VALIDATION, ORIGIN, PAYLOAD SIZE, HEADER INJECTION
  // =========================================================================
  describe("5. /api/quote server-side security validation", () => {
    it("returns 405 Method Not Allowed on GET", async () => {
      const res = await getQuoteMethod();
      expect(res.status).toBe(405);
      expect(res.headers.get("allow")).toBe("POST");
    });

    it("rejects cross-origin requests with 403 Forbidden", async () => {
      const res = await handleQuotePost(
        makeQuoteReq(makeValidQuoteBody(), { origin: "https://evil.example" }),
        { logSink: () => {} }
      );
      expect(res.status).toBe(403);
    });

    it("rejects payloads larger than 5 MB with 413", async () => {
      const res = await handleQuotePost(
        makeQuoteReq(makeValidQuoteBody(), {
          "content-length": String(6 * 1024 * 1024),
        }),
        { logSink: () => {} }
      );
      expect(res.status).toBe(413);
    });

    it("rejects header injection, invalid calendar dates, floats/booleans in quantity, and oversized notes", async () => {
      // CRLF email header injection
      const crlfRes = await handleQuotePost(
        makeQuoteReq(
          makeValidQuoteBody({
            customer: {
              email: "a@b.example\r\nBcc: attacker@evil.example",
              name: "Rohan\r\nBcc: x",
            },
          })
        ),
        { logSink: () => {} }
      );
      expect(crlfRes.status).toBe(400);

      // Invalid calendar date (Feb 31) & fractional quantity & >1000 char notes
      const badFieldsRes = await handleQuotePost(
        makeQuoteReq(
          makeValidQuoteBody({
            customer: {
              quantity: 2.5,
              neededBy: "2026-02-31",
              notes: "A".repeat(1005),
            },
          })
        ),
        { logSink: () => {} }
      );
      expect(badFieldsRes.status).toBe(400);
      const badJson = await badFieldsRes.json();
      expect(badJson.fieldErrors.quantity).toBeTruthy();
      expect(badJson.fieldErrors.neededBy).toBeTruthy();
      expect(badJson.fieldErrors.notes).toBeTruthy();

      // Boolean quantity rejected (previously Number(true) === 1!)
      const boolQtyRes = await handleQuotePost(
        makeQuoteReq(
          makeValidQuoteBody({
            customer: { quantity: true },
          })
        ),
        { logSink: () => {} }
      );
      expect(boolQtyRes.status).toBe(400);
    });
  });

  // =========================================================================
  // 6. SECRETS & NEXT_PUBLIC_ POLICY CHECK
  // =========================================================================
  describe("6. NEXT_PUBLIC_ allowlist & zero secret exposure", () => {
    it("uses only intentionally public NEXT_PUBLIC_ env vars across source code", () => {
      const allowedPublic = new Set([
        "NEXT_PUBLIC_SITE_URL",
        "NEXT_PUBLIC_GOOGLE_REVIEW_URL",
        "NEXT_PUBLIC_WHATSAPP_NUMBER",
      ]);

      const found = new Set<string>();
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".test.ts")) {
            const content = fs.readFileSync(full, "utf8");
            for (const m of content.matchAll(/\bNEXT_PUBLIC_[A-Z0-9_]+\b/g)) {
              found.add(m[0]);
            }
          }
        }
      };

      const root = process.cwd();
      walk(path.join(root, "app"));
      walk(path.join(root, "components"));
      walk(path.join(root, "lib"));

      for (const name of found) {
        expect(allowedPublic.has(name)).toBe(true);
      }
    });
  });
});
