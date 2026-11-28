// Cast Outfits, Parented Props, Grounded Blocking & Anchored FX (src/cast.ts)
import { ActorPlacement, talkAt } from "engine/chars/rig";
import { INK, Outfit, Pen, fxBurst, fxShockLines, fxBoltSnapSpark } from "engine/chars/charparts";
import { clamp01 } from "engine/core/clock";
import { FLOOR_Y, ZONE_X } from "./constants";
import { SHOTS, STING_FRAME } from "./story";

const drawStormCloud = (p: Pen) => {
  p.ell(250, 260, 145, 58, "#334155", 6);
  p.ell(185, 225, 82, 54, "#475569", 5);
  p.ell(265, 205, 96, 68, "#475569", 5);
  p.ell(335, 235, 72, 48, "#334155", 5);
  p.stroke([[235, 285], [218, 345], [250, 345], [225, 420]], 11, "#facc15");
};

// 4 Distinct Modern NYC Outfits
export const ARCHITECT: Outfit = {
  jacket: "#475569",
  vest: "#f8fafc",
  tie: "#1e3a8a",
  glasses: true,
  pants: "#1e293b",
  boots: INK,
  hat: "hair",
  hair: "#cbd5e1",
  buttons: "#94a3b8",
  build: "adult",
};

export const STUDENT: Outfit = {
  jacket: "#9f1239",
  vest: "#fef3c7",
  backpackStrap: true,
  pants: "#334155",
  boots: "#475569",
  hat: "hair",
  hair: "#2d1f18",
  build: "adult",
};

export const WORKER: Outfit = {
  jacket: "#1d4ed8",
  vest: "#475569",
  pants: "#1e293b",
  boots: "#291d14",
  hat: "hard_hat",
  cap: "#facc15",
  build: "adult",
};

export const commuterOutfit = (variant: 0 | 1 | 2): Outfit => {
  const coats = ["#d97706", "#0f766e", "#64748b"];
  const hairs = ["#3b2820", "#1f2937", "#7c2d12"];
  return {
    jacket: coats[variant],
    vest: "#e2e8f0",
    pants: "#1e293b",
    boots: INK,
    hat: "hair",
    hair: hairs[variant],
    build: "adult",
  };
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

export function stageAt(shotId: number, f: number, voiceEnv: number[] = []): ActorPlacement[] {
  const envTalk = talkAt(f) * 0.65;

  if (shotId === 1) {
    // Zone 1 (X = 0): Pedestrian walks in, stops, and tilts head up in shock as tower sways
    const s = shot(1);
    const walkU = clamp01((f - s.a) / 42);
    const walking = f < s.a + 42;
    return [
      {
        id: "z1_commuter",
        outfit: commuterOutfit(0),
        pos: [ZONE_X.Z1_PLAZA - 0.86 + walkU * 0.28, FLOOR_Y, -2.65],
        floorY: FLOOR_Y,
        seed: 101,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          facing: 1,
          expr: walking ? "neutral" : "alarm",
          prop: "coffee",
          look: 0.45,
          lookY: walking ? 0.10 : 0.58,
          headTilt: walking ? 0 : -10,
          blink: blinkAt(f, 101),
          seed: 101,
        },
      },
    ];
  }

  if (shotId === 2) {
    // Zone 2 (X = 120): Chief Engineer walks in with rolled cyan blueprint tube & gestures proudly
    const s = shot(2);
    const walkU = clamp01((f - s.a) / 36);
    const walking = f < s.a + 36;
    const proud = f > s.a + 58;
    return [
      {
        id: "z2_architect",
        outfit: ARCHITECT,
        pos: [ZONE_X.Z2_CHURCH + 0.84 - walkU * 0.16, FLOOR_Y, -2.85],
        floorY: FLOOR_Y,
        seed: 201,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          facing: -1,
          expr: proud ? "proud" : "grin",
          prop: "blueprint",
          look: -0.5,
          lookY: 0.15,
          headTilt: proud ? -4 : 0,
          tilt: proud ? -3 : 0,
          talk: envTalk * 0.4,
          blink: blinkAt(f, 201),
          seed: 201,
        },
      },
    ];
  }

  if (shotId === 3) {
    // Zone 3 (X = 240): Student gestures/leans on call -> Architect turns & squints suspiciously
    const s = shot(3);
    const mid = Math.round((s.a + s.b) / 2);
    if (f < mid) {
      const talkTilt = Math.sin((f - s.a) * 0.14) * 3.5;
      return [
        {
          id: "z3_student",
          outfit: STUDENT,
          pos: [ZONE_X.Z3_OFFICE - 2.45, FLOOR_Y, -2.45],
          floorY: FLOOR_Y,
          seed: 301,
          speaking: true,
          opts: {
            mode: "stand",
            expr: "stern",
            prop: "phone",
            tilt: talkTilt,
            headTilt: -talkTilt * 0.6,
            look: 0.35 + 0.15 * Math.sin(f * 0.09),
            lookY: 0.05,
            talk: envTalk,
            blink: blinkAt(f, 301),
            seed: 301,
          },
        },
      ];
    }
    const turnU = clamp01((f - mid) / 30);
    return [
      {
        id: "z3_architect",
        outfit: ARCHITECT,
        pos: [ZONE_X.Z3_OFFICE + 2.05, FLOOR_Y, -2.35],
        floorY: FLOOR_Y,
        seed: 201,
        opts: {
          mode: "stand",
          expr: f > mid + 24 ? "stern" : "neutral",
          prop: "phone",
          tilt: turnU * 5,
          headTilt: turnU * -4,
          look: -0.45,
          lookY: -0.1,
          talk: envTalk * 0.25,
          blink: blinkAt(f, 201),
          seed: 201,
        },
      },
    ];
  }

  if (shotId === 4) {
    // Zone 4 (X = 360): Late-night drafting math (scribbling) -> WELDS->BOLTS shock jolt!
    const s = shot(4);
    const shocked = f >= STING_FRAME;
    const scribble = Math.sin((f - s.a) * 0.45) * 3.5;
    return [
      {
        id: "z4_architect",
        outfit: ARCHITECT,
        pos: [ZONE_X.Z4_DRAFTING - 0.38, FLOOR_Y, -2.65],
        floorY: FLOOR_Y,
        seed: 201,
        opts: {
          mode: "stand",
          expr: shocked ? "alarm" : "nervous",
          prop: shocked ? null : "pencil",
          look: 0.4,
          lookY: shocked ? -0.15 : -0.35,
          headTilt: shocked ? -7 : 4 + scribble * 0.3,
          tilt: shocked ? -6 : 5 + scribble * 0.25,
          blink: shocked ? 0 : blinkAt(f, 201),
          seed: 201,
        },
      },
    ];
  }

  if (shotId === 5) {
    // Zone 5 (X = 480): ZERO actors — pure tack-sharp 3D Wind-Tunnel Cutaway!
    return [];
  }

  if (shotId === 6) {
    // Zone 6 (X = 600): Two storm commuters velocity-gated leaning hard into hurricane wind
    const s = shot(6);
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    const walkPhase = (f - s.a) * 0.08;
    return [
      {
        id: "z6_storm_a",
        outfit: commuterOutfit(1),
        pos: [ZONE_X.Z6_STORM - 0.38 - u * 0.14, FLOOR_Y, -2.25],
        floorY: FLOOR_Y,
        seed: 601,
        opts: {
          mode: "walk",
          phase: walkPhase % 1,
          expr: "nervous",
          prop: "umbrella",
          propAmt: 0.85,
          tilt: 11,
          facing: -1,
          look: -0.5,
          lookY: -0.15,
          blink: blinkAt(f, 601),
          seed: 601,
        },
      },
      {
        id: "z6_storm_b",
        outfit: commuterOutfit(2),
        pos: [ZONE_X.Z6_STORM - 0.02 - u * 0.14, FLOOR_Y, -2.75],
        floorY: FLOOR_Y,
        seed: 602,
        opts: {
          mode: "walk",
          phase: (walkPhase + 0.45) % 1,
          expr: "stern",
          prop: "umbrella",
          propAmt: 0.9,
          tilt: 12,
          facing: -1,
          look: -0.4,
          lookY: -0.15,
          blink: blinkAt(f, 602),
          seed: 602,
        },
      },
    ];
  }

  if (shotId === 7) {
    // Zone 7 (X = 720): Worker A welds back-and-forth along seam, Worker B walks in carrying bolted steel plate
    const s = shot(7);
    const walkU = clamp01((f - s.a) / 48);
    const walking = f < s.a + 48;
    return [
      {
        id: "z7_welder_a",
        outfit: WORKER,
        pos: [ZONE_X.Z7_WELDING - 0.52, FLOOR_Y, -2.65],
        floorY: FLOOR_Y,
        seed: 701,
        opts: {
          mode: "stand",
          expr: "stern",
          visor: true,
          prop: "welder_torch",
          propAmt: 0.45 + 0.45 * Math.sin(f * 0.28),
          facing: 1,
          tilt: 7 + Math.sin(f * 0.18) * 1.5,
          seed: 701,
        },
      },
      {
        id: "z7_welder_b",
        outfit: WORKER,
        pos: [ZONE_X.Z7_WELDING + 0.74 - walkU * 0.16, FLOOR_Y, -2.85],
        floorY: FLOOR_Y,
        seed: 702,
        opts: {
          mode: walking ? "walk" : "stand",
          phase: ((f - s.a) * 0.085) % 1,
          expr: "stern",
          visor: false,
          prop: "steel_plate",
          facing: -1,
          look: -0.4,
          lookY: 0.05,
          blink: blinkAt(f, 702),
          seed: 702,
        },
      },
    ];
  }

  // Zone 8 (X = 840): Golden-Hour Avenue Finale — relieved architect & strolling commuter
  const s = shot(8);
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const relieved = f > s.a + 38;
  return [
    {
      id: "z8_architect",
      outfit: ARCHITECT,
      pos: [ZONE_X.Z8_FINALE + 0.40, FLOOR_Y, -3.15],
      floorY: FLOOR_Y,
      seed: 201,
      opts: {
        mode: "stand",
        expr: relieved ? "proud" : "nervous",
        look: 0.25,
        lookY: 0.35,
        headTilt: -4,
        blink: blinkAt(f, 201),
        seed: 201,
      },
    },
    {
      id: "z8_commuter",
      outfit: commuterOutfit(0),
      pos: [ZONE_X.Z8_FINALE - 0.34 + u * 0.16, FLOOR_Y, -2.65],
      floorY: FLOOR_Y,
      seed: 801,
      opts: {
        mode: "walk",
        phase: ((f - s.a) * 0.065) % 1,
        expr: "grin",
        prop: "coffee",
        facing: 1,
        look: 0.35,
        lookY: 0.05,
        blink: blinkAt(f, 801),
        seed: 801,
      },
    },
  ];
}

export function fxAt(shotId: number, f: number): FxPlacement[] {
  const s = shot(shotId);
  const out: FxPlacement[] = [];

  if (shotId === 4 && f >= STING_FRAME && f < STING_FRAME + 24) {
    const t = (f - STING_FRAME) / 24;
    out.push({
      id: "fx_z4_shock",
      pos: [ZONE_X.Z4_DRAFTING - 0.52, 1.92, -2.55],
      scale: 0.85,
      key: `z4_shock_${Math.round(t * 12)}`,
      draw: (p) => fxShockLines(p, t),
    });
  }

  if (shotId === 5 && f >= s.a + 85 && f < s.a + 125) {
    const t = ((f - (s.a + 85)) % 20) / 20;
    out.push({
      id: "fx_z5_bolt_snap",
      pos: [ZONE_X.Z5_CUTAWAY + 0.0, 2.0, -3.95],
      scale: 1.15,
      key: `z5_snap_${Math.round(t * 10)}`,
      draw: (p) => fxBoltSnapSpark(p, t),
    });
  }

  if (shotId === 6) {
    const drift = ((f - s.a) / Math.max(1, s.b - s.a)) * 0.65;
    out.push({
      id: "fx_z6_cloud",
      pos: [ZONE_X.Z6_STORM - 0.85 + drift, 4.15, -4.5],
      scale: 2.2,
      soft: true,
      key: `z6_cloud_${Math.floor(f / 6) % 4}`,
      draw: (p) => drawStormCloud(p),
    });
  }

  return out;
}
