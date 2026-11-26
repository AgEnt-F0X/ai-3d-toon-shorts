// Smoke Test — Negative Gatekeeper Test (tests/smoke_test/run_negative_test.ts)
import { runGates, GateInput } from "engine/check/gates";
import { SolidBox } from "engine/core/solids";
import { ShotDef } from "engine/camera/takes_api";
import { ActorPlacement } from "engine/chars/rig";
import { WREN, MAYOR } from "engine/chars/charparts";
import { Cam, dolly, pushK, fullCam } from "engine/camera/camera";

declare const process: { exit: (code: number) => never };

// 3-Shot Sequence (270 frames total = 9 seconds @ 30fps)
const SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 90,  light: "day", note: "Shot 1: Negative test collision" },
  { id: 2, a: 90,  b: 180, light: "day", note: "Shot 2: Negative test headroom crop" },
  { id: 3, a: 180, b: 270, light: "day", note: "Shot 3: Safe shot" },
];

const SOLIDS: SolidBox[] = [
  {
    id: "council_table",
    min: [-1.20, 0.00, -2.50],
    max: [1.20, 0.85, -1.50],
    blocksCharacters: true,
    blocksCamera: true,
  },
];

// Deliberately buggy staging
function stageAt(shotId: number, f: number): ActorPlacement[] {
  if (shotId === 1) {
    return [
      // BUG 1: Actor placed inside the council table volume!
      {
        id: "clipping_actor",
        outfit: WREN,
        pos: [0.00, 0.40, -2.00], // INSIDE [-1.2, 1.2] x [0.0, 0.85] x [-2.5, -1.5]
        floorY: 0.00,
        opts: { expr: "neutral" },
      },
    ];
  } else if (shotId === 2) {
    return [
      // BUG 2: Actor staged normally, but camera will cut their head off!
      {
        id: "headcut_actor",
        outfit: MAYOR,
        pos: [0.00, 0.00, -1.80],
        floorY: 0.00,
        opts: { expr: "stern" },
      },
    ];
  }
  return [
    {
      id: "safe_actor",
      outfit: WREN,
      pos: [-0.60, 0.00, -3.20],
      floorY: 0.00,
      opts: { expr: "neutral" },
    },
  ];
}

// Camera poses per shot
function camAt(shotId: number, f: number): Cam {
  if (shotId === 1) {
    return fullCam(dolly([0.00, 2.00, -0.50], [0.00, 1.45, -2.50], pushK(f, 0, 0.002), { fov: 40 }));
  } else if (shotId === 2) {
    // BUG 2 Camera: Placed too low and close, tilting downward, headTop will exceed ndcY > 0.90!
    return fullCam(dolly([0.00, 0.80, -0.60], [0.00, 0.70, -1.80], pushK(f, 90, 0.002), { fov: 40 }));
  }
  return fullCam(dolly([0.00, 2.00, -0.50], [0.00, 1.45, -3.20], pushK(f, 180, 0.002), { fov: 40 }));
}

const input: GateInput = {
  totalFrames: 270,
  shots: SHOTS,
  solids: SOLIDS,
  stageAt,
  camAt,
  stepFrames: 5,
};

console.log("\n================== RUNNING NEGATIVE TEST (MUST FAIL) ==================\n");
const report = runGates(input);
console.log(report.scorecard);

// Mathematical Assertions
if (report.passed) {
  console.error("TEST FAILED: Negative test was supposed to FAIL, but passed!");
  process.exit(1);
}

const collisionErrors = report.logic.errors.filter((e) => e.code === "SOLID_COLLISION");
const headroomErrors = report.framing.errors.filter((e) => e.code === "HEADROOM_CLIPPED");

console.log("\nNEGATIVE TEST VERIFICATION:");
console.log(`  - Caught Solid Collisions:    ${collisionErrors.length} (Expected >= 1)`);
console.log(`  - Caught Headroom Violations: ${headroomErrors.length} (Expected >= 1)`);

if (collisionErrors.length === 0 || headroomErrors.length === 0) {
  console.error("TEST FAILED: Failed to catch either the collision bug or the headroom violation!");
  process.exit(1);
}

console.log("\nSUCCESS: Both deliberate bugs were correctly caught and blocked with exact coordinates!\n");
