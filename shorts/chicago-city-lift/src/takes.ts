// 8 Visually Distinct Camera Takes + Continuous Motion + Tack-Sharp cInf=0 on Shot 5 (src/takes.ts)
import { Cam, fullCam, cameraDrift, mixCam } from "engine/camera/camera";
import { DofRule } from "engine/camera/takes_api";
import { clamp01, smooth } from "engine/core/clock";
import { ZONE_X } from "./constants";
import { SHOTS, TOTAL_FRAMES } from "./story";

export const LOOP_CAM_POS: [number, number, number] = [ZONE_X.Z1_HOTEL - 0.05, 1.55, 3.85];
export const LOOP_CAM_LOOK: [number, number, number] = [ZONE_X.Z1_HOTEL + 0.08, 2.35, -6.40];
export const LOOP_CAM_FOV = 47;

export function camAt(shotId: number, f: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  const u = smooth(clamp01((f - s.a) / Math.max(1, s.b - s.a)));
  let base: Cam;

  if (shotId === 1) {
    const p0 = fullCam({ pos: LOOP_CAM_POS, look: LOOP_CAM_LOOK, fov: LOOP_CAM_FOV });
    const p1 = fullCam({ pos: [ZONE_X.Z1_HOTEL + 0.05, 1.65, 3.45], look: [ZONE_X.Z1_HOTEL + 0.10, 2.95, -6.60], fov: 47 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 2) {
    const p0 = fullCam({ pos: [ZONE_X.Z2_MUD - 0.15, 1.58, 3.25], look: [ZONE_X.Z2_MUD + 0.05, 1.40, -3.50], fov: 46 });
    const p1 = fullCam({ pos: [ZONE_X.Z2_MUD + 0.12, 1.52, 2.85], look: [ZONE_X.Z2_MUD + 0.10, 1.38, -3.50], fov: 45 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 3) {
    const p0 = fullCam({ pos: [ZONE_X.Z3_STUDIO - 0.08, 1.68, 3.45], look: [ZONE_X.Z3_STUDIO + 0.04, 1.38, -3.00], fov: 46 });
    const p1 = fullCam({ pos: [ZONE_X.Z3_STUDIO + 0.02, 1.62, 3.15], look: [ZONE_X.Z3_STUDIO + 0.08, 1.32, -3.00], fov: 46 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 4) {
    // Smooth lateral track underneath cantilevered brick city block & rows of jackscrews
    const p0 = fullCam({ pos: [ZONE_X.Z4_BLOCK - 0.18, 1.48, 4.45], look: [ZONE_X.Z4_BLOCK - 0.05, 1.58, -3.20], fov: 48 });
    const p1 = fullCam({ pos: [ZONE_X.Z4_BLOCK + 0.18, 1.50, 4.25], look: [ZONE_X.Z4_BLOCK + 0.05, 1.62, -3.20], fov: 47 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 5) {
    // Tack-sharp technical cutaway (cInf = 0) panning gently toward height gauge
    const p0 = fullCam({ pos: [ZONE_X.Z5_CUTAWAY - 0.08, 1.68, 4.85], look: [ZONE_X.Z5_CUTAWAY + 0.02, 1.62, -3.20], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z5_CUTAWAY + 0.06, 1.76, 4.55], look: [ZONE_X.Z5_CUTAWAY + 0.06, 1.70, -3.20], fov: 47 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 6) {
    // Cozy dining room push-in framing both tea-sipping guest & sinking buildings outside window
    const p0 = fullCam({ pos: [ZONE_X.Z6_DINING - 0.08, 1.62, 3.65], look: [ZONE_X.Z6_DINING + 0.04, 1.50, -3.00], fov: 46 });
    const p1 = fullCam({ pos: [ZONE_X.Z6_DINING - 0.02, 1.64, 3.35], look: [ZONE_X.Z6_DINING + 0.08, 1.52, -3.00], fov: 46 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 7) {
    // Baffled guest on steep new stairs looking down & up at elevated windows
    const p0 = fullCam({ pos: [ZONE_X.Z7_STAIRS - 0.15, 1.85, 4.45], look: [ZONE_X.Z7_STAIRS + 0.02, 1.95, -3.60], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z7_STAIRS + 0.05, 1.72, 4.85], look: [ZONE_X.Z7_STAIRS + 0.02, 2.15, -3.80], fov: 48 });
    base = mixCam(p0, p1, u);
  } else {
    // Golden-hour avenue crane-up showcasing intact hotel & rolling carriage
    const p0 = fullCam({ pos: [ZONE_X.Z8_FINALE + 0.00, 1.62, 4.95], look: [ZONE_X.Z8_FINALE + 0.04, 1.60, -3.50], fov: 47 });
    const p1 = fullCam({ pos: [ZONE_X.Z8_FINALE + 0.02, 1.88, 5.95], look: [ZONE_X.Z8_FINALE + 0.06, 1.85, -4.20], fov: 48 });
    base = mixCam(p0, p1, smooth(clamp01((f - s.a) / Math.max(1, TOTAL_FRAMES - s.a))));
  }

  return cameraDrift(base, f, 0.00072);
}

export function midCamForShot(shotId: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  return camAt(shotId, Math.round((s.a + s.b) / 2));
}

export const DOF_RULES: DofRule[] = [
  { a: 0,    b: 169,  cInf: 0, focus: () => [ZONE_X.Z1_HOTEL - 0.50, 1.45, -2.55] },
  { a: 169,  b: 344,  cInf: 7, focus: () => [ZONE_X.Z2_MUD - 0.15, 1.40, -2.45] },
  { a: 344,  b: 546,  cInf: 7, focus: () => [ZONE_X.Z3_STUDIO - 0.35, 1.45, -2.60] },
  { a: 546,  b: 694,  cInf: 6, focus: () => [ZONE_X.Z4_BLOCK, 1.45, -2.65] },
  { a: 694,  b: 893,  cInf: 0, focus: () => [ZONE_X.Z5_CUTAWAY, 1.65, -2.90] },
  { a: 893,  b: 1041, cInf: 7, focus: () => [ZONE_X.Z6_DINING - 0.25, 1.45, -2.55] },
  { a: 1041, b: 1181, cInf: 0, focus: () => [ZONE_X.Z7_STAIRS - 0.10, 2.15, -3.20] },
  { a: 1181, b: 1307, cInf: 0, focus: () => [ZONE_X.Z8_FINALE, 1.50, -2.85] },
];
