// Cast Placement, Poses & Micro-Acting Staging (_template/src/stage.ts)
import { ActorPlacement } from "engine/chars/rig";
import { WREN, MAYOR } from "engine/chars/charparts";
import { DEFAULT_BEATS } from "./timeline";
import { FLOOR_Y } from "./solids";

export function stageAt(frame: number, voiceEnv: number[] = []): ActorPlacement[] {
  const vTalk = voiceEnv[frame] ?? 0;
  const currentBeat = DEFAULT_BEATS.find((b) => frame >= b.a && frame < b.b) ?? DEFAULT_BEATS[0];

  if (currentBeat.id === 3) {
    return [
      {
        id: "mayor",
        outfit: MAYOR,
        pos: [0.00, FLOOR_Y, -2.20],
        floorY: FLOOR_Y,
        opts: {
          expr: "rage",
          purpleLevel: 1.0,
          talk: vTalk * 0.9,
          prop: "pointUp",
        },
      },
    ];
  }

  return [
    {
      id: "wren",
      outfit: WREN,
      pos: [-0.50, FLOOR_Y, -3.00],
      floorY: FLOOR_Y,
      opts: {
        expr: currentBeat.id === 7 ? "smirk" : "neutral",
        talk: currentBeat.id === 5 ? vTalk : 0,
        prop: "blueprint",
      },
    },
    {
      id: "mayor",
      outfit: MAYOR,
      pos: [0.50, FLOOR_Y, -3.00],
      floorY: FLOOR_Y,
      opts: {
        expr: currentBeat.id === 7 ? "alarm" : "stern",
        talk: currentBeat.id === 3 ? vTalk : 0,
        prop: "cane",
      },
    },
  ];
}
