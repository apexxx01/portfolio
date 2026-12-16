// Procedural machined-hardware Web Audio synthesizer (zero external assets).

const STORAGE_KEY = "pf_sfx_enabled";

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!isSoundEnabled()) return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.04);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.18));
  }
  noiseBuffer = buf;
  return buf;
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return raw === null ? true : raw === "1";
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
}

/** Ultra-crisp 4ms machined micro-detent tick on hover */
export function playHoverTick(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(3400, now);
  filter.Q.setValueAtTime(5.5, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.028, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.008);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.012);
}

/** Tactile mechanical shutter click for primary actions */
export function playClick(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // High transient impulse
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2200, now);
  filter.Q.setValueAtTime(2.2, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.065, now);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

  src.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.02);

  // Subtle mechanical body thump
  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(620, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.028);

  oGain.gain.setValueAtTime(0.045, now);
  oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

  osc.connect(oGain);
  oGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

/** Rotary-encoder detent click when the 3D spiral crosses a node */
export function playSpiralSnap(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1480, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.018);

  gain.gain.setValueAtTime(0.032, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.026);
}

/** Dual-click relay toggle for GLSL shader mode switches */
export function playModeSwitch(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  [0, 0.028].forEach((offset, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(i === 0 ? 1100 : 1760, now + offset);
    gain.gain.setValueAtTime(0.018, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.015);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.018);
  });
}
