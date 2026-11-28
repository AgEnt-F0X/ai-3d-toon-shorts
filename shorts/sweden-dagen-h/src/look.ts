// Lighting Overrides for Sweden Dagen H Short (src/look.ts)
// Maps "night" to atmospheric cool peach-indigo 4:50 AM Scandinavian dawn for Zone 5, keeping day & golden crisp.
import { LIGHTS, LightPreset, Mode } from "engine/look/lights";

export const PROJECT_LIGHTS: Record<Mode, LightPreset> = {
  ...LIGHTS,
  day: {
    ...LIGHTS.day,
    lit: [1.58, 1.50, 1.38],
    shade: [0.35, 0.37, 0.48],
    fog: "#cde2f7",
    sunI: 2.9,
  },
  night: {
    // Cool Blue-Peach 4:50 AM Scandinavian Dawn
    ...LIGHTS.night,
    az: 36,
    el: 22,
    lit: [1.18, 0.96, 1.24],
    shade: [0.26, 0.28, 0.44],
    lift: [0.06, 0.06, 0.12],
    charTint: [0.96, 0.94, 1.02],
    fog: "#6d7fa8",
    fogNear: 24,
    fogFar: 220,
    sky: "#5e74a3",
    ground: "#3b4254",
    sunCol: "#ffd0b0",
    sunI: 2.6,
    hemiI: 0.60,
  },
  golden: {
    ...LIGHTS.golden,
    lit: [1.58, 0.88, 0.44],
    charTint: [1.0, 0.90, 0.76],
    sunI: 5.0,
  },
};
