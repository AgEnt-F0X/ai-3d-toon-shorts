// Tightened v2 Timeline (~33s, CRISP 1-FRAME HARD CUTS — ZERO cross-dissolve ghosting!)
import { ShotDef, TimelineConfig } from "engine/camera/takes_api";

export const FPS = 30;
export const TOTAL_FRAMES = 1066;
export const DURATION_SEC = TOTAL_FRAMES / FPS;
export const LOOP_XFADE_START = TOTAL_FRAMES - 1;

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 135, light: "day",    sunAz: 66, sunEl: 46, note: "S1: Open-horizon Stockholm avenue + analog 4:50 clock arch" },
  { id: 2, a: 135, b: 308, light: "day",    sunAz: 62, sunEl: 48, note: "S2: Blind-pass highway cutaway (cInf=0, seated LHD driver + red sightline)" },
  { id: 3, a: 308, b: 429, light: "golden", sunAz: 45, sunEl: 36, note: "S3: 83% NO ballot box + physical stamp slam revealing APPROVED" },
  { id: 4, a: 429, b: 590, light: "day",    sunAz: 68, sunEl: 46, note: "S4: Checkered kitchen radio & milk bottle -> black bag sign wrap" },
  { id: 5, a: 590, b: 693, light: "night",  sunAz: 36, sunEl: 22, note: "S5: 4:50 AM dawn loudspeaker waves + brake nose-dip" },
  { id: 6, a: 693, b: 859, light: "day",    sunAz: 68, sunEl: 48, note: "S6: Sidewalk worker rips bag + cars cross to right lane safely" },
  { id: 7, a: 859, b: 933, light: "day",    sunAz: 64, sunEl: 46, note: "S7: Sidewalk corner pedestrians peek -> zero chaos" },
  { id: 8, a: 933, b: 1066, light: "golden", sunAz: 10, sunEl: 10, note: "S8: Terrified 15 KM/H crawl overtaken by sidewalk pedestrian" },
];

// Hard cuts only between shots (empty xfade removes double-exposure ghosting!)
export const TIMELINE: TimelineConfig = {
  total: TOTAL_FRAMES,
  shots: SHOTS,
  xfade: {},
  loopXfadeStart: LOOP_XFADE_START,
};
