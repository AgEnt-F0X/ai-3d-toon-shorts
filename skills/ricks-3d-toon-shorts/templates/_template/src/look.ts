// 3-Act Lighting Preset Overrides (_template/src/look.ts)
import { LIGHTS, LightPreset, Mode } from "engine/look/lights";

export const CUSTOM_LIGHTING_PRESETS: Record<Mode, LightPreset> = {
  ...LIGHTS,
  // Add any project-specific light or sky adjustments here
};
