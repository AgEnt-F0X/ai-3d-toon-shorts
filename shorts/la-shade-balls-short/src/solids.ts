// Physical AABB bounds for the LA reservoir set (all Z planes locked in constants.ts).
import { SolidBox, WORLD } from "./constants";

export const FLOOR_Y = WORLD.LEDGE_TOP_Y;

export const PROJECT_SOLIDS: SolidBox[] = [
  {
    id: "reservoir_water",
    min: [-8.0, -0.12, -10.5],
    max: [8.0, 0.02, WORLD.FENCE_Z - 0.05],
    blocksCharacters: true,
    blocksCamera: false,
  },
  {
    id: "concrete_walkway",
    min: [-7.0, 0.0, -0.80],
    max: [7.0, WORLD.LEDGE_TOP_Y, 1.30],
    blocksCharacters: false,
    blocksCamera: false,
  },
  {
    id: "fence_rail",
    min: [-7.0, WORLD.LEDGE_TOP_Y, WORLD.FENCE_Z - 0.06],
    max: [7.0, WORLD.LEDGE_TOP_Y + 1.10, WORLD.FENCE_Z + 0.06],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "dump_truck",
    min: [-2.15, WORLD.LEDGE_TOP_Y, WORLD.TRUCK_Z - 0.95],
    max: [0.95, WORLD.LEDGE_TOP_Y + 1.65, WORLD.TRUCK_Z + 0.65],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "ladwp_sign",
    min: [1.55, WORLD.LEDGE_TOP_Y + 1.25, WORLD.FENCE_Z - 0.02],
    max: [2.85, WORLD.LEDGE_TOP_Y + 1.95, WORLD.FENCE_Z + 0.10],
    blocksCharacters: true,
    blocksCamera: true,
  },
];
