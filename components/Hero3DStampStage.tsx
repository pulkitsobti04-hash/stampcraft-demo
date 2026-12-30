"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { StampTypeIllustration } from "@/components/StampIllustrations";
import { Stage3DSkeleton } from "@/components/LoadingSkeletons";
import { loadStamp3DModel } from "@/lib/stamp3d/loadStampModel";
import type { Stamp3DAssetBundle } from "@/lib/stamp3d/sharedMaterials";
import { StampUniverse } from "@/lib/stampUniverses";

interface Hero3DStampStageProps {
  universe: StampUniverse;
  pressSignal: number;
  direction: 1 | -1;
  parallaxX: number; // -1 to 1
  parallaxY: number; // -1 to 1
  heightClass?: string;
  onFirstDrag?: () => void;
}

/**
 * Generates a smoothly feathered studio softbox gradient texture so curved metal,
 * wood, acrylic, and liquid surfaces reflect silky, photographic strip-light falloff
 * rather than harsh rectangular flat boxes.
 */
function createSoftboxGradientTexture(
  coreColor: string,
  edgeColor: string
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = edgeColor;
    ctx.fillRect(0, 0, size, size);

    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.06,
      size * 0.5,
      size * 0.5,
      size * 0.49
    );
    grad.addColorStop(0.0, coreColor);
    grad.addColorStop(0.42, coreColor);
    grad.addColorStop(0.76, "rgba(255,255,255,0.28)");
    grad.addColorStop(1.0, edgeColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-contrast luxury commercial product photography studio environment:
 * - Deep dark studio surround + dark negative-fill flags so brushed steel, chrome,
 *   satin brass, and anodized aluminum display rich dark-to-silver studio reflections.
 * - Feathered gradient softbox strips (hero upper-left key strip, overhead crown strip,
 *   sharp rear-right silhouette rim strip, universe-tinted liquid backlight strip).
 */
function createCommercialStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  accentHex: string,
  isLightTheme: boolean
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  // Deep dark studio room creates dramatic specular contrast; warm espresso room for Ivory Embosser
  envScene.background = new THREE.Color(isLightTheme ? 0x1d1711 : 0x06080d);

  const softboxTex = createSoftboxGradientTexture(
    "rgba(255,255,255,1)",
    "rgba(0,0,0,0)"
  );
  const createdTextures: THREE.Texture[] = [softboxTex];

  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    colorHex: number | string,
    intensity: number,
    feathered = true
  ) => {
    const color = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({
      color,
      map: feathered ? softboxTex : null,
      transparent: feathered,
      blending: feathered ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: !feathered,
      side: THREE.DoubleSide,
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    panel.position.set(pos[0], pos[1], pos[2]);
    panel.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(panel);
  };

  // 1. Hero upper-left curved key strip softbox (long silky specular roll-off!)
  addSoftbox(
    7.5,
    13.0,
    [-6.2, 4.6, 5.0],
    [0, 0, 0],
    isLightTheme ? 0xfff6e6 : 0xfff8ee,
    isLightTheme ? 3.2 : 3.7
  );

  // 2. Crisp overhead crown diffuser strip (kisses handle tops & yokes)
  addSoftbox(
    11.0,
    5.5,
    [-0.6, 8.2, 1.4],
    [0, 0, 0],
    isLightTheme ? 0xfff8ec : 0xfafcff,
    isLightTheme ? 2.5 : 2.7
  );

  // 3. Sharp vertical right-rear rim strip (carves bright metallic/glass silhouette edge)
  addSoftbox(
    3.6,
    13.5,
    [6.4, 2.2, -3.8],
    [0, 0, 0],
    isLightTheme ? 0xffefd2 : 0xe4f0ff,
    isLightTheme ? 2.7 : 3.5
  );

  // 4. Secondary front-fill diffuser card (keeps flat brushed-steel yokes gleaming silver at 0°)
  addSoftbox(
    6.8,
    7.2,
    [0.8, 2.2, 8.4],
    [0, 0, 0],
    isLightTheme ? 0xfff3de : 0xdce6f5,
    isLightTheme ? 1.15 : 1.05
  );

  // 4b. Soft front-right fill strip (gentle metallic sheen on right bevels)
  addSoftbox(
    5.5,
    8.5,
    [7.4, 2.6, 4.6],
    [0, 0, 0],
    isLightTheme ? 0xffe9c8 : 0xd4e2f7,
    isLightTheme ? 1.55 : 1.4
  );

  // 5. Universe-tinted backlit accent strip (makes liquid splash & crystal rims glow!)
  addSoftbox(
    9.0,
    9.0,
    [-5.4, 1.6, -5.8],
    [0, 0, 0],
    isLightTheme ? 0xf5d69a : accentHex,
    isLightTheme ? 1.65 : 2.65
  );

  // 6. Dark negative-fill studio flags positioned to the sides (preserves rich metallic contrast without darkening flat front yokes!)
  addSoftbox(
    6.0,
    11.0,
    [8.2, -0.4, 1.6],
    [0, 0, 0],
    isLightTheme ? 0x16100a : 0x04060a,
    1.0,
    false
  );
  addSoftbox(
    6.5,
    11.0,
    [-7.8, -1.2, 0.2],
    [0, 0, 0],
    isLightTheme ? 0x1c140c : 0x05070c,
    1.0,
    false
  );

  // 7. Subtle warm studio sweep floor bounce (soft under-illumination, never dead black)
  addSoftbox(
    15.0,
    15.0,
    [0, -7.0, 1.6],
    [0, 0, 0],
    isLightTheme ? 0xc2b093 : 0x454f62,
    isLightTheme ? 1.38 : 0.85
  );

  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
  });
  createdTextures.forEach((t) => t.dispose());
  pmrem.dispose();
  return rt.texture;
}

export function Hero3DStampStage({
  universe,
  pressSignal,
  direction,
  parallaxX,
  parallaxY,
  heightClass = "h-[310px] sm:h-[420px] lg:h-[500px]",
  onFirstDrag,
}: Hero3DStampStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [modelReady, setModelReady] = useState(false);

  // Dev-only 50% PNG alignment overlay (strictly disabled in production)
  const [showRefOverlay, setShowRefOverlay] = useState(false);
  const [overlaySizePx, setOverlaySizePx] = useState(400);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" || typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("overlay3d") === "1") {
      queueMicrotask(() => setShowRefOverlay(true));
    }
  }, []);

  const parallaxRef = useRef({ x: 0, y: 0 });
  const wakeRef = useRef<(() => void) | null>(null);
  const interactionRef = useRef({
    dragging: false,
    hovered: false,
    lastX: 0,
    lastY: 0,
    velY: 0,
    velX: 0,
    userRotY: 0,
    userRotX: 0,
    targetRotY: 0,
    targetRotX: 0,
    lockedAngleY: null as number | null,
    lockedAngleX: null as number | null,
    hoverZoom: 1,
    pressStart: 0,
    pressing: false,
    lastActiveAt: 0,
    benchSpin: false,
  });

  useEffect(() => {
    const prev = parallaxRef.current;
    if (
      Math.abs(prev.x - parallaxX) > 0.002 ||
      Math.abs(prev.y - parallaxY) > 0.002
    ) {
      parallaxRef.current = { x: parallaxX, y: parallaxY };
      interactionRef.current.lastActiveAt = performance.now();
      wakeRef.current?.();
    }
  }, [parallaxX, parallaxY]);

  useEffect(() => {
    if (pressSignal === 0) return;
    interactionRef.current.pressing = true;
    interactionRef.current.pressStart = performance.now();
    interactionRef.current.lastActiveAt = performance.now();
    wakeRef.current?.();
  }, [pressSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    queueMicrotask(() => setModelReady(false));

    const st = interactionRef.current;
    st.userRotY = 0;
    st.userRotX = 0;
    st.targetRotY = 0;
    st.targetRotX = 0;
    st.velY = 0;
    st.velX = 0;
    st.lockedAngleY = null;
    st.lockedAngleX = null;
    st.benchSpin = false;
    st.lastActiveAt = performance.now();

    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: isMobile ? "low-power" : "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 440;

    // Cap pixel ratio at 1.5 on desktop (1.25 on mobile) for crisp edges & 50+ fps on laptops!
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5)
    );
    const isLightTheme = Boolean(
      universe.isInkless || universe.id === "ivory-embosser"
    );

    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isLightTheme ? 1.05 : 1.12;
    // Shadows are baked into lightweight contact decals — zero per-frame shadow-map pass!
    renderer.shadowMap.enabled = false;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createCommercialStudioEnvironment(
      renderer,
      universe.cardAccent,
      isLightTheme
    );
    scene.environment = envTex;
    scene.environmentIntensity = isLightTheme ? 1.24 : 1.38;

    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
    let isHeroMatchedModel = false;

    const computePngSquarePx = (w: number, h: number) => {
      const colW = window.innerWidth >= 1024 ? w / 1.22 : w;
      const maxImg =
        window.innerWidth >= 1024 ? 500 : window.innerWidth >= 640 ? 430 : 340;
      return Math.min(colW, h, maxImg);
    };

    const fitCameraToBounds = (w: number, h: number) => {
      const aspect = Math.max(0.55, w / Math.max(1, h));
      camera.aspect = aspect;
      const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const tanHalfH = tanHalfV * aspect;
      const pngSquare = computePngSquarePx(w, h);
      setOverlaySizePx(Math.round(pngSquare));

      if (isHeroMatchedModel) {
        const zExact = (1.4 * (h / Math.max(120, pngSquare))) / tanHalfV;
        camera.position.set(0, 0, zExact);
        camera.lookAt(0, 0, 0);
      } else {
        const zForHeight = 1.88 / tanHalfV;
        const zForWidth = 2.12 / tanHalfH;
        camera.position.set(0, 0.12, Math.max(6.2, zForHeight, zForWidth));
        camera.lookAt(0, 0, 0);
      }
      camera.updateProjectionMatrix();
    };
    fitCameraToBounds(width, height);

    // Cinematic studio 3-point + universe-tinted rim rig (high depth & crisp edge separation at 60fps)
    const hemi = new THREE.HemisphereLight(
      isLightTheme ? 0xfff8ec : 0xeef3fb,
      isLightTheme ? 0x473825 : 0x161b26,
      isLightTheme ? 0.56 : 0.36
    );

    const keyLight = new THREE.DirectionalLight(
      isLightTheme ? 0xfff6e5 : 0xfff8ee,
      isLightTheme ? 2.05 : 2.28
    );
    keyLight.position.set(-4.4, 6.4, 5.4);

    const rimLight = new THREE.DirectionalLight(
      isLightTheme ? 0xfff0d4 : 0xe2eeff,
      isLightTheme ? 1.35 : 1.78
    );
    rimLight.position.set(4.6, 3.2, -5.0);

    const accentKicker = new THREE.DirectionalLight(
      isLightTheme ? 0xf2cf8a : universe.cardAccent,
      isLightTheme ? 0.42 : 0.9
    );
    accentKicker.position.set(-4.2, -2.4, -4.8);

    scene.add(hemi, keyLight, rimLight, accentKicker);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let cancelled = false;
    let activeAsset: Stamp3DAssetBundle | null = null;
    let frameId = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let enterStart = performance.now();

    const renderFrame = (now: number) => {
      if (!activeAsset) return;
      const { root } = activeAsset;
      const elapsedMs = now - enterStart;
      const t = elapsedMs * 0.001;
      const state = interactionRef.current;

      const isAngleLocked = state.lockedAngleY !== null;

      if (state.benchSpin && !isAngleLocked) {
        state.targetRotY += 0.025;
      }

      const enterProgress =
        reducedMotion || isAngleLocked || isHeroMatchedModel
          ? 1
          : Math.min(1, elapsedMs / 820);
      const easeOut = 1 - Math.pow(1 - enterProgress, 3);
      const enterSpin = (1 - easeOut) * Math.PI * 0.9 * direction;
      const enterSlideX = (1 - easeOut) * 1.8 * direction;
      const enterSlideY = (1 - easeOut) * -0.5;
      const enterScale = 0.74 + easeOut * 0.26;

      const targetZoom =
        !isAngleLocked && (state.hovered || state.dragging) ? 1.04 : 1.0;
      state.hoverZoom += (targetZoom - state.hoverZoom) * 0.1;

      if (!state.dragging && !isAngleLocked) {
        state.targetRotY += state.velY;
        state.targetRotX = Math.max(
          -0.8,
          Math.min(0.8, state.targetRotX + state.velX)
        );
        state.velY *= 0.92;
        state.velX *= 0.89;
        if (Math.abs(state.velY) < 0.00025) state.velY = 0;
        if (Math.abs(state.velX) < 0.00025) state.velX = 0;
      }

      state.userRotY += (state.targetRotY - state.userRotY) * 0.12;
      state.userRotX += (state.targetRotX - state.userRotX) * 0.12;

      const p = parallaxRef.current;
      const mouseRotY =
        reducedMotion || state.dragging || isAngleLocked ? 0 : p.x * 0.2;
      const mouseRotX =
        reducedMotion || state.dragging || isAngleLocked ? 0 : p.y * 0.11;

      // Gentle float only while hovered or active (settles smoothly to rest when idle)
      const isActivelyInteracting =
        state.hovered || state.dragging || state.benchSpin;
      const idleFloat =
        reducedMotion || isAngleLocked || !isActivelyInteracting
          ? 0
          : Math.sin(t * 1.25) * (isHeroMatchedModel ? 0.028 : 0.08);

      let pressPunchZ = 0;
      let pressSquash = 1;
      let pressTiltX = 0;
      if (state.pressing && !reducedMotion) {
        const pElapsed = now - state.pressStart;
        const dur = 520;
        const u = Math.min(1, pElapsed / dur);
        if (u < 0.24) {
          const k = u / 0.24;
          pressPunchZ = -0.28 * Math.sin(k * Math.PI * 0.5);
          pressTiltX = -0.14 * k;
          pressSquash = 1 + 0.04 * k;
        } else if (u < 0.56) {
          const k = (u - 0.24) / 0.32;
          const ease = Math.sin(k * Math.PI * 0.5);
          pressPunchZ = -0.28 + 1.1 * ease;
          pressTiltX = -0.14 + 0.28 * ease;
          pressSquash = 1.04 - 0.14 * ease;
        } else {
          const k = (u - 0.56) / 0.44;
          const ease = 1 - Math.pow(1 - k, 3);
          pressPunchZ = 0.82 * (1 - ease);
          pressTiltX = 0.14 * (1 - ease);
          pressSquash = 0.9 + 0.1 * ease;
        }
        if (u >= 1) state.pressing = false;
      }

      root.position.x = enterSlideX;
      root.position.y = idleFloat + enterSlideY;
      root.position.z = pressPunchZ;

      const totalScale = isAngleLocked ? 1 : enterScale * state.hoverZoom;
      const sx = totalScale / Math.sqrt(pressSquash);
      const sy = totalScale * pressSquash;
      root.scale.set(sx, sy, sx);

      if (isAngleLocked) {
        root.rotation.y = state.lockedAngleY ?? 0;
        root.rotation.x = state.lockedAngleX ?? 0;
      } else {
        root.rotation.y = enterSpin + state.userRotY + mouseRotY;
        root.rotation.x = state.userRotX + mouseRotX + pressTiltX;
      }

      renderer.render(scene, camera);
    };

    const shouldKeepAnimating = (now: number) => {
      const state = interactionRef.current;
      if (state.lockedAngleY !== null) return false;
      if (state.dragging || state.hovered || state.pressing || state.benchSpin) {
        return true;
      }
      if (
        Math.abs(state.velY) > 0.00025 ||
        Math.abs(state.velX) > 0.00025 ||
        Math.abs(state.targetRotY - state.userRotY) > 0.0008 ||
        Math.abs(state.targetRotX - state.userRotX) > 0.0008 ||
        Math.abs(state.hoverZoom - 1) > 0.001
      ) {
        return true;
      }
      // Pause automatically after 850ms of inactivity so idle GPU usage drops to 0!
      return now - state.lastActiveAt < 850;
    };

    const animate = (now: number) => {
      if (!isVisible || !isTabVisible || cancelled || !activeAsset) {
        frameId = 0;
        container.dataset.stamp3dIdle = "true";
        return;
      }

      renderFrame(now);

      if (shouldKeepAnimating(now)) {
        container.dataset.stamp3dIdle = "false";
        frameId = window.requestAnimationFrame(animate);
      } else {
        frameId = 0;
        container.dataset.stamp3dIdle = "true";
      }
    };

    const resumeIfVisible = () => {
      if (!frameId && isVisible && isTabVisible && activeAsset && !cancelled) {
        container.dataset.stamp3dIdle = "false";
        frameId = window.requestAnimationFrame(animate);
      }
    };
    wakeRef.current = resumeIfVisible;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(120, entry.contentRect.width);
        const h = Math.max(120, entry.contentRect.height);
        fitCameraToBounds(w, h);
        renderer.setSize(w, h);
        interactionRef.current.lastActiveAt = performance.now();
        resumeIfVisible();
      }
    });
    resizeObserver.observe(container);

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isVisible = Boolean(entries[0]?.isIntersecting);
              if (isVisible) {
                interactionRef.current.lastActiveAt = performance.now();
                resumeIfVisible();
              } else if (frameId) {
                window.cancelAnimationFrame(frameId);
                frameId = 0;
                container.dataset.stamp3dIdle = "true";
              }
            },
            { threshold: 0.05 }
          )
        : null;
    io?.observe(container);

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        interactionRef.current.lastActiveAt = performance.now();
        resumeIfVisible();
      } else if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
        container.dataset.stamp3dIdle = "true";
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Deterministic verification hooks (angle lock, dev-only overlay toggle, active spin benchmark)
    const onSetAngle = (evt: Event) => {
      const detail = (
        evt as CustomEvent<{ y?: number | null; x?: number | null }>
      ).detail;
      if (!detail || detail.y === null) {
        interactionRef.current.lockedAngleY = null;
        interactionRef.current.lockedAngleX = null;
      } else {
        interactionRef.current.lockedAngleY = detail.y ?? 0;
        interactionRef.current.lockedAngleX = detail.x ?? 0;
      }
      interactionRef.current.lastActiveAt = performance.now();
      if (activeAsset) {
        renderFrame(performance.now());
      }
    };
    container.addEventListener("stamp3d:set-angle", onSetAngle);

    const onSetOverlay = (evt: Event) => {
      if (process.env.NODE_ENV === "production") return;
      const detail = (evt as CustomEvent<{ visible?: boolean }>).detail;
      setShowRefOverlay(Boolean(detail?.visible));
    };
    container.addEventListener("stamp3d:set-overlay", onSetOverlay);

    const onBenchSpin = (evt: Event) => {
      const detail = (evt as CustomEvent<{ active?: boolean }>).detail;
      interactionRef.current.benchSpin = Boolean(detail?.active);
      interactionRef.current.lastActiveAt = performance.now();
      resumeIfVisible();
    };
    container.addEventListener("stamp3d:bench-spin", onBenchSpin);

    loadStamp3DModel(universe)
      .then((asset) => {
        if (cancelled) {
          asset.dispose();
          return;
        }
        activeAsset = asset;
        isHeroMatchedModel = Boolean(asset.heroMatched);
        fitCameraToBounds(
          container.clientWidth || width,
          container.clientHeight || height
        );
        scene.add(asset.root);
        enterStart = performance.now();
        interactionRef.current.lastActiveAt = enterStart;
        container.dataset.stamp3dReady = universe.id;
        renderFrame(enterStart);
        setModelReady(true);
        resumeIfVisible();
      })
      .catch(() => {
        if (!cancelled) setWebglFailed(true);
      });

    return () => {
      cancelled = true;
      wakeRef.current = null;
      delete container.dataset.stamp3dReady;
      delete container.dataset.stamp3dIdle;
      if (frameId) window.cancelAnimationFrame(frameId);
      io?.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      container.removeEventListener("stamp3d:set-angle", onSetAngle);
      container.removeEventListener("stamp3d:set-overlay", onSetOverlay);
      container.removeEventListener("stamp3d:bench-spin", onBenchSpin);
      if (activeAsset) {
        scene.remove(activeAsset.root);
        activeAsset.dispose();
        activeAsset = null;
      }
      envTex.dispose();
      renderer.dispose();
    };
  }, [universe, direction]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    interactionRef.current.dragging = true;
    interactionRef.current.lastX = e.clientX;
    interactionRef.current.lastY = e.clientY;
    interactionRef.current.lastActiveAt = performance.now();
    onFirstDrag?.();
    wakeRef.current?.();
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactionRef.current.dragging) return;
    const dx = e.clientX - interactionRef.current.lastX;
    const dy = e.clientY - interactionRef.current.lastY;
    interactionRef.current.lastX = e.clientX;
    interactionRef.current.lastY = e.clientY;
    interactionRef.current.velY = dx * 0.0085;
    interactionRef.current.velX = dy * 0.005;
    interactionRef.current.targetRotY += dx * 0.011;
    interactionRef.current.targetRotX = Math.max(
      -0.8,
      Math.min(0.8, interactionRef.current.targetRotX + dy * 0.008)
    );
    interactionRef.current.lastActiveAt = performance.now();
    wakeRef.current?.();
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    interactionRef.current.dragging = false;
    interactionRef.current.lastActiveAt = performance.now();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  if (webglFailed) {
    return (
      <div className="flex h-[320px] items-center justify-center sm:h-[420px]">
        <div className="w-[240px]">
          <StampTypeIllustration type={universe.stampType} />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass}`}>
      <div
        ref={mountRef}
        role="region"
        tabIndex={0}
        aria-label={`Interactive floating 3D ${universe.title}. Drag to rotate 360 degrees.`}
        onMouseEnter={() => {
          interactionRef.current.hovered = true;
          interactionRef.current.lastActiveAt = performance.now();
          wakeRef.current?.();
        }}
        onMouseLeave={() => {
          interactionRef.current.hovered = false;
          interactionRef.current.lastActiveAt = performance.now();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            interactionRef.current.targetRotY -= 0.3;
            interactionRef.current.lastActiveAt = performance.now();
            wakeRef.current?.();
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            interactionRef.current.targetRotY += 0.3;
            interactionRef.current.lastActiveAt = performance.now();
            wakeRef.current?.();
          }
        }}
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
      />

      {!modelReady && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <Stage3DSkeleton heightClass="h-full" />
        </div>
      )}

      {/* Dev-only 50% Studio Hero PNG alignment overlay (strictly disabled in production) */}
      {process.env.NODE_ENV !== "production" && showRefOverlay && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={universe.image}
          alt=""
          aria-hidden="true"
          data-testid="stamp3d-ref-overlay"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 object-contain opacity-50 select-none"
          style={{ width: overlaySizePx, height: overlaySizePx }}
        />
      )}
    </div>
  );
}
