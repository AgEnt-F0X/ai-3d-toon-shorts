// Automated Gatekeeper CLI for Rooftop Fake Town Short (src/run_gates.ts)
import { runGates } from "engine/check/gates";
import { TOTAL_FRAMES, SHOTS } from "./story";
import { PROJECT_SOLIDS } from "./solids";
import { stageAt } from "./cast";
import { camAt } from "./takes";

declare const process: { exit: (code: number) => never };

const report = runGates({
  totalFrames: TOTAL_FRAMES,
  shots: SHOTS,
  solids: PROJECT_SOLIDS,
  stageAt: (shotId, f) => stageAt(shotId, f, []),
  camAt,
  stepFrames: 5,
});

console.log(report.scorecard);
if (!report.passed) {
  process.exit(1);
}
