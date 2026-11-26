// Cast blocking across all 8 sets: grounded feet, beat expressions, one spoken-quote lip-sync.
import * as THREE from "three";
import { ActorPlacement } from "engine/chars/rig";
import { INK, Outfit, Pen, fxBurst } from "engine/chars/charparts";
import { clamp01 } from "engine/core/clock";
import { SET_X, WORLD } from "./constants";
import { SHOTS } from "./story";

export function actingRig(f: number, seed: number, energy = 1.0) {
  const t = f / 30;
  const breathY = Math.sin(t * 3.0 + seed) * 0.018 * energy;
  const swayZ = Math.sin(t * 1.6 + seed * 1.3) * 0.028 * energy;
  const scaleY = 1.0 + Math.sin(t * 3.0 + seed) * 0.016 * energy;
  const scaleX = 1.0 / Math.sqrt(scaleY);
  const headTilt = Math.sin(t * 2.1 + seed) * 0.042 * energy;
  const blinking = ((f + Math.floor(seed * 37)) % 82) >= 79;
  return { breathY, swayZ, scaleX, scaleY, headTilt, blinking };
}

export function placeGrounded(setX: number, x: number, z: number, surfaceY = WORLD.LEDGE_TOP_Y, hop = 0, breathY = 0): [number, number, number] {
  return [setX + x, surfaceY + WORLD.FOOT_CLEARANCE + Math.max(0, hop) + breathY, z];
}

const ENGINEER: Outfit = { jacket: "#e8a33d", vest: "#f6d76b", pants: "#343b46", boots: INK, hat: "hair", hair: "#3a2a1c", buttons: "#b8860b", build: "adult" };
const CITIZEN_L: Outfit = { jacket: "#7a3b3b", vest: "#e6dcc8", pants: "#2d333d", boots: INK, hat: "hair", hair: "#2d241e", build: "adult" };
const CITIZEN_R: Outfit = { jacket: "#3d6b4f", vest: "#dfd5c0", pants: "#2b2f38", boots: INK, hat: "hair", hair: "#6e4e37", build: "adult" };
const RESIDENT: Outfit = { jacket: "#8c3b3b", vest: "#efe3cc", pants: "#303542", boots: INK, hat: "hair", hair: "#8a8175", build: "adult" };
const OFFICIAL: Outfit = { jacket: "#2f3d5c", vest: "#e8e2d2", cravat: true, pants: "#252a35", boots: INK, hat: "hair", hair: "#4a4038", pocketChain: true, build: "stout" };
const DR_WHITE: Outfit = { jacket: "#e8e6dc", vest: "#f7f5ee", pants: "#4a4f58", boots: INK, hat: "hair", hair: "#c9c5bc", moustache: "#d6d2c8", build: "adult" };


// Velocity-gated locomotion helper: legs only move when the actor truly crosses the floor.
export function updateCharacterLocomotion(
  rig: THREE.Object3D,
  x: number, z: number, surfaceY: number,
  prev: { x: number; z: number }, dt: number, f: number, seed: number, hopOffset = 0
) {
  const vx = (x - prev.x) / Math.max(dt, 1 / 60);
  const vz = (z - prev.z) / Math.max(dt, 1 / 60);
  const isWalking = Math.hypot(vx, vz) > 0.08;
  const footLocalY = (rig.userData.footLocalY as number) ?? 0;
  const strideBob = isWalking ? Math.abs(Math.sin(f * 0.35 + seed)) * 0.04 : 0;
  const targetFootY = surfaceY + 0.012 + Math.max(0, hopOffset) + strideBob;
  rig.position.set(x, targetFootY - footLocalY, z);
  rig.userData.worldFootY = targetFootY;
  rig.userData.shotFloorY = surfaceY;
  rig.userData.isWalking = isWalking;
  const t = f / 30;
  rig.userData.upperBodyBreath = Math.sin(t * 2.8 + seed) * 0.016;
  rig.userData.headTilt = Math.sin(t * 1.9 + seed) * 0.04;
  rig.userData.blinking = ((f + Math.floor(seed * 37)) % 82) >= 79;
  prev.x = x; prev.z = z;
}

const shot = (id: number) => SHOTS.find((s) => s.id === id) ?? SHOTS[0];
const SY = WORLD.LEDGE_TOP_Y;

export function stageAt(shotId: number, f: number, voiceEnv: number[] = []): ActorPlacement[] {
  const rig = (seed: number) => actingRig(f, seed);
  const s = shot(shotId);
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const arc = Math.sin(u * Math.PI) * 0.18;

  if (shotId === 1) {
    const a = rig(11);
    return [{
      id: "engineer", outfit: ENGINEER,
      pos: placeGrounded(SET_X.RESERVOIR_DAM, 0.40 + arc, WORLD.ACTOR_FRONT_Z, SY, 0, a.breathY),
      floorY: SY,
      opts: {
        expr: u > 0.55 ? "smirk" : "neutral", prop: "pointUp", look: 0.2 - u * 0.4, lookY: 0.1, talk: 0,
        mode: "stand", phase: (f / 36) % 1, headTilt: a.headTilt * 10,
        tilt: a.headTilt * 6, blink: a.blinking ? 1 : 0, seed: 11,
      },
    }];
  }

  if (shotId === 2) {
    const l = rig(31), r = rig(32);
    return [
      {
        id: "citizen_l", outfit: CITIZEN_L,
        pos: placeGrounded(SET_X.LA_STREET, -0.80 + arc, WORLD.ACTOR_FRONT_Z, SY, 0, l.breathY), floorY: SY,
        opts: {
          expr: "alarm", prop: "quill", look: -0.6, lookY: -0.2, talk: 0,
          mode: "stand", phase: (f / 30) % 1, headTilt: l.headTilt * 10,
          tilt: Math.sin(f * 0.3) * 3, blink: l.blinking ? 1 : 0, seed: 31,
        },
      },
      {
        id: "citizen_r", outfit: CITIZEN_R,
        pos: placeGrounded(SET_X.LA_STREET, 0.25 + arc, WORLD.ACTOR_FRONT_Z, SY, 0, r.breathY), floorY: SY,
        opts: {
          expr: u > 0.7 ? "rage" : "alarm", prop: "cheer", look: 0.5, lookY: 0.1, talk: 0,
          mode: "stand", phase: (f / 12) % 1, headTilt: r.headTilt * 10,
          tilt: Math.sin(f * 0.25) * 3, blink: r.blinking ? 1 : 0, seed: 32,
        },
      },
    ];
  }

  if (shotId === 3) {
    const q = Math.floor(f / 8) * 8;
    const talk = (voiceEnv[q] ?? 0) * 0.55;
    const res = rig(41), eng = rig(11);
    return [
      {
        id: "resident", outfit: RESIDENT,
        pos: placeGrounded(SET_X.KITCHEN_SINK, -0.45 + arc, WORLD.ACTOR_FRONT_Z, SY, 0, res.breathY), floorY: SY,
        speaking: talk > 0.08,
        opts: {
          expr: u > 0.7 ? "nervous" : "rage", prop: "quill", look: 0.4, lookY: 0.1, talk,
          mode: "stand", phase: (f / 26) % 1, headTilt: res.headTilt * 10 + Math.sin(f * 0.4) * 2,
          tilt: Math.sin(f * 0.3) * 4, blink: res.blinking ? 1 : 0, seed: 41,
        },
      },
      {
        id: "engineer", outfit: ENGINEER,
        pos: placeGrounded(SET_X.KITCHEN_SINK, 0.35 + arc, WORLD.ACTOR_BACK_Z, SY, 0, eng.breathY), floorY: SY,
        opts: {
          expr: u > 0.6 ? "nervous" : "neutral", look: -0.5, lookY: 0, talk: 0,
          headTilt: eng.headTilt * 10, tilt: Math.sin(f * 0.12) * 2, blink: eng.blinking ? 1 : 0, seed: 11,
        },
      },
    ];
  }

  if (shotId === 4) {
    const a = rig(51);
    return [{
      id: "citizen_l", outfit: CITIZEN_L,
      pos: placeGrounded(SET_X.SUN_LAKE_WIDE, 0.0 + arc, WORLD.ACTOR_FRONT_Z, SY, 0, a.breathY), floorY: SY,
      opts: {
        expr: u > 0.72 ? "sly" : "stern", look: Math.sin(f * 0.08) * 0.5, lookY: 0.3, talk: 0,
        mode: "stand", phase: (f / 40) % 1, headTilt: a.headTilt * 10,
        tilt: Math.sin(f * 0.2) * 2, blink: a.blinking ? 1 : 0, seed: 51,
      },
    }];
  }

  if (shotId === 5) return [];

  if (shotId === 6) {
    const a = rig(61);
    return [{
      id: "official", outfit: OFFICIAL,
      pos: placeGrounded(SET_X.CITY_WAR_ROOM, 1.20, -1.20, SY, 0, a.breathY), floorY: SY,
      opts: {
        expr: u > 0.55 ? "alarm" : "neutral", prop: u > 0.55 ? "cheer" : "scroll",
        look: 0.4, lookY: 0.2, talk: 0, mode: "stand", phase: (f / 14) % 1,
        headTilt: a.headTilt * 10, tilt: Math.sin(f * 0.25) * 3, blink: a.blinking ? 1 : 0, seed: 61,
      },
    }];
  }

  const d = rig(71), e = rig(11);
  const split = s.a + (s.b - s.a) * 0.45;
  if (f >= split) return []; // 7B: zero characters behind the shade-ball carpet
  return [
    {
      id: "dr_white", outfit: DR_WHITE,
      pos: placeGrounded(shotId === 8 ? SET_X.RESERVOIR_DAM : SET_X.BIOLOGIST_LAB, -0.45 + arc, WORLD.ACTOR_FRONT_Z, SY, 0, d.breathY), floorY: SY,
      opts: {
        expr: u > 0.35 ? "grin" : "proud", prop: u > 0.35 ? "cheer" : null,
        look: 0.3, lookY: 0.1, talk: 0, mode: "stand", phase: (f / 44) % 1,
        headTilt: d.headTilt * 10, tilt: Math.sin(f * 0.16) * 2, blink: d.blinking ? 1 : 0, seed: 71,
      },
    },
    {
      id: "engineer", outfit: ENGINEER,
      pos: placeGrounded(SET_X.RESERVOIR_DAM, 0.35 + arc, WORLD.ACTOR_FRONT_Z, SY, 0, e.breathY), floorY: SY,
      opts: {
        expr: "grin", prop: "cheer", look: -0.3, lookY: 0.1, talk: 0, mode: "stand", phase: (f / 50) % 1,
        headTilt: e.headTilt * 10, tilt: Math.sin(f * 0.12) * 2, blink: e.blinking ? 1 : 0, seed: 11,
      },
    },
  ].slice(0, shotId === 7 ? 1 : 2); // lab beat: Dr. White only; finale: both presenters
}

export function fxAt(shotId: number, f: number) {
  if (shotId === 1) {
    return [{ id: "splash", pos: [SET_X.RESERVOIR_DAM - 1.2, WORLD.WATER_Y + 0.12, -2.1], scale: 0.30,
      key: `splash_${Math.round(f / 5)}`, draw: (p: Pen) => fxBurst(p, (f % 15) / 15, "#bfe9ff") }];
  }
  if (shotId === 5) {
    return [{ id: "fusion", pos: [SET_X.UNDERWATER_LAB, -1.25, -3.0], scale: 0.55,
      key: `fusion_${Math.round(f / 4)}`, draw: (p: Pen) => fxBurst(p, (f % 12) / 12, "#fecaca") }];
  }
  return [];
}
