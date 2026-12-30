"use client";

import { RotateCw } from "lucide-react";
import { RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FloatingTextToolbar } from "@/components/editor/FloatingTextToolbar";
import { StampSvgDocument } from "@/components/editor/StampSvgDocument";
import { getFontById } from "@/lib/editor/fonts";
import { SAMPLE_PRINT_LIMITS } from "@/lib/editor/printLimits";
import {
  computeFitZoom,
  getEffectivePxPerMm,
  getRulerTickIntervals,
  getStampOriginPx,
  mmToScreenPx,
  screenPxToMm,
  stampMmToViewportPx,
  viewportPxToStampMm,
} from "@/lib/editor/scale";
import {
  CurvedTextEditorObject,
  EditorObject,
  PT_TO_MM,
  TextEditorObject,
} from "@/lib/editor/types";
import { useEditorStore } from "@/lib/editor/useEditorStore";
import { INK_COLORS } from "@/lib/stampTypes";

const RULER_SIZE = 26; // px gutter on top & left

interface SnapGuide {
  axis: "x" | "y";
  posMm: number;
  labelMm: string;
}

type HandleDir = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

interface DragState {
  kind:
    | "move"
    | "resize"
    | "rotate"
    | "marquee"
    | "pan"
    | "curve-angle"
    | "curve-radius";
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
  handle?: HandleDir;
  initialObjects: Record<
    string,
    {
      x: number;
      y: number;
      width: number;
      height: number;
      rotation: number;
      fontSizePt?: number;
      radiusMm?: number;
      startAngleDeg?: number;
    }
  >;
  marqueeStartMm?: { x: number; y: number };
  centerClientX?: number;
  centerClientY?: number;
  startPointerAngle?: number;
}

interface EditorCanvasProps {
  svgRef: RefObject<SVGSVGElement | null>;
}

export function EditorCanvas({ svgRef }: EditorCanvasProps) {
  const doc = useEditorStore((s) => s.document);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const editingTextId = useEditorStore((s) => s.editingTextId);
  const zoom = useEditorStore((s) => s.zoom);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const calibratedPxPerMm = useEditorStore((s) => s.calibratedPxPerMm);
  const gridEnabled = useEditorStore((s) => s.gridEnabled);
  const gridStepMm = useEditorStore((s) => s.gridStepMm);
  const gridSnapEnabled = useEditorStore((s) => s.gridSnapEnabled);
  const smartSnapEnabled = useEditorStore((s) => s.smartSnapEnabled);
  const bandDateText = useEditorStore((s) => s.bandDateText);
  const bandCounterText = useEditorStore((s) => s.bandCounterText);

  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);
  const selectIds = useEditorStore((s) => s.selectIds);
  const toggleSelectId = useEditorStore((s) => s.toggleSelectId);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const setEditingTextId = useEditorStore((s) => s.setEditingTextId);
  const beginBatch = useEditorStore((s) => s.beginBatch);
  const commitBatch = useEditorStore((s) => s.commitBatch);
  const discardBatch = useEditorStore((s) => s.discardBatch);
  const updateObject = useEditorStore((s) => s.updateObject);
  const updateObjectsBatch = useEditorStore((s) => s.updateObjectsBatch);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const lastClickRef = useRef<{ id: string; time: number } | null>(null);
  const inlineInputRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(
    null
  );
  const isComposingRef = useRef(false);
  const touchHoldTimerRef = useRef<number | null>(null);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const pinchStartRef = useRef<{
    dist: number;
    zoom: number;
    midX: number;
    midY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const lastFittedSizeRef = useRef<{ w: number; h: number } | null>(null);

  const [viewport, setViewport] = useState({ w: 720, h: 520 });
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const [marqueeBox, setMarqueeBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const [touchLiftedId, setTouchLiftedId] = useState<string | null>(null);
  const [liveAngleReadout, setLiveAngleReadout] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Track stage viewport dimensions cleanly and recalculate Fit on mount & layout resize
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const applySize = (wRaw: number, hRaw: number) => {
      const w = Math.max(200, Math.round(wRaw));
      const h = Math.max(200, Math.round(hRaw));
      setViewport({ w, h });
      const prev = lastFittedSizeRef.current;
      const changedSignificantly =
        !prev || Math.abs(prev.w - w) > 24 || Math.abs(prev.h - h) > 24;
      if (changedSignificantly && w > 200 && h > 200) {
        lastFittedSizeRef.current = { w, h };
        const fit = computeFitZoom(
          w - RULER_SIZE,
          h - RULER_SIZE,
          doc.widthMm,
          doc.heightMm,
          calibratedPxPerMm,
          w < 640 ? 0.78 : 0.7
        );
        setZoom(fit);
      }
    };
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      applySize(rect.width, rect.height);
    }
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          applySize(entry.contentRect.width, entry.contentRect.height);
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc.widthMm, doc.heightMm, calibratedPxPerMm, setZoom]);

  // Focus & select all text when inline editing opens
  useEffect(() => {
    if (!editingTextId) return;
    const raf = window.requestAnimationFrame(() => {
      const el = inlineInputRef.current;
      if (el) {
        el.focus();
        el.select();
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [editingTextId]);

  const innerW = Math.max(120, viewport.w - RULER_SIZE);
  const innerH = Math.max(120, viewport.h - RULER_SIZE);

  // Single shared mm-to-pixel scale for rulers, stamp, grid, handles & snap guides
  const pxPerMm = getEffectivePxPerMm(zoom, calibratedPxPerMm);
  const stampWpx = mmToScreenPx(doc.widthMm, zoom, calibratedPxPerMm);
  const stampHpx = mmToScreenPx(doc.heightMm, zoom, calibratedPxPerMm);
  const originX = getStampOriginPx(
    innerW,
    doc.widthMm,
    zoom,
    panX,
    calibratedPxPerMm
  );
  const originY = getStampOriginPx(
    innerH,
    doc.heightMm,
    zoom,
    panY,
    calibratedPxPerMm
  );

  // Compute synced top & left ruler ticks directly from originX/originY & pxPerMm
  const { majorMm, minorMm } = getRulerTickIntervals(pxPerMm);

  const topTicks = useMemo(() => {
    const minMm = Math.floor(
      viewportPxToStampMm(0, originX, zoom, calibratedPxPerMm) / minorMm
    ) * minorMm;
    const maxMm = Math.ceil(
      viewportPxToStampMm(innerW, originX, zoom, calibratedPxPerMm) / minorMm
    ) * minorMm;
    const list: { mm: number; px: number; major: boolean }[] = [];
    for (let mm = minMm; mm <= maxMm; mm += minorMm) {
      const rounded = Math.round(mm * 100) / 100;
      const px = stampMmToViewportPx(rounded, originX, zoom, calibratedPxPerMm);
      if (px >= -2 && px <= innerW + 2) {
        list.push({
          mm: rounded,
          px,
          major: Math.abs(rounded % majorMm) < 0.001,
        });
      }
    }
    return list;
  }, [originX, innerW, zoom, calibratedPxPerMm, majorMm, minorMm]);

  const leftTicks = useMemo(() => {
    const minMm = Math.floor(
      viewportPxToStampMm(0, originY, zoom, calibratedPxPerMm) / minorMm
    ) * minorMm;
    const maxMm = Math.ceil(
      viewportPxToStampMm(innerH, originY, zoom, calibratedPxPerMm) / minorMm
    ) * minorMm;
    const list: { mm: number; px: number; major: boolean }[] = [];
    for (let mm = minMm; mm <= maxMm; mm += minorMm) {
      const rounded = Math.round(mm * 100) / 100;
      const px = stampMmToViewportPx(rounded, originY, zoom, calibratedPxPerMm);
      if (px >= -2 && px <= innerH + 2) {
        list.push({
          mm: rounded,
          px,
          major: Math.abs(rounded % majorMm) < 0.001,
        });
      }
    }
    return list;
  }, [originY, innerH, zoom, calibratedPxPerMm, majorMm, minorMm]);

  // Selected objects & combined selection bounding box in mm
  const selectedObjects = useMemo(
    () =>
      doc.objects.filter(
        (o) => selectedIds.includes(o.id) && !o.hidden && o.type !== "border"
      ),
    [doc.objects, selectedIds]
  );

  const selectionBoxMm = useMemo(() => {
    if (selectedObjects.length === 0) return null;
    const minX = Math.min(...selectedObjects.map((o) => o.x));
    const minY = Math.min(...selectedObjects.map((o) => o.y));
    const maxX = Math.max(...selectedObjects.map((o) => o.x + o.width));
    const maxY = Math.max(...selectedObjects.map((o) => o.y + o.height));
    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }, [selectedObjects]);

  const singleSelected =
    selectedObjects.length === 1 ? selectedObjects[0] : null;

  const editingObject = useMemo(() => {
    if (!editingTextId) return null;
    const found = doc.objects.find((o) => o.id === editingTextId);
    if (found && (found.type === "text" || found.type === "curved-text")) {
      return found;
    }
    return null;
  }, [doc.objects, editingTextId]);

  const snapMoveDelta = useCallback(
    (
      baseX: number,
      baseY: number,
      w: number,
      h: number,
      excludeIds: Set<string>
    ): { x: number; y: number; activeGuides: SnapGuide[] } => {
      let x = baseX;
      let y = baseY;
      const activeGuides: SnapGuide[] = [];

      if (gridSnapEnabled && gridStepMm > 0) {
        x = Math.round(x / gridStepMm) * gridStepMm;
        y = Math.round(y / gridStepMm) * gridStepMm;
      }

      if (smartSnapEnabled) {
        const tol = 0.7; // mm snap radius
        const m = SAMPLE_PRINT_LIMITS.safeMarginMm;
        const candX: { target: number; label: string }[] = [
          { target: 0, label: "0 mm" },
          { target: m, label: `${m} mm` },
          { target: doc.widthMm / 2, label: `${(doc.widthMm / 2).toFixed(1)} mm` },
          { target: doc.widthMm - m, label: `${(doc.widthMm - m).toFixed(1)} mm` },
          { target: doc.widthMm, label: `${doc.widthMm} mm` },
        ];
        const candY: { target: number; label: string }[] = [
          { target: 0, label: "0 mm" },
          { target: m, label: `${m} mm` },
          { target: doc.heightMm / 2, label: `${(doc.heightMm / 2).toFixed(1)} mm` },
          { target: doc.heightMm - m, label: `${(doc.heightMm - m).toFixed(1)} mm` },
          { target: doc.heightMm, label: `${doc.heightMm} mm` },
        ];

        for (const other of doc.objects) {
          if (excludeIds.has(other.id) || other.hidden || other.type === "border")
            continue;
          candX.push(
            { target: other.x, label: `${other.x.toFixed(1)} mm` },
            { target: other.x + other.width / 2, label: `${(other.x + other.width / 2).toFixed(1)} mm` },
            { target: other.x + other.width, label: `${(other.x + other.width).toFixed(1)} mm` }
          );
          candY.push(
            { target: other.y, label: `${other.y.toFixed(1)} mm` },
            { target: other.y + other.height / 2, label: `${(other.y + other.height / 2).toFixed(1)} mm` },
            { target: other.y + other.height, label: `${(other.y + other.height).toFixed(1)} mm` }
          );
        }

        // Check left, center, right of moving box against candidates
        for (const c of candX) {
          if (Math.abs(x - c.target) < tol) {
            x = c.target;
            activeGuides.push({ axis: "x", posMm: c.target, labelMm: c.label });
            break;
          }
          if (Math.abs(x + w / 2 - c.target) < tol) {
            x = c.target - w / 2;
            activeGuides.push({ axis: "x", posMm: c.target, labelMm: c.label });
            break;
          }
          if (Math.abs(x + w - c.target) < tol) {
            x = c.target - w;
            activeGuides.push({ axis: "x", posMm: c.target, labelMm: c.label });
            break;
          }
        }

        for (const c of candY) {
          if (Math.abs(y - c.target) < tol) {
            y = c.target;
            activeGuides.push({ axis: "y", posMm: c.target, labelMm: c.label });
            break;
          }
          if (Math.abs(y + h / 2 - c.target) < tol) {
            y = c.target - h / 2;
            activeGuides.push({ axis: "y", posMm: c.target, labelMm: c.label });
            break;
          }
          if (Math.abs(y + h - c.target) < tol) {
            y = c.target - h;
            activeGuides.push({ axis: "y", posMm: c.target, labelMm: c.label });
            break;
          }
        }
      }

      return {
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        activeGuides,
      };
    },
    [doc.objects, doc.widthMm, doc.heightMm, gridSnapEnabled, gridStepMm, smartSnapEnabled]
  );

  const enterInlineTextEdit = useCallback(
    (obj: EditorObject) => {
      if (obj.locked) return;
      if (obj.type !== "text" && obj.type !== "curved-text") return;
      dragRef.current = null;
      setIsDragging(false);
      selectIds([obj.id]);
      beginBatch();
      setEditingTextId(obj.id);
    },
    [selectIds, beginBatch, setEditingTextId]
  );

  // Start dragging an object directly on the stamp SVG (or open inline editor on double-click)
  const handleObjectPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    obj: EditorObject
  ) => {
    if (obj.type === "border" || obj.locked) return;
    e.stopPropagation();

    const now = Date.now();
    const isDoubleTap =
      e.detail >= 2 ||
      (lastClickRef.current !== null &&
        lastClickRef.current.id === obj.id &&
        now - lastClickRef.current.time < 380);
    lastClickRef.current = { id: obj.id, time: now };

    if (isDoubleTap && (obj.type === "text" || obj.type === "curved-text")) {
      lastClickRef.current = null;
      enterInlineTextEdit(obj);
      return;
    }

    let nextSelected: string[];
    if (e.shiftKey) {
      toggleSelectId(obj.id);
      return;
    } else if (selectedIds.includes(obj.id)) {
      nextSelected = selectedIds;
    } else {
      selectIds([obj.id]);
      nextSelected = useEditorStore.getState().selectedIds;
    }

    const targets = useEditorStore
      .getState()
      .document.objects.filter(
        (o) => nextSelected.includes(o.id) && !o.locked && o.type !== "border"
      );
    if (targets.length === 0) return;

    const initialObjects: DragState["initialObjects"] = {};
    targets.forEach((t) => {
      initialObjects[t.id] = {
        x: t.x,
        y: t.y,
        width: t.width,
        height: t.height,
        rotation: t.rotation,
        ...(t.type === "text" ? { fontSizePt: t.fontSizePt } : {}),
        ...(t.type === "curved-text"
          ? {
              fontSizePt: t.fontSizePt,
              radiusMm: t.radiusMm,
              startAngleDeg: t.startAngleDeg,
            }
          : {}),
      };
    });

    beginBatch();
    // Do NOT capture pointer on first click so native dblclick still fires reliably;
    // pointer capture is claimed once pointer actually moves > 3px in handleStagePointerMove.

    if (e.pointerType === "touch") {
      if (touchHoldTimerRef.current) window.clearTimeout(touchHoldTimerRef.current);
      touchHoldTimerRef.current = window.setTimeout(() => {
        setTouchLiftedId(obj.id);
      }, 150);
    }

    dragRef.current = {
      kind: obj.type === "curved-text" ? "curve-angle" : "move",
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: panX,
      startPanY: panY,
      initialObjects,
    };
  };

  // Start resize / rotate / curved-radius handles
  const startHandleDrag = useCallback(
    (
      e: React.PointerEvent,
      kind: "resize" | "rotate" | "curve-radius",
      handle?: HandleDir
    ) => {
      e.stopPropagation();
      if (!singleSelected || singleSelected.locked) return;
      beginBatch();
      setIsDragging(true);
      stageRef.current?.setPointerCapture(e.pointerId);

      const rect = stageRef.current?.getBoundingClientRect();
      const cxClient = rect
        ? rect.left +
          RULER_SIZE +
          stampMmToViewportPx(
            singleSelected.x + singleSelected.width / 2,
            originX,
            zoom,
            calibratedPxPerMm
          )
        : e.clientX;
      const cyClient = rect
        ? rect.top +
          RULER_SIZE +
          stampMmToViewportPx(
            singleSelected.y + singleSelected.height / 2,
            originY,
            zoom,
            calibratedPxPerMm
          )
        : e.clientY;

      dragRef.current = {
        kind,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: panX,
        startPanY: panY,
        handle,
        centerClientX: cxClient,
        centerClientY: cyClient,
        startPointerAngle:
          (Math.atan2(e.clientY - cyClient, e.clientX - cxClient) * 180) /
          Math.PI,
        initialObjects: {
          [singleSelected.id]: {
            x: singleSelected.x,
            y: singleSelected.y,
            width: singleSelected.width,
            height: singleSelected.height,
            rotation: singleSelected.rotation,
            ...(singleSelected.type === "text"
              ? { fontSizePt: singleSelected.fontSizePt }
              : {}),
            ...(singleSelected.type === "curved-text"
              ? {
                  fontSizePt: singleSelected.fontSizePt,
                  radiusMm: singleSelected.radiusMm,
                  startAngleDeg: singleSelected.startAngleDeg,
                }
              : {}),
          },
        },
      };
    },
    [singleSelected, beginBatch, originX, originY, zoom, calibratedPxPerMm, panX, panY]
  );

  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const dir = e.currentTarget.dataset.dir as HandleDir | undefined;
      if (dir) startHandleDrag(e, "resize", dir);
    },
    [startHandleDrag]
  );

  // Stage background pointer down (marquee box-select or middle/space pan or 2-finger pinch)
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchesRef.current.size === 2) {
        // Two-finger pinch-zoom & pan!
        dragRef.current = null;
        const pts = Array.from(activeTouchesRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartRef.current = {
          dist: Math.max(10, dist),
          zoom,
          midX: (pts[0].x + pts[1].x) / 2,
          midY: (pts[0].y + pts[1].y) / 2,
          panX,
          panY,
        };
        return;
      }
    }

    if (e.button === 1 || e.altKey) {
      stageRef.current?.setPointerCapture(e.pointerId);
      dragRef.current = {
        kind: "pan",
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: panX,
        startPanY: panY,
        initialObjects: {},
      };
      return;
    }

    if (editingTextId) {
      commitBatch();
      setEditingTextId(null);
      return;
    }

    clearSelection();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const vx = e.clientX - rect.left - RULER_SIZE;
    const vy = e.clientY - rect.top - RULER_SIZE;
    const startMmX = viewportPxToStampMm(vx, originX, zoom, calibratedPxPerMm);
    const startMmY = viewportPxToStampMm(vy, originY, zoom, calibratedPxPerMm);

    stageRef.current?.setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: "marquee",
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: panX,
      startPanY: panY,
      initialObjects: {},
      marqueeStartMm: { x: startMmX, y: startMmY },
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" && activeTouchesRef.current.has(e.pointerId)) {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchesRef.current.size === 2 && pinchStartRef.current) {
        const pts = Array.from(activeTouchesRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const scale = dist / pinchStartRef.current.dist;
        setZoom(Math.round(pinchStartRef.current.zoom * scale));
        setPan(
          pinchStartRef.current.panX + (midX - pinchStartRef.current.midX),
          pinchStartRef.current.panY + (midY - pinchStartRef.current.midY)
        );
        return;
      }
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dxPx = e.clientX - drag.startClientX;
    const dyPx = e.clientY - drag.startClientY;

    // Require tiny movement threshold before claiming move drag so double-clicks stay crisp
    if (
      (drag.kind === "move" || drag.kind === "curve-angle") &&
      !isDragging &&
      Math.hypot(dxPx, dyPx) < 3
    ) {
      return;
    }
    if (!isDragging) {
      setIsDragging(true);
      if (!stageRef.current?.hasPointerCapture(e.pointerId)) {
        try {
          stageRef.current?.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    }

    const dxMm = screenPxToMm(dxPx, zoom, calibratedPxPerMm);
    const dyMm = screenPxToMm(dyPx, zoom, calibratedPxPerMm);

    if (drag.kind === "pan") {
      setPan(drag.startPanX + dxPx, drag.startPanY + dyPx);
      return;
    }

    if (drag.kind === "marquee" && drag.marqueeStartMm) {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const vx = e.clientX - rect.left - RULER_SIZE;
      const vy = e.clientY - rect.top - RULER_SIZE;
      const curMmX = viewportPxToStampMm(vx, originX, zoom, calibratedPxPerMm);
      const curMmY = viewportPxToStampMm(vy, originY, zoom, calibratedPxPerMm);
      const bx = Math.min(drag.marqueeStartMm.x, curMmX);
      const by = Math.min(drag.marqueeStartMm.y, curMmY);
      const bw = Math.abs(curMmX - drag.marqueeStartMm.x);
      const bh = Math.abs(curMmY - drag.marqueeStartMm.y);
      setMarqueeBox({ x: bx, y: by, w: bw, h: bh });
      return;
    }

    if (drag.kind === "move") {
      const ids = Object.keys(drag.initialObjects);
      const exclude = new Set(ids);
      const firstInit = drag.initialObjects[ids[0]];
      const minX = Math.min(...ids.map((id) => drag.initialObjects[id].x));
      const minY = Math.min(...ids.map((id) => drag.initialObjects[id].y));
      const maxX = Math.max(
        ...ids.map((id) => drag.initialObjects[id].x + drag.initialObjects[id].width)
      );
      const maxY = Math.max(
        ...ids.map((id) => drag.initialObjects[id].y + drag.initialObjects[id].height)
      );

      const snapped = snapMoveDelta(
        minX + dxMm,
        minY + dyMm,
        maxX - minX,
        maxY - minY,
        exclude
      );
      const finalDx = snapped.x - minX;
      const finalDy = snapped.y - minY;
      setGuides(snapped.activeGuides);

      if (firstInit) {
        updateObjectsBatch(
          ids.map((id) => ({
            id,
            patch: {
              x: Number((drag.initialObjects[id].x + finalDx).toFixed(2)),
              y: Number((drag.initialObjects[id].y + finalDy).toFixed(2)),
            },
          }))
        );
      }
      return;
    }

    if (drag.kind === "curve-angle") {
      const id = Object.keys(drag.initialObjects)[0];
      const init = drag.initialObjects[id];
      const deltaDeg = dxPx * 0.45;
      let nextAngle = Math.round((init.startAngleDeg ?? 0) + deltaDeg);
      if (Math.abs(nextAngle) < 4) nextAngle = 0;
      setLiveAngleReadout(nextAngle);
      updateObject(id, { startAngleDeg: nextAngle }, false);
      return;
    }

    if (drag.kind === "curve-radius") {
      const id = Object.keys(drag.initialObjects)[0];
      const init = drag.initialObjects[id];
      const baseR = init.radiusMm ?? 14;
      const nextR = Math.max(
        5,
        Math.min(doc.widthMm / 2 - 1, Number((baseR - dyMm).toFixed(2)))
      );
      updateObject(
        id,
        {
          radiusMm: nextR,
          x: Number((doc.widthMm / 2 - nextR).toFixed(2)),
          y: Number((doc.heightMm / 2 - nextR).toFixed(2)),
          width: Number((nextR * 2).toFixed(2)),
          height: Number((nextR * 2).toFixed(2)),
        },
        false
      );
      return;
    }

    if (drag.kind === "rotate" && drag.centerClientX !== undefined && drag.centerClientY !== undefined) {
      const id = Object.keys(drag.initialObjects)[0];
      const init = drag.initialObjects[id];
      const curAngle =
        (Math.atan2(e.clientY - drag.centerClientY, e.clientX - drag.centerClientX) *
          180) /
        Math.PI;
      let raw = init.rotation + (curAngle - (drag.startPointerAngle ?? 0));
      // Snap cleanly every 15 degrees (hold Alt for free 1-degree rotation)
      if (!e.altKey) {
        raw = Math.round(raw / 15) * 15;
      } else {
        raw = Math.round(raw);
      }
      const norm = ((raw % 360) + 360) % 360;
      const signed = norm > 180 ? norm - 360 : norm;
      setLiveAngleReadout(signed);
      updateObject(id, { rotation: signed }, false);
      return;
    }

    if (drag.kind === "resize" && drag.handle) {
      const id = Object.keys(drag.initialObjects)[0];
      const init = drag.initialObjects[id];
      const targetObj = doc.objects.find((o) => o.id === id);
      const h = drag.handle;
      const isCorner = h === "nw" || h === "ne" || h === "sw" || h === "se";
      let x = init.x;
      let y = init.y;
      let width = init.width;
      let height = init.height;

      if (h.includes("e")) width = Math.max(2.5, init.width + dxMm);
      if (h.includes("s")) height = Math.max(2.5, init.height + dyMm);
      if (h.includes("w")) {
        const nextW = Math.max(2.5, init.width - dxMm);
        x = init.x + (init.width - nextW);
        width = nextW;
      }
      if (h.includes("n")) {
        const nextH = Math.max(2.5, init.height - dyMm);
        y = init.y + (init.height - nextH);
        height = nextH;
      }

      // Corner handles on text ALWAYS scale fontSizePt proportionally; Shift keeps proportions on any object
      if (
        isCorner &&
        targetObj?.type === "text" &&
        init.fontSizePt &&
        init.width > 0 &&
        init.height > 0
      ) {
        const scaleW = width / init.width;
        const scaleH = height / init.height;
        const scale = Math.max(
          0.25,
          Math.min(
            6,
            Math.abs(scaleW - 1) >= Math.abs(scaleH - 1) ? scaleW : scaleH
          )
        );
        const nextW = Math.max(2.5, init.width * scale);
        const nextH = Math.max(2.5, init.height * scale);
        x = h.includes("w") ? init.x + init.width - nextW : init.x;
        y = h.includes("n") ? init.y + init.height - nextH : init.y;
        const nextPt = Math.max(
          4,
          Math.min(72, Number((init.fontSizePt * scale).toFixed(1)))
        );
        updateObject(
          id,
          {
            x: Number(x.toFixed(2)),
            y: Number(y.toFixed(2)),
            width: Number(nextW.toFixed(2)),
            height: Number(nextH.toFixed(2)),
            fontSizePt: nextPt,
          },
          false
        );
        return;
      }

      if (e.shiftKey && init.width > 0 && init.height > 0) {
        const aspect = init.width / init.height;
        if (Math.abs(dxMm) >= Math.abs(dyMm)) {
          height = Math.max(2.5, width / aspect);
        } else {
          width = Math.max(2.5, height * aspect);
        }
      }

      updateObject(
        id,
        {
          x: Number(x.toFixed(2)),
          y: Number(y.toFixed(2)),
          width: Number(width.toFixed(2)),
          height: Number(height.toFixed(2)),
        },
        false
      );
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") {
      activeTouchesRef.current.delete(e.pointerId);
      if (activeTouchesRef.current.size < 2) {
        pinchStartRef.current = null;
      }
      if (touchHoldTimerRef.current) {
        window.clearTimeout(touchHoldTimerRef.current);
        touchHoldTimerRef.current = null;
      }
      setTouchLiftedId(null);
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (drag.kind === "marquee" && marqueeBox && marqueeBox.w > 0.5 && marqueeBox.h > 0.5) {
      const hitIds = doc.objects
        .filter((o) => {
          if (o.hidden || o.locked || o.type === "border") return false;
          return (
            o.x < marqueeBox.x + marqueeBox.w &&
            o.x + o.width > marqueeBox.x &&
            o.y < marqueeBox.y + marqueeBox.h &&
            o.y + o.height > marqueeBox.y
          );
        })
        .map((o) => o.id);
      selectIds(hitIds);
    }

    if (
      drag.kind === "move" ||
      drag.kind === "resize" ||
      drag.kind === "rotate" ||
      drag.kind === "curve-angle" ||
      drag.kind === "curve-radius"
    ) {
      commitBatch();
    }

    dragRef.current = null;
    setIsDragging(false);
    setGuides([]);
    setMarqueeBox(null);
    setLiveAngleReadout(null);
    if (stageRef.current?.hasPointerCapture(e.pointerId)) {
      stageRef.current.releasePointerCapture(e.pointerId);
    }
  };

  // Ctrl+wheel zoom on desktop
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 15 : -15;
      setZoom(zoom + delta);
    }
  };

  const handleDoubleClickObject = (obj: EditorObject) => {
    enterInlineTextEdit(obj);
  };

  // Compute screen coordinates for selection overlay box
  const selOverlayPx = useMemo(() => {
    if (!selectionBoxMm) return null;
    return {
      left: stampMmToViewportPx(selectionBoxMm.x, originX, zoom, calibratedPxPerMm),
      top: stampMmToViewportPx(selectionBoxMm.y, originY, zoom, calibratedPxPerMm),
      width: mmToScreenPx(selectionBoxMm.width, zoom, calibratedPxPerMm),
      height: mmToScreenPx(selectionBoxMm.height, zoom, calibratedPxPerMm),
    };
  }, [selectionBoxMm, originX, originY, zoom, calibratedPxPerMm]);

  const resizeHandles: { dir: HandleDir; left: string; top: string; cursor: string }[] = [
    { dir: "nw", left: "0%", top: "0%", cursor: "nwse-resize" },
    { dir: "n", left: "50%", top: "0%", cursor: "ns-resize" },
    { dir: "ne", left: "100%", top: "0%", cursor: "nesw-resize" },
    { dir: "e", left: "100%", top: "50%", cursor: "ew-resize" },
    { dir: "se", left: "100%", top: "100%", cursor: "nwse-resize" },
    { dir: "s", left: "50%", top: "100%", cursor: "ns-resize" },
    { dir: "sw", left: "0%", top: "100%", cursor: "nesw-resize" },
    { dir: "w", left: "0%", top: "50%", cursor: "ew-resize" },
  ];

  const isSingleText =
    singleSelected &&
    (singleSelected.type === "text" || singleSelected.type === "curved-text");

  return (
    <div
      ref={stageRef}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onWheel={handleWheel}
      className="relative h-full min-h-[320px] w-full flex-1 touch-none overflow-hidden bg-[#ebe9e3] select-none"
      data-testid="editor-canvas-stage"
    >
      {/* Top-Left Ruler Origin Corner ("mm") */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 z-30 flex items-center justify-center border-r border-b border-line-strong bg-[#f7f5f0] font-mono text-[9px] font-bold text-ink-muted"
        style={{ width: RULER_SIZE, height: RULER_SIZE }}
      >
        mm
      </div>

      {/* TOP MILLIMETRE RULER (100% mathematically synced to originX & pxPerMm) */}
      <div
        aria-hidden="true"
        data-testid="top-ruler"
        className="pointer-events-none absolute top-0 right-0 z-20 overflow-hidden border-b border-line-strong bg-[#f7f5f0]"
        style={{ left: RULER_SIZE, height: RULER_SIZE }}
      >
        {topTicks.map((t) => (
          <div
            key={`tx-${t.mm}`}
            className="absolute top-0 bottom-0"
            style={{ left: `${t.px}px` }}
          >
            <span
              className={`absolute bottom-0 block w-px ${
                t.mm === 0 || t.mm === doc.widthMm
                  ? "h-3.5 bg-violet"
                  : t.major
                    ? "h-2.5 bg-ink/70"
                    : "h-1.5 bg-ink/35"
              }`}
            />
            {t.major && (
              <span
                className={`absolute top-0.5 left-1 font-mono text-[9px] leading-none ${
                  t.mm === 0 || t.mm === doc.widthMm
                    ? "font-bold text-violet"
                    : "text-ink-muted"
                }`}
              >
                {t.mm}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* LEFT MILLIMETRE RULER (100% mathematically synced to originY & pxPerMm) */}
      <div
        aria-hidden="true"
        data-testid="left-ruler"
        className="pointer-events-none absolute bottom-0 left-0 z-20 overflow-hidden border-r border-line-strong bg-[#f7f5f0]"
        style={{ top: RULER_SIZE, width: RULER_SIZE }}
      >
        {leftTicks.map((t) => (
          <div
            key={`ty-${t.mm}`}
            className="absolute right-0"
            style={{ top: `${t.px}px` }}
          >
            <span
              className={`block h-px ${
                t.mm === 0 || t.mm === doc.heightMm
                  ? "w-4 bg-violet"
                  : t.major
                    ? "w-3 bg-ink/70"
                    : "w-1.5 bg-ink/35"
              }`}
            />
            {t.major && (
              <span
                className={`absolute top-0.5 right-3 origin-top-right -rotate-90 font-mono text-[9px] leading-none ${
                  t.mm === 0 || t.mm === doc.heightMm
                    ? "font-bold text-violet"
                    : "text-ink-muted"
                }`}
              >
                {t.mm}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* CANVAS VIEWPORT AREA (inset by RULER_SIZE on top & left) */}
      <div
        className="absolute right-0 bottom-0 overflow-hidden"
        style={{ top: RULER_SIZE, left: RULER_SIZE }}
      >
        {/* Physical Stamp Artboard positioned at exact (originX, originY) with exact (stampWpx, stampHpx) */}
        <div
          data-testid="stamp-artboard"
          data-width-mm={doc.widthMm}
          data-height-mm={doc.heightMm}
          style={{
            left: `${originX}px`,
            top: `${originY}px`,
            width: `${stampWpx}px`,
            height: `${stampHpx}px`,
            borderRadius:
              doc.shape === "round" || doc.shape === "oval"
                ? "9999px"
                : `${mmToScreenPx(doc.cornerRadiusMm, zoom, calibratedPxPerMm)}px`,
          }}
          className="absolute bg-[#fffdf9] shadow-[0_14px_40px_-14px_rgba(20,20,26,0.28)] ring-1 ring-ink/12"
        >
          {/* Optional mm grid aligned to stamp 0,0 */}
          {gridEnabled && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(43,69,148,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(43,69,148,0.12) 1px, transparent 1px)",
                backgroundSize: `${mmToScreenPx(gridStepMm, zoom, calibratedPxPerMm)}px ${mmToScreenPx(gridStepMm, zoom, calibratedPxPerMm)}px`,
                borderRadius: "inherit",
              }}
            />
          )}

          {/* Subtle safe-margin guide inside the artboard */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute border border-dashed border-violet/25"
            style={{
              inset: `${mmToScreenPx(SAMPLE_PRINT_LIMITS.safeMarginMm, zoom, calibratedPxPerMm)}px`,
              borderRadius:
                doc.shape === "round" || doc.shape === "oval"
                  ? "9999px"
                  : `${Math.max(0, mmToScreenPx(doc.cornerRadiusMm - 0.5, zoom, calibratedPxPerMm))}px`,
            }}
          />

          {/* Sharp SVG Renderer at exact pixel width/height matching ruler */}
          <StampSvgDocument
            doc={doc}
            svgRef={svgRef}
            widthPx={stampWpx}
            heightPx={stampHpx}
            roughInk={false}
            showCutGuide={false}
            showEditorGuides={true}
            loadExactExportFonts={true}
            bandTextOverride={
              doc.stampType === "date-stamp"
                ? bandDateText
                : doc.stampType === "numbering-stamp"
                  ? bandCounterText
                  : undefined
            }
            onObjectPointerDown={handleObjectPointerDown}
            onObjectDoubleClick={handleDoubleClickObject}
            editingTextId={editingTextId}
          />
        </div>

        {/* Smart Snap Guides with live mm labels */}
        {guides.map((g, i) =>
          g.axis === "x" ? (
            <div
              key={`gx-${i}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 z-20 w-px bg-violet"
              style={{
                left: `${stampMmToViewportPx(g.posMm, originX, zoom, calibratedPxPerMm)}px`,
              }}
            >
              <span className="absolute top-2 left-1.5 rounded bg-violet px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                {g.labelMm}
              </span>
            </div>
          ) : (
            <div
              key={`gy-${i}`}
              aria-hidden="true"
              className="pointer-events-none absolute right-0 left-0 z-20 h-px bg-violet"
              style={{
                top: `${stampMmToViewportPx(g.posMm, originY, zoom, calibratedPxPerMm)}px`,
              }}
            >
              <span className="absolute top-1 left-2 rounded bg-violet px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                {g.labelMm}
              </span>
            </div>
          )
        )}

        {/* Marquee Box-Select Rectangle */}
        {marqueeBox && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-30 border border-violet bg-violet/12"
            style={{
              left: `${stampMmToViewportPx(marqueeBox.x, originX, zoom, calibratedPxPerMm)}px`,
              top: `${stampMmToViewportPx(marqueeBox.y, originY, zoom, calibratedPxPerMm)}px`,
              width: `${mmToScreenPx(marqueeBox.w, zoom, calibratedPxPerMm)}px`,
              height: `${mmToScreenPx(marqueeBox.h, zoom, calibratedPxPerMm)}px`,
            }}
          />
        )}

        {/* Selection Bounding Box + 8 Resize Handles + Rotate Handle + Curved Text Radius Handle */}
        {selOverlayPx && !editingTextId && (
          <div
            style={{
              left: `${selOverlayPx.left}px`,
              top: `${selOverlayPx.top}px`,
              width: `${Math.max(12, selOverlayPx.width)}px`,
              height: `${Math.max(12, selOverlayPx.height)}px`,
              transform: singleSelected?.rotation
                ? `rotate(${singleSelected.rotation}deg)`
                : undefined,
            }}
            className={`pointer-events-none absolute z-20 border-[1.5px] border-violet transition-shadow ${
              touchLiftedId && selectedIds.includes(touchLiftedId)
                ? "scale-[1.03] shadow-xl"
                : ""
            }`}
          >
            {/* Rotate handle above selection */}
            {singleSelected &&
              !singleSelected.locked &&
              singleSelected.type !== "curved-text" && (
                <div className="pointer-events-auto absolute -top-9 left-1/2 flex -translate-x-1/2 flex-col items-center">
                  <button
                    type="button"
                    aria-label="Rotate object (snaps every 15 degrees)"
                    title="Drag to rotate (snaps 15°, hold Alt for free)"
                    onPointerDown={(e) => startHandleDrag(e, "rotate")}
                    className="flex h-7 w-7 cursor-grab items-center justify-center rounded-full border border-violet bg-sheet text-violet shadow-sm hover:bg-violet hover:text-white active:cursor-grabbing"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <span className="h-2 w-px bg-violet" />
                </div>
              )}

            {/* Curved text direct radius & arc handles */}
            {singleSelected?.type === "curved-text" && !singleSelected.locked && (
              <div className="pointer-events-auto absolute -top-8 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Drag vertically to change curve radius"
                  title="Drag up/down to adjust curve radius"
                  onPointerDown={(e) => startHandleDrag(e, "curve-radius")}
                  className="cursor-ns-resize rounded-full border border-violet bg-sheet px-2 py-0.5 font-mono text-[9px] font-bold text-violet shadow-sm hover:bg-violet hover:text-white"
                >
                  R {singleSelected.radiusMm.toFixed(1)}mm
                </button>
              </div>
            )}

            {/* 8 Resize handles (larger touch-friendly hit zones) */}
            {singleSelected &&
              !singleSelected.locked &&
              singleSelected.type !== "curved-text" &&
              resizeHandles.map((h) => (
                <button
                  key={h.dir}
                  type="button"
                  data-dir={h.dir}
                  aria-label={`Resize ${h.dir}`}
                  onPointerDown={handleResizePointerDown}
                  style={{
                    left: h.left,
                    top: h.top,
                    cursor: h.cursor,
                  }}
                  className="pointer-events-auto absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center sm:h-4 sm:w-4"
                >
                  <span className="h-3 w-3 rounded-[2px] border-[1.5px] border-violet bg-sheet shadow-xs sm:h-2.5 sm:w-2.5" />
                </button>
              ))}

            {/* Live angle badge while rotating or curving */}
            {liveAngleReadout !== null && (
              <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                {liveAngleReadout}°
              </span>
            )}
          </div>
        )}

        {/* Floating Quick Text Formatting Toolbar positioned OUTSIDE stamp boundary */}
        {isSingleText && selOverlayPx && !editingTextId && (
          <FloatingTextToolbar
            obj={singleSelected as TextEditorObject | CurvedTextEditorObject}
            stampRectPx={{
              left: originX,
              top: originY,
              width: stampWpx,
              height: stampHpx,
            }}
            viewportW={innerW}
            viewportH={innerH}
            isDragging={isDragging}
          />
        )}

        {/* Direct Double-Click Inline Text Editor (matches exact font, size, position, rotation; supports Hindi IME & curved text; 1 edit = 1 undo step) */}
        {editingObject && (() => {
          const font = getFontById(editingObject.fontId);
          const inkHex = INK_COLORS[doc.inkColor].hex;
          const screenFontPx = Math.max(
            12,
            editingObject.fontSizePt * PT_TO_MM * pxPerMm
          );

          const saveEdit = () => {
            commitBatch();
            setEditingTextId(null);
          };
          const cancelEdit = () => {
            discardBatch();
            setEditingTextId(null);
          };

          if (editingObject.type === "curved-text") {
            const isTop = editingObject.flip
              ? editingObject.placement !== "top"
              : editingObject.placement === "top";
            const cxMm = editingObject.x + editingObject.width / 2;
            const cyMm = editingObject.y + editingObject.height / 2;
            const apexY = isTop
              ? cyMm - editingObject.radiusMm
              : cyMm + editingObject.radiusMm;
            const leftPx = stampMmToViewportPx(cxMm, originX, zoom, calibratedPxPerMm);
            const topPx = stampMmToViewportPx(apexY, originY, zoom, calibratedPxPerMm);
            const boxW = Math.max(180, Math.min(innerW - 24, mmToScreenPx(editingObject.radiusMm * 1.9, zoom, calibratedPxPerMm)));

            return (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  left: `${Math.max(boxW / 2 + 8, Math.min(innerW - boxW / 2 - 8, leftPx))}px`,
                  top: `${Math.max(12, Math.min(innerH - 52, topPx - 20))}px`,
                  width: `${boxW}px`,
                }}
                className="absolute z-40 -translate-x-1/2"
              >
                <input
                  ref={(el) => {
                    inlineInputRef.current = el;
                  }}
                  data-testid="inline-text-editor"
                  type="text"
                  autoFocus
                  aria-label={`Edit ${editingObject.name}`}
                  value={editingObject.text}
                  onCompositionStart={() => {
                    isComposingRef.current = true;
                  }}
                  onCompositionEnd={() => {
                    isComposingRef.current = false;
                  }}
                  onChange={(e) =>
                    updateObject(
                      editingObject.id,
                      {
                        text: e.target.value,
                        name: `${editingObject.placement === "top" ? "Top" : "Bottom"} arc · ${e.target.value.slice(0, 14) || "Curved"}`,
                      },
                      false
                    )
                  }
                  onKeyDown={(e) => {
                    if (isComposingRef.current) return;
                    if (e.key === "Enter") {
                      e.preventDefault();
                      saveEdit();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      cancelEdit();
                    }
                  }}
                  onBlur={saveEdit}
                  style={{
                    fontFamily: font.cssFamily,
                    fontSize: `${Math.min(28, screenFontPx)}px`,
                    fontWeight: editingObject.fontWeight,
                    fontStyle:
                      editingObject.italic && font.hasItalic
                        ? "italic"
                        : "normal",
                    color: inkHex,
                  }}
                  className="w-full rounded border-2 border-violet bg-sheet/95 px-2 py-1 text-center shadow-lg focus:outline-none"
                />
              </div>
            );
          }

          const leftPx = stampMmToViewportPx(editingObject.x, originX, zoom, calibratedPxPerMm);
          const topPx = stampMmToViewportPx(editingObject.y, originY, zoom, calibratedPxPerMm);
          const wPx = Math.max(80, mmToScreenPx(editingObject.width, zoom, calibratedPxPerMm));
          const hPx = Math.max(
            screenFontPx * 1.4,
            mmToScreenPx(editingObject.height, zoom, calibratedPxPerMm)
          );

          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                left: `${leftPx}px`,
                top: `${topPx}px`,
                width: `${wPx}px`,
                minHeight: `${hPx}px`,
                transform: editingObject.rotation
                  ? `rotate(${editingObject.rotation}deg)`
                  : undefined,
                transformOrigin: "center center",
              }}
              className="absolute z-40 flex items-center"
            >
              <textarea
                ref={(el) => {
                  inlineInputRef.current = el;
                }}
                data-testid="inline-text-editor"
                autoFocus
                rows={Math.max(1, editingObject.text.split("\n").length)}
                aria-label={`Edit ${editingObject.name}`}
                value={editingObject.text}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={() => {
                  isComposingRef.current = false;
                }}
                onChange={(e) =>
                  updateObject(
                    editingObject.id,
                    {
                      text: e.target.value,
                      name: e.target.value.slice(0, 22) || "Text",
                    },
                    false
                  )
                }
                onKeyDown={(e) => {
                  if (isComposingRef.current) return;
                  if (e.key === "Escape") {
                    e.preventDefault();
                    cancelEdit();
                  } else if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    saveEdit();
                  }
                }}
                onBlur={saveEdit}
                style={{
                  fontFamily: font.cssFamily,
                  fontSize: `${screenFontPx}px`,
                  fontWeight: editingObject.fontWeight,
                  fontStyle:
                    editingObject.italic && font.hasItalic
                      ? "italic"
                      : "normal",
                  textAlign: editingObject.align,
                  lineHeight: editingObject.lineHeight || 1.2,
                  letterSpacing: `${editingObject.letterSpacingMm * pxPerMm}px`,
                  color: editingObject.inverted ? "#ffffff" : inkHex,
                  backgroundColor: editingObject.inverted
                    ? inkHex
                    : "rgba(255,255,255,0.92)",
                  minHeight: `${hPx}px`,
                }}
                className="w-full resize-none overflow-hidden rounded border-2 border-violet px-1 py-0.5 shadow-md focus:outline-none"
              />
            </div>
          );
        })()}
      </div>
    </div>
  );
}
