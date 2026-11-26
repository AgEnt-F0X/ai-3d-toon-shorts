// Shared Engine: Camera Grammar, Continuous Drift & Spring Impulse Solver (engine/camera/camera.ts)
import { FPS, V3, glide } from "../core/clock";

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type ShotCam = Partial<Cam> & { pos: V3; look: V3 };
export type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => ShotCam };

export const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: [
    a.pos[0] + (b.pos[0] - a.pos[0]) * k,
    a.pos[1] + (b.pos[1] - a.pos[1]) * k,
    a.pos[2] + (b.pos[2] - a.pos[2]) * k,
  ],
  look: [
    a.look[0] + (b.look[0] - a.look[0]) * k,
    a.look[1] + (b.look[1] - a.look[1]) * k,
    a.look[2] + (b.look[2] - a.look[2]) * k,
  ],
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});

export const fullCam = (c: ShotCam): Cam => ({ fov: 40, roll: 0, ...c });

/**
 * Evaluates a keyframed camera timeline for one shot using symmetric quintic smootherstep glides.
 */
export function runKeys(keys: Key[], f: number): Cam {
  let cur = fullCam(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? fullCam(k.s(f)) : mixCam(cur, fullCam(k.s(f)), glide((f - k.f) / (k.dur ?? 28)));
  }
  return cur;
}

/**
 * Exponential dolly push-in factor (RULEBOOK default: continuous 0.15% - 0.35%/frame inward creep
 * with optional emphasis punch over `n` frames).
 */
export const pushK = (f: number, f0: number, rate = 0.0022, punch = 0, n = 28): number => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 7, (n - i - 0.5) / 7));
    }
  }
  return Math.exp(-s);
};

/** Computes a dolly-interpolated camera toward `look` by factor `k`. */
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): ShotCam => ({
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});

/**
 * Built-in subtle motivated camera drift so no shot ever stays dead-static across holds.
 * Adds gentle push-in + subtle micro-parallax (kept strictly subtle per RULEBOOK: zero handheld jitter).
 */
export function cameraDrift(c: Cam, f: number, f0: number, amp = 0.015): Cam {
  const dt = Math.max(0, f - f0) / FPS;
  const push = Math.exp(-0.018 * dt);
  const dx = c.pos[0] - c.look[0];
  const dy = c.pos[1] - c.look[1];
  const dz = c.pos[2] - c.look[2];
  return {
    pos: [
      c.look[0] + dx * push + Math.sin(dt * 1.1) * amp * 0.4,
      c.look[1] + dy * push + Math.cos(dt * 0.9) * amp * 0.2,
      c.look[2] + dz * push,
    ],
    look: [...c.look] as V3,
    fov: c.fov,
    roll: c.roll,
  };
}

/** 15 Hz sign-flipping impact shake (RULEBOOK: decays over 7 frames / 0.45s). */
export function kickAt(t: number, kicks: [number, number][]): number {
  let s = 0;
  for (const [tk, amp] of kicks) {
    const dt = t - tk;
    if (dt >= 0 && dt < 0.45) {
      const u = dt / 0.45;
      s += Math.sin(dt * 46) * Math.exp(-u * 6.5) * amp;
    }
  }
  return s;
}

/** Evaluates active camera with continuous drift and optional impact shake. */
export function solveCamera(
  shotId: number,
  f: number,
  shotStartFrame: number,
  cams: Record<number, Key[]>,
  kicks: [number, number][] = [],
  enableDrift = true
): Cam {
  const keys = cams[shotId] ?? Object.values(cams)[0];
  let c = runKeys(keys, f);
  if (enableDrift) c = cameraDrift(c, f, shotStartFrame);
  const k = kickAt(f / FPS, kicks);
  if (Math.abs(k) > 0.001) {
    c.pos[1] += k * 0.08;
    c.roll += k * 0.025;
  }
  return c;
}
