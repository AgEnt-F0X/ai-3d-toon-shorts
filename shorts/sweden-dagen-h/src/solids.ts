// Physical AABB Collider Bounds across all 8 Spaced Diorama Zones (src/solids.ts)
import { SolidBox } from "engine/core/solids";
import { ZONE_X, FLOOR_Y } from "./constants";

export { FLOOR_Y };

export const PROJECT_SOLIDS: SolidBox[] = [
  // Zone 3 (X = 240): Government approval desk (official stands directly behind it)
  {
    id: "z3_gov_desk",
    min: [ZONE_X.Z3_HALL - 0.15, 0.0, -3.05],
    max: [ZONE_X.Z3_HALL + 1.35, 0.86, -2.25],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 4 (X = 360): Checkered kitchen table on far left half
  {
    id: "z4_kitchen_table",
    min: [ZONE_X.Z4_PREP - 3.30, 0.0, -3.15],
    max: [ZONE_X.Z4_PREP - 2.15, 0.84, -2.35],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 7 (X = 720): Left sidewalk brick building corner
  {
    id: "z7_brick_corner",
    min: [ZONE_X.Z7_PEEK - 2.95, 0.0, -3.35],
    max: [ZONE_X.Z7_PEEK - 1.75, 4.2, -2.35],
    blocksCharacters: true,
    blocksCamera: true,
  },
];
