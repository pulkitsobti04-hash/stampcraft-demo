import * as THREE from "three";
import {
  Stamp3DAssetBundle,
  createCinematicLiquidMaterial,
  createCoilSpring,
  createCrystalAcrylicMaterial,
  createDisposer,
  createInstancedDroplets,
  createLiquidWhipTendril,
  createSharedStudioMaterials,
  createStudioBeveledBox,
  createThinLiquidSheet,
  optimizeStampModel,
} from "../sharedMaterials";

function createDateBandTextures(
  labels: string[],
  fontScale = 1
): { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const width = 1024;
  const height = 256;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext("2d");

  if (cCtx && bCtx) {
    cCtx.fillStyle = "#101218";
    cCtx.fillRect(0, 0, width, height);
    bCtx.fillStyle = "#121212";
    bCtx.fillRect(0, 0, width, height);

    // Molded raised rubber edge rails
    cCtx.fillStyle = "#313642";
    cCtx.fillRect(0, 0, width, 16);
    cCtx.fillRect(0, height - 16, width, 16);
    bCtx.fillStyle = "#b8b8b8";
    bCtx.fillRect(0, 0, width, 15);
    bCtx.fillRect(0, height - 15, width, 15);

    const slots = labels.length;
    const slotW = width / slots;
    const fontSize = Math.round(88 * fontScale);

    for (let i = 0; i < slots; i++) {
      const cx = i * slotW + slotW * 0.5;
      cCtx.fillStyle = "#07080b";
      cCtx.fillRect(i * slotW, 16, 7, height - 32);
      bCtx.fillStyle = "#020202";
      bCtx.fillRect(i * slotW, 16, 7, height - 32);

      cCtx.fillStyle = "#1d2029";
      cCtx.fillRect(i * slotW + 9, 24, slotW - 18, height - 48);
      bCtx.fillStyle = "#6e6e6e";
      bCtx.fillRect(i * slotW + 9, 24, slotW - 18, height - 48);

      cCtx.save();
      cCtx.translate(cx, height / 2);
      cCtx.rotate(Math.PI / 2);
      cCtx.font = `800 ${fontSize}px ui-monospace, "Segoe UI", Arial, sans-serif`;
      cCtx.textAlign = "center";
      cCtx.textBaseline = "middle";
      cCtx.fillStyle = "#05070a";
      cCtx.fillText(labels[i], 4, 4);
      cCtx.fillStyle = "#d6dfed";
      cCtx.fillText(labels[i], 0, 0);
      cCtx.restore();

      bCtx.save();
      bCtx.translate(cx, height / 2);
      bCtx.rotate(Math.PI / 2);
      bCtx.fillStyle = "#ffffff";
      bCtx.font = `800 ${fontSize}px ui-monospace, "Segoe UI", Arial, sans-serif`;
      bCtx.textAlign = "center";
      bCtx.textBaseline = "middle";
      bCtx.fillText(labels[i], 0, 0);
      bCtx.restore();
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 8;

  return { colorMap, bumpMap };
}

function createKnurledWheel(
  radius: number,
  thickness: number,
  teethCount: number,
  material: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  const innerR = radius - 0.026;
  const outerR = radius + 0.018;
  const totalPts = teethCount * 2;
  for (let i = 0; i <= totalPts; i++) {
    const angle = (i / totalPts) * Math.PI * 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    steps: 1,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

/**
 * 05 AMBER DATER — Cinematic luxury 360° 3D model aligned 1:1 with Studio Hero:
 * - Hand-cut faceted cognac-amber crystal glass handle with Fresnel backlit honey glow
 * - High-contrast CNC brushed stainless steel slotted yoke frame with mirror-chrome pivots & spring
 * - Deep 3D embossed rubber date drums + satin gunmetal 36-tooth adjustment wheels
 * - Optical Fresnel crystal-clear acrylic alignment foot
 * - Backlit molten honey-amber fluid wave + organic arcing fluid whips + glossy droplets
 */
export function buildAmberDaterModel(): Stamp3DAssetBundle {
  const root = new THREE.Group();
  const stampBody = new THREE.Group();
  root.add(stampBody);

  const shared = createSharedStudioMaterials();
  const textures: THREE.Texture[] = [...shared.textures];

  // Translucent faceted Baltic-amber crystal glass handle with backlit honey Fresnel
  const darkAmberGlassMat = createCinematicLiquidMaterial({
    coreColor: 0x451503,
    rimColor: 0xffa634,
    rimStrength: 1.4,
    subsurfaceStrength: 0.42,
    opacity: 0.88,
    metalness: 0.06,
    roughness: 0.045,
  });

  const amberInnerGlowMat = new THREE.MeshPhysicalMaterial({
    color: 0xd96e10,
    emissive: 0x803204,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 0.8,
  });

  // High-contrast CNC brushed stainless steel frame
  const brushedSteelFrameMat = new THREE.MeshPhysicalMaterial({
    color: 0xb6c0ce,
    roughness: 0.2,
    metalness: 0.96,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.36, 0.36),
    clearcoat: 0.26,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.62,
  });

  // Satin anodized gunmetal gear wheels (catch sharp highlights on the 36 teeth!)
  const knurledWheelMat = new THREE.MeshPhysicalMaterial({
    color: 0x242832,
    roughness: 0.36,
    metalness: 0.56,
    clearcoat: 0.22,
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.18, 0.18),
    envMapIntensity: 1.4,
  });

  // Optical Fresnel crystal-clear alignment feet
  const crystalFootMat = createCrystalAcrylicMaterial({
    tint: 0xe6f1ff,
    baseAlpha: 0.11,
    edgeAlpha: 0.64,
    rimGlow: 0.74,
  });

  const crystalEdgeMat = createCrystalAcrylicMaterial({
    tint: 0xf4f9ff,
    baseAlpha: 0.36,
    edgeAlpha: 0.56,
    rimGlow: 0.9,
  });

  // Luminous backlit golden-amber liquid wave
  const amberSheetMat = createCinematicLiquidMaterial({
    coreColor: 0x8f3f06,
    rimColor: 0xffbd42,
    rimStrength: 1.48,
    subsurfaceStrength: 0.42,
    opacity: 0.92,
    metalness: 0.06,
    roughness: 0.02,
    doubleSide: true,
  });

  const amberDropMat = createCinematicLiquidMaterial({
    coreColor: 0x9e4808,
    rimColor: 0xffc856,
    rimStrength: 1.5,
    subsurfaceStrength: 0.44,
    opacity: 0.96,
    metalness: 0.08,
    roughness: 0.016,
  });

  // =========================================================================
  // 1. FACETED BALTIC-AMBER CRYSTAL HANDLE
  // =========================================================================
  const handleProfile = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.195, 0.0),
    new THREE.Vector2(0.182, 0.15),
    new THREE.Vector2(0.225, 0.34),
    new THREE.Vector2(0.31, 0.58),
    new THREE.Vector2(0.322, 0.78),
    new THREE.Vector2(0.265, 0.91),
    new THREE.Vector2(0.14, 0.97),
    new THREE.Vector2(0.001, 0.99),
  ]);
  const handleGeo = new THREE.LatheGeometry(handleProfile.getPoints(48), 64);
  const hPos = handleGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vy = hPos.getY(i);
    const vz = hPos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r > 0.05 && vy > 0.14 && vy < 0.92) {
      const angle = Math.atan2(vz, vx);
      const vWeight = Math.sin(((vy - 0.14) / 0.78) * Math.PI);
      const facetWave = Math.cos(angle * 8);
      const facetScale = 1.0 - 0.115 * vWeight * (0.5 - 0.5 * facetWave);
      hPos.setXYZ(i, vx * facetScale * 1.04, vy, vz * facetScale * 0.92);
    } else {
      hPos.setXYZ(i, vx * 1.04, vy, vz * 0.92);
    }
  }
  handleGeo.computeVertexNormals();

  const handleMesh = new THREE.Mesh(handleGeo, darkAmberGlassMat);
  handleMesh.position.y = 0.5;
  stampBody.add(handleMesh);

  const innerCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 18, 16),
    amberInnerGlowMat
  );
  innerCore.scale.set(0.82, 1.85, 0.72);
  innerCore.position.y = 0.96;
  stampBody.add(innerCore);

  const handleCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.218, 0.246, 0.078, 48),
    shared.chromeTrimMat
  );
  handleCollar.position.y = 0.5;
  const collarChamfer = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.007, 12, 48),
    shared.chromeTrimMat
  );
  collarChamfer.rotation.x = Math.PI / 2;
  collarChamfer.position.y = 0.538;
  stampBody.add(handleCollar, collarChamfer);

  // =========================================================================
  // 2. CNC BRUSHED STAINLESS STEEL OPEN SLOTTED YOKE FRAME & SIDE PIVOTS
  // =========================================================================
  const frameHalfX = 0.7;
  const frameDepth = 0.74;

  const topBridge = new THREE.Mesh(
    createStudioBeveledBox(1.54, 0.125, frameDepth, 0.078, 0.028),
    brushedSteelFrameMat
  );
  topBridge.position.set(0, 0.42, 0);
  stampBody.add(topBridge);

  for (const side of [-1, 1] as const) {
    const lx = side * frameHalfX;

    const legTop = new THREE.Mesh(
      createStudioBeveledBox(0.118, 0.41, frameDepth, 0.048, 0.022),
      brushedSteelFrameMat
    );
    legTop.position.set(lx, 0.19, 0);
    stampBody.add(legTop);

    const legMid = new THREE.Mesh(
      createStudioBeveledBox(0.122, 0.34, frameDepth, 0.042, 0.02),
      brushedSteelFrameMat
    );
    legMid.position.set(lx, -0.36, 0);
    stampBody.add(legMid);

    for (const zSign of [-1, 1] as const) {
      const upperRail = new THREE.Mesh(
        createStudioBeveledBox(0.112, 0.24, 0.195, 0.028, 0.016),
        brushedSteelFrameMat
      );
      upperRail.position.set(lx, -0.09, zSign * 0.265);
      stampBody.add(upperRail);

      const lowerRail = new THREE.Mesh(
        createStudioBeveledBox(0.112, 0.56, 0.195, 0.028, 0.016),
        brushedSteelFrameMat
      );
      lowerRail.position.set(lx, -0.78, zSign * 0.265);
      stampBody.add(lowerRail);
    }

    const legFoot = new THREE.Mesh(
      createStudioBeveledBox(0.128, 0.1, frameDepth, 0.036, 0.018),
      brushedSteelFrameMat
    );
    legFoot.position.set(lx, -1.07, 0);
    stampBody.add(legFoot);

    const axleWasher = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.116, 0.032, 32),
      brushedSteelFrameMat
    );
    axleWasher.rotation.z = Math.PI / 2;
    axleWasher.position.set(lx + side * 0.068, -0.36, 0);
    const axleSeat = new THREE.Mesh(
      new THREE.TorusGeometry(0.096, 0.0055, 10, 32),
      shared.seamDarkMat
    );
    axleSeat.rotation.y = Math.PI / 2;
    axleSeat.position.set(lx + side * 0.084, -0.36, 0);
    stampBody.add(axleWasher, axleSeat);

    const axleCap = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.084,
        22,
        14,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.55
      ),
      shared.chromeTrimMat
    );
    axleCap.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    axleCap.position.set(lx + side * 0.074, -0.36, 0);
    stampBody.add(axleCap);
  }

  // =========================================================================
  // 3. CHROME SHAFT + COIL SPRING + DEEP EMBOSSED DATE DRUMS
  // =========================================================================
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.52, 28),
    shared.chromeTrimMat
  );
  shaft.position.set(0, 0.16, 0);
  stampBody.add(shaft);

  const springTopWasher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.166, 0.166, 0.032, 32),
    brushedSteelFrameMat
  );
  springTopWasher.position.set(0, 0.34, 0);
  const springBotWasher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.156, 0.156, 0.032, 32),
    brushedSteelFrameMat
  );
  springBotWasher.position.set(0, -0.02, 0);
  stampBody.add(springTopWasher, springBotWasher);

  const coilSpring = createCoilSpring(0.132, 0.34, 5.5, 0.023, shared.chromeTrimMat);
  coilSpring.position.set(0, 0.16, 0);
  stampBody.add(coilSpring);

  const innerHood = new THREE.Mesh(
    createStudioBeveledBox(1.22, 0.115, 0.68, 0.055, 0.022),
    brushedSteelFrameMat
  );
  innerHood.position.set(0, -0.08, 0);
  stampBody.add(innerHood);

  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(
      createStudioBeveledBox(0.06, 0.68, 0.58, 0.036, 0.014),
      brushedSteelFrameMat
    );
    cheek.position.set(side * 0.57, -0.44, 0);
    stampBody.add(cheek);
  }

  const dateAxle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, 1.34, 24),
    shared.chromeTrimMat
  );
  dateAxle.rotation.z = Math.PI / 2;
  dateAxle.position.set(0, -0.48, 0);
  stampBody.add(dateAxle);

  const inkTray = new THREE.Mesh(
    createStudioBeveledBox(1.04, 0.07, 0.44, 0.025, 0.008),
    shared.seamDarkMat
  );
  inkTray.position.set(0, -0.17, 0);
  stampBody.add(inkTray);

  const bandSpecs = [
    {
      x: -0.35,
      width: 0.255,
      labels: ["OCT", "NOV", "DEC", "JAN", "FEB", "MAR", "APR", "MAY"],
      fontScale: 0.94,
      rotOffset: 0.12,
    },
    {
      x: -0.105,
      width: 0.145,
      labels: ["2", "3", "0", "1", "2", "3", "0", "1"],
      fontScale: 1.08,
      rotOffset: 0.08,
    },
    {
      x: 0.078,
      width: 0.145,
      labels: ["4", "5", "6", "7", "8", "9", "0", "1"],
      fontScale: 1.08,
      rotOffset: 0.1,
    },
    {
      x: 0.33,
      width: 0.275,
      labels: ["2026", "2027", "2028", "2029", "2025", "2026", "2027", "2028"],
      fontScale: 0.8,
      rotOffset: 0.14,
    },
  ];

  const bandRadius = 0.338;
  const bandCenterY = -0.51;
  for (const spec of bandSpecs) {
    const { colorMap, bumpMap } = createDateBandTextures(
      spec.labels,
      spec.fontScale
    );
    textures.push(colorMap, bumpMap);
    const bandMat = new THREE.MeshStandardMaterial({
      map: colorMap,
      bumpMap,
      bumpScale: 0.068,
      roughness: 0.68,
      metalness: 0.08,
    });
    const bandGeo = new THREE.CylinderGeometry(
      bandRadius,
      bandRadius,
      spec.width,
      48
    );
    bandGeo.rotateZ(Math.PI / 2);
    const bandMesh = new THREE.Mesh(bandGeo, [
      bandMat,
      shared.darkRubberMat,
      shared.darkRubberMat,
    ]);
    bandMesh.position.set(spec.x, bandCenterY, 0);
    bandMesh.rotation.x = spec.rotOffset;
    stampBody.add(bandMesh);
  }

  const wheelXs = [-0.5, -0.2, -0.015, 0.17, 0.49];
  for (let i = 0; i < wheelXs.length; i++) {
    const isOuter = i === 0 || i === wheelXs.length - 1;
    const wheel = createKnurledWheel(
      isOuter ? 0.368 : 0.356,
      isOuter ? 0.044 : 0.028,
      36,
      knurledWheelMat
    );
    wheel.position.set(wheelXs[i], bandCenterY, 0);
    stampBody.add(wheel);
  }

  // =========================================================================
  // 4. OPTICAL CRYSTAL-CLEAR FRESNEL ALIGNMENT FEET
  // =========================================================================
  const footY = -1.14;
  const footH = 0.115;
  const footOuterW = 1.54;
  const footOuterD = 0.82;
  const wallT = 0.095;

  const footFront = new THREE.Mesh(
    createStudioBeveledBox(footOuterW, footH, wallT, 0.036, 0.016),
    crystalFootMat
  );
  footFront.position.set(0, footY, (footOuterD - wallT) / 2);
  const footBack = new THREE.Mesh(
    createStudioBeveledBox(footOuterW, footH, wallT, 0.036, 0.016),
    crystalFootMat
  );
  footBack.position.set(0, footY, -(footOuterD - wallT) / 2);
  const footLeft = new THREE.Mesh(
    createStudioBeveledBox(wallT, footH, footOuterD - wallT * 1.4, 0.028, 0.014),
    crystalFootMat
  );
  footLeft.position.set(-(footOuterW - wallT) / 2, footY, 0);
  const footRight = new THREE.Mesh(
    createStudioBeveledBox(wallT, footH, footOuterD - wallT * 1.4, 0.028, 0.014),
    crystalFootMat
  );
  footRight.position.set((footOuterW - wallT) / 2, footY, 0);
  stampBody.add(footFront, footBack, footLeft, footRight);

  for (const yOff of [-footH * 0.42, footH * 0.42]) {
    const fl = new THREE.Mesh(
      new THREE.BoxGeometry(footOuterW - 0.05, 0.014, 0.014),
      crystalEdgeMat
    );
    fl.position.set(0, footY + yOff, footOuterD / 2 - 0.008);
    const bl = fl.clone();
    bl.position.z = -footOuterD / 2 + 0.008;
    const ll = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.014, footOuterD - 0.05),
      crystalEdgeMat
    );
    ll.position.set(-footOuterW / 2 + 0.008, footY + yOff, 0);
    const rl = ll.clone();
    rl.position.x = footOuterW / 2 - 0.008;
    stampBody.add(fl, bl, ll, rl);
  }

  stampBody.scale.setScalar(0.7);
  stampBody.position.set(0.03, 0.04, 0);
  stampBody.rotation.set(0.14, -0.28, -0.23);

  // =========================================================================
  // 5. BACKLIT MOLTEN HONEY-AMBER FLUID WAVE + ORGANIC WHIPS + DROPLETS
  // =========================================================================
  const mainSplash = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.78, -0.54, -0.06),
      new THREE.Vector3(-0.76, -0.1, 0.24),
      new THREE.Vector3(-0.18, 0.02, 0.42),
      new THREE.Vector3(0.42, 0.08, 0.3),
      new THREE.Vector3(0.8, 0.3, -0.04),
      new THREE.Vector3(0.44, 0.48, -0.26),
    ],
    {
      baseWidth: 0.2,
      thickness: 0.014,
      twistTurns: 0.65,
      phase: 1.25,
      scallopAmp: 0.44,
      crests: [
        { t: 0.18, amp: 0.78, side: -1, width: 0.048, curl: -0.08, lift: 0.04 },
        { t: 0.34, amp: 0.7, side: 1, width: 0.05, curl: 0.06, lift: 0.04 },
        { t: 0.7, amp: 0.88, side: -1, width: 0.055, curl: 0.09, lift: 0.05 },
        { t: 0.86, amp: 0.74, side: 1, width: 0.046, curl: 0.07, lift: 0.04 },
      ],
      material: amberSheetMat,
      tubularSegments: 88,
    }
  );

  const leftAmberWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(-0.78, -0.22, 0.18),
      new THREE.Vector3(-0.88, 0.02, 0.24),
      new THREE.Vector3(-0.74, 0.2, 0.28),
    ],
    { startRadius: 0.022, endRadius: 0.005, tipBulb: 0.015, material: amberDropMat }
  );
  const rightAmberWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(0.76, 0.26, -0.02),
      new THREE.Vector3(0.92, 0.42, -0.06),
      new THREE.Vector3(0.78, 0.58, -0.14),
    ],
    { startRadius: 0.02, endRadius: 0.004, tipBulb: 0.014, material: amberDropMat }
  );

  root.add(mainSplash, leftAmberWhip, rightAmberWhip);

  const droplets = createInstancedDroplets(
    [
      [-0.72, 0.14, 0.28, 0.028],
      [-0.84, -0.44, 0.18, 0.022],
      [-0.9, -0.62, 0.12, 0.015],
      [0.86, 0.48, -0.06, 0.026],
      [0.92, 0.38, -0.02, 0.015],
      [0.82, -0.06, 0.12, 0.022],
      [0.64, 0.6, -0.16, 0.016],
      [-0.54, 0.08, 0.38, 0.017],
      [0.2, 0.14, 0.46, 0.013],
    ],
    amberDropMat
  );
  root.add(droplets);

  optimizeStampModel(root);

  const dispose = createDisposer(root, textures);
  return { root, particles: [], dispose, heroMatched: true };
}
