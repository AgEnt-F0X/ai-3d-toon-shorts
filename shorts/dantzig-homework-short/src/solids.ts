// Physical AABB Solid Bounds (shorts/dantzig-homework-short/src/solids.ts)
import { SolidBox } from "engine/core/solids";

export const FLOOR_Y = 0.00;

export const PROJECT_SOLIDS: SolidBox[] = [
  // Zone A: 1939 UC Berkeley Lecture Hall (x = -4..+4, z = -5.5..+2)
  {
    id: "chalkboard_wall",
    min: [-4.50, 0.00, -5.60],
    max: [4.50, 4.20, -5.15],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "lectern",
    min: [-1.45, 0.00, -4.35],
    max: [-0.75, 1.05, -3.75],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "student_desk_row1",
    min: [-2.40, 0.00, -2.55],
    max: [2.40, 0.78, -2.05],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "student_desk_row2",
    min: [-2.40, 0.00, -0.85],
    max: [2.40, 0.78, -0.35],
    blocksCharacters: true,
    blocksCamera: true,
  },

  // Zone B: Professor Neyman's Office (x = +16..+24)
  {
    id: "office_back_wall",
    min: [15.50, 0.00, -4.60],
    max: [24.50, 4.20, -4.15],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "neyman_desk",
    min: [18.90, 0.00, -2.45],
    max: [21.10, 0.82, -1.55],
    blocksCharacters: true,
    blocksCamera: true,
  },

  // Zone C: George & Anne's Sunday Porch (x = -24..-16)
  {
    id: "house_front_wall_left",
    min: [-24.50, 0.00, -3.40],
    max: [-20.55, 4.00, -2.95],
    blocksCharacters: true,
    blocksCamera: true,
  },
  {
    id: "house_front_wall_right",
    min: [-19.45, 0.00, -3.40],
    max: [-15.50, 4.00, -2.95],
    blocksCharacters: true,
    blocksCamera: true,
  },
];
