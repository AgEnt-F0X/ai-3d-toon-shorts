// Physical AABB Collider Bounds across all 8 Spaced Diorama Zones (src/solids.ts)
import { SolidBox } from "engine/core/solids";
import { ZONE_X, FLOOR_Y } from "./constants";

export { FLOOR_Y };

export const PROJECT_SOLIDS: SolidBox[] = [
  // Zone 1 (X = 0): Tower stilts & plaza sign
  {
    id: "z1_tower_stilts",
    min: [ZONE_X.Z1_PLAZA - 1.4, 0.0, -9.8],
    max: [ZONE_X.Z1_PLAZA + 3.0, 24.0, -7.2],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "z1_plaza_sign",
    min: [ZONE_X.Z1_PLAZA + 0.12, 0.0, -4.0],
    max: [ZONE_X.Z1_PLAZA + 1.32, 1.9, -3.5],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 2 (X = 120): Corner church & stilts
  {
    id: "z2_church",
    min: [ZONE_X.Z2_CHURCH - 2.6, 0.0, -8.8],
    max: [ZONE_X.Z2_CHURCH + 0.4, 4.5, -5.6],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "z2_site_sign",
    min: [ZONE_X.Z2_CHURCH - 1.20, 0.0, -3.9],
    max: [ZONE_X.Z2_CHURCH + 0.04, 1.7, -3.4],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 3 (X = 240): Architect's desk (right bay, clear of architect standing behind/beside)
  {
    id: "z3_office_desk",
    min: [ZONE_X.Z3_OFFICE + 1.15, 0.0, -3.55],
    max: [ZONE_X.Z3_OFFICE + 2.75, 0.86, -2.92],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 4 (X = 360): Late-night drafting desk (right of hunched architect)
  {
    id: "z4_drafting_desk",
    min: [ZONE_X.Z4_DRAFTING - 0.15, 0.0, -3.35],
    max: [ZONE_X.Z4_DRAFTING + 1.25, 0.92, -2.65],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 6 (X = 600): Radar newsstand kiosk
  {
    id: "z6_radar_kiosk",
    min: [ZONE_X.Z6_STORM - 0.30, 0.0, -4.55],
    max: [ZONE_X.Z6_STORM + 1.26, 2.75, -3.65],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 7 (X = 720): Concealment plywood wall & diagonal steel brace
  {
    id: "z7_steel_bay",
    min: [ZONE_X.Z7_WELDING - 3.5, 0.0, -5.6],
    max: [ZONE_X.Z7_WELDING + 3.5, 4.5, -4.7],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Zone 8 (X = 840): Foreground wooden NYC newsstand
  {
    id: "z8_newsstand",
    min: [ZONE_X.Z8_FINALE - 1.25, 0.0, -4.0],
    max: [ZONE_X.Z8_FINALE + 0.05, 2.2, -3.15],
    blocksCharacters: true,
    blocksCamera: true,
  },
];
