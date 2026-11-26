// Audio-Aligned 8-Beat Timeline (synced to data/lines.json from Kaggle Qwen3-TTS)
import { ShotDef, TimelineConfig } from "engine/camera/takes_api";

export const FPS = 30;
export const TOTAL_FRAMES = 1072; // 35.7333s @ 30fps (v3 brisk head + preserved v2 tail)
export const DURATION_SEC = TOTAL_FRAMES / FPS;
export const FLASH_AT = 102; // 4-frame crisp white flash after Hook
export const LOOP_XFADE_START = 1066; // 6-frame cut; alpha resolves to 1 by frame N-1

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 103,  light: "day",    sunAz: 68, sunEl: 46, note: "Hook: Late arrival & two chalkboard equations", allowEdgeEntry: true },
  { id: 2, a: 103,  b: 258,  light: "day",    sunAz: 72, sunEl: 48, note: "Setting: 1939 UC Berkeley back row scribbling" },
  { id: 3, a: 258,  b: 424,  light: "day",    sunAz: 55, sunEl: 40, note: "Struggle: Days of work & Neyman's paper tower" },
  { id: 4, a: 424,  b: 538,  light: "day",    sunAz: 45, sunEl: 38, note: "Wait: Paper pile & Sunday 8:00 a.m. alarm" },
  { id: 5, a: 538,  b: 685,  light: "day",    sunAz: 30, sunEl: 34, note: "Bang: Neyman at Sunday front door with paper" },
  { id: 6, a: 685,  b: 840,  light: "night",  sunAz: 35, sunEl: 52, note: "Pivot: 'You see,' glowing 3D math blueprint" },
  { id: 7, a: 840,  b: 994,  light: "golden", sunAz: 10, sunEl: 10, note: "Payoff: Golden sunrise Ph.D. thesis reveal" },
  { id: 8, a: 994,  b: 1072, light: "golden", sunAz: 10, sunEl: 10, note: "Loop: Whip crane back into Frame 0 chalkboard" },
];

export const TIMELINE: TimelineConfig = {
  total: TOTAL_FRAMES,
  shots: SHOTS,
  flashAt: FLASH_AT,
  xfade: { 3: 6, 5: 6, 6: 6, 7: 6 },
  loopXfadeStart: LOOP_XFADE_START,
};
