import * as THREE from "three";
import {
  Stamp3DAssetBundle,
  createCinematicLiquidMaterial,
  createCoilSpring,
  createDisposer,
  createInstancedDroplets,
  createLiquidWhipTendril,
  createSharedStudioMaterials,
  createStudioBeveledBox,
  createThinLiquidSheet,
  optimizeStampModel,
} from "../sharedMaterials";

/**
 * Generates crisp, high-contrast embossed rubber die textures so raised rubber text
 * reads sharply on the opened Slate Pocket stamp plate.
 */
function createPocketRubberDieTextures(): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const cCanvas = document.createElement("canvas");
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext("2d");

  const bCanvas = document.createElement("canvas");
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext("2d");

  if (cCtx && bCtx) {
    cCtx.fillStyle = "#0f1218";
    cCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = "#101010";
    bCtx.fillRect(0, 0, w, h);

    cCtx.strokeStyle = "#9aa7bc";
    cCtx.lineWidth = 14;
    cCtx.strokeRect(34, 34, w - 68, h - 68);
    bCtx.strokeStyle = "#f2f2f2";
    bCtx.lineWidth = 18;
    bCtx.strokeRect(34, 34, w - 68, h - 68);

    const lines = ["DR. ANANYA RAO", "MBBS · CLINICAL", "REG. SAMPLE-408"];
    const ys = [152, 264, 372];
    const sizes = [82, 64, 58];

    lines.forEach((line, idx) => {
      cCtx.font = `800 ${sizes[idx]}px ui-monospace, "Segoe UI", Arial, sans-serif`;
      cCtx.textAlign = "center";
      cCtx.textBaseline = "middle";
      cCtx.fillStyle = "#05070a";
      cCtx.fillText(line, w / 2 + 4, ys[idx] + 5);
      cCtx.fillStyle = "#c8d4e6";
      cCtx.fillText(line, w / 2, ys[idx]);

      bCtx.fillStyle = "#ffffff";
      bCtx.font = `800 ${sizes[idx]}px ui-monospace, "Segoe UI", Arial, sans-serif`;
      bCtx.textAlign = "center";
      bCtx.textBaseline = "middle";
      bCtx.fillText(line, w / 2, ys[idx]);
    });
  }

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = 8;
  return { colorMap, bumpMap };
}

/**
 * 06 SLATE POCKET — Cinematic luxury 360° 3D model aligned 1:1 with Studio Hero:
 * - Bead-blasted dark titanium-slate anodized folding body with crisp brushed-steel side accents
 * - Sleek CNC brushed spring-steel pocket clip hugging the spine
 * - Precision twin articulated scissor-hinge arms, mirror-chrome pins & inner felt ink pad
 * - Opened stainless stamp plate with crisp, readable raised rubber typography
 * - Backlit glossy mercury-slate liquid wave + organic fluid whips + droplets
 */
export function buildSlatePocketModel(): Stamp3DAssetBundle {
  const root = new THREE.Group();
  const stampBody = new THREE.Group();
  root.add(stampBody);

  const shared = createSharedStudioMaterials();
  const dieTex = createPocketRubberDieTextures();
  const textures: THREE.Texture[] = [
    ...shared.textures,
    dieTex.colorMap,
    dieTex.bumpMap,
  ];

  // Luxury dark gunmetal-titanium anodized folding shell
  const slateShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x222933,
    roughness: 0.28,
    metalness: 0.72,
    clearcoat: 0.34,
    clearcoatRoughness: 0.22,
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.14, 0.14),
    envMapIntensity: 1.55,
  });

  const darkCavityMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    roughness: 0.82,
    metalness: 0.18,
  });

  // High-contrast CNC brushed stainless steel for thin clip & hinge arms
  const brushedSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0xbac4d4,
    roughness: 0.19,
    metalness: 0.96,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.36, 0.36),
    clearcoat: 0.28,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.68,
  });

  const inkPadFeltMat = new THREE.MeshStandardMaterial({
    color: 0x151820,
    roughness: 0.95,
    metalness: 0.0,
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.34, 0.34),
  });

  const pocketDieFaceMat = new THREE.MeshStandardMaterial({
    map: dieTex.colorMap,
    bumpMap: dieTex.bumpMap,
    bumpScale: 0.072,
    roughness: 0.72,
    metalness: 0.06,
  });

  // Luminous backlit liquid mercury-slate ink wave
  const slateSheetMat = createCinematicLiquidMaterial({
    coreColor: 0x222d3c,
    rimColor: 0x9ec0e6,
    rimStrength: 1.32,
    subsurfaceStrength: 0.28,
    opacity: 0.92,
    metalness: 0.18,
    roughness: 0.018,
    doubleSide: true,
  });

  const slateDropMat = createCinematicLiquidMaterial({
    coreColor: 0x293648,
    rimColor: 0xb4d2f4,
    rimStrength: 1.38,
    subsurfaceStrength: 0.3,
    opacity: 0.96,
    metalness: 0.2,
    roughness: 0.015,
  });

  // =========================================================================
  // 1. DARK GUNMETAL-TITANIUM FOLDING BODY SHELL (HOLLOW FRONT BAY)
  // =========================================================================
  const bodyH = 2.02;
  const bodyW = 0.64;
  const bodyD = 0.56;

  const backWall = new THREE.Mesh(
    createStudioBeveledBox(bodyW, bodyH, 0.18, 0.14, 0.044),
    slateShellMat
  );
  backWall.position.set(0, 0, -0.19);
  stampBody.add(backWall);

  // Machined brushed-steel dorsal inlay plate + fine tactile grip grooves on the back spine (360° polish!)
  const backSpinePlate = new THREE.Mesh(
    createStudioBeveledBox(0.28, 1.38, 0.03, 0.06, 0.008),
    brushedSteelMat
  );
  backSpinePlate.position.set(0, 0.04, -0.278);
  stampBody.add(backSpinePlate);
  for (let g = -3; g <= 3; g++) {
    const backGroove = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.014, 0.012),
      shared.seamDarkMat
    );
    backGroove.position.set(0, -0.44 + g * 0.048, -0.292);
    stampBody.add(backGroove);
  }

  for (const side of [-1, 1] as const) {
    const sideWall = new THREE.Mesh(
      createStudioBeveledBox(0.115, bodyH - 0.04, bodyD, 0.1, 0.032),
      slateShellMat
    );
    sideWall.position.set(side * (bodyW / 2 - 0.055), 0, 0);
    stampBody.add(sideWall);

    // Subtle machined chrome chamfer inlay rail along the front edge of each side wall
    const frontAccentStrip = new THREE.Mesh(
      createStudioBeveledBox(0.018, bodyH - 0.34, 0.022, 0.008, 0.004),
      shared.chromeTrimMat
    );
    frontAccentStrip.position.set(side * (bodyW / 2 - 0.056), 0, bodyD / 2 - 0.014);
    stampBody.add(frontAccentStrip);
  }

  const topCap = new THREE.Mesh(
    createStudioBeveledBox(bodyW, 0.18, bodyD, 0.14, 0.042),
    slateShellMat
  );
  topCap.position.set(0, bodyH / 2 - 0.07, 0);
  const botCap = new THREE.Mesh(
    createStudioBeveledBox(bodyW, 0.16, bodyD, 0.14, 0.04),
    slateShellMat
  );
  botCap.position.set(0, -bodyH / 2 + 0.06, 0);
  stampBody.add(topCap, botCap);

  for (const side of [-1, 1] as const) {
    const cornerBracket = new THREE.Mesh(
      createStudioBeveledBox(0.14, 0.18, 0.26, 0.06, 0.022),
      brushedSteelMat
    );
    cornerBracket.position.set(
      side * (bodyW / 2 - 0.06),
      bodyH / 2 - 0.065,
      0.16
    );
    stampBody.add(cornerBracket);
  }

  const innerBack = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW - 0.22, bodyH - 0.3, 0.05),
    darkCavityMat
  );
  innerBack.position.set(0, 0, -0.07);
  stampBody.add(innerBack);

  // =========================================================================
  // 2. INNER INK PAD & SLEEK CNC BRUSHED-STEEL POCKET CLIP
  // =========================================================================
  const padFrame = new THREE.Mesh(
    createStudioBeveledBox(0.41, 0.92, 0.11, 0.03, 0.012),
    shared.seamDarkMat
  );
  padFrame.position.set(0, 0.35, 0.04);
  const inkPadFelt = new THREE.Mesh(
    createStudioBeveledBox(0.35, 0.84, 0.09, 0.02, 0.01),
    inkPadFeltMat
  );
  inkPadFelt.position.set(0, 0.35, 0.078);
  stampBody.add(padFrame, inkPadFelt);

  const clipShape = new THREE.Shape();
  clipShape.moveTo(0.0, 0.7);
  clipShape.lineTo(-0.055, 0.7);
  clipShape.quadraticCurveTo(-0.098, 0.68, -0.098, 0.61);
  clipShape.lineTo(-0.098, -0.08);
  clipShape.quadraticCurveTo(-0.098, -0.18, -0.055, -0.26);
  clipShape.quadraticCurveTo(-0.028, -0.31, -0.072, -0.39);
  clipShape.quadraticCurveTo(-0.082, -0.41, -0.056, -0.42);
  clipShape.quadraticCurveTo(-0.008, -0.34, -0.026, -0.24);
  clipShape.lineTo(-0.066, -0.07);
  clipShape.lineTo(-0.066, 0.61);
  clipShape.lineTo(0.0, 0.65);
  clipShape.closePath();

  const clipGeo = new THREE.ExtrudeGeometry(clipShape, {
    depth: 0.23,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    curveSegments: 20,
  });
  clipGeo.translate(0, 0, -0.115);
  const pocketClip = new THREE.Mesh(clipGeo, brushedSteelMat);
  pocketClip.position.set(-bodyW / 2 + 0.008, 0.16, 0.02);
  stampBody.add(pocketClip);

  // =========================================================================
  // 3. TWIN ARTICULATED HINGE ARMS + READABLE OPENED STAMP PLATE
  // =========================================================================
  const upperPivot = new THREE.Vector3(0, -0.08, 0.18);
  const lowerPivot = new THREE.Vector3(0, -0.76, 0.08);
  const midJointPos = new THREE.Vector3(0, -0.34, 0.68);
  const plateAnchor = new THREE.Vector3(0, -0.38, 0.88);

  const upperHingePin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.48, 22),
    shared.chromeTrimMat
  );
  upperHingePin.rotation.z = Math.PI / 2;
  upperHingePin.position.copy(upperPivot);
  const hingeSpring = createCoilSpring(0.054, 0.2, 6, 0.011, shared.chromeTrimMat);
  hingeSpring.rotation.z = Math.PI / 2;
  hingeSpring.position.copy(upperPivot);
  const midPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.46, 22),
    shared.chromeTrimMat
  );
  midPin.rotation.z = Math.PI / 2;
  midPin.position.copy(midJointPos);
  stampBody.add(upperHingePin, hingeSpring, midPin);

  const addLinkBar = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    xOffset: number,
    thickness = 0.046,
    height = 0.08
  ) => {
    const a = p1.clone().setX(xOffset);
    const b = p2.clone().setX(xOffset);
    const len = a.distanceTo(b);
    const bar = new THREE.Mesh(
      createStudioBeveledBox(thickness, height, len + 0.05, 0.016, 0.009),
      brushedSteelMat
    );
    bar.position.addVectors(a, b).multiplyScalar(0.5);
    bar.lookAt(b);
    stampBody.add(bar);
  };

  for (const side of [-1, 1] as const) {
    addLinkBar(upperPivot, midJointPos, side * 0.17, 0.046, 0.08);
    addLinkBar(lowerPivot, midJointPos, side * 0.125, 0.042, 0.07);
    addLinkBar(midJointPos, plateAnchor, side * 0.15, 0.044, 0.076);
  }

  const plateGroup = new THREE.Group();
  plateGroup.position.set(0.02, -0.43, 0.88);
  plateGroup.rotation.set(-0.56, 0.08, 0);
  stampBody.add(plateGroup);

  const steelTray = new THREE.Mesh(
    createStudioBeveledBox(0.46, 0.07, 0.8, 0.045, 0.016),
    brushedSteelMat
  );
  const trayBackPad = new THREE.Mesh(
    createStudioBeveledBox(0.4, 0.046, 0.72, 0.035, 0.01),
    shared.seamDarkMat
  );
  trayBackPad.position.y = 0.052;

  const dieGeo = new THREE.BoxGeometry(0.42, 0.042, 0.74);
  const dieMesh = new THREE.Mesh(dieGeo, [
    shared.darkRubberMat,
    shared.darkRubberMat,
    shared.darkRubberMat,
    pocketDieFaceMat,
    shared.darkRubberMat,
    shared.darkRubberMat,
  ]);
  dieMesh.position.y = -0.05;
  plateGroup.add(steelTray, trayBackPad, dieMesh);

  stampBody.scale.setScalar(0.73);
  stampBody.position.set(-0.07, -0.01, -0.04);
  stampBody.rotation.set(0.14, 0.56, -0.34);

  // =========================================================================
  // 4. BACKLIT MERCURY-SLATE LIQUID WAVE + ORGANIC WHIPS + DROPLETS
  // =========================================================================
  const mainWave = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.84, -0.08, 0.18),
      new THREE.Vector3(-0.64, -0.58, 0.34),
      new THREE.Vector3(0.04, -0.72, 0.3),
      new THREE.Vector3(0.62, -0.42, 0.1),
      new THREE.Vector3(0.76, 0.22, -0.16),
      new THREE.Vector3(0.54, 0.74, -0.2),
      new THREE.Vector3(0.24, 0.94, -0.14),
    ],
    {
      baseWidth: 0.21,
      thickness: 0.014,
      twistTurns: 0.65,
      phase: 0.8,
      scallopAmp: 0.44,
      crests: [
        { t: 0.18, amp: 0.82, side: -1, width: 0.045, curl: -0.08, lift: 0.04 },
        { t: 0.42, amp: 0.78, side: -1, width: 0.05, curl: 0.07, lift: 0.04 },
        { t: 0.74, amp: 0.88, side: 1, width: 0.055, curl: 0.09, lift: 0.05 },
        { t: 0.88, amp: 0.72, side: 1, width: 0.045, curl: 0.08, lift: 0.04 },
      ],
      material: slateSheetMat,
      tubularSegments: 88,
    }
  );

  const upperSlateWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(0.6, 0.64, -0.18),
      new THREE.Vector3(0.46, 0.88, -0.18),
      new THREE.Vector3(0.2, 1.0, -0.12),
    ],
    { startRadius: 0.021, endRadius: 0.005, tipBulb: 0.014, material: slateDropMat }
  );
  const leftSlateWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(-0.82, -0.14, 0.2),
      new THREE.Vector3(-0.92, 0.06, 0.24),
      new THREE.Vector3(-0.8, 0.24, 0.22),
    ],
    { startRadius: 0.02, endRadius: 0.004, tipBulb: 0.013, material: slateDropMat }
  );

  root.add(mainWave, upperSlateWhip, leftSlateWhip);

  const droplets = createInstancedDroplets(
    [
      [-0.9, 0.08, 0.24, 0.026],
      [-0.96, -0.26, 0.26, 0.015],
      [-0.82, -0.64, 0.3, 0.02],
      [0.24, 1.0, -0.14, 0.026],
      [0.72, 0.8, -0.12, 0.021],
      [0.86, 0.66, -0.1, 0.013],
      [0.82, -0.52, 0.16, 0.022],
      [0.54, -0.84, 0.26, 0.018],
      [0.36, -0.86, 0.28, 0.011],
      [-0.62, 0.26, 0.2, 0.016],
    ],
    slateDropMat
  );
  root.add(droplets);

  optimizeStampModel(root);

  const dispose = createDisposer(root, textures);
  return { root, particles: [], dispose, heroMatched: true };
}
