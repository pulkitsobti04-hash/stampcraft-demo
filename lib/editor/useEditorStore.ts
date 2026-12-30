import { create } from "zustand";
import { InkColor, StampType } from "@/lib/stampTypes";
import { StampUniverse, getStampUniverseForDesign } from "@/lib/stampUniverses";
import {
  clearSavedDesign,
  getDesignSnapshot,
  refreshDesignSnapshot,
  saveDesign,
} from "@/lib/stampStorage";
import {
  BorderEditorObject,
  EditorDocument,
  EditorObject,
  EditorShape,
  FrameStyle,
  PT_TO_MM,
  TextEditorObject,
} from "./types";
import {
  DEFAULT_CSS_PX_PER_MM,
  clampZoom,
} from "./scale";
import {
  editorDocToLegacyStampDesign,
  migrateLegacyDesignToEditorDoc,
} from "./migration";
import { PrintCheckIssue, SAMPLE_PRINT_LIMITS } from "./printLimits";
import { loadFontsUsedInObjects, loadGoogleFont } from "./fonts";
import {
  buildStampDefaultEditorDoc,
  formatLocalTodayStampDate,
  isDocumentMatchingDefault,
  refitDocumentForTarget,
  resolveEditionIdForStampType,
} from "./stampDefaults";

export type StudioLeftTab =
  | "templates"
  | "text"
  | "elements"
  | "uploads"
  | "stamp"
  | "layers";

export type StudioPreviewMode = "edit" | "press" | "3d";

const MAX_HISTORY = 60;
const CALIBRATION_KEY = "stampcraft_px_per_mm_v1";

function loadSavedCalibration(): number {
  if (typeof window === "undefined") return DEFAULT_CSS_PX_PER_MM;
  try {
    const raw = window.localStorage.getItem(CALIBRATION_KEY);
    if (!raw) return DEFAULT_CSS_PX_PER_MM;
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 1.5 && n <= 10) return n;
  } catch {
    // ignore
  }
  return DEFAULT_CSS_PX_PER_MM;
}

function makeInitialDoc(): EditorDocument {
  return buildStampDefaultEditorDoc("cobalt-press");
}

function normalizeZIndices(objects: EditorObject[]): EditorObject[] {
  return [...objects]
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((o, i) => ({ ...o, zIndex: i }));
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

type NewEditorObject<T = EditorObject> = T extends EditorObject
  ? Omit<T, "id" | "zIndex"> & { id?: string }
  : never;

interface EditorState {
  hydrated: boolean;
  document: EditorDocument;
  selectedIds: string[];
  editingTextId: string | null;
  activeTab: StudioLeftTab;
  previewMode: StudioPreviewMode;
  zoom: number; // 25..400
  panX: number; // px
  panY: number; // px
  calibratedPxPerMm: number;
  gridEnabled: boolean;
  gridStepMm: number;
  gridSnapEnabled: boolean;
  smartSnapEnabled: boolean;
  dirty: boolean;
  isUntouchedDefault: boolean;
  switchedFromEditedEditionId: string | null;
  bandDateText: string;
  bandCounterText: string;
  savedNoticeAt: number | null;
  quotaExceeded: boolean;
  past: EditorDocument[];
  future: EditorDocument[];
  batchBeforeDoc: EditorDocument | null;
  clipboard: EditorObject[];
  fontPickerFocusTick: number;

  // Lifecycle & persistence
  hydrateFromStorage: () => void;
  reloadFromStorage: () => void;
  persistNow: (doc: EditorDocument) => void;

  // View & calibration
  setActiveTab: (tab: StudioLeftTab) => void;
  setPreviewMode: (mode: StudioPreviewMode) => void;
  setZoom: (zoom: number) => void;
  setPan: (panX: number, panY: number) => void;
  resetView: () => void;
  setCalibratedPxPerMm: (pxPerMm: number) => void;
  toggleGrid: () => void;
  toggleGridSnap: () => void;
  toggleSmartSnap: () => void;

  // Selection
  selectIds: (ids: string[]) => void;
  toggleSelectId: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  setEditingTextId: (id: string | null) => void;

  // Batching (1 drag / 1 slider / 1 inline edit = 1 undo step)
  beginBatch: () => void;
  commitBatch: () => void;
  discardBatch: () => void;
  requestFontPickerFocus: () => void;

  // History
  undo: () => void;
  redo: () => void;

  // Stamp properties
  setDesignName: (name: string) => void;
  setStampType: (stampType: StampType) => void;
  selectStampEdition: (universe: StampUniverse) => void;
  applyEditionSample: (editionId: string) => void;
  dismissEditionSamplePrompt: () => void;
  setBandDateText: (value: string) => void;
  setBandCounterText: (value: string) => void;
  setInkColor: (inkColor: InkColor) => void;
  setStampShape: (shape: EditorShape) => void;
  setStampDimensions: (widthMm: number, heightMm: number) => void;
  setCornerRadius: (radiusMm: number) => void;
  setPrimaryBorder: (patch: Partial<BorderEditorObject>) => void;
  setPrimaryFrameStyle: (style: FrameStyle) => void;

  // Object CRUD
  addObject: (obj: NewEditorObject) => string;
  updateObject: (
    id: string,
    patch: Partial<EditorObject>,
    recordHistory?: boolean
  ) => void;
  updateObjectsBatch: (
    patches: { id: string; patch: Partial<EditorObject> }[]
  ) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  copySelected: () => void;
  pasteClipboard: () => void;
  nudgeSelected: (dxMm: number, dyMm: number) => void;

  // Arrange & Layers
  bringForward: () => void;
  sendBackward: () => void;
  bringToFront: () => void;
  sendToBack: () => void;
  reorderLayer: (fromId: string, toId: string) => void;
  alignSelected: (
    mode: "left" | "center" | "right" | "top" | "middle" | "bottom",
    relativeTo?: "auto" | "stamp" | "selection"
  ) => void;
  distributeSelected: (axis: "horizontal" | "vertical") => void;
  flipSelected: (axis: "x" | "y") => void;
  groupSelected: () => void;
  ungroupSelected: () => void;
  toggleLock: (id: string) => void;
  toggleHidden: (id: string) => void;
  renameObject: (id: string, name: string) => void;

  // Templates, Print Check Fix, File Load & Reset
  applyTemplate: (templateDoc: EditorDocument) => void;
  loadDocumentFromFile: (doc: EditorDocument) => void;
  applyPrintFix: (issue: PrintCheckIssue) => void;
  resetDesign: (defaultType?: StampType) => void;
}

export const useEditorStore = create<EditorState>((set, get) => {
  const pushHistoryAndSet = (
    nextDoc: EditorDocument,
    markDirty = true,
    opts?: {
      isUntouchedDefault?: boolean;
      switchedFromEditedEditionId?: string | null;
    }
  ) => {
    const state = get();
    const normalized: EditorDocument = {
      ...nextDoc,
      objects: normalizeZIndices(nextDoc.objects),
    };
    const nextPast = [...state.past.slice(-(MAX_HISTORY - 1)), structuredClone(state.document)];
    set({
      document: normalized,
      past: nextPast,
      future: [],
      dirty: markDirty ? true : state.dirty,
      isUntouchedDefault:
        opts?.isUntouchedDefault !== undefined
          ? opts.isUntouchedDefault
          : markDirty
            ? false
            : state.isUntouchedDefault,
      switchedFromEditedEditionId:
        opts?.switchedFromEditedEditionId !== undefined
          ? opts.switchedFromEditedEditionId
          : markDirty
            ? null
            : state.switchedFromEditedEditionId,
    });
    get().persistNow(normalized);
    loadFontsUsedInObjects(normalized.objects);
  };

  const setLiveDocWithoutHistory = (nextDoc: EditorDocument) => {
    const normalized: EditorDocument = {
      ...nextDoc,
      objects: normalizeZIndices(nextDoc.objects),
    };
    set({
      document: normalized,
      dirty: true,
      isUntouchedDefault: false,
    });
    get().persistNow(normalized);
  };

  return {
    hydrated: false,
    document: makeInitialDoc(),
    selectedIds: [],
    editingTextId: null,
    activeTab: "templates",
    previewMode: "edit",
    zoom: 100,
    panX: 0,
    panY: 0,
    calibratedPxPerMm: DEFAULT_CSS_PX_PER_MM,
    gridEnabled: false,
    gridStepMm: 2,
    gridSnapEnabled: false,
    smartSnapEnabled: true,
    dirty: false,
    isUntouchedDefault: true,
    switchedFromEditedEditionId: null,
    bandDateText: "",
    bandCounterText: "001248",
    savedNoticeAt: null,
    quotaExceeded: false,
    past: [],
    future: [],
    batchBeforeDoc: null,
    clipboard: [],
    fontPickerFocusTick: 0,

    hydrateFromStorage: () => {
      const snap = getDesignSnapshot();
      const doc = migrateLegacyDesignToEditorDoc(snap.design);
      const calibrated = loadSavedCalibration();
      loadFontsUsedInObjects(doc.objects);
      const untouched = !snap.hasSavedDesign || isDocumentMatchingDefault(doc);
      set({
        hydrated: true,
        document: { ...doc, objects: normalizeZIndices(doc.objects) },
        calibratedPxPerMm: calibrated,
        dirty: snap.hasSavedDesign,
        isUntouchedDefault: untouched,
        switchedFromEditedEditionId: null,
        bandDateText: formatLocalTodayStampDate(),
      });
    },

    reloadFromStorage: () => {
      const snap = refreshDesignSnapshot();
      const doc = migrateLegacyDesignToEditorDoc(snap.design);
      loadFontsUsedInObjects(doc.objects);
      const untouched = !snap.hasSavedDesign || isDocumentMatchingDefault(doc);
      set({
        document: { ...doc, objects: normalizeZIndices(doc.objects) },
        selectedIds: [],
        editingTextId: null,
        dirty: snap.hasSavedDesign,
        isUntouchedDefault: untouched,
        switchedFromEditedEditionId: null,
      });
    },

    persistNow: (doc) => {
      const legacy = editorDocToLegacyStampDesign(doc);
      const res = saveDesign(legacy);
      set({
        savedNoticeAt: Date.now(),
        quotaExceeded: Boolean(res.quotaExceeded),
      });
    },

    setActiveTab: (activeTab) => set({ activeTab }),
    setPreviewMode: (previewMode) => set({ previewMode }),
    setZoom: (zoom) => set({ zoom: clampZoom(zoom) }),
    setPan: (panX, panY) => set({ panX, panY }),
    resetView: () => set({ panX: 0, panY: 0 }),
    setCalibratedPxPerMm: (pxPerMm) => {
      const safe = Math.max(1.5, Math.min(10, pxPerMm));
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(CALIBRATION_KEY, String(safe));
        } catch {
          // ignore
        }
      }
      set({ calibratedPxPerMm: safe });
    },
    toggleGrid: () => set((s) => ({ gridEnabled: !s.gridEnabled })),
    toggleGridSnap: () => set((s) => ({ gridSnapEnabled: !s.gridSnapEnabled })),
    toggleSmartSnap: () => set((s) => ({ smartSnapEnabled: !s.smartSnapEnabled })),

    selectIds: (ids) => {
      if (get().editingTextId && get().batchBeforeDoc) {
        get().commitBatch();
      }
      const doc = get().document;
      // Expand grouped objects automatically so a group moves as a unit
      const expanded = new Set<string>();
      for (const id of ids) {
        const obj = doc.objects.find((o) => o.id === id);
        if (!obj || obj.hidden) continue;
        expanded.add(obj.id);
        if (obj.groupId) {
          doc.objects
            .filter((o) => o.groupId === obj.groupId && !o.hidden)
            .forEach((m) => expanded.add(m.id));
        }
      }
      set({ selectedIds: Array.from(expanded), editingTextId: null });
    },

    toggleSelectId: (id) => {
      const state = get();
      const exists = state.selectedIds.includes(id);
      if (exists) {
        set({
          selectedIds: state.selectedIds.filter((x) => x !== id),
          editingTextId: null,
        });
      } else {
        get().selectIds([...state.selectedIds, id]);
      }
    },

    selectAll: () => {
      const ids = get()
        .document.objects.filter(
          (o) => !o.hidden && !o.locked && o.type !== "border"
        )
        .map((o) => o.id);
      set({ selectedIds: ids, editingTextId: null });
    },

    clearSelection: () => {
      if (get().editingTextId && get().batchBeforeDoc) {
        get().commitBatch();
      }
      set({ selectedIds: [], editingTextId: null });
    },
    setEditingTextId: (editingTextId) => set({ editingTextId }),

    beginBatch: () => {
      if (!get().batchBeforeDoc) {
        set({ batchBeforeDoc: structuredClone(get().document) });
      }
    },

    commitBatch: () => {
      const before = get().batchBeforeDoc;
      if (!before) return;
      const current = get().document;
      const changed = JSON.stringify(before) !== JSON.stringify(current);
      if (changed) {
        set((s) => ({
          past: [...s.past.slice(-(MAX_HISTORY - 1)), before],
          future: [],
          batchBeforeDoc: null,
        }));
      } else {
        set({ batchBeforeDoc: null });
      }
    },

    discardBatch: () => {
      const before = get().batchBeforeDoc;
      if (!before) return;
      set({
        document: before,
        batchBeforeDoc: null,
      });
      get().persistNow(before);
    },

    requestFontPickerFocus: () =>
      set((s) => ({
        activeTab: "text",
        fontPickerFocusTick: s.fontPickerFocusTick + 1,
      })),

    undo: () => {
      const state = get();
      if (state.past.length === 0) return;
      const prev = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      const nextFuture = [structuredClone(state.document), ...state.future.slice(0, MAX_HISTORY - 1)];
      const existingIds = new Set(prev.objects.map((o) => o.id));
      const keptSelection = state.selectedIds.filter((id) => existingIds.has(id));
      set({
        document: prev,
        past: nextPast,
        future: nextFuture,
        selectedIds: keptSelection,
        editingTextId: null,
        isUntouchedDefault: isDocumentMatchingDefault(prev),
        switchedFromEditedEditionId: null,
      });
      get().persistNow(prev);
      loadFontsUsedInObjects(prev.objects);
    },

    redo: () => {
      const state = get();
      if (state.future.length === 0) return;
      const next = state.future[0];
      const nextFuture = state.future.slice(1);
      const nextPast = [...state.past.slice(-(MAX_HISTORY - 1)), structuredClone(state.document)];
      const existingIds = new Set(next.objects.map((o) => o.id));
      const keptSelection = state.selectedIds.filter((id) => existingIds.has(id));
      set({
        document: next,
        past: nextPast,
        future: nextFuture,
        selectedIds: keptSelection,
        editingTextId: null,
        isUntouchedDefault: isDocumentMatchingDefault(next),
        switchedFromEditedEditionId: null,
      });
      get().persistNow(next);
      loadFontsUsedInObjects(next.objects);
    },

    setDesignName: (designName) => {
      const doc = get().document;
      pushHistoryAndSet({ ...doc, designName });
    },

    setStampType: (stampType) => {
      const state = get();
      const doc = state.document;
      if (doc.stampType === stampType) return;
      const universe = getStampUniverseForDesign({ stampType, shape: doc.shape });
      if (state.isUntouchedDefault || isDocumentMatchingDefault(doc)) {
        const fresh = buildStampDefaultEditorDoc(universe.id);
        pushHistoryAndSet(fresh, false, {
          isUntouchedDefault: true,
          switchedFromEditedEditionId: null,
        });
        set({ selectedIds: [], editingTextId: null });
        return;
      }
      const refitted = refitDocumentForTarget(doc, {
        editionId: universe.id,
        stampType: universe.stampType,
        shape: universe.shape,
        widthMm: universe.defaultWidthMm,
        heightMm: universe.defaultHeightMm,
        isInkless: universe.isInkless,
        compactMinFontPt: universe.compactMinFontPt,
        reservedZone: universe.reservedZone ?? null,
        preferredFrameStyle:
          universe.id === "ivory-embosser" ? "scalloped" : undefined,
      });
      pushHistoryAndSet(refitted, true, {
        isUntouchedDefault: false,
        switchedFromEditedEditionId: universe.id,
      });
      set({ selectedIds: [], editingTextId: null });
    },

    selectStampEdition: (universe) => {
      const state = get();
      const doc = state.document;
      const untouched = state.isUntouchedDefault || isDocumentMatchingDefault(doc);

      if (untouched) {
        const fresh = buildStampDefaultEditorDoc(universe.id);
        pushHistoryAndSet(fresh, false, {
          isUntouchedDefault: true,
          switchedFromEditedEditionId: null,
        });
        set({ selectedIds: [], editingTextId: null });
        return;
      }

      const refitted = refitDocumentForTarget(doc, {
        editionId: universe.id,
        stampType: universe.stampType,
        shape: universe.shape,
        widthMm: universe.defaultWidthMm,
        heightMm: universe.defaultHeightMm,
        isInkless: universe.isInkless,
        compactMinFontPt: universe.compactMinFontPt,
        reservedZone: universe.reservedZone ?? null,
        preferredFrameStyle:
          universe.id === "ivory-embosser" ? "scalloped" : undefined,
      });
      pushHistoryAndSet(refitted, true, {
        isUntouchedDefault: false,
        switchedFromEditedEditionId: universe.id,
      });
      set({ selectedIds: [], editingTextId: null });
    },

    applyEditionSample: (editionId) => {
      const fresh = buildStampDefaultEditorDoc(editionId);
      pushHistoryAndSet(fresh, false, {
        isUntouchedDefault: true,
        switchedFromEditedEditionId: null,
      });
      set({ selectedIds: [], editingTextId: null, dirty: false });
    },

    dismissEditionSamplePrompt: () =>
      set({ switchedFromEditedEditionId: null }),

    setBandDateText: (value) => {
      const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, "").slice(0, 24);
      set({ bandDateText: cleaned });
    },

    setBandCounterText: (value) => {
      const cleaned = value.replace(/[^0-9A-Za-z-]/g, "").slice(0, 12);
      set({ bandCounterText: cleaned });
    },

    setInkColor: (inkColor) => {
      const doc = get().document;
      if (doc.inkColor === inkColor) return;
      pushHistoryAndSet({ ...doc, inkColor });
    },

    setStampShape: (shape) => {
      const doc = get().document;
      let widthMm = doc.widthMm;
      let heightMm = doc.heightMm;
      if (shape === "round" || shape === "square") {
        const size =
          shape === "round"
            ? Math.max(30, Math.min(52, Math.round((widthMm + heightMm) / 2)))
            : Math.max(24, Math.min(60, Math.round((widthMm + heightMm) / 2)));
        widthMm = size;
        heightMm = size;
      } else if (shape === "oval" && widthMm === heightMm) {
        widthMm = 55;
        heightMm = 35;
      } else if (shape === "rectangle" && widthMm === heightMm) {
        widthMm = 58;
        heightMm = 22;
      }

      const nextEditionId =
        doc.stampType === "pre-inked"
          ? shape === "round"
            ? "crimson-seal"
            : "emerald-flash"
          : doc.editionId;

      const universe = getStampUniverseForDesign({
        editionId: nextEditionId,
        stampType: doc.stampType,
        shape,
      });

      const refitted = refitDocumentForTarget(doc, {
        editionId: nextEditionId,
        stampType: doc.stampType,
        shape,
        widthMm,
        heightMm,
        isInkless: universe.isInkless,
        compactMinFontPt: universe.compactMinFontPt,
        reservedZone: universe.reservedZone ?? null,
      });

      pushHistoryAndSet(refitted, true, { isUntouchedDefault: false });
      set({ selectedIds: [], editingTextId: null });
    },

    setStampDimensions: (rawW, rawH) => {
      const doc = get().document;
      const widthMm = Math.max(12, Math.min(120, Math.round(rawW)));
      const heightMm =
        doc.shape === "round" || doc.shape === "square"
          ? widthMm
          : Math.max(10, Math.min(120, Math.round(rawH)));

      const universe = getStampUniverseForDesign(doc);
      const refitted = refitDocumentForTarget(doc, {
        editionId: doc.editionId,
        stampType: doc.stampType,
        shape: doc.shape,
        widthMm,
        heightMm,
        isInkless: universe.isInkless,
        compactMinFontPt: universe.compactMinFontPt,
        reservedZone: universe.reservedZone ?? null,
      });

      pushHistoryAndSet(refitted, true, { isUntouchedDefault: false });
    },

    setCornerRadius: (cornerRadiusMm) => {
      const doc = get().document;
      const clamped = Math.max(0, Math.min(12, Number(cornerRadiusMm.toFixed(1))));
      const objects = doc.objects.map((o) =>
        o.type === "border" ? { ...o, cornerRadiusMm: clamped } : o
      );
      pushHistoryAndSet({ ...doc, cornerRadiusMm: clamped, objects });
    },

    setPrimaryBorder: (patch) => {
      const doc = get().document;
      const existing = doc.objects.find((o) => o.type === "border");
      if (existing) {
        const objects = doc.objects.map((o) =>
          o.id === existing.id ? ({ ...o, ...patch } as EditorObject) : o
        );
        pushHistoryAndSet({ ...doc, objects });
      } else {
        const borderObj: BorderEditorObject = {
          id: "b-main",
          name: "Outer frame",
          type: "border",
          x: 0,
          y: 0,
          width: doc.widthMm,
          height: doc.heightMm,
          rotation: 0,
          zIndex: 0,
          locked: false,
          hidden: false,
          frameStyle: "single",
          strokeMm: 0.65,
          gapMm: 1.0,
          insetMm: 0.7,
          cornerRadiusMm: doc.cornerRadiusMm,
          ...patch,
        };
        pushHistoryAndSet({
          ...doc,
          objects: [borderObj, ...doc.objects.map((o) => ({ ...o, zIndex: o.zIndex + 1 }))],
        });
      }
    },

    setPrimaryFrameStyle: (frameStyle) => {
      if (frameStyle === "none") {
        const doc = get().document;
        pushHistoryAndSet({
          ...doc,
          objects: doc.objects.filter((o) => o.type !== "border"),
        });
        return;
      }
      get().setPrimaryBorder({ frameStyle });
    },

    addObject: (rawObj) => {
      const doc = get().document;
      const id = rawObj.id ?? uid(rawObj.type);
      const maxZ = doc.objects.reduce((m, o) => Math.max(m, o.zIndex), -1);
      const fullObj = {
        ...rawObj,
        id,
        zIndex: maxZ + 1,
      } as EditorObject;
      if (
        (fullObj.type === "text" || fullObj.type === "curved-text") &&
        fullObj.fontId
      ) {
        loadGoogleFont(fullObj.fontId);
      }
      pushHistoryAndSet({ ...doc, objects: [...doc.objects, fullObj] });
      set({ selectedIds: [id] });
      return id;
    },

    updateObject: (id, patch, recordHistory = true) => {
      const doc = get().document;
      const nextObjects = doc.objects.map((o) =>
        o.id === id ? ({ ...o, ...patch } as EditorObject) : o
      );
      const nextDoc = { ...doc, objects: nextObjects };
      if (recordHistory && !get().batchBeforeDoc) {
        pushHistoryAndSet(nextDoc);
      } else {
        setLiveDocWithoutHistory(nextDoc);
      }
    },

    updateObjectsBatch: (patches) => {
      const doc = get().document;
      const map = new Map(patches.map((p) => [p.id, p.patch]));
      const nextObjects = doc.objects.map((o) => {
        const p = map.get(o.id);
        return p ? ({ ...o, ...p } as EditorObject) : o;
      });
      setLiveDocWithoutHistory({ ...doc, objects: nextObjects });
    },

    deleteSelected: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const lockedSet = new Set(
        doc.objects.filter((o) => o.locked).map((o) => o.id)
      );
      const removeSet = new Set(selectedIds.filter((id) => !lockedSet.has(id)));
      if (removeSet.size === 0) return;
      pushHistoryAndSet({
        ...doc,
        objects: doc.objects.filter((o) => !removeSet.has(o.id)),
      });
      set({ selectedIds: [], editingTextId: null });
    },

    duplicateSelected: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const toCopy = doc.objects.filter((o) => selectedIds.includes(o.id));
      let maxZ = doc.objects.reduce((m, o) => Math.max(m, o.zIndex), 0);
      const groupRemap = new Map<string, string>();
      const clones = toCopy.map((o) => {
        maxZ += 1;
        let nextGroupId = o.groupId;
        if (o.groupId) {
          if (!groupRemap.has(o.groupId)) groupRemap.set(o.groupId, uid("grp"));
          nextGroupId = groupRemap.get(o.groupId);
        }
        return {
          ...structuredClone(o),
          id: uid(o.type),
          name: `${o.name} copy`,
          x: Number((o.x + 2).toFixed(2)),
          y: Number((o.y + 2).toFixed(2)),
          zIndex: maxZ,
          groupId: nextGroupId,
          locked: false,
        } as EditorObject;
      });
      pushHistoryAndSet({ ...doc, objects: [...doc.objects, ...clones] });
      set({ selectedIds: clones.map((c) => c.id) });
    },

    copySelected: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const items = doc.objects
        .filter((o) => selectedIds.includes(o.id))
        .map((o) => structuredClone(o));
      set({ clipboard: items });
    },

    pasteClipboard: () => {
      const { clipboard, document: doc } = get();
      if (clipboard.length === 0) return;
      let maxZ = doc.objects.reduce((m, o) => Math.max(m, o.zIndex), 0);
      const clones = clipboard.map((o) => {
        maxZ += 1;
        return {
          ...structuredClone(o),
          id: uid(o.type),
          x: Number((o.x + 2.5).toFixed(2)),
          y: Number((o.y + 2.5).toFixed(2)),
          zIndex: maxZ,
          locked: false,
        } as EditorObject;
      });
      pushHistoryAndSet({ ...doc, objects: [...doc.objects, ...clones] });
      set({ selectedIds: clones.map((c) => c.id) });
    },

    nudgeSelected: (dxMm, dyMm) => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const sel = new Set(selectedIds);
      const objects = doc.objects.map((o) => {
        if (!sel.has(o.id) || o.locked) return o;
        return {
          ...o,
          x: Number((o.x + dxMm).toFixed(2)),
          y: Number((o.y + dyMm).toFixed(2)),
        };
      });
      pushHistoryAndSet({ ...doc, objects });
    },

    bringForward: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const sorted = normalizeZIndices(doc.objects);
      const sel = new Set(selectedIds);
      for (let i = sorted.length - 2; i >= 0; i--) {
        if (sel.has(sorted[i].id) && !sel.has(sorted[i + 1].id)) {
          const tmp = sorted[i];
          sorted[i] = sorted[i + 1];
          sorted[i + 1] = tmp;
        }
      }
      pushHistoryAndSet({
        ...doc,
        objects: sorted.map((o, i) => ({ ...o, zIndex: i })),
      });
    },

    sendBackward: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const sorted = normalizeZIndices(doc.objects);
      const sel = new Set(selectedIds);
      for (let i = 1; i < sorted.length; i++) {
        if (sel.has(sorted[i].id) && !sel.has(sorted[i - 1].id)) {
          const tmp = sorted[i];
          sorted[i] = sorted[i - 1];
          sorted[i - 1] = tmp;
        }
      }
      pushHistoryAndSet({
        ...doc,
        objects: sorted.map((o, i) => ({ ...o, zIndex: i })),
      });
    },

    bringToFront: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const sel = new Set(selectedIds);
      const sorted = normalizeZIndices(doc.objects);
      const rest = sorted.filter((o) => !sel.has(o.id));
      const picked = sorted.filter((o) => sel.has(o.id));
      pushHistoryAndSet({
        ...doc,
        objects: [...rest, ...picked].map((o, i) => ({ ...o, zIndex: i })),
      });
    },

    sendToBack: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const sel = new Set(selectedIds);
      const sorted = normalizeZIndices(doc.objects);
      const picked = sorted.filter((o) => sel.has(o.id));
      const rest = sorted.filter((o) => !sel.has(o.id));
      pushHistoryAndSet({
        ...doc,
        objects: [...picked, ...rest].map((o, i) => ({ ...o, zIndex: i })),
      });
    },

    reorderLayer: (fromId, toId) => {
      if (fromId === toId) return;
      const doc = get().document;
      const sorted = normalizeZIndices(doc.objects);
      const fromIdx = sorted.findIndex((o) => o.id === fromId);
      const toIdx = sorted.findIndex((o) => o.id === toId);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = sorted.splice(fromIdx, 1);
      sorted.splice(toIdx, 0, moved);
      pushHistoryAndSet({
        ...doc,
        objects: sorted.map((o, i) => ({ ...o, zIndex: i })),
      });
    },

    alignSelected: (mode, relativeTo = "auto") => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const items = doc.objects.filter(
        (o) => selectedIds.includes(o.id) && !o.locked
      );
      if (items.length === 0) return;

      const useSelectionBounds =
        relativeTo === "selection" ||
        (relativeTo === "auto" && items.length > 1);

      const minX = useSelectionBounds
        ? Math.min(...items.map((o) => o.x))
        : SAMPLE_PRINT_LIMITS.safeMarginMm;
      const maxX = useSelectionBounds
        ? Math.max(...items.map((o) => o.x + o.width))
        : doc.widthMm - SAMPLE_PRINT_LIMITS.safeMarginMm;
      const minY = useSelectionBounds
        ? Math.min(...items.map((o) => o.y))
        : SAMPLE_PRINT_LIMITS.safeMarginMm;
      const maxY = useSelectionBounds
        ? Math.max(...items.map((o) => o.y + o.height))
        : doc.heightMm - SAMPLE_PRINT_LIMITS.safeMarginMm;

      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      const sel = new Set(items.map((i) => i.id));

      const objects = doc.objects.map((o) => {
        if (!sel.has(o.id)) return o;
        if (mode === "left") return { ...o, x: Number(minX.toFixed(2)) };
        if (mode === "right") return { ...o, x: Number((maxX - o.width).toFixed(2)) };
        if (mode === "center") return { ...o, x: Number((midX - o.width / 2).toFixed(2)) };
        if (mode === "top") return { ...o, y: Number(minY.toFixed(2)) };
        if (mode === "bottom") return { ...o, y: Number((maxY - o.height).toFixed(2)) };
        return { ...o, y: Number((midY - o.height / 2).toFixed(2)) };
      });
      pushHistoryAndSet({ ...doc, objects });
    },

    distributeSelected: (axis) => {
      const { selectedIds, document: doc } = get();
      const items = doc.objects.filter(
        (o) => selectedIds.includes(o.id) && !o.locked
      );
      if (items.length < 3) return;

      const ordered = [...items].sort((a, b) =>
        axis === "horizontal" ? a.x - b.x : a.y - b.y
      );
      const first = ordered[0];
      const last = ordered[ordered.length - 1];
      const totalSpan =
        axis === "horizontal"
          ? last.x + last.width - first.x
          : last.y + last.height - first.y;
      const sumSizes = ordered.reduce(
        (s, o) => s + (axis === "horizontal" ? o.width : o.height),
        0
      );
      const gap = (totalSpan - sumSizes) / (ordered.length - 1);

      let cursor = axis === "horizontal" ? first.x : first.y;
      const posMap = new Map<string, number>();
      ordered.forEach((o) => {
        posMap.set(o.id, Number(cursor.toFixed(2)));
        cursor += (axis === "horizontal" ? o.width : o.height) + gap;
      });

      const objects = doc.objects.map((o) => {
        const pos = posMap.get(o.id);
        if (pos === undefined) return o;
        return axis === "horizontal" ? { ...o, x: pos } : { ...o, y: pos };
      });
      pushHistoryAndSet({ ...doc, objects });
    },

    flipSelected: (axis) => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const sel = new Set(selectedIds);
      const objects = doc.objects.map((o) => {
        if (!sel.has(o.id) || o.locked) return o;
        if (o.type === "icon" || o.type === "image") {
          return axis === "x"
            ? { ...o, flipX: !o.flipX }
            : { ...o, flipY: !o.flipY };
        }
        if (o.type === "curved-text") {
          return { ...o, flip: !o.flip };
        }
        return { ...o, rotation: (o.rotation + 180) % 360 };
      });
      pushHistoryAndSet({ ...doc, objects });
    },

    groupSelected: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length < 2) return;
      const groupId = uid("grp");
      const sel = new Set(selectedIds);
      const objects = doc.objects.map((o) =>
        sel.has(o.id) ? { ...o, groupId } : o
      );
      pushHistoryAndSet({ ...doc, objects });
    },

    ungroupSelected: () => {
      const { selectedIds, document: doc } = get();
      if (selectedIds.length === 0) return;
      const sel = new Set(selectedIds);
      const objects = doc.objects.map((o) => {
        if (!sel.has(o.id)) return o;
        const copy = { ...o };
        delete copy.groupId;
        return copy;
      });
      pushHistoryAndSet({ ...doc, objects });
    },

    toggleLock: (id) => {
      const doc = get().document;
      const objects = doc.objects.map((o) =>
        o.id === id ? { ...o, locked: !o.locked } : o
      );
      pushHistoryAndSet({ ...doc, objects });
    },

    toggleHidden: (id) => {
      const doc = get().document;
      const objects = doc.objects.map((o) =>
        o.id === id ? { ...o, hidden: !o.hidden } : o
      );
      pushHistoryAndSet({ ...doc, objects });
    },

    renameObject: (id, name) => {
      const doc = get().document;
      const clean = name.trim() || "Layer";
      const objects = doc.objects.map((o) =>
        o.id === id ? { ...o, name: clean } : o
      );
      pushHistoryAndSet({ ...doc, objects });
    },

    applyTemplate: (templateDoc) => {
      const cloned = structuredClone(templateDoc);
      const isDefault = isDocumentMatchingDefault(cloned);
      pushHistoryAndSet(cloned, !isDefault, {
        isUntouchedDefault: isDefault,
        switchedFromEditedEditionId: null,
      });
      set({
        selectedIds: [],
        editingTextId: null,
        panX: 0,
        panY: 0,
        dirty: !isDefault,
      });
    },

    loadDocumentFromFile: (loadedDoc) => {
      const cloned = structuredClone(loadedDoc);
      pushHistoryAndSet(cloned, true);
      set({ selectedIds: [], editingTextId: null, panX: 0, panY: 0 });
    },

    applyPrintFix: (issue) => {
      const doc = get().document;
      if (!issue.objectId) return;
      const target = doc.objects.find((o) => o.id === issue.objectId);
      if (!target) return;

      if (issue.code === "text-too-small" && (target.type === "text" || target.type === "curved-text")) {
        const nextPt = SAMPLE_PRINT_LIMITS.minFontPt + 2;
        get().updateObject(target.id, {
          fontSizePt: nextPt,
          ...(target.type === "text"
            ? { height: Math.max(target.height, Number((nextPt * PT_TO_MM * 1.35).toFixed(2))) }
            : {}),
        });
      } else if (issue.code === "signature-too-small" && (target.type === "text" || target.type === "curved-text")) {
        get().updateObject(target.id, {
          fontSizePt: SAMPLE_PRINT_LIMITS.minSignatureFontPt,
        });
      } else if (issue.code === "line-too-thin" && (target.type === "line" || target.type === "shape" || target.type === "border")) {
        get().updateObject(target.id, { strokeMm: 0.35 });
      } else if (issue.code === "gap-too-small" && target.type === "border") {
        get().updateObject(target.id, { gapMm: 0.8 });
      } else if (issue.code === "qr-too-small" && target.type === "qr") {
        const sz = SAMPLE_PRINT_LIMITS.minQrMm;
        get().updateObject(target.id, { width: sz, height: sz });
      } else if (issue.code === "qr-module-too-small" && target.type === "qr") {
        const sz = Math.max(
          SAMPLE_PRINT_LIMITS.minQrMm,
          Math.min(Math.floor(Math.min(doc.widthMm, doc.heightMm) - 3), 22)
        );
        get().updateObject(target.id, { width: sz, height: sz });
      } else if (issue.code === "qr-quiet-zone" && target.type === "qr") {
        const m = 2.6;
        const maxSide = Math.max(10, Math.min(doc.widthMm, doc.heightMm) - m * 2);
        const w = Math.min(target.width, maxSide);
        const h = Math.min(target.height, maxSide);
        get().updateObject(target.id, {
          x: Number(Math.max(m, Math.min(doc.widthMm - m - w, target.x)).toFixed(2)),
          y: Number(Math.max(m, Math.min(doc.heightMm - m - h, target.y)).toFixed(2)),
          width: Number(w.toFixed(2)),
          height: Number(h.toFixed(2)),
        });
      } else if (issue.code === "overlaps-reserved-band") {
        const u = getStampUniverseForDesign(doc);
        const bandH = u.reservedZone?.heightMm ?? 6;
        const bandTop = (doc.heightMm - bandH) / 2;
        const bandBot = (doc.heightMm + bandH) / 2;
        const objMidY = target.y + target.height / 2;
        const nextY =
          objMidY <= doc.heightMm / 2
            ? Math.max(1.5, Number((bandTop - target.height - 0.5).toFixed(2)))
            : Math.min(
                doc.heightMm - 1.5 - target.height,
                Number((bandBot + 0.5).toFixed(2))
              );
        get().updateObject(target.id, { y: nextY });
      } else if (issue.code === "overlapping-objects") {
        const m = SAMPLE_PRINT_LIMITS.safeMarginMm + 0.8;
        if (issue.fixLabel === "Move clear of line") {
          const divider = doc.objects.find(
            (o): o is Extract<EditorObject, { type: "line" }> =>
              !o.hidden && o.type === "line"
          );
          if (divider) {
            const lineMidY = divider.y + divider.height / 2;
            const objMidY = target.y + target.height / 2;
            const gap = Math.max(0.8, divider.strokeMm + 0.5);
            const aboveY = Math.max(m, Number((lineMidY - gap - target.height).toFixed(2)));
            const belowY = Math.min(
              doc.heightMm - m - target.height,
              Number((lineMidY + gap).toFixed(2))
            );
            const nextY = objMidY <= lineMidY ? aboveY : belowY;
            get().updateObject(target.id, { y: nextY });
            return;
          }
        }
        // Nudge overlapping object toward the nearest clear side inside safe margin
        const rightX = Math.max(m, doc.widthMm - m - target.width);
        const leftX = m;
        const nextX =
          target.x + target.width / 2 < doc.widthMm / 2 ? rightX : leftX;
        get().updateObject(target.id, {
          x: Number(nextX.toFixed(2)),
        });
      } else if (issue.code === "low-res-image" && target.type === "image") {
        const maxW = Number(((target.naturalWidth * target.cropW) / SAMPLE_PRINT_LIMITS.minImageDpi * 25.4).toFixed(2));
        const maxH = Number(((target.naturalHeight * target.cropH) / SAMPLE_PRINT_LIMITS.minImageDpi * 25.4).toFixed(2));
        const ratio = Math.min(1, maxW / target.width, maxH / target.height);
        get().updateObject(target.id, {
          width: Math.max(4, Number((target.width * ratio).toFixed(2))),
          height: Math.max(4, Number((target.height * ratio).toFixed(2))),
        });
      } else if (issue.code === "outside-safe-margin") {
        const m = SAMPLE_PRINT_LIMITS.safeMarginMm + 0.3;
        if (target.type === "curved-text") {
          const safeR = Math.max(6, doc.widthMm / 2 - m - target.fontSizePt * PT_TO_MM * 0.7);
          get().updateObject(target.id, {
            radiusMm: Number(safeR.toFixed(2)),
            x: Number((doc.widthMm / 2 - safeR).toFixed(2)),
            y: Number((doc.heightMm / 2 - safeR).toFixed(2)),
            width: Number((safeR * 2).toFixed(2)),
            height: Number((safeR * 2).toFixed(2)),
          });
        } else {
          const maxW = Math.max(6, doc.widthMm - m * 2);
          const maxH = Math.max(4, doc.heightMm - m * 2);
          const nextW = Math.min(target.width, maxW);
          const nextH = Math.min(target.height, maxH);
          const nextX = Math.max(m, Math.min(doc.widthMm - m - nextW, target.x));
          const nextY = Math.max(m, Math.min(doc.heightMm - m - nextH, target.y));
          get().updateObject(target.id, {
            x: Number(nextX.toFixed(2)),
            y: Number(nextY.toFixed(2)),
            width: Number(nextW.toFixed(2)),
            height: Number(nextH.toFixed(2)),
          });
        }
      } else if (issue.code === "overlapping-text" && target.type === "text") {
        const texts = doc.objects
          .filter((o): o is TextEditorObject => o.type === "text" && !o.hidden)
          .sort((a, b) => a.y - b.y);
        const totalH = texts.reduce((s, t) => s + t.height, 0);
        const availH = Math.max(totalH, doc.heightMm - SAMPLE_PRINT_LIMITS.safeMarginMm * 2);
        const gap = Math.max(0.6, (availH - totalH) / Math.max(1, texts.length + 1));
        let curY = SAMPLE_PRINT_LIMITS.safeMarginMm + gap;
        const nextYMap = new Map<string, number>();
        texts.forEach((t) => {
          nextYMap.set(t.id, Number(curY.toFixed(2)));
          curY += t.height + gap;
        });
        pushHistoryAndSet({
          ...doc,
          objects: doc.objects.map((o) =>
            nextYMap.has(o.id) ? { ...o, y: nextYMap.get(o.id)! } : o
          ),
        });
      } else if (issue.code === "missing-font" && (target.type === "text" || target.type === "curved-text")) {
        loadGoogleFont(target.fontId);
      }
    },

    resetDesign: (defaultType = "self-inking") => {
      const curDoc = get().document;
      const edId =
        curDoc.editionId ??
        resolveEditionIdForStampType(defaultType, curDoc.shape);
      clearSavedDesign(defaultType);
      const fresh = buildStampDefaultEditorDoc(edId);
      pushHistoryAndSet(fresh, false, {
        isUntouchedDefault: true,
        switchedFromEditedEditionId: null,
      });
      set({
        selectedIds: [],
        editingTextId: null,
        panX: 0,
        panY: 0,
        dirty: false,
        isUntouchedDefault: true,
      });
    },
  };
});
