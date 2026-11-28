export const WORLD = {
  FLOOR_Y: 0.0,
  ROAD_Y: 0.02,
  DASH_Y: 0.04,
  FOOT_CLEARANCE: 0.015,
  TOWER_H: 9.6,
  TUNNEL_FLOOR: 3.0,
  TUNNEL_TOP: 4.35,
  TOWER_W: 2.6,
  BRIDGE_PIER_X: 1.85,
} as const;

export const SET_X = {
  PLAZA: 0,
  LOT: 120,
  COUNCIL: 240,
  CUTAWAY: 360,
  SOUNDPROOF: 480,
  ELEVATOR: 600,
  DIRECTORY: 720,
  MIDAIR: 840,
} as const;

export interface SolidBox {
  id: string;
  min: [number, number, number];
  max: [number, number, number];
  blocksCharacters?: boolean;
  blocksCamera?: boolean;
}
