// Shared Engine: 3D -> 2D NDC Camera Framing, Headroom, Edge-Clip & Occlusion Checker (engine/check/check_framing.ts)
import * as THREE from "three";
import { V3 } from "../core/clock";
import { SolidBox, rayIntersectsBox, findCameraCollisions } from "../core/solids";
import { Cam } from "../camera/camera";
import { ShotDef } from "../camera/takes_api";
import { ActorPlacement, getActorLandmarks } from "../chars/rig";
import { CheckError } from "./check_logic";

export interface FramingCheckInput {
  totalFrames: number;
  shots: ShotDef[];
  solids: SolidBox[];
  stageAt: (shotId: number, f: number) => ActorPlacement[];
  camAt: (shotId: number, f: number) => Cam;
  stepFrames?: number;
}

export interface FramingCheckResult {
  passed: boolean;
  sampledFrames: number;
  errors: CheckError[];
  metrics: {
    headroomViolations: number;
    edgeClipViolations: number;
    captionBuriedViolations: number;
    occlusionViolations: number;
    cameraInSolidViolations: number;
    framingPassPct: number;
  };
}

export function checkFraming(input: FramingCheckInput): FramingCheckResult {
  const { totalFrames, shots, solids, stageAt, camAt, stepFrames = 5 } = input;
  const errors: CheckError[] = [];

  let headroomViolations = 0;
  let edgeClipViolations = 0;
  let captionBuriedViolations = 0;
  let occlusionViolations = 0;
  let cameraInSolidViolations = 0;
  let actorChecksTotal = 0;
  let actorChecksPassed = 0;
  let sampledFrames = 0;

  const threeCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.15, 1200);
  const ndcPoint = (p: V3): THREE.Vector3 => {
    const v = new THREE.Vector3(p[0], p[1], p[2]);
    v.project(threeCam);
    return v;
  };

  for (const s of shots) {
    for (let f = s.a; f < s.b; f += stepFrames) {
      sampledFrames++;
      const cam = camAt(s.id, f);
      threeCam.position.set(...cam.pos);
      threeCam.lookAt(...cam.look);
      threeCam.fov = cam.fov;
      threeCam.aspect = 1080 / 1920;
      if (Math.abs(cam.roll) > 1e-5) threeCam.rotateZ(cam.roll);
      threeCam.updateProjectionMatrix();
      threeCam.updateMatrixWorld();

      // 1. Camera inside SolidBox check
      const camInSolids = findCameraCollisions(cam.pos, solids, 0.15);
      for (const box of camInSolids) {
        cameraInSolidViolations++;
        errors.push({
          gate: "framing",
          frame: f,
          shotId: s.id,
          code: "CAMERA_INSIDE_SOLID",
          reason: `Camera at [${cam.pos.map((v) => v.toFixed(2)).join(", ")}] clipped inside SolidBox '${box.id}'`,
          details: { camPos: cam.pos, solidId: box.id, bounds: { min: box.min, max: box.max } },
        });
      }

      const placements = stageAt(s.id, f);
      for (const p of placements) {
        actorChecksTotal++;
        let actorPassed = true;
        const landmarks = getActorLandmarks(p);

        const ndcHeadTop = ndcPoint(landmarks.headTop);
        const ndcFace = ndcPoint(landmarks.faceCenter);
        const ndcFeet = ndcPoint(landmarks.feetBottom);
        const ndcShoulderL = ndcPoint(landmarks.leftShoulder);
        const ndcShoulderR = ndcPoint(landmarks.rightShoulder);

        // Discard actors far behind the camera
        if (ndcFace.z > 1.0) continue;

        // 2. Headroom Check: headTop.ndcY must not exceed 0.90
        if (ndcHeadTop.y > 0.90) {
          headroomViolations++;
          actorPassed = false;
          errors.push({
            gate: "framing",
            frame: f,
            shotId: s.id,
            actorId: p.id,
            code: "HEADROOM_CLIPPED",
            reason: `Actor '${p.id}' headTop NDC Y is ${ndcHeadTop.y.toFixed(3)} (limit: <= 0.90, head clipped by top frame edge!)`,
            details: { headTopNdcY: ndcHeadTop.y, margin: (0.90 - ndcHeadTop.y).toFixed(3) },
          });
        }

        // 3. Horizontal Edge Clip Check: shoulders within [-0.94, +0.94]
        if (!s.allowEdgeEntry) {
          const minX = Math.min(ndcShoulderL.x, ndcShoulderR.x);
          const maxX = Math.max(ndcShoulderL.x, ndcShoulderR.x);
          if (minX < -0.94 || maxX > 0.94) {
            edgeClipViolations++;
            actorPassed = false;
            errors.push({
              gate: "framing",
              frame: f,
              shotId: s.id,
              actorId: p.id,
              code: "EDGE_CLIPPED",
              reason: `Actor '${p.id}' shoulder clipped frame border: [${minX.toFixed(3)}, ${maxX.toFixed(3)}] (safe: [-0.94, 0.94])`,
              details: { minX, maxX },
            });
          }
        }

        // 4. Caption Zone Safety: speaking actor faceCenter must be >= -0.35
        if (landmarks.speaking && ndcFace.y < -0.35) {
          captionBuriedViolations++;
          actorPassed = false;
          errors.push({
            gate: "framing",
            frame: f,
            shotId: s.id,
            actorId: p.id,
            code: "FACE_BURIED_BEHIND_CAPTIONS",
            reason: `Speaking actor '${p.id}' faceCenter NDC Y is ${ndcFace.y.toFixed(3)} (< -0.35, obscured by lower subtitle bar!)`,
            details: { faceCenterNdcY: ndcFace.y },
          });
        }

        // 5. Prop Occlusion Raycast Check:
        // Ray from camera to actor.faceCenter must not hit any SolidBox flagged occludesActors !== false
        const rayOrigin: V3 = [...cam.pos];
        const rayTarget: V3 = [...landmarks.faceCenter];
        const dx = rayTarget[0] - rayOrigin[0];
        const dy = rayTarget[1] - rayOrigin[1];
        const dz = rayTarget[2] - rayOrigin[2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 0.1) {
          const dir: V3 = [dx / dist, dy / dist, dz / dist];
          for (const box of solids) {
            if (box.occludesActors === false) continue;
            const hitDist = rayIntersectsBox(rayOrigin, dir, dist - 0.20, box, 0.02);
            if (hitDist !== null && hitDist < dist - 0.25) {
              occlusionViolations++;
              actorPassed = false;
              errors.push({
                gate: "framing",
                frame: f,
                shotId: s.id,
                actorId: p.id,
                code: "PROP_FACE_OCCLUSION",
                reason: `Actor '${p.id}' faceCenter is occluded by foreground prop/solid '${box.id}' (hit at ${hitDist.toFixed(2)}m along ray, actor at ${dist.toFixed(2)}m)`,
                details: { occluderId: box.id, hitDist, actorDist: dist },
              });
              break; // one occlusion error per actor per frame
            }
          }
        }

        if (actorPassed) actorChecksPassed++;
      }
    }
  }

  const framingPassPct = actorChecksTotal > 0 ? (actorChecksPassed / actorChecksTotal) * 100 : 100;

  return {
    passed: errors.length === 0,
    sampledFrames,
    errors,
    metrics: {
      headroomViolations,
      edgeClipViolations,
      captionBuriedViolations,
      occlusionViolations,
      cameraInSolidViolations,
      framingPassPct: Number(framingPassPct.toFixed(1)),
    },
  };
}
