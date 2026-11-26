import { runGates } from "engine/check/gates";
import { TOTAL_FRAMES, SHOTS } from "./story";
import { PROJECT_SOLIDS } from "./solids";
import { stageAt } from "./cast";
import { camAt } from "./takes";
const r = runGates({ totalFrames: TOTAL_FRAMES, shots: SHOTS, solids: PROJECT_SOLIDS,
  stageAt: (s,f)=>stageAt(s,f,[]), camAt, stepFrames:5 });
const m = new Map<string,number>();
for (const e of r.allErrors) {
  const k = `Shot ${e.shotId} ${e.actorId ?? "-"} ${e.code}`;
  m.set(k, (m.get(k)??0)+1);
}
console.log([...m.entries()].sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${v}  ${k}`).join("\n"));
