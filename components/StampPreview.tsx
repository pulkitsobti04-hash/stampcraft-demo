"use client";

import { RefObject, useEffect, useId, useState } from "react";
import { StampSvgDocument } from "@/components/editor/StampSvgDocument";
import { tintLogoDataUrl } from "@/lib/stampExport";
import {
  INK_COLORS,
  STAMP_FONTS,
  SVG_UNITS_PER_MM,
  StampDesign,
  ptToSvgUnits,
} from "@/lib/stampTypes";
import {
  VIEWBOX_PADDING,
  computeLogoBox,
  getBorderInsetUnits,
  getTextAreaBounds,
  measureLineWidthUnits,
} from "@/lib/stampValidation";

interface StampPreviewProps {
  design: StampDesign;
  svgRef?: RefObject<SVGSVGElement | null>;
  className?: string;
  showGuideWhenNoBorder?: boolean;
  roughInk?: boolean;
  embossed?: boolean;
  autoFitText?: boolean;
  fillArea?: boolean;
  inkHexOverride?: string;
  bandTextOverride?: string;
  onSelectLine?: (lineId: string) => void;
  selectedLineId?: string | null;
}

export function StampPreview({
  design,
  svgRef,
  className = "",
  showGuideWhenNoBorder = true,
  roughInk = true,
  embossed = false,
  autoFitText = false,
  fillArea = false,
  inkHexOverride,
  bandTextOverride,
  onSelectLine,
  selectedLineId = null,
}: StampPreviewProps) {
  const uid = useId().replace(/:/g, "");
  const [tintedResult, setTintedResult] = useState<{
    key: string;
    url: string;
  } | null>(null);

  const logoSource = design.logo?.originalDataUrl ?? null;
  const inkColor = design.inkColor;
  const tintKey = logoSource ? `${inkColor}:${logoSource}` : null;

  useEffect(() => {
    if (!logoSource || !tintKey) return;
    let active = true;

    tintLogoDataUrl(logoSource, inkColor)
      .then((tinted) => {
        if (active) setTintedResult({ key: tintKey, url: tinted });
      })
      .catch(() => {
        if (active) setTintedResult(null);
      });

    return () => {
      active = false;
    };
  }, [logoSource, inkColor, tintKey]);

  const tintedLogoUrl =
    tintKey && tintedResult?.key === tintKey ? tintedResult.url : null;

  const isEmboss = embossed || design.stampType === "embosser";

  // If the design was crafted in the Canva-style Stamp Studio (EditorDocument v2),
  // render the exact object-based SVG document so Quote, Closing Banner & Test Press match 100%!
  if (design.editorDoc && design.editorDoc.version === 2) {
    return (
      <StampSvgDocument
        doc={design.editorDoc}
        svgRef={svgRef}
        roughInk={isEmboss ? false : roughInk}
        embossed={Boolean(isEmboss && !inkHexOverride)}
        inkHexOverride={inkHexOverride}
        bandTextOverride={bandTextOverride}
        className={className}
        showCutGuide={showGuideWhenNoBorder && design.border === "none"}
        showEditorGuides={false}
      />
    );
  }

  const w = design.widthMm * SVG_UNITS_PER_MM;
  const h = design.heightMm * SVG_UNITS_PER_MM;
  const vbW = w + VIEWBOX_PADDING * 2;
  const vbH = h + VIEWBOX_PADDING * 2;
  const cx = VIEWBOX_PADDING + w / 2;
  const cy = VIEWBOX_PADDING + h / 2;
  const inkHex =
    inkHexOverride ?? (isEmboss ? "#9c917d" : INK_COLORS[design.inkColor].hex);
  const inset = getBorderInsetUnits(design);
  const logoBox = computeLogoBox(design);

  // Border geometry
  const outerStroke = 7;
  const innerStroke = 3.5;
  const doubleGap = 11;

  const renderBorder = () => {
    if (design.border === "none") {
      if (!showGuideWhenNoBorder) return null;
      const guideProps = {
        fill: "none",
        stroke: "#c5b9a6",
        strokeWidth: 2,
        strokeDasharray: "8 6",
      };
      if (design.shape === "round") {
        return <circle cx={cx} cy={cy} r={w / 2 - 4} {...guideProps} />;
      }
      if (design.shape === "oval") {
        return (
          <ellipse
            cx={cx}
            cy={cy}
            rx={w / 2 - 4}
            ry={h / 2 - 4}
            {...guideProps}
          />
        );
      }
      return (
        <rect
          x={VIEWBOX_PADDING + 4}
          y={VIEWBOX_PADDING + 4}
          width={w - 8}
          height={h - 8}
          rx={6}
          {...guideProps}
        />
      );
    }

    if (design.shape === "round") {
      const rOuter = w / 2 - outerStroke / 2 - 2;
      const rInner = rOuter - doubleGap;
      return (
        <g fill="none" stroke={inkHex}>
          <circle cx={cx} cy={cy} r={rOuter} strokeWidth={outerStroke} />
          {design.border === "double" && rInner > 16 && (
            <circle cx={cx} cy={cy} r={rInner} strokeWidth={innerStroke} />
          )}
        </g>
      );
    }

    if (design.shape === "oval") {
      const rxOuter = w / 2 - outerStroke / 2 - 2;
      const ryOuter = h / 2 - outerStroke / 2 - 2;
      const rxInner = rxOuter - doubleGap;
      const ryInner = ryOuter - doubleGap;
      return (
        <g fill="none" stroke={inkHex}>
          <ellipse
            cx={cx}
            cy={cy}
            rx={rxOuter}
            ry={ryOuter}
            strokeWidth={outerStroke}
          />
          {design.border === "double" && rxInner > 16 && ryInner > 16 && (
            <ellipse
              cx={cx}
              cy={cy}
              rx={rxInner}
              ry={ryInner}
              strokeWidth={innerStroke}
            />
          )}
        </g>
      );
    }

    // Rectangle
    const xOuter = VIEWBOX_PADDING + outerStroke / 2 + 2;
    const yOuter = VIEWBOX_PADDING + outerStroke / 2 + 2;
    const wOuter = w - outerStroke - 4;
    const hOuter = h - outerStroke - 4;

    return (
      <g fill="none" stroke={inkHex}>
        <rect
          x={xOuter}
          y={yOuter}
          width={wOuter}
          height={hOuter}
          rx={8}
          strokeWidth={outerStroke}
        />
        {design.border === "double" &&
          wOuter - doubleGap * 2 > 20 &&
          hOuter - doubleGap * 2 > 20 && (
            <rect
              x={xOuter + doubleGap}
              y={yOuter + doubleGap}
              width={wOuter - doubleGap * 2}
              height={hOuter - doubleGap * 2}
              rx={4}
              strokeWidth={innerStroke}
            />
          )}
      </g>
    );
  };

  const renderRoundContent = () => {
    const outerR = w / 2;
    const innerR = Math.max(25, outerR - inset);

    const topLines = design.lines.filter(
      (l) => l.text.trim() && l.roundPlacement === "top-curve"
    );
    const bottomLines = design.lines.filter(
      (l) => l.text.trim() && l.roundPlacement === "bottom-curve"
    );
    const centerLines = design.lines.filter(
      (l) => l.text.trim() && l.roundPlacement === "center"
    );

    const defs: React.ReactNode[] = [];
    const curvedNodes: React.ReactNode[] = [];

    let topConsumed = 0;
    topLines.forEach((line, idx) => {
      const baseFontSize = ptToSvgUnits(line.sizePt);
      const trimmed = line.text.trim();
      const approxArcSpan =
        trimmed.length * baseFontSize * 0.66 + trimmed.length * 0.8;
      const maxArcSpan = Math.PI * (innerR - topConsumed - baseFontSize) * 0.78;
      let fontSize = baseFontSize;
      if (fillArea) {
        const boost =
          approxArcSpan > 0
            ? Math.min(1.28, (maxArcSpan * 0.92) / approxArcSpan)
            : 1.2;
        fontSize = Number((baseFontSize * Math.max(0.82, boost)).toFixed(2));
      } else if (autoFitText && approxArcSpan > maxArcSpan && approxArcSpan > 0) {
        fontSize = Number(
          (baseFontSize * Math.max(0.55, maxArcSpan / approxArcSpan)).toFixed(2)
        );
      }
      const r = Math.max(
        20,
        innerR - topConsumed - fontSize * (fillArea ? 0.92 : 0.85) - (fillArea ? 4 : 0)
      );
      topConsumed += fontSize * 1.18;
      const pathId = `top-arc-${uid}-${idx}`;
      // Two clean semicircles clockwise from 6 o'clock -> 9 -> 12 -> 3 -> 6 so 50% is exact 12 o'clock
      const d = `M ${cx} ${cy + r} A ${r} ${r} 0 0 1 ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r}`;
      defs.push(<path key={pathId} id={pathId} d={d} />);
      curvedNodes.push(
        <text
          key={`top-text-${line.id}`}
          fill={inkHex}
          fontFamily={STAMP_FONTS[line.font].cssFamily}
          fontSize={fontSize}
          fontWeight={line.bold ? 700 : 400}
          letterSpacing="0.8"
          onClick={onSelectLine ? () => onSelectLine(line.id) : undefined}
          style={onSelectLine ? { cursor: "pointer" } : undefined}
          opacity={selectedLineId && selectedLineId !== line.id ? 0.65 : 1}
        >
          <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
            {line.text}
          </textPath>
        </text>
      );
    });

    let bottomConsumed = 0;
    bottomLines.forEach((line, idx) => {
      const baseFontSize = ptToSvgUnits(line.sizePt);
      const trimmed = line.text.trim();
      const approxArcSpan =
        trimmed.length * baseFontSize * 0.66 + trimmed.length * 0.8;
      const maxArcSpan =
        Math.PI * (innerR - bottomConsumed - baseFontSize * 0.5) * 0.78;
      let fontSize = baseFontSize;
      if (fillArea) {
        const boost =
          approxArcSpan > 0
            ? Math.min(1.24, (maxArcSpan * 0.88) / approxArcSpan)
            : 1.18;
        fontSize = Number((baseFontSize * Math.max(0.82, boost)).toFixed(2));
      } else if (autoFitText && approxArcSpan > maxArcSpan && approxArcSpan > 0) {
        fontSize = Number(
          (baseFontSize * Math.max(0.55, maxArcSpan / approxArcSpan)).toFixed(2)
        );
      }
      const r = Math.max(
        20,
        innerR - bottomConsumed - fontSize * (fillArea ? 0.34 : 0.25) - (fillArea ? 4 : 0)
      );
      bottomConsumed += fontSize * 1.18;
      const pathId = `bottom-arc-${uid}-${idx}`;
      // Two clean semicircles CCW from 12 o'clock -> 9 -> 6 -> 3 -> 12 so 50% sits upright at 6 o'clock
      const d = `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${r} ${r} 0 0 0 ${cx} ${cy - r}`;
      defs.push(<path key={pathId} id={pathId} d={d} />);
      curvedNodes.push(
        <text
          key={`bottom-text-${line.id}`}
          fill={inkHex}
          fontFamily={STAMP_FONTS[line.font].cssFamily}
          fontSize={fontSize}
          fontWeight={line.bold ? 700 : 400}
          letterSpacing="0.8"
          onClick={onSelectLine ? () => onSelectLine(line.id) : undefined}
          style={onSelectLine ? { cursor: "pointer" } : undefined}
          opacity={selectedLineId && selectedLineId !== line.id ? 0.65 : 1}
        >
          <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
            {line.text}
          </textPath>
        </text>
      );
    });

    // Real inner clearance inside the inner border ring
    const safeInnerR = Math.max(28, innerR - (fillArea ? 14 : 18));
    // Vertical space strictly between the top and bottom curved text bands
    const verticalClearR = Math.max(
      24,
      innerR - Math.max(topConsumed, bottomConsumed) - (fillArea ? 10 : 14)
    );

    const centerMetrics = centerLines.map((line) => {
      const baseSize = ptToSvgUnits(line.sizePt);
      const trimmed = line.text.trim();
      const uppercaseBoost = trimmed === trimmed.toUpperCase() ? 1.08 : 1.0;
      const fallbackW =
        trimmed.length *
        baseSize *
        (line.font === "heavy" ? 0.66 : line.font === "mono" ? 0.6 : 0.56) *
        (line.bold ? 1.05 : 1.0) *
        uppercaseBoost;
      const measuredW = Math.max(fallbackW, measureLineWidthUnits(line));
      return { baseSize, measuredW };
    });

    // Across the horizontal equator (9 o'clock -> 3 o'clock), curved text sits at top/bottom,
    // so the centre line can span the full chord width strictly inside safeInnerR!
    const estHalfH = Math.min(
      safeInnerR * 0.55,
      Math.max(22, centerLines.length * 26)
    );
    const equatorChordW =
      2 * Math.sqrt(Math.max(100, safeInnerR * safeInnerR - estHalfH * estHalfH));
    const maxCenterW = fillArea
      ? Math.max(verticalClearR * 1.72, equatorChordW * 0.92)
      : verticalClearR * 1.62;
    const maxCenterH = verticalClearR * (fillArea ? 1.48 : 1.15);

    let centerBlockBoost = 1;
    if (fillArea && centerMetrics.length > 0) {
      const widthRatios = centerMetrics
        .filter((m) => m.measuredW > 0)
        .map((m) => (maxCenterW * 0.96) / m.measuredW);
      const maxWidthBoost =
        widthRatios.length > 0 ? Math.min(...widthRatios) : 1;
      const baseTotalH = centerMetrics.reduce(
        (sum, m) => sum + m.baseSize * 1.18,
        0
      );
      const maxHeightBoost =
        baseTotalH > 0 ? (maxCenterH * 0.9) / baseTotalH : 1;
      centerBlockBoost = Math.max(
        1,
        Math.min(1.85, maxWidthBoost, maxHeightBoost)
      );
    }

    const centerFittedSizes = centerMetrics.map(({ baseSize, measuredW }) => {
      const boosted = baseSize * centerBlockBoost;
      if (!autoFitText && !fillArea) return baseSize;
      const scaledW = measuredW * centerBlockBoost;
      if (scaledW > maxCenterW && scaledW > 0) {
        const scale = Math.max(0.42, maxCenterW / scaledW);
        return Number((boosted * scale).toFixed(2));
      }
      return Number(boosted.toFixed(2));
    });

    const centerRadius = safeInnerR;
    const fittedCenterHeights = centerFittedSizes.map((fs) => fs * 1.18);
    const fittedTotalCenterH = fittedCenterHeights.reduce((sum, v) => sum + v, 0);
    let cursorY = cy - fittedTotalCenterH / 2;

    return (
      <>
        <defs>{defs}</defs>
        {curvedNodes}
        {centerLines.map((line, idx) => {
          const lh = fittedCenterHeights[idx];
          const fontSize = centerFittedSizes[idx];
          const yPos = cursorY + lh / 2;
          cursorY += lh;

          let xPos = cx;
          let anchor: "start" | "middle" | "end" = "middle";
          if (line.align === "left") {
            xPos = cx - centerRadius * 0.72;
            anchor = "start";
          } else if (line.align === "right") {
            xPos = cx + centerRadius * 0.72;
            anchor = "end";
          }

          return (
            <text
              key={line.id}
              x={xPos}
              y={yPos}
              fill={inkHex}
              fontFamily={STAMP_FONTS[line.font].cssFamily}
              fontSize={fontSize}
              fontWeight={line.bold ? 700 : 400}
              textAnchor={anchor}
              dominantBaseline="central"
              onClick={onSelectLine ? () => onSelectLine(line.id) : undefined}
              style={onSelectLine ? { cursor: "pointer" } : undefined}
              opacity={selectedLineId && selectedLineId !== line.id ? 0.65 : 1}
            >
              {line.text}
            </text>
          );
        })}
      </>
    );
  };

  const renderStraightContent = () => {
    const activeLines = design.lines.filter((l) => l.text.trim().length > 0);
    if (activeLines.length === 0) return null;

    const bounds = getTextAreaBounds(design);
    const innerPad = fillArea ? 18 : autoFitText ? 30 : 0;
    const paddedLeft = bounds.left + innerPad;
    const paddedRight = bounds.right - innerPad;
    const paddedWidth = Math.max(40, paddedRight - paddedLeft);
    const maxW =
      design.shape === "oval"
        ? paddedWidth * (fillArea ? 0.8 : 0.74)
        : paddedWidth * (fillArea ? 0.96 : 0.94);

    // Measure every line at its base font size first
    const lineMetrics = activeLines.map((line) => {
      const baseSize = ptToSvgUnits(line.sizePt);
      const trimmed = line.text.trim();
      const uppercaseBoost = trimmed === trimmed.toUpperCase() ? 1.12 : 1.0;
      const fallbackW =
        trimmed.length *
        baseSize *
        (line.font === "heavy" ? 0.7 : line.font === "mono" ? 0.64 : 0.6) *
        (line.bold ? 1.07 : 1.0) *
        uppercaseBoost;
      const measuredW = Math.max(fallbackW, measureLineWidthUnits(line));
      return { baseSize, measuredW };
    });

    // When fillArea is enabled (Home live proof), scale the whole block up cleanly
    // so text fills the stamp comfortably without ever touching the border!
    let blockBoost = 1;
    if (fillArea && lineMetrics.length > 0) {
      const widthRatios = lineMetrics
        .filter((m) => m.measuredW > 0)
        .map((m) => (maxW * 0.92) / m.measuredW);
      const maxWidthBoost =
        widthRatios.length > 0 ? Math.min(...widthRatios) : 1;
      const baseTotalH = lineMetrics.reduce(
        (sum, m) => sum + m.baseSize * 1.24,
        0
      );
      const maxAvailFillH = Math.max(36, bounds.height - 16);
      const maxHeightBoost =
        baseTotalH > 0 ? (maxAvailFillH * 0.86) / baseTotalH : 1;
      blockBoost = Math.max(
        1,
        Math.min(1.48, maxWidthBoost, maxHeightBoost)
      );
    }

    const rawFittedSizes = lineMetrics.map(({ baseSize, measuredW }) => {
      const boosted = baseSize * blockBoost;
      if (!autoFitText) return boosted;
      const scaledW = measuredW * blockBoost;
      if (scaledW > maxW && scaledW > 0) {
        const scale = Math.max(0.38, maxW / scaledW);
        return Number((boosted * scale).toFixed(2));
      }
      return Number(boosted.toFixed(2));
    });

    // Ensure vertical stack also respects inner top/bottom border clearance
    const rawTotalH = rawFittedSizes.reduce((sum, fs) => sum + fs * 1.24, 0);
    const maxAvailH = Math.max(32, bounds.height - (fillArea ? 16 : autoFitText ? 26 : 0));
    const vScale =
      autoFitText && rawTotalH > maxAvailH && rawTotalH > 0
        ? Math.max(0.5, maxAvailH / rawTotalH)
        : 1;
    const fittedFontSizes =
      vScale < 1
        ? rawFittedSizes.map((fs) => Number((fs * vScale).toFixed(2)))
        : rawFittedSizes;

    const heights = fittedFontSizes.map((fs) => fs * 1.24);
    const totalH = heights.reduce((sum, v) => sum + v, 0);
    let cursorY = cy - totalH / 2;

    return activeLines.map((line, idx) => {
      const lh = heights[idx];
      const fontSize = fittedFontSizes[idx];
      const yPos = cursorY + lh / 2;
      cursorY += lh;

      let xPos = (paddedLeft + paddedRight) / 2;
      let anchor: "start" | "middle" | "end" = "middle";

      if (line.align === "left") {
        xPos =
          design.shape === "oval"
            ? cx - (w / 2 - inset - 16 - innerPad * 0.5) * 0.75
            : paddedLeft;
        anchor = "start";
      } else if (line.align === "right") {
        xPos =
          design.shape === "oval"
            ? cx + (w / 2 - inset - 16 - innerPad * 0.5) * 0.75
            : paddedRight;
        anchor = "end";
      }

      return (
        <text
          key={line.id}
          x={xPos}
          y={yPos}
          fill={inkHex}
          fontFamily={STAMP_FONTS[line.font].cssFamily}
          fontSize={fontSize}
          fontWeight={line.bold ? 700 : 400}
          textAnchor={anchor}
          dominantBaseline="central"
          onClick={onSelectLine ? () => onSelectLine(line.id) : undefined}
          style={onSelectLine ? { cursor: "pointer" } : undefined}
          opacity={selectedLineId && selectedLineId !== line.id ? 0.65 : 1}
        >
          {line.text}
        </text>
      );
    });
  };

  const summaryText = design.lines
    .map((l) => l.text.trim())
    .filter(Boolean)
    .join(", ");

  const filterId = `rough-ink-${uid}`;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      role="img"
      aria-label={`Live stamp preview: ${design.shape}, ${design.widthMm} by ${design.heightMm} millimetres, ${INK_COLORS[design.inkColor].label} ink${summaryText ? `, text: ${summaryText}` : ""}`}
      className={`block max-w-full max-h-full select-none ${className}`}
    >
      {roughInk && (
        <defs>
          <filter
            id={filterId}
            x="-4%"
            y="-4%"
            width="108%"
            height="108%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.065"
              numOctaves="2"
              seed="7"
              result="inkNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="inkNoise"
              scale="1.6"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      )}

      <g filter={roughInk ? `url(#${filterId})` : undefined}>
        {renderBorder()}

        {/* Uploaded logo rendered strictly as a tinted image — never inline SVG HTML */}
        {logoBox && tintedLogoUrl && (
          <image
            href={tintedLogoUrl}
            x={logoBox.x}
            y={logoBox.y}
            width={logoBox.width}
            height={logoBox.height}
            preserveAspectRatio="xMidYMid meet"
          />
        )}

        {design.shape === "round" ? renderRoundContent() : renderStraightContent()}
      </g>
    </svg>
  );
}
