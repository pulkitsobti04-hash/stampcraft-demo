"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { StampTypeIllustration } from "@/components/StampIllustrations";
import {
  INK_COLORS,
  STAMP_TYPE_LABELS,
  StampDesign,
  formatDimensions,
} from "@/lib/stampTypes";

type CameraPreset = "studio" | "profile" | "die";

interface Stamp3DViewerProps {
  design: StampDesign;
  heightClass?: string;
  showCaption?: boolean;
  primaryPress?: boolean;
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

function createBeveledBox(
  w: number,
  h: number,
  d: number,
  cornerRadius: number,
  bevel = 0.045
): THREE.BufferGeometry {
  const innerW = Math.max(0.08, w - bevel * 2);
  const innerD = Math.max(0.08, d - bevel * 2);
  const innerH = Math.max(0.02, h - bevel * 2);
  const shape = createRoundedRectShape(
    innerW,
    innerD,
    Math.max(0.02, cornerRadius - bevel)
  );
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 22,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d5b488";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i++) {
      const y = (i / 64) * 256;
      ctx.strokeStyle =
        i % 3 === 0 ? "rgba(122, 82, 44, 0.16)" : "rgba(255, 240, 214, 0.18)";
      ctx.lineWidth = 1.4 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        85,
        y + Math.sin(i * 0.8) * 5,
        170,
        y - Math.cos(i * 0.8) * 5,
        256,
        y
      );
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRulerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d9dde6";
    ctx.fillRect(0, 0, 1024, 128);
    ctx.strokeStyle = "#3c404e";
    ctx.fillStyle = "#3c404e";
    ctx.font = "600 22px Courier New, monospace";
    ctx.textAlign = "center";

    for (let i = 0; i <= 100; i++) {
      const x = 32 + (i / 100) * 960;
      const isMajor = i % 10 === 0;
      const isMid = i % 5 === 0;
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.lineTo(x, isMajor ? 72 : isMid ? 88 : 102);
      ctx.stroke();
      if (isMajor && i <= 90) {
        ctx.fillText(String(i), x, 54);
      }
    }
    ctx.textAlign = "right";
    ctx.fillText("mm", 1006, 54);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createStampImprintTexture(
  design: StampDesign,
  mode: "paper" | "label" | "die"
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    if (mode === "die") {
      ctx.fillStyle = "#1e1f28";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (mode === "label") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    const inkHex = INK_COLORS[design.inkColor].hex;

    if (mode === "die") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    if (design.border !== "none") {
      ctx.strokeStyle = inkHex;
      ctx.lineWidth = 12;
      if (design.shape === "round") {
        ctx.beginPath();
        ctx.arc(384, 192, 162, 0, Math.PI * 2);
        ctx.stroke();
        if (design.border === "double") {
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(384, 192, 142, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (design.shape === "oval") {
        ctx.beginPath();
        ctx.ellipse(384, 192, 326, 152, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (design.border === "double") {
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(384, 192, 306, 134, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        ctx.strokeRect(36, 36, 696, 312);
        if (design.border === "double") {
          ctx.lineWidth = 5;
          ctx.strokeRect(56, 56, 656, 272);
        }
      }
    }

    const activeLines = design.lines
      .map((l) => l.text.trim())
      .filter(Boolean)
      .slice(0, 3);
    const lines = activeLines.length > 0 ? activeLines : ["STAMPCRAFT DEMO"];

    ctx.fillStyle = inkHex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const spacing = 68;
    const startY = 192 - ((lines.length - 1) * spacing) / 2;
    lines.forEach((txt, i) => {
      ctx.font =
        i === 0
          ? "700 44px Georgia, serif"
          : "600 30px Arial, Helvetica, sans-serif";
      ctx.fillText(txt.slice(0, 26), 384, startY + i * spacing);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createCoilSpring(
  radius: number,
  height: number,
  turns: number,
  wireRadius: number
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const samples = turns * 18;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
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
  return new THREE.TubeGeometry(curve, samples, wireRadius, 8, false);
}

const PRINT_TARGETS: { x: number; z: number; rot: number }[] = [
  { x: 1.25, z: 0.34, rot: -0.06 },
  { x: 1.05, z: -0.52, rot: 0.08 },
  { x: 0.15, z: 0.68, rot: -0.04 },
  { x: 1.48, z: -0.1, rot: 0.05 },
  { x: -0.25, z: 0.56, rot: -0.09 },
];

export function Stamp3DViewer({
  design,
  heightClass = "h-[320px] sm:h-[380px]",
  showCaption = true,
  primaryPress = false,
}: Stamp3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [preset, setPreset] = useState<CameraPreset>("studio");
  const [pressing, setPressing] = useState(false);
  const [pressCount, setPressCount] = useState(1);

  const orbitRef = useRef({
    targetYaw: -0.5,
    targetPitch: 0.42,
    yaw: -0.5,
    pitch: 0.42,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const pressAnimRef = useRef<{
    active: boolean;
    startTime: number;
    targetIndex: number;
    stampedThisCycle: boolean;
  }>({
    active: false,
    startTime: 0,
    targetIndex: 0,
    stampedThisCycle: false,
  });

  const stampIndexRef = useRef(1);

  const applyPreset = (next: CameraPreset) => {
    setPreset(next);
    if (next === "studio") {
      orbitRef.current.targetYaw = -0.5;
      orbitRef.current.targetPitch = 0.42;
    } else if (next === "profile") {
      orbitRef.current.targetYaw = 0.12;
      orbitRef.current.targetPitch = 0.18;
    } else {
      orbitRef.current.targetYaw = 0.32;
      orbitRef.current.targetPitch = -0.58;
    }
  };

  const trigger3DPress = () => {
    if (pressAnimRef.current.active) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const nextIdx = stampIndexRef.current % PRINT_TARGETS.length;
    stampIndexRef.current += 1;

    if (reducedMotion) {
      setPressCount((c) => Math.min(PRINT_TARGETS.length, c + 1));
      return;
    }

    pressAnimRef.current = {
      active: true,
      startTime: performance.now(),
      targetIndex: nextIdx,
      stampedThisCycle: false,
    };
    setPressing(true);
    window.setTimeout(() => setPressing(false), 660);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 360;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Refined cool studio desk surface so bright white cardstock pops dramatically
    scene.background = new THREE.Color(0xe5e8ef);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);

    // Sculptural studio lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcfd5e2, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffcf8, 1.45);
    keyLight.position.set(4.5, 8.8, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4e0ff, 0.6);
    rimLight.position.set(-5.5, 4.5, -5);
    scene.add(rimLight);

    // Seamless shadow floor
    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 32),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -1.06;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    const deskGroup = new THREE.Group();
    scene.add(deskGroup);

    // Crisp bright white cardstock sheet resting on the cool grey studio desk
    const paperGeo = createBeveledBox(4.85, 0.045, 3.15, 0.08, 0.012);
    const paperMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0,
      clearcoat: 0.04,
    });
    const paperSheet = new THREE.Mesh(paperGeo, paperMat);
    paperSheet.position.y = -1.035;
    paperSheet.receiveShadow = true;
    deskGroup.add(paperSheet);

    // Engraved brushed-steel mm ruler resting along the back edge of the cardstock
    const rulerTex = createRulerTexture();
    const rulerMat = new THREE.MeshStandardMaterial({
      map: rulerTex,
      roughness: 0.3,
      metalness: 0.72,
    });
    const steelSideMat = new THREE.MeshStandardMaterial({
      color: 0xcbd0dc,
      roughness: 0.25,
      metalness: 0.85,
    });
    const rulerMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.04, 0.34),
      [
        steelSideMat,
        steelSideMat,
        rulerMat,
        steelSideMat,
        steelSideMat,
        steelSideMat,
      ]
    );
    rulerMesh.position.set(0, -0.99, -1.32);
    rulerMesh.castShadow = true;
    rulerMesh.receiveShadow = true;
    deskGroup.add(rulerMesh);

    const inkHexNum = parseInt(
      INK_COLORS[design.inkColor].hex.replace("#", ""),
      16
    );
    const ratio = Math.max(0.6, Math.min(2.3, design.widthMm / design.heightMm));
    const baseW =
      design.shape === "round" ? 1.48 : Math.min(2.1, 1.3 * Math.sqrt(ratio));
    const baseD = design.shape === "round" ? 1.48 : baseW / ratio;

    const woodTex = createWoodTexture();
    const paperPrintTex = createStampImprintTexture(design, "paper");
    const labelTex = createStampImprintTexture(design, "label");
    const dieTex = createStampImprintTexture(design, "die");

    // Pre-build 5 printable ink impression slots on the 3D cardstock (1 visible initially; more appear on each 3D press!)
    const printGeo =
      design.shape === "round"
        ? new THREE.CircleGeometry(baseW * 0.44, 48)
        : new THREE.PlaneGeometry(baseW * 0.85, baseD * 0.85);
    const printMeshes: THREE.Mesh[] = PRINT_TARGETS.map((slot, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        map: paperPrintTex,
        transparent: true,
        opacity: idx === 0 ? 0.92 : 0,
        polygonOffset: true,
        polygonOffsetFactor: -1 - idx,
      });
      const mesh = new THREE.Mesh(printGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = slot.rot;
      mesh.position.set(slot.x, -1.008 + idx * 0.0005, slot.z);
      mesh.visible = idx === 0;
      deskGroup.add(mesh);
      return mesh;
    });

    // Studio materials
    const satinShellMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.02,
      clearcoat: 0.36,
      clearcoatRoughness: 0.25,
    });
    const matteInkShellMat = new THREE.MeshPhysicalMaterial({
      color: inkHexNum,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.34,
      clearcoatRoughness: 0.28,
    });
    const charcoalRubberMat = new THREE.MeshStandardMaterial({
      color: 0x1e2029,
      roughness: 0.72,
      metalness: 0.04,
    });
    const brushedMetalMat = new THREE.MeshStandardMaterial({
      color: 0xd8dce5,
      roughness: 0.22,
      metalness: 0.88,
    });
    const warmWoodMat = new THREE.MeshPhysicalMaterial({
      map: woodTex,
      roughness: 0.42,
      metalness: 0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.38,
    });
    const clearAcrylicMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f7ff,
      roughness: 0.1,
      metalness: 0,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    });
    const lensGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const dieFaceMat = new THREE.MeshStandardMaterial({
      map: dieTex,
      roughness: 0.85,
    });
    const labelFaceMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.42,
    });

    // Stamp root rests cleanly on left side of desk sheet
    const REST_X = -0.82;
    const REST_Y = -0.22;
    const REST_Z = 0.04;

    const stampRoot = new THREE.Group();
    stampRoot.position.set(REST_X, REST_Y, REST_Z);
    deskGroup.add(stampRoot);

    let upperCapGroup: THREE.Group | null = null;
    let rotatingDiePivot: THREE.Group | null = null;
    let leftSpring: THREE.Mesh | null = null;
    let rightSpring: THREE.Mesh | null = null;

    if (design.stampType === "rubber") {
      const curve = new THREE.SplineCurve([
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.24, 0.0),
        new THREE.Vector2(0.2, 0.22),
        new THREE.Vector2(0.16, 0.48),
        new THREE.Vector2(0.26, 0.85),
        new THREE.Vector2(0.37, 1.18),
        new THREE.Vector2(0.32, 1.44),
        new THREE.Vector2(0.16, 1.57),
        new THREE.Vector2(0.001, 1.6),
      ]);
      const handle = new THREE.Mesh(
        new THREE.LatheGeometry(curve.getPoints(36), 48),
        warmWoodMat
      );
      handle.position.y = 0.24;
      handle.castShadow = true;
      handle.receiveShadow = true;
      stampRoot.add(handle);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.27, 0.16, 48),
        brushedMetalMat
      );
      collar.position.y = 0.22;
      collar.castShadow = true;
      stampRoot.add(collar);

      let mountGeo: THREE.BufferGeometry;
      if (design.shape === "round" || design.shape === "oval") {
        mountGeo = new THREE.CylinderGeometry(baseW * 0.46, baseW * 0.51, 0.34, 48);
        if (design.shape === "oval") mountGeo.scale(1, 1, baseD / baseW);
      } else {
        mountGeo = createBeveledBox(baseW, 0.34, baseD, 0.14, 0.05);
      }
      const mount = new THREE.Mesh(mountGeo, warmWoodMat);
      mount.position.y = -0.02;
      mount.castShadow = true;
      mount.receiveShadow = true;
      stampRoot.add(mount);

      const cushionGeo =
        design.shape === "round" || design.shape === "oval"
          ? new THREE.CylinderGeometry(baseW * 0.48, baseW * 0.48, 0.08, 48)
          : createBeveledBox(baseW * 0.94, 0.08, baseD * 0.94, 0.08, 0.015);
      if (design.shape === "oval") cushionGeo.scale(1, 1, baseD / baseW);
      const cushion = new THREE.Mesh(cushionGeo, charcoalRubberMat);
      cushion.position.y = -0.22;
      cushion.castShadow = true;
      stampRoot.add(cushion);

      const dieGeo =
        design.shape === "round" || design.shape === "oval"
          ? new THREE.CylinderGeometry(baseW * 0.47, baseW * 0.47, 0.1, 48)
          : createBeveledBox(baseW * 0.92, 0.1, baseD * 0.92, 0.06, 0.015);
      if (design.shape === "oval") dieGeo.scale(1, 1, baseD / baseW);
      const die = new THREE.Mesh(dieGeo, matteInkShellMat);
      die.position.y = -0.3;
      die.castShadow = true;
      stampRoot.add(die);

      const dieFace = new THREE.Mesh(
        new THREE.PlaneGeometry(baseW * 0.84, baseD * 0.84),
        dieFaceMat
      );
      dieFace.rotation.x = Math.PI / 2;
      dieFace.position.y = -0.352;
      stampRoot.add(dieFace);

      // Sleek studio ink pad case resting on the back right
      const padCase = new THREE.Mesh(
        createBeveledBox(1.16, 0.16, 0.8, 0.12, 0.03),
        satinShellMat
      );
      padCase.position.set(1.55, -0.94, -0.78);
      padCase.castShadow = true;
      padCase.receiveShadow = true;
      deskGroup.add(padCase);

      const padFelt = new THREE.Mesh(
        createBeveledBox(0.94, 0.06, 0.6, 0.06, 0.015),
        matteInkShellMat
      );
      padFelt.position.set(1.55, -0.84, -0.78);
      padFelt.castShadow = true;
      deskGroup.add(padFelt);
    } else if (design.stampType === "pre-inked") {
      let lowerBodyGeo: THREE.BufferGeometry;
      if (design.shape === "round" || design.shape === "oval") {
        lowerBodyGeo = new THREE.CylinderGeometry(baseW * 0.49, baseW * 0.54, 0.64, 48);
        if (design.shape === "oval") lowerBodyGeo.scale(1, 1, baseD / baseW);
      } else {
        lowerBodyGeo = createBeveledBox(baseW * 1.06, 0.64, baseD * 1.06, 0.18, 0.06);
      }
      const lowerBody = new THREE.Mesh(lowerBodyGeo, satinShellMat);
      lowerBody.position.y = 0.0;
      lowerBody.castShadow = true;
      lowerBody.receiveShadow = true;
      stampRoot.add(lowerBody);

      const ringGeo =
        design.shape === "round" || design.shape === "oval"
          ? new THREE.CylinderGeometry(baseW * 0.45, baseW * 0.47, 0.07, 48)
          : createBeveledBox(baseW * 0.94, 0.07, baseD * 0.94, 0.14, 0.015);
      if (design.shape === "oval") ringGeo.scale(1, 1, baseD / baseW);
      const ring = new THREE.Mesh(ringGeo, brushedMetalMat);
      ring.position.y = 0.34;
      stampRoot.add(ring);

      let capGeo: THREE.BufferGeometry;
      if (design.shape === "round" || design.shape === "oval") {
        capGeo = new THREE.CylinderGeometry(baseW * 0.37, baseW * 0.43, 0.46, 48);
        if (design.shape === "oval") capGeo.scale(1, 1, baseD / baseW);
      } else {
        capGeo = createBeveledBox(baseW * 0.76, 0.46, baseD * 0.76, 0.18, 0.07);
      }
      const cap = new THREE.Mesh(capGeo, matteInkShellMat);
      cap.position.y = 0.6;
      cap.castShadow = true;
      stampRoot.add(cap);

      const labelInset = new THREE.Mesh(
        createBeveledBox(baseW * 0.62, 0.03, baseD * 0.58, 0.06, 0.008),
        satinShellMat
      );
      labelInset.position.y = 0.83;
      stampRoot.add(labelInset);

      const topLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(baseW * 0.56, baseD * 0.5),
        labelFaceMat
      );
      topLabel.rotation.x = -Math.PI / 2;
      topLabel.position.y = 0.848;
      stampRoot.add(topLabel);

      // Clear acrylic lens over label window
      const topLens = new THREE.Mesh(
        createBeveledBox(baseW * 0.6, 0.018, baseD * 0.56, 0.05, 0.005),
        lensGlassMat
      );
      topLens.position.y = 0.858;
      stampRoot.add(topLens);

      const gelGeo =
        design.shape === "round" || design.shape === "oval"
          ? new THREE.CylinderGeometry(baseW * 0.47, baseW * 0.47, 0.14, 48)
          : createBeveledBox(baseW * 0.94, 0.14, baseD * 0.94, 0.08, 0.02);
      if (design.shape === "oval") gelGeo.scale(1, 1, baseD / baseW);
      const gel = new THREE.Mesh(gelGeo, charcoalRubberMat);
      gel.position.y = -0.37;
      gel.castShadow = true;
      stampRoot.add(gel);

      const dieFace = new THREE.Mesh(
        new THREE.PlaneGeometry(baseW * 0.84, baseD * 0.84),
        dieFaceMat
      );
      dieFace.rotation.x = Math.PI / 2;
      dieFace.position.y = -0.442;
      stampRoot.add(dieFace);
    } else {
      const frameW = Math.max(1.58, baseW * 1.1);
      const frameD = Math.max(1.02, baseD * 1.1);

      const skirt = new THREE.Mesh(
        createBeveledBox(frameW, 0.62, frameD, 0.14, 0.03),
        clearAcrylicMat
      );
      skirt.position.y = -0.5;
      stampRoot.add(skirt);

      const pillarGeo = createBeveledBox(0.18, 1.08, frameD * 0.86, 0.06, 0.025);
      const leftPillar = new THREE.Mesh(pillarGeo, satinShellMat);
      leftPillar.position.set(-frameW / 2 + 0.1, -0.26, 0);
      leftPillar.castShadow = true;
      stampRoot.add(leftPillar);

      const rightPillar = new THREE.Mesh(pillarGeo, satinShellMat);
      rightPillar.position.set(frameW / 2 - 0.1, -0.26, 0);
      rightPillar.castShadow = true;
      stampRoot.add(rightPillar);

      const springGeo = createCoilSpring(0.065, 0.66, 6, 0.015);
      leftSpring = new THREE.Mesh(springGeo, brushedMetalMat);
      leftSpring.position.set(-frameW / 2 + 0.28, 0.08, 0);
      stampRoot.add(leftSpring);

      rightSpring = new THREE.Mesh(springGeo, brushedMetalMat);
      rightSpring.position.set(frameW / 2 - 0.28, 0.08, 0);
      stampRoot.add(rightSpring);

      const cartridge = new THREE.Mesh(
        createBeveledBox(frameW - 0.26, 0.16, frameD * 0.78, 0.05, 0.02),
        charcoalRubberMat
      );
      cartridge.position.set(0, 0.08, 0);
      cartridge.castShadow = true;
      stampRoot.add(cartridge);

      const inkStrip = new THREE.Mesh(
        createBeveledBox(frameW - 0.34, 0.05, frameD * 0.68, 0.03, 0.01),
        matteInkShellMat
      );
      inkStrip.position.set(0, -0.01, 0);
      stampRoot.add(inkStrip);

      upperCapGroup = new THREE.Group();
      upperCapGroup.position.y = 0.62;
      stampRoot.add(upperCapGroup);

      const capMesh = new THREE.Mesh(
        createBeveledBox(frameW * 1.02, 0.66, frameD * 0.98, 0.22, 0.08),
        matteInkShellMat
      );
      capMesh.castShadow = true;
      capMesh.receiveShadow = true;
      upperCapGroup.add(capMesh);

      const windowPlate = new THREE.Mesh(
        createBeveledBox(frameW * 0.72, 0.04, frameD * 0.66, 0.08, 0.01),
        satinShellMat
      );
      windowPlate.position.y = 0.33;
      upperCapGroup.add(windowPlate);

      const topWindow = new THREE.Mesh(
        new THREE.PlaneGeometry(frameW * 0.64, frameD * 0.56),
        labelFaceMat
      );
      topWindow.rotation.x = -Math.PI / 2;
      topWindow.position.y = 0.352;
      upperCapGroup.add(topWindow);

      const topLens = new THREE.Mesh(
        createBeveledBox(frameW * 0.7, 0.018, frameD * 0.64, 0.07, 0.005),
        lensGlassMat
      );
      topLens.position.y = 0.362;
      upperCapGroup.add(topLens);

      const sideBtnGeo = createBeveledBox(0.08, 0.2, 0.26, 0.04, 0.015);
      const btnL = new THREE.Mesh(sideBtnGeo, brushedMetalMat);
      btnL.position.set(-frameW / 2 - 0.02, -0.1, 0);
      stampRoot.add(btnL);
      const btnR = new THREE.Mesh(sideBtnGeo, brushedMetalMat);
      btnR.position.set(frameW / 2 + 0.02, -0.1, 0);
      stampRoot.add(btnR);

      rotatingDiePivot = new THREE.Group();
      rotatingDiePivot.position.set(0, -0.26, 0);
      stampRoot.add(rotatingDiePivot);

      const dieCarriage = new THREE.Mesh(
        createBeveledBox(baseW * 0.88, 0.09, baseD * 0.82, 0.05, 0.015),
        brushedMetalMat
      );
      dieCarriage.castShadow = true;
      rotatingDiePivot.add(dieCarriage);

      const dieRubber = new THREE.Mesh(
        createBeveledBox(baseW * 0.82, 0.06, baseD * 0.76, 0.04, 0.01),
        charcoalRubberMat
      );
      dieRubber.position.y = 0.07;
      rotatingDiePivot.add(dieRubber);

      const dieFace = new THREE.Mesh(
        new THREE.PlaneGeometry(baseW * 0.78, baseD * 0.72),
        dieFaceMat
      );
      dieFace.rotation.x = -Math.PI / 2;
      dieFace.position.y = 0.102;
      rotatingDiePivot.add(dieFace);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, entry.contentRect.width);
        const h = Math.max(100, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    const radius = 6.25;

    const renderFrame = (now: number) => {
      frameId = window.requestAnimationFrame(renderFrame);

      const o = orbitRef.current;
      o.yaw += (o.targetYaw - o.yaw) * 0.1;
      o.pitch += (o.targetPitch - o.pitch) * 0.1;

      camera.position.x = radius * Math.sin(o.yaw) * Math.cos(o.pitch);
      camera.position.y = 0.25 + radius * Math.sin(o.pitch);
      camera.position.z = radius * Math.cos(o.yaw) * Math.cos(o.pitch);
      camera.lookAt(0.12, -0.34, -0.05);

      // Live 3D stamping sequence: glide over target -> press down & flip die -> imprint appears -> return!
      if (pressAnimRef.current.active) {
        const elapsed = now - pressAnimRef.current.startTime;
        const duration = 640;
        const t = Math.min(1, elapsed / duration);
        const target = PRINT_TARGETS[pressAnimRef.current.targetIndex];

        // Smooth bell curve for horizontal glide to target & back
        const moveMix = Math.sin(t * Math.PI);
        stampRoot.position.x = REST_X + (target.x - REST_X) * moveMix * 0.65;
        stampRoot.position.z = REST_Z + (target.z - REST_Z) * moveMix * 0.65;

        // Sharp press impact around t = 0.5
        const pressWave = Math.pow(Math.sin(t * Math.PI), 2);

        if (
          design.stampType === "self-inking" &&
          upperCapGroup &&
          rotatingDiePivot
        ) {
          upperCapGroup.position.y = 0.62 - pressWave * 0.48;
          rotatingDiePivot.position.y = -0.26 - pressWave * 0.5;
          rotatingDiePivot.rotation.x = pressWave * Math.PI;
          if (leftSpring && rightSpring) {
            const springScale = 1 - pressWave * 0.45;
            leftSpring.scale.y = springScale;
            rightSpring.scale.y = springScale;
            leftSpring.position.y = 0.08 - pressWave * 0.15;
            rightSpring.position.y = 0.08 - pressWave * 0.15;
          }
        } else {
          stampRoot.position.y = REST_Y - pressWave * 0.42;
        }

        // Reveal the fresh ink impression on the 3D paper sheet at peak contact
        if (t >= 0.48 && !pressAnimRef.current.stampedThisCycle) {
          pressAnimRef.current.stampedThisCycle = true;
          const slotMesh = printMeshes[pressAnimRef.current.targetIndex];
          if (slotMesh) {
            slotMesh.visible = true;
            const mat = slotMesh.material as THREE.MeshBasicMaterial;
            mat.opacity = 0.78 + Math.random() * 0.18;
          }
          setPressCount((c) => Math.min(PRINT_TARGETS.length, c + 1));
        }

        if (t >= 1) {
          pressAnimRef.current.active = false;
          stampRoot.position.set(REST_X, REST_Y, REST_Z);
          if (upperCapGroup) upperCapGroup.position.y = 0.62;
          if (rotatingDiePivot) {
            rotatingDiePivot.position.y = -0.26;
            rotatingDiePivot.rotation.x = 0;
          }
          if (leftSpring && rightSpring) {
            leftSpring.scale.y = 1;
            rightSpring.scale.y = 1;
            leftSpring.position.y = 0.08;
            rightSpring.position.y = 0.08;
          }
        }
      }

      renderer.render(scene, camera);
    };

    frameId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      woodTex.dispose();
      rulerTex.dispose();
      paperPrintTex.dispose();
      labelTex.dispose();
      dieTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [design]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    orbitRef.current.dragging = true;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!orbitRef.current.dragging) return;
    const dx = e.clientX - orbitRef.current.lastX;
    const dy = e.clientY - orbitRef.current.lastY;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
    orbitRef.current.targetYaw -= dx * 0.01;
    orbitRef.current.targetPitch = Math.max(
      -0.78,
      Math.min(1.1, orbitRef.current.targetPitch + dy * 0.008)
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    orbitRef.current.dragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      orbitRef.current.targetYaw -= 0.25;
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      orbitRef.current.targetYaw += 0.25;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      orbitRef.current.targetPitch = Math.min(
        1.05,
        orbitRef.current.targetPitch + 0.2
      );
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      orbitRef.current.targetPitch = Math.max(
        -0.78,
        orbitRef.current.targetPitch - 0.2
      );
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      trigger3DPress();
    }
  };

  if (webglFailed) {
    return (
      <div className="rounded-[6px] border border-line bg-sheet p-5">
        <StampTypeIllustration type={design.stampType} />
        <p className="mt-2 font-mono text-xs text-ink-muted">
          Interactive 3D view requires WebGL. Showing vector illustration.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="relative overflow-hidden rounded-[6px] border border-line-strong bg-[#E5E8EF]">
        <div className="flex items-center justify-between border-b border-line bg-sheet px-3.5 py-2 font-mono text-[11px] text-ink-muted">
          <span>3D studio · {STAMP_TYPE_LABELS[design.stampType]}</span>
          <span>
            {formatDimensions(design)} · {pressCount}/{PRINT_TARGETS.length} prints
          </span>
        </div>

        <div
          ref={mountRef}
          role="region"
          tabIndex={0}
          aria-label={`Interactive 3D ${STAMP_TYPE_LABELS[design.stampType]}. Drag or use arrow keys to orbit, press Enter to stamp onto the 3D sheet.`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className={`w-full cursor-grab touch-none active:cursor-grabbing ${heightClass}`}
        />

        {showCaption && (
          <div className="pointer-events-none absolute right-3 bottom-3 rounded-[4px] border border-line-strong bg-sheet px-2.5 py-1 font-mono text-[11px] text-ink-muted">
            Drag to orbit 360°
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-[6px] border border-line bg-paper p-0.5"
          role="group"
          aria-label="3D camera views"
        >
          {(
            [
              { id: "studio", label: "Studio" },
              { id: "profile", label: "Profile" },
              { id: "die", label: "Inspect die" },
            ] as const
          ).map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={preset === v.id}
              onClick={() => applyPreset(v.id)}
              className={`min-h-[40px] rounded-[4px] px-3 py-1.5 text-sm font-medium transition-colors ${
                preset === v.id
                  ? "border border-line-strong bg-sheet font-semibold text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={trigger3DPress}
          disabled={pressing}
          className={`desk-btn inline-flex min-h-[44px] items-center justify-center rounded-[6px] px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
            primaryPress
              ? "bg-violet text-white hover:bg-violet-hover"
              : "border border-ink bg-sheet text-ink hover:bg-paper"
          }`}
        >
          {pressing ? "Stamping..." : "Press 3D stamp"}
        </button>
      </div>
    </div>
  );
}
