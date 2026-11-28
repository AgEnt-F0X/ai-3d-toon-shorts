// 5 Distinct 1960s Scandinavian Outfits, Hand-Locked Props & Anchored FX — Sweden Dagen H v2 (src/cast.ts)
import { ActorPlacement, talkAt } from "engine/chars/rig";
import { INK, Outfit, Pen, fxBurst, fxWhistleNotes } from "engine/chars/charparts";
import { clamp01 } from "engine/core/clock";
import { FLOOR_Y, ZONE_X } from "./constants";
import { SHOTS } from "./story";

export const driverOutfit = (variant: 0 | 1 | 2): Outfit => {
  const coats = ["#d97706", "#1e3a8a", "#0f766e"];
  return {
    jacket: coats[variant],
    vest: "#f8fafc",
    pants: "#334155",
    boots: INK,
    hat: "cap",
    cap: "#475569",
    build: "adult",
  };
};

export const OFFICIAL: Outfit = {
  jacket: "#475569",
  vest: "#f8fafc",
  tie: "#1e293b",
  glasses: true,
  pants: "#1e293b",
  boots: INK,
  hat: "hair",
  hair: "#cbd5e1",
  build: "adult",
};

export const WORKER: Outfit = {
  jacket: "#f97316",
  vest: "#eab308",
  pants: "#1e293b",
  boots: "#291d14",
  hat: "cap",
  cap: "#1e293b",
  build: "adult",
};

export const CITIZEN: Outfit = {
  jacket: "#0284c7",
  vest: "#fef3c7",
  pants: "#334155",
  boots: INK,
  hat: "hair",
  hair: "#78350f",
  build: "adult",
};

export const pedestrianOutfit = (variant: 0 | 1): Outfit => ({
  jacket: variant === 0 ? "#854d0e" : "#475569",
  vest: "#e2e8f0",
  pants: "#1e293b",
  boots: INK,
  hat: variant === 0 ? "bowler_hat" : "hair",
  hair: "#451a03",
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
    // Zone 1 (X = 0): Pedestrian walks strictly on RIGHT sidewalk (x = +1.26 -> +1.16, never on asphalt!)
    const s = shot(1);
    const walkU = clamp01((f - s.a) / 40);
    const walking = f < s.a + 40;
    return [
      {
        id: "z1_pedestrian",
        outfit: pedestrianOutfit(0),
        pos: [ZONE_X.Z1_AVENUE + 1.26 - walkU * 0.10, FLOOR_Y, -2.80],
        floorY: FLOOR_Y,
        seed: 101,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          facing: -1,
          expr: walking ? "neutral" : "alarm",
          prop: walking ? null : "pointUp",
          look: -0.4,
          lookY: walking ? 0.05 : 0.55,
          blink: blinkAt(f, 101),
          seed: 101,
        },
      },
    ];
  }

  if (shotId === 2) {
    // Zone 2 (X = 120): Waist-up LHD driver seated behind opaque car doors/hood at y = 0.08, z = -2.85!
    const s = shot(2);
    const lean = Math.sin(clamp01((f - s.a) / 38) * Math.PI * 0.5);
    return [
      {
        id: "z2_driver",
        outfit: driverOutfit(0),
        pos: [ZONE_X.Z2_HIGHWAY - 0.72, FLOOR_Y, -2.88],
        floorY: FLOOR_Y,
        seed: 201,
        opts: {
          mode: "stand",
          expr: f > s.a + 50 ? "nervous" : "stern",
          prop: "wheel",
          propAmt: 0.2 * Math.sin(f * 0.15),
          tilt: 12 * lean,
          headTilt: 8 * lean,
          look: 0.65,
          blink: blinkAt(f, 201),
          seed: 201,
        },
      },
    ];
  }

  if (shotId === 3) {
    // Zone 3 (X = 240): Official shrugs deadpan, then physically slams APPROVED stamp onto blank sheet!
    const s = shot(3);
    const stampU = clamp01((f - (s.a + 44)) / 18);
    return [
      {
        id: "z3_official",
        outfit: OFFICIAL,
        pos: [ZONE_X.Z3_HALL + 0.45, FLOOR_Y, -3.15],
        floorY: FLOOR_Y,
        seed: 301,
        speaking: true,
        opts: {
          mode: "stand",
          expr: stampU > 0.7 ? "grin" : "neutral",
          prop: "stamp",
          propAmt: stampU,
          headTilt: stampU < 0.2 ? 5 : 0,
          talk: envTalk,
          blink: blinkAt(f, 301),
          seed: 301,
        },
      },
    ];
  }

  if (shotId === 4) {
    // Zone 4 (X = 360): Checkered Kitchen milk bottle + pulsing radio -> Street sign black bag cover
    const s = shot(4);
    const mid = Math.round((s.a + s.b) / 2);
    if (f < mid) {
      const tiltM = 0.5 + 0.5 * Math.sin((f - s.a) * 0.14);
      return [
        {
          id: "z4_citizen",
          outfit: CITIZEN,
          pos: [ZONE_X.Z4_PREP - 1.92, FLOOR_Y, -2.85],
          floorY: FLOOR_Y,
          seed: 401,
          opts: {
            mode: "stand",
            expr: "nervous",
            prop: "milk_carton",
            propAmt: tiltM,
            look: -0.35,
            lookY: -0.20,
            blink: blinkAt(f, 401),
            seed: 401,
          },
        },
      ];
    }
    const ru = clamp01((f - mid) / 30);
    const walking = f < mid + 30;
    return [
      {
        id: "z4_worker",
        outfit: WORKER,
        pos: [ZONE_X.Z4_PREP + 2.15 - ru * 0.25, FLOOR_Y, -2.95],
        floorY: FLOOR_Y,
        seed: 402,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - mid) * 0.085) % 1,
          facing: -1,
          expr: "stern",
          prop: "plastic_bag",
          propAmt: walking ? 0.1 : 0.45,
          blink: blinkAt(f, 402),
          seed: 402,
        },
      },
    ];
  }

  if (shotId === 5) {
    // Zone 5 (X = 480): Waist-up driver seated behind opaque hood braking hard in 4:50 AM dawn freeze!
    const s = shot(5);
    const u5 = clamp01((f - s.a) / 48);
    return [
      {
        id: "z5_driver",
        outfit: driverOutfit(1),
        pos: [ZONE_X.Z5_DAWN + 0.18, FLOOR_Y, -4.6 + u5 * 1.65],
        floorY: FLOOR_Y,
        seed: 501,
        opts: {
          mode: "stand",
          expr: f > s.a + 38 ? "alarm" : "stern",
          prop: "wheel",
          propAmt: 0.1,
          look: -0.45,
          lookY: 0.35,
          blink: blinkAt(f, 501),
          seed: 501,
        },
      },
    ];
  }

  if (shotId === 6) {
    // Zone 6 (X = 600): Worker on RIGHT SIDEWALK (+1.24, -3.25), clear of cars (<= +0.42) & sign (+1.58, -2.55)!
    const s = shot(6);
    const yankU = clamp01((f - s.a) / 30);
    return [
      {
        id: "z6_worker",
        outfit: WORKER,
        pos: [ZONE_X.Z6_CROSS + 1.24, FLOOR_Y, -3.25],
        floorY: FLOOR_Y,
        seed: 601,
        opts: {
          mode: "stand",
          expr: yankU > 0.6 ? "grin" : "stern",
          prop: "plastic_bag",
          propAmt: yankU,
          facing: -1,
          look: -0.45,
          blink: blinkAt(f, 601),
          seed: 601,
        },
      },
    ];
  }

  if (shotId === 7) {
    // Zone 7 (X = 720): BOTH pedestrians strictly on LEFT SIDEWALK (-1.30, -1.12) peeking past brick wall (-1.75)!
    const s = shot(7);
    const relieved = f > s.a + 44;
    return [
      {
        id: "z7_ped_a",
        outfit: pedestrianOutfit(0),
        pos: [ZONE_X.Z7_PEEK - 1.30, FLOOR_Y, -2.75],
        floorY: FLOOR_Y,
        seed: 701,
        speaking: true,
        opts: {
          mode: "stand",
          expr: relieved ? "grin" : "alarm",
          tilt: relieved ? 2 : 10,
          look: 0.55,
          talk: envTalk,
          blink: blinkAt(f, 701),
          seed: 701,
        },
      },
      {
        id: "z7_ped_b",
        outfit: pedestrianOutfit(1),
        pos: [ZONE_X.Z7_PEEK - 1.12, FLOOR_Y, -3.15],
        floorY: FLOOR_Y,
        seed: 702,
        opts: {
          mode: "stand",
          expr: relieved ? "proud" : "nervous",
          tilt: relieved ? 2 : 9,
          look: 0.55,
          blink: blinkAt(f, 702),
          seed: 702,
        },
      },
    ];
  }

  // Zone 8 (X = 840): White-knuckle trembling driver in left-center lane overtaken by sidewalk ped right!
  const s = shot(8);
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  return [
    {
      id: "z8_driver",
      outfit: driverOutfit(2),
      pos: [ZONE_X.Z8_FINALE - 0.44, FLOOR_Y, -3.65 + u * 0.35],
      floorY: FLOOR_Y,
      seed: 801,
      opts: {
        mode: "stand",
        expr: "nervous",
        prop: "wheel",
        propAmt: u * 2.5,
        headTilt: Math.sin(f * 0.45) * 3,
        look: 0.15,
        blink: blinkAt(f, 801),
        seed: 801,
      },
    },
    {
      id: "z8_ped_fast",
      outfit: pedestrianOutfit(0),
      pos: [ZONE_X.Z8_FINALE + 1.16, FLOOR_Y, -4.35 + u * 1.15],
      floorY: FLOOR_Y,
      seed: 802,
      opts: {
        mode: "walk",
        phase: ((f - s.a) * 0.11) % 1,
        expr: "grin",
        facing: 1,
        look: -0.35,
        blink: blinkAt(f, 802),
        seed: 802,
      },
    },
  ];
}

export function fxAt(shotId: number, f: number): FxPlacement[] {
  const s = shot(shotId);
  const out: FxPlacement[] = [];

  if (shotId === 1 && f >= s.a + 50 && f < s.a + 78) {
    const t = (f - (s.a + 50)) / 28;
    out.push({
      id: "fx_z1_brake",
      pos: [ZONE_X.Z1_AVENUE - 0.60, 0.22, -3.45],
      scale: 0.72,
      key: `z1_brk_${Math.round(t * 10)}`,
      draw: (p) => fxBurst(p, t, "#cbd5e1"),
    });
  }

  if (shotId === 4 && f < Math.round((s.a + s.b) / 2)) {
    const t = ((f - s.a) * 0.04) % 1;
    out.push({
      id: "fx_z4_notes",
      pos: [ZONE_X.Z4_PREP - 2.65, 1.35, -2.55],
      scale: 0.55,
      key: `z4_notes_${Math.round(t * 12)}`,
      draw: (p) => fxWhistleNotes(p, t, 1),
    });
  }

  if (shotId === 5 && f < s.a + 65) {
    const t = ((f - s.a) % 20) / 20;
    out.push({
      id: "fx_z5_pa",
      pos: [ZONE_X.Z5_DAWN - 0.42, 2.15, -3.05],
      scale: 0.85,
      key: `z5_pa_${Math.round(t * 10)}`,
      draw: (p) => {
        const a = 1 - t;
        p.arc(150, 150, 22 + t * 56, 22 + t * 56, -45, 45, 8 * a, "#facc15");
        p.arc(150, 150, 12 + t * 34, 12 + t * 34, -40, 40, 6 * a, "#fde047");
      },
    });
  }

  return out;
}
