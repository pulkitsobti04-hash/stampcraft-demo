import * as THREE from "three";
import {
  Stamp3DAssetBundle,
  createCinematicLiquidMaterial,
  createCoilSpring,
  createCrystalAcrylicMaterial,
  createDisposer,
  createInstancedDroplets,
  createLiquidWhipTendril,
  createRoundedRectShape,
  createSharedStudioMaterials,
  createStudioBeveledBox,
  createThinLiquidSheet,
  optimizeStampModel,
} from "../sharedMaterials";

/**
 * Builds the wide, arched saddle-curved Cobalt Press top push cap matched 1:1
 * against cobalt-press-self-inking-stamp.png.
 */
function createCurvedCobaltCapGeometry(): THREE.BufferGeometry {
  const geo = createStudioBeveledBox(1.04, 0.43, 0.52, 0.13, 0.048);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const nx = x / 0.52;
    const nz = z / 0.26;
    const archX = (1.0 - Math.min(1.0, nx * nx)) * 0.095;
    const archZ = (1.0 - Math.min(1.0, nz * nz)) * 0.022;
    const yWeight = y >= 0 ? 1.0 : 0.42;
    const newY = y + (archX + archZ) * yWeight;

    const yNorm = (y + 0.215) / 0.43;
    const taperX = 0.93 + 0.07 * yNorm;
    const taperZ = 0.88 + 0.12 * Math.sin(yNorm * Math.PI * 0.72 + 0.28);

    pos.setXYZ(i, x * taperX, newY, z * taperZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the slimmer rounded brushed-aluminum side arms matching the PNG silhouette.
 */
function createRoundedSilverArmGeometry(): THREE.BufferGeometry {
  const shape = createRoundedRectShape(0.41, 1.04, 0.128);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.108,
    bevelEnabled: true,
    bevelSegments: 6,
    bevelSize: 0.026,
    bevelThickness: 0.026,
    curveSegments: 26,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * 03 COBALT PRESS — Cinematic luxury 360° 3D model aligned 1:1 with Studio Hero:
 * - Satin metallic sapphire-cobalt curved top cap with recessed index window & bezel crease
 * - High-contrast CNC brushed-aluminum side arms with recessed ribbed dark rubber grips
 * - Precision internal mechanism (chrome coil springs, guide rods, cobalt ink cassette tab)
 * - Optical Fresnel crystal-clear acrylic alignment base (transparent centers, luminous glass edges)
 * - Backlit glossy royal-cobalt liquid waves + organic arcing fluid whips + droplets
 */
export function buildCobaltPressModel(): Stamp3DAssetBundle {
  const root = new THREE.Group();
  const stampBody = new THREE.Group();
  root.add(stampBody);

  const shared = createSharedStudioMaterials();
  const textures: THREE.Texture[] = [...shared.textures];

  // Rich satin metallic sapphire-cobalt cap with silky clearcoat
  const cobaltCapMat = new THREE.MeshPhysicalMaterial({
    color: 0x264a98,
    roughness: 0.28,
    metalness: 0.3,
    clearcoat: 0.56,
    clearcoatRoughness: 0.18,
    sheen: 0.24,
    sheenColor: new THREE.Color(0x5c8dff),
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.11, 0.11),
    envMapIntensity: 1.5,
  });

  const cobaltCapSeamMat = new THREE.MeshStandardMaterial({
    color: 0x162957,
    roughness: 0.52,
    metalness: 0.22,
  });

  // High-contrast CNC satin brushed aluminum
  const brushedAluminumMat = new THREE.MeshPhysicalMaterial({
    color: 0xbcc6d6,
    roughness: 0.2,
    metalness: 0.96,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.32, 0.32),
    clearcoat: 0.26,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.6,
  });

  // Matte obsidian-graphite internal mechanism & grip pockets
  const mechanismDarkMat = new THREE.MeshPhysicalMaterial({
    color: 0x181b24,
    roughness: 0.5,
    metalness: 0.2,
    clearcoat: 0.16,
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.16, 0.16),
  });

  // Smoked translucent cartridge rail directly below crossbar
  const smokedAcrylicMat = createCrystalAcrylicMaterial({
    tint: 0x7a8ca8,
    baseAlpha: 0.28,
    edgeAlpha: 0.56,
    rimGlow: 0.42,
  });

  // Crystal-clear optical Fresnel acrylic base — transparent center, glowing refracted edges!
  const crystalAcrylicWallMat = createCrystalAcrylicMaterial({
    tint: 0xe2f0ff,
    baseAlpha: 0.1,
    edgeAlpha: 0.64,
    rimGlow: 0.72,
  });

  // Crisp optical glass edge ribs
  const acrylicEdgeMat = createCrystalAcrylicMaterial({
    tint: 0xf4f9ff,
    baseAlpha: 0.36,
    edgeAlpha: 0.56,
    rimGlow: 0.9,
  });

  // Cobalt ink-cartridge tab accent visible inside the mechanism
  const inkTabMat = new THREE.MeshPhysicalMaterial({
    color: 0x2058d8,
    roughness: 0.25,
    metalness: 0.15,
    clearcoat: 0.7,
  });

  // Vulcanized dark charcoal rubber die pad
  const stampDieMat = new THREE.MeshStandardMaterial({
    color: 0x2b2f38,
    roughness: 0.84,
    metalness: 0.04,
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.28, 0.28),
  });

  // Luminous backlit royal-cobalt liquid waves (zero Swiss-cheese alphaTest!)
  const cobaltSheetMat = createCinematicLiquidMaterial({
    coreColor: 0x0a226c,
    rimColor: 0x4ca0ff,
    rimStrength: 1.4,
    subsurfaceStrength: 0.34,
    opacity: 0.93,
    metalness: 0.1,
    roughness: 0.02,
    doubleSide: true,
  });

  const cobaltStrandMat = createCinematicLiquidMaterial({
    coreColor: 0x0d2a80,
    rimColor: 0x5eb0ff,
    rimStrength: 1.45,
    subsurfaceStrength: 0.36,
    opacity: 0.96,
    metalness: 0.12,
    roughness: 0.016,
  });

  // =========================================================================
  // 1. WIDE CURVED SATIN COBALT TOP CAP + RECESSED CROWN WINDOW DETAIL
  // =========================================================================
  const capMesh = new THREE.Mesh(createCurvedCobaltCapGeometry(), cobaltCapMat);
  capMesh.position.set(0, 0.56, 0);
  stampBody.add(capMesh);

  // Subtle molded top shoulder contour groove
  const capRimGeo = createStudioBeveledBox(1.0, 0.018, 0.495, 0.115, 0.006);
  const rimPos = capRimGeo.attributes.position;
  for (let i = 0; i < rimPos.count; i++) {
    const rx = rimPos.getX(i);
    const ry = rimPos.getY(i);
    const nx = rx / 0.5;
    rimPos.setY(i, ry + (1 - Math.min(1, nx * nx)) * 0.085);
  }
  capRimGeo.computeVertexNormals();
  const capRimSeam = new THREE.Mesh(capRimGeo, cobaltCapSeamMat);
  capRimSeam.position.set(0, 0.69, 0);
  stampBody.add(capRimSeam);

  // Subtle flush clear acrylic index-window bezel perched atop the curved crown
  const crownGlassGeo = createStudioBeveledBox(0.68, 0.022, 0.24, 0.055, 0.007);
  const cgPos = crownGlassGeo.attributes.position;
  for (let i = 0; i < cgPos.count; i++) {
    const gx = cgPos.getX(i);
    const gy = cgPos.getY(i);
    const nx = gx / 0.52;
    cgPos.setY(i, gy + (1 - Math.min(1, nx * nx)) * 0.088);
  }
  crownGlassGeo.computeVertexNormals();
  const crownGlass = new THREE.Mesh(crownGlassGeo, acrylicEdgeMat);
  crownGlass.position.set(0, 0.785, 0);
  stampBody.add(crownGlass);

  // Under-cap dark shadow recess collar
  const underCapSkirt = new THREE.Mesh(
    createStudioBeveledBox(0.88, 0.06, 0.4, 0.05, 0.012),
    mechanismDarkMat
  );
  underCapSkirt.position.set(0, 0.33, 0);
  stampBody.add(underCapSkirt);

  // =========================================================================
  // 2. SLIM ROUNDED CNC BRUSHED-ALUMINUM SIDE ARMS + RECESSED RIBBED GRIPS
  // =========================================================================
  const armGeo = createRoundedSilverArmGeometry();
  const armOffsetX = 0.555;

  for (const side of [-1, 1] as const) {
    const arm = new THREE.Mesh(armGeo, brushedAluminumMat);
    arm.position.set(side * armOffsetX, 0.09, 0);
    stampBody.add(arm);

    // Recessed matte-black grip pocket on outer arm face
    const gripPocket = new THREE.Mesh(
      createStudioBeveledBox(0.028, 0.68, 0.25, 0.038, 0.008),
      mechanismDarkMat
    );
    gripPocket.position.set(side * (armOffsetX + 0.064), 0.1, 0);
    stampBody.add(gripPocket);

    for (let r = -4; r <= 4; r++) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.028, 0.205),
        shared.seamDarkMat
      );
      rib.position.set(side * (armOffsetX + 0.078), 0.1 + r * 0.064, 0);
      stampBody.add(rib);
    }

    // Small machined chrome lock button pin near lower arm shoulder
    const lockPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.024, 20),
      shared.chromeTrimMat
    );
    lockPin.rotation.z = Math.PI / 2;
    lockPin.position.set(side * (armOffsetX + 0.068), -0.32, 0);
    stampBody.add(lockPin);

    // Inner dark slide track lining inside each arm
    const innerLiner = new THREE.Mesh(
      createStudioBeveledBox(0.03, 0.84, 0.34, 0.03, 0.007),
      mechanismDarkMat
    );
    innerLiner.position.set(side * (armOffsetX - 0.066), 0.06, 0);
    stampBody.add(innerLiner);
  }

  // =========================================================================
  // 3. BRUSHED-ALUMINUM CROSSBAR + PRECISION INTERNAL MECHANISM
  // =========================================================================
  const crossbar = new THREE.Mesh(
    createStudioBeveledBox(1.02, 0.11, 0.38, 0.03, 0.016),
    brushedAluminumMat
  );
  crossbar.position.set(0, -0.02, 0);
  stampBody.add(crossbar);

  // Twin internal stainless coil springs + polished chrome guide rods
  for (const side of [-1, 1] as const) {
    const spring = createCoilSpring(0.042, 0.26, 6, 0.0095, shared.chromeTrimMat);
    spring.position.set(side * 0.36, 0.16, -0.05);
    const guideRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.32, 16),
      shared.chromeTrimMat
    );
    guideRod.position.set(side * 0.36, 0.16, -0.05);
    stampBody.add(spring, guideRod);
  }

  // Dark ink-pad cartridge housing + cobalt pull tab accent
  const padCartridge = new THREE.Mesh(
    createStudioBeveledBox(0.92, 0.1, 0.35, 0.024, 0.01),
    mechanismDarkMat
  );
  padCartridge.position.set(0, -0.13, 0);
  const padPullTab = new THREE.Mesh(
    createStudioBeveledBox(0.32, 0.042, 0.38, 0.016, 0.007),
    inkTabMat
  );
  padPullTab.position.set(0, -0.13, 0.02);
  stampBody.add(padCartridge, padPullTab);

  // Smoked translucent cartridge guide rail
  const guideRail = new THREE.Mesh(
    createStudioBeveledBox(0.98, 0.09, 0.4, 0.024, 0.012),
    smokedAcrylicMat
  );
  guideRail.position.set(0, -0.225, 0);
  stampBody.add(guideRail);

  // Internal 180-degree flipping die-carrier pivot arms & mirror-chrome axle pins
  for (const side of [-1, 1] as const) {
    const flipArm = new THREE.Mesh(
      createStudioBeveledBox(0.048, 0.34, 0.18, 0.025, 0.009),
      mechanismDarkMat
    );
    flipArm.position.set(side * 0.42, -0.35, 0);
    const pivotPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.09, 20),
      shared.chromeTrimMat
    );
    pivotPin.rotation.z = Math.PI / 2;
    pivotPin.position.set(side * 0.44, -0.44, 0);
    stampBody.add(flipArm, pivotPin);
  }

  // =========================================================================
  // 4. OPTICAL CRYSTAL-CLEAR FRESNEL ACRYLIC ALIGNMENT BASE
  // =========================================================================
  const baseTopY = -0.28;
  const baseBotY = -0.8;
  const baseH = baseTopY - baseBotY;
  const baseCenterY = (baseTopY + baseBotY) / 2;
  const baseOuterW = 1.06;
  const baseOuterD = 0.46;
  const wallThick = 0.045;

  for (const side of [-1, 1] as const) {
    const sideWall = new THREE.Mesh(
      createStudioBeveledBox(wallThick, baseH, baseOuterD, 0.024, 0.01),
      crystalAcrylicWallMat
    );
    sideWall.position.set(
      side * (baseOuterW / 2 - wallThick / 2),
      baseCenterY,
      0
    );
    stampBody.add(sideWall);

    for (const zSide of [-1, 1] as const) {
      const cornerPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, baseH - 0.02, 14),
        acrylicEdgeMat
      );
      cornerPillar.position.set(
        side * (baseOuterW / 2 - 0.016),
        baseCenterY,
        zSide * (baseOuterD / 2 - 0.016)
      );
      stampBody.add(cornerPillar);

      const innerCorner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, baseH - 0.04, 12),
        acrylicEdgeMat
      );
      innerCorner.position.set(
        side * (baseOuterW / 2 - wallThick),
        baseCenterY,
        zSide * (baseOuterD / 2 - 0.032)
      );
      stampBody.add(innerCorner);
    }
  }

  const footH = 0.068;
  const footY = baseBotY + footH / 2 - 0.01;
  const footW = baseOuterW + 0.055;
  const footD = baseOuterD + 0.055;
  const footRail = 0.058;

  const footFront = new THREE.Mesh(
    createStudioBeveledBox(footW, footH, footRail, 0.022, 0.011),
    crystalAcrylicWallMat
  );
  footFront.position.set(0, footY, (footD - footRail) / 2);
  const footBack = new THREE.Mesh(
    createStudioBeveledBox(footW, footH, footRail, 0.022, 0.011),
    crystalAcrylicWallMat
  );
  footBack.position.set(0, footY, -(footD - footRail) / 2);
  const footLeft = new THREE.Mesh(
    createStudioBeveledBox(footRail, footH, footD - footRail * 1.4, 0.02, 0.01),
    crystalAcrylicWallMat
  );
  footLeft.position.set(-(footW - footRail) / 2, footY, 0);
  const footRight = new THREE.Mesh(
    createStudioBeveledBox(footRail, footH, footD - footRail * 1.4, 0.02, 0.01),
    crystalAcrylicWallMat
  );
  footRight.position.set((footW - footRail) / 2, footY, 0);
  stampBody.add(footFront, footBack, footLeft, footRight);

  for (const yOff of [-footH * 0.42, footH * 0.42]) {
    const fLine = new THREE.Mesh(
      new THREE.BoxGeometry(footW - 0.03, 0.01, 0.01),
      acrylicEdgeMat
    );
    fLine.position.set(0, footY + yOff, footD / 2 - 0.006);
    const bLine = fLine.clone();
    bLine.position.z = -footD / 2 + 0.006;

    const lLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.01, footD - 0.03),
      acrylicEdgeMat
    );
    lLine.position.set(-footW / 2 + 0.006, footY + yOff, 0);
    const rLine = lLine.clone();
    rLine.position.x = footW / 2 - 0.006;
    stampBody.add(fLine, bLine, lLine, rLine);
  }

  // Vulcanized dark charcoal rubber die plate
  const dieBase = new THREE.Mesh(
    createStudioBeveledBox(0.84, 0.056, 0.34, 0.02, 0.009),
    stampDieMat
  );
  dieBase.position.set(0, -0.72, 0);
  stampBody.add(dieBase);

  for (let row = -1; row <= 1; row++) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.02, 0.042),
      stampDieMat
    );
    rib.position.set(0, -0.755, row * 0.088);
    stampBody.add(rib);
  }

  // Exact 1:1 silhouette scale, position, and starting angle locked to Studio Hero PNG
  stampBody.scale.set(0.835, 0.925, 0.855);
  stampBody.position.set(0.024, 0.088, 0);
  stampBody.rotation.set(0.19, 0.44, 0.155);

  // =========================================================================
  // 5. BACKLIT ROYAL-COBALT FLUID WAVES + ORGANIC WHIPS + DROPLETS
  // =========================================================================
  const splashGroup = new THREE.Group();
  root.add(splashGroup);

  const lowerLeftTail = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.18, -0.46, -0.14),
      new THREE.Vector3(-0.56, -0.56, 0.02),
      new THREE.Vector3(-0.77, -0.42, 0.16),
      new THREE.Vector3(-0.78, -0.14, 0.3),
    ],
    {
      baseWidth: 0.2,
      thickness: 0.014,
      twistTurns: 0.35,
      phase: 0.9,
      scallopAmp: 0.42,
      crests: [
        { t: 0.36, amp: 0.78, side: -1, width: 0.052, curl: -0.06, lift: 0.04 },
        { t: 0.68, amp: 0.72, side: 1, width: 0.05, curl: 0.07, lift: 0.04 },
      ],
      material: cobaltSheetMat,
      tubularSegments: 56,
    }
  );

  const mainLiquidSheet = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.84, -0.16, 0.28),
      new THREE.Vector3(-0.46, -0.03, 0.4),
      new THREE.Vector3(0.04, 0.08, 0.41),
      new THREE.Vector3(0.48, 0.25, 0.27),
      new THREE.Vector3(0.75, 0.52, 0.06),
      new THREE.Vector3(0.68, 0.8, -0.1),
      new THREE.Vector3(0.35, 0.91, -0.18),
    ],
    {
      baseWidth: 0.185,
      thickness: 0.014,
      twistTurns: 0.78,
      phase: 1.72,
      scallopAmp: 0.44,
      crests: [
        { t: 0.12, amp: 0.76, side: 1, width: 0.046, curl: -0.08, lift: 0.04 },
        { t: 0.34, amp: 0.58, side: 1, width: 0.042, curl: 0.04, lift: 0.03 },
        { t: 0.58, amp: 1.06, side: -1, width: 0.07, curl: 0.08, lift: 0.05 },
        { t: 0.74, amp: 0.9, side: 1, width: 0.055, curl: 0.09, lift: 0.05 },
        { t: 0.88, amp: 0.72, side: 1, width: 0.045, curl: 0.07, lift: 0.04 },
      ],
      material: cobaltSheetMat,
      tubularSegments: 88,
    }
  );

  const rightWingVeil = createThinLiquidSheet(
    [
      new THREE.Vector3(0.26, 0.16, 0.36),
      new THREE.Vector3(0.62, 0.34, 0.22),
      new THREE.Vector3(0.76, 0.68, -0.02),
    ],
    {
      baseWidth: 0.2,
      thickness: 0.012,
      twistTurns: -0.28,
      phase: 0.55,
      scallopAmp: 0.44,
      crests: [
        { t: 0.48, amp: 0.82, side: -1, width: 0.06, curl: 0.08, lift: 0.04 },
        { t: 0.78, amp: 0.7, side: 1, width: 0.05, curl: 0.07, lift: 0.04 },
      ],
      material: cobaltSheetMat,
      tubularSegments: 52,
    }
  );

  const upperWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(0.66, 0.76, -0.09),
      new THREE.Vector3(0.54, 0.92, -0.16),
      new THREE.Vector3(0.26, 0.96, -0.16),
    ],
    { startRadius: 0.022, endRadius: 0.005, tipBulb: 0.014, material: cobaltStrandMat }
  );
  const leftWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(-0.78, -0.24, 0.24),
      new THREE.Vector3(-0.92, -0.02, 0.25),
      new THREE.Vector3(-0.76, 0.18, 0.28),
    ],
    { startRadius: 0.02, endRadius: 0.004, tipBulb: 0.013, material: cobaltStrandMat }
  );

  splashGroup.add(lowerLeftTail, mainLiquidSheet, rightWingVeil, upperWhip, leftWhip);

  const droplets = createInstancedDroplets(
    [
      [0.34, 0.92, -0.18, 0.032],
      [0.19, 0.96, -0.14, 0.02],
      [0.76, 0.92, -0.12, 0.017],
      [0.88, 0.72, -0.08, 0.02],
      [0.84, 0.22, 0.1, 0.023],
      [0.72, 0.08, 0.16, 0.014],
      [-0.68, 0.14, 0.3, 0.018],
      [-0.92, -0.06, 0.22, 0.014],
      [-0.78, -0.64, 0.14, 0.021],
      [-0.54, -0.64, 0.04, 0.016],
      [-0.12, 0.2, 0.4, 0.012],
      [0.08, -0.08, 0.43, 0.013],
    ],
    cobaltStrandMat
  );
  root.add(droplets);

  optimizeStampModel(root);

  const dispose = createDisposer(root, textures);
  return { root, particles: [], dispose, heroMatched: true };
}
