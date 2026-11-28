// Audio-Aligned 8-Beat Timeline (locked to data/lines.json — 40.83s @ 30fps, 1225 frames)
import { ShotDef, TimelineConfig } from "engine/camera/takes_api";

export const FPS = 30;
export const TOTAL_FRAMES = 1225;
export const DURATION_SEC = TOTAL_FRAMES / FPS;
export const FLASH_AT = 148;
export const STING_FRAME = 509;
export const LOOP_XFADE_START = 1219;

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 148,  light: "day",    sunAz: 68, sunEl: 46, note: "S1: Midtown 59-story stilt tower wind sway" },
  { id: 2, a: 148,  b: 270,  light: "day",    sunAz: 72, sunEl: 48, note: "S2: Corner church beneath mid-wall stilts" },
  { id: 3, a: 270,  b: 464,  light: "day",    sunAz: 62, sunEl: 44, note: "S3: College student 45-degree phone question", allowEdgeEntry: true },
  { id: 4, a: 464,  b: 615,  light: "night",  sunAz: 35, sunEl: 42, note: "S4: Midnight math -> WELDS->BOLTS shock sting" },
  { id: 5, a: 615,  b: 800,  light: "night",  sunAz: 38, sunEl: 54, note: "S5: 3D wind-tunnel cutaway +40% load & shear (cInf=0)" },
  { id: 6, a: 800,  b: 896,  light: "night",  sunAz: 28, sunEl: 38, note: "S6: Stormy Manhattan & Hurricane NYC radar" },
  { id: 7, a: 896,  b: 1073, light: "night",  sunAz: 34, sunEl: 45, note: "S7: Secret night welding shift behind curtains" },
  { id: 8, a: 1073, b: 1225, light: "golden", sunAz: 10, sunEl: 10, note: "S8: Golden hour avenue finale + 17-year secret" },
];

export const TIMELINE: TimelineConfig = {
  total: TOTAL_FRAMES,
  shots: SHOTS,
  flashAt: FLASH_AT,
  xfade: { 2: 4, 4: 6, 5: 4, 6: 4, 7: 4, 8: 6 },
  loopXfadeStart: LOOP_XFADE_START,
};
