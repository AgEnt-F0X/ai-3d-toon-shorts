// Universal Deterministic Animation & Micro-Acting Engine (src/anim.ts)
// Provides spring physics, eye-dart saccades, idle breathing, action curves,
// and 3D kinematic prop controllers for any historical short.
import * as THREE from "three";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const smoother = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };

const hash = (n: number, seed = 1) => {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------- 2D Character Micro-Acting Helpers ----------------

/** Deterministic eye-dart saccades: shifts gaze every ~10-18 frames with crisp holds (never floaty sine waves). */
export function saccadeAt(t: number, seed: number, baseLook = 0, baseLookY = 0, ampX = 0.35, ampY = 0.22): { look: number; lookY: number } {
  const slot = Math.floor(t * 2.4 + hash(seed, 3) * 10);
  const u = (t * 2.4 + hash(seed, 3) * 10) - slot;
  const k = smooth(u / 0.18); // rapid 2-frame eye snap, then hold
  const gx0 = (hash(slot - 1, seed) - 0.5) * 2 * ampX;
  const gx1 = (hash(slot, seed) - 0.5) * 2 * ampX;
  const gy0 = (hash(slot - 1, seed + 19) - 0.5) * 2 * ampY;
  const gy1 = (hash(slot, seed + 19) - 0.5) * 2 * ampY;
  return {
    look: baseLook + gx0 + (gx1 - gx0) * k,
    lookY: baseLookY + gy0 + (gy1 - gy0) * k,
  };
}

/** Continuous organic idle breathing & subtle postural sway so 'stand' characters never freeze. */
export function idleAlive(t: number, seed: number, talk = 0): { breathPhase: number; bodyTilt: number; headNod: number } {
  const ph = hash(seed, 7) * Math.PI * 2;
  const breath = Math.sin(t * 2.6 + ph) * 0.5 + 0.5;
  const sway = Math.sin(t * 1.35 + ph) * 1.1;
  const talkAccent = talk > 0.1 ? Math.sin(t * 19 + seed) * talk * 4.2 : 0;
  return {
    breathPhase: (t * 0.45 + hash(seed, 11)) % 1,
    bodyTilt: sway + talkAccent * 0.25,
    headNod: Math.cos(t * 1.8 + ph) * 1.8 + talkAccent,
  };
}

/** Underdamped spring impulse for prop swings, cane taps, mallet strikes, or shock recoils. */
export function springImpulse(t: number, tStart: number, freq = 14, damp = 5.5): number {
  const dt = t - tStart;
  if (dt <= 0 || dt > 1.5) return 0;
  return Math.exp(-damp * dt) * Math.sin(freq * dt);
}

/** Smooth 0 -> 1 -> 0 window curve for timed gestures (e.g., raising a prop between t0 and t1). */
export function windowCurve(t: number, tIn: number, tOut: number, fade = 0.18): number {
  if (t <= tIn - fade || t >= tOut + fade) return 0;
  const a = smooth((t - (tIn - fade)) / (2 * fade));
  const b = 1 - smooth((t - (tOut - fade)) / (2 * fade));
  return Math.min(a, b);
}

/** Progressive gag ramp (e.g., purpleLevel rising from t0 to t1 and holding). */
export function rampHold(t: number, tStart: number, dur = 0.65): number {
  return smooth((t - tStart) / Math.max(0.05, dur));
}

// ---------------- 3D World & Prop Kinematic Helpers ----------------

/** Applies buoyant 3-axis bobbing + wind pendulum sway to floating/flying/water 3D groups (balloons, ships, clouds, lanterns). */
export function applyBuoyancy(obj: THREE.Object3D, basePos: [number, number, number], t: number, ampY = 0.10, swayRad = 0.035, speed = 1.6, seed = 0) {
  const s = seed * 1.7;
  obj.position.set(
    basePos[0] + Math.sin(t * speed * 0.7 + s) * (ampY * 0.6),
    basePos[1] + Math.sin(t * speed + s) * ampY,
    basePos[2] + Math.cos(t * speed * 0.85 + s) * (ampY * 0.5)
  );
  obj.rotation.z = Math.sin(t * speed * 0.9 + s) * swayRad;
  obj.rotation.x = Math.cos(t * speed * 0.65 + s) * (swayRad * 0.7);
}

/** Bounces a 3D prop into place with overshoot (great for Beat 4/6 building assembly & cutaway reveals). */
export function applyDropBounce(obj: THREE.Object3D, targetY: number, dropHeight: number, t: number, tStart: number, dur = 0.45) {
  const u = clamp01((t - tStart) / dur);
  if (u <= 0) { obj.visible = false; return; }
  obj.visible = true;
  const ease = 1 - Math.pow(1 - u, 3);
  const bounce = Math.sin(u * Math.PI * 2.5) * Math.pow(1 - u, 2) * 0.18;
  obj.position.y = targetY + (1 - ease) * dropHeight + bounce * dropHeight;
  const sq = 1 + Math.sin(u * Math.PI * 3) * Math.pow(1 - u, 2) * 0.12;
  obj.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
}

/** Animates a stream of glowing HDR arrows along a 3D polyline path for Shot 6 ('You see,') Night-Blue mechanism reveals! */
export function updatePathArrows(arrows: THREE.Object3D[], waypoints: THREE.Vector3[], t: number, speed = 0.65) {
  if (waypoints.length < 2) return;
  const segs: { a: THREE.Vector3; b: THREE.Vector3; len: number }[] = [];
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const len = waypoints[i].distanceTo(waypoints[i + 1]);
    segs.push({ a: waypoints[i], b: waypoints[i + 1], len });
    totalLen += len;
  }
  arrows.forEach((ar, idx) => {
    const u = ((t * speed + idx / arrows.length) % 1) * totalLen;
    let acc = 0;
    for (const sg of segs) {
      if (u <= acc + sg.len || sg === segs[segs.length - 1]) {
        const localU = clamp01((u - acc) / Math.max(sg.len, 1e-4));
        ar.position.lerpVectors(sg.a, sg.b, localU);
        ar.lookAt(sg.b);
        break;
      }
      acc += sg.len;
    }
  });
}
