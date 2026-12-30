import * as THREE from "three";
import {
  Stamp3DAssetBundle,
  createDisposer,
  createSharedStudioMaterials,
  createSoftContactShadow,
  createStudioBeveledBox,
  optimizeStampModel,
} from "../sharedMaterials";

/**
 * Generates luxury 400gsm heavyweight cotton rag certificate paper albedo + deep sculptural
 * blind-embossed circular medallion relief bump map with soft raking shadows.
 */
function createEmbossedPaperTextures(): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  if (cCtx && bCtx) {
    // Rich warm cotton rag certificate stock with subtle vignette warmth
    const baseGrad = cCtx.createLinearGradient(0, 0, size, size);
    baseGrad.addColorStop(0, "#faf4e7");
    baseGrad.addColorStop(0.55, "#f3e9d6");
    baseGrad.addColorStop(1, "#eae0ca");
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = "#727272";
    bCtx.fillRect(0, 0, size, size);

    // Fine organic cotton rag fibers & subtle paper tooth
    let seed = 4201;
    for (let i = 0; i < 26000; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const px = seed % size;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const py = seed % size;
      const shade = 224 + (seed % 26);
      cCtx.fillStyle = `rgba(${shade}, ${shade - 9}, ${shade - 24}, 0.52)`;
      cCtx.fillRect(px, py, 2 + (seed % 3), 2);

      const bv = 96 + (seed % 40);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(px, py, 2, 2);
    }

    // Crisp soft contact shadow cast onto the paper by the brass round die & jaw arm
    const dieShadow = cCtx.createRadialGradient(
      size * 0.43,
      size * 0.34,
      size * 0.04,
      size * 0.46,
      size * 0.37,
      size * 0.39
    );
    dieShadow.addColorStop(0, "rgba(32, 21, 9, 0.66)");
    dieShadow.addColorStop(0.42, "rgba(44, 30, 14, 0.38)");
    dieShadow.addColorStop(1, "rgba(44, 30, 14, 0)");
    cCtx.fillStyle = dieShadow;
    cCtx.fillRect(0, 0, size, size);

    // Deeply sculpted blind-embossed circular heritage seal in foreground corner
    const cx = size * 0.54;
    const cy = size * 0.62;
    const outerR = 258;

    // Subtle pillowed emboss dome shading inside the circular impression
    const domeGrad = cCtx.createRadialGradient(
      cx - outerR * 0.24,
      cy - outerR * 0.24,
      outerR * 0.08,
      cx,
      cy,
      outerR * 1.08
    );
    domeGrad.addColorStop(0, "rgba(255, 253, 248, 0.56)");
    domeGrad.addColorStop(0.7, "rgba(244, 234, 214, 0.14)");
    domeGrad.addColorStop(0.95, "rgba(132, 108, 74, 0.22)");
    domeGrad.addColorStop(1, "rgba(132, 108, 74, 0)");
    cCtx.fillStyle = domeGrad;
    cCtx.beginPath();
    cCtx.arc(cx, cy, outerR * 1.08, 0, Math.PI * 2);
    cCtx.fill();

    const drawReliefRing = (r: number, lw: number) => {
      // Crisp warm raking-light cast shadow (lower-right)
      cCtx.beginPath();
      cCtx.arc(cx + 5.5, cy + 6.5, r, 0, Math.PI * 2);
      cCtx.strokeStyle = "rgba(86, 65, 38, 0.78)";
      cCtx.lineWidth = lw + 4;
      cCtx.stroke();

      // Secondary soft ambient trough
      cCtx.beginPath();
      cCtx.arc(cx + 2.5, cy + 3, r, 0, Math.PI * 2);
      cCtx.strokeStyle = "rgba(122, 98, 66, 0.42)";
      cCtx.lineWidth = lw + 6;
      cCtx.stroke();

      // Sunlit upper-left embossed crest highlight
      cCtx.beginPath();
      cCtx.arc(cx - 3, cy - 3, r, 0, Math.PI * 2);
      cCtx.strokeStyle = "rgba(255, 254, 250, 0.98)";
      cCtx.lineWidth = lw + 1;
      cCtx.stroke();

      bCtx.beginPath();
      bCtx.arc(cx, cy, r, 0, Math.PI * 2);
      bCtx.strokeStyle = "#ffffff";
      bCtx.lineWidth = lw + 7;
      bCtx.stroke();
    };

    drawReliefRing(outerR, 10);
    drawReliefRing(outerR - 20, 5.5);
    drawReliefRing(outerR - 86, 6.5);
    drawReliefRing(outerR - 152, 7.5);
    drawReliefRing(outerR - 208, 5);

    // 36 crisp embossed pearl beads around the outer border
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const px = cx + Math.cos(a) * (outerR - 38);
      const py = cy + Math.sin(a) * (outerR - 38);

      cCtx.beginPath();
      cCtx.arc(px + 3, py + 3.5, 8, 0, Math.PI * 2);
      cCtx.fillStyle = "rgba(92, 72, 46, 0.62)";
      cCtx.fill();

      cCtx.beginPath();
      cCtx.arc(px - 1.8, py - 1.8, 7.5, 0, Math.PI * 2);
      cCtx.fillStyle = "rgba(255, 254, 249, 0.98)";
      cCtx.fill();

      bCtx.beginPath();
      bCtx.arc(px, py, 8.5, 0, Math.PI * 2);
      bCtx.fillStyle = "#ffffff";
      bCtx.fill();
    }

    // Ornate radial laurel/filigree petals inside the medallion band
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const px = cx + Math.cos(a) * (outerR - 118);
      const py = cy + Math.sin(a) * (outerR - 118);

      cCtx.save();
      cCtx.translate(px + 3, py + 3.5);
      cCtx.rotate(a);
      cCtx.beginPath();
      cCtx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
      cCtx.strokeStyle = "rgba(92, 72, 46, 0.64)";
      cCtx.lineWidth = 5;
      cCtx.stroke();
      cCtx.restore();

      cCtx.save();
      cCtx.translate(px - 1.8, py - 1.8);
      cCtx.rotate(a);
      cCtx.beginPath();
      cCtx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
      cCtx.strokeStyle = "rgba(255, 254, 250, 0.98)";
      cCtx.lineWidth = 4.2;
      cCtx.stroke();
      cCtx.restore();

      bCtx.save();
      bCtx.translate(px, py);
      bCtx.rotate(a);
      bCtx.beginPath();
      bCtx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
      bCtx.strokeStyle = "#ffffff";
      bCtx.lineWidth = 8;
      bCtx.stroke();
      bCtx.restore();
    }

    // Central 8-point heritage star crest
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = cx + Math.cos(a) * 34;
      const ry = cy + Math.sin(a) * 34;
      cCtx.beginPath();
      cCtx.moveTo(cx + 2.5, cy + 3);
      cCtx.lineTo(rx + 2.5, ry + 3);
      cCtx.strokeStyle = "rgba(92, 72, 46, 0.68)";
      cCtx.lineWidth = 6.5;
      cCtx.stroke();

      cCtx.beginPath();
      cCtx.moveTo(cx - 1.5, cy - 1.5);
      cCtx.lineTo(rx - 1.5, ry - 1.5);
      cCtx.strokeStyle = "rgba(255, 254, 250, 0.98)";
      cCtx.lineWidth = 4.5;
      cCtx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(cx, cy);
      bCtx.lineTo(rx, ry);
      bCtx.strokeStyle = "#ffffff";
      bCtx.lineWidth = 8;
      bCtx.stroke();
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 8;
  return { colorMap, bumpMap };
}

/**
 * Builds a real solid curved cotton paper slab with physical thickness (top surface,
 * bottom surface, and 4 stitched curved rim edges).
 */
function createCurvedThickPaperGeometry(
  width: number,
  depth: number,
  thickness: number,
  segX = 32,
  segZ = 32
): { topGeo: THREE.BufferGeometry; bodyGeo: THREE.BufferGeometry } {
  const evalY = (x: number, z: number) =>
    -0.055 * Math.sin((x + width * 0.45) * 1.85) -
    0.068 * Math.pow(Math.max(0, z - 0.02), 1.5) +
    0.022 * Math.cos(z * 1.85);

  const topGeo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  topGeo.rotateX(-Math.PI / 2);
  const tPos = topGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    tPos.setY(i, evalY(x, z));
  }
  topGeo.computeVertexNormals();

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = segX + 1;

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ;
    const z = (vz - 0.5) * depth;
    for (let ix = 0; ix <= segX; ix++) {
      const ux = ix / segX;
      const x = (ux - 0.5) * width;
      positions.push(x, evalY(x, z) - thickness, z);
      uvs.push(ux, vz);
    }
  }
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = (iz + 1) * cols + ix;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const pushStrip = (pts: [number, number][]) => {
    const base = positions.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i];
      const yTop = evalY(x, z);
      const u = i / (pts.length - 1);
      positions.push(x, yTop, z);
      uvs.push(u, 1);
      positions.push(x, yTop - thickness, z);
      uvs.push(u, 0);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = base + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  };

  const frontEdge: [number, number][] = [];
  const backEdge: [number, number][] = [];
  for (let ix = 0; ix <= segX; ix++) {
    const x = (ix / segX - 0.5) * width;
    frontEdge.push([x, depth / 2]);
    backEdge.push([-x, -depth / 2]);
  }
  const rightEdge: [number, number][] = [];
  const leftEdge: [number, number][] = [];
  for (let iz = 0; iz <= segZ; iz++) {
    const z = (iz / segZ - 0.5) * depth;
    rightEdge.push([width / 2, -z]);
    leftEdge.push([-width / 2, z]);
  }
  pushStrip(frontEdge);
  pushStrip(rightEdge);
  pushStrip(backEdge);
  pushStrip(leftEdge);

  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  bodyGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  bodyGeo.setIndex(indices);
  bodyGeo.computeVertexNormals();

  return { topGeo, bodyGeo };
}

/**
 * Builds the smooth, flat, tapered S-curved ivory piano-enamel lever matching Studio Hero.
 */
function createSmoothTaperedLeverGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.46, 0.2);
  shape.quadraticCurveTo(-0.48, 0.34, -0.34, 0.42);
  shape.bezierCurveTo(-0.08, 0.62, 0.24, 1.0, 0.66, 1.44);
  shape.bezierCurveTo(0.88, 1.66, 1.04, 1.82, 1.18, 1.84);
  shape.quadraticCurveTo(1.26, 1.84, 1.24, 1.74);
  shape.bezierCurveTo(1.14, 1.54, 0.94, 1.32, 0.68, 1.08);
  shape.bezierCurveTo(0.32, 0.74, -0.04, 0.4, -0.34, 0.16);
  shape.quadraticCurveTo(-0.44, 0.12, -0.46, 0.2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 7,
    bevelSize: 0.044,
    bevelThickness: 0.048,
    curveSegments: 32,
  });
  geo.translate(0, 0, -0.07);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((x + 0.46) / 1.72, 0, 1);
    const zScale = 1.06 - 0.26 * Math.pow(t, 1.35);
    pos.setZ(i, z * zScale);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 08 IVORY EMBOSSER — Cinematic luxury 360° 3D model aligned 1:1 with Studio Hero:
 * - Sculptural piano-lacquer porcelain-ivory lever & base shroud (ZERO washed-out flat emissive!)
 * - Jewelry-grade satin brushed champagne-brass double cheek plates & mirror-brass pivot pins
 * - Precision 40 mm round brass die with machined chamfer collar & crevice rings
 * - Thick curved 400gsm cotton rag paper slab with deeply sculpted blind-embossed crest & soft shadows
 * - ZERO ink splash
 */
export function buildIvoryEmbosserModel(): Stamp3DAssetBundle {
  const root = new THREE.Group();
  const stampBody = new THREE.Group();
  root.add(stampBody);

  const shared = createSharedStudioMaterials();
  const { colorMap: paperColorMap, bumpMap: paperBumpMap } =
    createEmbossedPaperTextures();
  const baseShadow = createSoftContactShadow(0.95, 0.56, 0.44);
  const paperGroundShadow = createSoftContactShadow(1.08, 0.98, 0.3);

  const textures: THREE.Texture[] = [
    ...shared.textures,
    paperColorMap,
    paperBumpMap,
    baseShadow.texture,
    paperGroundShadow.texture,
  ];

  // Genuine glossy porcelain-ivory lacquer (ZERO flat emissive — real sculptural light & shadow!)
  const warmCreamMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7eee0,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35,
  });

  // Jewelry-grade satin brushed 18k champagne brass (rich espresso-to-gold reflections!)
  const warmSatinBrassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c470,
    roughness: 0.21,
    metalness: 0.95,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.28, 0.28),
    clearcoat: 0.32,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.72,
  });

  // Deeper antique brushed inner brass cheek layer for crisp layered metallic contrast
  const innerBrassLayerMat = new THREE.MeshPhysicalMaterial({
    color: 0xc29944,
    roughness: 0.28,
    metalness: 0.94,
    roughnessMap: shared.brushedTex,
    normalMap: shared.brushedNormalTex,
    normalScale: new THREE.Vector2(0.26, 0.26),
    envMapIntensity: 1.5,
  });

  // Mirror-polished solid brass domed pivot pins & die bezel ring
  const brassPinMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6dc8c,
    roughness: 0.09,
    metalness: 0.99,
    clearcoat: 0.55,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.9,
  });

  // Deep matte bronze crevice shadow ring for mechanical depth
  const brassCreviceMat = new THREE.MeshStandardMaterial({
    color: 0x2c200d,
    roughness: 0.72,
    metalness: 0.45,
  });

  // Tactile heavyweight cotton certificate paper (real raking-light bump relief, zero emissive wash!)
  const cottonPaperTopMat = new THREE.MeshStandardMaterial({
    map: paperColorMap,
    bumpMap: paperBumpMap,
    bumpScale: 0.135,
    roughness: 0.88,
    metalness: 0.0,
  });

  const cottonPaperEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xebe0cb,
    roughness: 0.92,
    metalness: 0.0,
  });

  // =========================================================================
  // 1. TWO LAYERED SATIN CHAMPAGNE-BRASS SIDE PLATES + PORCELAIN BASE SHROUD
  // =========================================================================
  const outerCheekShape = new THREE.Shape();
  outerCheekShape.moveTo(-0.56, 0.14);
  outerCheekShape.quadraticCurveTo(-0.56, 0.34, -0.36, 0.36);
  outerCheekShape.lineTo(0.28, 0.42);
  outerCheekShape.quadraticCurveTo(0.68, 0.44, 0.88, 0.1);
  outerCheekShape.quadraticCurveTo(1.0, -0.1, 1.24, -0.16);
  outerCheekShape.quadraticCurveTo(1.36, -0.2, 1.32, -0.3);
  outerCheekShape.lineTo(-0.18, -0.3);
  outerCheekShape.quadraticCurveTo(-0.34, -0.3, -0.32, -0.18);
  outerCheekShape.lineTo(0.26, -0.14);
  outerCheekShape.quadraticCurveTo(0.46, -0.12, 0.46, -0.02);
  outerCheekShape.quadraticCurveTo(0.46, 0.08, 0.26, 0.08);
  outerCheekShape.lineTo(-0.36, 0.05);
  outerCheekShape.quadraticCurveTo(-0.56, 0.04, -0.56, 0.14);
  outerCheekShape.closePath();

  const outerCheekGeo = new THREE.ExtrudeGeometry(outerCheekShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: 0.017,
    bevelThickness: 0.017,
    curveSegments: 24,
  });
  outerCheekGeo.translate(0, 0, -0.0375);

  const innerPlateShape = new THREE.Shape();
  innerPlateShape.moveTo(-0.48, 0.14);
  innerPlateShape.quadraticCurveTo(-0.48, 0.36, -0.24, 0.4);
  innerPlateShape.lineTo(0.32, 0.46);
  innerPlateShape.quadraticCurveTo(0.62, 0.48, 0.78, 0.18);
  innerPlateShape.lineTo(0.48, -0.26);
  innerPlateShape.lineTo(-0.22, -0.26);
  innerPlateShape.lineTo(-0.48, 0.14);
  innerPlateShape.closePath();

  const innerPlateGeo = new THREE.ExtrudeGeometry(innerPlateShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.013,
    bevelThickness: 0.013,
    curveSegments: 22,
  });
  innerPlateGeo.translate(0, 0, -0.0275);

  for (const side of [-1, 1] as const) {
    const outerCheek = new THREE.Mesh(outerCheekGeo, warmSatinBrassMat);
    outerCheek.position.set(0, 0, side * 0.26);
    const innerCheek = new THREE.Mesh(innerPlateGeo, innerBrassLayerMat);
    innerCheek.position.set(0.02, 0.01, side * 0.195);
    stampBody.add(outerCheek, innerCheek);
  }

  const rearBaseShape = new THREE.Shape();
  rearBaseShape.moveTo(0.3, -0.31);
  rearBaseShape.lineTo(1.38, -0.31);
  rearBaseShape.quadraticCurveTo(1.46, -0.22, 1.3, -0.14);
  rearBaseShape.quadraticCurveTo(1.04, -0.06, 0.9, 0.14);
  rearBaseShape.quadraticCurveTo(0.78, 0.34, 0.56, 0.34);
  rearBaseShape.lineTo(0.42, 0.04);
  rearBaseShape.lineTo(0.3, -0.31);
  rearBaseShape.closePath();

  const rearBaseGeo = new THREE.ExtrudeGeometry(rearBaseShape, {
    depth: 0.58,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: 0.026,
    bevelThickness: 0.026,
    curveSegments: 24,
  });
  rearBaseGeo.translate(0, 0, -0.29);
  stampBody.add(new THREE.Mesh(rearBaseGeo, warmCreamMat));

  const throatFloor = new THREE.Mesh(
    createStudioBeveledBox(0.84, 0.12, 0.5, 0.042, 0.02),
    warmSatinBrassMat
  );
  throatFloor.position.set(0.18, -0.24, 0);
  stampBody.add(throatFloor);

  // =========================================================================
  // 2. MIRROR-BRASS DOMED PIVOT PINS WITH RECESSED CREVICE WASHERS
  // =========================================================================
  const pinPositions: [number, number, number][] = [
    [-0.36, 0.21, 0.072],
    [-0.18, 0.14, 0.044],
    [0.24, 0.25, 0.064],
  ];
  for (const [px, py, pr] of pinPositions) {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(pr, pr, 0.66, 28),
      brassPinMat
    );
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(px, py, 0);
    stampBody.add(shaft);

    for (const zSide of [-1, 1] as const) {
      const seatRing = new THREE.Mesh(
        new THREE.TorusGeometry(pr * 1.12, 0.006, 10, 28),
        brassCreviceMat
      );
      seatRing.position.set(px, py, zSide * 0.312);
      stampBody.add(seatRing);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(
          pr * 1.06,
          20,
          14,
          0,
          Math.PI * 2,
          0,
          Math.PI * 0.55
        ),
        brassPinMat
      );
      cap.rotation.x = zSide > 0 ? Math.PI / 2 : -Math.PI / 2;
      cap.position.set(px, py, zSide * 0.32);
      stampBody.add(cap);
    }
  }

  const camTab = new THREE.Mesh(
    createStudioBeveledBox(0.28, 0.14, 0.38, 0.05, 0.022),
    warmSatinBrassMat
  );
  camTab.position.set(0.06, 0.36, 0);
  camTab.rotation.z = -0.35;
  stampBody.add(camTab);

  // =========================================================================
  // 3. SMOOTH FLAT TAPERED PORCELAIN-IVORY LEVER
  // =========================================================================
  const leverMesh = new THREE.Mesh(
    createSmoothTaperedLeverGeometry(),
    warmCreamMat
  );
  stampBody.add(leverMesh);

  // =========================================================================
  // 4. SOLID BRUSHED-BRASS JAWS & PRECISION 40 MM ROUND SEAL DIE
  // =========================================================================
  const upperJawArm = new THREE.Mesh(
    createStudioBeveledBox(0.76, 0.11, 0.34, 0.042, 0.018),
    warmSatinBrassMat
  );
  upperJawArm.position.set(-0.18, 0.04, 0);
  const lowerJawArm = new THREE.Mesh(
    createStudioBeveledBox(0.84, 0.085, 0.34, 0.042, 0.016),
    warmSatinBrassMat
  );
  lowerJawArm.position.set(-0.22, -0.17, 0);
  stampBody.add(upperJawArm, lowerJawArm);

  const dieStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.14, 48),
    warmSatinBrassMat
  );
  dieStem.position.set(-0.42, 0.0, 0);
  const stemGroove = new THREE.Mesh(
    new THREE.TorusGeometry(0.262, 0.006, 10, 48),
    brassCreviceMat
  );
  stemGroove.rotation.x = Math.PI / 2;
  stemGroove.position.set(-0.43, -0.02, 0);

  const upperRoundDie = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.51, 0.115, 72),
    warmSatinBrassMat
  );
  upperRoundDie.position.set(-0.44, -0.075, 0);
  const dieChamferRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.013, 14, 72),
    brassPinMat
  );
  dieChamferRing.rotation.x = Math.PI / 2;
  dieChamferRing.position.set(-0.44, -0.02, 0);

  const lowerDieRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.506, 0.009, 12, 72),
    brassCreviceMat
  );
  lowerDieRim.rotation.x = Math.PI / 2;
  lowerDieRim.position.set(-0.44, -0.132, 0);

  const lowerRoundDie = new THREE.Mesh(
    new THREE.CylinderGeometry(0.47, 0.45, 0.075, 64),
    innerBrassLayerMat
  );
  lowerRoundDie.position.set(-0.44, -0.195, 0);
  stampBody.add(
    dieStem,
    stemGroove,
    upperRoundDie,
    dieChamferRing,
    lowerDieRim,
    lowerRoundDie
  );

  // =========================================================================
  // 5. SOLID CURVED 400GSM COTTON PAPER + DEEP BLIND-EMBOSSED SEAL & SHADOWS
  // =========================================================================
  const { topGeo, bodyGeo } = createCurvedThickPaperGeometry(1.78, 1.82, 0.024);
  const paperGroup = new THREE.Group();
  paperGroup.position.set(-0.5, -0.165, 0.56);
  paperGroup.rotation.set(0.14, 0.76, -0.04);

  const paperTopMesh = new THREE.Mesh(topGeo, cottonPaperTopMat);
  const paperBodyMesh = new THREE.Mesh(bodyGeo, cottonPaperEdgeMat);
  paperGroup.add(paperTopMesh, paperBodyMesh);
  stampBody.add(paperGroup);

  baseShadow.mesh.position.set(0.46, -0.345, 0.02);
  paperGroundShadow.mesh.position.set(-0.46, -0.39, 0.58);
  paperGroundShadow.mesh.rotation.y = 0.76;
  stampBody.add(baseShadow.mesh, paperGroundShadow.mesh);

  stampBody.scale.setScalar(0.7);
  stampBody.position.set(0.02, -0.1, 0.02);
  stampBody.rotation.set(0.5, -0.38, 0.1);

  optimizeStampModel(root);

  const dispose = createDisposer(root, textures);
  return { root, particles: [], dispose, heroMatched: true };
}
