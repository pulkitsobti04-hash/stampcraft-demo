"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildWalnutCraftModel } from "@/lib/stamp3d/models/walnutCraft";

export interface HomePressFilmStageProps {
  /** Ref updated smoothly on scroll (0..1) so WebGL scrubs without React re-renders */
  progressRef: React.RefObject<number>;
  /** Serialized SVG data URL of the user's saved stamp design (or sample) */
  proofDataUrl: string | null;
  /** Physical aspect ratio (widthMm / heightMm) so the ink impression fits the die footprint */
  proofAspect: number;
  /** True only while Section 1 is visible on screen — pauses WebGL when off-screen */
  active: boolean;
  /** Called if WebGL context is unavailable or software-rendered so parent falls back to still image */
  onFallbackNeeded: () => void;
  /** Called once the first WebGL frame has rendered so parent can fade out its instant backdrop */
  onSceneReady?: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutExpo(t: number): number {
  const c = clamp01(t);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Smooth radial softbox texture for silky gold-brass & oiled-walnut studio reflections */
function createSoftboxTex(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillRect(0, 0, size, size);
    const g = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.05,
      size * 0.5,
      size * 0.5,
      size * 0.49
    );
    g.addColorStop(0.0, "rgba(255,255,255,1)");
    g.addColorStop(0.42, "rgba(255,255,255,0.92)");
    g.addColorStop(0.78, "rgba(255,255,255,0.22)");
    g.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Luxury studio reflection rig: neutral-warm hero softbox + sharp brass highlight strips + rim */
function createWarmStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0806);

  const softTex = createSoftboxTex();

  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    hex: number,
    intensity: number,
    feathered = true
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(intensity),
      map: feathered ? softTex : null,
      transparent: feathered,
      blending: feathered ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: !feathered,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };

  // Upper-left neutral-warm studio key strip (keeps walnut deep rich brown, never red-orange!)
  addPanel(7.5, 12.0, [-5.4, 5.0, 4.8], 0xfff8ea, 3.8);
  // Wide front-camera studio bounce card so the polished brass ferrule shines bright 18k gold with crisp highlights!
  addPanel(6.5, 6.5, [-1.4, 1.8, 7.6], 0xfff5dc, 3.6);
  // Narrow bright specular kicker strip front-left for razor-sharp vertical gold reflection streak on brass
  addPanel(1.6, 10.0, [-3.0, 2.0, 5.6], 0xffffff, 4.8);
  // Overhead crown softbox
  addPanel(9.5, 5.5, [0.4, 7.8, 1.4], 0xfffaf2, 2.4);
  // Strong warm-cream rear-right silhouette rim strip separating the walnut handle from dark backdrop
  addPanel(4.6, 12.5, [5.2, 2.8, -4.4], 0xfff4df, 3.8);
  // Rear-left soft rim kicker
  addPanel(4.8, 9.5, [-5.0, 2.4, -4.6], 0xffebd0, 2.5);
  // Narrow dark reflection flag on right-front to carve one crisp dark band across the gold brass cylinder
  addPanel(2.6, 9.0, [4.6, 1.0, 5.2], 0x090604, 1.0, false);

  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
  });
  softTex.dispose();
  pmrem.dispose();
  return rt.texture;
}

/** Faint, tactile dark walnut workbench grain so the desk background feels crafted and real */
function createDarkDeskWoodTextures(): {
  albedo: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const n = document.createElement("canvas");
  n.width = size;
  n.height = size;
  const nCtx = n.getContext("2d");

  const r = document.createElement("canvas");
  r.width = size;
  r.height = size;
  const rCtx = r.getContext("2d");

  if (ctx && nCtx && rCtx) {
    // Deep moody dark espresso-walnut workbench (faint, understated wood grain — never loud stripes!)
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, "#100b08");
    grad.addColorStop(0.35, "#0c0806");
    grad.addColorStop(0.7, "#120c09");
    grad.addColorStop(1, "#0a0705");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    nCtx.fillStyle = "rgb(128,128,255)";
    nCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = "rgb(198,198,198)";
    rCtx.fillRect(0, 0, size, size);

    // Faint organic walnut grain streaks (low contrast so the stamp & paper stay the clear hero)
    for (let i = 0; i < 190; i++) {
      const y = (i / 190) * size;
      ctx.strokeStyle =
        i % 5 === 0
          ? "rgba(5, 3, 2, 0.44)"
          : i % 5 === 1
            ? "rgba(38, 26, 18, 0.24)"
            : i % 5 === 2
              ? "rgba(28, 19, 13, 0.22)"
              : "rgba(12, 8, 5, 0.34)";
      ctx.lineWidth = 1.4 + (i % 4) * 1.1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      const cp1 = y + Math.sin(i * 0.21) * 22;
      const cp2 = y - Math.cos(i * 0.27) * 20;
      ctx.bezierCurveTo(340, cp1, 700, cp2, size, y + Math.sin(i * 0.14) * 6);
      ctx.stroke();

      nCtx.strokeStyle =
        i % 2 === 0 ? "rgba(128, 140, 255, 0.24)" : "rgba(128, 116, 255, 0.24)";
      nCtx.lineWidth = 1.4;
      nCtx.beginPath();
      nCtx.moveTo(0, y);
      nCtx.bezierCurveTo(340, cp1, 700, cp2, size, y + Math.sin(i * 0.14) * 6);
      nCtx.stroke();

      rCtx.strokeStyle =
        i % 3 === 0 ? "rgba(222,222,222,0.22)" : "rgba(168,168,168,0.22)";
      rCtx.lineWidth = 2.0;
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.bezierCurveTo(340, cp1, 700, cp2, size, y + Math.sin(i * 0.14) * 6);
      rCtx.stroke();
    }

    // Subtle fine open wood pores
    ctx.fillStyle = "rgba(4, 2, 1, 0.38)";
    for (let p = 0; p < 500; p++) {
      const px = (p * 137) % size;
      const py = (p * 263) % size;
      ctx.fillRect(px, py, 16 + (p % 22), 1.2);
    }
  }

  const albedo = new THREE.CanvasTexture(c);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(4.5, 3.8);
  albedo.anisotropy = 8;

  const normal = new THREE.CanvasTexture(n);
  normal.wrapS = THREE.RepeatWrapping;
  normal.wrapT = THREE.RepeatWrapping;
  normal.repeat.set(4.5, 3.8);
  normal.anisotropy = 8;

  const roughness = new THREE.CanvasTexture(r);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(4.5, 3.8);
  roughness.anisotropy = 8;

  return { albedo, normal, roughness };
}

/** Tactile heavyweight cream cotton paper texture with organic rag fibres & soft deckle edge shading */
function createCottonPaperTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = size;
  b.height = size;
  const bCtx = b.getContext("2d");

  if (ctx && bCtx) {
    const grad = ctx.createRadialGradient(
      size * 0.48,
      size * 0.46,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.72
    );
    grad.addColorStop(0, "#faf5ea");
    grad.addColorStop(0.68, "#f3ebd9");
    grad.addColorStop(0.92, "#e8dcc6");
    grad.addColorStop(1, "#dfd0b6");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = "#808080";
    bCtx.fillRect(0, 0, size, size);

    // Rich cold-press cotton tooth speckle
    let seed = 7331;
    for (let i = 0; i < 28000; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const x = seed % size;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const y = seed % size;
      const v = 224 + (seed % 28);
      ctx.fillStyle = `rgba(${v}, ${v - 9}, ${v - 24}, 0.34)`;
      ctx.fillRect(x, y, 2 + (seed % 3), 2);

      const bv = 102 + (seed % 52);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 2 + (seed % 2), 2);
    }

    // Subtle interlaced organic cotton rag fibres
    for (let i = 0; i < 2200; i++) {
      const x = (i * 197.3) % size;
      const y = (i * 311.7) % size;
      const len = 5 + (i % 10);
      const ang = (i * 0.73) % (Math.PI * 2);
      ctx.strokeStyle =
        i % 3 === 0 ? "rgba(170, 148, 118, 0.14)" : "rgba(255, 252, 245, 0.24)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();

      const shade = i % 2 === 0 ? 156 : 104;
      bCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.35)`;
      bCtx.lineWidth = 1.0;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      bCtx.stroke();
    }

    // Soft organic deckle-edge shadowing around the 4 rims
    const edgeFade = 30;
    const topG = ctx.createLinearGradient(0, 0, 0, edgeFade);
    topG.addColorStop(0, "rgba(130, 108, 78, 0.26)");
    topG.addColorStop(1, "rgba(130, 108, 78, 0)");
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, size, edgeFade);

    const botG = ctx.createLinearGradient(0, size, 0, size - edgeFade);
    botG.addColorStop(0, "rgba(116, 94, 66, 0.3)");
    botG.addColorStop(1, "rgba(116, 94, 66, 0)");
    ctx.fillStyle = botG;
    ctx.fillRect(0, size - edgeFade, size, edgeFade);

    const leftG = ctx.createLinearGradient(0, 0, edgeFade, 0);
    leftG.addColorStop(0, "rgba(130, 108, 78, 0.24)");
    leftG.addColorStop(1, "rgba(130, 108, 78, 0)");
    ctx.fillStyle = leftG;
    ctx.fillRect(0, 0, edgeFade, size);

    const rightG = ctx.createLinearGradient(size, 0, size - edgeFade, 0);
    rightG.addColorStop(0, "rgba(116, 94, 66, 0.28)");
    rightG.addColorStop(1, "rgba(116, 94, 66, 0)");
    ctx.fillStyle = rightG;
    ctx.fillRect(size - edgeFade, 0, edgeFade, size);
  }

  const albedo = new THREE.CanvasTexture(c);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 8;

  const bump = new THREE.CanvasTexture(b);
  bump.anisotropy = 8;
  return { albedo, bump };
}

/** Silky feathered rounded-rect shadow texture — ZERO jagged shadow-map artifacts! */
function createSoftRoundedShadowTexture(
  aspectX = 1.75,
  coreAlpha = 0.88
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    // Layered Gaussian-like soft pill ellipses produce ultra-smooth shadow falloff
    const layers = [
      { rx: 0.46, ry: 0.46 / aspectX, a: coreAlpha * 0.08 },
      { rx: 0.41, ry: 0.41 / aspectX, a: coreAlpha * 0.14 },
      { rx: 0.36, ry: 0.36 / aspectX, a: coreAlpha * 0.22 },
      { rx: 0.3, ry: 0.3 / aspectX, a: coreAlpha * 0.34 },
      { rx: 0.24, ry: 0.24 / aspectX, a: coreAlpha * 0.44 },
    ];
    for (const l of layers) {
      const rx = w * l.rx;
      const ry = h * l.ry;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
      grad.addColorStop(0, `rgba(14, 9, 5, ${l.a})`);
      grad.addColorStop(0.55, `rgba(14, 9, 5, ${l.a * 0.6})`);
      grad.addColorStop(1, "rgba(14, 9, 5, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

/** Very subtle organic deckle-edge tooth for handmade paper perimeter (never wavy/zigzag!) */
function deckleWave(u: number, seed: number): number {
  return (
    Math.sin(u * 19.3 + seed) * 0.0036 +
    Math.cos(u * 41.7 - seed * 1.4) * 0.002 +
    Math.sin(u * 79.1 + seed * 0.7) * 0.0012
  );
}

/** Builds a subdivided cream sheet + matching solid deckle edge slab with subtle handmade uneven edges */
function createDeckledPaperMeshes(
  paperW: number,
  paperD: number,
  thickness: number
): {
  topGeo: THREE.BufferGeometry;
  baseTopPos: Float32Array;
  edgeGeo: THREE.BufferGeometry;
} {
  const segX = 48;
  const segZ = 34;
  const topGeo = new THREE.PlaneGeometry(paperW, paperD, segX, segZ);
  topGeo.rotateX(-Math.PI / 2);

  const posAttr = topGeo.attributes.position as THREE.BufferAttribute;
  const halfW = paperW / 2;
  const halfD = paperD / 2;

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const edgeWeightX = Math.pow(Math.min(1, Math.abs(x) / halfW), 6);
    const edgeWeightZ = Math.pow(Math.min(1, Math.abs(z) / halfD), 6);
    const nx = x + Math.sign(x || 1) * edgeWeightX * deckleWave(z / halfD, x > 0 ? 1.2 : 4.7);
    const nz = z + Math.sign(z || 1) * edgeWeightZ * deckleWave(x / halfW, z > 0 ? 2.9 : 6.1);
    // Tiny organic corner curl lift (handmade thick paper sits softly on wood)
    const cornerCurl = Math.pow(Math.hypot(x / halfW, z / halfD), 3) * 0.0035;
    posAttr.setXYZ(i, nx, cornerCurl, nz);
  }
  topGeo.computeVertexNormals();
  const baseTopPos = new Float32Array(posAttr.array);

  // Matching uneven perimeter rim (stitched 4 edges around the deckle contour)
  const edgePositions: number[] = [];
  const edgeIndices: number[] = [];
  const cols = segX + 1;

  const pushBorder = (verts: number[]) => {
    const base = edgePositions.length / 3;
    for (let i = 0; i < verts.length; i++) {
      const idx = verts[i];
      const vx = posAttr.getX(idx);
      const vy = posAttr.getY(idx);
      const vz = posAttr.getZ(idx);
      edgePositions.push(vx, vy, vz);
      edgePositions.push(vx, vy - thickness, vz);
    }
    for (let i = 0; i < verts.length - 1; i++) {
      const a = base + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      edgeIndices.push(a, b, c);
      edgeIndices.push(b, d, c);
    }
  };

  const frontVerts: number[] = [];
  const backVerts: number[] = [];
  for (let ix = 0; ix <= segX; ix++) {
    frontVerts.push(segZ * cols + ix);
    backVerts.push(segX - ix);
  }
  const rightVerts: number[] = [];
  const leftVerts: number[] = [];
  for (let iz = 0; iz <= segZ; iz++) {
    rightVerts.push((segZ - iz) * cols + segX);
    leftVerts.push(iz * cols);
  }

  pushBorder(frontVerts);
  pushBorder(rightVerts);
  pushBorder(backVerts);
  pushBorder(leftVerts);

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(edgePositions, 3)
  );
  edgeGeo.setIndex(edgeIndices);
  edgeGeo.computeVertexNormals();

  return { topGeo, baseTopPos, edgeGeo };
}

/**
 * Projects all 8 corners of a world-space Box3 through `cam` and returns
 * the exact normalized device coordinate bounds { minX, maxX, minY, maxY }.
 */
function projectBoxNdc(
  cam: THREE.PerspectiveCamera,
  box: THREE.Box3
): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const v = new THREE.Vector3();
  const xs = [box.min.x, box.max.x];
  const ys = [box.min.y, box.max.y];
  const zs = [box.min.z, box.max.z];
  for (const x of xs) {
    for (const y of ys) {
      for (const z of zs) {
        v.set(x, y, z).project(cam);
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
      }
    }
  }
  return { minX, maxX, minY, maxY };
}

/**
 * Analytically solves the tightest camera distance along `dir` from `target`
 * so EVERY real bounding box in `requiredBoxes` fits 100% inside the pixel safe rectangle
 * without inflating empty-air corners between paper and handle!
 */
function solveCameraDistanceForBoxes(
  cam: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  dirNormalized: THREE.Vector3,
  requiredBoxes: THREE.Box3[],
  safeNdc: { minX: number; maxX: number; minY: number; maxY: number },
  minDist: number,
  maxDist: number
): number {
  let lo = minDist;
  let hi = maxDist;
  const testPos = new THREE.Vector3();
  for (let iter = 0; iter < 18; iter++) {
    const mid = (lo + hi) * 0.5;
    testPos.copy(target).addScaledVector(dirNormalized, mid);
    cam.position.copy(testPos);
    cam.lookAt(target);
    cam.updateMatrixWorld(true);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    let fits = true;
    for (const box of requiredBoxes) {
      const ndc = projectBoxNdc(cam, box);
      if (
        ndc.minX < safeNdc.minX ||
        ndc.maxX > safeNdc.maxX ||
        ndc.minY < safeNdc.minY ||
        ndc.maxY > safeNdc.maxY
      ) {
        fits = false;
        break;
      }
    }
    if (fits) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return hi;
}

export function HomePressFilmStage({
  progressRef,
  proofDataUrl,
  proofAspect,
  active,
  onFallbackNeeded,
  onSceneReady,
}: HomePressFilmStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(active);
  const onSceneReadyRef = useRef(onSceneReady);
  onSceneReadyRef.current = onSceneReady;
  const initialProofRef = useRef({ url: proofDataUrl, aspect: proofAspect });
  const inkTextureUpdaterRef = useRef<
    ((url: string | null, aspect: number) => void) | null
  >(null);
  const kickRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeRef.current = active;
    if (active) {
      kickRenderRef.current?.();
    }
  }, [active]);

  useEffect(() => {
    initialProofRef.current = { url: proofDataUrl, aspect: proofAspect };
    inkTextureUpdaterRef.current?.(proofDataUrl, proofAspect);
  }, [proofDataUrl, proofAspect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      onFallbackNeeded();
      return;
    }

    const gl = renderer.getContext();
    const rendererInfo = gl ? String(gl.getParameter(gl.RENDERER) || "") : "";
    if (!gl || /swiftshader|llvmpipe|basic render/i.test(rendererInfo)) {
      renderer.dispose();
      onFallbackNeeded();
      return;
    }

    const isNarrowInitial = window.innerWidth < 768;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isNarrowInitial ? 1.2 : 1.5)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // All shadows are silky feathered procedural contact shadows — ZERO jagged shadow-map pixels!
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.setAttribute("data-press-3d-ready", "true");

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Apply subtle horizon fade ONLY on the wood desk (paper & walnut stamp stay crisp, luminous & unfogged!)
    scene.fog = new THREE.FogExp2(0x070504, 0.055);

    const envTex = createWarmStudioEnv(renderer);
    scene.environment = envTex;
    scene.environmentIntensity = 1.48;

    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 55);

    // NEUTRAL-WARM STUDIO KEY LIGHT (keeps walnut true rich brown, NOT red-orange!)
    const keyLight = new THREE.SpotLight(0xfff5e4, 52, 24, Math.PI / 3.4, 0.72, 1.15);
    keyLight.position.set(-2.8, 6.2, 3.8);
    keyLight.target.position.set(0.15, 0.15, 0);
    scene.add(keyLight, keyLight.target);

    // DEDICATED BRASS SPECULAR KICKER LIGHT — paints gleaming warm-gold highlight across the polished brass ferrule
    const brassKicker = new THREE.PointLight(0xfff4d4, 9.5, 9.5, 1.4);
    brassKicker.position.set(-1.3, 1.75, 2.3);
    scene.add(brassKicker);

    // CRISP SOFT RIM LIGHT separating the dark walnut handle cleanly from the dark studio desk!
    const rimLight = new THREE.DirectionalLight(0xfff4e0, 2.55);
    rimLight.position.set(3.4, 3.8, -3.2);
    scene.add(rimLight);

    // Subtle secondary left-rear rim so both sides of the turned handle read crisply
    const backRim = new THREE.DirectionalLight(0xf6dfc0, 1.1);
    backRim.position.set(-3.2, 2.6, -3.6);
    scene.add(backRim);

    const ambientFill = new THREE.HemisphereLight(0x7c6854, 0x0e0a07, 0.62);
    scene.add(ambientFill);

    // DARK OILED WALNUT STUDIO WORKBENCH (wide plane + fog fade so there is zero sharp horizon edge!)
    const deskTex = createDarkDeskWoodTextures();
    const deskGeo = new THREE.PlaneGeometry(46, 38);
    const deskMat = new THREE.MeshStandardMaterial({
      map: deskTex.albedo,
      normalMap: deskTex.normal,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughnessMap: deskTex.roughness,
      roughness: 0.84,
      metalness: 0.03,
      fog: true,
    });
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = -0.026;
    scene.add(desk);

    // BESPOKE CREAM PROOF CARD WITH COTTON TEXTURE & SUBTLE UNEVEN DECKLE EDGE
    // Compact stationery margins around the 1.38 x 0.69 die so Proof zooms right in to ~45% width!
    const paperW = 1.66;
    const paperD = 1.04;
    const paperThickness = 0.022;
    const {
      topGeo: paperGeo,
      baseTopPos: basePaperPos,
      edgeGeo: paperEdgeGeo,
    } = createDeckledPaperMeshes(paperW, paperD, paperThickness);

    const paperTex = createCottonPaperTextures();
    const paperMat = new THREE.MeshStandardMaterial({
      map: paperTex.albedo,
      bumpMap: paperTex.bump,
      bumpScale: 0.024,
      roughness: 0.9,
      metalness: 0.0,
      fog: false,
    });
    const paperMesh = new THREE.Mesh(paperGeo, paperMat);
    paperMesh.position.set(0, 0, 0);
    scene.add(paperMesh);

    const paperEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xe3d6be,
      roughness: 0.92,
      metalness: 0.0,
      fog: false,
    });
    const paperEdge = new THREE.Mesh(paperEdgeGeo, paperEdgeMat);
    paperEdge.position.set(0, 0, 0);
    scene.add(paperEdge);

    // Soft diffused drop shadow directly underneath the cream sheet onto the dark wood desk
    const paperShadowTex = createSoftRoundedShadowTexture(1.42, 0.74);
    const paperShadowGeo = new THREE.PlaneGeometry(paperW * 1.18, paperD * 1.24);
    paperShadowGeo.rotateX(-Math.PI / 2);
    const paperShadowMat = new THREE.MeshBasicMaterial({
      map: paperShadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const paperDropShadow = new THREE.Mesh(paperShadowGeo, paperShadowMat);
    paperDropShadow.position.set(0.06, -0.023, 0.05);
    scene.add(paperDropShadow);

    // SILKY MULTI-LAYER SOFT CONTACT SHADOW ON PAPER (ZERO jagged shadow-map edges!)
    const stampShadowTex = createSoftRoundedShadowTexture(1.85, 0.9);
    const contactShadowGeo = new THREE.PlaneGeometry(1.88, 1.05);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: stampShadowTex,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.position.set(0.06, 0.0025, 0.04);
    scene.add(contactShadow);

    // Soft cast ambient penumbra that shifts subtly right-down from upper-left key light as stamp hovers
    const castPenumbraGeo = new THREE.PlaneGeometry(2.35, 1.45);
    castPenumbraGeo.rotateX(-Math.PI / 2);
    const castPenumbraMat = new THREE.MeshBasicMaterial({
      map: stampShadowTex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const castPenumbra = new THREE.Mesh(castPenumbraGeo, castPenumbraMat);
    castPenumbra.position.set(0.28, 0.0018, 0.18);
    scene.add(castPenumbra);

    // Dedicated soft grounded desk shadow under the resting stamp in the final Proof scene
    const restingShadowGeo = new THREE.PlaneGeometry(1.86, 1.12);
    restingShadowGeo.rotateX(-Math.PI / 2);
    const restingShadowMat = new THREE.MeshBasicMaterial({
      map: stampShadowTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const restingShadow = new THREE.Mesh(restingShadowGeo, restingShadowMat);
    restingShadow.position.set(0.96, -0.022, -1.06);
    scene.add(restingShadow);

    // AUTHENTIC STAMPED INK IMPRESSION
    // Keep canvas aspect ratio (1600 x 960 = 1.667) IDENTICAL to the 3D ink plane (1.40 x 0.84 = 1.667)
    // and never rescale inkMesh — so 1:1 round seals render as true circles and rectangular stamps keep exact mm proportions!
    const INK_CANVAS_W = 1600;
    const INK_CANVAS_H = 960;
    const inkCanvas = document.createElement("canvas");
    inkCanvas.width = INK_CANVAS_W;
    inkCanvas.height = INK_CANVAS_H;
    const inkCtx = inkCanvas.getContext("2d");

    const inkTexture = new THREE.CanvasTexture(inkCanvas);
    inkTexture.colorSpace = THREE.SRGBColorSpace;
    inkTexture.anisotropy = 8;

    const inkUniforms = {
      uMap: { value: inkTexture },
      uTexel: { value: new THREE.Vector2(1 / INK_CANVAS_W, 1 / INK_CANVAS_H) },
      uReveal: { value: 0.0 },
      uOpacity: { value: 0.0 },
    };

    // Physically inspired rubber-stamp ink shader:
    // - Slightly darker ink-squeeze edge halo along every stroke boundary
    // - Subtle uneven hand-inked pad density across the impression
    // - Delicate paper-fibre micro-gaps & soft fibre edges while keeping text razor sharp!
    const inkMat = new THREE.ShaderMaterial({
      uniforms: inkUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec2 uTexel;
        uniform float uReveal;
        uniform float uOpacity;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.02 || uOpacity <= 0.001) discard;

          // Radial spread from strike centre with organic fibre bleed
          vec2 d = (vUv - 0.5) * vec2(1.42, 1.0);
          float dist = length(d);
          float spreadMask = smoothstep(uReveal + 0.075, uReveal - 0.075, dist);

          // Sample 4 tiny neighbor texels to detect ink-squeeze stroke edges
          float nL = texture2D(uMap, vUv + vec2(-uTexel.x * 1.4, 0.0)).a;
          float nR = texture2D(uMap, vUv + vec2( uTexel.x * 1.4, 0.0)).a;
          float nU = texture2D(uMap, vUv + vec2(0.0,  uTexel.y * 1.4)).a;
          float nD = texture2D(uMap, vUv + vec2(0.0, -uTexel.y * 1.4)).a;
          float minNeighbor = min(min(nL, nR), min(nU, nD));
          float edgeSqueeze = clamp((tex.a - minNeighbor) * 1.35, 0.0, 1.0);

          // Macro uneven ink-pad density (0.81..0.98) — authentic hand-pressed feel
          float padUneven = 0.82 + 0.16 * (
            0.65 * vnoise(vUv * vec2(7.0, 4.0) + 1.3) +
            0.35 * vnoise(vUv * vec2(18.0, 10.0) + 5.7)
          );

          // Fine cotton-paper tooth micro-gaps (subtle tiny speckles inside heavy strokes, never blurs text)
          float fibreGrain = vnoise(vUv * vec2(175.0, 92.0) + 3.1);
          float microGap = smoothstep(0.11, 0.34, fibreGrain);
          float fibreBreak = mix(0.84, 1.0, microGap);

          // Slightly darker ink accumulation at rubber edges + subtle warm absorption into paper
          vec3 inkRgb = mix(tex.rgb, tex.rgb * 0.72, edgeSqueeze * 0.72);
          inkRgb *= mix(0.95, 1.0, padUneven);

          // Edge fibres soften very slightly while core glyphs stay razor sharp & readable
          float edgeSoft = mix(1.0, 0.88 + 0.12 * fibreGrain, edgeSqueeze);
          float finalAlpha = tex.a * spreadMask * uOpacity * padUneven * fibreBreak * edgeSoft * 0.94;
          if (finalAlpha < 0.01) discard;

          gl_FragColor = vec4(inkRgb, finalAlpha);
        }
      `,
    });

    // Ink impression plane matching 1600x960 canvas aspect (1.667) cleanly inside the 1.66 x 1.04 cream sheet
    const DIE_W = 1.4;
    const DIE_D = 0.84;
    const inkGeo = new THREE.PlaneGeometry(DIE_W, DIE_D);
    inkGeo.rotateX(-Math.PI / 2);
    const inkMesh = new THREE.Mesh(inkGeo, inkMat);
    inkMesh.position.set(0, 0.004, 0);
    scene.add(inkMesh);

    const applyInkUrl = (url: string | null, aspect: number) => {
      if (disposed || !inkCtx) return;
      // Never rescale inkMesh — inkCanvas and inkMesh share exact 1.667 aspect ratio,
      // so drawImage preserves 100% geometric fidelity for both 1:1 round seals and wide rectangular dies!
      inkMesh.scale.set(1, 1, 1);

      inkCtx.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
      if (!url) {
        inkTexture.needsUpdate = true;
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (disposed || !inkCtx) return;
        inkCtx.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
        const pad = 28;
        const availW = inkCanvas.width - pad * 2;
        const availH = inkCanvas.height - pad * 2;
        const fallbackAspect = Math.max(0.65, Math.min(3.5, aspect || 2.35));
        const srcAspect =
          img.naturalWidth > 0 && img.naturalHeight > 0
            ? img.naturalWidth / img.naturalHeight
            : fallbackAspect;
        let drawW = availW;
        let drawH = availW / srcAspect;
        if (drawH > availH) {
          drawH = availH;
          drawW = availH * srcAspect;
        }
        inkCtx.drawImage(
          img,
          (inkCanvas.width - drawW) / 2,
          (inkCanvas.height - drawH) / 2,
          drawW,
          drawH
        );
        inkTexture.needsUpdate = true;
        kickRenderRef.current?.();
      };
      img.src = url;
    };

    inkTextureUpdaterRef.current = applyInkUrl;
    applyInkUrl(initialProofRef.current.url, initialProofRef.current.aspect);

    // WALNUT HERITAGE 3D STAMP (NO SPLASH, UPRIGHT) — scale 1.0 so rubber die = exact 1.38 x 0.69!
    const walnutBundle = buildWalnutCraftModel({
      includeSplash: false,
      upright: true,
    });
    // Keep stamp wood & polished brass crisp & unfogged against the softly vignetted desk
    walnutBundle.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if ("fog" in m) (m as THREE.MeshStandardMaterial).fog = false;
        });
      }
    });
    const stampGroup = new THREE.Group();
    stampGroup.add(walnutBundle.root);
    // Compute exact real vertical bounds of the stamp in local space!
    const localStampBox = new THREE.Box3().setFromObject(walnutBundle.root);
    const DIE_OFFSET_Y = -localStampBox.min.y; // exact bottom of rubber ribs sits at y = 0!
    const STAMP_TOP_LOCAL = localStampBox.max.y; // exact top of handle crown (~1.204)
    const STAMP_HEIGHT = STAMP_TOP_LOCAL + DIE_OFFSET_Y; // ~1.785
    const HOVER_LIFT = 0.44;
    const DESK_Y = -0.026;

    stampGroup.position.set(0, DIE_OFFSET_Y + HOVER_LIFT, 0);
    scene.add(stampGroup);

    // Apply subtle real paper dent directly under the 1.38 x 0.69 rubber die footprint
    let lastDent = -1;
    const applyPaperDent = (dentDepth: number) => {
      if (Math.abs(dentDepth - lastDent) < 0.0002) return;
      lastDent = dentDepth;
      const posAttr = paperGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const vx = basePaperPos[i];
        const vy = basePaperPos[i + 1];
        const vz = basePaperPos[i + 2];
        const nx = Math.max(0, Math.abs(vx) - 0.54) / 0.3;
        const nz = Math.max(0, Math.abs(vz) - 0.24) / 0.26;
        const d2 = nx * nx + nz * nz;
        const w = d2 < 1 ? Math.cos(Math.sqrt(d2) * Math.PI * 0.5) : 0;
        const influence = w * w;
        arr[i + 1] = vy - dentDepth * influence;
      }
      posAttr.needsUpdate = true;
      paperGeo.computeVertexNormals();
    };

    // Dynamically computed camera keyframes guaranteed to clear header (>= 24px) & text column at EVERY viewport!
    const camState = {
      isDesktop: true,
      restPos: new THREE.Vector3(0.96, DIE_OFFSET_Y + DESK_Y, -1.16),
      restRotY: -0.34,
      startPos: new THREE.Vector3(0.45, 2.35, 4.9),
      startTarget: new THREE.Vector3(0, 0.72, 0),
      endPos: new THREE.Vector3(0.14, 2.55, 2.35),
      endTarget: new THREE.Vector3(0.08, 0.06, -0.18),
    };

    const recomputeCameraBounds = (w: number, h: number) => {
      const isDesktop = window.innerWidth >= 768;
      camState.isDesktop = isDesktop;

      // Always read REAL header height directly (never subtract containerRect.top which is >0 before scrolling!)
      const headerEl = document.querySelector("header");
      const headerH = headerEl
        ? Math.ceil(headerEl.getBoundingClientRect().height)
        : 72;
      // On desktop the sticky stage starts at viewport top (0), so clear headerH + 30px!
      // On mobile the canvas wrapper already sits below header (`mt-[64px]`), so clear 28px!
      const safeTopPx = isDesktop ? headerH + 30 : 28;
      const safeBottomPx = isDesktop ? 24 : 12;

      // On desktop, reserve the ENTIRE left 35% dark for typography using optical view offset!
      camera.aspect = w / h;
      if (isDesktop) {
        camera.setViewOffset(w, h, -w * 0.175, 0, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();

      // Convert pixel safe box to NDC [-1..+1]
      const leftSafePx = isDesktop ? w * 0.358 : 10;
      const rightSafePx = w - (isDesktop ? 16 : 10);
      const safeNdc = {
        minX: (leftSafePx / w) * 2 - 1,
        maxX: (rightSafePx / w) * 2 - 1,
        minY: 1 - ((h - safeBottomPx) / h) * 2,
        maxY: 1 - (safeTopPx / h) * 2,
      };

      // Resting position on the dark walnut desk:
      // - Desktop: standing upright cleanly BESIDE the right edge of the paper (1.36 leaves crisp
      //   dark walnut gap between paper edge at +0.83 and stamp block at +0.94!)
      // - Mobile: standing behind upper-right corner of paper with clean desk separation!
      if (isDesktop) {
        camState.restPos.set(1.36, DIE_OFFSET_Y + DESK_Y, -0.18);
        camState.restRotY = 1.42;
      } else {
        camState.restPos.set(0.46, DIE_OFFSET_Y + DESK_Y, -0.96);
        camState.restRotY = -0.28;
      }

      const paperBox = new THREE.Box3(
        new THREE.Vector3(-paperW * 0.505, -0.03, -paperD * 0.505),
        new THREE.Vector3(paperW * 0.505, 0.02, paperD * 0.505)
      );

      // 1) KEYFRAME A ("Set." / "Press.") — Bold macro Walnut stamp & cream paper cleanly below header!
      const startTarget = new THREE.Vector3(0, 0.82, -0.02);
      const startDir = new THREE.Vector3(0.08, 0.3, 0.95).normalize();
      const setBlockBox = new THREE.Box3(
        new THREE.Vector3(-0.75, HOVER_LIFT, -0.4),
        new THREE.Vector3(0.75, HOVER_LIFT + 0.52, 0.4)
      );
      const setHandleBox = new THREE.Box3(
        new THREE.Vector3(-0.3, HOVER_LIFT + 0.52, -0.3),
        new THREE.Vector3(0.3, HOVER_LIFT + STAMP_HEIGHT + 0.03, 0.3)
      );
      const startDist = solveCameraDistanceForBoxes(
        camera,
        startTarget,
        startDir,
        [paperBox, setBlockBox, setHandleBox],
        safeNdc,
        2.0,
        10.5
      );
      camState.startTarget.copy(startTarget);
      camState.startPos.copy(startTarget).addScaledVector(startDir, startDist);

      // 2) KEYFRAME B ("Proof.") — Close & steep high-angle editorial shot (~66° pitch!):
      //    - Centers paper + resting stamp tightly across the right 65% (no wasted dark gap!)
      //    - Enlarges stamped impression so it reads effortlessly without foreshortening
      //    - Keeps resting stamp (base to handle crown) 100% inside viewport & below header!
      const endTarget = isDesktop
        ? new THREE.Vector3(0.38, 0.1, -0.04)
        : new THREE.Vector3(0.05, 0.08, -0.2);
      const endDir = isDesktop
        ? new THREE.Vector3(0.01, 0.915, 0.402).normalize()
        : new THREE.Vector3(0.03, 0.87, 0.49).normalize();

      // Exact real boxes for paper + resting stamp block + resting stamp handle
      const rx = camState.restPos.x;
      const rz = camState.restPos.z;
      const restHalfX = isDesktop ? 0.5 : 0.74;
      const restHalfZ = isDesktop ? 0.78 : 0.46;
      const restBlockBox = new THREE.Box3(
        new THREE.Vector3(rx - restHalfX, DESK_Y, rz - restHalfZ),
        new THREE.Vector3(rx + restHalfX, DESK_Y + 0.52, rz + restHalfZ)
      );
      const restHandleBox = new THREE.Box3(
        new THREE.Vector3(rx - 0.3, DESK_Y + 0.52, rz - 0.3),
        new THREE.Vector3(rx + 0.3, DESK_Y + STAMP_HEIGHT + 0.04, rz + 0.3)
      );

      const endDist = solveCameraDistanceForBoxes(
        camera,
        endTarget,
        endDir,
        [paperBox, restBlockBox, restHandleBox],
        safeNdc,
        1.5,
        8.5
      );

      camState.endTarget.copy(endTarget);
      camState.endPos.copy(endTarget).addScaledVector(endDir, endDist);
    };

    let currentP = clamp01(progressRef.current ?? 0);

    const updateSceneForProgress = (p: number) => {
      // Phase 1 (0.00 -> 0.34): Descend cleanly upright above cream sheet ("Set.")
      // Phase 2 (0.34 -> 0.54): Firm vertical strike with subtle paper dent ("Press.")
      // Phase 3 (0.54 -> 0.84): Lift straight up off wet ink, arc gracefully & set down upright on desk beside paper
      // Phase 4 (0.84 -> 1.00): Rest solidly on the walnut desk beside the freshly stamped sheet ("Proof.")
      let posX = 0;
      let posY = DIE_OFFSET_Y + HOVER_LIFT;
      let posZ = 0;
      let rotX = 0;
      let rotY = -0.14;
      let rotZ = 0;
      let dentDepth = 0;
      let paperShadowFactor = 0;
      let restShadowFactor = 0;

      if (p < 0.34) {
        const t = easeOutExpo(p / 0.34);
        const lift = THREE.MathUtils.lerp(HOVER_LIFT, 0.02, t);
        posY = DIE_OFFSET_Y + lift;
        rotX = THREE.MathUtils.lerp(0.04, 0, t);
        rotY = THREE.MathUtils.lerp(-0.14, 0, smoothStep(0.16, 0.34, p));
        rotZ = THREE.MathUtils.lerp(-0.03, 0, t);
        paperShadowFactor = 1.0;
      } else if (p < 0.54) {
        const pressWave = Math.sin(smoothStep(0.34, 0.54, p) * Math.PI);
        dentDepth = 0.034 * pressWave;
        const lift = 0.02 * (1 - pressWave) - dentDepth * 0.85;
        posY = DIE_OFFSET_Y + lift;
        rotY = 0;
        paperShadowFactor = 1.0;
      } else if (p < 0.84) {
        // First lift straight up cleanly (0.54 -> 0.66), then arc & land on the walnut desk beside paper (0.62 -> 0.84)
        const liftClean = smoothStep(0.54, 0.67, p);
        const parkMove = smoothStep(0.62, 0.84, p);
        const arcBump = Math.sin(parkMove * Math.PI) * 0.56;

        posX = THREE.MathUtils.lerp(0, camState.restPos.x, parkMove);
        posZ = THREE.MathUtils.lerp(0, camState.restPos.z, parkMove);

        const baseY = THREE.MathUtils.lerp(
          DIE_OFFSET_Y + 0.02 + liftClean * 0.54,
          camState.restPos.y,
          parkMove
        );
        posY = baseY + arcBump * (1 - parkMove * 0.35);

        rotY = THREE.MathUtils.lerp(0, camState.restRotY, parkMove);
        rotX = Math.sin(parkMove * Math.PI) * -0.05;
        rotZ = Math.sin(parkMove * Math.PI) * -0.07;

        paperShadowFactor = 1.0 - smoothStep(0.58, 0.72, p);
        restShadowFactor = smoothStep(0.72, 0.84, p);
      } else {
        posX = camState.restPos.x;
        posY = camState.restPos.y;
        posZ = camState.restPos.z;
        rotY = camState.restRotY;
        paperShadowFactor = 0;
        restShadowFactor = 1.0;
      }

      stampGroup.position.set(posX, posY, posZ);
      stampGroup.rotation.set(rotX, rotY, rotZ);

      applyPaperDent(dentDepth);

      // Silky feathered contact & ambient shadows on paper (ZERO jagged pixels!)
      const heightOverPaper = Math.max(0, posY - DIE_OFFSET_Y);
      const closeness = clamp01(1 - heightOverPaper / 0.85);
      contactShadowMat.opacity =
        paperShadowFactor * (0.06 + closeness * closeness * 0.44);
      const sScale = 1.24 - closeness * 0.24;
      contactShadow.scale.set(sScale, 1, sScale);
      contactShadow.position.set(
        0.04 + heightOverPaper * 0.14,
        0.0025 - dentDepth * 0.7,
        0.03 + heightOverPaper * 0.1
      );

      // Soft directional penumbra shifting gently down-right as the stamp hovers above paper
      castPenumbraMat.opacity =
        paperShadowFactor * (0.24 * (1 - closeness * 0.55));
      const pScale = 1.05 + heightOverPaper * 0.45;
      castPenumbra.scale.set(pScale, 1, pScale);
      castPenumbra.position.set(
        0.16 + heightOverPaper * 0.42,
        0.0018 - dentDepth * 0.4,
        0.12 + heightOverPaper * 0.26
      );

      // Grounded soft shadow on walnut desk directly under the resting stamp in Proof scene
      restingShadow.position.set(
        camState.restPos.x + 0.06,
        DESK_Y + 0.003,
        camState.restPos.z + 0.05
      );
      restingShadow.rotation.y = camState.restRotY;
      restingShadowMat.opacity = restShadowFactor * 0.78;

      // Stamped ink spreads from center during firm press and remains crisp as stamp lifts & parks
      const inkSpread = smoothStep(0.42, 0.57, p);
      inkUniforms.uReveal.value = inkSpread * 0.98;
      inkUniforms.uOpacity.value = smoothStep(0.41, 0.49, p);
      inkMesh.position.y = 0.004 - dentDepth * 0.72;

      // Smooth cinematic camera glide from Set/Press framing -> closer, higher Proof flat-lay-3/4 framing
      const camT = smoothStep(0.52, 0.94, p);
      camera.position.lerpVectors(camState.startPos, camState.endPos, camT);
      const look = new THREE.Vector3().lerpVectors(
        camState.startTarget,
        camState.endTarget,
        camT
      );
      camera.lookAt(look);
      camera.updateMatrixWorld(true);
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();

      // Expose exact real-bounds projected pixel metrics for automated multi-viewport verification
      const rect = container.getBoundingClientRect();
      const cw = rect.width || window.innerWidth;
      const ch = rect.height || window.innerHeight;
      const headerEl = document.querySelector("header");
      const headerBottom = headerEl
        ? Math.ceil(headerEl.getBoundingClientRect().bottom)
        : 72;

      stampGroup.updateMatrixWorld(true);
      const liveStampBox = new THREE.Box3().setFromObject(stampGroup);
      const sNdc = projectBoxNdc(camera, liveStampBox);
      // Also project the exact crown apex point (world top of rounded walnut handle) so clearance telemetry
      // reflects the true handle top rather than an inflated axis-aligned Box3 corner!
      const crownWorld = new THREE.Vector3(0, STAMP_TOP_LOCAL, 0).applyMatrix4(
        stampGroup.matrixWorld
      );
      const crownNdc = crownWorld.project(camera);
      const stampTopViewportPx = rect.top + ((1 - crownNdc.y) * 0.5) * ch;
      const stampLeftPx = rect.left + ((sNdc.minX + 1) * 0.5) * cw;
      const stampRightPx = rect.left + ((sNdc.maxX + 1) * 0.5) * cw;

      const livePaperBox = new THREE.Box3(
        new THREE.Vector3(-paperW * 0.5, -0.02, -paperD * 0.5),
        new THREE.Vector3(paperW * 0.5, 0.01, paperD * 0.5)
      );
      const pNdc = projectBoxNdc(camera, livePaperBox);
      const paperLeftPx = rect.left + ((pNdc.minX + 1) * 0.5) * cw;

      const dieL = new THREE.Vector3(-DIE_W * 0.5, 0.004, 0).project(camera);
      const dieR = new THREE.Vector3(DIE_W * 0.5, 0.004, 0).project(camera);
      const impWidthPct =
        (((dieR.x - dieL.x) * 0.5 * cw) / Math.max(1, window.innerWidth)) * 100;

      const ds = renderer.domElement.dataset;
      ds.clearancePx = String(Math.round(stampTopViewportPx - headerBottom));
      ds.stampTopPx = String(Math.round(stampTopViewportPx));
      ds.stampLeftPx = String(Math.round(stampLeftPx));
      ds.stampRightPx = String(Math.round(stampRightPx));
      ds.paperLeftPx = String(Math.round(paperLeftPx));
      ds.impressionWidthPct = String(Math.round(impWidthPct));
    };

    const resize = () => {
      if (disposed || !container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      recomputeCameraBounds(w, h);
      updateSceneForProgress(currentP);
      renderer.render(scene, camera);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();
    onSceneReadyRef.current?.();

    const tick = () => {
      rafId = 0;
      if (disposed || !activeRef.current || document.hidden) return;
      const targetP = clamp01(progressRef.current ?? 0);
      const diff = targetP - currentP;
      if (Math.abs(diff) > 0.00035) {
        currentP += diff * 0.22;
        updateSceneForProgress(currentP);
        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentP = targetP;
        updateSceneForProgress(currentP);
        renderer.render(scene, camera);
      }
    };

    const kickRender = () => {
      if (disposed || !activeRef.current || document.hidden) return;
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    kickRenderRef.current = kickRender;

    const onScroll = () => kickRender();
    const onVisibility = () => {
      if (!document.hidden && activeRef.current) kickRender();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    kickRender();

    return () => {
      disposed = true;
      kickRenderRef.current = null;
      inkTextureUpdaterRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();

      walnutBundle.dispose();
      envTex.dispose();
      deskGeo.dispose();
      deskMat.dispose();
      deskTex.albedo.dispose();
      deskTex.normal.dispose();
      deskTex.roughness.dispose();
      paperGeo.dispose();
      paperMat.dispose();
      paperTex.albedo.dispose();
      paperTex.bump.dispose();
      paperEdgeGeo.dispose();
      paperEdgeMat.dispose();
      paperShadowGeo.dispose();
      paperShadowMat.dispose();
      paperShadowTex.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      castPenumbraGeo.dispose();
      castPenumbraMat.dispose();
      restingShadowGeo.dispose();
      restingShadowMat.dispose();
      stampShadowTex.dispose();
      inkGeo.dispose();
      inkMat.dispose();
      inkTexture.dispose();
      renderer.dispose();
    };
  }, [progressRef, onFallbackNeeded]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="h-full w-full"
    />
  );
}
