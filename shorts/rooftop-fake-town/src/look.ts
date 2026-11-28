// Crisp WWII Daylight + Warm Late-Afternoon Golden Lighting Overrides (src/look.ts)
import { LIGHTS, LightPreset, Mode } from "engine/look/lights";

export const PROJECT_LIGHTS: Record<Mode, LightPreset> = {
  ...LIGHTS,
  day: {
    ...LIGHTS.day,
    lit: [1.58, 1.50, 1.38],
    shade: [0.36, 0.38, 0.48],
    fog: "#cde2f7",
    sunI: 2.9,
    bias: -0.0012,
    normalBias: 0.035,
  },
  golden: {
    ...LIGHTS.golden,
    lit: [1.58, 0.92, 0.48],
    charTint: [1.0, 0.91, 0.78],
    sunI: 4.8,
    bias: -0.0012,
    normalBias: 0.035,
  },
};
