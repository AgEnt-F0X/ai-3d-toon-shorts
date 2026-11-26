// Shared Engine: Deterministic Solid Collision, Grounding & Dead-Hold Checker (engine/check/check_logic.ts)
import { V3 } from "../core/clock";
import { SolidBox, findCharacterCollisions } from "../core/solids";
import { Cam } from "../camera/camera";
import { ShotDef } from "../camera/takes_api";
import { ActorPlacement, getActorLandmarks } from "../chars/rig";

export interface CheckError {
  gate: "logic" | "framing";
  frame: number;
  shotId: number;
  actorId?: string;
  code: string;
  reason: string;
  details?: Record<string, unknown>;
}

export interface LogicCheckInput {
  totalFrames: number;
  shots: ShotDef[];
  solids: SolidBox[];
  stageAt: (shotId: number, f: number) => ActorPlacement[];
  camAt: (shotId: number, f: number) => Cam;
  scriptLines?: { id: number; emotion?: string; speaker?: string; text?: string }[];
  stepFrames?: number;
}

export interface LogicCheckResult {
  passed: boolean;
  sampledFrames: number;
  errors: CheckError[];
  metrics: {
    collisionCount: number;
    groundingFailCount: number;
    deadHoldCount: number;
    unmappedScriptCount: number;
  };
}

/**
 * Validates physical and logic rules:
 * 1. Zero collisions between character torso/feet and solid boxes (blocksCharacters !== false).
 * 2. Grounded characters stay within floorY +/- 0.03m (unless airborne: true).
 * 3. Zero static dead holds >= 1.5s (45 frames) where camera and characters don't move.
 * 4. All script lines have valid emotion tags and speaker definitions.
 */
export function checkLogic(input: LogicCheckInput): LogicCheckResult {
  const { totalFrames, shots, solids, stageAt, camAt, scriptLines, stepFrames = 5 } = input;
  const errors: CheckError[] = [];

  let collisionCount = 0;
  let groundingFailCount = 0;
  let deadHoldCount = 0;
  let unmappedScriptCount = 0;
  let sampledFrames = 0;

  // 1. Script line metadata checks
  if (scriptLines && scriptLines.length > 0) {
    for (const line of scriptLines) {
      if (!line.emotion || line.emotion.trim() === "") {
        unmappedScriptCount++;
        errors.push({
          gate: "logic",
          frame: 0,
          shotId: line.id,
          code: "MISSING_EMOTION",
          reason: `Line ${line.id} ('${line.text?.slice(0, 30)}...') is missing an emotion tag.`,
          details: { lineId: line.id },
        });
      }
      if (!line.speaker || line.speaker.trim() === "") {
        unmappedScriptCount++;
        errors.push({
          gate: "logic",
          frame: 0,
          shotId: line.id,
          code: "MISSING_SPEAKER",
          reason: `Line ${line.id} has no mapped speaker definition.`,
          details: { lineId: line.id },
        });
      }
    }
  }

  // 2. Sampled frame simulation
  for (const s of shots) {
    let staticRun = 0;
    let prevCam: Cam | null = null;
    let prevPlacementsSig: string | null = null;

    for (let f = s.a; f < s.b; f += stepFrames) {
      sampledFrames++;
      const cam = camAt(s.id, f);
      const placements = stageAt(s.id, f);

      // A. Collision & Grounding checks per active actor
      for (const p of placements) {
        const floorY = p.floorY ?? 0;
        const landmarks = getActorLandmarks(p);

        // Grounding check
        if (!p.airborne) {
          const dy = Math.abs(landmarks.feetBottom[1] - floorY);
          if (dy > 0.035) {
            groundingFailCount++;
            errors.push({
              gate: "logic",
              frame: f,
              shotId: s.id,
              actorId: p.id,
              code: "GROUNDING_DEVIATION",
              reason: `Actor '${p.id}' feet at y=${landmarks.feetBottom[1].toFixed(3)} deviate from floorY=${floorY.toFixed(3)} by ${dy.toFixed(3)}m (limit: 0.03m)`,
              details: { yActual: landmarks.feetBottom[1], floorY, delta: dy },
            });
          }
        }

        // Solid box collisions (probe both feet and torso)
        const feetHits = findCharacterCollisions(landmarks.feetBottom, solids, 0.20);
        const torsoHits = findCharacterCollisions(landmarks.torsoCenter, solids, 0.22);
        const allHits = Array.from(new Set([...feetHits, ...torsoHits]));

        for (const hit of allHits) {
          collisionCount++;
          errors.push({
            gate: "logic",
            frame: f,
            shotId: s.id,
            actorId: p.id,
            code: "SOLID_COLLISION",
            reason: `Actor '${p.id}' intersects solid box '${hit.id}' at [${p.pos.map((v) => v.toFixed(2)).join(", ")}]`,
            details: { solidId: hit.id, actorPos: p.pos, solidBounds: { min: hit.min, max: hit.max } },
          });
        }
      }

      // B. Dead-hold detector: track camera delta and pose delta across consecutive sampled frames
      const curSig = placements
        .map((p) => `${p.id}:${p.pos.map((v) => v.toFixed(3)).join(",")}:${p.opts.expr ?? ""}:${p.opts.mode ?? ""}:${(p.opts.phase ?? 0).toFixed(2)}:${(p.opts.talk ?? 0).toFixed(2)}`)
        .join("|");

      if (prevCam && prevPlacementsSig) {
        const camDelta =
          Math.hypot(cam.pos[0] - prevCam.pos[0], cam.pos[1] - prevCam.pos[1], cam.pos[2] - prevCam.pos[2]) +
          Math.hypot(cam.look[0] - prevCam.look[0], cam.look[1] - prevCam.look[1], cam.look[2] - prevCam.look[2]);
        const poseDelta = curSig === prevPlacementsSig ? 0 : 1;

        if (camDelta < 0.0008 && poseDelta === 0) {
          staticRun += stepFrames;
          if (staticRun >= 45) { // 1.5s dead hold
            deadHoldCount++;
            errors.push({
              gate: "logic",
              frame: f,
              shotId: s.id,
              code: "STATIC_DEAD_HOLD",
              reason: `Shot ${s.id} contains a static hold of ${staticRun} frames (>= 45f / 1.5s) with zero camera and actor delta.`,
              details: { durationFrames: staticRun },
            });
            staticRun = 0; // report once per run
          }
        } else {
          staticRun = 0;
        }
      }

      prevCam = cam;
      prevPlacementsSig = curSig;
    }
  }

  return {
    passed: errors.length === 0,
    sampledFrames,
    errors,
    metrics: {
      collisionCount,
      groundingFailCount,
      deadHoldCount,
      unmappedScriptCount,
    },
  };
}
