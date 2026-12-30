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

function createNumberWheelTextures(
  digits: string[]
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
    // Deep machined gunmetal recess so bright engraved steel numerals pop like watchmaker drums
    cCtx.fillStyle = "#1c202a";
    cCtx.fillRect(0, 0, width, height);
    bCtx.fillStyle = "#141414";
    bCtx.fillRect(0, 0, width, height);

    // Machined brushed-steel outer shoulders
    cCtx.fillStyle = "#b0bacb";
    cCtx.fillRect(0, 0, width, 16);
    cCtx.fillRect(0, height - 16, width, 16);
    bCtx.fillStyle = "#c4c4c4";
    bCtx.fillRect(0, 0, width, 16);
    bCtx.fillRect(0, height - 16, width, 16);

    const slots = digits.length;
    const slotW = width / slots;
    for (let i = 0; i < slots; i++) {
      const cx = i * slotW + slotW * 0.5;
      cCtx.fillStyle = "#0e1118";
      cCtx.fillRect(i * slotW, 16, 7, height - 32);
      bCtx.fillStyle = "#020202";
      bCtx.fillRect(i * slotW, 16, 7, height - 32);

      cCtx.fillStyle = "#485162";
      cCtx.fillRect(i * slotW + 9, 24, slotW - 18, height - 48);
      bCtx.fillStyle = "#626262";
      bCtx.fillRect(i * slotW + 9, 24, slotW - 18, height - 48);

      cCtx.save();
      cCtx.translate(cx, height / 2);
      cCtx.rotate(Math.PI / 2);
      cCtx.font = `800 126px ui-monospace, "Segoe UI", Arial, sans-serif`;
      cCtx.textAlign = "center";
      cCtx.textBaseline = "middle";
      cCtx.fillStyle = "#0c0f16";
      cCtx.fillText(digits[i], 4, 4);
      cCtx.fillStyle = "#ffffff";
      cCtx.fillText(digits[i], 0, 0);
      cCtx.restore();

      bCtx.save();
      bCtx.translate(cx, height / 2);
      bCtx.rotate(Math.PI / 2);
      bCtx.fillStyle = "#ffffff";
      bCtx.font = `800 126px ui-monospace, "Segoe UI", Arial, sans-serif`;
      bCtx.textAlign = "center";
      bCtx.textBaseline = "middle";
      bCtx.fillText(digits[i], 0, 0);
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

function createKnurledMetalKnob(
  radius: number,
  depth: number,
  flutes: number,
  material: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  const pts = flutes * 2;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius - 0.016;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    steps: 1,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

/**
 * 07 VIOLET COUNTER — Cinematic luxury 360° 3D model aligned 1:1 with Studio Hero:
 * - Seamless anodized deep-amethyst faceted handle with velvety metallic clearcoat (zero seam!)
 * - High-contrast CNC brushed stainless steel yoke frame with mirror-chrome rivets & shaft
 * - 6 precision engraved watchmaker steel numbering wheels with crisp legible digits
 * - Backlit luminous amethyst-violet liquid wave + organic fluid whips + glossy droplets
 */
export function buildVioletCounterModel(): Stamp3DAssetBundle {
  const root = new THREE.Group();
  const stampBody = new THREE.Group();
  root.add(stampBody);

  const shared = createSharedStudioMaterials();
  const textures: THREE.Texture[] = [...shared.textures];

  // Luxury satin-anodized deep amethyst handle (seamless, rich facet highlights)
  const violetHandleMat = new THREE.MeshPhysicalMaterial({
    color: 0x452878,
    roughness: 0.28,
    metalness: 0.36,
    clearcoat: 0.52,
    clearcoatRoughness: 0.18,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xb07eff),
    roughnessMap: shared.microGrainTex,
    normalMap: shared.microGrainNormalTex,
    normalScale: new THREE.Vector2(0.12, 0.12),
    envMapIntensity: 1.52,
  });

  // High-contrast CNC brushed stainless steel yoke
  const brushedSteelYokeMat = new THREE.MeshPhysicalMaterial({
    color: 0xb6c0ce,
    roughness: 0.2,
    metalness: 0.96,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.36, 0.36),
    clearcoat: 0.26,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.65,
  });

  // Luminous backlit amethyst-violet liquid wave
  const violetSheetMat = createCinematicLiquidMaterial({
    coreColor: 0x3b1280,
    rimColor: 0xb874ff,
    rimStrength: 1.48,
    subsurfaceStrength: 0.38,
    opacity: 0.92,
    metalness: 0.08,
    roughness: 0.018,
    doubleSide: true,
  });

  const violetDropMat = createCinematicLiquidMaterial({
    coreColor: 0x461894,
    rimColor: 0xc68aff,
    rimStrength: 1.52,
    subsurfaceStrength: 0.4,
    opacity: 0.96,
    metalness: 0.1,
    roughness: 0.016,
  });

  // =========================================================================
  // 1. SEAMLESS FACETED ANODIZED AMETHYST HANDLE + STEPPED CHROME COLLAR
  // =========================================================================
  const handleProfile = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.215, 0.24),
    new THREE.Vector2(0.275, 0.5),
    new THREE.Vector2(0.38, 0.72),
    new THREE.Vector2(0.39, 0.9),
    new THREE.Vector2(0.365, 1.0),
    new THREE.Vector2(0.31, 1.04),
    new THREE.Vector2(0.14, 1.045),
    new THREE.Vector2(0.001, 1.046),
  ]);
  const handleGeo = new THREE.LatheGeometry(handleProfile.getPoints(52), 72);
  const hPos = handleGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vy = hPos.getY(i);
    const vz = hPos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r > 0.06 && vy > 0.22 && vy < 0.98) {
      const angle = Math.atan2(vz, vx);
      const vWeight = Math.sin(((vy - 0.22) / 0.76) * Math.PI);
      const facetWave = Math.cos(angle * 8);
      const facetScale = 1.0 - 0.095 * vWeight * (0.5 - 0.5 * facetWave);
      hPos.setXYZ(i, vx * facetScale * 1.06, vy, vz * facetScale * 0.9);
    } else {
      hPos.setXYZ(i, vx * 1.06, vy, vz * 0.9);
    }
  }
  handleGeo.computeVertexNormals();

  const handleMesh = new THREE.Mesh(handleGeo, violetHandleMat);
  handleMesh.position.y = 0.55;
  stampBody.add(handleMesh);

  const neckCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.225, 0.252, 0.088, 48),
    shared.chromeTrimMat
  );
  neckCollar.position.y = 0.53;
  const collarChamfer = new THREE.Mesh(
    new THREE.TorusGeometry(0.226, 0.007, 12, 48),
    shared.chromeTrimMat
  );
  collarChamfer.rotation.x = Math.PI / 2;
  collarChamfer.position.y = 0.572;
  stampBody.add(neckCollar, collarChamfer);

  // =========================================================================
  // 2. CNC BRUSHED STAINLESS STEEL YOKE, SHAFT & 6 ENGRAVED STEEL WHEELS
  // =========================================================================
  const yokeHalfX = 0.7;
  const yokeDepth = 0.64;

  const topYoke = new THREE.Mesh(
    createStudioBeveledBox(1.54, 0.125, yokeDepth, 0.078, 0.028),
    brushedSteelYokeMat
  );
  topYoke.position.set(0, 0.44, 0);
  stampBody.add(topYoke);

  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(
      createStudioBeveledBox(0.12, 1.66, yokeDepth, 0.058, 0.024),
      brushedSteelYokeMat
    );
    leg.position.set(side * yokeHalfX, -0.38, 0);
    stampBody.add(leg);

    for (const zOff of [-0.2, 0.2]) {
      const rivet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.034, 20),
        shared.chromeTrimMat
      );
      rivet.rotation.z = Math.PI / 2;
      rivet.position.set(side * (yokeHalfX + 0.062), -1.04, zOff);
      stampBody.add(rivet);
    }
  }

  const baseY = -1.16;
  const baseFront = new THREE.Mesh(
    createStudioBeveledBox(1.52, 0.09, 0.105, 0.028, 0.016),
    brushedSteelYokeMat
  );
  baseFront.position.set(0, baseY, (yokeDepth - 0.105) / 2);
  const baseBack = new THREE.Mesh(
    createStudioBeveledBox(1.52, 0.09, 0.105, 0.028, 0.016),
    brushedSteelYokeMat
  );
  baseBack.position.set(0, baseY, -(yokeDepth - 0.105) / 2);
  stampBody.add(baseFront, baseBack);

  const mainShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.102, 0.102, 0.6, 32),
    shared.chromeTrimMat
  );
  mainShaft.position.set(0, 0.12, 0);
  const shaftBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.17, 32),
    brushedSteelYokeMat
  );
  shaftBoss.position.set(0, 0.25, 0);
  const crossBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 1.34, 24),
    shared.chromeTrimMat
  );
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(0, 0.25, 0);
  stampBody.add(mainShaft, shaftBoss, crossBar);

  const wheelCageTop = new THREE.Mesh(
    createStudioBeveledBox(1.2, 0.11, 0.6, 0.05, 0.02),
    brushedSteelYokeMat
  );
  wheelCageTop.position.set(0, -0.14, 0);
  stampBody.add(wheelCageTop);

  for (const side of [-1, 1] as const) {
    const cageCheek = new THREE.Mesh(
      createStudioBeveledBox(0.072, 0.7, 0.54, 0.036, 0.016),
      brushedSteelYokeMat
    );
    cageCheek.position.set(side * 0.56, -0.5, 0);
    stampBody.add(cageCheek);
  }

  const wheelAxle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 1.62, 26),
    shared.chromeTrimMat
  );
  wheelAxle.rotation.z = Math.PI / 2;
  wheelAxle.position.set(0, -0.54, 0);
  stampBody.add(wheelAxle);

  const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const { colorMap: wheelColorMap, bumpMap: wheelBumpMap } =
    createNumberWheelTextures(digits);
  textures.push(wheelColorMap, wheelBumpMap);

  // Watchmaker engraved metallic wheel surface (high legibility + crisp speculars!)
  const wheelSurfaceMat = new THREE.MeshPhysicalMaterial({
    map: wheelColorMap,
    bumpMap: wheelBumpMap,
    bumpScale: 0.064,
    roughness: 0.24,
    metalness: 0.82,
    clearcoat: 0.26,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.5,
  });

  const wheelRadius = 0.305;
  const wheelWidth = 0.142;
  const wheelSpacing = 0.164;
  const wheelOffsets = [0.62, 1.25, 1.88, 2.51, 0.0, 0.94];

  for (let i = 0; i < 6; i++) {
    const wx = (i - 2.5) * wheelSpacing;
    const wGeo = new THREE.CylinderGeometry(
      wheelRadius,
      wheelRadius,
      wheelWidth,
      48
    );
    wGeo.rotateZ(Math.PI / 2);
    const wMesh = new THREE.Mesh(wGeo, [
      wheelSurfaceMat,
      brushedSteelYokeMat,
      brushedSteelYokeMat,
    ]);
    wMesh.position.set(wx, -0.54, 0);
    wMesh.rotation.x = wheelOffsets[i];
    stampBody.add(wMesh);

    if (i < 5) {
      const sep = new THREE.Mesh(
        new THREE.CylinderGeometry(
          wheelRadius * 0.89,
          wheelRadius * 0.89,
          0.018,
          32
        ),
        shared.seamDarkMat
      );
      sep.rotation.z = Math.PI / 2;
      sep.position.set(wx + wheelSpacing / 2, -0.54, 0);
      stampBody.add(sep);
    }
  }

  // Prominent knurled stainless side knob (left) & sculpted advance lever (right)
  const leftKnob = createKnurledMetalKnob(0.175, 0.13, 30, brushedSteelYokeMat);
  leftKnob.position.set(-yokeHalfX - 0.125, -0.54, 0);
  const leftKnobFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.026, 28),
    shared.chromeTrimMat
  );
  leftKnobFace.rotation.z = Math.PI / 2;
  leftKnobFace.position.set(-yokeHalfX - 0.192, -0.54, 0);
  stampBody.add(leftKnob, leftKnobFace);

  const leverHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.075, 26),
    brushedSteelYokeMat
  );
  leverHub.rotation.z = Math.PI / 2;
  leverHub.position.set(yokeHalfX + 0.09, -0.54, 0);
  const leverArm = new THREE.Mesh(
    createStudioBeveledBox(0.052, 0.32, 0.08, 0.018, 0.01),
    shared.chromeTrimMat
  );
  leverArm.position.set(yokeHalfX + 0.12, -0.41, 0.085);
  leverArm.rotation.x = 0.5;
  stampBody.add(leverHub, leverArm);

  stampBody.scale.setScalar(0.69);
  stampBody.position.set(-0.02, -0.04, 0);
  stampBody.rotation.set(0.16, -0.34, 0.3);

  // =========================================================================
  // 3. BACKLIT AMETHYST-VIOLET LOWER FLUID WAVE + ORGANIC WHIPS + DROPLETS
  // =========================================================================
  const lowerSplash = createThinLiquidSheet(
    [
      new THREE.Vector3(-0.76, -0.26, 0.14),
      new THREE.Vector3(-0.62, -0.62, 0.34),
      new THREE.Vector3(-0.14, -0.7, 0.44),
      new THREE.Vector3(0.42, -0.4, 0.32),
      new THREE.Vector3(0.74, -0.04, 0.02),
      new THREE.Vector3(0.56, 0.22, -0.18),
    ],
    {
      baseWidth: 0.21,
      thickness: 0.014,
      twistTurns: 0.55,
      phase: 0.85,
      scallopAmp: 0.44,
      crests: [
        { t: 0.16, amp: 0.78, side: 1, width: 0.045, curl: -0.08, lift: 0.04 },
        { t: 0.32, amp: 0.84, side: -1, width: 0.05, curl: 0.06, lift: 0.05 },
        { t: 0.68, amp: 0.88, side: -1, width: 0.055, curl: 0.08, lift: 0.04 },
        { t: 0.84, amp: 0.76, side: 1, width: 0.048, curl: 0.09, lift: 0.05 },
      ],
      material: violetSheetMat,
      tubularSegments: 84,
    }
  );

  const leftVioletWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(-0.72, -0.34, 0.18),
      new THREE.Vector3(-0.86, -0.18, 0.18),
      new THREE.Vector3(-0.78, 0.0, 0.12),
    ],
    { startRadius: 0.021, endRadius: 0.005, tipBulb: 0.014, material: violetDropMat }
  );
  const rightVioletWhip = createLiquidWhipTendril(
    [
      new THREE.Vector3(0.7, -0.02, 0.02),
      new THREE.Vector3(0.84, 0.16, -0.06),
      new THREE.Vector3(0.68, 0.32, -0.16),
    ],
    { startRadius: 0.02, endRadius: 0.004, tipBulb: 0.014, material: violetDropMat }
  );

  root.add(lowerSplash, leftVioletWhip, rightVioletWhip);

  const droplets = createInstancedDroplets(
    [
      [-0.82, -0.3, 0.2, 0.024],
      [-0.78, -0.18, 0.18, 0.013],
      [-0.5, -0.82, 0.38, 0.019],
      [-0.36, -0.86, 0.42, 0.012],
      [0.16, -0.74, 0.44, 0.02],
      [0.78, -0.18, 0.14, 0.022],
      [0.84, -0.08, 0.08, 0.014],
      [0.64, 0.28, -0.16, 0.018],
      [0.54, 0.34, -0.2, 0.012],
    ],
    violetDropMat
  );
  root.add(droplets);

  optimizeStampModel(root);

  const dispose = createDisposer(root, textures);
  return { root, particles: [], dispose, heroMatched: true };
}
