import { beforeEach, describe, expect, it } from "vitest";
import { STAMP_UNIVERSES } from "@/lib/stampUniverses";
import { STAMP_SOUND_PROFILES, getStampSoundProfile } from "@/lib/stampAudio";
import { validateEditorDocumentObject } from "@/lib/security/designSchema";
import { runPrintCheck } from "./printLimits";
import {
  ALL_EDITION_IDS,
  buildStampDefaultEditorDoc,
  formatLocalTodayStampDate,
  isDocumentMatchingDefault,
  refitDocumentForTarget,
} from "./stampDefaults";
import { CurvedTextEditorObject, EditorDocument, TextEditorObject } from "./types";
import { useEditorStore } from "./useEditorStore";

const SAMPLE_LOGO_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function collectAllText(doc: EditorDocument): string {
  return doc.objects
    .filter(
      (o): o is TextEditorObject | CurvedTextEditorObject =>
        !o.hidden && (o.type === "text" || o.type === "curved-text")
    )
    .map((o) => o.text)
    .join(" | ");
}

function makeEditedHindiDocWithLogo(): EditorDocument {
  const base = buildStampDefaultEditorDoc("walnut-craft");
  return {
    ...base,
    designName: "Hindi Studio Seal",
    objects: [
      base.objects[0], // border
      {
        id: "hi-1",
        name: "Hindi company",
        type: "text",
        x: 14,
        y: 3.5,
        width: 40,
        height: 4.8,
        rotation: 0,
        zIndex: 1,
        locked: false,
        hidden: false,
        text: "क्षत्रिय श्री",
        fontId: "noto-sans-devanagari",
        fontSizePt: 10,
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
        id: "hi-2",
        name: "Hindi middle",
        type: "text",
        x: 14,
        y: 9.2,
        width: 40,
        height: 4.0,
        rotation: 0,
        zIndex: 2,
        locked: false,
        hidden: false,
        text: "अधिकृत हस्ताक्षर",
        fontId: "noto-sans-devanagari",
        fontSizePt: 8,
        fontWeight: 600,
        italic: false,
        underline: false,
        align: "center",
        letterSpacingMm: 0.08,
        lineHeight: 1.2,
        scaleX: 1,
        textCase: "none",
        inverted: false,
      },
      {
        id: "hi-3",
        name: "Hindi city",
        type: "text",
        x: 14,
        y: 14.5,
        width: 40,
        height: 3.8,
        rotation: 0,
        zIndex: 3,
        locked: false,
        hidden: false,
        text: "बेंगलुरु · सैंपल",
        fontId: "noto-sans-devanagari",
        fontSizePt: 7.5,
        fontWeight: 400,
        italic: false,
        underline: false,
        align: "center",
        letterSpacingMm: 0.08,
        lineHeight: 1.2,
        scaleX: 1,
        textCase: "none",
        inverted: false,
      },
      {
        id: "logo-1",
        name: "Company logo",
        type: "image",
        x: 3.5,
        y: 6.5,
        width: 9,
        height: 9,
        rotation: 0,
        zIndex: 4,
        locked: false,
        hidden: false,
        fileName: "logo.png",
        originalDataUrl: SAMPLE_LOGO_DATA_URL,
        processedDataUrl: SAMPLE_LOGO_DATA_URL,
        naturalWidth: 600,
        naturalHeight: 600,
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
}

describe("All 8 stamp defaults, 56 switches, Hindi refit & Test Press rules", () => {
  beforeEach(() => {
    useEditorStore.setState({
      hydrated: true,
      document: buildStampDefaultEditorDoc("cobalt-press"),
      selectedIds: [],
      editingTextId: null,
      dirty: false,
      isUntouchedDefault: true,
      switchedFromEditedEditionId: null,
      past: [],
      future: [],
      batchBeforeDoc: null,
    });
  });

  it("all 8 default stamp layouts pass Print Check with 0 issues and zero letter stretching", () => {
    expect(STAMP_UNIVERSES).toHaveLength(8);
    expect(ALL_EDITION_IDS).toHaveLength(8);

    for (const u of STAMP_UNIVERSES) {
      const doc = buildStampDefaultEditorDoc(u.id);
      const report = runPrintCheck(doc);

      expect(doc.editionId).toBe(u.id);
      expect(doc.stampType).toBe(u.stampType);
      expect(doc.shape).toBe(u.shape);
      expect(doc.widthMm).toBe(u.defaultWidthMm);
      expect(doc.heightMm).toBe(u.defaultHeightMm);
      expect(report.issues, `Print Check issues for ${u.id}`).toEqual([]);
      expect(report.ready).toBe(true);

      // Never squeeze or stretch letters
      for (const obj of doc.objects) {
        if (obj.type === "text") {
          expect(obj.scaleX).toBe(1);
        }
      }

      // Must pass strict schema validation (all icon IDs, fonts, bounds valid)
      const schemaCheck = validateEditorDocumentObject(doc);
      expect(schemaCheck.ok, `Schema check failed for ${u.id}`).toBe(true);

      // Single source of truth: universe.buildDesign() embeds this exact v2 EditorDocument
      const legacy = u.buildDesign();
      expect(legacy.editorDoc).toBeDefined();
      expect(legacy.editorDoc?.editionId).toBe(u.id);
      expect(legacy.widthMm).toBe(u.defaultWidthMm);
      expect(legacy.heightMm).toBe(u.defaultHeightMm);
      expect(isDocumentMatchingDefault(legacy.editorDoc!)).toBe(true);
      expect(
        isDocumentMatchingDefault({
          ...legacy.editorDoc!,
          designName: "PROTECTED CLIENT SEAL",
        })
      ).toBe(false);
    }
  });

  it("each of the 8 defaults matches its exact brief (borders, curves, stars, bands, pocket limits)", () => {
    // 1. Emerald Flash 47x18: thin single border, KAVERI PRINT WORKS bold, Authorised Signatory, short divider
    const em = buildStampDefaultEditorDoc("emerald-flash");
    expect(em.objects.find((o) => o.type === "border")).toMatchObject({
      frameStyle: "single",
    });
    expect(em.objects.some((o) => o.type === "line")).toBe(true);
    expect(collectAllText(em)).toContain("KAVERI PRINT WORKS");
    expect(collectAllText(em)).toContain("Authorised Signatory");

    // 2. Walnut Heritage 58x22: double border, serif company name, divider, GST & Packaging Seal, Bengaluru · Sample
    const wal = buildStampDefaultEditorDoc("walnut-craft");
    expect(wal.objects.find((o) => o.type === "border")).toMatchObject({
      frameStyle: "double",
    });
    const walCompany = wal.objects.find((o) => o.type === "text") as TextEditorObject;
    expect(walCompany.fontId).toBe("playfair-display");
    expect(wal.objects.some((o) => o.type === "line")).toBe(true);
    expect(collectAllText(wal)).toContain("GST & Packaging Seal");
    expect(collectAllText(wal)).toContain("Bengaluru · Sample");

    // 3. Cobalt Press 58x22: no border, For KAVERI PRINT WORKS, signature space, line, Authorised Signatory
    const cob = buildStampDefaultEditorDoc("cobalt-press");
    expect(cob.objects.find((o) => o.type === "border")).toMatchObject({
      frameStyle: "none",
    });
    expect(cob.objects.some((o) => o.type === "line")).toBe(true);
    expect(collectAllText(cob)).toContain("For KAVERI PRINT WORKS");
    expect(collectAllText(cob)).toContain("Authorised Signatory");

    // 4. Crimson Seal 45 round: double ring, curved top, BENGALURU · SAMPLE curved below, DIRECTOR centre, 2 stars
    const cri = buildStampDefaultEditorDoc("crimson-seal");
    expect(cri.objects.find((o) => o.type === "border")).toMatchObject({
      frameStyle: "double",
    });
    expect(cri.objects.filter((o) => o.type === "curved-text")).toHaveLength(2);
    expect(cri.objects.filter((o) => o.type === "icon" && o.iconId === "star")).toHaveLength(2);
    expect(collectAllText(cri)).toContain("DIRECTOR");
    expect(collectAllText(cri)).toContain("BENGALURU · SAMPLE");

    // 5. Amber Dater 58x22: single border, company above date band, RECEIVED below
    const amb = buildStampDefaultEditorDoc("amber-dater");
    expect(amb.objects.find((o) => o.type === "border")).toMatchObject({
      frameStyle: "single",
    });
    expect(collectAllText(amb)).toContain("KAVERI PRINT WORKS");
    expect(collectAllText(amb)).toContain("RECEIVED");

    // 6. Slate Pocket 38x14: no border, 2 lines only, all >= 7 pt
    const sla = buildStampDefaultEditorDoc("slate-pocket");
    expect(sla.objects.find((o) => o.type === "border")).toMatchObject({
      frameStyle: "none",
    });
    const slaTexts = sla.objects.filter((o): o is TextEditorObject => o.type === "text");
    expect(slaTexts).toHaveLength(2);
    slaTexts.forEach((t) => expect(t.fontSizePt).toBeGreaterThanOrEqual(7));

    // 7. Violet Counter 47x18: single border, INVOICE NO. above, company below
    const vio = buildStampDefaultEditorDoc("violet-counter");
    expect(vio.objects.find((o) => o.type === "border")).toMatchObject({
      frameStyle: "single",
    });
    expect(collectAllText(vio)).toContain("INVOICE NO.");
    expect(collectAllText(vio)).toContain("KAVERI PRINT WORKS");

    // 8. Ivory Embosser 40 round: scalloped outer + thin inner ring (gap >= 0.3), curved company, OFFICIAL SEAL centre, SAMPLE curved below
    const ivo = buildStampDefaultEditorDoc("ivory-embosser");
    expect(ivo.objects.find((o) => o.type === "border")).toMatchObject({
      frameStyle: "scalloped",
    });
    expect(ivo.objects.filter((o) => o.type === "curved-text")).toHaveLength(2);
    expect(collectAllText(ivo)).toContain("OFFICIAL SEAL");
    expect(collectAllText(ivo)).toContain("SAMPLE");
  });

  it("all 56 (8 x 7) switches between untouched defaults load the exact target default with 0 issues", () => {
    let switchCount = 0;
    for (const from of STAMP_UNIVERSES) {
      for (const to of STAMP_UNIVERSES) {
        if (from.id === to.id) continue;
        useEditorStore.setState({
          document: buildStampDefaultEditorDoc(from.id),
          isUntouchedDefault: true,
          dirty: false,
          switchedFromEditedEditionId: null,
          past: [],
          future: [],
        });

        useEditorStore.getState().selectStampEdition(to);
        const after = useEditorStore.getState().document;
        const report = runPrintCheck(after);

        expect(after.editionId).toBe(to.id);
        expect(after.shape).toBe(to.shape);
        expect(after.widthMm).toBe(to.defaultWidthMm);
        expect(after.heightMm).toBe(to.defaultHeightMm);
        expect(isDocumentMatchingDefault(after)).toBe(true);
        expect(
          report.issues,
          `Switch ${from.id} -> ${to.id} had issues`
        ).toEqual([]);
        switchCount++;
      }
    }
    expect(switchCount).toBe(56);
  });

  it("all 8 switches with an edited Hindi design + logo preserve Hindi text & logo, refit with 0 issues, offer sample, and undo completely", () => {
    for (const target of STAMP_UNIVERSES) {
      const originalHindi = makeEditedHindiDocWithLogo();
      useEditorStore.setState({
        document: structuredClone(originalHindi),
        isUntouchedDefault: false,
        dirty: true,
        switchedFromEditedEditionId: null,
        past: [],
        future: [],
      });

      useEditorStore.getState().selectStampEdition(target);
      const refitted = useEditorStore.getState().document;
      const report = runPrintCheck(refitted);

      // Zero print issues on refitted target
      expect(
        report.issues,
        `Edited Hindi switch -> ${target.id} had issues`
      ).toEqual([]);

      // All Hindi text preserved
      const allTxt = collectAllText(refitted);
      expect(allTxt).toContain("क्षत्रिय श्री");
      expect(allTxt).toContain("अधिकृत हस्ताक्षर");
      expect(allTxt).toContain("बेंगलुरु · सैंपल");

      // Logo preserved
      const logos = refitted.objects.filter((o) => o.type === "image");
      expect(logos).toHaveLength(1);

      // Rectangle -> Round maps company name to top curve, last line to bottom curve, middle line to centre
      if (target.shape === "round") {
        const topCurve = refitted.objects.find(
          (o): o is CurvedTextEditorObject =>
            o.type === "curved-text" && o.placement === "top"
        );
        const botCurve = refitted.objects.find(
          (o): o is CurvedTextEditorObject =>
            o.type === "curved-text" && o.placement === "bottom"
        );
        const centerText = refitted.objects.find(
          (o): o is TextEditorObject => o.type === "text"
        );
        expect(topCurve?.text).toBe("क्षत्रिय श्री");
        expect(botCurve?.text).toBe("बेंगलुरु · सैंपल");
        expect(centerText?.text).toContain("अधिकृत हस्ताक्षर");
      }

      // Sample prompt offered
      expect(useEditorStore.getState().switchedFromEditedEditionId).toBe(
        target.id
      );

      // Clicking "Use this stamp's sample" loads default, and Undo restores refitted -> original Hindi!
      useEditorStore.getState().applyEditionSample(target.id);
      expect(isDocumentMatchingDefault(useEditorStore.getState().document)).toBe(
        true
      );

      useEditorStore.getState().undo();
      expect(collectAllText(useEditorStore.getState().document)).toContain(
        "क्षत्रिय श्री"
      );

      useEditorStore.getState().undo();
      const restored = useEditorStore.getState().document;
      expect(restored.designName).toBe("Hindi Studio Seal");
      expect(restored.editionId).toBe("walnut-craft");
      expect(restored.objects.filter((o) => o.type === "image")).toHaveLength(1);
      expect(collectAllText(restored)).toContain("क्षत्रिय श्री");
    }
  });

  it("manual shape and dimension changes refit cleanly with 0 issues and restore via Undo", () => {
    const edited = makeEditedHindiDocWithLogo();
    useEditorStore.setState({
      document: structuredClone(edited),
      isUntouchedDefault: false,
      dirty: true,
      past: [],
      future: [],
    });

    // Rectangle -> Round -> Oval -> Square -> resized Rectangle
    for (const shape of ["round", "oval", "square", "rectangle"] as const) {
      useEditorStore.getState().setStampShape(shape);
      const d = useEditorStore.getState().document;
      expect(d.shape).toBe(shape);
      expect(runPrintCheck(d).issues, `Manual shape -> ${shape}`).toEqual([]);
      expect(collectAllText(d)).toContain("क्षत्रिय श्री");
      expect(d.objects.filter((o) => o.type === "image")).toHaveLength(1);
    }

    useEditorStore.getState().setStampDimensions(70, 30);
    const resized = useEditorStore.getState().document;
    expect(resized.widthMm).toBe(70);
    expect(resized.heightMm).toBe(30);
    expect(runPrintCheck(resized).issues).toEqual([]);

    // Undo 5 times restores exact starting Hindi doc
    for (let i = 0; i < 5; i++) {
      useEditorStore.getState().undo();
    }
    expect(useEditorStore.getState().document.widthMm).toBe(58);
    expect(useEditorStore.getState().document.heightMm).toBe(22);
    expect(useEditorStore.getState().document.shape).toBe("rectangle");
  });

  it("formats local timezone date accurately without UTC shift", () => {
    const localDate = new Date(2026, 11, 29, 0, 15, 0); // Dec 29, 2026 00:15 local
    expect(formatLocalTodayStampDate(localDate)).toBe("29 DEC 2026");

    const refitCheck = refitDocumentForTarget(
      buildStampDefaultEditorDoc("emerald-flash"),
      {
        editionId: "crimson-seal",
        stampType: "pre-inked",
        shape: "round",
        widthMm: 45,
        heightMm: 45,
      }
    );
    expect(runPrintCheck(refitCheck).issues).toEqual([]);
  });

  it("defines 8 unique bass-rich sound profiles — one dedicated signature per stamp build", () => {
    expect(Object.keys(STAMP_SOUND_PROFILES)).toHaveLength(8);
    const signatures = new Set<string>();
    for (const u of STAMP_UNIVERSES) {
      const profile = getStampSoundProfile(u.id, u.stampType);
      expect(profile.editionId).toBe(u.id);
      expect(profile.subEndHz).toBeLessThanOrEqual(45);
      expect(profile.subGain).toBeGreaterThanOrEqual(0.75);
      signatures.add(
        `${profile.subStartHz}-${profile.bodyFreqHz}-${profile.reboundDelaySec ?? 0}-${profile.ratchetClicks?.length ?? 0}-${profile.embossCrimp ? 1 : 0}`
      );
    }
    expect(signatures.size).toBe(8);
  });
});
