// Camera Takes & Shot Grammar (_template/src/takes.ts)
import { ShotDef, DofRule } from "engine/camera/takes_api";
import { Cam, dolly, pushK, fullCam } from "engine/camera/camera";
import { DEFAULT_BEATS, TOTAL_FRAMES } from "./timeline";

export const LOOP_CAM_POS: [number, number, number] = [0.00, 2.20, -0.40];
export const LOOP_CAM_LOOK: [number, number, number] = [0.00, 1.45, -3.20];
export const LOOP_CAM_FOV = 40;

export const SHOTS: ShotDef[] = [
  { id: 1, a: DEFAULT_BEATS[0].a, b: DEFAULT_BEATS[0].b, light: "day", note: "Hook: Hero wide establishing" },
  { id: 2, a: DEFAULT_BEATS[1].a, b: DEFAULT_BEATS[1].b, light: "day", note: "Setting: Council debate" },
  { id: 3, a: DEFAULT_BEATS[2].a, b: DEFAULT_BEATS[2].b, light: "day", note: "Escalation: Mayor rage gag" },
  { id: 4, a: DEFAULT_BEATS[3].a, b: DEFAULT_BEATS[3].b, light: "day", note: "Crisis: Ultimatum" },
  { id: 5, a: DEFAULT_BEATS[4].a, b: DEFAULT_BEATS[4].b, light: "night", note: "Pivot: 'You see,' Blueprint cutaway" },
  { id: 6, a: DEFAULT_BEATS[5].a, b: DEFAULT_BEATS[5].b, light: "night", note: "Analogy: Keystone compression" },
  { id: 7, a: DEFAULT_BEATS[6].a, b: DEFAULT_BEATS[6].b, light: "golden", note: "Triumph: Wren vindication" },
  { id: 8, a: DEFAULT_BEATS[7].a, b: TOTAL_FRAMES, light: "golden", note: "Loop: Gliding back to Frame 0" },
];

export function solveTakeCamera(f: number): Cam {
  const current = SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[0];
  if (current.id === 1) {
    return fullCam(dolly(LOOP_CAM_POS, LOOP_CAM_LOOK, pushK(f, current.a, 0.0018), { fov: LOOP_CAM_FOV }));
  } else if (current.id === 3) {
    return fullCam(dolly([0.00, 1.55, -0.90], [0.00, 1.48, -2.20], pushK(f, current.a, 0.0028), { fov: 34 }));
  } else if (current.id === 8) {
    const u = Math.min(1.0, Math.max(0.0, (f - current.a) / (TOTAL_FRAMES - current.a)));
    const p0: [number, number, number] = [0.30, 2.00, -0.80];
    const pos: [number, number, number] = [
      p0[0] + (LOOP_CAM_POS[0] - p0[0]) * u,
      p0[1] + (LOOP_CAM_POS[1] - p0[1]) * u,
      p0[2] + (LOOP_CAM_POS[2] - p0[2]) * u,
    ];
    return { pos, look: LOOP_CAM_LOOK, fov: LOOP_CAM_FOV, roll: 0 };
  }
  return fullCam(dolly([0.60, 2.00, -0.70], [0.00, 1.45, -3.00], pushK(f, current.a, 0.002), { fov: 40 }));
}

export const DOF_RULES: DofRule[] = [
  { a: DEFAULT_BEATS[0].a, b: DEFAULT_BEATS[0].b, cInf: 10 },
  { a: DEFAULT_BEATS[1].a, b: DEFAULT_BEATS[1].b, cInf: 8 },
  { a: DEFAULT_BEATS[2].a, b: DEFAULT_BEATS[2].b, cInf: 14 },
  { a: DEFAULT_BEATS[3].a, b: DEFAULT_BEATS[3].b, cInf: 10 },
  { a: DEFAULT_BEATS[4].a, b: DEFAULT_BEATS[4].b, cInf: 12 },
  { a: DEFAULT_BEATS[5].a, b: DEFAULT_BEATS[5].b, cInf: 10 },
  { a: DEFAULT_BEATS[6].a, b: DEFAULT_BEATS[6].b, cInf: 12 },
  { a: DEFAULT_BEATS[7].a, b: TOTAL_FRAMES, cInf: 10 },
];
