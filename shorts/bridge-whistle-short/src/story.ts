// Broughton Suspension Bridge Collapse of 1831 (8 Beats, 127 Words, 31.53s @ 30 fps).
//   - Frame 0 opens on elevated 3/4 hero view of 60 Redcoats marching onto bridge
//   - Final 36 frames (f910..946, "...scramble footsteps just because") glide seamlessly BACK into Frame 0!
import { Mode } from "./lights";

export const FPS = 30;
export const TOTAL = 946; // 31.5333 s exact
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

export type ShotDef = { id: number; a: number; b: number; light: Mode; sunAz?: number; sunEl?: number; note: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 119, light: "day",    sunAz: 68, sunEl: 44, note: "Hook: 60 Redcoats marching onto bridge whistling tune" },
  { id: 2, a: 119, b: 258, light: "day",    sunAz: 74, note: "Setting: wooden deck starts bouncing under boots, soldiers look down, Sergeant gets purple" },
  { id: 3, a: 258, b: 322, light: "day",    sunAz: 65, note: "Rage: Sergeant shout ('Quit slouching and stomp in time to the whistle, boys!')" },
  { id: 4, a: 322, b: 430, light: "day",    sunAz: 72, note: "Build: locked step drives the swaying timbers higher with every beat" },
  { id: 5, a: 430, b: 573, light: "day",    sunAz: 80, note: "Crash: hero anchor bolt shears, 40 men drop chest-deep into river" },
  { id: 6, a: 573, b: 706, light: "night",  sunAz: 40, note: "Pivot: Night-Blue cutaway, swing resonance metaphor + glowing force arrow" },
  { id: 7, a: 706, b: 844, light: "golden", sunAz: 12, sunEl: 9, note: "Reveal: Officer nails warning sign 'BREAK STEP ON BRIDGES'" },
  { id: 8, a: 844, b: TOTAL, light: "golden", sunAz: 68, sunEl: 44, note: "Loop Tail: soldiers scramble footsteps at river crossing -> glides into Frame 0" },
];

export const FLASH_AT = 258; // 4-frame white flash on Sergeant outburst
export const XFADE: Record<number, number> = { 6: 8, 7: 8 };
export const LOOP_XFADE_START = 928; // Last 18 frames cross-blend Golden -> Shot 1 Day so f945 -> f0 is 100% seamless!

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number; frameOverride?: number }[] => {
  if (f >= LOOP_XFADE_START) {
    const alpha = clamp01((f - LOOP_XFADE_START + 1) / (TOTAL - LOOP_XFADE_START + 1));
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

// Exact Frame-0 Anchor Framing (3/4 Elevated Hero View of Marching Column on Bridge — In Front of Tower Pier!)
export const LOOP_CAM_POS: V3 = [1.45, 2.50, -10.80];
export const LOOP_CAM_LOOK: V3 = [0.00, 2.25, -5.00];
export const LOOP_CAM_FOV = 40;

// Shot 1 (Hook): Elevated 3/4 view on bridge -> pushes in on whistling front rank (y_look = 2.25, heads 100% in frame!)
const S1a = (f: number) => dolly(LOOP_CAM_POS, LOOP_CAM_LOOK, pushK(f, SHOTS[0].a, 0.0025, 0.005, 20), { fov: LOOP_CAM_FOV });
const S1b = (f: number) => dolly([1.45, 2.45, -10.50], [-0.10, 2.25, -4.50], pushK(f, SHOTS[0].a + 45, 0.0022), { fov: 39, roll: 0.012 });

// Shot 2 (Setting): Side-angle tracking shot showing boots & bouncing deck -> pans to Sergeant turning purple!
const S2a = (f: number) => dolly([-1.75, 2.15, -9.20], [0.00, 2.10, -3.50], pushK(f, SHOTS[1].a, 0.0022), { fov: 42 });
const S2b = (f: number) => dolly([0.85, 2.40, -7.80], [0.00, 2.30, -3.50], pushK(f, SHOTS[1].a + 55, 0.0025, 0.005, 20), { fov: 38, roll: -0.015 });

// Shot 3 (Rage): Waist-up close-up of Purple Sergeant on bridge (pos.y = 2.45, look.y = 2.38 so full head + shako plume are in frame!)
const S3a = (f: number) => dolly([0.15, 2.45, -6.60], [0.00, 2.38, -3.50], pushK(f, SHOTS[2].a, 0.0028, 0.007, 18), { fov: 37, roll: -0.025 });

// Shot 4 (Build): Dramatic low-angle center-aisle shot of all 8 wide-eyed soldiers stomping in lock-step
const S4a = (f: number) => dolly([0.00, 2.15, -9.80], [0.00, 2.30, -2.50], pushK(f, SHOTS[3].a, 0.0024), { fov: 42 });
const S4b = (f: number) => dolly([1.35, 2.55, -8.60], [0.00, 2.20, -2.00], pushK(f, SHOTS[3].a + 50, 0.0025), { fov: 41, roll: 0.02 });

// Shot 5 (Crash): Part A frames the Gold Anchor Bolt snapping at (-2.45, 1.55, -15.8) -> Part B cuts to wide River View of 5 soldiers chest-deep in water!
const S5a = (f: number) => dolly([-0.65, 2.15, -18.40], [-2.25, 1.65, -15.60], pushK(f, SHOTS[4].a, 0.0030, 0.008, 15), { fov: 38, roll: -0.03 });
const S5b = (f: number) => dolly([3.20, 1.15, -9.80], [0.00, -0.45, -4.50], pushK(f, SHOTS[4].a + 28, 0.0022), { fov: 43, roll: 0.015 });

// Shot 6 ('You see,' Cutaway): Dedicated Park Lawn Zone at (-13.80, 0.0, -18.0) — framing both Officer & Kid on Swing!
const S6a = (f: number) => dolly([-14.60, 1.70, -22.60], [-14.60, 1.50, -18.00], pushK(f, SHOTS[5].a, 0.0020), { fov: 47 });
const S6b = (f: number) => dolly([-14.60, 1.65, -21.20], [-14.60, 1.48, -18.00], pushK(f, SHOTS[5].a + 55, 0.0022), { fov: 46, roll: -0.010 });

// Shot 7 (Reveal): Front-on view of Warning Sign at (1.85, 0, -13.90) & British Officer at (1.05, 0, -13.90) hammering it!
const S7a = (f: number) => dolly([1.45, 1.65, -18.50], [1.45, 1.55, -13.90], pushK(f, SHOTS[6].a, 0.0020, 0.004, 20), { fov: 43, roll: 0.01 });

// Shot 8 (Loop Tail): Desynchronized soldiers walking on bridge -> Smooth S8loop match-glide into LOOP_CAM_POS!
const S8a = (f: number) => dolly([-1.60, 2.55, -12.50], [0.00, 2.25, -5.00], pushK(f, SHOTS[7].a, 0.0020), { fov: 41 });
const S8loop = (f: number): ShotCam => {
  const startGlide = SHOTS[7].b - 36;
  const a = S8a(startGlide), s = glide((f - startGlide) / 36);
  return {
    pos: [0, 1, 2].map((i) => a.pos[i] + (LOOP_CAM_POS[i] - a.pos[i]) * s) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (LOOP_CAM_LOOK[i] - a.look[i]) * s) as V3,
    fov: (a.fov ?? 41) + (LOOP_CAM_FOV - (a.fov ?? 41)) * s,
    roll: 0,
  };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: SHOTS[0].a, s: S1a }, { f: SHOTS[0].a + 45, dur: 22, s: S1b }],
  2: [{ f: SHOTS[1].a, s: S2a }, { f: SHOTS[1].a + 55, dur: 24, s: S2b }],
  3: [{ f: SHOTS[2].a, s: S3a }],
  4: [{ f: SHOTS[3].a, s: S4a }, { f: SHOTS[3].a + 50, dur: 22, s: S4b }],
  5: [{ f: SHOTS[4].a, s: S5a }, { f: SHOTS[4].a + 28, cut: true, s: S5b }],
  6: [{ f: SHOTS[5].a, s: S6a }, { f: SHOTS[5].a + 55, dur: 24, s: S6b }],
  7: [{ f: SHOTS[6].a, s: S7a }],
  8: [{ f: SHOTS[7].a, s: S8a }, { f: SHOTS[7].b - 36, cut: true, s: S8loop }],
};

const KICKS: [number, number][] = [
  [8.70, 0.85],  // Sergeant outburst stomp in Shot 3
  [14.68, 1.60], // Anchor bolt snap & deck collapse in Shot 5
  [15.68, 0.95], // Heavy river water splash in Shot 5
  [25.34, 0.45], [25.74, 0.45], [26.14, 0.55], // 3 hammer strikes on warning sign in Shot 7
];

export const kickAt = (t: number) => {
  let s = 0;
  for (const [tk, amp] of KICKS) {
    const dt = t - tk;
    if (dt >= 0 && dt < 0.45) {
      const u = dt / 0.45;
      s += Math.sin(dt * 46) * Math.exp(-u * 6.5) * amp;
    }
  }
  return s;
};

export const camAt = (id: number, f: number): Cam => {
  const keys = CAMS[id] ?? CAMS[1];
  const c = run(keys, f);
  const k = kickAt(f / FPS);
  if (Math.abs(k) > 0.001) {
    c.pos[1] += k * 0.08;
    c.roll += k * 0.025;
  }
  return c;
};

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: SHOTS[0].a, cInf: 6, focus: () => [0.00, 2.25, -5.50] },
  { f: SHOTS[1].a, cInf: 4, focus: () => [0.00, 2.10, -3.50] },
  { f: SHOTS[2].a, cInf: 12, focus: () => [0.00, 2.38, -3.50] }, // Sergeant rage close-up!
  { f: SHOTS[3].a, cInf: 4, focus: () => [0.00, 2.30, -2.50] },
  { f: SHOTS[4].a, cInf: 10, focus: () => [-2.25, 1.65, -15.60] }, // Bolt shear close-up!
  { f: SHOTS[4].a + 28, cInf: 4, focus: () => [0.00, -0.45, -4.50] }, // River splash
  { f: SHOTS[5].a, cInf: 8, focus: () => [-13.60, 1.55, -18.00] }, // Shot 6 swing cutaway
  { f: SHOTS[6].a, cInf: 10, focus: () => [1.45, 1.55, -13.90] }, // Shot 7 sign nailing
  { f: SHOTS[7].a, cInf: 6, focus: () => [0.00, 2.25, -5.00] },
  { f: SHOTS[7].b - 36, dur: 36, cInf: 6, focus: () => LOOP_CAM_LOOK }, // matches Frame 0!
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

