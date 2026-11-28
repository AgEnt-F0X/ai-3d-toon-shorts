// Lighting Overrides for Chicago City Lift Short (src/look.ts)
// Maps "night" to gloomy 1854 overcast storm slate-blue for Zone 2 Mud Crisis, keeping bright day & golden presets crisp.
import { LIGHTS, LightPreset, Mode } from "engine/look/lights";

export const PROJECT_LIGHTS: Record<Mode, LightPreset> = {
  ...LIGHTS,
  day: {
    ...LIGHTS.day,
    lit: [1.58, 1.50, 1.36],
    shade: [0.36, 0.37, 0.46],
    fog: "#cde0f5",
    sunI: 2.9,
  },
  night: {
    // 1854 Overcast Swampy Storm Sky (gloomy slate-gray-blue)
    ...LIGHTS.night,
    az: 54,
    el: 38,
    lit: [0.92, 0.98, 1.12],
    shade: [0.28, 0.31, 0.42],
    lift: [0.06, 0.07, 0.11],
    charTint: [0.92, 0.94, 0.98],
    fog: "#6b7c93",
    fogNear: 20,
    fogFar: 180,
    sky: "#5e708a",
    ground: "#4d3c2d",
    sunCol: "#cbd5e1",
    sunI: 1.9,
    hemiI: 0.65,
  },
  golden: {
    ...LIGHTS.golden,
    lit: [1.56, 0.86, 0.42],
    charTint: [1.0, 0.90, 0.76],
    sunI: 5.0,
  },
};
