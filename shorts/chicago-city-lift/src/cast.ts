// 5 Distinct 1860s Outfits, Hand-Locked Props, Grounded Blocking & Anchored FX (src/cast.ts)
import { ActorPlacement, talkAt } from "engine/chars/rig";
import { INK, Outfit, Pen, fxBurst, fxSplashBurst } from "engine/chars/charparts";
import { clamp01 } from "engine/core/clock";
import { FLOOR_Y, ZONE_X } from "./constants";
import { SHOTS } from "./story";

// 5 Period-Accurate 1860s Chicago Outfits
export const CHIEF_ENGINEER: Outfit = {
  jacket: "#334155",
  vest: "#d6b98c",
  cravat: true,
  glasses: true,
  pocketChain: true,
  pants: "#1e293b",
  boots: INK,
  hat: "top_hat",
  buttons: "#eab308",
  build: "adult",
};

export const FOREMAN: Outfit = {
  jacket: "#78350f",
  vest: "#fef3c7",
  pants: "#292524",
  boots: "#1c1917",
  hat: "cap",
  cap: "#44403c",
  moustache: "#451a03",
  build: "stout",
};

export const workerOutfit = (variant: 0 | 1 | 2): Outfit => {
  const shirts = ["#f1f5f9", "#e7e5e4", "#d6d3d1"];
  const caps = ["#475569", "#78350f", "#3f3f46"];
  return {
    jacket: shirts[variant],
    suspenders: true,
    pants: "#334155",
    boots: "#291d14",
    hat: "cap",
    cap: caps[variant],
    build: "adult",
  };
};

export const GUEST: Outfit = {
  jacket: "#7f1d1d",
  vest: "#f8fafc",
  cravat: true,
  pocketChain: true,
  pants: "#1e293b",
  boots: INK,
  hat: "top_hat",
  buttons: "#eab308",
  build: "adult",
};

export const townspersonOutfit = (muddy = false): Outfit => ({
  jacket: "#4d7c0f",
  vest: "#e2e8f0",
  pants: "#334155",
  boots: "#291d14",
  muddy,
  hat: "bowler_hat",
  build: "adult",
});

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

export function stageAt(shotId: number, f: number, voiceEnv: number[] = []): ActorPlacement[] {
  const envTalk = talkAt(f) * 0.65;

  if (shotId === 1) {
    // Zone 1 (X = 0): Townsperson walks in, stops, cranes head up in shock at rising hotel
    const s = shot(1);
    const walkU = clamp01((f - s.a) / 42);
    const walking = f < s.a + 42;
    return [
      {
        id: "z1_townsperson",
        outfit: townspersonOutfit(false),
        pos: [ZONE_X.Z1_HOTEL - 0.78 + walkU * 0.24, FLOOR_Y, -2.55],
        floorY: FLOOR_Y,
        seed: 101,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          facing: 1,
          expr: walking ? "neutral" : "alarm",
          look: 0.45,
          lookY: walking ? 0.10 : 0.62,
          headTilt: walking ? 0 : -10,
          blink: blinkAt(f, 101),
          seed: 101,
        },
      },
    ];
  }

  if (shotId === 2) {
    // Zone 2 (X = 120): Muddy townsperson trudges through swamp & tugs stuck boot
    const s = shot(2);
    const walkU = clamp01((f - s.a) / 55);
    const stuck = f >= s.a + 55 && f < s.a + 100;
    return [
      {
        id: "z2_mud_walker",
        outfit: townspersonOutfit(true),
        pos: [ZONE_X.Z2_MUD - 0.42 + walkU * 0.28, FLOOR_Y, -2.45],
        floorY: FLOOR_Y,
        seed: 201,
        opts: {
          mode: stuck ? "stomp" : "walk",
          phase: ((f - s.a) * 0.075) % 1,
          facing: 1,
          expr: stuck ? "nervous" : "stern",
          tilt: stuck ? -6 : 4,
          look: 0.25,
          lookY: -0.25,
          blink: blinkAt(f, 201),
          seed: 201,
        },
      },
    ];
  }

  if (shotId === 3) {
    // Zone 3 (X = 240): Chief Engineer walks to model table, pitches fix, gestures with blueprint
    const s = shot(3);
    const walkU = clamp01((f - s.a) / 36);
    const walking = f < s.a + 36;
    const excited = f > s.a + 75;
    return [
      {
        id: "z3_engineer",
        outfit: CHIEF_ENGINEER,
        pos: [ZONE_X.Z3_STUDIO - 0.56 + walkU * 0.18, FLOOR_Y, -2.60],
        floorY: FLOOR_Y,
        seed: 301,
        speaking: true,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          facing: 1,
          expr: excited ? "grin" : "stern",
          prop: "blueprint",
          look: 0.45,
          lookY: -0.10,
          tilt: excited ? 4 : 0,
          talk: envTalk,
          blink: blinkAt(f, 301),
          seed: 301,
        },
      },
    ];
  }

  if (shotId === 4) {
    // Zone 4 (X = 360): 3 distinct workers beneath 35,000-ton block bracing & turning iron bars
    const s = shot(4);
    const crank = Math.sin((f - s.a) * 0.22);
    return [0, 1, 2].map((i) => ({
      id: `z4_worker_${i}`,
      outfit: workerOutfit(i as 0 | 1 | 2),
      pos: [ZONE_X.Z4_BLOCK - 0.48 + i * 0.48, FLOOR_Y, -2.65],
      floorY: FLOOR_Y,
      seed: 401 + i,
      opts: {
        mode: "stand",
        expr: "stern",
        prop: "turn_bar",
        propAmt: crank,
        tilt: crank * 4.5,
        look: 0.15,
        lookY: -0.1,
        blink: blinkAt(f, 401 + i),
        seed: 401 + i,
      },
    }));
  }

  if (shotId === 5) {
    // Zone 5 (X = 480): Foreman on left blowing brass whistle + 2 workers cranking screws in sync
    const s = shot(5);
    const pulse = Math.sin((f - s.a) * 0.30);
    return [
      {
        id: "z5_foreman",
        outfit: FOREMAN,
        pos: [ZONE_X.Z5_CUTAWAY - 0.50, FLOOR_Y, -2.65],
        floorY: FLOOR_Y,
        seed: 501,
        opts: {
          mode: "stand",
          expr: "stern",
          prop: "whistle",
          propAmt: 0.85,
          facing: 1,
          look: 0.5,
          blink: blinkAt(f, 501),
          seed: 501,
        },
      },
      {
        id: "z5_worker_a",
        outfit: workerOutfit(0),
        pos: [ZONE_X.Z5_CUTAWAY - 0.08, FLOOR_Y, -2.85],
        floorY: FLOOR_Y,
        seed: 502,
        opts: {
          mode: "stand",
          expr: "stern",
          prop: "turn_bar",
          propAmt: pulse,
          tilt: pulse * 5,
          blink: blinkAt(f, 502),
          seed: 502,
        },
      },
      {
        id: "z5_worker_b",
        outfit: workerOutfit(1),
        pos: [ZONE_X.Z5_CUTAWAY + 0.42, FLOOR_Y, -2.85],
        floorY: FLOOR_Y,
        seed: 503,
        opts: {
          mode: "stand",
          expr: "stern",
          prop: "turn_bar",
          propAmt: pulse,
          tilt: pulse * 5,
          blink: blinkAt(f, 503),
          seed: 503,
        },
      },
    ];
  }

  if (shotId === 6) {
    // Zone 6 (X = 600): Blissful guest sipping level teacup while street sinks outside window!
    const s = shot(6);
    const sip = 0.5 + 0.5 * Math.sin((f - s.a) * 0.12);
    return [
      {
        id: "z6_guest",
        outfit: GUEST,
        pos: [ZONE_X.Z6_DINING - 0.26, FLOOR_Y, -2.60],
        floorY: FLOOR_Y,
        seed: 601,
        opts: {
          mode: "stand",
          expr: "grin",
          prop: "teacup",
          propAmt: sip,
          facing: 1,
          look: 0.35,
          headTilt: -2 * sip,
          blink: blinkAt(f, 601),
          seed: 601,
        },
      },
    ];
  }

  if (shotId === 7) {
    // Zone 7 (X = 720): Guest steps out elevated front door (y = 1.65) onto landing & snaps in shock!
    const s = shot(7);
    const walkU = clamp01((f - s.a) / 28);
    const walking = f < s.a + 28;
    const lookUp = f > s.a + 75;
    return [
      {
        id: "z7_guest",
        outfit: GUEST,
        pos: [ZONE_X.Z7_STAIRS - 0.25 + walkU * 0.22, 1.65, -3.95],
        floorY: 1.65,
        seed: 701,
        speaking: true,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          facing: 1,
          expr: walking ? "neutral" : "alarm",
          prop: "suitcase",
          look: 0.2,
          lookY: lookUp ? 0.55 : -0.45,
          headTilt: lookUp ? -10 : 8,
          talk: envTalk,
          blink: blinkAt(f, 701),
          seed: 701,
        },
      },
    ];
  }

  // Zone 8 (X = 840): Elevated Golden-Hour Finale — Chief Engineer & Townsperson strolling!
  const s = shot(8);
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  return [
    {
      id: "z8_engineer",
      outfit: CHIEF_ENGINEER,
      pos: [ZONE_X.Z8_FINALE - 0.34 + u * 0.14, FLOOR_Y, -3.15],
      floorY: FLOOR_Y,
      seed: 301,
      opts: {
        mode: "walk",
        phase: ((f - s.a) * 0.07) % 1,
        expr: "grin",
        prop: "blueprint",
        facing: 1,
        look: 0.35,
        lookY: 0.25,
        blink: blinkAt(f, 301),
        seed: 301,
      },
    },
    {
      id: "z8_townsperson",
      outfit: townspersonOutfit(false),
      pos: [ZONE_X.Z8_FINALE + 0.24 + u * 0.12, FLOOR_Y, -3.05],
      floorY: FLOOR_Y,
      seed: 101,
      opts: {
        mode: "walk",
        phase: ((f - s.a) * 0.07 + 0.4) % 1,
        expr: "grin",
        facing: 1,
        look: 0.25,
        lookY: 0.30,
        blink: blinkAt(f, 101),
        seed: 101,
      },
    },
  ];
}

export function fxAt(shotId: number, f: number): FxPlacement[] {
  const s = shot(shotId);
  const out: FxPlacement[] = [];

  if (shotId === 2 && f >= s.a + 55 && f < s.a + 100) {
    const t = ((f - (s.a + 55)) % 22) / 22;
    out.push({
      id: "fx_z2_mud",
      pos: [ZONE_X.Z2_MUD - 0.14, 0.10, -2.35],
      scale: 0.72,
      key: `z2_mud_${Math.round(t * 10)}`,
      draw: (p) => fxBurst(p, t, "#5c4033"),
    });
  }

  if (shotId === 5) {
    const t = ((f - s.a) % 24) / 24;
    out.push({
      id: "fx_z5_whistle",
      pos: [ZONE_X.Z5_CUTAWAY - 0.22, 1.38, -2.55],
      scale: 0.55,
      key: `z5_ring_${Math.round(t * 10)}`,
      draw: (p) => {
        const a = 1 - t;
        p.arc(150, 150, 22 + t * 55, 22 + t * 55, -50, 50, 6 * a, "#facc15");
        p.arc(150, 150, 12 + t * 35, 12 + t * 35, -45, 45, 5 * a, "#fde047");
      },
    });
  }

  return out;
}
