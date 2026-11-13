// V2 Word-Locked Seamless-Loop Timeline (1185 frames = 39.50 s @ 30 fps).
//   - Frame 0 opens IMMEDIATELY on the 2-inch gap close-up ("He secretly left a two-inch gap...") then pulls down to Wren!
//   - Final 48 frames (f1137..1185, "...gather underneath just because") glide seamlessly BACK into Frame 0's exact framing + Day crossfade!
import { Mode } from "./lights";

export const FPS = 30;
export const TOTAL = 1185; // 39.50 s exact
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
  { id: 1, a: 0,    b: 131,  light: "day",    sunAz: 68, sunEl: 44, note: "Instant Hook: opens on 2-inch gap close-up -> glides down to Wren in Guildhall" },
  { id: 2, a: 131,  b: 316,  light: "day",    sunAz: 74, note: "1689 Setting: Mayor walks in, stares up at wide ceiling, purple liquid rises up his face!" },
  { id: 3, a: 316,  b: 400,  light: "day",    sunAz: 65, note: "Mayor lip-synced outburst ('One meeting upstairs and we'll crash right through the floor!')" },
  { id: 4, a: 400,  b: 574,  light: "day",    sunAz: 72, note: "Paycheck ultimatum (Mayor snatches coin pouch) -> masons lock 4 Corinthian columns in place" },
  { id: 5, a: 574,  b: 730,  light: "day",    sunAz: 80, note: "Upstairs Council Chamber: council marches in, STOMPS boards, and cheers" },
  { id: 6, a: 730,  b: 924,  light: "night",  sunAz: 40, note: "'You see,' Night-Blue cutaway: angled oak beams carry load into outer stone arches" },
  { id: 7, a: 924,  b: 1039, light: "golden", sunAz: 12, sunEl: 9, note: "Golden sunset reveal: Wren on scaffold taps brass caliper in the 2-inch gap" },
  { id: 8, a: 1039, b: TOTAL, light: "golden", sunAz: 10, sunEl: 10, note: "300 yrs later: tourists snap photo -> seamless crane up into Frame 0 gap close-up!" },
];

export const FLASH_AT = 131; // 4-frame white hook flash into 1689 flashback
export const XFADE: Record<number, number> = { 6: 8, 7: 8 };
export const LOOP_XFADE_START = 1167; // Last 18 frames cross-blend Golden -> Shot 1 Day so f1184 -> f0 is 100% seamless!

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

export const columnBuild = (id: number, t: number, idx: number): number => {
  if (id === 2 || id === 3) return 0;
  if (id === 4) {
    const t0 = 17.06 + idx * 0.36; // synced to "builds four stone columns down the middle"
    return smooth((t - t0) / 0.34);
  }
  return 1;
};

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
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 28)));
  }
  return cur;
};

const pushK = (f: number, f0: number, rate: number, punch = 0, n = 28) => {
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
export const LOOP_CAM_POS: V3 = [1.62, 4.06, -4.35];
export const LOOP_CAM_LOOK: V3 = [0.12, 4.16, -1.8];
export const LOOP_CAM_FOV = 37;

// Shot 1 (f0..131): Starts RIGHT on the 2-inch gap ("He secretly left a two-inch gap") -> glides down to Wren & hall!
const S1a = (f: number) => dolly(LOOP_CAM_POS, LOOP_CAM_LOOK, pushK(f, 0, 0.0020, 0.0045, 24), { fov: LOOP_CAM_FOV });
const S1b = (f: number) => dolly([2.35, 1.72, -6.6], [0.38, 1.78, -1.8], pushK(f, 62, 0.0022), { fov: 43, roll: 0.02 });

// Shot 2 (f131..316): Mayor walks into open hall (f131..215) -> tilts up to ceiling -> pushes in as purple rises up his face (f270..316)!
const S2a = (f: number) => dolly([-2.1, 1.65, -6.8], [0.0, 2.20, 0.5], pushK(f, 131, 0.0022), { fov: 44 });
const S2b = (f: number) => dolly([0.35, 1.60, -3.25], [0.55, 1.52, 0.6], pushK(f, 255, 0.0024, 0.0055, 30), { fov: 38, roll: -0.03 });

// Shot 3 (f316..400): Mayor waist-up outburst ("One meeting upstairs and we'll crash right through the floor!")
const S3a = (f: number) => dolly([0.45, 1.58, -3.05], [0.52, 1.48, 0.6], pushK(f, 316, 0.0020, 0.0058, 26), { fov: 37, roll: -0.035 });

// Shot 4 (f400..574): Two-shot as Mayor withholds coin bag & Wren sighs -> pulls wide as stonemasons lock 4 columns in place!
const S4a = (f: number) => dolly([-0.05, 1.58, -4.85], [-0.05, 1.48, 0.55], pushK(f, 400, 0.0022), { fov: 42 });
const S4b = (f: number) => dolly([2.95, 2.35, -8.4], [0.0, 2.30, 0.2], pushK(f, 495, 0.0022), { fov: 44, roll: 0.025 });

// Shot 5 (f574..730): Upstairs Council Chamber cutaway: march in -> synchronized STOMP (f630) -> cheer!
const S5a = (f: number) => dolly([1.85, UPPER_Y + 1.65, -4.3], [0.0, UPPER_Y + 1.35, 2.2], pushK(f, 574, 0.0022), { fov: 42 });
const S5b = (f: number) => dolly([0.25, UPPER_Y + 1.45, -3.2], [0.0, UPPER_Y + 1.28, 2.2], pushK(f, 622, 0.0020, 0.0055, 26), { fov: 38, roll: 0.03 });

// Shot 6 (f730..924): "You see," Night-Blue cutaway: clear off-axis 3/4 view showing oak beams & corbels locking into outer stone arches
const S6a = (f: number) => dolly([2.15, 2.45, -7.1], [-0.35, 3.65, -1.2], pushK(f, 730, 0.0020), { fov: 46 });
const S6b = (f: number) => dolly([-2.15, 2.65, -6.2], [0.45, 3.75, -1.0], pushK(f, 815, 0.0022), { fov: 44, roll: -0.025 });

// Shot 7 (f924..1039): Golden Hour macro close-up: Wren on wooden scaffold taps brass caliper in the 2-inch gap!
const S7a = (f: number) => dolly([1.72, 4.04, -4.35], [0.18, 4.14, -1.8], pushK(f, 924, 0.0022, 0.0048, 28), { fov: 37, roll: 0.02 });

// Shot 8 (f1039..1185): Modern tourists snap photo -> smooth 50-frame match-glide RIGHT INTO LOOP_CAM_POS (Frame 0)!
const S8a = (f: number) => dolly([-1.95, 1.56, -6.3], [0.05, 1.80, -1.2], pushK(f, 1039, 0.0020), { fov: 42 });
const S8loop = (f: number): ShotCam => {
  const a = S8a(1132), s = glide((f - 1132) / 52);
  return {
    pos: [0, 1, 2].map((i) => a.pos[i] + (LOOP_CAM_POS[i] - a.pos[i]) * s) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (LOOP_CAM_LOOK[i] - a.look[i]) * s) as V3,
    fov: (a.fov ?? 42) + (LOOP_CAM_FOV - (a.fov ?? 42)) * s,
    roll: 0,
  };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 58, dur: 38, s: S1b }],
  2: [{ f: 131, s: S2a }, { f: 248, dur: 34, s: S2b }],
  3: [{ f: 316, s: S3a }],
  4: [{ f: 400, s: S4a }, { f: 492, dur: 32, s: S4b }],
  5: [{ f: 574, s: S5a }, { f: 618, dur: 22, s: S5b }],
  6: [{ f: 730, s: S6a }, { f: 812, dur: 38, s: S6b }],
  7: [{ f: 924, s: S7a }],
  8: [{ f: 1039, s: S8a }, { f: 1132, cut: true, s: S8loop }],
};

const KICKS: [number, number][] = [
  [10.06, 0.70], // "purple!" steam pop
  [11.87, 0.95], // "crash right through!"
  [17.12, 0.38], [17.48, 0.38], [17.84, 0.38], [18.20, 0.42], // 4 columns locking in
  [21.00, 1.40], // synchronized upstairs STOMP!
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

// ---------------- Thin-Lens Depth of Field Table ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0,    cInf: 15, focus: () => [0.0, 4.16, -1.8] }, // opens on crisp macro gap CU with blurred background!
  { f: 58,   dur: 38,  cInf: 8,  focus: () => [0.65, 1.7, -1.8] },
  { f: 131,  cInf: 0 },
  { f: 248,  dur: 34,  cInf: 12, focus: () => [0.65, 1.6, 0.6] },
  { f: 316,  cInf: 13, focus: () => [0.65, 1.6, 0.6] },
  { f: 400,  cInf: 11, focus: () => [0.0, 1.6, 0.6] },
  { f: 492,  dur: 32,  cInf: 0 },
  { f: 574,  cInf: 6,  focus: () => [0.0, UPPER_Y + 1.5, 2.2] },
  { f: 730,  cInf: 0 },
  { f: 924,  cInf: 15, focus: () => [0.0, 4.14, -1.8] },
  { f: 1039, cInf: 9,  focus: () => [0.0, 1.7, -1.4] },
  { f: 1132, dur: 48,  cInf: 15, focus: () => [0.0, 4.16, -1.8] }, // matches Frame 0 cInf=15 seamlessly!
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
