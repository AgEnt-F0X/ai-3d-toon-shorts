// 3-Act Lighting Preset Overrides (shorts/dantzig-homework-short/src/look.ts)
import { LIGHTS, LightPreset, Mode } from "engine/look/lights";

export const PROJECT_LIGHTS: Record<Mode, LightPreset> = {
  ...LIGHTS,
  // Slightly warmer sunlit amber for 1939 Berkeley oak interior & crisp golden porch
  day: {
    ...LIGHTS.day,
    lit: [1.60, 1.50, 1.32],
    shade: [0.35, 0.36, 0.46],
    sunI: 3.0,
  },
  night: {
    ...LIGHTS.night,
    lit: [0.65, 0.85, 1.38],
    charShade: 0.90,
  },
  golden: {
    ...LIGHTS.golden,
    lit: [1.58, 0.82, 0.36],
    sunI: 5.4,
  },
};
