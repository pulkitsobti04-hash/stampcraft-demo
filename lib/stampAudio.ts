import { StampType } from "./stampTypes";
import { resolveEditionIdForStampType } from "./editor/stampDefaults";

export interface StampSoundProfile {
  editionId: string;
  label: string;
  subStartHz: number;
  subEndHz: number;
  subDurationSec: number;
  subGain: number;
  punchHz: number;
  bodyFreqHz: number;
  bodyQ: number;
  bodyGain: number;
  noiseFilterHz: number;
  noiseDurationSec: number;
  noiseGain: number;
  reboundDelaySec?: number;
  reboundFreqHz?: number;
  reboundGain?: number;
  ratchetClicks?: number[];
  embossCrimp?: boolean;
  metalRingHz?: number;
}

/**
 * Eight distinct, bass-rich acoustic signatures tailored to each stamp's real build:
 * - Emerald Flash: cushioned gel die deep soft thump
 * - Walnut Heritage: solid hardwood desk slam with warm wood & brass body
 * - Cobalt Press: self-inking desk thud + classic 180° spring flip return
 * - Crimson Seal: weighted round metal barrel ceremonial boom
 * - Amber Dater: steel frame ratchet + heavy industrial bass strike + spring rebound
 * - Slate Pocket: nimble folding pocket clip snap + tight bass pop
 * - Violet Counter: heavy numbering yoke strike + 6-wheel metallic counter advance
 * - Ivory Embosser: solid brass lever bass press + crisp cotton-paper crimp crackle
 */
export const STAMP_SOUND_PROFILES: Record<string, StampSoundProfile> = {
  "emerald-flash": {
    editionId: "emerald-flash",
    label: "Gel cushion thump",
    subStartHz: 112,
    subEndHz: 34,
    subDurationSec: 0.17,
    subGain: 0.82,
    punchHz: 72,
    bodyFreqHz: 185,
    bodyQ: 1.6,
    bodyGain: 0.34,
    noiseFilterHz: 460,
    noiseDurationSec: 0.055,
    noiseGain: 0.28,
  },
  "walnut-craft": {
    editionId: "walnut-craft",
    label: "Solid walnut desk slam",
    subStartHz: 96,
    subEndHz: 30,
    subDurationSec: 0.21,
    subGain: 0.92,
    punchHz: 62,
    bodyFreqHz: 235,
    bodyQ: 2.6,
    bodyGain: 0.48,
    noiseFilterHz: 780,
    noiseDurationSec: 0.06,
    noiseGain: 0.38,
    metalRingHz: 1580,
  },
  "cobalt-press": {
    editionId: "cobalt-press",
    label: "Self-inker 180° flip",
    subStartHz: 126,
    subEndHz: 36,
    subDurationSec: 0.16,
    subGain: 0.84,
    punchHz: 78,
    bodyFreqHz: 310,
    bodyQ: 2.0,
    bodyGain: 0.36,
    noiseFilterHz: 1150,
    noiseDurationSec: 0.045,
    noiseGain: 0.34,
    reboundDelaySec: 0.068,
    reboundFreqHz: 620,
    reboundGain: 0.26,
  },
  "crimson-seal": {
    editionId: "crimson-seal",
    label: "Heavy round barrel seal",
    subStartHz: 102,
    subEndHz: 28,
    subDurationSec: 0.22,
    subGain: 0.95,
    punchHz: 58,
    bodyFreqHz: 390,
    bodyQ: 3.2,
    bodyGain: 0.32,
    noiseFilterHz: 640,
    noiseDurationSec: 0.05,
    noiseGain: 0.26,
    metalRingHz: 1140,
  },
  "amber-dater": {
    editionId: "amber-dater",
    label: "Steel dater yoke & ratchet",
    subStartHz: 94,
    subEndHz: 28,
    subDurationSec: 0.2,
    subGain: 0.9,
    punchHz: 60,
    bodyFreqHz: 420,
    bodyQ: 2.8,
    bodyGain: 0.38,
    noiseFilterHz: 1350,
    noiseDurationSec: 0.05,
    noiseGain: 0.36,
    ratchetClicks: [0.002],
    reboundDelaySec: 0.078,
    reboundFreqHz: 760,
    reboundGain: 0.24,
    metalRingHz: 1820,
  },
  "slate-pocket": {
    editionId: "slate-pocket",
    label: "Pocket fold clip snap",
    subStartHz: 148,
    subEndHz: 44,
    subDurationSec: 0.13,
    subGain: 0.78,
    punchHz: 92,
    bodyFreqHz: 580,
    bodyQ: 2.2,
    bodyGain: 0.34,
    noiseFilterHz: 1850,
    noiseDurationSec: 0.032,
    noiseGain: 0.32,
    reboundDelaySec: 0.052,
    reboundFreqHz: 1180,
    reboundGain: 0.22,
  },
  "violet-counter": {
    editionId: "violet-counter",
    label: "6-wheel counter advance",
    subStartHz: 98,
    subEndHz: 30,
    subDurationSec: 0.19,
    subGain: 0.88,
    punchHz: 64,
    bodyFreqHz: 470,
    bodyQ: 3.0,
    bodyGain: 0.36,
    noiseFilterHz: 1550,
    noiseDurationSec: 0.045,
    noiseGain: 0.34,
    ratchetClicks: [0.052, 0.082],
    metalRingHz: 2150,
  },
  "ivory-embosser": {
    editionId: "ivory-embosser",
    label: "Brass lever & paper crimp",
    subStartHz: 84,
    subEndHz: 26,
    subDurationSec: 0.23,
    subGain: 0.88,
    punchHz: 54,
    bodyFreqHz: 290,
    bodyQ: 2.4,
    bodyGain: 0.3,
    noiseFilterHz: 1650,
    noiseDurationSec: 0.085,
    noiseGain: 0.42,
    embossCrimp: true,
    metalRingHz: 1320,
  },
};

export function getStampSoundProfile(
  editionId?: string,
  stampType?: StampType
): StampSoundProfile {
  if (editionId && STAMP_SOUND_PROFILES[editionId]) {
    return STAMP_SOUND_PROFILES[editionId];
  }
  const resolved = resolveEditionIdForStampType(
    stampType ?? "self-inking",
    "rectangle"
  );
  return STAMP_SOUND_PROFILES[resolved] ?? STAMP_SOUND_PROFILES["cobalt-press"];
}

// Persistent singleton audio graph for <5ms zero-delay playback
let sharedCtx: AudioContext | null = null;
let sharedMasterIn: AudioNode | null = null;
let sharedNoiseBuf: AudioBuffer | null = null;

function getMasterAudioNodes(): {
  ctx: AudioContext;
  masterIn: AudioNode;
  noiseBuf: AudioBuffer;
} | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new AudioCtx();

    // Warm sub-bass shelf (+8 dB below 95 Hz) into soft limiter compressor so bass hits deep without clipping
    const bassBoost = sharedCtx.createBiquadFilter();
    bassBoost.type = "lowshelf";
    bassBoost.frequency.value = 95;
    bassBoost.gain.value = 8.5;

    const compressor = sharedCtx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 12;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.12;

    const masterGain = sharedCtx.createGain();
    masterGain.gain.value = 0.92;

    bassBoost.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(sharedCtx.destination);
    sharedMasterIn = bassBoost;

    // Pre-allocate 0.25s white noise buffer once for crisp paper/mechanical transients
    const length = Math.floor(sharedCtx.sampleRate * 0.25);
    const buf = sharedCtx.createBuffer(1, length, sharedCtx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    sharedNoiseBuf = buf;
  }

  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume();
  }

  if (!sharedMasterIn || !sharedNoiseBuf) return null;
  return { ctx: sharedCtx, masterIn: sharedMasterIn, noiseBuf: sharedNoiseBuf };
}

/**
 * Plays a zero-latency, bass-rich, stamp-specific mechanical & paper impact sound.
 * Always fires synchronously inside the user interaction with zero setTimeout lag.
 */
export function playUniqueStampSound(
  editionId?: string,
  stampType?: StampType
): void {
  try {
    const nodes = getMasterAudioNodes();
    if (!nodes) return;

    const { ctx, masterIn, noiseBuf } = nodes;
    const p = getStampSoundProfile(editionId, stampType);
    const now = ctx.currentTime;
    // Slight organic pitch variation (+/- 3%) so consecutive stamps feel alive, never robotic
    const jitter = 0.97 + Math.random() * 0.06;

    // 1. DEEP SUB-BASS CHEST THUD (sine wave sweeping down into 26–44 Hz sub floor)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(p.subStartHz * jitter, now);
    subOsc.frequency.exponentialRampToValueAtTime(
      Math.max(24, p.subEndHz * jitter),
      now + p.subDurationSec
    );
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(p.subGain, now + 0.004);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + p.subDurationSec);
    subOsc.connect(subGain);
    subGain.connect(masterIn);
    subOsc.start(now);
    subOsc.stop(now + p.subDurationSec + 0.015);

    // 2. WARM LOW-END PUNCH HARMONIC (triangle wave for audible bass weight on laptop/phone speakers)
    const punchOsc = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punchOsc.type = "triangle";
    punchOsc.frequency.setValueAtTime(p.punchHz * 2.1 * jitter, now);
    punchOsc.frequency.exponentialRampToValueAtTime(
      Math.max(32, p.punchHz * jitter),
      now + 0.095
    );
    punchGain.gain.setValueAtTime(0.001, now);
    punchGain.gain.linearRampToValueAtTime(p.subGain * 0.55, now + 0.003);
    punchGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
    punchOsc.connect(punchGain);
    punchGain.connect(masterIn);
    punchOsc.start(now);
    punchOsc.stop(now + 0.12);

    // 3. MATERIAL BODY RESONANCE (wood knock / plastic frame / metal barrel / brass press)
    const bodyOsc = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();
    bodyOsc.type = "triangle";
    bodyOsc.frequency.setValueAtTime(p.bodyFreqHz * jitter, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(
      p.bodyFreqHz * 0.62 * jitter,
      now + 0.065
    );
    bodyFilter.type = "bandpass";
    bodyFilter.frequency.value = p.bodyFreqHz;
    bodyFilter.Q.value = p.bodyQ;
    bodyGain.gain.setValueAtTime(p.bodyGain, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(masterIn);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.075);

    // 4. PAPER / INK CONTACT TRANSIENT (or textured paper fiber crimp for Ivory Embosser)
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const noiseFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    noiseFilter.type = p.embossCrimp ? "bandpass" : "lowpass";
    noiseFilter.frequency.setValueAtTime(p.noiseFilterHz * jitter, now);
    if (p.embossCrimp) {
      noiseFilter.Q.value = 1.4;
      noiseFilter.frequency.exponentialRampToValueAtTime(
        2900,
        now + p.noiseDurationSec
      );
      // Two-stage crimp swell as brass jaws compress thick cotton stock
      noiseGain.gain.setValueAtTime(0.02, now);
      noiseGain.gain.linearRampToValueAtTime(p.noiseGain, now + 0.018);
      noiseGain.gain.linearRampToValueAtTime(p.noiseGain * 0.72, now + 0.045);
      noiseGain.gain.exponentialRampToValueAtTime(
        0.001,
        now + p.noiseDurationSec
      );
    } else {
      noiseGain.gain.setValueAtTime(p.noiseGain, now);
      noiseGain.gain.exponentialRampToValueAtTime(
        0.001,
        now + p.noiseDurationSec
      );
    }
    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterIn);
    noiseSrc.start(now);
    noiseSrc.stop(now + p.noiseDurationSec + 0.01);

    // 5. OPTIONAL METALLIC SHIMMER (brass ferrule / steel yoke / anodized barrel / brass jaws)
    if (p.metalRingHz) {
      const ringOsc = ctx.createOscillator();
      const ringGain = ctx.createGain();
      ringOsc.type = "sine";
      ringOsc.frequency.setValueAtTime(p.metalRingHz * jitter, now);
      ringGain.gain.setValueAtTime(0.055, now);
      ringGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.085);
      ringOsc.connect(ringGain);
      ringGain.connect(masterIn);
      ringOsc.start(now);
      ringOsc.stop(now + 0.09);
    }

    // 6. OPTIONAL SPRING REBOUND CLICK (Cobalt self-inker 180° flip, Amber Dater, Slate Pocket)
    if (p.reboundDelaySec && p.reboundFreqHz && p.reboundGain) {
      const t = now + p.reboundDelaySec;
      const rebOsc = ctx.createOscillator();
      const rebGain = ctx.createGain();
      rebOsc.type = "triangle";
      rebOsc.frequency.setValueAtTime(p.reboundFreqHz * jitter, t);
      rebOsc.frequency.exponentialRampToValueAtTime(
        p.reboundFreqHz * 0.45,
        t + 0.038
      );
      rebGain.gain.setValueAtTime(0.001, t);
      rebGain.gain.linearRampToValueAtTime(p.reboundGain, t + 0.003);
      rebGain.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      rebOsc.connect(rebGain);
      rebGain.connect(masterIn);
      rebOsc.start(t);
      rebOsc.stop(t + 0.046);

      // Subtle low-end rebound thump when flip mechanism snaps home
      const rebSub = ctx.createOscillator();
      const rebSubG = ctx.createGain();
      rebSub.type = "sine";
      rebSub.frequency.setValueAtTime(115, t);
      rebSub.frequency.exponentialRampToValueAtTime(52, t + 0.04);
      rebSubG.gain.setValueAtTime(p.reboundGain * 0.65, t);
      rebSubG.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      rebSub.connect(rebSubG);
      rebSubG.connect(masterIn);
      rebSub.start(t);
      rebSub.stop(t + 0.05);
    }

    // 7. OPTIONAL MECHANICAL RATCHET / NUMBER-WHEEL CLICKS (Amber Dater & Violet Counter)
    if (p.ratchetClicks && p.ratchetClicks.length > 0) {
      p.ratchetClicks.forEach((offsetSec, idx) => {
        const t = now + offsetSec;
        const clickSrc = ctx.createBufferSource();
        clickSrc.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = "bandpass";
        hp.frequency.value = (2200 + idx * 420) * jitter;
        hp.Q.value = 4.2;
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.24, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
        clickSrc.connect(hp);
        hp.connect(cg);
        cg.connect(masterIn);
        clickSrc.start(t);
        clickSrc.stop(t + 0.022);
      });
    }
  } catch {
    // Gracefully ignore browser audio restrictions
  }
}
