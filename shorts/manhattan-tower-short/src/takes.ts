// 8 Visually Distinct Camera Takes + Zero Static Holds + Tack-Sharp cInf=0 on Shot 5 (src/takes.ts)
import { Cam, dolly, pushK, fullCam, cameraDrift, mixCam } from "engine/camera/camera";
import { DofRule } from "engine/camera/takes_api";
import { clamp01, smooth } from "engine/core/clock";
import { ZONE_X } from "./constants";
import { SHOTS, STING_FRAME, TOTAL_FRAMES } from "./story";

export const LOOP_CAM_POS: [number, number, number] = [ZONE_X.Z1_PLAZA - 0.05, 1.55, 3.65];
export const LOOP_CAM_LOOK: [number, number, number] = [ZONE_X.Z1_PLAZA + 0.10, 2.75, -6.80];
export const LOOP_CAM_FOV = 47;

export function camAt(shotId: number, f: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  const u = smooth(clamp01((f - s.a) / Math.max(1, s.b - s.a)));
  let base: Cam;

  if (shotId === 1) {
    const p0 = fullCam({ pos: LOOP_CAM_POS, look: LOOP_CAM_LOOK, fov: LOOP_CAM_FOV });
    const p1 = fullCam({ pos: [ZONE_X.Z1_PLAZA + 0.00, 1.72, 3.25], look: [ZONE_X.Z1_PLAZA + 0.12, 3.35, -7.20], fov: 47 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 2) {
    const p0 = fullCam({ pos: [ZONE_X.Z2_CHURCH - 0.05, 1.80, 3.35], look: [ZONE_X.Z2_CHURCH, 1.70, -5.80], fov: 45 });
    const p1 = fullCam({ pos: [ZONE_X.Z2_CHURCH + 0.15, 1.85, 2.75], look: [ZONE_X.Z2_CHURCH + 0.05, 1.80, -6.20], fov: 44 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 3) {
    // Hard cut at mid between Student (left bay) & Architect (right bay) so zero off-screen edge clip
    const mid = Math.round((s.a + s.b) / 2);
    if (f < mid) {
      const lu = smooth(clamp01((f - s.a) / Math.max(1, mid - s.a)));
      const p0 = fullCam({ pos: [ZONE_X.Z3_OFFICE - 2.35, 1.58, 2.15], look: [ZONE_X.Z3_OFFICE - 2.35, 1.45, -3.20], fov: 44 });
      const p1 = fullCam({ pos: [ZONE_X.Z3_OFFICE - 2.35, 1.62, 1.75], look: [ZONE_X.Z3_OFFICE - 2.35, 1.50, -3.20], fov: 43 });
      base = mixCam(p0, p1, lu);
    } else {
      const ru = smooth(clamp01((f - mid) / Math.max(1, s.b - mid)));
      const p0 = fullCam({ pos: [ZONE_X.Z3_OFFICE + 2.05, 1.58, 2.15], look: [ZONE_X.Z3_OFFICE + 2.05, 1.38, -3.00], fov: 44 });
      const p1 = fullCam({ pos: [ZONE_X.Z3_OFFICE + 2.05, 1.55, 1.75], look: [ZONE_X.Z3_OFFICE + 2.05, 1.38, -3.00], fov: 43 });
      base = mixCam(p0, p1, ru);
    }
  } else if (shotId === 4) {
    const stingPush = smooth(clamp01((f - STING_FRAME) / 10));
    base = fullCam(dolly(
      [ZONE_X.Z4_DRAFTING + 0.14, 1.58 - 0.04 * stingPush, 3.85 - 0.24 * stingPush],
      [ZONE_X.Z4_DRAFTING + 0.14, 1.46, -2.95],
      pushK(f, s.a, 0.00030),
      { fov: 48 - 2 * stingPush }
    ));
  } else if (shotId === 5) {
    const angle = -0.32 + u * 0.64;
    const rad = 8.1;
    base = fullCam({
      pos: [ZONE_X.Z5_CUTAWAY + Math.sin(angle) * rad, 2.85 + 0.25 * u, -4.4 + Math.cos(angle) * rad],
      look: [ZONE_X.Z5_CUTAWAY, 2.02, -4.4],
      fov: 47,
    });
  } else if (shotId === 6) {
    const p0 = fullCam({ pos: [ZONE_X.Z6_STORM - 0.12, 1.65, 5.05], look: [ZONE_X.Z6_STORM - 0.05, 1.48, -3.5], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z6_STORM - 0.08, 1.70, 4.65], look: [ZONE_X.Z6_STORM - 0.02, 1.54, -3.4], fov: 46 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 7) {
    const p0 = fullCam({ pos: [ZONE_X.Z7_WELDING + 0.00, 1.65, 5.45], look: [ZONE_X.Z7_WELDING + 0.00, 1.52, -3.2], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z7_WELDING + 0.02, 1.72, 5.05], look: [ZONE_X.Z7_WELDING + 0.02, 1.56, -3.2], fov: 46 });
    base = mixCam(p0, p1, u);
  } else {
    const p0 = fullCam({ pos: [ZONE_X.Z8_FINALE + 0.02, 1.68, 5.45], look: [ZONE_X.Z8_FINALE + 0.02, 1.52, -3.2], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z8_FINALE + 0.02, 1.88, 6.15], look: [ZONE_X.Z8_FINALE + 0.04, 1.65, -6.5], fov: 48 });
    base = mixCam(p0, p1, smooth(clamp01((f - s.a) / Math.max(1, TOTAL_FRAMES - s.a))));
  }

  return cameraDrift(base, f, 0.00072);
}

export function midCamForShot(shotId: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  return camAt(shotId, Math.round((s.a + s.b) / 2));
}

export const DOF_RULES: DofRule[] = [
  { a: 0,    b: 148,  cInf: 0, focus: () => [ZONE_X.Z1_PLAZA - 0.58, 1.45, -2.65] },
  { a: 148,  b: 270,  cInf: 7, focus: () => [ZONE_X.Z2_CHURCH + 0.68, 1.45, -2.85] },
  { a: 270,  b: 464,  cInf: 8, focus: () => [ZONE_X.Z3_OFFICE - 1.00, 1.45, -2.45] },
  { a: 464,  b: 615,  cInf: 9, focus: () => [ZONE_X.Z4_DRAFTING - 0.38, 1.45, -2.65] },
  { a: 615,  b: 800,  cInf: 0, focus: () => [ZONE_X.Z5_CUTAWAY, 1.95, -4.40] },
  { a: 800,  b: 896,  cInf: 6, focus: () => [ZONE_X.Z6_STORM + 0.25, 1.45, -3.25] },
  { a: 896,  b: 1073, cInf: 7, focus: () => [ZONE_X.Z7_WELDING, 1.45, -2.75] },
  { a: 1073, b: 1225, cInf: 0, focus: () => [ZONE_X.Z8_FINALE + 0.15, 1.45, -2.65] },
];
