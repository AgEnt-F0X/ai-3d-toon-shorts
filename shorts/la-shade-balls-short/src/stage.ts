// Expressive 1939 Cast, Micro-Acting & Comic FX Cards (src/stage.ts)
import { ActorPlacement } from "engine/chars/rig";
import { INK, Outfit, Pen, fxBurst } from "engine/chars/charparts";
import { FLOOR_Y } from "./solids";
import { clamp01, smooth } from "engine/core/clock";
import { SHOTS } from "./timeline";

// 1939 UC Berkeley Period Costumes
export const GEORGE_DANTZIG: Outfit = {
  jacket: "#355c7d",
  vest: "#d6cbb8",
  cravat: true,
  pants: "#2b303a",
  boots: INK,
  hat: "hair",
  hair: "#4a3728",
  buttons: "#d4a63b",
  build: "adult",
};

export const PROF_NEYMAN: Outfit = {
  jacket: "#6b4f35",
  vest: "#e5d8c1",
  cravat: true,
  pocketChain: true,
  pants: "#3a322a",
  boots: INK,
  hat: "hair",
  hair: "#c8c4bc",
  moustache: "#9e988e",
  buttons: "#d4a63b",
  build: "stout",
};

export const CLASSMATE_A: Outfit = {
  jacket: "#7a3b3b",
  vest: "#e6dcc8",
  pants: "#2d333d",
  boots: INK,
  hat: "hair",
  hair: "#2d241e",
  build: "adult",
};

export const CLASSMATE_B: Outfit = {
  jacket: "#3d6b4f",
  vest: "#dfd5c0",
  pants: "#2b2f38",
  boots: INK,
  hat: "hair",
  hair: "#6e4e37",
  build: "adult",
};

export interface FxPlacement {
  id: string;
  pos: [number, number, number];
  scale: number;
  soft?: boolean;
  key: string;
  draw: (p: Pen) => void;
}

export function actingRig(f: number, seed: number, energy = 1.0) {
  const t = f / 30;
  const breathY = Math.sin(t * 3.1 + seed) * 0.022 * energy;
  const swayZ = Math.sin(t * 1.7 + seed * 1.3) * 0.032 * energy;
  const scaleY = 1.0 + Math.sin(t * 3.1 + seed) * 0.018 * energy;
  const scaleX = 1.0 / Math.sqrt(scaleY);
  const blinkCycle = ((f + Math.floor(seed * 37)) % 86);
  const blinking = blinkCycle >= 83;
  const headTilt = Math.sin(t * 2.3 + seed) * 0.045 * energy;
  return { breathY, swayZ, scaleX, scaleY, headTilt, blinking };
}

const shot = (id: number) => SHOTS.find((s) => s.id === id) ?? SHOTS[0];

export function stageAt(shotId: number, f: number, voiceEnv: number[] = []): ActorPlacement[] {
  void voiceEnv; // v3: no syllable-driven mouth flapping; emotional poses only
  const rig = (seed: number, energy = 1) => actingRig(f, seed, energy);

  if (shotId === 1) {
    const s = shot(1);
    const slide = smooth(clamp01((f - s.a) / 15));
    const g = rig(11);
    const n = rig(22);
    return [
      {
        id: "george",
        outfit: GEORGE_DANTZIG,
        pos: [-1.20 + slide * 0.92, FLOOR_Y + g.breathY, -2.85 + g.swayZ],
        floorY: FLOOR_Y,
        speaking: false,
        opts: {
          mode: f < s.a + 15 ? "walk" : "stand",
          phase: (f / 8) % 1,
          expr: f < s.a + 15 ? "alarm" : f > s.a + 80 ? "grin" : "nervous",
          prop: "scroll", look: 0.5 - slide * 0.2,
          lookY: f > s.a + 80 ? 0.2 : -0.1,
          talk: 0, headTilt: g.headTilt * 10 + (f < s.a + 15 ? 2 : 0),
          tilt: g.headTilt * 6, blink: g.blinking ? 1 : 0, seed: 11,
        },
      },
      {
        id: "neyman",
        outfit: PROF_NEYMAN,
        pos: [0.38, FLOOR_Y + n.breathY, -4.25 + n.swayZ],
        floorY: FLOOR_Y,
        opts: {
          expr: f > s.a + 80 ? "smirk" : "stern",
          prop: "pointUp", look: -0.6 + smooth(clamp01((f - s.a) / 120)) * 0.8,
          lookY: 0.1, talk: 0, headTilt: n.headTilt * 10 + Math.sin(f * 0.12) * 2,
          tilt: n.headTilt * 6, blink: n.blinking ? 1 : 0, seed: 22,
        },
      },
    ];
  }

  if (shotId === 2) {
    const s = shot(2);
    const g = rig(12);
    const l = rig(31);
    const r = rig(32);
    const writing = Math.floor((f - s.a) / 45) % 2 === 0;
    return [
      {
        id: "george",
        outfit: GEORGE_DANTZIG,
        pos: [Math.sin(f * 0.12) * 0.03, FLOOR_Y + g.breathY, -1.55 + g.swayZ],
        floorY: FLOOR_Y,
        speaking: false,
        opts: {
          expr: f > s.a + 95 ? "proud" : "nervous",
          prop: "quill", look: Math.sin(f * 0.07) * 0.4,
          lookY: writing ? -0.4 : 0.3,
          talk: 0, tilt: Math.sin(f * 0.45) * 2.5,
          headTilt: Math.sin(f * 0.3) * 2 + g.headTilt * 10,
          blink: g.blinking ? 1 : 0, seed: 12,
        },
      },
      {
        id: "classmate_l",
        outfit: CLASSMATE_A,
        pos: [-0.56, FLOOR_Y + l.breathY, -1.72 + l.swayZ],
        floorY: FLOOR_Y,
        opts: {
          expr: "neutral", mode: "walk", phase: (f / 55) % 1,
          look: 0.6 + Math.sin(f * 0.05) * 0.3, talk: 0,
          headTilt: l.headTilt * 10, blink: l.blinking ? 1 : 0, seed: 31,
        },
      },
      {
        id: "classmate_r",
        outfit: CLASSMATE_B,
        pos: [0.56, FLOOR_Y + r.breathY, -1.72 + r.swayZ],
        floorY: FLOOR_Y,
        opts: {
          expr: "neutral", mode: "walk", phase: (f / 60) % 1,
          look: -0.6 - Math.sin(f * 0.05) * 0.3, talk: 0,
          headTilt: r.headTilt * 10, blink: r.blinking ? 1 : 0, seed: 32,
        },
      },
    ];
  }

  if (shotId === 3) {
    const s = shot(3);
    const g = rig(13);
    const n = rig(23);
    const drop = smooth(clamp01((f - (s.b - 40)) / 35));
    const hunch = f < s.a + 90 ? -0.012 : 0;
    return [
      {
        id: "george",
        outfit: GEORGE_DANTZIG,
        pos: [19.52 + drop * 0.20, FLOOR_Y + g.breathY + hunch, -1.10 + g.swayZ],
        floorY: FLOOR_Y,
        speaking: false,
        opts: {
          expr: f < s.a + 90 ? "stern" : "nervous",
          prop: drop < 0.5 ? "scroll" : null,
          mode: drop > 0.6 && drop < 0.95 ? "stomp" : "stand",
          phase: (f / 10) % 1, look: 0.4, lookY: drop > 0.5 ? -0.3 : 0,
          talk: 0, tilt: Math.sin(f * 0.25) * 2,
          headTilt: g.headTilt * 10, blink: g.blinking ? 1 : 0, seed: 13,
        },
      },
      {
        id: "neyman",
        outfit: PROF_NEYMAN,
        pos: [20.30, FLOOR_Y + n.breathY, -2.95 + n.swayZ],
        floorY: FLOOR_Y,
        opts: {
          expr: drop > 0.6 ? "smirk" : "neutral",
          prop: "quill", look: -0.3, lookY: -0.2, talk: 0,
          headTilt: Math.sin(f * 0.08) * 3 + n.headTilt * 8,
          blink: n.blinking ? 1 : 0, seed: 23,
        },
      },
    ];
  }

  if (shotId === 4) {
    const s = shot(4);
    const g = rig(14);
    const startled = f >= s.b - 20;
    return [
      {
        id: "george",
        outfit: GEORGE_DANTZIG,
        pos: [19.65 + Math.sin(f * 0.09) * 0.02, FLOOR_Y + g.breathY - (startled ? 0 : 0.01), -1.10 + g.swayZ],
        floorY: FLOOR_Y,
        speaking: false,
        opts: {
          expr: startled ? "awe" : "nervous",
          prop: startled ? "cheer" : null,
          mode: startled ? "stomp" : "stand", phase: (f / 10) % 1,
          look: Math.sin(f * 0.06) * 0.7, lookY: startled ? 0.4 : 0,
          talk: 0, tilt: Math.sin(f * (startled ? 0.5 : 0.1)) * (startled ? 3 : 1.5),
          headTilt: g.headTilt * 10, blink: g.blinking ? 1 : 0, seed: 14,
        },
      },
    ];
  }

  if (shotId === 5) {
    const s = shot(5);
    const g = rig(15);
    const n = rig(25);
    const knock = f < s.a + 20;
    return [
      {
        id: "neyman",
        outfit: PROF_NEYMAN,
        pos: [-19.72, FLOOR_Y + n.breathY + (knock ? Math.sin(f * 1.6) * 0.015 : 0), -1.55 + n.swayZ],
        floorY: FLOOR_Y,
        speaking: false,
        opts: {
          expr: "laugh", prop: "scroll",
          look: -0.6 + Math.sin(f * 0.08) * 0.3, lookY: 0.15,
          mode: knock ? "stomp" : "stand", phase: (f / 8) % 1,
          talk: 0, tilt: Math.sin(f * 0.35) * 8,
          headTilt: n.headTilt * 10, blink: n.blinking ? 1 : 0, seed: 25,
        },
      },
      {
        id: "george",
        outfit: GEORGE_DANTZIG,
        pos: [-20.10 + smooth(clamp01((f - s.a) / 30)) * 0.14, FLOOR_Y + g.breathY, -3.05 + g.swayZ],
        floorY: FLOOR_Y,
        opts: {
          expr: f < s.a + 15 ? "awe" : "alarm",
          look: 0.6, lookY: 0.2, talk: 0,
          headTilt: g.headTilt * 10, tilt: g.headTilt * 6,
          blink: g.blinking ? 1 : 0, seed: 15,
        },
      },
    ];
  }

  if (shotId === 6) {
    const s = shot(6);
    const g = rig(16);
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    const unlockF = s.a + (s.b - s.a) * 0.62;
    const unlocked = f >= unlockF;
    return [
      {
        id: "george",
        outfit: GEORGE_DANTZIG,
        pos: [0.00, FLOOR_Y + g.breathY - (unlocked ? 0 : 0.012), -3.15 + g.swayZ],
        floorY: FLOOR_Y,
        speaking: false,
        opts: {
          expr: unlocked ? "proud" : "nervous",
          prop: unlocked ? "pointUp" : null,
          mode: unlocked && f < unlockF + 14 ? "stomp" : "stand",
          phase: (f / 12) % 1, look: 0, lookY: unlocked ? 0.5 : 0.2,
          talk: 0, tilt: Math.sin(f * 0.2) * 2,
          headTilt: g.headTilt * 10, blink: g.blinking ? 1 : 0, seed: 16,
        },
      },
    ];
  }

  const s = shot(7 + (f >= shot(8).a ? 1 : 0));
  const g = rig(17);
  const n = rig(27);
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  return [
    {
      id: "george",
      outfit: GEORGE_DANTZIG,
      pos: [-20.12, FLOOR_Y + g.breathY, -1.65 + g.swayZ],
      floorY: FLOOR_Y,
      speaking: false,
      opts: {
        expr: u > 0.45 ? "laugh" : "proud",
        mode: "walk", phase: (f / 50) % 1, prop: null,
        look: 0.5, lookY: 0.1, talk: 0,
        tilt: Math.sin(f * 0.12) * 2.5 + (u > 0.45 ? Math.sin(f * 0.4) * 2 : 0),
        headTilt: g.headTilt * 10, blink: g.blinking ? 1 : 0, seed: 17,
      },
    },
    {
      id: "neyman",
      outfit: PROF_NEYMAN,
      pos: [-19.56, FLOOR_Y + n.breathY, -1.85 + n.swayZ],
      floorY: FLOOR_Y,
      opts: {
        expr: u > 0.4 ? "grin" : "proud",
        mode: "walk", phase: (f / 60) % 1, prop: null,
        look: -0.5, lookY: 0.1, talk: 0,
        tilt: Math.sin(f * 0.1) * 2,
        headTilt: n.headTilt * 10, blink: n.blinking ? 1 : 0, seed: 27,
      },
    },
  ];
}

export function fxAt(shotId: number, f: number): FxPlacement[] {
  const s = shot(shotId);
  if (shotId === 1 && f < s.a + 24) {
    return [
      {
        id: "dust",
        pos: [-0.68, 0.06, -2.85],
        scale: 0.22,
        key: `dust_${Math.round(f / 4)}`,
        draw: (p) => fxBurst(p, (f % 8) / 8, "#d6cbb8"),
      },
    ];
  }
  return [];
}
