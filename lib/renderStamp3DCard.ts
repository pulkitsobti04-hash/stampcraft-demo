import * as THREE from "three";
import { StampUniverse } from "./stampUniverses";

export interface Stamp3DAssetBundle {
  root: THREE.Group;
  particles: THREE.Object3D[];
  dispose: () => void;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const radius = Math.min(r, w / 2 - 0.01, h / 2 - 0.01);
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
  bevel = 0.055
): THREE.BufferGeometry {
  const innerW = Math.max(0.05, w - bevel * 2);
  const innerD = Math.max(0.05, d - bevel * 2);
  const innerH = Math.max(0.02, h - bevel * 2);
  const shape = createRoundedRectShape(
    innerW,
    innerD,
    Math.max(0.015, cornerRadius - bevel)
  );
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    bevelEnabled: true,
    bevelSegments: 7,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 28,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

/** Procedural fine brushed-metal lathe striations for bump + roughness maps. */
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#888888";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 1) {
      const n =
        118 +
        Math.sin(y * 1.9) * 24 +
        Math.cos(y * 5.3) * 18 +
        Math.sin(y * 13.7) * 14;
      const v = Math.max(40, Math.min(220, Math.round(n)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 512, 1);
    }
    for (let i = 0; i < 180; i++) {
      const y = (i * 37) % 512;
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.18)";
      ctx.fillRect(0, y, 512, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/** Procedural fine bead-blasted anodized / soft-touch surface micro-grain. */
function createMicroGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const img = ctx.createImageData(256, 256);
    let seed = 1337;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = 108 + ((seed >>> 24) % 44);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/** High-resolution 1024x1024 layered oiled walnut hardwood cathedral grain. */
export function createWalnutGrainTexture(
  vertical = false
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    if (vertical) {
      ctx.translate(512, 512);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-512, -512);
    }
    const baseGrad = ctx.createLinearGradient(0, 0, 0, 1024);
    baseGrad.addColorStop(0, "#4c2916");
    baseGrad.addColorStop(0.35, "#3b1e0f");
    baseGrad.addColorStop(0.68, "#522d18");
    baseGrad.addColorStop(1, "#3e2111");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Rich cathedral hardwood rings and wavy dark streaks
    for (let i = 0; i < 280; i++) {
      const y = (i / 280) * 1024;
      ctx.strokeStyle =
        i % 5 === 0
          ? "rgba(16, 6, 2, 0.66)"
          : i % 5 === 1
            ? "rgba(122, 70, 36, 0.44)"
            : i % 5 === 2
              ? "rgba(26, 11, 4, 0.52)"
              : i % 5 === 3
                ? "rgba(156, 98, 56, 0.24)"
                : "rgba(62, 31, 14, 0.4)";
      ctx.lineWidth = 1.4 + (i % 5) * 1.1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        310,
        y + Math.sin(i * 0.28) * 24 + Math.cos(i * 0.11) * 12,
        710,
        y - Math.cos(i * 0.31) * 22 + Math.sin(i * 0.15) * 10,
        1024,
        y + Math.sin(i * 0.18) * 6
      );
      ctx.stroke();
    }

    // Fine open hardwood pores for tactile bump realism
    ctx.fillStyle = "rgba(14, 5, 1, 0.52)";
    for (let p = 0; p < 760; p++) {
      const px = (p * 113) % 1024;
      const py = (p * 227) % 1024;
      ctx.fillRect(px, py, 14 + (p % 22), 1.8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Builds a wide sculpted twisted liquid sheet ribbon with helical roll & teardrop crest tip. */
function createSculptedFluidRibbon(
  points: THREE.Vector3[],
  maxRadius: number,
  material: THREE.Material,
  options?: {
    ribbonAspect?: number; // wider flat fluid sheet look (default 2.2)
    twistTurns?: number;
    addTeardropTip?: boolean;
  }
): THREE.Group {
  const aspect = options?.ribbonAspect ?? 2.15;
  const twistTurns = options?.twistTurns ?? 0.65;
  const addTip = options?.addTeardropTip ?? true;

  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points);
  const tubularSegments = 76;
  const radialSegments = 18;
  const geo = new THREE.TubeGeometry(
    curve,
    tubularSegments,
    maxRadius,
    radialSegments,
    false
  );

  const pos = geo.attributes.position;
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const offset = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    const arch = Math.pow(Math.sin(t * Math.PI), 0.58);
    // Multi-frequency wave undulation mimicking real fluid splash rim
    const wave =
      0.76 +
      0.28 * Math.sin(t * 15.0) +
      0.14 * Math.cos(t * 27.0) +
      0.08 * Math.sin(t * 42.0);
    const scale = Math.max(0.08, arch * wave);
    const twistAngle = t * Math.PI * 2 * twistTurns;

    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j;
      const theta = (j / radialSegments) * Math.PI * 2 + twistAngle;
      // Sculpted flattened sheet profile: wide sharp fluid rim on two sides, thin core
      const sheetScale =
        1.0 + ((aspect - 1.0) * 0.5) * Math.cos(theta * 2) + 0.14 * Math.cos(theta * 3);
      vertex.fromBufferAttribute(pos, idx);
      offset.copy(vertex).sub(center).multiplyScalar(scale * sheetScale);
      pos.setXYZ(
        idx,
        center.x + offset.x,
        center.y + offset.y,
        center.z + offset.z
      );
    }
  }
  geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo, material));

  if (addTip && points.length >= 2) {
    const endPt = points[points.length - 1];
    const prevPt = points[points.length - 2];
    const dir = new THREE.Vector3().subVectors(endPt, prevPt).normalize();
    const beadGeo = new THREE.SphereGeometry(maxRadius * 0.54, 22, 22);
    beadGeo.scale(0.82, 1.38, 0.82); // Organic elongated teardrop bead
    const bead = new THREE.Mesh(beadGeo, material);
    bead.position.copy(endPt).addScaledVector(dir, maxRadius * 0.22);
    bead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    group.add(bead);
  }

  return group;
}

/** Builds a precision helical stainless steel coil spring (for Cobalt Press internals). */
function createCoilSpring(
  radius: number,
  height: number,
  turns: number,
  wireRadius: number,
  material: THREE.Material
): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const steps = turns * 18;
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
  const geo = new THREE.TubeGeometry(curve, steps, wireRadius, 8, false);
  return new THREE.Mesh(geo, material);
}

/**
 * Builds an ultra-detailed commercial-studio 3D twin of each Higgsfield Studio Hero stamp:
 * - High-res 1024px cathedral walnut grain, brushed lathe metal & bead-blasted anodized maps
 * - Sculpted concave handle flutes, chamfered collars, internal stainless springs, carved rubber dies
 * - Wide twisted fluid splash sheets + branching splash fingers + elongated teardrop beads
 */
export function buildCinematicStampGroup(
  universe: StampUniverse
): Stamp3DAssetBundle {
  const root = new THREE.Group();
  const particles: THREE.Object3D[] = [];

  const brushedTex = createBrushedMetalTexture();
  const microGrainTex = createMicroGrainTexture();
  const walnutHorizTex = createWalnutGrainTexture(false);
  const walnutVertTex = createWalnutGrainTexture(true);

  const textures: THREE.Texture[] = [
    brushedTex,
    microGrainTex,
    walnutHorizTex,
    walnutVertTex,
  ];

  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x101217,
    roughness: 0.44,
    metalness: 0.16,
    clearcoat: 0.16,
    clearcoatRoughness: 0.36,
    bumpMap: microGrainTex,
    bumpScale: 0.004,
  });

  const seamDarkMat = new THREE.MeshStandardMaterial({
    color: 0x040507,
    roughness: 0.94,
    metalness: 0.0,
  });

  const darkRubberMat = new THREE.MeshStandardMaterial({
    color: 0x221717,
    roughness: 0.84,
    metalness: 0.03,
    bumpMap: microGrainTex,
    bumpScale: 0.007,
  });

  const brushedSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce2eb,
    roughness: 0.2,
    metalness: 0.96,
    bumpMap: brushedTex,
    bumpScale: 0.0085,
    roughnessMap: brushedTex,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22,
  });

  const chromeTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f4fa,
    roughness: 0.08,
    metalness: 1.0,
    clearcoat: 0.4,
  });

  const brushedBrassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdab45e,
    roughness: 0.22,
    metalness: 0.95,
    bumpMap: brushedTex,
    bumpScale: 0.009,
    roughnessMap: brushedTex,
    clearcoat: 0.22,
    clearcoatRoughness: 0.2,
  });

  const darkWalnutBlockMat = new THREE.MeshPhysicalMaterial({
    map: walnutHorizTex,
    bumpMap: walnutHorizTex,
    bumpScale: 0.017,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.26,
    clearcoatRoughness: 0.32,
  });

  const darkWalnutHandleMat = new THREE.MeshPhysicalMaterial({
    map: walnutVertTex,
    bumpMap: walnutVertTex,
    bumpScale: 0.016,
    roughness: 0.4,
    metalness: 0.02,
    clearcoat: 0.3,
    clearcoatRoughness: 0.3,
  });

  const clearAcrylicMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    roughness: 0.04,
    metalness: 0.0,
    transmission: 0.86,
    ior: 1.49,
    thickness: 0.42,
    transparent: true,
    opacity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });

  const clearGlassDropMat = new THREE.MeshPhysicalMaterial({
    color: 0xeafff7,
    roughness: 0.015,
    metalness: 0.04,
    transmission: 0.94,
    ior: 1.43,
    thickness: 0.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
  });

  const stampBody = new THREE.Group();
  root.add(stampBody);

  if (universe.id === "emerald-flash") {
    const emeraldGripMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f3f2f,
      roughness: 0.4,
      metalness: 0.09,
      clearcoat: 0.28,
      clearcoatRoughness: 0.3,
      bumpMap: microGrainTex,
      bumpScale: 0.0045,
    });
    const emeraldSplashMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b4b33,
      roughness: 0.035,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      reflectivity: 1.0,
    });

    // Upper matte obsidian rectangular housing + precision top chamfer seat
    const baseUpper = new THREE.Mesh(
      createStudioBeveledBox(1.9, 0.56, 1.26, 0.18, 0.075),
      obsidianMat
    );
    baseUpper.position.y = -0.49;
    baseUpper.castShadow = true;
    baseUpper.receiveShadow = true;
    stampBody.add(baseUpper);

    // Subtle dark AO recess ring where collar seats into obsidian housing
    const seatRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.58, 0.025, 72),
      seamDarkMat
    );
    seatRing.position.y = -0.21;
    stampBody.add(seatRing);

    // Crisp recessed parting seam groove
    const baseSeam = new THREE.Mesh(
      createStudioBeveledBox(1.82, 0.055, 1.18, 0.14, 0.01),
      seamDarkMat
    );
    baseSeam.position.y = -0.78;
    stampBody.add(baseSeam);

    // Lower beveled obsidian skirt
    const baseLower = new THREE.Mesh(
      createStudioBeveledBox(1.88, 0.2, 1.24, 0.16, 0.035),
      obsidianMat
    );
    baseLower.position.y = -0.9;
    stampBody.add(baseLower);

    // Underside flash gel die window with precision border frame
    const gelDie = new THREE.Mesh(
      createStudioBeveledBox(1.56, 0.045, 0.94, 0.06, 0.01),
      emeraldSplashMat
    );
    gelDie.position.y = -1.01;
    stampBody.add(gelDie);

    // Precision 3-step machined brushed stainless steel collar with chrome highlight bevels
    const collarFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.51, 0.555, 0.11, 72),
      brushedSteelMat
    );
    collarFlange.position.y = -0.165;
    collarFlange.receiveShadow = true;
    stampBody.add(collarFlange);

    const collarChromeLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.51, 0.012, 12, 72),
      chromeTrimMat
    );
    collarChromeLip.rotation.x = Math.PI / 2;
    collarChromeLip.position.y = -0.11;
    stampBody.add(collarChromeLip);

    const collarGroove = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.028, 72),
      seamDarkMat
    );
    collarGroove.position.y = -0.1;
    stampBody.add(collarGroove);

    const collarMain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.452, 0.486, 0.22, 72),
      brushedSteelMat
    );
    collarMain.position.y = 0.015;
    collarMain.receiveShadow = true;
    stampBody.add(collarMain);

    const collarTopAo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.45, 0.025, 72),
      seamDarkMat
    );
    collarTopAo.position.y = 0.12;
    stampBody.add(collarTopAo);

    // Sculpted pear ergonomic forest-emerald handle with lush concave thumb scoops
    const handleProfile = new THREE.SplineCurve([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.435, 0.0),
      new THREE.Vector2(0.445, 0.2),
      new THREE.Vector2(0.515, 0.54),
      new THREE.Vector2(0.595, 0.96),
      new THREE.Vector2(0.565, 1.26),
      new THREE.Vector2(0.38, 1.41),
      new THREE.Vector2(0.001, 1.46),
    ]);
    const handleGeo = new THREE.LatheGeometry(handleProfile.getPoints(48), 96);
    const hPos = handleGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const vx = hPos.getX(i);
      const vy = hPos.getY(i);
      const vz = hPos.getZ(i);
      const r = Math.hypot(vx, vz);
      if (r > 0.05 && vy > 0.3 && vy < 1.34) {
        const angle = Math.atan2(vz, vx);
        const vFactor = Math.pow(Math.sin(((vy - 0.3) / 1.04) * Math.PI), 0.85);
        const lobe = Math.pow(Math.max(0, Math.cos(angle * 2)), 2.0);
        const indent = 1.0 - 0.145 * vFactor * lobe;
        hPos.setXYZ(i, vx * indent * 1.05, vy, vz * indent * 0.9);
      } else {
        hPos.setXYZ(i, vx * 1.05, vy, vz * 0.9);
      }
    }
    handleGeo.computeVertexNormals();

    const handle = new THREE.Mesh(handleGeo, emeraldGripMat);
    handle.position.y = 0.115;
    handle.castShadow = true;
    stampBody.add(handle);

    stampBody.rotation.set(0.18, -0.34, -0.22);

    // Wide sculpted liquid emerald splash crown + branching fluid fingers
    const mainCrown = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.48, 0.28, 0.06),
        new THREE.Vector3(-1.32, -0.58, 0.46),
        new THREE.Vector3(-0.34, -1.16, 0.64),
        new THREE.Vector3(0.78, -1.08, 0.38),
        new THREE.Vector3(1.44, -0.34, -0.02),
        new THREE.Vector3(1.22, 0.38, -0.22),
      ],
      0.145,
      emeraldSplashMat,
      { ribbonAspect: 2.45, twistTurns: 0.7 }
    );
    const frontWave = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-0.88, -0.94, 0.56),
        new THREE.Vector3(-0.14, -1.26, 0.76),
        new THREE.Vector3(0.56, -1.08, 0.58),
      ],
      0.105,
      emeraldSplashMat,
      { ribbonAspect: 2.3, addTeardropTip: false }
    );
    const fingerL1 = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.26, -0.44, 0.42),
        new THREE.Vector3(-1.62, -0.18, 0.58),
        new THREE.Vector3(-1.74, 0.18, 0.36),
      ],
      0.068,
      emeraldSplashMat
    );
    const fingerL2 = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.02, -0.84, 0.54),
        new THREE.Vector3(-1.46, -0.78, 0.66),
        new THREE.Vector3(-1.68, -0.62, 0.52),
      ],
      0.052,
      emeraldSplashMat
    );
    const fingerR1 = createSculptedFluidRibbon(
      [
        new THREE.Vector3(0.84, -0.94, 0.36),
        new THREE.Vector3(1.36, -0.76, 0.48),
        new THREE.Vector3(1.68, -0.46, 0.24),
      ],
      0.072,
      emeraldSplashMat
    );
    const fingerR2 = createSculptedFluidRibbon(
      [
        new THREE.Vector3(1.28, -0.22, 0.04),
        new THREE.Vector3(1.62, 0.02, 0.22),
        new THREE.Vector3(1.72, 0.28, 0.14),
      ],
      0.052,
      emeraldSplashMat
    );
    root.add(mainCrown, frontWave, fingerL1, fingerL2, fingerR1, fingerR2);

    // Refractive crystal droplets + micro emerald spray
    [
      [-1.06, 0.58, 0.36, 0.092, clearGlassDropMat],
      [1.24, 0.56, 0.22, 0.076, clearGlassDropMat],
      [-0.96, -1.08, 0.6, 0.086, clearGlassDropMat],
      [0.98, -0.94, 0.48, 0.054, emeraldSplashMat],
      [-1.56, 0.42, 0.28, 0.044, emeraldSplashMat],
      [1.54, -0.18, 0.38, 0.036, emeraldSplashMat],
      [-1.42, -0.96, 0.46, 0.034, emeraldSplashMat],
      [0.42, -1.34, 0.62, 0.038, emeraldSplashMat],
    ].forEach(([x, y, z, r, mat]) => {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(r as number, 22, 22),
        mat as THREE.Material
      );
      drop.position.set(x as number, y as number, z as number);
      root.add(drop);
      particles.push(drop);
    });
  } else if (universe.id === "walnut-craft") {
    const caramelSplashMat = new THREE.MeshPhysicalMaterial({
      color: 0xa45d24,
      roughness: 0.04,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
    });
    const espressoSplashMat = new THREE.MeshPhysicalMaterial({
      color: 0x1c0a03,
      roughness: 0.035,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
    });

    // Crisp mitered dark walnut mount block (1024px cathedral grain)
    const blockBase = new THREE.Mesh(
      createStudioBeveledBox(2.26, 0.44, 1.2, 0.08, 0.072),
      darkWalnutBlockMat
    );
    blockBase.position.y = -0.58;
    blockBase.castShadow = true;
    blockBase.receiveShadow = true;
    stampBody.add(blockBase);

    // Charcoal foam shock-absorbing cushion layer
    const foamLayer = new THREE.Mesh(
      createStudioBeveledBox(2.14, 0.09, 1.1, 0.04, 0.015),
      obsidianMat
    );
    foamLayer.position.y = -0.83;
    stampBody.add(foamLayer);

    // Deep-etched reddish-charcoal vulcanized rubber die + raised border + text ribs
    const rubberPlate = new THREE.Mesh(
      createStudioBeveledBox(2.08, 0.06, 1.04, 0.03, 0.01),
      darkRubberMat
    );
    rubberPlate.position.y = -0.9;
    stampBody.add(rubberPlate);

    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 0.035, 0.078),
        darkRubberMat
      );
      rib.position.set(0, -0.945, r * 0.18);
      stampBody.add(rib);
    }

    // Recessed brass ferrule seat + machined solid brushed gold brass ferrule
    const brassSeat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.36, 0.025, 72),
      seamDarkMat
    );
    brassSeat.position.y = -0.36;
    stampBody.add(brassSeat);

    const ferrule = new THREE.Mesh(
      new THREE.CylinderGeometry(0.285, 0.328, 0.34, 72),
      brushedBrassMat
    );
    ferrule.position.y = -0.22;
    ferrule.receiveShadow = true;
    stampBody.add(ferrule);

    const ferruleLowerLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.328, 0.012, 12, 72),
      brushedBrassMat
    );
    ferruleLowerLip.rotation.x = Math.PI / 2;
    ferruleLowerLip.position.y = -0.375;
    stampBody.add(ferruleLowerLip);

    const ferruleUpperLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.286, 0.01, 12, 72),
      brushedBrassMat
    );
    ferruleUpperLip.rotation.x = Math.PI / 2;
    ferruleUpperLip.position.y = -0.055;
    stampBody.add(ferruleUpperLip);

    // Vertical-grain lathe-turned dark walnut hourglass knob handle
    const knobCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.275, 0.0),
      new THREE.Vector2(0.225, 0.26),
      new THREE.Vector2(0.215, 0.54),
      new THREE.Vector2(0.375, 0.96),
      new THREE.Vector2(0.485, 1.3),
      new THREE.Vector2(0.435, 1.58),
      new THREE.Vector2(0.22, 1.74),
      new THREE.Vector2(0.001, 1.78),
    ]);
    const handle = new THREE.Mesh(
      new THREE.LatheGeometry(knobCurve.getPoints(52), 72),
      darkWalnutHandleMat
    );
    handle.position.y = -0.1;
    handle.castShadow = true;
    stampBody.add(handle);

    stampBody.position.y = -0.1;
    stampBody.rotation.set(0.22, -0.38, -0.22);

    // Sculpted caramel-left & dark-espresso-right fluid crowns with branching whips
    const caramelMain = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.42, 0.08, 0.22),
        new THREE.Vector3(-1.38, -0.78, 0.48),
        new THREE.Vector3(-0.56, -1.04, 0.58),
        new THREE.Vector3(0.08, -0.88, 0.28),
      ],
      0.125,
      caramelSplashMat,
      { ribbonAspect: 2.4, twistTurns: 0.6 }
    );
    const caramelWhip1 = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.34, -0.58, 0.44),
        new THREE.Vector3(-1.68, -0.4, 0.58),
        new THREE.Vector3(-1.76, -0.1, 0.44),
      ],
      0.064,
      caramelSplashMat
    );
    const caramelWhip2 = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.02, -0.92, 0.56),
        new THREE.Vector3(-1.38, -1.06, 0.66),
        new THREE.Vector3(-1.58, -0.98, 0.54),
      ],
      0.048,
      caramelSplashMat
    );
    const espressoMain = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-0.18, -0.94, 0.44),
        new THREE.Vector3(0.66, -1.16, 0.5),
        new THREE.Vector3(1.44, -0.52, 0.24),
        new THREE.Vector3(1.26, 0.24, -0.16),
      ],
      0.132,
      espressoSplashMat,
      { ribbonAspect: 2.5, twistTurns: -0.65 }
    );
    const espressoWhip1 = createSculptedFluidRibbon(
      [
        new THREE.Vector3(1.24, -0.68, 0.34),
        new THREE.Vector3(1.58, -0.22, 0.44),
        new THREE.Vector3(1.48, 0.38, 0.26),
      ],
      0.068,
      espressoSplashMat
    );
    const espressoWhip2 = createSculptedFluidRibbon(
      [
        new THREE.Vector3(0.72, -1.1, 0.48),
        new THREE.Vector3(1.22, -1.04, 0.52),
        new THREE.Vector3(1.54, -0.82, 0.38),
      ],
      0.052,
      espressoSplashMat
    );
    root.add(
      caramelMain,
      caramelWhip1,
      caramelWhip2,
      espressoMain,
      espressoWhip1,
      espressoWhip2
    );

    [
      [-1.24, 0.38, 0.32, 0.065, caramelSplashMat],
      [1.3, 0.48, 0.2, 0.06, caramelSplashMat],
      [0.88, 0.16, 0.4, 0.056, espressoSplashMat],
      [-0.78, 0.18, 0.44, 0.042, espressoSplashMat],
      [-1.64, 0.12, 0.38, 0.036, caramelSplashMat],
      [1.64, 0.08, 0.32, 0.038, espressoSplashMat],
      [0.34, -1.28, 0.54, 0.036, espressoSplashMat],
    ].forEach(([x, y, z, r, mat]) => {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(r as number, 20, 20),
        mat as THREE.Material
      );
      drop.position.set(x as number, y as number, z as number);
      root.add(drop);
      particles.push(drop);
    });
  } else if (universe.id === "cobalt-press") {
    const cobaltCapMat = new THREE.MeshPhysicalMaterial({
      color: 0x204488,
      roughness: 0.42,
      metalness: 0.08,
      clearcoat: 0.24,
      clearcoatRoughness: 0.36,
      bumpMap: microGrainTex,
      bumpScale: 0.0045,
    });
    const cobaltSplashMat = new THREE.MeshPhysicalMaterial({
      color: 0x153d94,
      roughness: 0.035,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
    });

    // Twin precision CNC brushed aluminum side pillars
    const armGeo = createStudioBeveledBox(0.24, 1.66, 0.88, 0.11, 0.036);
    const leftArm = new THREE.Mesh(armGeo, brushedSteelMat);
    leftArm.position.set(-0.92, 0.18, 0);
    leftArm.castShadow = true;
    leftArm.receiveShadow = true;
    const rightArm = new THREE.Mesh(armGeo, brushedSteelMat);
    rightArm.position.set(0.92, 0.18, 0);
    rightArm.castShadow = true;
    rightArm.receiveShadow = true;
    stampBody.add(leftArm, rightArm);

    // Recessed matte black side grip pockets with tactile grip ribs
    const pocketGeo = createStudioBeveledBox(0.05, 1.02, 0.5, 0.03, 0.01);
    const pocketL = new THREE.Mesh(pocketGeo, obsidianMat);
    pocketL.position.set(-1.03, 0.2, 0);
    const pocketR = new THREE.Mesh(pocketGeo, obsidianMat);
    pocketR.position.set(1.03, 0.2, 0);
    stampBody.add(pocketL, pocketR);

    for (let g = -4; g <= 4; g++) {
      const ribGeo = new THREE.BoxGeometry(0.024, 0.042, 0.42);
      const ribL = new THREE.Mesh(ribGeo, seamDarkMat);
      ribL.position.set(-1.052, 0.2 + g * 0.095, 0);
      const ribR = new THREE.Mesh(ribGeo, seamDarkMat);
      ribR.position.set(1.052, 0.2 + g * 0.095, 0);
      stampBody.add(ribL, ribR);
    }

    // Horizontal CNC brushed aluminum crossbar + chrome pivot pins
    const crossbar = new THREE.Mesh(
      createStudioBeveledBox(1.66, 0.16, 0.72, 0.04, 0.02),
      brushedSteelMat
    );
    crossbar.position.set(0, -0.08, 0);
    stampBody.add(crossbar);

    // Twin visible internal stainless steel return coil springs + guide pins!
    const springL = createCoilSpring(0.09, 0.46, 6, 0.018, chromeTrimMat);
    springL.position.set(-0.56, 0.22, 0);
    const springR = createCoilSpring(0.09, 0.46, 6, 0.018, chromeTrimMat);
    springR.position.set(0.56, 0.22, 0);
    const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.54, 16);
    const rodL = new THREE.Mesh(rodGeo, chromeTrimMat);
    rodL.position.set(-0.56, 0.22, 0);
    const rodR = new THREE.Mesh(rodGeo, chromeTrimMat);
    rodR.position.set(0.56, 0.22, 0);
    stampBody.add(springL, springR, rodL, rodR);

    // Curved-crown contoured royal-cobalt ergonomic push cap + recessed rim groove
    const capGeo = createStudioBeveledBox(1.62, 0.72, 0.84, 0.22, 0.1);
    const cPos = capGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const cx = cPos.getX(i);
      const cy = cPos.getY(i);
      const cz = cPos.getZ(i);
      const archLift = (1 - Math.min(1, (cx * cx) / 0.85)) * 0.12;
      const crownScale = cy > 0 ? archLift : archLift * 0.25;
      cPos.setXYZ(i, cx, cy + crownScale, cz);
    }
    capGeo.computeVertexNormals();
    const capMesh = new THREE.Mesh(capGeo, cobaltCapMat);
    capMesh.position.set(0, 0.78, 0);
    capMesh.castShadow = true;
    stampBody.add(capMesh);

    // Internal dark ink pad cartridge housing
    const cartridge = new THREE.Mesh(
      createStudioBeveledBox(1.56, 0.22, 0.68, 0.05, 0.02),
      obsidianMat
    );
    cartridge.position.set(0, -0.28, 0);
    stampBody.add(cartridge);

    // Crystal-clear refractive injection-molded acrylic lower open alignment frame + corner ribs
    const acrylicWallL = new THREE.Mesh(
      createStudioBeveledBox(0.14, 0.96, 0.84, 0.05, 0.015),
      clearAcrylicMat
    );
    acrylicWallL.position.set(-0.76, -0.82, 0);
    const acrylicWallR = new THREE.Mesh(
      createStudioBeveledBox(0.14, 0.96, 0.84, 0.05, 0.015),
      clearAcrylicMat
    );
    acrylicWallR.position.set(0.76, -0.82, 0);
    const acrylicBaseRim = new THREE.Mesh(
      createStudioBeveledBox(1.72, 0.12, 0.92, 0.08, 0.02),
      clearAcrylicMat
    );
    acrylicBaseRim.position.set(0, -1.24, 0);
    stampBody.add(acrylicWallL, acrylicWallR, acrylicBaseRim);

    // Molded acrylic vertical alignment corner pillars for authentic optical refraction
    [
      [-0.78, -0.82, 0.36],
      [-0.78, -0.82, -0.36],
      [0.78, -0.82, 0.36],
      [0.78, -0.82, -0.36],
    ].forEach(([px, py, pz]) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.9, 14),
        clearAcrylicMat
      );
      pillar.position.set(px, py, pz);
      stampBody.add(pillar);
    });

    // Dark rubber stamp plate visible inside acrylic open alignment frame
    const diePlate = new THREE.Mesh(
      createStudioBeveledBox(1.36, 0.09, 0.62, 0.04, 0.015),
      darkRubberMat
    );
    diePlate.position.set(0, -1.14, 0);
    stampBody.add(diePlate);

    stampBody.position.y = 0.05;
    stampBody.rotation.set(0.16, 0.36, 0.14);

    // Wide sculpted royal-cobalt liquid wave + branching fluid fingers
    const cobaltWave = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.4, -0.86, -0.14),
        new THREE.Vector3(-1.44, -0.2, 0.5),
        new THREE.Vector3(-0.34, 0.04, 0.74),
        new THREE.Vector3(0.84, 0.38, 0.58),
        new THREE.Vector3(1.44, 0.96, -0.06),
        new THREE.Vector3(0.76, 1.28, -0.34),
      ],
      0.138,
      cobaltSplashMat,
      { ribbonAspect: 2.5, twistTurns: 0.75 }
    );
    const cobaltCrest = createSculptedFluidRibbon(
      [
        new THREE.Vector3(0.28, 0.22, 0.68),
        new THREE.Vector3(1.2, 0.52, 0.64),
        new THREE.Vector3(1.62, 0.84, 0.32),
      ],
      0.076,
      cobaltSplashMat
    );
    const cobaltUpperFork = createSculptedFluidRibbon(
      [
        new THREE.Vector3(0.96, 0.58, 0.36),
        new THREE.Vector3(1.46, 0.92, 0.32),
        new THREE.Vector3(1.68, 1.18, 0.12),
      ],
      0.052,
      cobaltSplashMat
    );
    const cobaltLowerCurl = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.42, -0.24, 0.46),
        new THREE.Vector3(-1.68, -0.58, 0.24),
        new THREE.Vector3(-1.18, -1.08, 0.2),
      ],
      0.072,
      cobaltSplashMat
    );
    const cobaltLeftWhip = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.38, -0.22, 0.48),
        new THREE.Vector3(-1.66, 0.02, 0.44),
        new THREE.Vector3(-1.74, 0.24, 0.26),
      ],
      0.048,
      cobaltSplashMat
    );
    root.add(
      cobaltWave,
      cobaltCrest,
      cobaltUpperFork,
      cobaltLowerCurl,
      cobaltLeftWhip
    );

    [
      [0.64, 1.32, 0.24, 0.068],
      [-1.18, 0.24, 0.6, 0.062],
      [1.28, 0.2, 0.5, 0.068],
      [1.58, 1.08, 0.18, 0.048],
      [-1.56, -0.84, 0.34, 0.04],
      [0.24, 0.38, 0.78, 0.036],
    ].forEach(([x, y, z, r]) => {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(r, 20, 20),
        cobaltSplashMat
      );
      drop.position.set(x, y, z);
      root.add(drop);
      particles.push(drop);
    });
  } else {
    const crimsonAnodizedMat = new THREE.MeshPhysicalMaterial({
      color: 0x941a20,
      roughness: 0.26,
      metalness: 0.56,
      clearcoat: 0.38,
      clearcoatRoughness: 0.22,
      bumpMap: microGrainTex,
      bumpScale: 0.0038,
    });
    const crimsonSplashMat = new THREE.MeshPhysicalMaterial({
      color: 0x8e0b16,
      roughness: 0.028,
      metalness: 0.06,
      transmission: 0.38,
      ior: 1.39,
      thickness: 0.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
    });

    // Matte obsidian cylindrical barrel with precision cap groove & underside red rubber die
    const barrelUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 0.74, 0.78, 72),
      obsidianMat
    );
    barrelUpper.position.y = -0.59;
    barrelUpper.castShadow = true;
    barrelUpper.receiveShadow = true;
    stampBody.add(barrelUpper);

    const barrelGroove = new THREE.Mesh(
      new THREE.CylinderGeometry(0.708, 0.708, 0.032, 72),
      seamDarkMat
    );
    barrelGroove.position.y = -0.99;
    stampBody.add(barrelGroove);

    const barrelCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.73, 0.71, 0.18, 72),
      obsidianMat
    );
    barrelCap.position.y = -1.09;
    stampBody.add(barrelCap);

    const roundDie = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.04, 64),
      crimsonAnodizedMat
    );
    roundDie.position.y = -1.19;
    stampBody.add(roundDie);

    const shoulder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.74, 0.14, 72),
      obsidianMat
    );
    shoulder.position.y = -0.13;
    stampBody.add(shoulder);

    // Flared concave brushed gold brass waist collar with machined trim lips
    const brassCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.625, 0.0),
      new THREE.Vector2(0.545, 0.16),
      new THREE.Vector2(0.495, 0.34),
      new THREE.Vector2(0.475, 0.45),
    ]);
    const brassWaist = new THREE.Mesh(
      new THREE.LatheGeometry(brassCurve.getPoints(36), 72),
      brushedBrassMat
    );
    brassWaist.position.y = -0.07;
    brassWaist.receiveShadow = true;
    stampBody.add(brassWaist);

    const brassBottomLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.625, 0.011, 12, 72),
      brushedBrassMat
    );
    brassBottomLip.rotation.x = Math.PI / 2;
    brassBottomLip.position.y = -0.068;
    stampBody.add(brassBottomLip);

    const brassTopAo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.465, 0.475, 0.022, 72),
      seamDarkMat
    );
    brassTopAo.position.y = 0.38;
    stampBody.add(brassTopAo);

    // Sculpted metallic crimson anodized dome handle matching crimson.jpg stepped flare ridge
    const domeCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.475, 0.0),
      new THREE.Vector2(0.515, 0.35),
      new THREE.Vector2(0.665, 0.68),
      new THREE.Vector2(0.675, 1.03),
      new THREE.Vector2(0.56, 1.29),
      new THREE.Vector2(0.28, 1.41),
      new THREE.Vector2(0.001, 1.45),
    ]);
    const domeGrip = new THREE.Mesh(
      new THREE.LatheGeometry(domeCurve.getPoints(48), 72),
      crimsonAnodizedMat
    );
    domeGrip.position.y = 0.37;
    domeGrip.castShadow = true;
    stampBody.add(domeGrip);

    stampBody.position.y = -0.14;
    stampBody.rotation.set(0.18, -0.32, -0.28);

    // Swirling multi-strand translucent ruby liquid splash crown
    const crimsonMain = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.26, 0.56, 0.12),
        new THREE.Vector3(-1.34, -0.34, 0.6),
        new THREE.Vector3(-0.28, -0.78, 0.94),
        new THREE.Vector3(0.9, -0.62, 0.66),
        new THREE.Vector3(1.44, 0.14, 0.08),
        new THREE.Vector3(1.16, 0.7, -0.26),
      ],
      0.132,
      crimsonSplashMat,
      { ribbonAspect: 2.5, twistTurns: 0.7 }
    );
    const crimsonFrontCrest = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-0.76, -0.64, 0.82),
        new THREE.Vector3(0.06, -0.92, 0.98),
        new THREE.Vector3(0.72, -0.7, 0.78),
      ],
      0.088,
      crimsonSplashMat,
      { ribbonAspect: 2.2, addTeardropTip: false }
    );
    const crimsonTendrilL = createSculptedFluidRibbon(
      [
        new THREE.Vector3(-1.14, -0.18, 0.54),
        new THREE.Vector3(-1.6, 0.1, 0.38),
        new THREE.Vector3(-1.46, 0.62, 0.24),
      ],
      0.068,
      crimsonSplashMat
    );
    const crimsonTendrilR = createSculptedFluidRibbon(
      [
        new THREE.Vector3(0.9, -0.58, 0.64),
        new THREE.Vector3(1.44, -0.36, 0.52),
        new THREE.Vector3(1.7, 0.08, 0.28),
      ],
      0.066,
      crimsonSplashMat
    );
    const crimsonBackWhip = createSculptedFluidRibbon(
      [
        new THREE.Vector3(1.14, 0.04, 0.28),
        new THREE.Vector3(1.52, 0.38, 0.22),
        new THREE.Vector3(1.42, 0.74, 0.04),
      ],
      0.05,
      crimsonSplashMat
    );
    root.add(
      crimsonMain,
      crimsonFrontCrest,
      crimsonTendrilL,
      crimsonTendrilR,
      crimsonBackWhip
    );

    [
      [-1.14, 0.7, 0.26, 0.07],
      [1.3, 0.52, 0.24, 0.062],
      [0.64, -1.0, 0.72, 0.064],
      [-0.84, -0.92, 0.76, 0.054],
      [-1.58, -0.14, 0.48, 0.038],
      [1.62, -0.26, 0.42, 0.04],
    ].forEach(([x, y, z, r]) => {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(r, 20, 20),
        crimsonSplashMat
      );
      drop.position.set(x, y, z);
      root.add(drop);
      particles.push(drop);
    });
  }

  const dispose = () => {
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

  return { root, particles, dispose };
}
