import { ShotDef, TimelineConfig } from "engine/camera/takes_api";
export const LOOP_CAM_POS: [number, number, number] = [1.35, 2.00, 6.40];
export const LOOP_CAM_LOOK: [number, number, number] = [0.00, 1.75, -1.90];
export const CAMERA_FRAMINGS: [number, number, number][] = [
  [1.35, 2.00, 6.40], [118.70, 1.95, 7.60], [241.20, 2.05, 5.60],
  [360.95, 2.90, 7.20], [481.25, 4.30, 6.60], [598.90, 1.95, 5.20],
  [718.80, 1.95, 5.60], [838.60, 2.30, 7.20],
];
export const FPS = 30;
export const TOTAL_FRAMES = 1153; // 38.43s @30fps (v3 locked Aiden voice)
export const DURATION_SEC = TOTAL_FRAMES / FPS;
export const LOOP_XFADE_START = TOTAL_FRAMES + 1; // disabled: final frame stays on Shot 8
export const SHOTS: ShotDef[] = [
  { id:1, a:0, b:148, light:"day", sunAz:68, sunEl:46, note:"S1 hero tower plaza reveal" },
  { id:2, a:148, b:301, light:"day", sunAz:68, sunEl:46, note:"S2 1983 land dispute" },
  { id:3, a:301, b:450, light:"golden", sunAz:68, sunEl:46, note:"S3 new shared-space law" },
  { id:4, a:450, b:604, light:"day", sunAz:68, sunEl:46, note:"S4 independent bridge air-gap cutaway" },
  { id:5, a:604, b:747, light:"day", sunAz:68, sunEl:46, note:"S5 soundproof tube vs quiet office" },
  { id:6, a:747, b:858, light:"golden", sunAz:68, sunEl:46, note:"S6 elevator skips 4 to 8" },
  { id:7, a:858, b:986, light:"day", sunAz:68, sunEl:46, note:"S7 highway pays rent" },
  { id:8, a:986, b:1153, light:"golden", sunAz:68, sunEl:46, note:"S8 midair bridge finale" },
];
export const TIMELINE: TimelineConfig = { total:TOTAL_FRAMES, shots:SHOTS, xfade:{}, loopXfadeStart:LOOP_XFADE_START };
