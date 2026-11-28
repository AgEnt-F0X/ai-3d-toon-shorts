import * as THREE from "three";
import fs from "node:fs";
import { runGates } from "engine/check/gates";
import { getActorLandmarks } from "engine/chars/rig";
import { TOTAL_FRAMES, SHOTS, TIMELINE } from "./story";
import { PROJECT_SOLIDS } from "./solids";
import { stageAt } from "./cast";
import { camAt, DOF_RULES } from "./takes";

declare const process: { exit: (code: number) => never };
let bad = 0;
const ok = (m: string) => console.log(`PASS: ${m}`);
const no = (g: string, m: string) => { bad++; console.log(`FAIL [${g}]: ${m}`); };
const root = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const readJson = (p: string) => JSON.parse(fs.readFileSync(root + p, "utf-8"));
const meta = readJson("data/lines.json");
const words = readJson("data/words.json");
const sync = Math.abs(words[words.length - 1].e - meta.duration);
if (sync <= 0.35) ok(`AUDIO_SYNC delta=${sync.toFixed(3)}s`); else no("SYNC", `delta=${sync.toFixed(3)}`);
if (meta.duration <= 40.0) ok(`DURATION ${meta.duration}s <= 40s`); else no("DURATION", `${meta.duration}s`);

const gate = runGates({ totalFrames: TOTAL_FRAMES, shots: SHOTS, solids: PROJECT_SOLIDS,
  stageAt, camAt, stepFrames: 2 });
if (!gate.logic.metrics.groundingFailCount) ok("FLOOR_GATE: 0 grounding deviations");
else no("FLOOR_GATE", `${gate.logic.metrics.groundingFailCount}`);
if (!gate.logic.metrics.collisionCount) ok("PROP_CLIP_GATE: 0 solid intersections");
else no("PROP_CLIP_GATE", `${gate.logic.metrics.collisionCount}`);

const cam = new THREE.PerspectiveCamera(40, 1080/1920, 0.15, 1200);
let crop = 0;
for (const s of SHOTS) for (let f=s.a; f<s.b; f+=2) {
  const c = camAt(s.id,f); cam.position.set(...c.pos); cam.lookAt(...c.look); cam.fov=c.fov;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  for (const p of stageAt(s.id,f)) {
    const l = getActorLandmarks(p);
    for (const pt of [l.headTop,l.leftShoulder,l.rightShoulder]) {
      const v = new THREE.Vector3(...pt).project(cam);
      if (Math.abs(v.x)>0.88 || v.y>0.90 || v.y< -0.85) { crop++; if(crop<3) no("FRAME_CROP_GATE", `S${s.id} f${f} ${p.id} ${v.x.toFixed(2)},${v.y.toFixed(2)}`); break; }
    }
  }
}
if (!crop) ok("FRAME_CROP_GATE: all actor landmarks inside frame");
if (DOF_RULES.every(d=>d.cInf===0)) ok("TACK_SHARP_GATE: cInf=0 on all shots (4 & 5 included)");
else no("TACK_SHARP_GATE", "blur still active");
if (Object.keys(TIMELINE.xfade??{}).length===0) ok("HARD_CUT_GATE: 0 cross-dissolves");
else no("HARD_CUT_GATE", "crossfade present");
let dead=0;
for (const s of SHOTS) {
  const a=camAt(s.id,s.a).pos,b=camAt(s.id,Math.round((s.a+s.b)/2)).pos;
  if (Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<=0.10) { dead++; no("MOTION_GATE",`S${s.id} static camera`); }
}
if (!dead) ok("MOTION_GATE: every shot has camera motion");
console.log(`\nPRECHECK: ${bad?bad+" FAILURES":"ALL GATES PASSED — 0 FAILURES"}`);
if (bad) process.exit(1);
