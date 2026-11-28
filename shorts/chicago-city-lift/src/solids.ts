// Physical AABB Collider Bounds across all 8 Spaced Diorama Zones (src/solids.ts)
import { SolidBox } from "engine/core/solids";
import { ZONE_X, FLOOR_Y } from "./constants";

export { FLOOR_Y };

export const PROJECT_SOLIDS: SolidBox[] = [
  // Zone 1 (X = 0): Elevated 6-story hotel & left shopfront
  {
    id: "z1_hotel",
    min: [ZONE_X.Z1_HOTEL - 2.2, 0.0, -10.8],
    max: [ZONE_X.Z1_HOTEL + 3.4, 18.0, -5.8],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 2 (X = 120): Tilted barrel & storefront behind mud street
  {
    id: "z2_storefront",
    min: [ZONE_X.Z2_MUD - 4.5, 0.0, -8.5],
    max: [ZONE_X.Z2_MUD + 4.5, 6.0, -5.8],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 3 (X = 240): Engineering studio display table with 3D street model
  {
    id: "z3_model_table",
    min: [ZONE_X.Z3_STUDIO + 0.05, 0.0, -3.55],
    max: [ZONE_X.Z3_STUDIO + 1.50, 0.92, -2.55],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 4 (X = 360): Hovering cantilevered 35,000-ton brick block (bottom y = 2.55, clear of workers!)
  {
    id: "z4_hover_block",
    min: [ZONE_X.Z4_BLOCK - 4.0, 2.55, -7.2],
    max: [ZONE_X.Z4_BLOCK + 4.0, 12.0, -2.2],
    blocksCharacters: false,
    blocksCamera: true,
  },
  // Zone 6 (X = 600): Dining room table on right-center
  {
    id: "z6_dining_table",
    min: [ZONE_X.Z6_DINING + 0.05, 0.0, -3.30],
    max: [ZONE_X.Z6_DINING + 1.35, 0.88, -2.50],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 7 (X = 720): Elevated hotel facade behind steep wooden stairs
  {
    id: "z7_hotel_facade",
    min: [ZONE_X.Z7_STAIRS - 3.5, 0.0, -8.5],
    max: [ZONE_X.Z7_STAIRS + 3.5, 16.0, -4.8],
    blocksCharacters: true,
    blocksCamera: true,
  },
];
