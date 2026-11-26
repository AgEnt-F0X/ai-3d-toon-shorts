// Shared Engine: Deterministic Clock, Timing & Easing Curves (engine/core/clock.ts)
export const FPS = 30;
export type V3 = [number, number, number];

export const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
export const clamp01 = (x: number): number => clamp(x, 0, 1);

/** Hermite smoothstep on [0, 1]. */
export const smooth = (x: number): number => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

/** Symmetric Ken Perlin quintic smootherstep (RULEBOOK default glide curve). */
export const smoother = (x: number): number => {
  const u = clamp01(x);
  return u * u * u * (u * (6 * u - 15) + 10);
};
export const glide = smoother;

export const frameToTime = (f: number, fps = FPS): number => f / fps;
export const timeToFrame = (t: number, fps = FPS): number => Math.round(t * fps);

/** Deterministic pseudo-random hash in [0, 1). */
export const hash = (n: number, seed = 1): number => {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Underdamped spring impulse for prop swings, cane taps, mallet strikes, or shock recoils. */
export function springImpulse(t: number, tStart: number, freq = 14, damp = 5.5): number {
  const dt = t - tStart;
  if (dt <= 0 || dt > 1.5) return 0;
  return Math.exp(-damp * dt) * Math.sin(freq * dt);
}

/** Smooth 0 -> 1 -> 0 window curve for timed gestures (e.g., raising a prop between tIn and tOut). */
export function windowCurve(t: number, tIn: number, tOut: number, fade = 0.18): number {
  if (t <= tIn - fade || t >= tOut + fade) return 0;
  const a = smooth((t - (tIn - fade)) / (2 * fade));
  const b = 1 - smooth((t - (tOut - fade)) / (2 * fade));
  return Math.min(a, b);
}

/** Progressive gag ramp (e.g., purpleLevel rising from tStart over dur seconds and holding). */
export function rampHold(t: number, tStart: number, dur = 0.65): number {
  return smooth((t - tStart) / Math.max(0.05, dur));
}
