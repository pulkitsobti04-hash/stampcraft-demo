import { describe, expect, it } from "vitest";
import { STAMP_GUIDES, countGuideWords } from "./guides";

describe("Stamp guides content quality & word counts", () => {
  it("contains exactly 6 guides with unique slugs", () => {
    expect(STAMP_GUIDES).toHaveLength(6);
    const slugs = new Set(STAMP_GUIDES.map((g) => g.slug));
    expect(slugs.size).toBe(6);
  });

  it("keeps every guide strictly between 600 and 900 words", () => {
    for (const guide of STAMP_GUIDES) {
      const words = countGuideWords(guide);
      expect(
        words,
        `Guide "${guide.slug}" has ${words} words (must be 600–900)`
      ).toBeGreaterThanOrEqual(600);
      expect(
        words,
        `Guide "${guide.slug}" has ${words} words (must be 600–900)`
      ).toBeLessThanOrEqual(900);
    }
  });

  it("includes short answer, TOC sections, visual/table, related guides, and designer template link", () => {
    for (const guide of STAMP_GUIDES) {
      expect(guide.shortAnswer.length).toBeGreaterThan(40);
      expect(guide.sections.length).toBeGreaterThanOrEqual(4);
      expect(Boolean(guide.table) || guide.diagramType !== "none").toBe(true);
      expect(guide.relatedSlugs.length).toBeGreaterThanOrEqual(2);
      expect(guide.templateId.length).toBeGreaterThan(3);
    }
  });
});
