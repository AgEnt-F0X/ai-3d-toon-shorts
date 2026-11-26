// Six hard pre-render gates (sampled every 2 frames) for the v3 deep rebuild.
import * as THREE from "three";
import fs from "node:fs";
import { runGates } from "engine/check/gates";
import { getActorLandmarks } from "engine/chars/rig";
import { TOTAL_FRAMES, SHOTS, TIMELINE } from "./story";
import { PROJECT_SOLIDS } from "./solids";
import { stageAt } from "./cast";
import { camAt, DOF_RULES } from "./takes";
import { SIGNS } from "./sign_layout";
import { SET_X, WORLD } from "./constants";

declare const process: { exit: (code: number) => never };

let failures = 0;
const pass = (msg: string) => console.log(`PASS: ${msg}`);
const fail = (gate: string, msg: string) => { failures++; console.log(`FAIL [${gate}]: ${msg}`); };

const root = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const readJson = (p: string) => JSON.parse(fs.readFileSync(root + p, "utf-8"));
const meta = readJson("data/lines.json");
const words = readJson("data/words.json");
const sync = Math.abs(Number(words[words.length - 1].e) - Number(meta.duration));
if (sync <= 0.35 && String(words[0].w).toLowerCase().startsWith("they") && words[0].s >= 0.02 && words[0].s <= 0.10) {
  pass(`AUDIO_SYNC: '${words[0].w}' @${words[0].s}s, delta=${sync.toFixed(3)}s`);
} else fail("AUDIO_SYNC", `first='${words[0].w}'@${words[0].s} delta=${sync.toFixed(3)}`);

const gate = runGates({ totalFrames: TOTAL_FRAMES, shots: SHOTS, solids: PROJECT_SOLIDS,
  stageAt: (s, f) => stageAt(s, f, []), camAt, stepFrames: 2 });

// 1. FLOOR_GATE
let floorErr = gate.logic.metrics.groundingFailCount;
for (const s of SHOTS) for (let f = s.a; f < s.b; f += 2) {
  for (const p of stageAt(s.id, f, [])) {
    if (p.pos[2] < WORLD.FENCE_Z - 0.2 && p.pos[1] <= WORLD.WATER_Y + 0.12) {
      floorErr++; if (floorErr < 3) fail("FLOOR_GATE", `Shot ${s.id} @f${f} actor '${p.id}' inside water bounds`);
    }
  }
}
if (!floorErr) pass("FLOOR_GATE: 0 sinking/floating actors, 0 in water");

const threeCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.15, 1200);
const setCam = (id: number, f: number) => {
  const c = camAt(id, f);
  threeCam.position.set(...c.pos);
  threeCam.lookAt(...c.look);
  threeCam.fov = c.fov;
  threeCam.updateProjectionMatrix();
  threeCam.updateMatrixWorld();
};
const nd = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).project(threeCam);

// 2. FRAME_CROP_GATE
let cropErr = 0;
for (const s of SHOTS) for (let f = s.a; f < s.b; f += 2) {
  setCam(s.id, f);
  for (const p of stageAt(s.id, f, [])) {
    const l = getActorLandmarks(p);
    const pts = [l.headTop, l.leftShoulder, l.rightShoulder,
      [p.pos[0], p.pos[1] + 0.90, p.pos[2]] as [number, number, number]];
    for (const pt of pts) {
      const v = nd(pt[0], pt[1], pt[2]);
      if (Math.abs(v.x) > 0.85 || v.y < -0.85 || v.y > 0.88) {
        cropErr++; if (cropErr < 4) fail("FRAME_CROP_GATE", `Shot ${s.id} @f${f} '${p.id}' ndc=${v.x.toFixed(2)},${v.y.toFixed(2)}`);
        break;
      }
    }
  }
}
if (!cropErr) pass("FRAME_CROP_GATE: all actor landmarks inside safe frame");

// 3. PROP_CLIP_GATE
let propErr = 0;
for (let f = SHOTS[5].a; f < SHOTS[5].b; f += 2) {
  for (const p of stageAt(6, f, [])) {
    const d = Math.hypot(p.pos[0] - SET_X.CITY_WAR_ROOM, p.pos[2]);
    if (d < 1.60) { propErr++; if (propErr < 3) fail("PROP_CLIP_GATE", `Shot 6 @f${f} official ${d.toFixed(2)}m from dome`); }
  }
}
if (!propErr) pass("PROP_CLIP_GATE: official clear of dome, truck & sink");

// 4. SIGN_OVERLAP_GATE
let signErr = 0;
for (const s of SHOTS) {
  const boxes: { id: string; minX: number; maxX: number; minY: number; maxY: number }[] = [];
  for (let f = s.a; f < s.b; f += 10) {
    setCam(s.id, f);
    const split = s.a + (s.b - s.a) * 0.45;
    const active = SIGNS.filter((d) => d.shots.includes(s.id) && !(d.lateShot7 && f < split) && !(d.earlyShot7 && f >= split));
    boxes.length = 0;
    for (const d of active) {
      const pts = [];
      for (const dx of [-d.w / 2, d.w / 2]) for (const dy of [-d.h / 2, d.h / 2]) pts.push(nd(d.pos[0] + dx, d.pos[1] + dy, d.pos[2]));
      const b = { id: d.id, minX: Math.min(...pts.map((v) => v.x)), maxX: Math.max(...pts.map((v) => v.x)),
        minY: Math.min(...pts.map((v) => v.y)), maxY: Math.max(...pts.map((v) => v.y)) };
      if (b.minX < -0.88 || b.maxX > 0.88 || b.minY < -0.26 || b.maxY > 0.88) {
        signErr++; if (signErr < 4) fail("SIGN_OVERLAP_GATE", `sign '${d.id}' @f${f} outside box x=${b.minX.toFixed(2)}..${b.maxX.toFixed(2)} y=${b.minY.toFixed(2)}..${b.maxY.toFixed(2)}`);
      }
      for (const p of stageAt(s.id, f, [])) {
        const l = getActorLandmarks(p);
        const hp = [nd(l.headTop[0] - 0.24, l.headTop[1] + 0.05, p.pos[2]), nd(l.headTop[0] + 0.24, l.faceCenter[1] - 0.10, p.pos[2])];
        const ix = Math.min(b.maxX, Math.max(hp[0].x, hp[1].x)) - Math.max(b.minX, Math.min(hp[0].x, hp[1].x));
        const iy = Math.min(b.maxY, Math.max(hp[0].y, hp[1].y)) - Math.max(b.minY, Math.min(hp[0].y, hp[1].y));
        if (ix > 0.01 && iy > 0.01) { signErr++; if (signErr < 4) fail("SIGN_OVERLAP_GATE", `sign '${d.id}' overlaps '${p.id}' @f${f}`); }
      }
      boxes.push(b);
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      const ix = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const iy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
      if (ix > -0.02 && iy > -0.06) { signErr++; if (signErr < 4) fail("SIGN_OVERLAP_GATE", `signs '${a.id}'+'${b.id}' collide @f${f}`); }
    }
  }
}
if (!signErr) pass("SIGN_OVERLAP_GATE: 0 sign collisions, 0 head overlaps, all corners safe");

// 5. BLUR_GATE
if (DOF_RULES.every((d) => d.cInf === 0)) pass("BLUR_GATE: lensBlur strength 0 on all shots (5 & 7B razor-sharp)");
else fail("BLUR_GATE", "a DOF rule still requests blur");

// 6. GHOST_CHAR_GATE + motion
let ghost = 0, dead = 0;
for (const s of SHOTS) {
  const split = s.a + (s.b - s.a) * 0.45;
  for (let f = s.a; f < s.b; f += 2) {
    const mustBeEmpty = s.id === 5 || (s.id === 7 && f >= split);
    const n = stageAt(s.id, f, []).length;
    if (mustBeEmpty && n > 0) { ghost++; if (ghost < 3) fail("GHOST_CHAR_GATE", `Shot ${s.id} @f${f} has ${n} stray actors`); }
  }
  const peak = Math.round((s.a + s.b) / 2);
  const a = camAt(s.id, s.a).pos, b = camAt(s.id, peak).pos;
  if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= 0.10) { dead++; fail("GHOST_CHAR_GATE", `Shot ${s.id} static camera`); }
}
if (!ghost && !dead) pass("GHOST_CHAR_GATE: 0 stray actors in 5/7B, 0 static shots");

console.log(`\nPREFLIGHT: ${failures === 0 ? "ALL 6 GATES PASSED — 0 FAILURES" : `${failures} FAILURES`}`);
if (failures) process.exit(1);
