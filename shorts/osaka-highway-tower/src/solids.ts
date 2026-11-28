import { SolidBox } from "./constants";
export const FLOOR_Y = 0.0;

export const PROJECT_SOLIDS: SolidBox[] = [
  { id: "tower_core", min: [-1.3, 0, -2.2], max: [1.3, 9.6, -1.6], blocksCharacters: true, blocksCamera: true },
  { id: "bridge_pier_l", min: [-2.6, 0, -3.1], max: [-2.2, 4.4, -2.7], blocksCharacters: true, blocksCamera: true },
  { id: "bridge_pier_r", min: [2.2, 0, -3.1], max: [2.6, 4.4, -2.7], blocksCharacters: true, blocksCamera: true },
  { id: "desk", min: [-1.0, 0.72, -1.5], max: [1.0, 0.9, -0.7], blocksCharacters: true, blocksCamera: true },
  { id: "lot_fence", min: [-3.0, 0, -1.2], max: [3.0, 1.1, -1.1], blocksCharacters: true, blocksCamera: true },
  { id: "directory", min: [-1.4, 0.6, -2.0], max: [1.4, 2.8, -1.9], blocksCharacters: true, blocksCamera: true },
  { id: "elevator", min: [-1.6, 0, -2.1], max: [1.6, 3.2, -2.0], blocksCharacters: true, blocksCamera: true },
];
