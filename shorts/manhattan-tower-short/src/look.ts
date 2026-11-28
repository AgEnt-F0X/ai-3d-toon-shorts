// 3-Act Lighting Overrides for Manhattan Tower Short (src/look.ts)
import { LIGHTS, LightPreset, Mode } from "engine/look/lights";

export const PROJECT_LIGHTS: Record<Mode, LightPreset> = {
  ...LIGHTS,
  day: {
    ...LIGHTS.day,
    lit: [1.58, 1.50, 1.36],
    shade: [0.34, 0.36, 0.46],
    fog: "#c8dcf0",
    sunI: 2.9,
  },
  night: {
    ...LIGHTS.night,
    lit: [0.74, 0.90, 1.38],
    shade: [0.18, 0.22, 0.42],
    charShade: 0.92,
    sunI: 2.4,
  },
  golden: {
    ...LIGHTS.golden,
    lit: [1.56, 0.80, 0.34],
    charTint: [1.0, 0.88, 0.72],
    sunI: 5.3,
  },
};
