import * as THREE from "three";
import { ActorPlacement } from "engine/chars/rig";
import { INK, Outfit, Pen, fxBurst } from "engine/chars/charparts";
import { clamp01 } from "engine/core/clock";
import { SET_X, WORLD } from "./constants";
import { SHOTS } from "./story";

export function actingRig(f: number, seed: number) {
  const t = f / 30;
  return {
    breathY: Math.sin(t * 2.8 + seed) * 0.016,
    swayZ: Math.sin(t * 1.5 + seed * 1.3) * 0.022,
    headTilt: Math.sin(t * 1.9 + seed) * 0.04,
    blinking: ((f + Math.floor(seed * 37)) % 82) >= 79,
  };
}

export function updateCharacterLocomotion(
  rig: THREE.Object3D, x: number, z: number, surfaceY: number,
  prev: { x: number; z: number }, dt: number, f: number, seed: number
) {
  const speed = Math.hypot((x - prev.x) / Math.max(dt, 1/60), (z - prev.z) / Math.max(dt, 1/60));
  const isWalking = speed > 0.08;
  const footLocalY = (rig.userData.footLocalY as number) ?? 0;
  const bob = isWalking ? Math.abs(Math.sin(f * 0.35 + seed)) * 0.04 : 0;
  const targetY = surfaceY + WORLD.FOOT_CLEARANCE + bob + actingRig(f, seed).breathY;
  rig.position.set(x, targetY - footLocalY, z);
  rig.userData.worldFootY = targetY;
  rig.userData.shotFloorY = surfaceY;
  rig.userData.isWalking = isWalking;
  prev.x = x; prev.z = z;
}

const LANDOWNER: Outfit = { jacket:"#8b5a2b", vest:"#efe3cc", cravat:true, pants:"#3a322a", boots:INK, hat:"hair", hair:"#6b5741", buttons:"#d4a63b", build:"adult" };
const OFFICIAL: Outfit = { jacket:"#2f3d5c", vest:"#e8e2d2", cravat:true, pants:"#252a35", boots:INK, hat:"hair", hair:"#4a4038", pocketChain:true, build:"stout" };
const WORKER: Outfit = { jacket:"#f2efe6", vest:"#dce3ea", cravat:true, pants:"#2b303a", boots:INK, hat:"hair", hair:"#2d241e", build:"adult" };
const ENGINEER: Outfit = { jacket:"#e8a33d", vest:"#cfe3f2", pants:"#343b46", boots:INK, hat:"hair", hair:"#3a2a1c", buttons:"#b8860b", build:"adult" };

const placed = (set: number, x: number, z: number, surfaceY: number, breathY: number): [number,number,number] =>
  [set + x, surfaceY + WORLD.FOOT_CLEARANCE + breathY, z];

export function stageAt(shotId: number, f: number): ActorPlacement[] {
  const r = (seed: number) => actingRig(f, seed);
  const sd = SHOTS[shotId - 1];
  const u = clamp01((f - sd.a) / Math.max(1, sd.b - sd.a));
  const arc = Math.sin(u * Math.PI) * 0.12;
  if (shotId === 4) return [];
  if (shotId === 1) {
    const a = r(11);
    return [{ id:"worker", outfit:WORKER, pos:placed(SET_X.PLAZA,0.25+arc,0.9,0,a.breathY), floorY:0,
      opts:{ expr:"alarm", look:0.1, lookY:0.6, talk:0, mode:"stand", headTilt:a.headTilt*10, blink:a.blinking?1:0, seed:11 } }];
  }
  if (shotId === 2) {
    const a = r(21), b = r(22);
    return [
      { id:"official", outfit:OFFICIAL, pos:placed(SET_X.LOT,-1.05+arc,0.7,0,a.breathY), floorY:0,
        opts:{ expr:"stern", prop:"blueprint", look:0.6, talk:0, mode:"stand", headTilt:a.headTilt*10, blink:a.blinking?1:0, seed:21 } },
      { id:"landowner", outfit:LANDOWNER, pos:placed(SET_X.LOT,0.82+arc,0.7,0,b.breathY), floorY:0,
        opts:{ expr:"rage", prop:"scroll", look:-0.6, talk:0, mode:"stand", headTilt:b.headTilt*10, blink:b.blinking?1:0, seed:22 } },
    ];
  }
  if (shotId === 3) {
    const a = r(31), b = r(32);
    return [
      { id:"official", outfit:OFFICIAL, pos:placed(SET_X.COUNCIL,-0.20+arc,0.2,0,a.breathY), floorY:0,
        opts:{ expr:"grin", prop:"mallet", look:0.2, talk:0, mode:"stand",
          headTilt:a.headTilt*10, tilt:-12+Math.sin(f*0.12)*8, blink:a.blinking?1:0, seed:31 } },
      { id:"landowner", outfit:LANDOWNER, pos:placed(SET_X.COUNCIL,0.35+arc,0.2,0,b.breathY), floorY:0,
        opts:{ expr:"smirk", look:-0.3, talk:0, mode:"stand", headTilt:b.headTilt*10, blink:b.blinking?1:0, seed:32 } },
    ];
  }
  if (shotId === 5) {
    const a = r(51), b = r(52), c = r(53);
    return [
      { id:"worker_a", outfit:WORKER, pos:placed(SET_X.SOUNDPROOF,-0.75,-1.2,4.63,a.breathY), floorY:4.63,
        opts:{ expr:"smirk", prop:"quill", look:0.25, lookY:-0.2, talk:0, mode:"stand", headTilt:a.headTilt*10, blink:a.blinking?1:0, seed:51 } },
      { id:"worker_b", outfit:WORKER, pos:placed(SET_X.SOUNDPROOF,0.10+arc,-1.0,4.63,b.breathY), floorY:4.63,
        opts:{ expr:"neutral", prop:"scroll", look:-0.3, talk:0, mode:"stand", headTilt:b.headTilt*10, blink:b.blinking?1:0, seed:52 } },
      { id:"worker_c", outfit:WORKER, pos:placed(SET_X.SOUNDPROOF,0.80,-1.2,4.63,c.breathY), floorY:4.63,
        opts:{ expr:"grin", prop:"quill", look:0.1, lookY:-0.1, talk:0, mode:"stand", headTilt:c.headTilt*10, blink:c.blinking?1:0, seed:53 } },
    ];
  }
  if (shotId === 6) {
    const a = r(61);
    return [{ id:"worker", outfit:WORKER, pos:placed(SET_X.ELEVATOR,0.55+arc,0.3,0,a.breathY), floorY:0,
      opts:{ expr:"nervous", prop:"pointUp", look:0.5, talk:0, mode:"stand",
        headTilt:a.headTilt*10, tilt:Math.sin(f*0.09)*4, blink:a.blinking?1:0, seed:61 } }];
  }
  if (shotId === 7) {
    const a = r(71), b = r(72);
    return [
      { id:"landowner", outfit:LANDOWNER, pos:placed(SET_X.DIRECTORY,-1.02+arc,0.6,0,a.breathY), floorY:0,
        opts:{ expr:"grin", prop:"pointUp", look:0.5, talk:0, mode:"stand", headTilt:a.headTilt*10, blink:a.blinking?1:0, seed:71 } },
      { id:"worker", outfit:WORKER, pos:placed(SET_X.DIRECTORY,0.15+arc,0.6,0,b.breathY), floorY:0,
        opts:{ expr:"alarm", look:-0.4, talk:0, mode:"stand", headTilt:b.headTilt*10, blink:b.blinking?1:0, seed:72 } },
    ];
  }
  const a = r(81);
  return [{ id:"engineer", outfit:ENGINEER, pos:placed(SET_X.MIDAIR,-0.95+arc,0.8,0,a.breathY), floorY:0,
    opts:{ expr:"grin", prop:"pointUp", look:0.3, lookY:0.5, talk:0, mode:"stand", headTilt:a.headTilt*10, blink:a.blinking?1:0, seed:81 } }];
}

export function fxAt(shotId: number, f: number) {
  if (shotId === 6 && f > 120 && f < 170) {
    return [{ id:"ding", pos:[SET_X.ELEVATOR+1.20,3.25,-1.9], scale:0.35, key:`ding_${Math.round(f/4)}`, draw:(p:Pen)=>fxBurst(p,(f%16)/16,"#fde047") }];
  }
  return [];
}
