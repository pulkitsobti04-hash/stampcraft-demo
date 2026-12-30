import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface Stamp3DAssetBundle {
  root: THREE.Group;
  particles: THREE.Object3D[];
  dispose: () => void;
  /** True when the model is authored in the normalized 2.8-unit Studio-Hero-matched space */
  heroMatched?: boolean;
}

export function createRoundedRectShape(
  w: number,
  h: number,
  r: number
): THREE.Shape {
  const radius = Math.min(r, w / 2 - 0.004, h / 2 - 0.004);
  const x = -w / 2;
  const y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + h - radius);
  shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  shape.lineTo(x + radius, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

export function createStudioBeveledBox(
  w: number,
  h: number,
  d: number,
  cornerRadius: number,
  bevel = 0.032
): THREE.BufferGeometry {
  const safeBevel = Math.min(bevel, w * 0.35, h * 0.35, d * 0.35);
  const innerW = Math.max(0.015, w - safeBevel * 2);
  const innerD = Math.max(0.015, d - safeBevel * 2);
  const innerH = Math.max(0.012, h - safeBevel * 2);
  const shape = createRoundedRectShape(
    innerW,
    innerD,
    Math.max(0.008, cornerRadius - safeBevel)
  );
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: safeBevel,
    bevelThickness: safeBevel,
    curveSegments: 20,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

/** Procedural directional brushed-metal roughness + tangent-space normal maps. */
export function createBrushedMetalMaps(): {
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rCanvas = document.createElement("canvas");
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d");

  const nCanvas = document.createElement("canvas");
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d");

  if (rCtx && nCtx) {
    const rImg = rCtx.createImageData(size, size);
    const nImg = nCtx.createImageData(size, size);
    const heights = new Float32Array(size);
    for (let y = 0; y < size; y++) {
      heights[y] =
        0.5 +
        Math.sin(y * 1.45) * 0.16 +
        Math.cos(y * 5.1) * 0.12 +
        Math.sin(y * 12.7) * 0.09 +
        Math.cos(y * 27.3) * 0.06;
    }

    let seed = 9187;
    for (let y = 0; y < size; y++) {
      const hPrev = heights[(y - 1 + size) % size];
      const hNext = heights[(y + 1) % size];
      const dy = (hNext - hPrev) * 2.8;
      const ny = Math.max(0, Math.min(255, Math.round(128 + dy * 127)));
      const baseR = Math.round(138 + (heights[y] - 0.5) * 96);

      for (let x = 0; x < size; x++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const streak = ((seed >>> 26) - 32) * 0.42;
        const rv = Math.max(82, Math.min(220, Math.round(baseR + streak)));
        const idx = (y * size + x) * 4;
        rImg.data[idx] = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;

        nImg.data[idx] = 128;
        nImg.data[idx + 1] = ny;
        nImg.data[idx + 2] = 255;
        nImg.data[idx + 3] = 255;
      }
    }
    rCtx.putImageData(rImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
  }

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.2, 3.2);
  roughnessMap.anisotropy = 8;

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3.2, 3.2);
  normalMap.anisotropy = 8;

  return { roughnessMap, normalMap };
}

export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const { roughnessMap, normalMap } = createBrushedMetalMaps();
  normalMap.dispose();
  return roughnessMap;
}

/** Procedural bead-blasted polymer / matte rubber micro-grain roughness + normal maps. */
export function createMicroGrainMaps(): {
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 256;
  const rCanvas = document.createElement("canvas");
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d");

  const nCanvas = document.createElement("canvas");
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d");

  if (rCtx && nCtx) {
    const hBuf = new Float32Array(size * size);
    let seed = 1337;
    for (let i = 0; i < hBuf.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      hBuf[i] = (seed >>> 24) / 255;
    }

    const rImg = rCtx.createImageData(size, size);
    const nImg = nCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        const hL = hBuf[y * size + ((x - 1 + size) % size)];
        const hR = hBuf[y * size + ((x + 1) % size)];
        const hU = hBuf[((y - 1 + size) % size) * size + x];
        const hD = hBuf[((y + 1) % size) * size + x];
        const dx = (hR - hL) * 0.45;
        const dy = (hD - hU) * 0.45;
        const rv = Math.round(135 + (hBuf[i] - 0.5) * 48);
        const idx = i * 4;
        rImg.data[idx] = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;

        nImg.data[idx] = Math.max(0, Math.min(255, Math.round(128 + dx * 127)));
        nImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dy * 127)));
        nImg.data[idx + 2] = 255;
        nImg.data[idx + 3] = 255;
      }
    }
    rCtx.putImageData(rImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
  }

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(4, 4);

  return { roughnessMap, normalMap };
}

export function createMicroGrainTexture(): THREE.CanvasTexture {
  const { roughnessMap, normalMap } = createMicroGrainMaps();
  normalMap.dispose();
  return roughnessMap;
}

/**
 * Generates an organic liquid-sheet alpha mask with small stretched surface-tension holes
 * so wide splash sheets look like real high-speed ruptured fluid films.
 */
export function createLiquidSheetAlphaMap(
  holes: { u: number; v: number; rx: number; ry: number; rot?: number }[] = [
    { u: 0.28, v: 0.52, rx: 0.042, ry: 0.11, rot: 0.25 },
    { u: 0.54, v: 0.46, rx: 0.055, ry: 0.13, rot: -0.2 },
    { u: 0.72, v: 0.55, rx: 0.036, ry: 0.095, rot: 0.35 },
  ]
): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    for (const hole of holes) {
      ctx.save();
      ctx.translate(hole.u * w, hole.v * h);
      ctx.rotate(hole.rot ?? 0);
      const grad = ctx.createRadialGradient(
        0,
        0,
        Math.min(hole.rx * w, hole.ry * h) * 0.55,
        0,
        0,
        Math.max(hole.rx * w, hole.ry * h)
      );
      grad.addColorStop(0, "#000000");
      grad.addColorStop(0.75, "#000000");
      grad.addColorStop(1, "#ffffff");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, hole.rx * w, hole.ry * h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export interface LiquidSheetCrest {
  t: number;
  amp: number;
  side: 1 | -1;
  width?: number;
  /** Optional smooth fluid forward/back curl along the curve tangent */
  curl?: number;
  /** Optional out-of-plane sweep for 3D organic crown tip lift */
  lift?: number;
}

/**
 * Builds a continuous, thin translucent liquid splash sheet where EVERY crown tip
 * grows smoothly and organically directly out of the sheet rim (zero bolted-on sticks).
 */
export function createThinLiquidSheet(
  points: THREE.Vector3[],
  options: {
    baseWidth: number;
    thickness?: number;
    twistTurns?: number;
    phase?: number;
    scallopAmp?: number;
    crests?: LiquidSheetCrest[];
    material: THREE.Material;
    tubularSegments?: number;
  }
): THREE.Mesh {
  const {
    baseWidth,
    thickness = 0.015,
    twistTurns = 0.45,
    phase = 0,
    scallopAmp = 0.36,
    crests = [],
    material,
    tubularSegments = 76,
  } = options;

  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const crossSegs = 18;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const tVec = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const bVec = new THREE.Vector3();
  const rotN = new THREE.Vector3();
  const rotB = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    tVec.copy(frames.tangents[i]);
    nVec.copy(frames.normals[i]);
    bVec.copy(frames.binormals[i]);

    const twist = t * Math.PI * 2 * twistTurns + phase;
    const ct = Math.cos(twist);
    const st = Math.sin(twist);
    rotN.copy(nVec).multiplyScalar(ct).addScaledVector(bVec, st);
    rotB.copy(bVec).multiplyScalar(ct).addScaledVector(nVec, -st);

    // Smooth pointed-teardrop envelope so both sheet ends taper organically to fine fluid tips
    const envelope = Math.pow(Math.sin(t * Math.PI), 0.58);

    let topEdge =
      1.0 +
      scallopAmp *
        (0.52 * Math.sin(t * 15.0 + phase) +
          0.32 * Math.cos(t * 27.0 - phase) +
          0.16 * Math.sin(t * 43.0));
    let botEdge =
      1.0 +
      scallopAmp *
        (0.48 * Math.cos(t * 17.0 - phase) +
          0.34 * Math.sin(t * 31.0 + phase) +
          0.18 * Math.cos(t * 41.0));

    let topCurl = 0;
    let botCurl = 0;
    let topLift = 0;
    let botLift = 0;

    for (const c of crests) {
      const w = c.width ?? 0.045;
      const dist = (t - c.t) / w;
      const g = Math.exp(-dist * dist);
      // Smooth fluid crest pull with rounded liquid-tension lip
      const bump = c.amp * (0.62 * g + 0.38 * g * g);
      const curlVal = (c.curl ?? 0.065) * g;
      const liftVal = (c.lift ?? 0.035) * g;
      if (c.side > 0) {
        topEdge += bump;
        topCurl += curlVal;
        topLift += liftVal;
      } else {
        botEdge += bump;
        botCurl += curlVal;
        botLift += liftVal;
      }
    }

    const halfWTop = Math.max(0.006, baseWidth * 0.5 * envelope * topEdge);
    const halfWBot = Math.max(0.006, baseWidth * 0.5 * envelope * botEdge);
    const localThick = Math.max(0.0045, thickness * 1.35 * (0.45 + 0.55 * envelope));

    for (let j = 0; j <= crossSegs; j++) {
      const uCross = j / crossSegs;
      const theta = uCross * Math.PI * 2;
      const s = Math.cos(theta); // -1 (bot edge) .. +1 (top edge)
      const sideSin = Math.sin(theta);

      const span = s >= 0 ? s * halfWTop : s * halfWBot;
      const rimMask = Math.pow(Math.abs(s), 2.2);
      const tangentPull = (s >= 0 ? topCurl : botCurl) * rimMask;
      const normalLift = (s >= 0 ? topLift : botLift) * rimMask;

      // Sculpted volumetric capillary rim bead along edges + subtle organic surface ripples
      const rimBead = 0.52 + 1.55 * Math.pow(Math.abs(s), 2.6);
      const surfaceRipple =
        Math.sin(t * 28.0 + s * 3.8 + phase) * localThick * 0.34 * (1.0 - s * s);
      const thickOff = sideSin * localThick * rimBead;
      const cup = (1.0 - s * s) * localThick * 1.65 + surfaceRipple;

      const vx =
        pt.x +
        rotN.x * span +
        rotB.x * (thickOff + cup + normalLift) +
        tVec.x * tangentPull;
      const vy =
        pt.y +
        rotN.y * span +
        rotB.y * (thickOff + cup + normalLift) +
        tVec.y * tangentPull;
      const vz =
        pt.z +
        rotN.z * span +
        rotB.z * (thickOff + cup + normalLift) +
        tVec.z * tangentPull;

      positions.push(vx, vy, vz);
      uvs.push(t, (s + 1) * 0.5);
    }
  }

  const ringStride = crossSegs + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < crossSegs; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return new THREE.Mesh(geo, material);
}

/**
 * Single-draw-call instanced droplets helper with smooth 16x14 wet specular geometry
 * and organic radial surface-tension elongation.
 */
export function createInstancedDroplets(
  specs: readonly (readonly [number, number, number, number])[],
  material: THREE.Material
): THREE.InstancedMesh {
  const baseGeo = new THREE.SphereGeometry(1, 16, 14);
  const inst = new THREE.InstancedMesh(baseGeo, material, specs.length);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < specs.length; i++) {
    const [x, y, z, r] = specs[i];
    dummy.position.set(x, y, z);
    const len = Math.hypot(x, y, z) || 1;
    const dir = new THREE.Vector3(x / len, y / len, z / len);
    dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const stretch = 1.06 + (i % 3) * 0.16;
    dummy.scale.set(r * 0.92, r * stretch, r * 0.92);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.userData.skipMerge = true;
  return inst;
}

/**
 * Builds a sleek, organically curving 3D liquid whip / filament tendril that tapers
 * from a thick fluid root to a delicate neck and swells slightly into a glossy droplet tip.
 * Breaks up the "ribbon" silhouette into dynamic high-speed commercial liquid photography.
 */
export function createLiquidWhipTendril(
  points: THREE.Vector3[],
  options: {
    startRadius: number;
    endRadius?: number;
    tipBulb?: number;
    segments?: number;
    radialSegments?: number;
    material: THREE.Material;
  }
): THREE.Mesh {
  const {
    startRadius,
    endRadius = startRadius * 0.22,
    tipBulb = startRadius * 0.62,
    segments = 28,
    radialSegments = 10,
    material,
  } = options;

  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const bVec = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, pt);
    nVec.copy(frames.normals[i]);
    bVec.copy(frames.binormals[i]);

    // Taper smoothly along the whip, then form a subtle glossy teardrop bulb near t = 0.93
    const baseR = THREE.MathUtils.lerp(startRadius, endRadius, Math.pow(t, 0.72));
    const bulbMask = Math.exp(-Math.pow((t - 0.93) / 0.065, 2));
    const tipClose = t > 0.97 ? Math.max(0.001, (1 - t) / 0.03) : 1.0;
    const r = (baseR + tipBulb * bulbMask) * tipClose;

    for (let j = 0; j <= radialSegments; j++) {
      const a = (j / radialSegments) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      positions.push(
        pt.x + (nVec.x * ca + bVec.x * sa) * r,
        pt.y + (nVec.y * ca + bVec.y * sa) * r,
        pt.z + (nVec.z * ca + bVec.z * sa) * r
      );
      uvs.push(t, j / radialSegments);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

/**
 * Creates a cinematic high-speed glossy liquid material with a zero-overhead Fresnel
 * backlit translucency shader (single-pass, 60fps — zero multi-pass transmission cost).
 * Deep saturated ink cores transition into glowing jewel-toned backlit rims with wet mirror speculars.
 */
export function createCinematicLiquidMaterial(options: {
  coreColor: number;
  rimColor: number;
  rimStrength?: number;
  subsurfaceStrength?: number;
  opacity?: number;
  metalness?: number;
  roughness?: number;
  doubleSide?: boolean;
  alphaMap?: THREE.Texture | null;
  alphaTest?: number;
}): THREE.MeshPhysicalMaterial {
  const {
    coreColor,
    rimColor,
    rimStrength = 1.05,
    subsurfaceStrength = 0.28,
    opacity = 0.92,
    metalness = 0.08,
    roughness = 0.022,
    doubleSide = false,
    alphaMap = null,
    alphaTest = 0,
  } = options;

  const rimVec = new THREE.Color(rimColor);

  const mat = new THREE.MeshPhysicalMaterial({
    color: coreColor,
    roughness,
    metalness,
    transparent: opacity < 0.99 || Boolean(alphaMap),
    opacity,
    clearcoat: 1.0,
    clearcoatRoughness: 0.012,
    ior: 1.48,
    reflectivity: 1.0,
    envMapIntensity: 2.1,
    alphaMap: alphaMap ?? undefined,
    alphaTest,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });

  const cacheKey = `cinematic-liquid-v1-${rimColor.toString(16)}-${rimStrength.toFixed(2)}-${subsurfaceStrength.toFixed(2)}`;
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLiquidRimColor = { value: rimVec };
    shader.uniforms.uLiquidRimStrength = { value: rimStrength };
    shader.uniforms.uLiquidSubsurface = { value: subsurfaceStrength };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform vec3 uLiquidRimColor;
uniform float uLiquidRimStrength;
uniform float uLiquidSubsurface;`
      )
      .replace(
        "#include <opaque_fragment>",
        `float _liqNdotV = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
float _liqFresnel = pow(1.0 - _liqNdotV, 2.25);
float _liqSub = pow(1.0 - _liqNdotV, 1.15) * 0.48 + pow(_liqNdotV, 1.6) * 0.14;
outgoingLight += uLiquidRimColor * (_liqFresnel * uLiquidRimStrength + _liqSub * uLiquidSubsurface);
#include <opaque_fragment>`
      );
  };

  return mat;
}

/**
 * Optical crystal-clear injection-molded acrylic material using a lightweight single-pass
 * Fresnel edge shader: crystal clear through the flat faces, luminous glass-white at edges.
 */
export function createCrystalAcrylicMaterial(options?: {
  tint?: number;
  baseAlpha?: number;
  edgeAlpha?: number;
  rimGlow?: number;
}): THREE.MeshPhysicalMaterial {
  const tint = options?.tint ?? 0xe4f0ff;
  const baseAlpha = options?.baseAlpha ?? 0.12;
  const edgeAlpha = options?.edgeAlpha ?? 0.62;
  const rimGlow = options?.rimGlow ?? 0.58;

  const mat = new THREE.MeshPhysicalMaterial({
    color: tint,
    roughness: 0.035,
    metalness: 0.06,
    transparent: true,
    opacity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    ior: 1.5,
    envMapIntensity: 2.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const cacheKey = `crystal-acrylic-v1-${baseAlpha.toFixed(2)}-${edgeAlpha.toFixed(2)}`;
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBaseAlpha = { value: baseAlpha };
    shader.uniforms.uEdgeAlpha = { value: edgeAlpha };
    shader.uniforms.uRimGlow = { value: rimGlow };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uBaseAlpha;
uniform float uEdgeAlpha;
uniform float uRimGlow;`
      )
      .replace(
        "#include <opaque_fragment>",
        `float _acrNdotV = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
float _acrEdge = pow(1.0 - _acrNdotV, 2.15);
outgoingLight += vec3(0.84, 0.92, 1.0) * (_acrEdge * uRimGlow);
diffuseColor.a = clamp(uBaseAlpha + _acrEdge * uEdgeAlpha, 0.08, 0.88);
#include <opaque_fragment>`
      );
  };

  return mat;
}

export function createCoilSpring(
  radius: number,
  height: number,
  turns: number,
  wireRadius: number,
  material: THREE.Material
): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const steps = Math.max(24, Math.round(turns * 14));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        Math.cos(angle) * radius,
        (t - 0.5) * height,
        Math.sin(angle) * radius
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, steps, wireRadius, 6, false);
  return new THREE.Mesh(geo, material);
}

/** Soft baked radial contact-shadow / ambient-occlusion disc (zero shadow-map cost). */
export function createSoftContactShadow(
  radiusX = 0.52,
  radiusZ = 0.26,
  opacity = 0.32
): { mesh: THREE.Mesh; texture: THREE.CanvasTexture } {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, `rgba(12, 10, 8, ${opacity})`);
    grad.addColorStop(0.5, `rgba(12, 10, 8, ${opacity * 0.52})`);
    grad.addColorStop(1, "rgba(12, 10, 8, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.skipMerge = true;
  return { mesh, texture };
}

/**
 * Merges static single-material meshes inside `root` into one BufferGeometry per material.
 * Dramatically cuts WebGL draw calls (~80 -> ~8) with zero visual changes!
 */
export function optimizeStampModel(root: THREE.Group): void {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const buckets = new Map<
    THREE.Material,
    { meshes: THREE.Mesh[]; geos: THREE.BufferGeometry[] }
  >();

  const candidates: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      !(obj instanceof THREE.InstancedMesh) &&
      !obj.userData.skipMerge &&
      !Array.isArray(obj.material)
    ) {
      candidates.push(obj);
    }
  });

  for (const mesh of candidates) {
    const mat = mesh.material as THREE.Material;
    let bucket = buckets.get(mat);
    if (!bucket) {
      bucket = { meshes: [], geos: [] };
      buckets.set(mat, bucket);
    }

    const cloned = mesh.geometry.index
      ? mesh.geometry.toNonIndexed()
      : mesh.geometry.clone();

    // Normalize attributes so mergeGeometries never fails across mixed primitives
    if (!cloned.attributes.normal) {
      cloned.computeVertexNormals();
    }
    if (!cloned.attributes.uv) {
      const count = cloned.attributes.position.count;
      cloned.setAttribute(
        "uv",
        new THREE.BufferAttribute(new Float32Array(count * 2), 2)
      );
    }
    // Strip any extra mismatched attributes (e.g. tangent/color)
    for (const key of Object.keys(cloned.attributes)) {
      if (key !== "position" && key !== "normal" && key !== "uv") {
        cloned.deleteAttribute(key);
      }
    }

    const relMatrix = new THREE.Matrix4().multiplyMatrices(
      invRoot,
      mesh.matrixWorld
    );
    cloned.applyMatrix4(relMatrix);

    bucket.meshes.push(mesh);
    bucket.geos.push(cloned);
  }

  for (const [mat, bucket] of buckets.entries()) {
    if (bucket.geos.length < 2) {
      bucket.geos.forEach((g) => g.dispose());
      continue;
    }

    const merged = mergeGeometries(bucket.geos, false);
    bucket.geos.forEach((g) => g.dispose());
    if (!merged) continue;

    // Remove and dispose original individual meshes
    for (const oldMesh of bucket.meshes) {
      oldMesh.parent?.remove(oldMesh);
      oldMesh.geometry.dispose();
    }

    const mergedMesh = new THREE.Mesh(merged, mat);
    root.add(mergedMesh);
  }
}

export function createSharedStudioMaterials() {
  const brushed = createBrushedMetalMaps();
  const grain = createMicroGrainMaps();

  // Authentic CNC brushed stainless steel (rich silver-to-dark reflections, never plastic)
  const brushedSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0xb2bcc9,
    roughness: 0.21,
    metalness: 0.95,
    roughnessMap: brushed.roughnessMap,
    normalMap: brushed.normalMap,
    normalScale: new THREE.Vector2(0.36, 0.36),
    clearcoat: 0.22,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.45,
  });

  const chromeTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8eff8,
    roughness: 0.08,
    metalness: 1.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.75,
  });

  const darkRubberMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    roughness: 0.84,
    metalness: 0.04,
    roughnessMap: grain.roughnessMap,
    normalMap: grain.normalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
  });

  const seamDarkMat = new THREE.MeshStandardMaterial({
    color: 0x07090e,
    roughness: 0.62,
    metalness: 0.22,
  });

  // Crystal-clear optical acrylic with Fresnel rim highlighting (zero transmission overhead)
  const clearAcrylicMat = createCrystalAcrylicMaterial();

  return {
    textures: [
      brushed.roughnessMap,
      brushed.normalMap,
      grain.roughnessMap,
      grain.normalMap,
    ] as THREE.Texture[],
    brushedTex: brushed.roughnessMap,
    brushedNormalTex: brushed.normalMap,
    microGrainTex: grain.roughnessMap,
    microGrainNormalTex: grain.normalMap,
    brushedSteelMat,
    chromeTrimMat,
    darkRubberMat,
    seamDarkMat,
    clearAcrylicMat,
  };
}

export function createDisposer(
  root: THREE.Group,
  textures: THREE.Texture[]
): () => void {
  return () => {
    const materials = new Set<THREE.Material>();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => materials.add(m));
        } else {
          materials.add(obj.material);
        }
      }
    });
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };
}
