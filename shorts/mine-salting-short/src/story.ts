// V2 Word-Locked Seamless-Loop Timeline (1286 frames = 42.87 s @ 30 fps).
//   - Frame 0 opens on the glowing diamond/gold vein in the mine wall as a shotgun blast fires!
//   - Final 18 frames (f1268..1286, "...and wondering how") glide seamlessly BACK into Frame 0's camera!
import { Mode } from "./lights";

export const FPS = 30;
export const TOTAL = 1286; // 42.87 s exact
export const LOOP_XFADE_START = 1268;
export const FLASH_AT = 118; // 4-frame white hook flash into flashback

export const BEAM_Y = 4.25;
export const CAP_TOP = 4.11;
export const UPPER_Y = 4.62;
export const COL_Z = [-5.4, -1.8, 1.8, 5.4];
export const columnBuild = (_id: number, _t: number, _idx: number) => 0;

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// Subtle organic handheld camera drift during dialogue beats (Section 3B)
export function cameraDrift(f: number, amp = 0.025): [number, number, number] {
  const t = f / 30;
  return [
    Math.sin(t * 0.9) * amp,
    Math.cos(t * 1.2) * amp * 0.7,
    Math.sin(t * 0.65) * amp * 0.5,
  ];
}

export type ShotDef = { id: number; a: number; b: number; light: Mode; sunAz?: number; sunEl?: number; note: string };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 118,  light: "day",    sunAz: 65, sunEl: 38, note: "Hook: Miner blasting shotgun with diamonds into cave rock wall" },
  { id: 2, a: 118,  b: 326,  light: "day",    sunAz: 72, note: "Setting: Two prospectors hike deep into Wyoming" },
  { id: 3, a: 326,  b: 454,  light: "day",    sunAz: 68, note: "Bait: SF Bank counter, dumping sack of raw gems onto mahogany" },
  { id: 4, a: 454,  b: 616,  light: "day",    sunAz: 74, note: "Greed: Charles Tiffany and tycoons inspect the gem stash" },
  { id: 5, a: 616,  b: 760,  light: "day",    sunAz: 80, note: "Payout: Syndicate hands over $600,000 cash on the spot" },
  { id: 6, a: 760,  b: 997,  light: "night",  sunAz: 35, note: "Pivot: 'You see,' Night-blue cutaway with geologist finding diamonds in anthills" },
  { id: 7, a: 997,  b: 1159, light: "golden", sunAz: 14, sunEl: 10, note: "Expose: Sandstone shotgun blasts found, swindlers vanished with cash" },
  { id: 8, a: 1159, b: 1286, light: "golden", sunAz: 10, sunEl: 10, note: "Loop: Tycoons $600,000 poorer -> camera glides smoothly back into Frame 0!" },
];

export const XFADE: Record<number, number> = { 6: 8, 7: 8 };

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

const full = (c: ShotCam): Cam => ({ fov: 38, roll: 0, ...c });

const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 28)));
  }
  return cur;
};

// Seamless Loop Reference Pose (Frame 0 and Frame 1285)
export const LOOP_CAM_POS: V3 = [0.0, 1.42, 1.5];
export const LOOP_LOOK: V3 = [0.08, 1.25, -2.6];
export const LOOP_FOV = 38;

const KEYS: Key[] = [
  // Shot 1: f0..f118 - Hook: Shotgun blast into rock wall
  {
    f: 0,
    s: (f) => {
      const u = f / 118;
      return {
        pos: [LOOP_CAM_POS[0] - 0.08 * u, LOOP_CAM_POS[1] + 0.02 * u, LOOP_CAM_POS[2] - 0.12 * u],
        look: [LOOP_LOOK[0], LOOP_LOOK[1], LOOP_LOOK[2]],
        fov: LOOP_FOV,
      };
    },
  },
  // Shot 2: f118..f326 - Setting: Two miners hiking with sacks in Wyoming
  {
    f: 118, cut: true,
    s: (f) => {
      const u = (f - 118) / 208;
      return {
        pos: [-0.15 + 0.25 * u, 1.45, 1.6 - 0.15 * u],
        look: [0.0, 1.25, -2.4],
        fov: 38,
      };
    },
  },
  // Shot 3: f326..f454 - Bait: SF Bank assay counter, sack dumped
  {
    f: 326, cut: true,
    s: (f) => {
      const u = (f - 326) / 128;
      return {
        pos: [0.0, 1.48, 1.85 - 0.12 * u],
        look: [0.0, 1.20, -1.9],
        fov: 42,
      };
    },
  },
  // Shot 4: f454..f616 - Greed: Tycoons & Tiffany inspect cache with jeweler loupe
  {
    f: 454, cut: true,
    s: (f) => {
      const u = (f - 454) / 162;
      return {
        pos: [0.08 - 0.15 * u, 1.48, 1.75],
        look: [0.02, 1.20, -1.9],
        fov: 41,
      };
    },
  },
  // Shot 5: f616..f760 - Payout: Syndicate hands over $600,000 cash
  {
    f: 616, cut: true,
    s: (f) => {
      const u = (f - 616) / 144;
      return {
        pos: [-0.08 + 0.16 * u, 1.48, 1.85],
        look: [0.0, 1.20, -1.9],
        fov: 42,
      };
    },
  },
  // Shot 6: f760..f997 - Pivot: "You see," Night-blue cutaway with anthills (headroom fixed)
  {
    f: 760, cut: true,
    s: (f) => {
      const u = (f - 760) / 237;
      return {
        pos: [0.0, 1.95 + 0.08 * u, 3.2 - 0.25 * u],
        look: [0.0, 1.35, -0.6],
        fov: 40,
      };
    },
  },
  // Shot 7: f997..f1159 - Expose: Shotgun marks discovered, swindlers vanished
  {
    f: 997, cut: true,
    s: (f) => {
      const u = (f - 997) / 162;
      return {
        pos: [-0.15, 1.40, 1.4 - 0.1 * u],
        look: [0.05, 1.25, -2.5],
        fov: 38,
      };
    },
  },
  // Shot 8: f1159..f1286 - Loop: Tycoons $600,000 poorer -> glides smoothly back into LOOP_CAM_POS!
  {
    f: 1159, cut: false, dur: 45,
    s: (f) => {
      const u = (f - 1159) / 127;
      const k = glide(u);
      return {
        pos: [
          0.10 * (1 - k) + LOOP_CAM_POS[0] * k,
          1.42 * (1 - k) + LOOP_CAM_POS[1] * k,
          1.40 * (1 - k) + LOOP_CAM_POS[2] * k,
        ],
        look: [
          0.15 * (1 - k) + LOOP_LOOK[0] * k,
          1.25 * (1 - k) + LOOP_LOOK[1] * k,
          -2.40 * (1 - k) + LOOP_LOOK[2] * k,
        ],
        fov: 38 * (1 - k) + LOOP_FOV * k,
      };
    },
  },
];

export const cameraAt = (f: number): Cam => {
  const base = run(KEYS, f);
  // Organic subtle camera drift (fade out at loop seam for frame 0 continuity)
  const isLoopSeam = f < 8 || f > TOTAL - 12;
  const driftAmp = isLoopSeam ? 0 : 0.022;
  const d = cameraDrift(f, driftAmp);
  return {
    ...base,
    pos: [base.pos[0] + d[0], base.pos[1] + d[1], base.pos[2] + d[2]],
  };
};

export const camAt = (_id: number, f: number): Cam => cameraAt(f);

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: SHOTS[0].a, cInf: 6, focus: () => [0.65, 1.70, -3.2] }, // Shot 1: diamond vein
  { f: SHOTS[1].a, cInf: 8, focus: () => [-0.45, 1.25, -2.2] }, // Shot 2: hiking miners
  { f: SHOTS[2].a, cInf: 5, focus: () => [0.0, 1.18, -1.9] }, // Shot 3: bank counter
  { f: SHOTS[3].a, cInf: 5, focus: () => [0.05, 1.18, -1.9] }, // Shot 4: tycoon loupe
  { f: SHOTS[4].a, cInf: 6, focus: () => [0.0, 1.18, -1.9] }, // Shot 5: banknotes
  { f: SHOTS[5].a, cInf: 5, focus: () => [0.0, 1.35, -0.6] }, // Shot 6: anthill gems & geologist
  { f: SHOTS[6].a, cInf: 6, focus: () => [-0.55, 1.25, -2.3] }, // Shot 7: miner on barrel
  { f: SHOTS[7].a, cInf: 6, focus: () => [LOOP_LOOK[0], LOOP_LOOK[1], LOOP_LOOK[2]] }, // Shot 8: loop
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
