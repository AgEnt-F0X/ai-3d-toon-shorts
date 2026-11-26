// Central sign registry: world.ts builds these, preflight_gate.ts projects the same boxes.
import { SET_X } from "./constants";

export interface SignDef {
  id: string;
  text: string;
  shots: number[];
  pos: [number, number, number]; // world-space centre
  w: number;
  h: number;
  bg: string;
  fg: string;
  border: string;
  /** Only visible in the second half of Shot 7. */
  lateShot7?: boolean;
  earlyShot7?: boolean;
  /** Populated at runtime by world.ts. */
  visibleMesh?: any;
}

export const SIGNS: SignDef[] = [
  { id: "water", text: "LA DRINKING WATER", shots: [1], pos: [SET_X.RESERVOIR_DAM + 0.00, 3.10, -0.75], w: 1.40, h: 0.38, bg: "#f6c945", fg: "#1b2430", border: "#1b2430" },
  { id: "paper", text: "LA DAILY: GIANT BALL PIT?!", shots: [2], pos: [SET_X.LA_STREET - 0.30, 3.20, -0.85], w: 1.25, h: 0.42, bg: "#f8f4e8", fg: "#8c1d1d", border: "#8c1d1d" },
  { id: "evap", text: "STOP EVAPORATION?", shots: [4], pos: [SET_X.SUN_LAKE_WIDE + 0.10, 3.20, -1.55], w: 1.40, h: 0.40, bg: "#fff3c4", fg: "#7a5b12", border: "#7a5b12" },
  { id: "toxic", text: "! TOXIC BROMATE", shots: [5], pos: [SET_X.UNDERWATER_LAB + 0.00, 0.10, -3.00], w: 1.40, h: 0.40, bg: "#7f1d1d", fg: "#fee2e2", border: "#f87171" },
  { id: "roof", text: "ROOF: $300M+", shots: [6], pos: [SET_X.CITY_WAR_ROOM + 0.40, 3.10, -1.45], w: 1.50, h: 0.40, bg: "#7f1d1d", fg: "#fee2e2", border: "#fca5a5" },
  { id: "cents", text: "36¢ EACH", shots: [7], pos: [SET_X.BIOLOGIST_LAB - 0.40, 3.05, -0.85], w: 0.90, h: 0.32, bg: "#f6c945", fg: "#3b2a08", border: "#3b2a08", earlyShot7: true },
  { id: "uv", text: "95% UV BLOCKED", shots: [7], pos: [SET_X.UV_SHIELD_VIEW + 0.00, 2.35, -1.25], w: 1.65, h: 0.40, bg: "#166534", fg: "#dcfce7", border: "#86efac", lateShot7: true },
  { id: "gal", text: "300M GALLONS / YR", shots: [8], pos: [SET_X.RESERVOIR_DAM - 0.70, 3.50, -2.50], w: 1.55, h: 0.36, bg: "#f6c945", fg: "#3b2a08", border: "#3b2a08" },
  { id: "cash", text: "$250M SAVED", shots: [8], pos: [SET_X.RESERVOIR_DAM + 0.90, 3.30, -2.50], w: 1.40, h: 0.34, bg: "#f6c945", fg: "#3b2a08", border: "#3b2a08" },
];
