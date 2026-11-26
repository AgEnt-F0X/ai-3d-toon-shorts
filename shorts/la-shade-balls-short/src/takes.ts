// 8 shots teleported across 8 distinct sets; crisp hard cuts, no scene crossfades.
import { Cam, dolly, pushK, fullCam, cameraDrift, mixCam } from "engine/camera/camera";
import { DofRule } from "engine/camera/takes_api";
import { SHOTS, TOTAL_FRAMES } from "./story";
import { SET_X } from "./constants";
import { clamp01, smooth } from "engine/core/clock";

export const LOOP_CAM_POS: [number, number, number] = [SET_X.RESERVOIR_DAM + 1.35, 2.05, 6.60];
export const LOOP_CAM_LOOK: [number, number, number] = [SET_X.RESERVOIR_DAM + 0.00, 1.45, -1.40];
export const LOOP_CAM_FOV = 40;

const P = (set: number, x: number, y: number, z: number): [number, number, number] => [set + x, y, z];
const L = (set: number, x: number, y: number, z: number): [number, number, number] => [set + x, y, z];

export function camAt(shotId: number, f: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  let base: Cam;
  switch (shotId) {
    case 1:
      base = fullCam(dolly(LOOP_CAM_POS, LOOP_CAM_LOOK, pushK(f, s.a, 0.0004), { fov: LOOP_CAM_FOV }));
      break;
    case 2:
      base = fullCam(dolly(P(SET_X.LA_STREET, -1.35, 2.10, 6.30), L(SET_X.LA_STREET, 0, 1.45, -1.10),
        pushK(f, s.a, 0.0005), { fov: 40 }));
      break;
    case 3:
      base = fullCam(dolly(P(SET_X.KITCHEN_SINK, 1.15, 2.00, 5.60), L(SET_X.KITCHEN_SINK, -0.2, 1.45, -1.30),
        pushK(f, s.a, 0.0004), { fov: 40 }));
      break;
    case 4: {
      const u = smooth(clamp01((f - s.a) / Math.max(1, s.b - s.a)));
      base = mixCam(
        fullCam({ pos: P(SET_X.SUN_LAKE_WIDE, 1.60, 2.30, 6.80), look: L(SET_X.SUN_LAKE_WIDE, 0, 1.45, -2.10), fov: 42 }),
        fullCam({ pos: P(SET_X.SUN_LAKE_WIDE, 0.40, 1.90, 5.60), look: L(SET_X.SUN_LAKE_WIDE, 0, 0.95, -2.60), fov: 42 }), u);
      break;
    }
    case 5:
      base = fullCam(dolly(P(SET_X.UNDERWATER_LAB, 0.90, -1.30, 3.00), L(SET_X.UNDERWATER_LAB, 0, -1.25, -3.20),
        pushK(f, s.a, 0.0005), { fov: 44 }));
      break;
    case 6: {
      const u = smooth(clamp01((f - s.a) / Math.max(1, s.b - s.a)));
      base = mixCam(
        fullCam({ pos: P(SET_X.CITY_WAR_ROOM, -0.80, 2.10, 5.90), look: L(SET_X.CITY_WAR_ROOM, 0.40, 1.35, -0.60), fov: 42 }),
        fullCam({ pos: P(SET_X.CITY_WAR_ROOM, -0.30, 1.95, 5.20), look: L(SET_X.CITY_WAR_ROOM, 0.40, 1.25, -0.60), fov: 42 }), u);
      break;
    }
    case 7: {
      const split = s.a + (s.b - s.a) * 0.45;
      if (f < split) {
        base = fullCam(dolly(P(SET_X.BIOLOGIST_LAB, -1.10, 2.05, 5.40), L(SET_X.BIOLOGIST_LAB, -0.2, 1.45, -1.20),
          pushK(f, s.a, 0.0004), { fov: 40 }));
      } else {
        base = fullCam(dolly(P(SET_X.UV_SHIELD_VIEW, 1.25, 2.15, 5.80), L(SET_X.UV_SHIELD_VIEW, 0, 1.20, -2.10),
          pushK(f, Math.round(split), 0.0005), { fov: 42 }));
      }
      break;
    }
    default: {
      const u = smooth(clamp01((f - s.a) / Math.max(1, TOTAL_FRAMES - s.a)));
      base = mixCam(
        fullCam({ pos: P(SET_X.RESERVOIR_DAM, -1.45, 2.15, 6.90), look: L(SET_X.RESERVOIR_DAM, 0, 1.50, -1.60), fov: 40 }),
        fullCam({ pos: P(SET_X.RESERVOIR_DAM, -0.80, 2.35, 7.40), look: L(SET_X.RESERVOIR_DAM, 0, 1.55, -1.80), fov: 40 }), u);
      break;
    }
  }
  return cameraDrift(base, f, f, 0.006);
}

export function midCamForShot(shotId: number): Cam {
  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  return camAt(shotId, Math.round((s.a + s.b) / 2));
}

export const DOF_RULES: DofRule[] = SHOTS.map((s) => ({ a: s.a, b: s.b, cInf: 0, // v3: all science cutaways razor-sharp
  focus: () => [0, 1.40, -1.60] as [number, number, number] }));
