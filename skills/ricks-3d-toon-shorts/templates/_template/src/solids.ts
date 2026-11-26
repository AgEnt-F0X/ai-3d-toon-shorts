// Physical Solid Bounds & Collision Obstacles (_template/src/solids.ts)
import { SolidBox } from "engine/core/solids";

export const FLOOR_Y = 0.00;

export const PROJECT_SOLIDS: SolidBox[] = [
  // Example solid table/counter at center
  {
    id: "council_table",
    min: [-1.20, 0.00, -2.50],
    max: [1.20, 0.85, -1.50],
    blocksCharacters: true,
    blocksCamera: true,
  },
  // Back wall
  {
    id: "back_wall",
    min: [-5.00, 0.00, -6.00],
    max: [5.00, 5.00, -5.50],
    blocksCharacters: true,
    blocksCamera: true,
  },
];
