// Three-act camera-relative lighting presets (RULEBOOK.md Layer 4):
//   day    : crisp sunny English town daylight (warm key, cool-lifted saturated shadows Y ~ 0.50)
//   night  : deep indigo/violet "You see," physics cutaway (glowing HDR load lines + bright readable cast)
//   golden : warm backlit sunset payoff (az 8 / el 9, violet-blue cast shadows B x 2.8, sun disc + halo)
export type Mode = "day" | "night" | "golden";
type C3 = [number, number, number];

export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  blob: C3; actorShadow: boolean;
  fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
};

export const LIGHTS: Record<Mode, LightPreset> = {
  day: {
    az: 72, el: 48,
    lit: [1.56, 1.49, 1.34], shade: [0.36, 0.35, 0.44], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.85, term: 0.2,
    charTint: [1.0, 0.98, 0.96], charShade: 0.88, charGrad: 0.065, bodyGrad: 0.2, sideTint: [0.92, 0.9, 0.97],
    blob: [0.58, 0.56, 0.62], actorShadow: false,
    fog: "#b8d0ec", fogNear: 28, fogFar: 260, sunDisc: "#000000",
    sunCol: "#fff4e2", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  night: {
    az: 42, el: 52,
    lit: [0.68, 0.82, 1.32], shade: [0.18, 0.20, 0.42], lift: [0.03, 0.04, 0.12], lambert: 0.32, sideK: 0.82, term: 0.22,
    charTint: [0.90, 0.94, 1.06], charShade: 0.88, charGrad: 0.07, bodyGrad: 0.22, sideTint: [0.84, 0.86, 0.98],
    blob: [0.45, 0.46, 0.66], actorShadow: false,
    fog: "#1d2b5e", fogNear: 22, fogFar: 210, sunDisc: "#000000",
    sunCol: "#9ec5ff", sunI: 2.2, sky: "#3b5398", ground: "#22264a", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 10, el: 9,
    lit: [1.52, 0.74, 0.30], shade: [0.18, 0.18, 0.36], lift: [0.05, 0.06, 0.18], lambert: 0.35, sideK: 0.82, term: 0.08,
    charTint: [1.0, 0.86, 0.68], charShade: 0.89, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.86, 0.82, 0.96],
    blob: [0.72, 0.70, 0.88], actorShadow: true,
    fog: "#efb489", fogNear: 38, fogFar: 300, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.2, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0005, normalBias: 0.025,
  },
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};

export const LOOK: Record<Mode, WorldLook> = {
  day: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0.01, 0.01, 0.01],
    sat: 1.08,
  },
  night: {
    sky: { c: ["#263973", "#1f3066", "#182554", "#111b42", "#0b1230"], e: [0, 4, 10, 20, 42] },
    cloud: { lit: "#5b6da8", mid: "#3d4d82", shade: "#26325c" },
    bounce: [0.02, 0.03, 0.06],
    sat: 1.05,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
};
