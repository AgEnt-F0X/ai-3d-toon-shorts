// 1940s Cast, Consistent Hand-Locked Props & Soft White Steam FX — Rooftop Fake Town v2 (src/cast.ts)
import { ActorPlacement, talkAt } from "engine/chars/rig";
import { INK, Outfit, Pen } from "engine/chars/charparts";
import { clamp01 } from "engine/core/clock";
import { FLOOR_Y, ZONE_X } from "./constants";
import { SHOTS } from "./story";

export const DESIGNER: Outfit = {
  jacket: "#f5efe0",
  vest: "#78350f",
  suspenders: true,
  glasses: true,
  pants: "#334155",
  boots: INK,
  hat: "bowler_hat",
  build: "adult",
};

export const workerOutfit = (variant: 0 | 1 | 2): Outfit => {
  const shirts = ["#1d4ed8", "#0f766e", "#b45309"];
  const caps = ["#dc2626", "#334155", "#eab308"];
  return {
    jacket: shirts[variant],
    vest: "#93c5fd",
    suspenders: true,
    pants: "#1e3a8a",
    boots: "#291d14",
    hat: "cap",
    cap: caps[variant],
    build: "adult",
  };
};

export const ENGINEER: Outfit = {
  jacket: "#6b705c",
  vest: "#fef3c7",
  tie: "#451a03",
  pants: "#3f4238",
  boots: INK,
  hat: "cap",
  cap: "#4a4e3d",
  build: "adult",
};

export const PILOT: Outfit = {
  jacket: "#7c2d12",
  vest: "#fef3c7",
  cravat: true,
  pants: "#451a03",
  boots: INK,
  hat: "aviator",
  cap: "#5c3520",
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

const shot = (id: number) => SHOTS.find((s) => s.id === id) ?? SHOTS[0];
const blinkAt = (f: number, seed: number) => (((f + Math.floor(seed * 37)) % 88) >= 85 ? 1 : 0);

// Clean crisp comic white steam puff with gentle slate outline (no dark starburst spikes, visible over bright sky!)
const drawSoftSteamPuff = (p: Pen, t: number) => {
  const g = p.g;
  const alpha = Math.sin(clamp01(t) * Math.PI);
  if (alpha < 0.05) return;
  g.save();
  g.globalAlpha = Math.min(1.0, alpha * 1.15);
  const dy = -t * 58;
  const sc = 0.78 + t * 0.36;
  const puffs = [
    [250, 295, 44 * sc],
    [212, 276, 32 * sc],
    [290, 276, 34 * sc],
    [250, 244, 38 * sc],
  ];
  g.fillStyle = "#64748b";
  for (const [cx, cy, r] of puffs) {
    g.beginPath(); g.arc(cx, cy + dy, r + 5, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "#ffffff";
  for (const [cx, cy, r] of puffs) {
    g.beginPath(); g.arc(cx, cy + dy, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
};

export function stageAt(shotId: number, f: number, voiceEnv: number[] = []): ActorPlacement[] {
  const envTalk = talkAt(f) * 0.65;
  void voiceEnv;

  if (shotId === 1) {
    // Zone 1 (X = 0): Engineer walks cleanly in foreground (z = -2.45), >= 2.2m clear of red 4-wheel car (z = -4.85)!
    const s = shot(1);
    const u = clamp01((f - s.a) / 55);
    const walking = f < s.a + 55;
    return [
      {
        id: "z1_engineer",
        outfit: ENGINEER,
        pos: [ZONE_X.Z1_ROOF_REVEAL - 0.65 + u * 0.35, FLOOR_Y, -2.45],
        floorY: FLOOR_Y,
        seed: 101,
        speaking: true,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          facing: 1,
          expr: "grin",
          prop: "blueprint",
          look: 0.45,
          talk: envTalk,
          blink: blinkAt(f, 101),
          seed: 101,
        },
      },
    ];
  }

  if (shotId === 2) {
    // Zone 2 (X = 120): Enclosed hangar! Workers in foreground lane z = -2.35 (>= 2.1m ahead of plane wings at z = -4.5.. -5.6!)
    const s = shot(2);
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    return [
      {
        id: "z2_worker_a",
        outfit: workerOutfit(0),
        pos: [ZONE_X.Z2_HANGAR - 0.95, FLOOR_Y, -2.35 + u * 0.15],
        floorY: FLOOR_Y,
        seed: 201,
        opts: {
          mode: "stand",
          expr: "stern",
          prop: "wrench",
          propAmt: u * 3.0,
          facing: 1,
          look: 0.45,
          blink: blinkAt(f, 201),
          seed: 201,
        },
      },
      {
        id: "z2_worker_b",
        outfit: workerOutfit(1),
        pos: [ZONE_X.Z2_HANGAR + 0.95, FLOOR_Y, -2.45 - u * 0.12],
        floorY: FLOOR_Y,
        seed: 202,
        opts: {
          mode: "stand",
          expr: "stern",
          prop: "wrench",
          propAmt: u * 2.6 + 0.5,
          facing: -1,
          look: -0.45,
          blink: blinkAt(f, 202),
          seed: 202,
        },
      },
    ];
  }

  if (shotId === 3) {
    // Zone 3 (X = 240): Designer keeps CONSISTENT rolled blueprint (ZERO 1-frame teleport!), directing flip-up lawn cottage!
    const s = shot(3);
    const walkU = clamp01((f - s.a) / 55);
    const walking = f < s.a + 55;
    return [
      {
        id: "z3_designer",
        outfit: DESIGNER,
        pos: [ZONE_X.Z3_HOLLYWOOD_SET - 0.85 + walkU * 0.45, FLOOR_Y, -2.55],
        floorY: FLOOR_Y,
        seed: 301,
        speaking: true,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          facing: 1,
          expr: "grin",
          prop: "blueprint",
          look: 0.45,
          talk: envTalk,
          blink: blinkAt(f, 301),
          seed: 301,
        },
      },
    ];
  }

  if (shotId === 4) {
    // Zone 4 (X = 360): Designer cleanly between <6 FT house & waist-high red hydrant exhaust vent
    const s = shot(4);
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    return [
      {
        id: "z4_designer",
        outfit: DESIGNER,
        pos: [ZONE_X.Z4_MINI_PROPS + 0.46, FLOOR_Y, -2.90],
        floorY: FLOOR_Y,
        seed: 401,
        opts: {
          mode: "stand",
          expr: f > s.a + 80 ? "grin" : "smirk",
          prop: "brush",
          propAmt: u * 3.0,
          facing: 1,
          look: 0.45,
          blink: blinkAt(f, 401),
          seed: 401,
        },
      },
    ];
  }

  if (shotId === 5) {
    // Zone 5 (X = 480): STRICT Z-SEPARATION! Workers in foreground floor z = -2.25 (>= 2.2m clear of rear plane at z = -4.55!)
    const s = shot(5);
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    return [
      {
        id: "z5_worker_a",
        outfit: workerOutfit(0),
        pos: [ZONE_X.Z5_CUTAWAY - 1.05 + u * 0.45, FLOOR_Y, -2.25],
        floorY: FLOOR_Y,
        seed: 501,
        opts: {
          mode: "walk",
          phase: ((f - s.a) * 0.075) % 1,
          facing: 1,
          expr: "stern",
          prop: "wrench",
          propAmt: u * 3.0,
          look: 0.40,
          blink: blinkAt(f, 501),
          seed: 501,
        },
      },
      {
        id: "z5_worker_b",
        outfit: workerOutfit(2),
        pos: [ZONE_X.Z5_CUTAWAY + 1.05 - u * 0.30, FLOOR_Y, -2.25],
        floorY: FLOOR_Y,
        seed: 502,
        opts: {
          mode: "stand",
          expr: "stern",
          prop: "wrench",
          propAmt: u * 3.4,
          facing: -1,
          look: -0.40,
          blink: blinkAt(f, 502),
          seed: 502,
        },
      },
    ];
  }

  if (shotId === 6) {
    // Zone 6 (X = 600): "FAKE RESIDENTS ON BREAK" — workers stroll casually down mini street towering over tiny roofs!
    const s = shot(6);
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    return [
      {
        id: "z6_worker_a",
        outfit: workerOutfit(0),
        pos: [ZONE_X.Z6_GIANT_NEIGHBORS - 0.52, FLOOR_Y, -3.70 + u * 0.90],
        floorY: FLOOR_Y,
        seed: 601,
        speaking: true,
        opts: {
          mode: "walk",
          phase: ((f - s.a) * 0.095) % 1,
          expr: "grin",
          look: -0.35,
          lookY: -0.25,
          talk: envTalk,
          blink: blinkAt(f, 601),
          seed: 601,
        },
      },
      {
        id: "z6_worker_b",
        outfit: workerOutfit(1),
        pos: [ZONE_X.Z6_GIANT_NEIGHBORS + 0.52, FLOOR_Y, -4.00 + u * 0.85],
        floorY: FLOOR_Y,
        seed: 602,
        opts: {
          mode: "walk",
          phase: ((f - s.a) * 0.095 + 0.45) % 1,
          expr: "smirk",
          prop: "coffee",
          look: 0.35,
          lookY: -0.25,
          blink: blinkAt(f, 602),
          seed: 602,
        },
      },
    ];
  }

  if (shotId === 7) {
    // Zone 7 (X = 720): >= 1.45m horizontal separation between strolling workers (NO wrench near partner chin!)
    const s = shot(7);
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    return [
      {
        id: "z7_worker_a",
        outfit: workerOutfit(1),
        pos: [ZONE_X.Z7_SYNTHETIC_ST - 0.85 + u * 0.20, FLOOR_Y, -3.65 + u * 0.65],
        floorY: FLOOR_Y,
        seed: 701,
        opts: {
          mode: "walk",
          phase: ((f - s.a) * 0.09) % 1,
          facing: 1,
          expr: "grin",
          prop: "coffee",
          look: 0.45,
          blink: blinkAt(f, 701),
          seed: 701,
        },
      },
      {
        id: "z7_worker_b",
        outfit: workerOutfit(2),
        pos: [ZONE_X.Z7_SYNTHETIC_ST + 0.62 - u * 0.15, FLOOR_Y, -3.85 + u * 0.55],
        floorY: FLOOR_Y,
        seed: 702,
        opts: {
          mode: "walk",
          phase: ((f - s.a) * 0.09 + 0.5) % 1,
          facing: -1,
          expr: "proud",
          look: -0.35,
          blink: blinkAt(f, 702),
          seed: 702,
        },
      },
    ];
  }

  // Zone 8 (X = 840): Foreground rooftop edge ("shh!" worker + nodding designer) + overhead seated cockpit pilot!
  const s = shot(8);
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const planeX = ZONE_X.Z8_SECRET_FINALE - 1.35 + u * 2.70;
  return [
    {
      id: "z8_worker_shh",
      outfit: workerOutfit(0),
      pos: [ZONE_X.Z8_SECRET_FINALE - 0.46, FLOOR_Y, -2.85],
      floorY: FLOOR_Y,
      seed: 801,
      opts: {
        mode: "stand",
        expr: "smirk",
        prop: "shh",
        propAmt: 1.0,
        headTilt: Math.sin(f * 0.12) * 3,
        look: 0.08,
        blink: blinkAt(f, 801),
        seed: 801,
      },
    },
    {
      id: "z8_designer_proud",
      outfit: DESIGNER,
      pos: [ZONE_X.Z8_SECRET_FINALE + 0.48, FLOOR_Y, -2.95],
      floorY: FLOOR_Y,
      seed: 802,
      opts: {
        mode: "stand",
        expr: "grin",
        prop: "blueprint",
        headTilt: Math.sin(f * 0.14 + 1.0) * 5,
        look: -0.15,
        lookY: 0.35,
        blink: blinkAt(f, 802),
        seed: 802,
      },
    },
    {
      id: "z8_pilot",
      outfit: PILOT,
      // Seated INSIDE opaque fuselage hull + domed cockpit glass (y = 2.02 plane base -> pilot feet enclosed at 2.15!)
      pos: [planeX + 0.08, 2.26 + Math.sin(u * Math.PI * 2) * 0.05, -4.65],
      floorY: 2.26,
      airborne: true,
      scale: 0.54,
      seed: 803,
      opts: {
        mode: "stand",
        expr: "nervous",
        facing: 1,
        look: 0.25,
        lookY: -0.60,
        headTilt: Math.sin(f * 0.20) * 6,
        blink: blinkAt(f, 803),
        seed: 803,
      },
    },
  ];
}

export function fxAt(shotId: number, f: number): FxPlacement[] {
  const s = shot(shotId);
  const out: FxPlacement[] = [];

  if (shotId === 4 && f >= s.a + 55) {
    // Soft rising white steam puffs (zero dark starburst spikes!) above waist-high hydrant nozzle
    const t = ((f - (s.a + 55)) % 42) / 42;
    out.push({
      id: "fx_z4_hydrant_steam",
      pos: [ZONE_X.Z4_MINI_PROPS + 1.22, 1.05 + t * 0.36, -2.92],
      scale: 0.72 + t * 0.18,
      soft: false,
      key: `z4_steam_${Math.round(t * 14)}`,
      draw: (p) => drawSoftSteamPuff(p, t),
    });
  }

  return out;
}
