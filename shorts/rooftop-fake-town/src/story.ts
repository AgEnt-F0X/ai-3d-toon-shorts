// 8-Shot Hard-Cut Timeline (35.02 s, strictly <= 40.0 s) — Rooftop Fake Town (1942) (src/story.ts)
import { ShotDef, TimelineConfig } from "engine/camera/takes_api";

export const FPS = 30;
export const TOTAL_FRAMES = 1097;
export const DURATION_SEC = TOTAL_FRAMES / FPS;
export const LOOP_XFADE_START = TOTAL_FRAMES - 1;

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 146, light: "day",    sunAz: 52, sunEl: 56, note: "S1: 3/4 rooftop reveal + factory parapet drop" },
  { id: 2, a: 146, b: 278, light: "day",    sunAz: 58, sunEl: 54, note: "S2: Enclosed steel hangar assembly line (strict foreground Z-lane)" },
  { id: 3, a: 278, b: 393, light: "golden", sunAz: 50, sunEl: 46, note: "S3: Oblique movie-set corner + flip-up cottage on right lawn" },
  { id: 4, a: 393, b: 533, light: "day",    sunAz: 56, sunEl: 56, note: "S4: <6 FT clear marker + feathered tree + waist-high steaming hydrant" },
  { id: 5, a: 533, b: 710, light: "day",    sunAz: 54, sunEl: 55, note: "S5: Two-world cutaway (cInf=0, rear track plane + foreground workers)" },
  { id: 6, a: 710, b: 854, light: "day",    sunAz: 56, sunEl: 56, note: "S6: Spy-plane drop-in on workers walking mini streets on break" },
  { id: 7, a: 854, b: 946, light: "golden", sunAz: 52, sunEl: 50, note: "S7: Curb Synthetic St & Burlap Blvd corner + separated workers" },
  { id: 8, a: 946, b: 1097, light: "golden", sunAz: 22, sunEl: 24, note: "S8: Seated cockpit scout plane + rooftop shh! 3-year secret" },
];

export const TIMELINE: TimelineConfig = {
  total: TOTAL_FRAMES,
  shots: SHOTS,
  xfade: {},
  loopXfadeStart: LOOP_XFADE_START,
};
