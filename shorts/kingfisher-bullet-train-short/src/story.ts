import type { Mode } from "./lights";

export const FPS = 30;
export type V3 = [number, number, number];

export const SET_X = [0, 40, 80, 120, 160, 200, 240, 280] as const;

export type SignDef = {
  shotId: number;
  text: string;
  pos: [number, number, number];
  bg: string;
  border: string;
  fg: string;
  w: number;
  maxFont: number;
};

export const SIGN_DEFS: SignDef[] = [
  { shotId: 1, text: "50-FOOT BIRD BEAK",    pos: [0.15, 3.15, 0.4],       bg: "#0f172a", border: "#38bdf8", fg: "#ffffff", w: 1.48, maxFont: 48 },
  { shotId: 2, text: "400m TUNNEL BOOM",     pos: [40 + 0.45, 3.05, 2.15], bg: "#1f1215", border: "#ef4444", fg: "#ffffff", w: 1.04, maxFont: 42 },
  { shotId: 5, text: "COMPRESSED AIR",       pos: [160 - 0.30, 3.30, 0.2], bg: "#0f172a", border: "#f59e0b", fg: "#fde68a", w: 1.08, maxFont: 42 },
  { shotId: 5, text: "SONIC BOOM!",          pos: [160 + 0.95, 3.30, 0.2], bg: "#280d14", border: "#ef4444", fg: "#ffffff", w: 1.28, maxFont: 48 },
  { shotId: 6, text: "ZERO SPLASH!",         pos: [200 + 0.28, 2.65, 0.4], bg: "#0b2420", border: "#34d399", fg: "#a7f3d0", w: 1.32, maxFont: 46 },
  { shotId: 7, text: "10% FASTER",           pos: [240 + 0.82, 3.00, 0.3], bg: "#1e1b2e", border: "#fbbf24", fg: "#fef08a", w: 0.88, maxFont: 42 },
  { shotId: 8, text: "15% LESS ELECTRICITY", pos: [280 - 0.05, 2.92, 0.2], bg: "#1e1b2e", border: "#fbbf24", fg: "#fef08a", w: 1.48, maxFont: 40 },
  { shotId: 8, text: "WHISPER QUIET",        pos: [280 - 0.05, 2.40, 0.2], bg: "#0f2422", border: "#34d399", fg: "#a7f3d0", w: 1.38, maxFont: 44 },
];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: Mode;
  setX: number;
  floorY: number;
  sunAz?: number;
  sunEl?: number;
  note: string;
};

// Synced to Whisper v2 lines.json (41.39s @ 30fps = 1242 frames)
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 122,  light: "day",    setX: 0,   floorY: 0.90, sunAz: 0.72, sunEl: 0.78, note: "hook: 500 series at station" },
  { id: 2, a: 122,  b: 285,  light: "day",    setX: 40,  floorY: 0.00, sunAz: 0.85, sunEl: 0.74, note: "chaos: blunt train 400m boom" },
  { id: 3, a: 285,  b: 422,  light: "day",    setX: 80,  floorY: 0.00, sunAz: 0.55, sunEl: 0.68, note: "mockery: rattling home window" },
  { id: 4, a: 422,  b: 583,  light: "day",    setX: 120, floorY: 0.00, sunAz: 0.62, sunEl: 0.70, note: "stakes: 70dB office gauge" },
  { id: 5, a: 583,  b: 770,  light: "night",  setX: 160, floorY: 0.00, sunAz: 0.50, sunEl: 0.45, note: "pivot: x-ray tunnel plunger" },
  { id: 6, a: 770,  b: 966,  light: "day",    setX: 200, floorY: 0.65, sunAz: 0.68, sunEl: 0.80, note: "twist: Eiji Nakatsu & kingfisher" },
  { id: 7, a: 966,  b: 1127, light: "golden", setX: 240, floorY: 0.00, sunAz: 0.42, sunEl: 0.34, note: "payoff: beak -> 10% faster" },
  { id: 8, a: 1127, b: 1242, light: "golden", setX: 280, floorY: 0.00, sunAz: 0.38, sunEl: 0.28, note: "loop: Fuji viaduct -> whip-zoom" },
];

export const TOTAL = SHOTS[SHOTS.length - 1].b;
export const FLASH_AT = -999; // Crisp hard cuts, no muddy double-exposure

export const shotAt = (f: number) =>
  SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const layersAt = (f: number): { id: number; alpha: number; frameOverride?: number }[] => {
  const s = shotAt(f);
  return [{ id: s.id, alpha: 1.0 }];
};

export type Cam = { pos: V3; look: V3; fov: number; roll: number };

export const LOOP_CAM_POS: V3 = [2.85, 2.25, 6.20];
export const LOOP_CAM_LOOK: V3 = [-0.25, 1.55, -0.35];
export const LOOP_CAM_FOV = 40;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1];
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const sx = s.setX;

  switch (id) {
    case 1: {
      // Smooth push-in on 500 Series nose & grounded engineer
      const p0: V3 = [sx + LOOP_CAM_POS[0], LOOP_CAM_POS[1], LOOP_CAM_POS[2]];
      const p1: V3 = [sx + 2.35, 2.15, 5.55];
      const l0: V3 = [sx + LOOP_CAM_LOOK[0], LOOP_CAM_LOOK[1], LOOP_CAM_LOOK[2]];
      const l1: V3 = [sx - 0.15, 1.58, -0.25];
      return { pos: lerpV3(p0, p1, glide(u)), look: lerpV3(l0, l1, glide(u)), fov: lerp(LOOP_CAM_FOV, 38, u), roll: 0 };
    }
    case 2: {
      // Dynamic 3/4 track-side pull-back as blunt train rockets out + shockwave expands
      const p0: V3 = [sx + 2.4, 2.15, 6.4];
      const p1: V3 = [sx + 3.4, 2.45, 7.6];
      const l0: V3 = [sx - 0.8, 1.35, 0.0];
      const l1: V3 = [sx + 0.1, 1.35, 0.0];
      const shake = u > 0.22 && u < 0.72 ? Math.sin(f * 1.9) * 0.045 * (1 - (u - 0.22) * 1.8) : 0;
      const pos = lerpV3(p0, p1, smooth(u));
      pos[1] += shake;
      return { pos, look: lerpV3(l0, l1, smooth(u)), fov: 42, roll: shake * 0.2 };
    }
    case 3: {
      // Steady interior push-in (NO jittering camera! Only window & teacup rattle)
      const p0: V3 = [sx + 0.25, 1.50, 4.95];
      const p1: V3 = [sx + 0.12, 1.46, 4.35];
      const l0: V3 = [sx - 0.05, 1.20, -0.4];
      const l1: V3 = [sx - 0.08, 1.22, -0.4];
      return { pos: lerpV3(p0, p1, glide(u)), look: lerpV3(l0, l1, glide(u)), fov: 40, roll: 0 };
    }
    case 4: {
      // Tokyo engineering office: two flanking engineers + drafting desk + 70dB gauge
      const p0: V3 = [sx + 0.12, 1.62, 5.55];
      const p1: V3 = [sx - 0.12, 1.66, 5.05];
      const l0: V3 = [sx + 0.0, 1.42, -0.5];
      const l1: V3 = [sx + 0.0, 1.46, -0.5];
      return { pos: lerpV3(p0, p1, smooth(u)), look: lerpV3(l0, l1, smooth(u)), fov: 41, roll: 0 };
    }
    case 5: {
      // X-ray tunnel cutaway: lateral tracking glide following compressed air plug to exit blast
      const p0: V3 = [sx - 1.6, 2.35, 8.2];
      const p1: V3 = [sx + 1.8, 2.25, 8.0];
      const l0: V3 = [sx - 1.1, 1.35, 0.0];
      const l1: V3 = [sx + 1.6, 1.35, 0.0];
      return { pos: lerpV3(p0, p1, smooth(u)), look: lerpV3(l0, l1, smooth(u)), fov: 40, roll: 0 };
    }
    case 6: {
      // Pond-level arc tracking kingfisher dive + Eiji Nakatsu on wooden dock
      const p0: V3 = [sx + 0.35, 1.85, 5.75];
      const p1: V3 = [sx + 0.85, 1.65, 5.25];
      const l0: V3 = [sx + 0.10, 1.35, -0.2];
      const l1: V3 = [sx + 0.20, 1.25, -0.2];
      return { pos: lerpV3(p0, p1, glide(u)), look: lerpV3(l0, l1, glide(u)), fov: 41, roll: 0 };
    }
    case 7: {
      // Golden-hour aerodynamic profile tracking WITH the 500 Series tapered nose!
      const p0: V3 = [sx + 0.8, 1.85, 6.6];
      const p1: V3 = [sx + 1.9, 1.80, 6.4];
      const l0: V3 = [sx + 0.2, 1.30, 0.0];
      const l1: V3 = [sx + 1.2, 1.30, 0.0];
      return { pos: lerpV3(p0, p1, smooth(u)), look: lerpV3(l0, l1, smooth(u)), fov: 40, roll: 0 };
    }
    case 8:
    default: {
      // Golden crane pull-back -> 6-frame whip-zoom cleanly into Frame 0
      const rem = s.b - 1 - f;
      const p0: V3 = [sx + 0.05, 1.60, 5.65];
      const p1: V3 = [sx + 0.45, 2.00, 6.45];
      const l0: V3 = [sx + 0.0, 1.45, -0.4];
      const l1: V3 = [sx + 0.05, 1.55, -0.4];
      if (rem < 6) {
        const w = (6 - rem) / 6;
        const pos = lerpV3(p1, [sx + 0.45, 1.85, 5.55], w);
        return { pos, look: l1, fov: lerp(42, 38, w), roll: 0 };
      }
      return { pos: lerpV3(p0, p1, glide(u)), look: lerpV3(l0, l1, glide(u)), fov: lerp(40, 42, u), roll: 0 };
    }
  }
};

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };

export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  const s = shotAt(f);
  // Zero blur on diagram/cutaway shots (Shots 5 and 7)!
  if (s.id === 5 || s.id === 7) {
    return { cInf: 0.0 };
  }
  return { cInf: 0.35 };
};
