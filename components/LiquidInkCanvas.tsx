"use client";

import { useEffect, useRef } from "react";

interface LiquidInkCanvasProps {
  colorDeep: string;
  colorMid: string;
  colorHighlight: string;
  mouseX: number; // 0..1
  mouseY: number; // 0..1
  shockSignal: number;
  speed?: number;
  snapColors?: boolean;
  paused?: boolean;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

// Multi-octave domain-warped viscous liquid ink with deep vignette & thin smoke wisps (<15% area)
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec3 uColorDeep;
  uniform vec3 uColorMid;
  uniform vec3 uColorHighlight;
  uniform float uShockAge;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += amp * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);

    // Interactive liquid shockwave ring on "Stamp it"
    float distCenter = length(p);
    float shock = 0.0;
    if (uShockAge > 0.0 && uShockAge < 1.35) {
      float ringRadius = uShockAge * 1.15;
      float ringBand = exp(-pow((distCenter - ringRadius) * 11.5, 2.0));
      float fade = 1.0 - smoothstep(0.0, 1.35, uShockAge);
      shock = ringBand * fade;
      p += normalize(p + vec2(0.0001)) * shock * 0.055;
    }

    // Gentle cursor magnetic swirl
    vec2 toMouse = p - m;
    float mouseDist = length(toMouse);
    float mouseInfluence = exp(-mouseDist * 2.8);
    p += toMouse * mouseInfluence * 0.035;

    // Two-stage domain-warped viscous liquid ink currents (matches original Three.js flow)
    float t = uTime * 0.14;
    vec2 q = vec2(
      fbm(p * 1.55 + vec2(t, t * 0.55)),
      fbm(p * 1.55 + vec2(-t * 0.65, t * 0.85) + vec2(5.2, 1.3))
    );

    vec2 r = vec2(
      fbm(p * 1.95 + 2.35 * q + vec2(1.7, 9.2) + 0.14 * t),
      fbm(p * 1.95 + 2.35 * q + vec2(8.3, 2.8) - 0.11 * t)
    );

    float liquid = fbm(p * 1.75 + 2.15 * r);

    // Strong studio vignette: near-black corners/edges, deep rich colour pool in center
    vec2 vp = (uv - vec2(0.5, 0.46)) * vec2(1.16, 1.3);
    float rad2 = dot(vp, vp);
    float studioPool = exp(-rad2 * 2.55);
    float edgeMask = smoothstep(1.14, 0.18, length(vp));

    // Near-black outer rim transitioning into deep rich main hue inside the pool
    vec3 cornerBlack = uColorDeep * 0.36;
    vec3 darkBase = mix(cornerBlack, uColorDeep, edgeMask);
    float bodyFlow = smoothstep(0.30, 0.78, liquid);
    float midMix = clamp((bodyFlow * 0.62 + studioPool * 0.52) * edgeMask, 0.0, 0.92);
    vec3 col = mix(darkBase, uColorMid, midMix);

    // Thin soft luminous smoke wisps ONLY along narrow liquid fold crests (<15% of canvas area)
    float crest = clamp(1.0 - abs(liquid - 0.58) * 7.6, 0.0, 1.0);
    float ribbon = pow(crest, 3.0);
    float wispBreakup = smoothstep(0.47, 0.73, r.x);
    float wispMask = ribbon * wispBreakup * (0.28 + 0.72 * studioPool) * smoothstep(0.14, 0.68, edgeMask);
    col = mix(col, uColorHighlight, clamp(wispMask * 0.74, 0.0, 0.72));

    // Restrained specular response on cursor & shockwave crest (never milky)
    col += uColorHighlight * (mouseInfluence * 0.05 * edgeMask + shock * 0.28);

    // Outer cinema vignette falloff for guaranteed near-black corners
    col *= mix(0.62, 1.0, smoothstep(0.0, 0.52, edgeMask));

    // Subtle filmic grain for rich commercial print-studio texture
    float grain = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.014;
    col = max(col + grain, vec3(0.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

function hexToRgb255(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return [10, 28, 20];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hexToRgb01(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb255(hex);
  return [r / 255, g / 255, b / 255];
}

function hexToRgba(hex: string, alpha: number, scale = 1): string {
  const [r, g, b] = hexToRgb255(hex);
  return `rgba(${Math.round(r * scale)}, ${Math.round(g * scale)}, ${Math.round(b * scale)}, ${alpha})`;
}

export const IVORY_HERO_BACKGROUND =
  "radial-gradient(ellipse 62% 58% at 50% 43%, #FAF4E8 0%, #EADCC2 46%, #CBB38D 78%, #A88D64 100%)";

export function buildLiquidInkCssBackground(
  colorDeep: string,
  colorMid: string,
  colorHighlight: string
): { backgroundColor: string; backgroundImage: string } {
  const backgroundImage = [
    `radial-gradient(ellipse 36% 18% at 54% 40%, ${hexToRgba(colorHighlight, 0.24)} 0%, ${hexToRgba(colorHighlight, 0.0)} 72%)`,
    `radial-gradient(ellipse 28% 14% at 40% 56%, ${hexToRgba(colorHighlight, 0.16)} 0%, ${hexToRgba(colorHighlight, 0.0)} 70%)`,
    `radial-gradient(ellipse 64% 58% at 50% 44%, ${colorMid} 0%, ${colorDeep} 58%, ${hexToRgba(colorDeep, 1, 0.34)} 100%)`,
  ].join(", ");
  return {
    backgroundColor: hexToRgba(colorDeep, 1, 0.34),
    backgroundImage,
  };
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function LiquidInkCanvas({
  colorDeep,
  colorMid,
  colorHighlight,
  mouseX,
  mouseY,
  shockSignal,
  speed = 1,
  snapColors = false,
  paused = false,
}: LiquidInkCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pauseControlRef = useRef<{ setPaused: (p: boolean) => void } | null>(
    null
  );
  const targetsRef = useRef({
    deep: hexToRgb01(colorDeep),
    mid: hexToRgb01(colorMid),
    hi: hexToRgb01(colorHighlight),
    snapPending: false,
    paused,
    mouseX: 0.5,
    mouseY: 0.5,
    shockStart: -10,
  });

  useEffect(() => {
    targetsRef.current.deep = hexToRgb01(colorDeep);
    targetsRef.current.mid = hexToRgb01(colorMid);
    targetsRef.current.hi = hexToRgb01(colorHighlight);
    if (snapColors) {
      targetsRef.current.snapPending = true;
    }
  }, [colorDeep, colorMid, colorHighlight, snapColors]);

  useEffect(() => {
    targetsRef.current.paused = paused;
    pauseControlRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    targetsRef.current.mouseX = mouseX;
    targetsRef.current.mouseY = 1 - mouseY;
  }, [mouseX, mouseY]);

  useEffect(() => {
    if (shockSignal === 0) return;
    targetsRef.current.shockStart = performance.now() * 0.001;
  }, [shockSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanupWebGl: (() => void) | null = null;

    const initWebGl = () => {
      if (disposed || !container) return;
      // Keep mobile lighter (0ms WebGL main-thread overhead) while desktop hardware GPUs run full GLSL
      if (window.innerWidth < 768) return;

      const canvas = document.createElement("canvas");
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.display = "block";

      const gl = canvas.getContext("webgl", {
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        failIfMajorPerformanceCaveat: true,
        powerPreference: "low-power",
      });
      if (!gl) return;

      const rendererName = String(gl.getParameter(gl.RENDERER) || "");
      if (/swiftshader|llvmpipe|software|basic render/i.test(rendererName)) {
        return;
      }

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vs || !fs) return;

      const program = gl.createProgram();
      if (!program) return;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        return;
      }

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      gl.useProgram(program);
      const aPos = gl.getAttribLocation(program, "aPosition");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      const uTime = gl.getUniformLocation(program, "uTime");
      const uResolution = gl.getUniformLocation(program, "uResolution");
      const uMouse = gl.getUniformLocation(program, "uMouse");
      const uColorDeep = gl.getUniformLocation(program, "uColorDeep");
      const uColorMid = gl.getUniformLocation(program, "uColorMid");
      const uColorHighlight = gl.getUniformLocation(program, "uColorHighlight");
      const uShockAge = gl.getUniformLocation(program, "uShockAge");

      container.innerHTML = "";
      container.appendChild(canvas);

      const isMobile = window.innerWidth < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 0.85 : 1.25);

      const resize = () => {
        const w = Math.max(64, container.clientWidth || 800);
        const h = Math.max(64, container.clientHeight || 600);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uResolution, canvas.width, canvas.height);
      };
      resize();

      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      const currDeep = [...targetsRef.current.deep] as [number, number, number];
      const currMid = [...targetsRef.current.mid] as [number, number, number];
      const currHi = [...targetsRef.current.hi] as [number, number, number];
      let smX = 0.5;
      let smY = 0.5;

      let frameId = 0;
      let isVisible = true;
      let isTabVisible = !document.hidden;
      let isExternallyPaused = targetsRef.current.paused;
      let isPressActive = false;
      let pausedAt = 0;
      let pausedTotal = 0;
      const t0 = performance.now() * 0.001;

      const lerpVec3 = (
        curr: [number, number, number],
        tgt: [number, number, number],
        a: number
      ) => {
        curr[0] += (tgt[0] - curr[0]) * a;
        curr[1] += (tgt[1] - curr[1]) * a;
        curr[2] += (tgt[2] - curr[2]) * a;
      };

      const renderFrame = (nowSec: number) => {
        const elapsed = Math.max(0, nowSec - t0 - pausedTotal);
        if (targetsRef.current.snapPending) {
          currDeep[0] = targetsRef.current.deep[0];
          currDeep[1] = targetsRef.current.deep[1];
          currDeep[2] = targetsRef.current.deep[2];
          currMid[0] = targetsRef.current.mid[0];
          currMid[1] = targetsRef.current.mid[1];
          currMid[2] = targetsRef.current.mid[2];
          currHi[0] = targetsRef.current.hi[0];
          currHi[1] = targetsRef.current.hi[1];
          currHi[2] = targetsRef.current.hi[2];
          targetsRef.current.snapPending = false;
        } else {
          lerpVec3(currDeep, targetsRef.current.deep, 0.07);
          lerpVec3(currMid, targetsRef.current.mid, 0.07);
          lerpVec3(currHi, targetsRef.current.hi, 0.07);
        }

        smX += (targetsRef.current.mouseX - smX) * 0.06;
        smY += (targetsRef.current.mouseY - smY) * 0.06;

        gl.uniform1f(uTime, reducedMotion ? 1.5 : elapsed * speed);
        gl.uniform2f(uMouse, smX, smY);
        gl.uniform3f(uColorDeep, currDeep[0], currDeep[1], currDeep[2]);
        gl.uniform3f(uColorMid, currMid[0], currMid[1], currMid[2]);
        gl.uniform3f(uColorHighlight, currHi[0], currHi[1], currHi[2]);
        gl.uniform1f(
          uShockAge,
          reducedMotion
            ? 10.0
            : Math.max(0, nowSec - targetsRef.current.shockStart)
        );
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      const stopLoop = () => {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
          pausedAt = performance.now() * 0.001;
        }
      };

      const startLoop = () => {
        if (frameId || !isVisible || !isTabVisible || isExternallyPaused || isPressActive) return;
        if (pausedAt > 0) {
          pausedTotal += Math.max(0, performance.now() * 0.001 - pausedAt);
          pausedAt = 0;
        }
        const tick = () => {
          if (!isVisible || !isTabVisible || isExternallyPaused || isPressActive) {
            stopLoop();
            return;
          }
          frameId = window.requestAnimationFrame(tick);
          renderFrame(performance.now() * 0.001);
        };
        frameId = window.requestAnimationFrame(tick);
      };

      pauseControlRef.current = {
        setPaused: (nextPaused: boolean) => {
          isExternallyPaused = nextPaused;
          if (nextPaused) {
            stopLoop();
          } else {
            renderFrame(performance.now() * 0.001);
            if (!reducedMotion) startLoop();
          }
        },
      };

      renderFrame(performance.now() * 0.001);

      const io =
        typeof IntersectionObserver !== "undefined"
          ? new IntersectionObserver(
              (entries) => {
                isVisible = Boolean(entries[0]?.isIntersecting);
                if (isVisible) startLoop();
                else stopLoop();
              },
              { threshold: 0.01 }
            )
          : null;
      io?.observe(container);

      const onVisibility = () => {
        isTabVisible = !document.hidden;
        if (isTabVisible) startLoop();
        else stopLoop();
      };
      const onPressWebgl = (ev: Event) => {
        const active = Boolean((ev as CustomEvent<{ active?: boolean }>).detail?.active);
        isPressActive = active;
        if (isPressActive) stopLoop();
        else startLoop();
      };
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("stampcraft-press-webgl", onPressWebgl);

      if (!reducedMotion) {
        startLoop();
      }

      cleanupWebGl = () => {
        pauseControlRef.current = null;
        stopLoop();
        io?.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("stampcraft-press-webgl", onPressWebgl);
        resizeObserver.disconnect();
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      };
    };

    // Defer WebGL shader spin-up slightly after initial paint so hero LCP is instantaneous
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    let timerId: number | null = null;
    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(initWebGl, { timeout: 300 });
    } else {
      timerId = window.setTimeout(initWebGl, 120);
    }

    return () => {
      disposed = true;
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
      cleanupWebGl?.();
    };
  }, [speed]);

  // Matched dark moody CSS background for mobile (<768px) & instant pre-WebGL first paint:
  // near-black corners, rich central pool, and thin soft smoke wisp (<12% area)
  const cssBgStyle = buildLiquidInkCssBackground(
    colorDeep,
    colorMid,
    colorHighlight
  );

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={cssBgStyle}
    />
  );
}
