import * as THREE from "three";
import {
  Stamp3DAssetBundle,
  createCinematicLiquidMaterial,
  createDisposer,
  createInstancedDroplets,
  createLiquidWhipTendril,
  createSharedStudioMaterials,
  createStudioBeveledBox,
  createThinLiquidSheet,
  optimizeStampModel,
} from "../sharedMaterials";

/**
 * Generates rich oiled American black walnut cathedral wood grain albedo, roughness &
 * normal maps with fine wood pores and warm chestnut-amber highlights.
 */
function createNaturalWalnutMaps(vertical = false): {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const cCanvas = document.createElement("canvas");
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext("2d");

  const nCanvas = document.createElement("canvas");
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d");

  const rCanvas = document.createElement("canvas");
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d");

  if (cCtx && nCtx && rCtx) {
    if (vertical) {
      for (const ctx of [cCtx, nCtx, rCtx]) {
        ctx.translate(512, 512);
        ctx.rotate(Math.PI / 2);
        ctx.translate(-512, -512);
      }
    }

    // Deep rich American black walnut cocoa-brown matching Studio Hero PNG (zero red-orange cast!)
    const grad = cCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, "#4c3222");
    grad.addColorStop(0.28, "#352116");
    grad.addColorStop(0.58, "#593b28");
    grad.addColorStop(0.84, "#3b2519");
    grad.addColorStop(1, "#4a3020");
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    nCtx.fillStyle = "rgb(128,128,255)";
    nCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = "rgb(108,108,108)";
    rCtx.fillRect(0, 0, size, size);

    // Rich layered cathedral grain veins in deep espresso & understated muted walnut
    for (let i = 0; i < 310; i++) {
      const y = (i / 310) * size;
      cCtx.strokeStyle =
        i % 6 === 0
          ? "rgba(20, 11, 6, 0.72)"
          : i % 6 === 1
            ? "rgba(116, 82, 56, 0.36)"
            : i % 6 === 2
              ? "rgba(32, 18, 10, 0.6)"
              : i % 6 === 3
                ? "rgba(136, 98, 68, 0.24)"
                : i % 6 === 4
                  ? "rgba(56, 36, 23, 0.44)"
                  : "rgba(24, 13, 7, 0.54)";
      cCtx.lineWidth = 1.4 + (i % 4) * 1.25;
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      const cp1y = y + Math.sin(i * 0.22) * 32 + Math.cos(i * 0.11) * 12;
      const cp2y = y - Math.cos(i * 0.26) * 28 + Math.sin(i * 0.15) * 12;
      cCtx.bezierCurveTo(320, cp1y, 700, cp2y, size, y + Math.sin(i * 0.16) * 7);
      cCtx.stroke();

      nCtx.strokeStyle =
        i % 2 === 0 ? "rgba(128, 162, 255, 0.48)" : "rgba(128, 96, 255, 0.48)";
      nCtx.lineWidth = 1.5;
      nCtx.beginPath();
      nCtx.moveTo(0, y);
      nCtx.bezierCurveTo(320, cp1y, 700, cp2y, size, y + Math.sin(i * 0.16) * 7);
      nCtx.stroke();

      // Open dark pores are slightly rougher than satin oiled grain ridges
      rCtx.strokeStyle =
        i % 3 === 0 ? "rgba(155, 155, 155, 0.42)" : "rgba(88, 88, 88, 0.38)";
      rCtx.lineWidth = 2.0;
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.bezierCurveTo(320, cp1y, 700, cp2y, size, y + Math.sin(i * 0.16) * 7);
      rCtx.stroke();
    }

    // Fine authentic open walnut grain pores
    cCtx.fillStyle = "rgba(22, 8, 2, 0.56)";
    rCtx.fillStyle = "rgba(195, 195, 195, 0.55)";
    for (let p = 0; p < 950; p++) {
      const px = (p * 113) % size;
      const py = (p * 227) % size;
      const len = 14 + (p % 26);
      cCtx.fillRect(px, py, len, 1.5);
      rCtx.fillRect(px, py, len, 1.8);
    }
  }

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = 8;

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  return { colorMap, normalMap, roughnessMap };
}

export interface WalnutCraftModelOptions {
  includeSplash?: boolean;
  upright?: boolean;
}

/**
 * 02 WALNUT HERITAGE — Cinematic luxury 360° 3D model aligned 1:1 with Studio Hero:
 * - Hand-oiled American walnut handle & beveled mount block with satin clearcoat grain modulation
 * - Solid CNC-turned brushed champagne-brass ferrule with fine lathe-turned chamfer rings
 * - Cushion foam + vulcanized oxblood-charcoal rubber die plate with crisp underside ribs
 * - Backlit molten caramel (left) & glossy dark espresso (right) fluid waves + organic whips
 */
export function buildWalnutCraftModel(
  options: WalnutCraftModelOptions = {}
): Stamp3DAssetBundle {
  const { includeSplash = true, upright = false } = options;
  const root = new THREE.Group();
  const stampBody = new THREE.Group();
  root.add(stampBody);

  const shared = createSharedStudioMaterials();
  const walnutH = createNaturalWalnutMaps(false);
  const walnutV = createNaturalWalnutMaps(true);
  const textures: THREE.Texture[] = [
    ...shared.textures,
    walnutH.colorMap,
    walnutH.normalMap,
    walnutH.roughnessMap,
    walnutV.colorMap,
    walnutV.normalMap,
    walnutV.roughnessMap,
  ];

  const walnutBlockMat = new THREE.MeshPhysicalMaterial({
    map: walnutH.colorMap,
    normalMap: walnutH.normalMap,
    roughnessMap: walnutH.roughnessMap,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.34,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.28,
  });

  const walnutHandleMat = new THREE.MeshPhysicalMaterial({
    map: walnutV.colorMap,
    normalMap: walnutV.normalMap,
    roughnessMap: walnutV.roughnessMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.44,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.35,
  });

  // Solid lathe-turned polished champagne-gold brass matching Studio Hero PNG
  const satinBrassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4d884,
    roughness: 0.14,
    metalness: 0.88,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.2, 0.2),
    clearcoat: 0.48,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.95,
  });

  const polishedBrassTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xfae296,
    roughness: 0.08,
    metalness: 0.99,
    clearcoat: 0.55,
    clearcoatRoughness: 0.08,
    envMapIntensity: 2.0,
  });

  const thinRubberMat = new THREE.MeshStandardMaterial({
    color: 0x261817,
    roughness: 0.84,
    metalness: 0.04,
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.28, 0.28),
  });

  // Backlit molten honey-caramel liquid (left) & glossy dark espresso syrup (right)
  const caramelSheetMat = createCinematicLiquidMaterial({
    coreColor: 0x8f4712,
    rimColor: 0xffb856,
    rimStrength: 1.35,
    subsurfaceStrength: 0.38,
    opacity: 0.93,
    metalness: 0.06,
    roughness: 0.022,
    doubleSide: true,
  });

  const caramelStrandMat = createCinematicLiquidMaterial({
    coreColor: 0x9c4f16,
    rimColor: 0xffc066,
    rimStrength: 1.4,
    subsurfaceStrength: 0.4,
    opacity: 0.96,
    metalness: 0.08,
    roughness: 0.018,
  });

  const espressoSheetMat = createCinematicLiquidMaterial({
    coreColor: 0x1b0903,
    rimColor: 0xb8581c,
    rimStrength: 1.2,
    subsurfaceStrength: 0.26,
    opacity: 0.95,
    metalness: 0.12,
    roughness: 0.018,
    doubleSide: true,
  });

  const espressoStrandMat = createCinematicLiquidMaterial({
    coreColor: 0x210c04,
    rimColor: 0xc96422,
    rimStrength: 1.25,
    subsurfaceStrength: 0.28,
    opacity: 0.97,
    metalness: 0.12,
    roughness: 0.016,
  });

  // =========================================================================
  // 1. BEVELED WALNUT MOUNT BLOCK + FOAM & VULCANIZED RUBBER DIE
  // =========================================================================
  const blockBase = new THREE.Mesh(
    createStudioBeveledBox(1.48, 0.29, 0.78, 0.06, 0.048),
    walnutBlockMat
  );
  blockBase.position.y = -0.34;
  stampBody.add(blockBase);

  // Subtle recessed dark seat collar under the brass ferrule for crisp shadow grounding
  const woodSeatShadow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.236, 0.016, 64),
    shared.seamDarkMat
  );
  woodSeatShadow.position.y = -0.194;
  stampBody.add(woodSeatShadow);

  // Thin dark cushion layer
  const foamLayer = new THREE.Mesh(
    createStudioBeveledBox(1.41, 0.042, 0.72, 0.025, 0.008),
    shared.seamDarkMat
  );
  foamLayer.position.y = -0.505;
  stampBody.add(foamLayer);

  // Thin vulcanized rubber die + raised text ribs
  const rubberPlate = new THREE.Mesh(
    createStudioBeveledBox(1.38, 0.038, 0.69, 0.02, 0.007),
    thinRubberMat
  );
  rubberPlate.position.y = -0.542;
  stampBody.add(rubberPlate);

  for (let r = -2; r <= 2; r++) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.022, 0.046),
      thinRubberMat
    );
    rib.position.set(0, -0.57, r * 0.11);
    stampBody.add(rib);
  }

  // =========================================================================
  // 2. SOLID CNC-TURNED BRUSHED BRASS FERRULE WITH LATHE CHAMFER RINGS
  // =========================================================================
  const ferrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.216, 0.226, 72),
    satinBrassMat
  );
  ferrule.position.y = -0.095;
  stampBody.add(ferrule);

  const ferruleLipLow = new THREE.Mesh(
    new THREE.TorusGeometry(0.216, 0.0085, 14, 72),
    polishedBrassTrimMat
  );
  ferruleLipLow.rotation.x = Math.PI / 2;
  ferruleLipLow.position.y = -0.203;

  const ferruleMicroGroove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.204, 0.205, 0.011, 72),
    shared.seamDarkMat
  );
  ferruleMicroGroove.position.y = -0.155;

  const ferruleLipHigh = new THREE.Mesh(
    new THREE.TorusGeometry(0.196, 0.008, 14, 72),
    polishedBrassTrimMat
  );
  ferruleLipHigh.rotation.x = Math.PI / 2;
  ferruleLipHigh.position.y = 0.015;

  const ferruleTopShadow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.188, 0.192, 0.014, 64),
    shared.seamDarkMat
  );
  ferruleTopShadow.position.y = 0.022;
  stampBody.add(ferruleLipLow, ferruleMicroGroove, ferruleLipHigh, ferruleTopShadow);

  // =========================================================================
  // 3. HAND-TURNED WALNUT HANDLE (SILKY HIGH-RES LATHE PROFILE)
  // =========================================================================
  const knobCurve = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.202, 0.11),
    new THREE.Vector2(0.154, 0.33),
    new THREE.Vector2(0.168, 0.54),
    new THREE.Vector2(0.246, 0.76),
    new THREE.Vector2(0.286, 0.96),
    new THREE.Vector2(0.244, 1.1),
    new THREE.Vector2(0.126, 1.17),
    new THREE.Vector2(0.001, 1.192),
  ]);
  const handle = new THREE.Mesh(
    new THREE.LatheGeometry(knobCurve.getPoints(64), 96),
    walnutHandleMat
  );
  handle.position.y = 0.012;
  stampBody.add(handle);

  // Exact 1:1 silhouette scale, position & tilt matching Studio Hero PNG
  if (!upright) {
    stampBody.scale.setScalar(0.84);
    stampBody.position.set(-0.01, -0.09, 0);
    stampBody.rotation.set(0.22, -0.38, -0.33);
  }

  // =========================================================================
  // 4. BACKLIT CARAMEL (LEFT) & ESPRESSO (RIGHT) FLUID WAVES + ORGANIC WHIPS
  // =========================================================================
  if (includeSplash) {
    const caramelMain = createThinLiquidSheet(
      [
        new THREE.Vector3(-0.88, 0.02, 0.14),
        new THREE.Vector3(-0.9, -0.44, 0.26),
        new THREE.Vector3(-0.46, -0.7, 0.32),
        new THREE.Vector3(-0.04, -0.58, 0.2),
      ],
      {
        baseWidth: 0.24,
        thickness: 0.014,
        twistTurns: 0.45,
        phase: 0.7,
        scallopAmp: 0.44,
        crests: [
          { t: 0.22, amp: 0.78, side: 1, width: 0.05, curl: -0.08, lift: 0.04 },
          { t: 0.46, amp: 0.86, side: -1, width: 0.055, curl: -0.06, lift: 0.05 },
          { t: 0.72, amp: 0.72, side: -1, width: 0.05, curl: 0.05, lift: 0.04 },
        ],
        material: caramelSheetMat,
        tubularSegments: 72,
      }
    );

    const caramelBackRight = createThinLiquidSheet(
      [
        new THREE.Vector3(0.32, -0.3, -0.16),
        new THREE.Vector3(0.64, -0.1, -0.2),
        new THREE.Vector3(0.84, 0.28, -0.22),
      ],
      {
        baseWidth: 0.18,
        thickness: 0.012,
        twistTurns: -0.3,
        phase: 0.5,
        scallopAmp: 0.42,
        crests: [
          { t: 0.62, amp: 0.78, side: 1, width: 0.06, curl: 0.08, lift: 0.04 },
        ],
        material: caramelSheetMat,
        tubularSegments: 48,
      }
    );

    const espressoMain = createThinLiquidSheet(
      [
        new THREE.Vector3(-0.16, -0.58, 0.26),
        new THREE.Vector3(0.24, -0.9, 0.28),
        new THREE.Vector3(0.76, -0.68, 0.18),
        new THREE.Vector3(0.96, -0.14, 0.02),
        new THREE.Vector3(0.7, 0.14, -0.12),
      ],
      {
        baseWidth: 0.25,
        thickness: 0.015,
        twistTurns: -0.58,
        phase: 1.0,
        scallopAmp: 0.44,
        crests: [
          { t: 0.38, amp: 0.8, side: -1, width: 0.055, curl: 0.06, lift: 0.05 },
          { t: 0.62, amp: 0.88, side: -1, width: 0.055, curl: 0.09, lift: 0.04 },
          { t: 0.82, amp: 0.82, side: 1, width: 0.05, curl: 0.08, lift: 0.05 },
        ],
        material: espressoSheetMat,
        tubularSegments: 80,
      }
    );

    const caramelWhip = createLiquidWhipTendril(
      [
        new THREE.Vector3(-0.88, -0.06, 0.18),
        new THREE.Vector3(-0.96, 0.12, 0.19),
        new THREE.Vector3(-0.82, 0.28, 0.18),
      ],
      { startRadius: 0.022, endRadius: 0.005, tipBulb: 0.015, material: caramelStrandMat }
    );
    const espressoWhip = createLiquidWhipTendril(
      [
        new THREE.Vector3(0.92, -0.22, 0.06),
        new THREE.Vector3(1.04, 0.02, -0.02),
        new THREE.Vector3(0.92, 0.24, -0.12),
      ],
      { startRadius: 0.024, endRadius: 0.005, tipBulb: 0.015, material: espressoStrandMat }
    );
    const lowWhip = createLiquidWhipTendril(
      [
        new THREE.Vector3(0.28, -0.88, 0.27),
        new THREE.Vector3(0.02, -0.96, 0.31),
        new THREE.Vector3(-0.26, -0.9, 0.32),
      ],
      { startRadius: 0.02, endRadius: 0.004, tipBulb: 0.012, material: espressoStrandMat }
    );

    root.add(
      caramelMain,
      caramelBackRight,
      espressoMain,
      caramelWhip,
      espressoWhip,
      lowWhip
    );

    const caramelDrops = createInstancedDroplets(
      [
        [-0.78, 0.18, 0.18, 0.028],
        [-0.98, -0.1, 0.2, 0.018],
        [-0.94, -0.68, 0.28, 0.02],
        [-0.46, -0.84, 0.3, 0.015],
        [0.9, 0.32, -0.18, 0.026],
        [0.98, 0.2, -0.16, 0.014],
        [-0.72, 0.34, 0.16, 0.012],
      ],
      caramelStrandMat
    );

    const espressoDrops = createInstancedDroplets(
      [
        [-0.48, 0.08, 0.24, 0.02],
        [0.54, 0.06, 0.08, 0.028],
        [1.04, -0.44, 0.12, 0.023],
        [0.74, -0.96, 0.22, 0.02],
        [0.02, -0.96, 0.32, 0.02],
        [0.48, -1.04, 0.24, 0.014],
        [1.06, -0.06, 0.02, 0.013],
      ],
      espressoStrandMat
    );

    root.add(caramelDrops, espressoDrops);
  }

  optimizeStampModel(root);

  const dispose = createDisposer(root, textures);
  return { root, particles: [], dispose, heroMatched: true };
}
