import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { SHOTS, SIGN_DEFS, TOTAL, camAt, dofAt } from "./story";
import { stageAt, SU, updateCharacterLocomotion } from "./cast";

const ROOT = path.resolve(process.cwd());

function readWavDuration(wavPath: string): number {
  const buf = fs.readFileSync(wavPath);
  const channels = buf.readUInt16LE(22);
  const sampleRate = buf.readUInt32LE(24);
  const bitsPerSample = buf.readUInt16LE(34);
  const dataSize = buf.length - 44;
  return dataSize / (sampleRate * channels * (bitsPerSample / 8));
}

const SIGNS = SIGN_DEFS.map((sd) => ({
  shotId: sd.shotId,
  text: sd.text,
  pos: sd.pos,
  w: sd.w,
  h: (sd.w * 150) / 760,
}));

function projectPoint(v: THREE.Vector3, cam: THREE.PerspectiveCamera): { x: number; y: number; z: number } {
  const p = v.clone().project(cam);
  return { x: p.x, y: p.y, z: p.z };
}

function main() {
  const errors: string[] = [];

  // 1. AUDIO_SYNC_GATE
  const wavPath = path.join(ROOT, "data/voice.wav");
  const wordsPath = path.join(ROOT, "data/words.json");
  const linesPath = path.join(ROOT, "data/lines.json");
  if (fs.existsSync(wavPath) && fs.existsSync(wordsPath) && fs.existsSync(linesPath)) {
    const dur = readWavDuration(wavPath);
    const words = JSON.parse(fs.readFileSync(wordsPath, "utf8")) as { w: string; s: number; e: number }[];
    const lines = JSON.parse(fs.readFileSync(linesPath, "utf8")) as { id: number; beat: string; wps: number }[];
    const w0 = words[0];
    if (!w0 || !w0.w.toLowerCase().startsWith("they") || w0.s < 0.0 || w0.s > 0.10) {
      errors.push(`AUDIO_SYNC_GATE: words[0]=${JSON.stringify(w0)} (expected 'they' at 0.00-0.10s)`);
    }
    const wLast = words[words.length - 1];
    if (!wLast || Math.abs(wLast.e - dur) > 0.35) {
      errors.push(`AUDIO_SYNC_GATE: last word end=${wLast?.e}s vs wavDuration=${dur.toFixed(3)}s`);
    }
    for (const l of lines) {
      if (l.wps < 2.30 || l.wps > 3.50) {
        errors.push(`AUDIO_SYNC_GATE: line ${l.id} (${l.beat}) wps=${l.wps} outside [2.30, 3.50]`);
      }
    }
  } else {
    errors.push("AUDIO_SYNC_GATE: missing voice.wav / words.json / lines.json");
  }

  // 2. SCENE_DIVERSITY_GATE
  for (let i = 1; i < SHOTS.length; i++) {
    const cPrev = camAt(SHOTS[i - 1].id, SHOTS[i - 1].a);
    const cCurr = camAt(SHOTS[i].id, SHOTS[i].a);
    const dx = Math.abs(cCurr.pos[0] - cPrev.pos[0]);
    if (dx < 25) {
      errors.push(`SCENE_DIVERSITY_GATE: Shot ${i} -> ${i + 1} |camX|=${dx.toFixed(2)}m < 25m`);
    }
  }

  // 3-6. Frame-by-frame sampling (every 2nd frame)
  const cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.15, 1200);
  const right = new THREE.Vector3();

  for (const s of SHOTS) {
    const cStart = camAt(s.id, s.a);
    const cEnd = camAt(s.id, Math.max(s.a, s.b - 1));
    const camDelta = Math.hypot(cEnd.pos[0] - cStart.pos[0], cEnd.pos[1] - cStart.pos[1], cEnd.pos[2] - cStart.pos[2]);
    if (camDelta <= 0.10) {
      errors.push(`BLUR_AND_GHOST_GATE: Shot ${s.id} cameraDelta=${camDelta.toFixed(3)} <= 0.10`);
    }

    for (let f = s.a; f < s.b; f += 2) {
      const c = camAt(s.id, f);
      cam.position.set(...c.pos);
      cam.fov = c.fov;
      cam.updateProjectionMatrix();
      cam.lookAt(new THREE.Vector3(...c.look));
      cam.updateMatrixWorld();
      right.setFromMatrixColumn(cam.matrixWorld, 0).normalize();

      const st = stageAt(s.id, f);
      const dof = dofAt(f);

      if ((s.id === 5 || s.id === 7) && (dof.cInf !== 0 || st.places.length !== 0)) {
        errors.push(`BLUR_AND_GHOST_GATE: Shot ${s.id} f=${f} cInf=${dof.cInf} chars=${st.places.length}`);
      }

      const headBoxes: { minX: number; maxX: number; minY: number; maxY: number }[] = [];

      for (const pl of st.places) {
        const sc = pl.scale ?? 1.0;
        const loc = updateCharacterLocomotion(pl.surfaceY, pl.hopOffset ?? 0, pl.vx ?? 0, pl.vz ?? 0, f, sc);
        if (!pl.hopOffset && Math.abs(loc.worldFootY - (s.floorY + 0.012)) > 0.025) {
          errors.push(`FLOOR_GATE: Shot ${s.id} f=${f} ${pl.id} footY=${loc.worldFootY.toFixed(3)} expected ${(s.floorY + 0.012).toFixed(3)}`);
        }

        const headTop = projectPoint(new THREE.Vector3(pl.x, pl.y + 920 * SU * sc, pl.z), cam);
        const torso = projectPoint(new THREE.Vector3(pl.x, pl.y + 480 * SU * sc, pl.z), cam);
        const lSh = projectPoint(new THREE.Vector3(pl.x, pl.y + 520 * SU * sc, pl.z).addScaledVector(right, -125 * SU * sc), cam);
        const rSh = projectPoint(new THREE.Vector3(pl.x, pl.y + 520 * SU * sc, pl.z).addScaledVector(right, 125 * SU * sc), cam);

        for (const [nm, pt] of [["headTop", headTop], ["torso", torso], ["lShoulder", lSh], ["rShoulder", rSh]] as const) {
          if (Math.abs(pt.x) > 0.84 || pt.y < -0.85 || pt.y > 0.86) {
            errors.push(`FRAME_CROP_GATE: Shot ${s.id} f=${f} ${pl.id}.${nm} ndc=(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`);
          }
        }
        headBoxes.push({
          minX: Math.min(lSh.x, rSh.x),
          maxX: Math.max(lSh.x, rSh.x),
          minY: torso.y,
          maxY: headTop.y,
        });
      }

      // Sign checks
      const activeSigns = SIGNS.filter((sg) => {
        if (sg.shotId !== s.id) return false;
        if (s.id === 5) {
          const u = (f - s.a) / Math.max(1, s.b - s.a);
          if (sg.text === "COMPRESSED AIR") return u <= 0.55;
          if (sg.text === "SONIC BOOM!") return u > 0.55;
        }
        return true;
      });
      const signBoxes: { text: string; minX: number; maxX: number; minY: number; maxY: number }[] = [];
      for (const sg of activeSigns) {
        const hw = sg.w / 2;
        const hh = sg.h / 2;
        const pL = projectPoint(new THREE.Vector3(sg.pos[0], sg.pos[1], sg.pos[2]).addScaledVector(right, -hw), cam);
        const pR = projectPoint(new THREE.Vector3(sg.pos[0], sg.pos[1], sg.pos[2]).addScaledVector(right, hw), cam);
        const pT = projectPoint(new THREE.Vector3(sg.pos[0], sg.pos[1] + hh, sg.pos[2]), cam);
        const pB = projectPoint(new THREE.Vector3(sg.pos[0], sg.pos[1] - hh, sg.pos[2]), cam);
        const box = {
          text: sg.text,
          minX: Math.min(pL.x, pR.x),
          maxX: Math.max(pL.x, pR.x),
          minY: Math.min(pT.y, pB.y),
          maxY: Math.max(pT.y, pB.y),
        };
        if (Math.abs(box.minX) > 0.86 || Math.abs(box.maxX) > 0.86 || box.minY < -0.26 || box.maxY > 0.88) {
          errors.push(`SIGN_OVERLAP_GATE: Shot ${s.id} f=${f} '${sg.text}' out of bounds x=[${box.minX.toFixed(2)},${box.maxX.toFixed(2)}] y=[${box.minY.toFixed(2)},${box.maxY.toFixed(2)}]`);
        }
        for (const hb of headBoxes) {
          const ox = box.minX < hb.maxX && box.maxX > hb.minX;
          const oy = box.minY < hb.maxY && box.maxY > hb.minY;
          if (ox && oy) {
            errors.push(`SIGN_OVERLAP_GATE: Shot ${s.id} f=${f} '${sg.text}' overlaps character head`);
          }
        }
        signBoxes.push(box);
      }
      for (let i = 0; i < signBoxes.length; i++) {
        for (let j = i + 1; j < signBoxes.length; j++) {
          const a = signBoxes[i];
          const b = signBoxes[j];
          const ox = a.minX < b.maxX && a.maxX > b.minX;
          const vGap = Math.max(b.minY - a.maxY, a.minY - b.maxY);
          if (ox && vGap < 0.06) {
            errors.push(`SIGN_OVERLAP_GATE: Shot ${s.id} f=${f} '${a.text}' & '${b.text}' vGap=${vGap.toFixed(3)} < 0.06`);
          }
        }
      }
    }
  }

  const byGateShot = new Map<string, string>();
  for (const e of errors) {
    const k = e.replace(/f=\d+/g, "f=*").replace(/ndc=\([^)]+\)/g, "").replace(/x=\[[^\]]+\]/g, "").replace(/y=\[[^\]]+\]/g, "");
    if (!byGateShot.has(k)) byGateShot.set(k, e);
  }
  if (byGateShot.size > 0) {
    console.error(`PREFLIGHT GATES FAILED (${errors.length} total, ${byGateShot.size} unique patterns):`);
    for (const e of Array.from(byGateShot.values()).slice(0, 35)) console.error("  -", e);
    process.exit(1);
  } else {
    console.log(`PREFLIGHT GATES: PASS (0 ERRORS across ${TOTAL} frames, 8 shots, 6 gates)`);
  }
}

main();
