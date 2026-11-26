// Audio-aligned 8-beat story clock (resynced to data/lines.json after Kaggle delivery).
import { ShotDef, TimelineConfig } from "engine/camera/takes_api";

export const LOOP_CAM_POS: [number, number, number] = [0.00, 1.90, 6.20];
export const LOOP_CAM_LOOK: [number, number, number] = [0.00, 1.55, -1.40];
export const CAMERA_FRAMINGS: [number, number, number][] = [
  [0.00, 1.90, 6.20], [0.00, 2.00, 7.00], [0.00, 1.90, 6.20],
  [0.00, 2.05, 6.80], [0.00, -1.60, 2.20], [0.00, 2.10, 6.80],
  [-0.20, 2.10, 7.00], [0.00, 2.10, 7.00],
];

export const FPS = 30;
export const TOTAL_FRAMES = 1349; // 44.97s @ 30fps (v3 audio-synced)
export const DURATION_SEC = TOTAL_FRAMES / FPS;
export const FLASH_AT = 118;
export const LOOP_XFADE_START = TOTAL_FRAMES - 6;

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 119,  light: "day",    sunAz: 68, sunEl: 46, note: "Hook: 96M black balls poured into LA drinking water" },
  { id: 2, a: 119,  b: 331,  light: "day",    sunAz: 72, sunEl: 48, note: "Chaos: sunny LA street corner + giant ball pit headline" },
  { id: 3, a: 331,  b: 478,  light: "day",    sunAz: 55, sunEl: 40, note: "Mockery: outraged resident in sunlit kitchen" },
  { id: 4, a: 478,  b: 627,  light: "day",    sunAz: 45, sunEl: 38, note: "Misdirect: blazing reservoir shoreline, evaporation crossed out" },
  { id: 5, a: 627,  b: 838,  light: "night",  sunAz: 35, sunEl: 52, note: "Pivot: crystal-clear underwater UV -> bromate cutaway" },
  { id: 6, a: 838,  b: 1037, light: "night",  sunAz: 35, sunEl: 52, note: "Stakes: City Hall blueprint war room, $300M roof" },
  { id: 7, a: 1037, b: 1212, light: "golden", sunAz: 10, sunEl: 10, note: "Genius: Brian White lab + UV shield bounce cross-section" },
  { id: 8, a: 1212, b: 1349, light: "golden", sunAz: 10, sunEl: 10, note: "Loop: golden dam finale, stacked stat pills, whip to Frame 0" },
];

export const TIMELINE: TimelineConfig = {
  total: TOTAL_FRAMES,
  shots: SHOTS,
  flashAt: FLASH_AT,
  xfade: {}, // crisp hard cuts between distinct sets (no ghost double-exposure)
  loopXfadeStart: LOOP_XFADE_START,
};
