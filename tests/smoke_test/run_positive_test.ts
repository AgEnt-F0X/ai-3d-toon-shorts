// Smoke Test — Positive Gatekeeper Test (tests/smoke_test/run_positive_test.ts)
import { runGates, GateInput } from "engine/check/gates";
import { SolidBox } from "engine/core/solids";
import { ShotDef } from "engine/camera/takes_api";
import { ActorPlacement } from "engine/chars/rig";
import { WREN, MAYOR } from "engine/chars/charparts";
import { Cam, dolly, pushK, fullCam } from "engine/camera/camera";

declare const process: { exit: (code: number) => never };

// 3-Shot Sequence (270 frames total = 9 seconds @ 30fps)
const SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 90,  light: "day", note: "Shot 1: Safe hero setup" },
  { id: 2, a: 90,  b: 180, light: "day", note: "Shot 2: Safe framed close-up" },
  { id: 3, a: 180, b: 270, light: "day", note: "Shot 3: Safe two-shot" },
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

// Clean, mathematically verified staging inside 9:16 safe frustum
function stageAt(shotId: number, f: number): ActorPlacement[] {
  if (shotId === 1) {
    return [
      // FIXED: Actor safely behind table and within 9:16 horizontal safe zone
      {
        id: "wren",
        outfit: WREN,
        pos: [-0.18, 0.00, -3.20],
        floorY: 0.00,
        opts: { expr: "neutral" },
      },
    ];
  } else if (shotId === 2) {
    return [
      // FIXED: Centered actor with ample headroom and edge clearance
      {
        id: "mayor",
        outfit: MAYOR,
        pos: [0.00, 0.00, -2.50],
        floorY: 0.00,
        opts: { expr: "stern" },
      },
    ];
  }
  return [
    // FIXED: Both actors staged safely within [-0.94, +0.94] NDC margins
    {
      id: "wren",
      outfit: WREN,
      pos: [-0.22, 0.00, -3.00],
      floorY: 0.00,
      opts: { expr: "smirk" },
    },
    {
      id: "mayor",
      outfit: MAYOR,
      pos: [0.22, 0.00, -3.00],
      floorY: 0.00,
      opts: { expr: "alarm" },
    },
  ];
}

// Clean camera takes with continuous motivated motion (zero dead holds)
function camAt(shotId: number, f: number): Cam {
  if (shotId === 1) {
    // Distance = 3.6m, W_half = 0.73m -> ndcX = -0.18/0.73 = -0.25 (safe!)
    return fullCam(dolly([0.00, 2.20, 0.40], [0.00, 1.45, -3.20], pushK(f, 0, 0.0015), { fov: 40 }));
  } else if (shotId === 2) {
    // Distance = 2.4m, centered -> ndcX = [-0.60, +0.60] (safe!)
    return fullCam(dolly([0.00, 1.85, -0.10], [0.00, 1.45, -2.50], pushK(f, 90, 0.0012), { fov: 40 }));
  }
  // Distance = 3.6m -> shoulders at [-0.70, +0.70] (safe!)
  return fullCam(dolly([0.00, 2.00, 0.60], [0.00, 1.45, -3.00], pushK(f, 180, 0.0015), { fov: 40 }));
}

const input: GateInput = {
  totalFrames: 270,
  shots: SHOTS,
  solids: SOLIDS,
  stageAt,
  camAt,
  stepFrames: 5,
};

console.log("\n================== RUNNING POSITIVE TEST (MUST PASS) ==================\n");
const report = runGates(input);
console.log(report.scorecard);

// Mathematical Assertions
if (!report.passed || report.totalErrors > 0) {
  console.error(`TEST FAILED: Positive test had ${report.totalErrors} unexpected errors!`);
  process.exit(1);
}

console.log("\nPOSITIVE TEST VERIFICATION:");
console.log(`  - Total Errors:           ${report.totalErrors} (Required: 0)`);
console.log(`  - Solid Collisions:       ${report.logic.metrics.collisionCount} (Required: 0)`);
console.log(`  - Grounding Failures:     ${report.logic.metrics.groundingFailCount} (Required: 0)`);
console.log(`  - Dead Static Holds:      ${report.logic.metrics.deadHoldCount} (Required: 0)`);
console.log(`  - Headroom Violations:    ${report.framing.metrics.headroomViolations} (Required: 0)`);
console.log(`  - Edge Clip Violations:   ${report.framing.metrics.edgeClipViolations} (Required: 0)`);
console.log(`  - Framing Pass Rate:      ${report.framing.metrics.framingPassPct}% (Required: 100%)`);
console.log("\nSUCCESS: All automated gates passed 100% cleanly!\n");
