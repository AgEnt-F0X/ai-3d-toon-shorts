// Locked spatial constants for the 8-set LA shade-balls world.
export const WORLD = {
  WATER_Y: 0.0,
  LEDGE_TOP_Y: 0.85,
  FENCE_Z: -1.15,
  TRUCK_Z: -2.90,
  ACTOR_FRONT_Z: 0.45,
  ACTOR_BACK_Z: -0.25,
  SAFE_Z_CLEARANCE: 0.45,
  FOOT_CLEARANCE: 0.015,
} as const;

export const SET_X = {
  RESERVOIR_DAM: 0,
  LA_STREET: 40,
  KITCHEN_SINK: 80,
  SUN_LAKE_WIDE: 120,
  UNDERWATER_LAB: 160,
  CITY_WAR_ROOM: 200,
  BIOLOGIST_LAB: 240,
  UV_SHIELD_VIEW: 280,
} as const;

export const LAYOUT_SAFE = {
  SIGN_MAX_NDC_X: 0.82,
  SIGN_TOP_NDC_Y: 0.86,
  SIGN_BOT_NDC_Y: 0.48,
  HEAD_MAX_NDC_Y: 0.42,
  CAPTION_TOP_NDC_Y: -0.28,
  FOOT_CLEARANCE: 0.015,
  SAFE_Z_CLEARANCE: 0.45,
} as const;

export interface SolidBox {
  id: string;
  min: [number, number, number];
  max: [number, number, number];
  blocksCharacters?: boolean;
  blocksCamera?: boolean;
}
