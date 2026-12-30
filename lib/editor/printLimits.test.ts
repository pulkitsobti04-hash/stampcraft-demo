import { describe, expect, it } from "vitest";
import { runPrintCheck } from "./printLimits";
import { EditorDocument } from "./types";

function makeRectDocWithLineAndText(
  textY: number,
  lineY: number,
  lineRotation = 0
): EditorDocument {
  return {
    version: 2,
    designName: "Divider Overlap Test",
    editionId: "cobalt-press",
    stampType: "self-inking",
    shape: "rectangle",
    widthMm: 58,
    heightMm: 22,
    cornerRadiusMm: 1.5,
    inkColor: "blue",
    objects: [
      {
        id: "border-1",
        type: "border",
        name: "Frame",
        x: 0,
        y: 0,
        width: 58,
        height: 22,
        rotation: 0,
        zIndex: 0,
        locked: false,
        hidden: false,
        frameStyle: "single",
        strokeMm: 0.6,
        gapMm: 0.9,
        insetMm: 0.9,
        cornerRadiusMm: 1.5,
      },
      {
        id: "line-1",
        type: "line",
        name: "Divider line",
        x: 4,
        y: lineY,
        width: 50,
        height: 0.8,
        rotation: lineRotation,
        zIndex: 1,
        locked: false,
        hidden: false,
        lineStyle: "solid",
        strokeMm: 0.35,
      },
      {
        id: "text-1",
        type: "text",
        name: "Company name",
        x: 6,
        y: textY,
        width: 46,
        height: 5,
        rotation: 0,
        zIndex: 2,
        locked: false,
        hidden: false,
        text: "KAVERI PRINT WORKS",
        fontId: "inter",
        fontSizePt: 10,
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
}

describe("runPrintCheck divider line overlap", () => {
  it("fails print check when text crosses a horizontal divider line", () => {
    const doc = makeRectDocWithLineAndText(8.5, 10.6, 0);
    const report = runPrintCheck(doc);
    expect(report.ready).toBe(false);
    expect(
      report.issues.some(
        (i) =>
          i.code === "overlapping-objects" &&
          i.title === "Text crosses divider line"
      )
    ).toBe(true);
  });

  it("fails print check when text crosses a rotated diagonal divider line", () => {
    const doc = makeRectDocWithLineAndText(8.5, 10.6, 15);
    const report = runPrintCheck(doc);
    expect(report.ready).toBe(false);
    expect(
      report.issues.some((i) => i.title === "Text crosses divider line")
    ).toBe(true);
  });

  it("passes overlap check when text sits cleanly above the divider line", () => {
    const doc = makeRectDocWithLineAndText(4.0, 12.5, 0);
    const report = runPrintCheck(doc);
    expect(
      report.issues.some((i) => i.code === "overlapping-objects")
    ).toBe(false);
  });
});
