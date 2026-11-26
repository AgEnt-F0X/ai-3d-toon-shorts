// Shared Engine: Automated Gatekeeper Runner & CI Scorecard (engine/check/gates.ts)
import { checkLogic, LogicCheckInput, LogicCheckResult, CheckError } from "./check_logic";
import { checkFraming, FramingCheckInput, FramingCheckResult } from "./check_framing";

export interface GateInput extends LogicCheckInput, FramingCheckInput {}

export interface GateReport {
  passed: boolean;
  totalErrors: number;
  logic: LogicCheckResult;
  framing: FramingCheckResult;
  allErrors: CheckError[];
  scorecard: string;
}

export function runGates(input: GateInput): GateReport {
  const logic = checkLogic(input);
  const framing = checkFraming(input);
  const allErrors = [...logic.errors, ...framing.errors];
  const passed = allErrors.length === 0;

  const lines: string[] = [
    "================================================================================",
    `                     AUTOMATED QA GATEKEEPER SCORECARD                          `,
    "================================================================================",
    `OVERALL STATUS:       ${passed ? "ALL GATES PASSED (100% READY)" : "FAILED (BLOCKING RENDER)"}`,
    `SAMPLED FRAMES:       ${logic.sampledFrames} frames tested (every ${input.stepFrames ?? 5}f)`,
    `TOTAL ERRORS:         ${allErrors.length}`,
    "--------------------------------------------------------------------------------",
    "LOGIC & PHYSICAL METRICS:",
    `  - Solid Intersections (Collisions):   ${logic.metrics.collisionCount} (required: 0)`,
    `  - Grounding Deviations (> 0.03m):     ${logic.metrics.groundingFailCount} (required: 0)`,
    `  - Static Dead Holds (>= 1.5s / 45f):   ${logic.metrics.deadHoldCount} (required: 0)`,
    `  - Unmapped Script Lines:              ${logic.metrics.unmappedScriptCount} (required: 0)`,
    "--------------------------------------------------------------------------------",
    "CAMERA & FRAMING METRICS (3D -> 2D NDC):",
    `  - Headroom Violations (ndcY > 0.90):   ${framing.metrics.headroomViolations} (required: 0)`,
    `  - Edge Clip Violations (|ndcX| > 0.94): ${framing.metrics.edgeClipViolations} (required: 0)`,
    `  - Face Buried Under Captions:         ${framing.metrics.captionBuriedViolations} (required: 0)`,
    `  - Prop Face Occlusions (Raycast):     ${framing.metrics.occlusionViolations} (required: 0)`,
    `  - Camera Inside Solid Volume:         ${framing.metrics.cameraInSolidViolations} (required: 0)`,
    `  - Framing Pass Rate:                  ${framing.metrics.framingPassPct}% (required: 100%)`,
    "================================================================================",
  ];

  if (allErrors.length > 0) {
    lines.push("FAILURE DETAILS (First 20 errors):");
    allErrors.slice(0, 20).forEach((err, idx) => {
      lines.push(
        `  ${idx + 1}. [${err.gate.toUpperCase()}] Shot ${err.shotId} @ f${String(err.frame).padStart(4, "0")}${
          err.actorId ? ` [${err.actorId}]` : ""
        }: ${err.code} -> ${err.reason}`
      );
    });
    if (allErrors.length > 20) {
      lines.push(`  ... and ${allErrors.length - 20} more errors.`);
    }
    lines.push("================================================================================");
  }

  const scorecard = lines.join("\n");
  return {
    passed,
    totalErrors: allErrors.length,
    logic,
    framing,
    allErrors,
    scorecard,
  };
}
