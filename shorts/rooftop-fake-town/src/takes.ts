// 8 Varied Camera Angles (3/4 rooftop corners, enclosed hangar, high-to-low spy drop, cInf=0 cutaway) (src/takes.ts)
import { Cam, fullCam, cameraDrift, mixCam } from "engine/camera/camera";
import { DofRule } from "engine/camera/takes_api";
import { clamp01, smooth } from "engine/core/clock";
import { ZONE_X } from "./constants";
import { SHOTS, TOTAL_FRAMES } from "./story";

export const LOOP_CAM_POS: [number, number, number] = [ZONE_X.Z1_ROOF_REVEAL - 1.15, 2.35, 5.15];
export const LOOP_CAM_LOOK: [number, number, number] = [ZONE_X.Z1_ROOF_REVEAL + 0.15, 1.25, -3.35];
export const LOOP_CAM_FOV = 48;

export function camAt(shotId: number, f: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  const u = smooth(clamp01((f - s.a) / Math.max(1, s.b - s.a)));
  let base: Cam;

  if (shotId === 1) {
    // S1: 3/4 oblique rooftop corner crane overlooking right factory parapet & drop-off
    const p0 = fullCam({ pos: LOOP_CAM_POS, look: LOOP_CAM_LOOK, fov: LOOP_CAM_FOV });
    const p1 = fullCam({ pos: [ZONE_X.Z1_ROOF_REVEAL - 0.65, 1.68, 4.45], look: [ZONE_X.Z1_ROOF_REVEAL + 0.18, 1.22, -3.20], fov: 47 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 2) {
    // S2: Inside dark-steel WWII airplane hangar looking squarely into illuminated assembly floor
    const p0 = fullCam({ pos: [ZONE_X.Z2_HANGAR - 0.15, 1.75, 4.65], look: [ZONE_X.Z2_HANGAR, 1.48, -3.80], fov: 49 });
    const p1 = fullCam({ pos: [ZONE_X.Z2_HANGAR + 0.12, 1.65, 4.25], look: [ZONE_X.Z2_HANGAR, 1.45, -3.80], fov: 48 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 3) {
    // S3: Oblique movie-set corner looking across left rooftop parapet toward flip-up house on right lawn
    const p0 = fullCam({ pos: [ZONE_X.Z3_HOLLYWOOD_SET - 1.10, 1.72, 4.70], look: [ZONE_X.Z3_HOLLYWOOD_SET + 0.15, 1.38, -3.25], fov: 48 });
    const p1 = fullCam({ pos: [ZONE_X.Z3_HOLLYWOOD_SET - 0.70, 1.62, 4.30], look: [ZONE_X.Z3_HOLLYWOOD_SET + 0.20, 1.40, -3.30], fov: 47 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 4) {
    // S4: Wide-balanced scale showcase framing <6 FT house + feathered tree + waist-high hydrant
    const p0 = fullCam({ pos: [ZONE_X.Z4_MINI_PROPS - 0.05, 1.65, 5.10], look: [ZONE_X.Z4_MINI_PROPS, 1.38, -3.00], fov: 48 });
    const p1 = fullCam({ pos: [ZONE_X.Z4_MINI_PROPS + 0.10, 1.58, 4.75], look: [ZONE_X.Z4_MINI_PROPS + 0.05, 1.36, -3.00], fov: 47 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 5) {
    // S5 (cInf = 0): Tack-sharp two-world vertical cutaway (suburb above, plane moving cleanly behind workers below)
    const p0 = fullCam({ pos: [ZONE_X.Z5_CUTAWAY - 0.05, 1.85, 6.25], look: [ZONE_X.Z5_CUTAWAY, 1.75, -3.00], fov: 48 });
    const p1 = fullCam({ pos: [ZONE_X.Z5_CUTAWAY + 0.06, 1.88, 5.95], look: [ZONE_X.Z5_CUTAWAY, 1.78, -3.00], fov: 48 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 6) {
    // S6: Elevated spy-plane angle dropping toward mini rooftop street as workers stroll on break
    const p0 = fullCam({ pos: [ZONE_X.Z6_GIANT_NEIGHBORS + 0.35, 2.85, 5.35], look: [ZONE_X.Z6_GIANT_NEIGHBORS, 1.25, -3.30], fov: 49 });
    const p1 = fullCam({ pos: [ZONE_X.Z6_GIANT_NEIGHBORS + 0.08, 1.56, 4.25], look: [ZONE_X.Z6_GIANT_NEIGHBORS, 1.26, -3.30], fov: 48 });
    base = mixCam(p0, p1, u);
  } else if (shotId === 7) {
    // S7: 3/4 angled rooftop corner framing wide workers + right sidewalk curb SYNTHETIC ST / BURLAP BLVD sign
    const p0 = fullCam({ pos: [ZONE_X.Z7_SYNTHETIC_ST - 0.85, 1.74, 5.15], look: [ZONE_X.Z7_SYNTHETIC_ST + 0.15, 1.42, -3.40], fov: 49 });
    const p1 = fullCam({ pos: [ZONE_X.Z7_SYNTHETIC_ST - 0.55, 1.68, 4.80], look: [ZONE_X.Z7_SYNTHETIC_ST + 0.18, 1.45, -3.40], fov: 48 });
    base = mixCam(p0, p1, u);
  } else {
    // S8: Clean 3-band golden rooftop finale (badge top 14%, seated scout plane 26-36%, rooftop overlook below)
    const p0 = fullCam({ pos: [ZONE_X.Z8_SECRET_FINALE, 1.65, 5.45], look: [ZONE_X.Z8_SECRET_FINALE, 1.68, -3.50], fov: 49 });
    const p1 = fullCam({ pos: [ZONE_X.Z8_SECRET_FINALE + 0.04, 1.98, 5.85], look: [ZONE_X.Z8_SECRET_FINALE + 0.04, 1.90, -4.10], fov: 50 });
    base = mixCam(p0, p1, smooth(clamp01((f - s.a) / Math.max(1, TOTAL_FRAMES - s.a))));
  }

  return cameraDrift(base, f, s.a, 0.012);
}

export function midCamForShot(shotId: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  return camAt(shotId, Math.round((s.a + s.b) / 2));
}

export const DOF_RULES: DofRule[] = [
  { a: 0,   b: 146, cInf: 0, focus: () => [ZONE_X.Z1_ROOF_REVEAL, 1.35, -3.00] },
  { a: 146, b: 278, cInf: 6, focus: () => [ZONE_X.Z2_HANGAR, 1.45, -3.40] },
  { a: 278, b: 393, cInf: 6, focus: () => [ZONE_X.Z3_HOLLYWOOD_SET, 1.45, -3.00] },
  { a: 393, b: 533, cInf: 6, focus: () => [ZONE_X.Z4_MINI_PROPS, 1.40, -2.95] },
  { a: 533, b: 710, cInf: 0, focus: () => [ZONE_X.Z5_CUTAWAY, 1.75, -3.00] },
  { a: 710, b: 854, cInf: 6, focus: () => [ZONE_X.Z6_GIANT_NEIGHBORS, 1.35, -3.30] },
  { a: 854, b: 946, cInf: 6, focus: () => [ZONE_X.Z7_SYNTHETIC_ST, 1.45, -3.50] },
  { a: 946, b: 1097, cInf: 0, focus: () => [ZONE_X.Z8_SECRET_FINALE, 1.65, -3.40] },
];
