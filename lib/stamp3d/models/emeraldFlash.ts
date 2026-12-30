import * as THREE from "three";
import {
  Stamp3DAssetBundle,
  createCinematicLiquidMaterial,
  createCrystalAcrylicMaterial,
  createDisposer,
  createInstancedDroplets,
  createLiquidWhipTendril,
  createSharedStudioMaterials,
  createStudioBeveledBox,
  createThinLiquidSheet,
  optimizeStampModel,
} from "../sharedMaterials";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * 01 EMERALD FLASH — Cinematic luxury 360° 3D model aligned 1:1 with Studio Hero:
 * - Silky satin-anodized emerald handle with seamlessly sculpted C² concave oval thumb scoops
 * - High-contrast CNC brushed stainless steel double-stepped collar with mirror-chrome chamfer rings
 * - Precision satin-obsidian rectangular base with machined parting seam & subtle metallic trim
 * - Volumetric backlit emerald-jade liquid crown + organic arcing fluid whips + optical crystal bubbles
 */
export function buildEmeraldFlashModel(): Stamp3DAssetBundle {
  const root = new THREE.Group();
  const stampBody = new THREE.Group();
  root.add(stampBody);

  const shared = createSharedStudioMaterials();
  const textures: THREE.Texture[] = [...shared.textures];

  // Luxury satin anodized forest-emerald handle with subtle velvety clearcoat sheen
  const emeraldGripMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f3f2e,
    roughness: 0.3,
    metalness: 0.24,
    clearcoat: 0.56,
    clearcoatRoughness: 0.18,
    sheen: 0.28,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color(0x289968),
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.1, 0.1),
    envMapIntensity: 1.45,
  });

  // Satin obsidian-graphite anodized base housing (catches crisp studio rim highlights)
  const matteBaseMat = new THREE.MeshPhysicalMaterial({
    color: 0x13171d,
    roughness: 0.34,
    metalness: 0.26,
    clearcoat: 0.36,
    clearcoatRoughness: 0.24,
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.12, 0.12),
    envMapIntensity: 1.38,
  });

  // High-contrast CNC brushed stainless steel double collar
  const steelCollarMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2cbd6,
    roughness: 0.2,
    metalness: 0.96,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.32, 0.32),
    clearcoat: 0.28,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.6,
  });

  // Luminous backlit emerald-jade glossy liquid (zero jagged alphaTest holes!)
  const emeraldSheetMat = createCinematicLiquidMaterial({
    coreColor: 0x063826,
    rimColor: 0x2de896,
    rimStrength: 1.25,
    subsurfaceStrength: 0.32,
    opacity: 0.94,
    metalness: 0.08,
    roughness: 0.02,
    doubleSide: true,
  });

  const emeraldStrandMat = createCinematicLiquidMaterial({
    coreColor: 0x084630,
    rimColor: 0x3ef2a4,
    rimStrength: 1.3,
    subsurfaceStrength: 0.34,
    opacity: 0.96,
    metalness: 0.1,
    roughness: 0.018,
  });

  // Optical Fresnel crystal-emerald bubbles (clear centers, crisp glowing edges!)
  const crystalBubbleMat = createCrystalAcrylicMaterial({
    tint: 0xbaf5da,
    baseAlpha: 0.16,
    edgeAlpha: 0.72,
    rimGlow: 0.82,
  });

  // =========================================================================
  // 1. PRECISION SATIN-OBSIDIAN RECTANGULAR BASE WITH PARTING GROOVE & LIP
  // =========================================================================
  const baseUpper = new THREE.Mesh(
    createStudioBeveledBox(1.22, 0.4, 0.82, 0.115, 0.046),
    matteBaseMat
  );
  baseUpper.position.y = -0.36;
  stampBody.add(baseUpper);

  // Subtle machined top deck collar recess ring around the steel base seat
  const deckRecess = new THREE.Mesh(
    new THREE.CylinderGeometry(0.415, 0.425, 0.016, 64),
    shared.seamDarkMat
  );
  deckRecess.position.y = -0.158;
  stampBody.add(deckRecess);

  // Clean recessed parting seam + ultra-thin dark-steel micro accent line
  const baseGroove = new THREE.Mesh(
    createStudioBeveledBox(1.165, 0.036, 0.765, 0.09, 0.008),
    shared.seamDarkMat
  );
  baseGroove.position.y = -0.57;
  const seamTrim = new THREE.Mesh(
    createStudioBeveledBox(1.185, 0.009, 0.785, 0.096, 0.003),
    steelCollarMat
  );
  seamTrim.position.y = -0.556;
  stampBody.add(baseGroove, seamTrim);

  // Distinct lower bottom lip skirt
  const baseBottomLip = new THREE.Mesh(
    createStudioBeveledBox(1.21, 0.115, 0.81, 0.105, 0.026),
    matteBaseMat
  );
  baseBottomLip.position.y = -0.635;
  stampBody.add(baseBottomLip);

  // Underside flash-gel emerald die window (visible when tilted/rotated underneath)
  const gelDieFrame = new THREE.Mesh(
    createStudioBeveledBox(1.04, 0.024, 0.64, 0.05, 0.006),
    shared.seamDarkMat
  );
  gelDieFrame.position.y = -0.692;
  const gelDie = new THREE.Mesh(
    createStudioBeveledBox(0.96, 0.028, 0.56, 0.04, 0.007),
    emeraldStrandMat
  );
  gelDie.position.y = -0.702;
  stampBody.add(gelDieFrame, gelDie);

  // =========================================================================
  // 2. CNC BRUSHED DOUBLE-STEPPED STAINLESS STEEL COLLAR + MIRROR CHAMFER RINGS
  // =========================================================================
  const collarLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.356, 0.382, 0.084, 72),
    steelCollarMat
  );
  collarLower.position.y = -0.114;
  stampBody.add(collarLower);

  const lowerChamferRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.007, 12, 72),
    shared.chromeTrimMat
  );
  lowerChamferRing.rotation.x = Math.PI / 2;
  lowerChamferRing.position.y = -0.153;
  stampBody.add(lowerChamferRing);

  // Crisp machined step groove between the two steel collar tiers
  const collarStepGroove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.324, 0.33, 0.022, 72),
    shared.seamDarkMat
  );
  collarStepGroove.position.y = -0.07;
  const stepChamferRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.354, 0.0065, 12, 72),
    shared.chromeTrimMat
  );
  stepChamferRing.rotation.x = Math.PI / 2;
  stepChamferRing.position.y = -0.074;
  stampBody.add(collarStepGroove, stepChamferRing);

  // Upper slimmer brushed steel collar sleeve
  const collarUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.314, 0.338, 0.136, 72),
    steelCollarMat
  );
  collarUpper.position.y = 0.005;
  stampBody.add(collarUpper);

  // Mirror-chrome top bevel ring + dark crevice shadow groove where handle seats
  const collarTopRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.315, 0.0085, 14, 72),
    shared.chromeTrimMat
  );
  collarTopRim.rotation.x = Math.PI / 2;
  collarTopRim.position.y = 0.072;
  const handleSeatShadow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.296, 0.302, 0.016, 72),
    shared.seamDarkMat
  );
  handleSeatShadow.position.y = 0.076;
  stampBody.add(collarTopRim, handleSeatShadow);

  // =========================================================================
  // 3. SEAMLESSLY SCULPTED SATIN FOREST-GREEN HANDLE (ZERO JAGGED OVAL SEAM!)
  // =========================================================================
  const handleProfile = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.294, 0.0),
    new THREE.Vector2(0.296, 0.16),
    new THREE.Vector2(0.336, 0.42),
    new THREE.Vector2(0.382, 0.7),
    new THREE.Vector2(0.372, 0.92),
    new THREE.Vector2(0.278, 1.04),
    new THREE.Vector2(0.132, 1.08),
    new THREE.Vector2(0.001, 1.092),
  ]);
  const handleGeo = new THREE.LatheGeometry(handleProfile.getPoints(64), 112);
  const hPos = handleGeo.attributes.position;
  // C²-smooth continuous elliptical thumb dish on front (+Z) & back (-Z) — silky speculars!
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vy = hPos.getY(i);
    const vz = hPos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r > 0.04 && vy > 0.14 && vy < 1.04) {
      const angle = Math.atan2(vz, vx);
      // Normalized elliptical distance on the front/back face
      const nx = Math.cos(angle) / 0.56;
      const ny = (vy - 0.64) / 0.34;
      const ellipDist = Math.hypot(nx, ny);
      const fbMask = smoothstep(0.18, 0.55, Math.abs(Math.sin(angle)));
      // Smooth concave scoop inside ellipDist < 1.0 + gentle rounded shoulder swell at ~1.05
      const scoop = (1.0 - smoothstep(0.0, 1.02, ellipDist)) * fbMask;
      const rimSwell =
        Math.exp(-Math.pow((ellipDist - 1.06) / 0.24, 2)) * 0.022 * fbMask;
      const radialScale = 1.0 - 0.175 * scoop + rimSwell;
      hPos.setXYZ(i, vx * radialScale * 1.02, vy, vz * radialScale * 0.92);
    } else {
      hPos.setXYZ(i, vx * 1.02, vy, vz * 0.92);
    }
  }
  handleGeo.computeVertexNormals();

  const handle = new THREE.Mesh(handleGeo, emeraldGripMat);
  handle.position.y = 0.068;
  stampBody.add(handle);

  // Exact 1:1 silhouette scale, position & tilt matching Studio Hero PNG
  stampBody.scale.setScalar(0.86);
  stampBody.position.set(0.02, -0.02, 0);
  stampBody.rotation.set(0.19, -0.34, -0.24);

  // =========================================================================
  // 4. VOLUMETRIC BACKLIT EMERALD SPLASH + ORGANIC FLUID WHIPS + CRYSTAL BUBBLES
  // =========================================================================
  const mainCrown = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.74, 0.24, 0.06),
      new THREE.Vector3(-0.88, -0.18, 0.24),
      new THREE.Vector3(-0.5, -0.64, 0.4),
      new THREE.Vector3(0.08, -0.78, 0.34),
      new THREE.Vector3(0.64, -0.52, 0.18),
      new THREE.Vector3(0.84, -0.1, 0.02),
      new THREE.Vector3(0.72, 0.24, -0.08),
    ],
    {
      baseWidth: 0.24,
      thickness: 0.015,
      twistTurns: 0.55,
      phase: 0.65,
      scallopAmp: 0.44,
      crests: [
        { t: 0.14, amp: 0.84, side: 1, width: 0.045, curl: -0.09, lift: 0.05 },
        { t: 0.28, amp: 0.72, side: -1, width: 0.048, curl: -0.06, lift: 0.04 },
        { t: 0.46, amp: 0.9, side: -1, width: 0.055, curl: 0.04, lift: 0.05 },
        { t: 0.72, amp: 0.8, side: 1, width: 0.05, curl: 0.08, lift: 0.05 },
        { t: 0.86, amp: 0.76, side: -1, width: 0.046, curl: 0.09, lift: 0.04 },
      ],
      material: emeraldSheetMat,
      tubularSegments: 92,
    }
  );

  const frontCupSheet = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.58, -0.52, 0.36),
      new THREE.Vector3(-0.06, -0.82, 0.44),
      new THREE.Vector3(0.46, -0.62, 0.34),
    ],
    {
      baseWidth: 0.19,
      thickness: 0.013,
      twistTurns: -0.25,
      phase: 1.1,
      scallopAmp: 0.4,
      crests: [
        { t: 0.36, amp: 0.78, side: -1, width: 0.06, curl: -0.05, lift: 0.04 },
        { t: 0.72, amp: 0.66, side: 1, width: 0.055, curl: 0.06, lift: 0.03 },
      ],
      material: emeraldSheetMat,
      tubularSegments: 52,
    }
  );

  // Sculpted arcing fluid whips curving organically out of the splash crown
  const leftWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(-0.82, 0.02, 0.18),
      new THREE.Vector3(-0.92, 0.24, 0.14),
      new THREE.Vector3(-0.8, 0.44, 0.08),
    ],
    { startRadius: 0.024, endRadius: 0.005, tipBulb: 0.015, material: emeraldStrandMat }
  );
  const rightWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(0.78, 0.06, -0.02),
      new THREE.Vector3(0.92, 0.28, -0.04),
      new THREE.Vector3(0.84, 0.46, -0.08),
    ],
    { startRadius: 0.022, endRadius: 0.005, tipBulb: 0.014, material: emeraldStrandMat }
  );
  const lowWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(-0.34, -0.74, 0.39),
      new THREE.Vector3(-0.56, -0.84, 0.38),
      new THREE.Vector3(-0.74, -0.78, 0.34),
    ],
    { startRadius: 0.02, endRadius: 0.004, tipBulb: 0.012, material: emeraldStrandMat }
  );

  root.add(mainCrown, frontCupSheet, leftWhip, rightWhip, lowWhip);

  const crystalDroplets = createInstancedDroplets(
    [
      [-0.51, 0.42, 0.22, 0.044],
      [0.86, 0.38, 0.08, 0.036],
      [-0.68, -0.76, 0.34, 0.038],
      [-0.96, -0.06, 0.2, 0.022],
      [0.94, -0.1, 0.06, 0.02],
      [0.54, 0.26, 0.06, 0.018],
    ],
    crystalBubbleMat
  );

  const inkDroplets = createInstancedDroplets(
    [
      [-0.84, 0.22, 0.14, 0.017],
      [-0.94, -0.44, 0.3, 0.019],
      [-0.4, -0.94, 0.4, 0.021],
      [0.58, 0.08, 0.14, 0.016],
      [0.9, 0.08, 0.04, 0.02],
      [0.72, -0.74, 0.2, 0.017],
      [0.34, -0.88, 0.36, 0.014],
      [-0.76, -0.62, 0.36, 0.012],
      [0.96, 0.32, -0.04, 0.014],
      [-0.88, 0.48, 0.08, 0.013],
    ],
    emeraldStrandMat
  );

  root.add(crystalDroplets, inkDroplets);

  optimizeStampModel(root);

  const dispose = createDisposer(root, textures);
  return { root, particles: [], dispose, heroMatched: true };
}
