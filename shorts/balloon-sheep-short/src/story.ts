// Word-Locked Seamless-Loop Timeline for The Sheep That Tested The Sky (686 frames = 22.87 s @ 30 fps)
import { Mode } from "./lights";

export const FPS = 30;
export const TOTAL = 686; // 22.87 s exact
export const BEAM_Y = 4.25;
export const CAP_TOP = 4.11;
export const UPPER_Y = 4.62;
export const COL_Z = [-5.4, -1.8, 1.8, 5.4];
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

export type ShotDef = { id: number; a: number; b: number; light: Mode; sunAz?: number; sunEl?: number; note: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 104, light: "day",    sunAz: 68, sunEl: 44, note: "Hook: Montgolfier balloon in Versailles courtyard -> narrator points up" },
  { id: 2, a: 104, b: 230, light: "day",    sunAz: 74, note: "Setting: King Louis in purple ermine cape refuses to risk a human life" },
  { id: 3, a: 230, b: 278, light: "day",    sunAz: 65, note: "Doctor rage outburst: 'Toxic sky air will boil their blood!'" },
  { id: 4, a: 278, b: 375, light: "day",    sunAz: 72, note: "Basket loading: inventors tie sheep Montauciel into the wicker basket" },
  { id: 5, a: 375, b: 475, light: "day",    sunAz: 80, note: "Flight & landing: balloon ascends into clouds, lands in royal woods" },
  { id: 6, a: 475, b: 568, light: "night",  sunAz: 40, note: "'You see,' Night-Blue reveal: sheep calmly chewing grass unharmed" },
  { id: 7, a: 568, b: 638, light: "golden", sunAz: 12, sunEl: 9, note: "Golden sunset triumph: sky proven completely safe for humans" },
  { id: 8, a: 638, b: TOTAL, light: "golden", sunAz: 10, sunEl: 10, note: "Seamless loop tail: camera glides back into Frame 0 balloon framing" },
];

export const FLASH_AT = 230; // 4-frame white shock flash into doctor panic
export const XFADE: Record<number, number> = { 6: 8, 7: 8 };
export const LOOP_XFADE_START = 668; // Last 18 frames cross-blend Golden -> Shot 1 Day so f685 -> f0 is 100% seamless!

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number; frameOverride?: number }[] => {
  if (f >= LOOP_XFADE_START) {
    const alpha = (f - LOOP_XFADE_START + 1) / (TOTAL - LOOP_XFADE_START + 1);
    return [{ id: 8, alpha: 1 }, { id: 1, alpha, frameOverride: 0 }];
  }
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export const columnBuild = (_id: number, _t: number, _idx: number): number => 1;

// ---------------- Camera Grammar ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type ShotCam = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => ShotCam };

const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: [a.pos[0] + (b.pos[0] - a.pos[0]) * k, a.pos[1] + (b.pos[1] - a.pos[1]) * k, a.pos[2] + (b.pos[2] - a.pos[2]) * k],
  look: [a.look[0] + (b.look[0] - a.look[0]) * k, a.look[1] + (b.look[1] - a.look[1]) * k, a.look[2] + (b.look[2] - a.look[2]) * k],
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: ShotCam): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

const pushK = (f: number, f0: number, rate: number, punch = 0, n = 24) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 7, (n - i - 0.5) / 7));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): ShotCam => ({
  pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k],
  look,
  ...rest,
});

// Exact Frame-0 Anchor Framing (shared by Shot 1 start AND Shot 8 loop-end!)
export const LOOP_CAM_POS: V3 = [1.20, 3.80, -5.20];
export const LOOP_CAM_LOOK: V3 = [0.00, 3.20, 2.00];
export const LOOP_CAM_FOV = 38;

// Shot 1 (f0..104): Opens on Montgolfier Balloon in sky -> tilts down to narrator in Versailles courtyard
const S1a = (f: number) => dolly(LOOP_CAM_POS, LOOP_CAM_LOOK, pushK(f, 0, 0.0022, 0.0048, 20), { fov: LOOP_CAM_FOV });
const S1b = (f: number) => dolly([1.10, 1.65, -4.20], [0.35, 1.50, 0.20], pushK(f, 48, 0.0022), { fov: 41, roll: 0.015 });

// Shot 2 (f104..230): King Louis in purple ermine cape tapping sceptre ("refused to risk a human")
const S2a = (f: number) => dolly([-0.60, 1.62, -4.20], [0.10, 1.48, 0.30], pushK(f, 104, 0.0020), { fov: 41 });
const S2b = (f: number) => dolly([0.35, 1.58, -3.20], [0.35, 1.48, 0.35], pushK(f, 175, 0.0022, 0.0050, 24), { fov: 38, roll: -0.015 });

// Shot 3 (f230..278): Doctor waist-up furious shout ("Toxic sky air will boil their blood!")
const S3a = (f: number) => dolly([0.20, 1.56, -2.80], [0.20, 1.48, 0.35], pushK(f, 230, 0.0022, 0.0065, 20), { fov: 37, roll: -0.025 });

// Shot 4 (f278..375): Wicker basket loading: inventors tie sheep Montauciel into basket ring
const S4a = (f: number) => dolly([0.00, 1.55, -3.80], [0.00, 1.35, 1.00], pushK(f, 278, 0.0020), { fov: 40 });
const S4b = (f: number) => dolly([0.80, 1.60, -3.40], [0.05, 1.35, 1.10], pushK(f, 330, 0.0022), { fov: 41, roll: 0.015 });

// Shot 5 (f375..475): Flight & woods landing: balloon ascends and descends into trees
const S5a = (f: number) => dolly([1.80, 2.80, -5.80], [0.20, 3.20, 2.00], pushK(f, 375, 0.0022), { fov: 44 });
const S5b = (f: number) => dolly([0.20, 1.80, -4.20], [0.15, 1.40, 1.50], pushK(f, 430, 0.0022, 0.0045, 20), { fov: 39 });

// Shot 6 (f475..568): "You see," Night-Blue reveal: close-up on sheep happily chewing clover grass
const S6a = (f: number) => dolly([0.70, 1.60, -1.80], [0.15, 1.42, 1.40], pushK(f, 475, 0.0020), { fov: 38 });
const S6b = (f: number) => dolly([-0.45, 1.62, -1.90], [0.15, 1.42, 1.40], pushK(f, 520, 0.0022), { fov: 38, roll: -0.015 });

// Shot 7 (f568..638): Golden hour sunset: royal court applauds, sky proven safe!
const S7a = (f: number) => dolly([0.80, 1.62, -4.00], [0.05, 1.48, 0.35], pushK(f, 568, 0.0022), { fov: 40, roll: 0.015 });

// Shot 8 (f638..686): Seamless match-glide RIGHT INTO LOOP_CAM_POS (Frame 0)!
const S8a = (f: number) => dolly([-0.80, 1.60, -4.50], [0.20, 1.55, 0.20], pushK(f, 638, 0.0020), { fov: 41 });
const S8loop = (f: number): ShotCam => {
  const a = S8a(650), s = glide((f - 650) / 36);
  return {
    pos: [0, 1, 2].map((i) => a.pos[i] + (LOOP_CAM_POS[i] - a.pos[i]) * s) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (LOOP_CAM_LOOK[i] - a.look[i]) * s) as V3,
    fov: (a.fov ?? 41) + (LOOP_CAM_FOV - (a.fov ?? 41)) * s,
    roll: 0,
  };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 48, dur: 30, s: S1b }],
  2: [{ f: 104, s: S2a }, { f: 175, dur: 26, s: S2b }],
  3: [{ f: 230, s: S3a }],
  4: [{ f: 278, s: S4a }, { f: 330, dur: 26, s: S4b }],
  5: [{ f: 375, s: S5a }, { f: 430, dur: 22, s: S5b }],
  6: [{ f: 475, s: S6a }, { f: 520, dur: 28, s: S6b }],
  7: [{ f: 568, s: S7a }],
  8: [{ f: 638, s: S8a }, { f: 650, cut: true, s: S8loop }],
};

const KICKS: [number, number][] = [
  [7.76, 0.85],  // "Toxic sky air will boil their blood!"
  [8.35, 0.90],  // Doctor steam eruption
  [12.70, 0.70], // Balloon liftoff blast
  [15.20, 0.65], // Soft grass landing thump
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// Thin-Lens Depth of Field Table
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0,   cInf: 14, focus: () => [0.0, 3.8, 0.0] }, // crisp macro balloon opening with soft background
  { f: 48,  dur: 28, cInf: 8, focus: () => [0.3, 1.55, 0.0] },
  { f: 104, cInf: 0 },
  { f: 175, dur: 24, cInf: 10, focus: () => [0.48, 1.48, 0.2] },
  { f: 230, cInf: 12, focus: () => [0.42, 1.48, 0.3] },
  { f: 278, cInf: 8, focus: () => [-0.1, 1.45, 0.4] },
  { f: 375, cInf: 0 },
  { f: 475, cInf: 12, focus: () => [0.15, 1.42, 0.3] },
  { f: 568, cInf: 7, focus: () => [0.1, 1.5, 0.1] },
  { f: 638, cInf: 8, focus: () => [0.05, 1.7, -0.4] },
  { f: 650, dur: 36, cInf: 14, focus: () => [0.0, 3.8, 0.0] }, // matches Frame 0 cInf=14 seamlessly!
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
