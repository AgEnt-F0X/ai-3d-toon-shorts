// Physical AABB Colliders across Upgraded v2 Zones with Strict Z-Lanes (src/solids.ts)
import { SolidBox } from "engine/core/solids";
import { FLOOR_Y, ZONE_X } from "./constants";

export { FLOOR_Y };

export const PROJECT_SOLIDS: SolidBox[] = [
  // Zone 1 (X = 0): Miniature cottage strictly right (+0.95..+1.85), clear of engineer (-0.60..-0.25)
  {
    id: "z1_mini_cottage",
    min: [ZONE_X.Z1_ROOF_REVEAL + 0.90, 0.0, -3.75],
    max: [ZONE_X.Z1_ROOF_REVEAL + 1.85, 1.05, -2.75],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 3 (X = 240): Flip-up house cleanly on RIGHT green lawn (+0.85..+1.75), off the asphalt road!
  {
    id: "z3_lawn_house",
    min: [ZONE_X.Z3_HOLLYWOOD_SET + 0.78, 0.0, -4.15],
    max: [ZONE_X.Z3_HOLLYWOOD_SET + 1.75, 1.05, -3.15],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 4 (X = 360): Miniature house far left & waist-high hydrant far right
  {
    id: "z4_mini_house",
    min: [ZONE_X.Z4_MINI_PROPS - 1.75, 0.0, -3.55],
    max: [ZONE_X.Z4_MINI_PROPS - 0.85, 1.02, -2.55],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "z4_hydrant_vent",
    min: [ZONE_X.Z4_MINI_PROPS + 1.00, 0.0, -3.20],
    max: [ZONE_X.Z4_MINI_PROPS + 1.44, 0.95, -2.70],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 6 (X = 600): Miniature cottages strictly outside center street (x <= -1.00 and x >= +1.00)
  {
    id: "z6_house_left",
    min: [ZONE_X.Z6_GIANT_NEIGHBORS - 1.95, 0.0, -4.25],
    max: [ZONE_X.Z6_GIANT_NEIGHBORS - 1.00, 1.05, -2.55],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "z6_house_right",
    min: [ZONE_X.Z6_GIANT_NEIGHBORS + 1.00, 0.0, -4.25],
    max: [ZONE_X.Z6_GIANT_NEIGHBORS + 1.95, 1.05, -2.55],
    blocksCharacters: true,
    blocksCamera: true,
  },
];
