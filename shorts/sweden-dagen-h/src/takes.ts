// 8 Visually Distinct Camera Takes + Continuous Motion + Tack-Sharp cInf=0 on Shot 2 (src/takes.ts)
import { Cam, fullCam, cameraDrift, mixCam } from "engine/camera/camera";
import { DofRule } from "engine/camera/takes_api";
import { clamp01, smooth } from "engine/core/clock";
import { ZONE_X } from "./constants";
import { SHOTS, TOTAL_FRAMES } from "./story";

export const LOOP_CAM_POS: [number, number, number] = [ZONE_X.Z1_AVENUE + 0.06, 1.58, 4.45];
export const LOOP_CAM_LOOK: [number, number, number] = [ZONE_X.Z1_AVENUE + 0.08, 1.85, -4.50];
export const LOOP_CAM_FOV = 48;

export function camAt(shotId: number, f: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  const u = smooth(clamp01((f - s.a) / Math.max(1, s.b - s.a)));
  let base: Cam;

  if (shotId === 1) {
    const p0 = fullCam({ pos: LOOP_CAM_POS, look: LOOP_CAM_LOOK, fov: LOOP_CAM_FOV });
    const p1 = fullCam({ pos: [ZONE_X.Z1_AVENUE + 0.10, 1.72, 4.10], look: [ZONE_X.Z1_AVENUE + 0.12, 2.02, -4.80], fov: 48 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 2) {
    // Shot 2 (cInf = 0): Crisp 3/4 highway cutaway showing LHD driver, box truck, red sightline, oncoming car
    const p0 = fullCam({ pos: [ZONE_X.Z2_HIGHWAY - 0.08, 1.75, 4.55], look: [ZONE_X.Z2_HIGHWAY, 1.42, -3.50], fov: 46 });
    const p1 = fullCam({ pos: [ZONE_X.Z2_HIGHWAY + 0.04, 1.65, 4.25], look: [ZONE_X.Z2_HIGHWAY + 0.05, 1.40, -3.60], fov: 46 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 3) {
    // Keep 83% NO chart completely unclipped while gliding toward official slamming APPROVED stamp
    const p0 = fullCam({ pos: [ZONE_X.Z3_HALL - 0.08, 1.88, 3.85], look: [ZONE_X.Z3_HALL - 0.02, 1.36, -2.90], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z3_HALL + 0.05, 1.82, 3.55], look: [ZONE_X.Z3_HALL + 0.08, 1.32, -2.90], fov: 46 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 4) {
    const mid = Math.round((s.a + s.b) / 2);
    if (f < mid) {
      const lu = smooth(clamp01((f - s.a) / Math.max(1, mid - s.a)));
      const p0 = fullCam({ pos: [ZONE_X.Z4_PREP - 2.35, 1.58, 3.35], look: [ZONE_X.Z4_PREP - 2.35, 1.42, -2.80], fov: 46 });
      const p1 = fullCam({ pos: [ZONE_X.Z4_PREP - 2.25, 1.55, 3.05], look: [ZONE_X.Z4_PREP - 2.25, 1.42, -2.80], fov: 45 });
      base = mixCam(p0, p1, lu);
    } else {
      const ru = smooth(clamp01((f - mid) / Math.max(1, s.b - mid)));
      const p0 = fullCam({ pos: [ZONE_X.Z4_PREP + 2.15, 1.58, 3.45], look: [ZONE_X.Z4_PREP + 2.15, 1.44, -2.80], fov: 46 });
      const p1 = fullCam({ pos: [ZONE_X.Z4_PREP + 2.25, 1.62, 3.15], look: [ZONE_X.Z4_PREP + 2.25, 1.46, -2.80], fov: 45 });
      base = mixCam(p0, p1, ru);
    }
  } else if (shotId === 5) {
    // 4:50 AM Dawn Freeze: Loudspeaker waves on left + braking wheeled sedans
    const p0 = fullCam({ pos: [ZONE_X.Z5_DAWN - 0.10, 1.72, 4.45], look: [ZONE_X.Z5_DAWN + 0.04, 1.50, -3.50], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z5_DAWN + 0.04, 1.68, 4.10], look: [ZONE_X.Z5_DAWN + 0.08, 1.46, -3.50], fov: 46 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 6) {
    // Wide elevated 3/4 view: sidewalk worker strictly outside right curb + 3 cars crossing left->right
    const p0 = fullCam({ pos: [ZONE_X.Z6_CROSS + 0.22, 2.22, 5.75], look: [ZONE_X.Z6_CROSS + 0.25, 1.52, -3.50], fov: 48 });
    const p1 = fullCam({ pos: [ZONE_X.Z6_CROSS + 0.28, 2.32, 5.45], look: [ZONE_X.Z6_CROSS + 0.28, 1.55, -3.80], fov: 48 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 7) {
    // Pedestrians peeking cleanly from LEFT sidewalk corner while cars glide down RIGHT lane
    const p0 = fullCam({ pos: [ZONE_X.Z7_PEEK - 0.24, 1.65, 5.05], look: [ZONE_X.Z7_PEEK - 0.16, 1.48, -3.20], fov: 48 });
    const p1 = fullCam({ pos: [ZONE_X.Z7_PEEK - 0.16, 1.68, 4.75], look: [ZONE_X.Z7_PEEK - 0.08, 1.50, -3.50], fov: 48 });
    base = mixCam(p0, p1, u);
  } else {
    // Sunlit finale: 15 KM/H readout above captions + slow sedan in left-center + sidewalk pedestrian right
    const p0 = fullCam({ pos: [ZONE_X.Z8_FINALE + 0.15, 1.65, 4.95], look: [ZONE_X.Z8_FINALE + 0.15, 1.52, -3.20], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z8_FINALE + 0.18, 1.85, 5.65], look: [ZONE_X.Z8_FINALE + 0.18, 1.78, -5.20], fov: 48 });
    base = mixCam(p0, p1, smooth(clamp01((f - s.a) / Math.max(1, TOTAL_FRAMES - s.a))));
  }

  return cameraDrift(base, f, s.a, 0.012);
}

export function midCamForShot(shotId: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  return camAt(shotId, Math.round((s.a + s.b) / 2));
}

export const DOF_RULES: DofRule[] = [
  { a: 0,   b: 135, cInf: 0, focus: () => [ZONE_X.Z1_AVENUE + 1.15, 1.45, -2.65] },
  { a: 135, b: 308, cInf: 0, focus: () => [ZONE_X.Z2_HIGHWAY, 1.35, -3.10] },
  { a: 308, b: 429, cInf: 7, focus: () => [ZONE_X.Z3_HALL + 0.45, 1.45, -2.55] },
  { a: 429, b: 590, cInf: 7, focus: () => [ZONE_X.Z4_PREP - 2.00, 1.45, -2.60] },
  { a: 590, b: 693, cInf: 7, focus: () => [ZONE_X.Z5_DAWN + 0.35, 1.45, -2.55] },
  { a: 693, b: 859, cInf: 6, focus: () => [ZONE_X.Z6_CROSS + 0.85, 1.45, -2.80] },
  { a: 859, b: 933, cInf: 6, focus: () => [ZONE_X.Z7_PEEK - 0.80, 1.45, -2.75] },
  { a: 933, b: 1066, cInf: 0, focus: () => [ZONE_X.Z8_FINALE + 0.15, 1.50, -2.95] },
];
