// 8-Beat Timeline for Chicago City Lift Short (will sync exact frames from Kaggle lines.json)
import { ShotDef, TimelineConfig } from "engine/camera/takes_api";

export const FPS = 30;
export const TOTAL_FRAMES = 1307;
export const DURATION_SEC = TOTAL_FRAMES / FPS;
export const FLASH_AT = 169;
export const LOOP_XFADE_START = 1301;

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 169,  light: "day",    sunAz: 66, sunEl: 46, note: "S1: 6-story brick hotel rising 6 feet on jackscrews" },
  { id: 2, a: 169,  b: 344,  light: "night",  sunAz: 54, sunEl: 38, note: "S2: 1854 swampy mud street + NO BOTTOM HERE sign" },
  { id: 3, a: 344,  b: 546,  light: "golden", sunAz: 45, sunEl: 36, note: "S3: Chief engineer drafting studio + animated 3D street model" },
  { id: 4, a: 546,  b: 694,  light: "day",    sunAz: 68, sunEl: 44, note: "S4: Under the 35,000-ton city block + 6,000 jackscrews" },
  { id: 5, a: 694,  b: 893,  light: "day",    sunAz: 64, sunEl: 52, note: "S5: Whistle-sync jackscrew cutaway + height gauge (cInf=0)" },
  { id: 6, a: 893,  b: 1041, light: "golden", sunAz: 38, sunEl: 30, note: "S6: Hotel dining room tea + sinking street outside window" },
  { id: 7, a: 1041, b: 1181, light: "day",    sunAz: 68, sunEl: 46, note: "S7: Baffled guest checkout at steep new front steps" },
  { id: 8, a: 1181, b: 1307, light: "golden", sunAz: 10, sunEl: 10, note: "S8: Elevated Chicago boulevard finale + rolling carriage" },
];

export const TIMELINE: TimelineConfig = {
  total: TOTAL_FRAMES,
  shots: SHOTS,
  flashAt: FLASH_AT,
  xfade: { 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 6 },
  loopXfadeStart: LOOP_XFADE_START,
};
