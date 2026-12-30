import * as THREE from "three";
import {
  Stamp3DAssetBundle,
  createCinematicLiquidMaterial,
  createDisposer,
  createInstancedDroplets,
  createLiquidWhipTendril,
  createSharedStudioMaterials,
  createThinLiquidSheet,
  optimizeStampModel,
} from "../sharedMaterials";

/**
 * 04 CRIMSON SEAL — Cinematic luxury 360° 3D model aligned 1:1 with Studio Hero:
 * - Luxury bead-blasted anodized ruby-crimson aluminum handle with machined top crown bevel ring
 * - High-contrast brushed 18k champagne-gold flared waist with fine lathe-turned micro-grooves
 * - Satin obsidian-graphite cylindrical barrel with thin gold parting trim & tactile grooves
 * - Backlit glowing liquid ruby splash waves + organic arcing fluid whips + droplets
 */
export function buildCrimsonSealModel(): Stamp3DAssetBundle {
  const root = new THREE.Group();
  const stampBody = new THREE.Group();
  root.add(stampBody);

  const shared = createSharedStudioMaterials();
  const textures: THREE.Texture[] = [...shared.textures];

  // Luxury anodized ruby-crimson aluminum (rich metallic highlight roll-off!)
  const crimsonAnodizedMat = new THREE.MeshPhysicalMaterial({
    color: 0x9b1824,
    roughness: 0.24,
    metalness: 0.66,
    clearcoat: 0.48,
    clearcoatRoughness: 0.16,
    sheen: 0.22,
    sheenColor: new THREE.Color(0xff4d62),
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.12, 0.12),
    envMapIntensity: 1.55,
  });

  // High-contrast brushed champagne-gold brass waist (zero muddy flat emissive!)
  const brushedGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c370,
    roughness: 0.19,
    metalness: 0.96,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.28, 0.28),
    clearcoat: 0.34,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.68,
  });

  const polishedGoldTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4d888,
    roughness: 0.09,
    metalness: 0.99,
    clearcoat: 0.52,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.85,
  });

  // Satin anodized graphite-black barrel (catches sharp rim light along vertical silhouette)
  const matteBarrelMat = new THREE.MeshPhysicalMaterial({
    color: 0x13161c,
    roughness: 0.34,
    metalness: 0.28,
    clearcoat: 0.32,
    clearcoatRoughness: 0.24,
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.14, 0.14),
    envMapIntensity: 1.42,
  });

  // Luminous backlit liquid ruby glass splash
  const crimsonSheetMat = createCinematicLiquidMaterial({
    coreColor: 0x730612,
    rimColor: 0xff3b58,
    rimStrength: 1.45,
    subsurfaceStrength: 0.36,
    opacity: 0.93,
    metalness: 0.08,
    roughness: 0.018,
    doubleSide: true,
  });

  const crimsonStrandMat = createCinematicLiquidMaterial({
    coreColor: 0x860918,
    rimColor: 0xff526c,
    rimStrength: 1.5,
    subsurfaceStrength: 0.38,
    opacity: 0.96,
    metalness: 0.1,
    roughness: 0.016,
  });

  // =========================================================================
  // 1. SATIN OBSIDIAN CYLINDRICAL BARREL WITH MACHINED GROOVES & GOLD ACCENT
  // =========================================================================
  const barrelUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.455, 0.455, 0.48, 84),
    matteBarrelMat
  );
  barrelUpper.position.y = -0.5;
  stampBody.add(barrelUpper);

  const barrelShoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.455, 0.085, 84),
    matteBarrelMat
  );
  barrelShoulder.position.y = -0.22;
  stampBody.add(barrelShoulder);

  // Crisp recessed horizontal parting grooves + subtle brushed-gold parting accent
  const barrelGroove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.434, 0.434, 0.024, 84),
    shared.seamDarkMat
  );
  barrelGroove.position.y = -0.75;
  const barrelGoldAccent = new THREE.Mesh(
    new THREE.TorusGeometry(0.451, 0.006, 12, 84),
    polishedGoldTrimMat
  );
  barrelGoldAccent.rotation.x = Math.PI / 2;
  barrelGoldAccent.position.y = -0.735;

  const barrelUpperGroove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.442, 0.442, 0.015, 84),
    shared.seamDarkMat
  );
  barrelUpperGroove.position.y = -0.34;
  stampBody.add(barrelGroove, barrelGoldAccent, barrelUpperGroove);

  // Lower straight satin-black cap lip
  const barrelLowerCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.452, 0.438, 0.15, 84),
    matteBarrelMat
  );
  barrelLowerCap.position.y = -0.835;
  stampBody.add(barrelLowerCap);

  // Underside round crimson rubber seal die (visible when rotating underneath)
  const roundDie = new THREE.Mesh(
    new THREE.CylinderGeometry(0.375, 0.375, 0.026, 64),
    crimsonAnodizedMat
  );
  roundDie.position.y = -0.92;
  stampBody.add(roundDie);

  // =========================================================================
  // 2. SHORT FLARED BRUSHED-GOLD WAIST COLLAR + PRECISION LATHE RINGS
  // =========================================================================
  const waistCurve = new THREE.SplineCurve([
    new THREE.Vector2(0.395, 0.0),
    new THREE.Vector2(0.355, 0.08),
    new THREE.Vector2(0.315, 0.2),
    new THREE.Vector2(0.305, 0.31),
  ]);
  const goldWaist = new THREE.Mesh(
    new THREE.LatheGeometry(waistCurve.getPoints(40), 84),
    brushedGoldMat
  );
  goldWaist.position.y = -0.18;
  stampBody.add(goldWaist);

  const goldLipLow = new THREE.Mesh(
    new THREE.TorusGeometry(0.395, 0.0085, 14, 84),
    polishedGoldTrimMat
  );
  goldLipLow.rotation.x = Math.PI / 2;
  goldLipLow.position.y = -0.176;

  const goldMidRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.0045, 10, 84),
    shared.seamDarkMat
  );
  goldMidRing.rotation.x = Math.PI / 2;
  goldMidRing.position.y = -0.068;

  const goldLipTop = new THREE.Mesh(
    new THREE.TorusGeometry(0.306, 0.007, 12, 84),
    shared.seamDarkMat
  );
  goldLipTop.rotation.x = Math.PI / 2;
  goldLipTop.position.y = 0.132;
  stampBody.add(goldLipLow, goldMidRing, goldLipTop);

  // =========================================================================
  // 3. FLAT-TOPPED ANODIZED RUBY HANDLE WITH STEPPED SHOULDER & CROWN BEZEL
  // =========================================================================
  const handlePts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.304, 0.0),
    new THREE.Vector2(0.306, 0.28),
    new THREE.Vector2(0.342, 0.39),
    new THREE.Vector2(0.422, 0.48),
    new THREE.Vector2(0.432, 0.56),
    new THREE.Vector2(0.428, 0.78),
    new THREE.Vector2(0.402, 0.87),
    new THREE.Vector2(0.33, 0.925),
    new THREE.Vector2(0.18, 0.945),
    new THREE.Vector2(0.001, 0.948),
  ];
  const handleCurve = new THREE.SplineCurve(handlePts);
  const handleMesh = new THREE.Mesh(
    new THREE.LatheGeometry(handleCurve.getPoints(64), 96),
    crimsonAnodizedMat
  );
  handleMesh.position.y = 0.13;
  stampBody.add(handleMesh);

  // Fine machined gold crown inlay ring perched flush in the flat top face
  const topCrownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.0055, 12, 72),
    polishedGoldTrimMat
  );
  topCrownRing.rotation.x = Math.PI / 2;
  topCrownRing.position.y = 1.073;
  stampBody.add(topCrownRing);

  // Exact 1:1 scale, position & tilt matching Studio Hero PNG
  stampBody.scale.setScalar(0.87);
  stampBody.position.set(-0.01, -0.05, 0);
  stampBody.rotation.set(0.17, -0.22, -0.29);

  // =========================================================================
  // 4. BACKLIT RUBY LIQUID WAVES + ORGANIC WHIPS + GLOSSY DROPLETS
  // =========================================================================
  const mainCrown = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.48, 0.52, -0.02),
      new THREE.Vector3(-0.66, -0.04, 0.24),
      new THREE.Vector3(-0.48, -0.48, 0.44),
      new THREE.Vector3(0.04, -0.58, 0.48),
      new THREE.Vector3(0.54, -0.38, 0.32),
      new THREE.Vector3(0.7, 0.14, 0.04),
      new THREE.Vector3(0.68, 0.42, -0.12),
    ],
    {
      baseWidth: 0.22,
      thickness: 0.014,
      twistTurns: 0.62,
      phase: 0.8,
      scallopAmp: 0.46,
      crests: [
        { t: 0.1, amp: 0.88, side: 1, width: 0.045, curl: -0.09, lift: 0.05 },
        { t: 0.26, amp: 0.76, side: -1, width: 0.048, curl: -0.06, lift: 0.04 },
        { t: 0.48, amp: 0.84, side: -1, width: 0.055, curl: 0.04, lift: 0.05 },
        { t: 0.74, amp: 0.8, side: -1, width: 0.048, curl: 0.08, lift: 0.04 },
        { t: 0.88, amp: 0.9, side: 1, width: 0.048, curl: 0.09, lift: 0.05 },
      ],
      material: crimsonSheetMat,
      tubularSegments: 92,
    }
  );

  const frontCrestVeil = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.52, -0.42, 0.42),
      new THREE.Vector3(-0.06, -0.62, 0.5),
      new THREE.Vector3(0.42, -0.48, 0.4),
    ],
    {
      baseWidth: 0.175,
      thickness: 0.012,
      twistTurns: -0.28,
      phase: 0.6,
      scallopAmp: 0.45,
      crests: [
        { t: 0.35, amp: 0.72, side: -1, width: 0.055, curl: -0.05, lift: 0.04 },
        { t: 0.72, amp: 0.78, side: -1, width: 0.055, curl: 0.06, lift: 0.04 },
      ],
      material: crimsonSheetMat,
      tubularSegments: 52,
    }
  );

  const leftWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(-0.54, 0.36, 0.08),
      new THREE.Vector3(-0.66, 0.58, 0.02),
      new THREE.Vector3(-0.52, 0.74, -0.02),
    ],
    { startRadius: 0.022, endRadius: 0.005, tipBulb: 0.015, material: crimsonStrandMat }
  );
  const rightWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(0.68, 0.28, -0.04),
      new THREE.Vector3(0.84, 0.46, -0.08),
      new THREE.Vector3(0.76, 0.62, -0.14),
    ],
    { startRadius: 0.022, endRadius: 0.005, tipBulb: 0.014, material: crimsonStrandMat }
  );

  root.add(mainCrown, frontCrestVeil, leftWhip, rightWhip);

  const droplets = createInstancedDroplets(
    [
      [-0.48, 0.74, -0.02, 0.026],
      [-0.6, 0.14, 0.26, 0.02],
      [-0.82, -0.1, 0.28, 0.021],
      [-0.74, -0.56, 0.4, 0.017],
      [0.86, 0.52, -0.1, 0.021],
      [0.78, -0.22, 0.24, 0.024],
      [0.44, -0.74, 0.4, 0.021],
      [0.14, -0.78, 0.5, 0.015],
      [-0.28, -0.72, 0.5, 0.018],
      [0.9, 0.36, -0.06, 0.013],
    ],
    crimsonStrandMat
  );
  root.add(droplets);

  optimizeStampModel(root);

  const dispose = createDisposer(root, textures);
  return { root, particles: [], dispose, heroMatched: true };
}
