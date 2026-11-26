// Shared Engine: Grounding, Facing, Micro-Acting & 3D Kinematic Staging (engine/core/staging.ts)
import * as THREE from "three";
import { V3, clamp01, smooth, hash } from "./clock";

export interface LiveRigPose {
  breathPhase: number;
  bodyTilt: number;
  headNod: number;
  squashY: number;
  scaleX: number;
  bounceY: number;
}

/**
 * Continuous organic idle breathing, postural sway & talk bounce built into the engine by default
 * so no character ever produces dead/frozen frames.
 */
export function liveRigTransform(t: number, seed: number, talk = 0): LiveRigPose {
  const ph = hash(seed, 7) * Math.PI * 2;
  const breath = Math.sin(t * 2.6 + ph) * 0.5 + 0.5;
  const sway = Math.sin(t * 1.35 + ph) * 1.1;
  const talkAccent = talk > 0.1 ? Math.sin(t * 19 + seed) * talk * 4.2 : 0;
  const squashY = 1.0 + (breath - 0.5) * 0.018 + talk * 0.032;
  const scaleX = 1.0 / Math.sqrt(squashY);
  const bounceY = Math.abs(Math.sin(t * 14 + seed)) * talk * 0.016 + (breath - 0.5) * 0.008;
  return {
    breathPhase: (t * 0.45 + hash(seed, 11)) % 1,
    bodyTilt: sway + talkAccent * 0.25,
    headNod: Math.cos(t * 1.8 + ph) * 1.8 + talkAccent,
    squashY,
    scaleX,
    bounceY,
  };
}

/** Backward-compatible alias for idleAlive. */
export function idleAlive(t: number, seed: number, talk = 0): { breathPhase: number; bodyTilt: number; headNod: number } {
  const p = liveRigTransform(t, seed, talk);
  return { breathPhase: p.breathPhase, bodyTilt: p.bodyTilt, headNod: p.headNod };
}

/** Deterministic eye-dart saccades: shifts gaze every ~10-18 frames with crisp holds. */
export function saccadeAt(
  t: number,
  seed: number,
  baseLook = 0,
  baseLookY = 0,
  ampX = 0.35,
  ampY = 0.22
): { look: number; lookY: number } {
  const slot = Math.floor(t * 2.4 + hash(seed, 3) * 10);
  const u = (t * 2.4 + hash(seed, 3) * 10) - slot;
  const k = smooth(u / 0.18); // rapid ~2-frame eye snap, then hold
  const gx0 = (hash(slot - 1, seed) - 0.5) * 2 * ampX;
  const gx1 = (hash(slot, seed) - 0.5) * 2 * ampX;
  const gy0 = (hash(slot - 1, seed + 19) - 0.5) * 2 * ampY;
  const gy1 = (hash(slot, seed + 19) - 0.5) * 2 * ampY;
  return {
    look: baseLook + gx0 + (gx1 - gx0) * k,
    lookY: baseLookY + gy0 + (gy1 - gy0) * k,
  };
}

/** Computes character facing sign (-1 = left, 1 = right, 0 = front) toward a world target point. */
export function facingTowards(actorPos: V3, targetPos: V3, deadZone = 0.15): -1 | 0 | 1 {
  const dx = targetPos[0] - actorPos[0];
  if (Math.abs(dx) < deadZone) return 0;
  return dx > 0 ? 1 : -1;
}

/** Checks if grounded character Y deviates from floorY beyond tolerance (0.03 default). */
export function isGrounded(y: number, floorY = 0, tolerance = 0.03): boolean {
  return Math.abs(y - floorY) <= tolerance;
}

/** Applies buoyant 3-axis bobbing + wind pendulum sway to floating/flying/water 3D groups. */
export function applyBuoyancy(
  obj: THREE.Object3D,
  basePos: V3,
  t: number,
  ampY = 0.10,
  swayRad = 0.035,
  speed = 1.6,
  seed = 0
): void {
  const s = seed * 1.7;
  obj.position.set(
    basePos[0] + Math.sin(t * speed * 0.7 + s) * (ampY * 0.6),
    basePos[1] + Math.sin(t * speed + s) * ampY,
    basePos[2] + Math.cos(t * speed * 0.85 + s) * (ampY * 0.5)
  );
  obj.rotation.z = Math.sin(t * speed * 0.9 + s) * swayRad;
  obj.rotation.x = Math.cos(t * speed * 0.65 + s) * (swayRad * 0.7);
}

/** Bounces a 3D prop into place with overshoot for building assembly & cutaway reveals. */
export function applyDropBounce(
  obj: THREE.Object3D,
  targetY: number,
  dropHeight: number,
  t: number,
  tStart: number,
  dur = 0.45
): void {
  const u = clamp01((t - tStart) / dur);
  if (u <= 0) { obj.visible = false; return; }
  obj.visible = true;
  const ease = 1 - Math.pow(1 - u, 3);
  const bounce = Math.sin(u * Math.PI * 2.5) * Math.pow(1 - u, 2) * 0.18;
  obj.position.y = targetY + (1 - ease) * dropHeight + bounce * dropHeight;
  const sq = 1 + Math.sin(u * Math.PI * 3) * Math.pow(1 - u, 2) * 0.12;
  obj.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
}

/** Animates a stream of glowing HDR arrows along a 3D polyline path for Night-Blue mechanism reveals. */
export function updatePathArrows(
  arrows: THREE.Object3D[],
  waypoints: THREE.Vector3[],
  t: number,
  speed = 0.65
): void {
  if (waypoints.length < 2) return;
  const segs: { a: THREE.Vector3; b: THREE.Vector3; len: number }[] = [];
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const len = waypoints[i].distanceTo(waypoints[i + 1]);
    segs.push({ a: waypoints[i], b: waypoints[i + 1], len });
    totalLen += len;
  }
  if (totalLen < 0.001) return;

  for (let i = 0; i < arrows.length; i++) {
    const u = ((t * speed) + i / arrows.length) % 1;
    let d = u * totalLen;
    let cur = segs[0];
    for (const s of segs) {
      if (d <= s.len || s === segs[segs.length - 1]) { cur = s; break; }
      d -= s.len;
    }
    const localU = clamp01(d / Math.max(0.001, cur.len));
    arrows[i].position.lerpVectors(cur.a, cur.b, localU);
    arrows[i].lookAt(cur.b);
    const pulse = 0.85 + 0.25 * Math.sin(u * Math.PI);
    arrows[i].scale.setScalar(pulse);
  }
}
