// 8 Visually Distinct Camera Takes + Continuous Drift + Loop Seal (src/takes.ts)
import { Cam, dolly, pushK, fullCam, cameraDrift, mixCam } from "engine/camera/camera";
import { DofRule } from "engine/camera/takes_api";
import { SHOTS, TOTAL_FRAMES } from "./timeline";
import { clamp01, smooth } from "engine/core/clock";

export const LOOP_CAM_POS: [number, number, number] = [0.00, 1.85, 0.90];
export const LOOP_CAM_LOOK: [number, number, number] = [0.00, 1.32, -4.20];
export const LOOP_CAM_FOV = 42;

export function camAt(shotId: number, f: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  let base: Cam;

  if (shotId === 1) {
    base = fullCam(dolly(LOOP_CAM_POS, LOOP_CAM_LOOK, pushK(f, s.a, 0.00099), { fov: LOOP_CAM_FOV }));
  } else if (shotId === 2) {
    base = fullCam(dolly([0.00, 1.75, 4.25], [0.00, 1.25, -1.65], pushK(f, s.a, 0.00044), { fov: 44 }));
  } else if (shotId === 3) {
    base = fullCam(dolly([19.85, 1.80, 4.65], [19.95, 1.25, -1.80], pushK(f, s.a, 0.000385), { fov: 44 }));
  } else if (shotId === 4) {
    const u = smooth(clamp01((f - s.a) / (s.b - s.a)));
    const pStart = fullCam({ pos: [19.65, 1.65, 2.35], look: [19.65, 1.20, -1.10], fov: 42 });
    const pEnd = fullCam({ pos: [19.72, 1.58, 1.85], look: [19.70, 1.18, -1.15], fov: 40 });
    base = mixCam(pStart, pEnd, u);
  } else if (shotId === 5) {
    base = fullCam(dolly([-19.90, 1.75, 4.25], [-19.90, 1.22, -1.95], pushK(f, s.a, 0.00033), { fov: 44 }));
  } else if (shotId === 6) {
    base = fullCam(dolly([0.00, 1.85, 2.15], [0.00, 1.45, -3.40], pushK(f, s.a, 0.00055), { fov: 42 }));
  } else if (shotId === 7) {
    base = fullCam(dolly([-19.85, 1.75, 4.75], [-19.85, 1.22, -1.75], pushK(f, s.a, 0.000275), { fov: 44 }));
  } else {
    // Shot 8: calm crane + gentle zoom; 6-frame loop cut blends into Frame 0.
    const u = smooth(clamp01((f - s.a) / Math.max(1, TOTAL_FRAMES - s.a)));
    const pStart = fullCam({ pos: [-19.85, 1.75, 4.55], look: [-19.85, 1.22, -1.75], fov: 44 });
    const pEnd = fullCam({ pos: [-19.85, 2.05, 4.85], look: [-19.85, 1.30, -1.75], fov: 42 });
    base = mixCam(pStart, pEnd, u);
  }

  return cameraDrift(base, f, 0.00066);
}

export function midCamForShot(shotId: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  return camAt(shotId, Math.round((s.a + s.b) / 2));
}

export const DOF_RULES: DofRule[] = [
  { a: 0,    b: 103,  cInf: 0,  focus: () => [0.00, 1.65, -3.50] },
  { a: 103,  b: 258,  cInf: 10, focus: () => [0.00, 1.45, -1.55] },
  { a: 258,  b: 424,  cInf: 11, focus: () => [19.85, 1.45, -1.50] },
  { a: 424,  b: 538,  cInf: 13, focus: () => [19.65, 1.40, -1.10] },
  { a: 538,  b: 685,  cInf: 11, focus: () => [-19.85, 1.45, -1.90] },
  { a: 685,  b: 840,  cInf: 10, focus: () => [0.00, 1.75, -3.40] },
  { a: 840,  b: 994,  cInf: 12, focus: () => [-19.85, 1.45, -1.75] },
  { a: 994,  b: 1072, cInf: 0,  focus: () => [-19.85, 1.55, -1.75] },
];
