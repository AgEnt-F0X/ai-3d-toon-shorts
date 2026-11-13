// V2 Authentic @ricksclips3000 2D Period Cast + Lively Micro-Acting (toon.ts):
//   - Studied directly from 24-frame @ricksclips3000 strips:
//     * Rising liquid purple head-fill (`purpleLevel: 0..1` rising chin -> crown!) + 45-deg temple steam clouds
//     * NO goofy white googly eyes! Crisp black dot/slit/lidded eyes + thick V-brows + rectangular gridded teeth
//     * Real syllable lip-sync (`talk: 0..1` driven by 30fps `voice_env.json`) + head-talk bobbing + eye-dart saccades
//     * Rich 1689 Restoration England costumes (Wren's cascading curled periwig, lace cravat, wide cuffs & pocket chain;
//       Mayor's ermine-spotted fur scarlet robe, gold livery collar, cane & leather £ coin pouch; Stonemasons' leather
//       aprons & mallets; Modern Tourists' DSLR camera strap, hoodie, baseball cap & flashing smartphone!)
export const INK = "#241726";
export const PAPER_HEAD = "#fbf9f6";
export const RAGE_PURPLE = "#8742e6";
const WHITE = "#ffffff";
const MOUTH = "#541d27";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_WHITE: C3 = [0.91, 0.89, 0.96];
const SH_RAGE: C3 = [0.76, 0.70, 0.92];
const SH_CLOTH: C3 = [0.64, 0.66, 0.74];
const SH_FELT: C3 = [0.62, 0.62, 0.70];

export type Build = "adult" | "stout" | "kid";
export type HatKind = "wren_wig_tricorn" | "mayor_wig_hat" | "alderman_hat" | "mason_cap" | "cap" | "hair" | null;
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: HatKind;
  vest?: string; cravat?: boolean; cuffs?: string; pocketChain?: boolean;
  ermineFur?: boolean; goldCollar?: boolean; leatherApron?: boolean; cameraStrap?: boolean;
  buttons?: string; moustache?: string; cap?: string; hair?: string; build?: Build;
};
export type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * sA(a) + (y - cy) * Math.cos(a)]);
const sA = Math.sin;
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

// ---------------- Authentic Period & Modern Costumes ----------------
export const LOUIS_XVI: Outfit = {
  jacket: "#581c87", vest: "#fef08a", cravat: true, ermineFur: true, goldCollar: true,
  pants: "#2a2736", boots: INK, hat: "mayor_wig_hat", buttons: "#f2ca52", build: "stout",
};
export const DOCTOR: Outfit = {
  jacket: "#0f172a", vest: "#e2e8f0", cravat: true, cuffs: "#94a3b8", pocketChain: true,
  pants: "#1e293b", boots: INK, hat: "wren_wig_tricorn", buttons: "#94a3b8", build: "adult",
};
export const NARRATOR: Outfit = {
  jacket: "#1e3a8a", vest: "#f8fafc", cravat: true, cuffs: "#fbbf24", pocketChain: true,
  pants: "#1e293b", boots: INK, hat: "wren_wig_tricorn", buttons: "#fbbf24", build: "adult",
};
export const WREN: Outfit = {
  jacket: "#244673", vest: "#e8dec0", cravat: true, cuffs: "#d8b454", pocketChain: true,
  pants: "#2c3242", boots: INK, hat: "wren_wig_tricorn", buttons: "#e8c458", build: "adult",
};
export const MAYOR: Outfit = {
  jacket: "#b82d38", vest: "#f2e5c4", cravat: true, ermineFur: true, goldCollar: true,
  pants: "#2a2736", boots: INK, hat: "mayor_wig_hat", buttons: "#f2ca52", moustache: "#3b2820", build: "stout",
};
export const MASON: Outfit = {
  jacket: "#e5dcc8", leatherApron: true, pants: "#4d463e", boots: "#3a2a1e",
  hat: "mason_cap", cap: "#7a6855", build: "adult",
};
export const councillor = (v = 0): Outfit => {
  const coats = ["#35634b", "#6b4732", "#43496b", "#753e52", "#2d5a66", "#596635"];
  return {
    jacket: coats[v % coats.length], vest: "#ebe1c5", cravat: true, pocketChain: v % 2 === 0,
    pants: "#323544", boots: INK, hat: "alderman_hat", buttons: "#e0c060", moustache: v % 2 ? "#4a3426" : undefined, build: "adult",
  };
};
export const tourist = (v = 0): Outfit => {
  const jackets = ["#e07828", "#357ec2", "#469e62", "#c44975", "#7656c7"];
  const caps = ["#e2453c", "#2d6cdf", "#f0a830", "#3da35d"];
  return {
    jacket: jackets[v % jackets.length], pants: "#354660", boots: "#f4f1ea",
    hat: v % 2 === 0 ? "cap" : "hair", cap: caps[v % caps.length], hair: ["#4a3222", "#262028", "#8c5832"][v % 3],
    cameraStrap: v === 0 || v === 2, build: v === 3 ? "kid" : "adult",
  };
};

// ---------------- Canvas2D Pen ----------------
export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0;
    const c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    const r = rad(rot), pts: P2[] = [];
    for (let i = 0; i <= 44; i++) {
      const a = rad(a0 + ((a1 - a0) * i) / 44), x = rx * Math.cos(a), y = ry * Math.sin(a);
      pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
    }
    this.poly(pts, fill, ol);
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 20; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 20)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 20))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- Superellipse Bean Contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.05 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.22 * (rnd(seed, 2) - 0.5), nBot: 2.30 + 0.22 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.04 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.03 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(6 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- Authentic @ricksclips3000 Expressions + Lip-Sync ----------------
export type Expr = "neutral" | "smirk" | "sly" | "stern" | "rage" | "alarm" | "nervous" | "grin" | "laugh" | "proud" | "awe";
type EyeK = "lid" | "slit" | "dot" | "happy" | "dash" | "squeeze";
type MouthK = "dash" | "smirk" | "frown" | "teeth" | "shout" | "oval" | "wave" | "grin" | "laugh";

// Notice: NO giant South-Park white sclera circles! @ricksclips3000 uses intense dot/lidded eyes + steep V-brows + gridded teeth!
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  smirk:   { eye: ["lid", "lid"], brow: [1, -3], mouth: "smirk" },
  sly:     { eye: ["slit", "lid"], brow: [2, -4], mouth: "smirk" },
  proud:   { eye: ["happy", "happy"], brow: [-2, -2], mouth: "smirk" },
  stern:   { eye: ["lid", "lid"], brow: [4, -2], mouth: "frown" },
  rage:    { eye: ["dot", "dot"], brow: [7, -4], mouth: "teeth" },   // matches railroad boss purple-face gridded teeth!
  alarm:   { eye: ["dot", "dot"], brow: [-6, -4], mouth: "oval" },
  awe:     { eye: ["dot", "dot"], brow: [-5, -5], mouth: "oval" },
  nervous: { eye: ["dot", "dot"], brow: [-3, 3], mouth: "wave" },
  grin:    { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh:   { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
};

const halfLid = (k: EyeK): EyeK => (k === "dot" ? "lid" : k === "lid" ? "slit" : k);
const eyeKind = (k: EyeK, lid: number): EyeK => (lid >= 1 && k !== "happy" && k !== "squeeze" ? "dash" : lid > 0 ? halfLid(k) : k);

const drawEye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, lookY: number) => {
  const lx = x + look * 3.5 * u, ly = ey + lookY * 3.2 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ly, 4.2 * u, 5.8 * u, INK, 0); break;
    case "lid": p.ell(lx, ly - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ly - u], [x + 9 * u, ly - u]], lw); break;
    case "slit": p.ell(lx, ly, 7 * u, 2.8 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ly], [x + 9 * u, ly]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
  }
};

const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3.4 * u], [mx - rx, y + 3.4 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 1.5 * u, y + 0.64 * ry, 0.44 * rx, 0.30 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3.0 * u, 0, 180);
};

const drawTeethBox = (p: Pen, mx: number, my: number, u: number, wMul = 1, hMul = 1) => {
  // Exact @ricksclips3000 gridded clenched teeth box (seen on railroad boss & Joseon commander!)
  const hw = 12.5 * u * wMul, hh = 5.2 * u * hMul;
  p.poly([[mx - hw, my - hh], [mx + hw, my - hh], [mx + hw * 0.92, my + hh], [mx - hw * 0.92, my + hh]], WHITE, 3.0 * u);
  p.stroke([[mx - hw * 0.95, my], [mx + hw * 0.95, my]], 1.6 * u);
  for (const k of [-0.5, 0, 0.5]) p.stroke([[mx + k * hw * 1.1, my - hh], [mx + k * hw * 1.1, my + hh]], 1.5 * u);
};

const drawMouth = (p: Pen, baseKind: MouthK, mx: number, my: number, u: number, talk = 0) => {
  const mw = 4 * u;
  // If character is actively speaking (`talk > 0.08`), animate mouth shapes on ones synced to speech amplitude!
  if (talk > 0.08) {
    if (talk < 0.32) {
      p.ell(mx, my + u, 6.5 * u, 4.5 * u, MOUTH, 2.8 * u);
    } else if (talk < 0.62) {
      drawTeethBox(p, mx, my + u, u, 0.95, 0.85);
    } else {
      dmouth(p, mx, my - 2 * u, (12 + 4 * talk) * u, (8 + 5 * talk) * u, u, true);
    }
    return;
  }
  switch (baseKind) {
    case "dash": p.stroke([[mx - 5.5 * u, my], [mx + 5.5 * u, my - 0.8 * u]], mw); break;
    case "smirk": p.arc(mx + 1.5 * u, my - 3 * u, 7.5 * u, 4.2 * u, 12, 152, mw); break;
    case "frown": p.arc(mx, my + 3.5 * u, 7 * u, 3.8 * u, 200, 340, mw); break;
    case "teeth": drawTeethBox(p, mx, my + u, u, 1.05, 1.0); break;
    case "shout": dmouth(p, mx, my - 2 * u, 14.5 * u, 11 * u, u, true); break;
    case "oval": p.ell(mx, my + 2 * u, 6.8 * u, 8.2 * u, MOUTH, 3.0 * u); break;
    case "wave": {
      const s: P2[] = [];
      for (let i = 0; i <= 12; i++) s.push([mx - 9 * u + i * 1.5 * u, my + 1.5 * u * Math.sin(i * 1.3)]);
      p.stroke(s, 3 * u); break;
    }
    case "grin": dmouth(p, mx, my - u, 12 * u, 8.5 * u, u, false); break;
    case "laugh": dmouth(p, mx, my, 16 * u, 11.5 * u, u, true); break;
  }
};

// ---------------- 1689 Period Wigs (Behind & Framing the Bean Head) + Hats ----------------
const drawWigBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, u: number) => {
  if (o.hat !== "wren_wig_tricorn" && o.hat !== "mayor_wig_hat") return;
  const wigCol = o.hat === "wren_wig_tricorn" ? "#dfd6c5" : "#e8e1d3";
  const shCol = shade(wigCol, 0.80);
  // Cascading 1689 Restoration periwig curls framing left & right cheeks down to the shoulders!
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      const wx = cx + side * (46 + row * 2.5) * u;
      const wy = hc - 8 * u + row * 18 * u;
      const rx = (15 - row * 0.8) * u, ry = 12 * u;
      p.ell(wx, wy, rx, ry, row % 2 ? wigCol : shCol, 3.2 * u);
    }
  }
};

const drawHatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number) => {
  if (!o.hat) return;
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(2.5 * (rnd(seed, 20) - 0.5));
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);

  if (o.hat === "wren_wig_tricorn") {
    const yb = crown + 0.22 * HH;
    const brim = R([
      [cx - 66 * u, yb + 4 * u], [cx - 26 * u, yb - 0.30 * HH], [cx, yb - 0.40 * HH],
      [cx + 26 * u, yb - 0.30 * HH], [cx + 66 * u, yb + 4 * u], [cx, yb + 11 * u],
    ]);
    p.shadedFill(brim, "#222536", "#131520", light, 62 * u, 0.35);
    p.band(brim.concat([brim[0]]), "#e8c45a", 2.2 * u, 1.2 * u, "round");
    p.poly(brim, null, ow * 0.9);
  } else if (o.hat === "mayor_wig_hat") {
    // Velvet 1689 Mayor's ceremonial cocked hat with gold medallion & crimson feather plume
    const yb = crown + 0.21 * HH;
    const body = R([
      [cx - 68 * u, yb + 4 * u], [cx - 34 * u, yb - 0.40 * HH], [cx, yb - 0.48 * HH],
      [cx + 34 * u, yb - 0.40 * HH], [cx + 68 * u, yb + 4 * u], [cx, yb + 10 * u],
    ]);
    p.shadedFill(body, "#262134", "#151220", light, 64 * u, 0.4);
    p.band(body.concat([body[0]]), "#f0c850", 2.0 * u, 1.1 * u, "round");
    p.poly(body, null, ow);
    const [gx, gy] = R([[cx + 12 * u, yb - 0.21 * HH]])[0];
    p.ell(gx, gy, 7.5 * u, 10.5 * u, "#f0c850", 2.4 * u);
    const [px, py] = R([[cx, yb - 0.52 * HH]])[0];
    p.ell(px, py, 12 * u, 8.5 * u, "#d4353d", 2.4 * u);
  } else if (o.hat === "alderman_hat") {
    // Broad-brimmed 1689 English Alderman hat with gold buckle band
    const yb = crown + 0.22 * HH, ht = 0.54 * HH, wb = 0.31 * W, wt = 0.33 * W;
    const body = R([[cx - wb, yb], [cx - wt, yb - ht], [cx + wt, yb - ht], [cx + wb, yb]]);
    p.shadedFill(body, "#2b2836", "#1a1722", light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.08 * HH], [cx + wt + 4 * u, yb - 0.08 * HH]]), "#c89e42", 0.09 * HH, 1.0 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + u]])[0];
    p.ell(bx, by, 0.48 * W, 0.055 * HH, "#1d1b24", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "mason_cap" || o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "hair" ? 0.38 : 0.29) * HH;
    const keep = (_x: number, y: number) => y < cut;
    const n = hp.length, sIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(sIdx), ...hp.slice(0, sIdx)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    const col = o.hat === "hair" ? o.hair! : o.cap!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "cap" || o.hat === "mason_cap") {
      const s = facing || 1, [px, py] = R([[cx + s * 6 * u, cut + 1.5 * u]])[0];
      p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, (a * 180) / Math.PI);
    }
  }
};

export type PropKind = null | "scroll" | "ruler" | "pointUp" | "cheer" | "cane" | "coinbag" | "mallet" | "phone";
export type CharOpts = {
  phase?: number; expr?: Expr; mode?: "stand" | "walk" | "stomp";
  look?: number; lookY?: number; blink?: number;
  talk?: number;          // 0..1 from 30fps voice_env.json -> drives syllable lip-sync + head-talk nod!
  purpleLevel?: number;   // 0..1 rising liquid purple flush from chin -> crown (like @ricksclips3000 railroad boss!)
  armHipL?: boolean;      // sassy/authoritative left hand on hip!
  prop?: PropKind; propAmt?: number;
  tilt?: number; headTilt?: number;
  light?: number; facing?: -1 | 0 | 1; seed?: number;
};

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.10, legs: 1.40, tw: 0.80 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.94 },
  kid:   { a: 112, torso: 0.85, legs: 1.00, tw: 0.72 },
};

export const drawCharacter = (p: Pen, o: Outfit, opts: CharOpts) => {
  const {
    phase = 0, expr = "neutral", mode = "stand", look = 0, lookY = 0, blink = 0,
    talk = 0, purpleLevel = 0, armHipL = false,
    prop = null, propAmt = 1, tilt = 0, headTilt = 0, light = DEF_LIGHT, facing = 0, seed = 1,
  } = opts;
  const Bd = BUILD[o.build ?? "adult"], two = Math.PI * 2;
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  const bob = mode === "walk" ? 0.024 * tall * Math.cos(2 * two * phase)
    : mode === "stomp" ? -Math.abs(Math.sin(two * phase)) * 0.06 * tall
    : talk > 0.15 ? -talk * 4.5 * u : 0; // subtle energetic bounce when speaking!
  const torsoBot = sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.45);
  const legW = 5.8 * u, footW = 7.5 * u;

  // 1. Legs & planted outward feet
  p.rot = null;
  const lift = mode === "walk" ? 48 : mode === "stomp" ? 78 : 0;
  for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = lift ? Math.max(0, Math.sin(two * (phase + ph))) * lift : 0;
    const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
    const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.14), (hipY + fy) / 2 - up * 0.08];
    p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
    if (o.boots !== INK) p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], footW + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], footW, o.boots);
  }

  // 2. Bean Torso + Expressive Arms
  const sway = mode === "walk" ? 1.8 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const T: Blob = {
    a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.18 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7,
  };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const sw = mode === "walk" ? Math.sin(two * phase) : 0;
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    return [S, [ex, S[1] + 0.48 * HH], [ex + side * 3 * u + fwd * 12 * u, chin + 1.02 * HH - Math.abs(fwd) * 8 * u]];
  };

  let armL: [P2, P2, P2] = armHipL
    ? [sh(-1), [tcx - 1.36 * T.a, chin + 0.48 * HH], [tcx - 0.92 * T.a, chin + 0.78 * HH]] // authoritative hand-on-hip!
    : hang(-1, -sw);
  let armR: [P2, P2, P2] = hang(1, sw);
  let frontR = false, frontL = false;

  if (prop === "cheer") {
    const S1 = sh(-1), S2 = sh(1), wv = Math.sin(phase * two) * 8 * u;
    armL = [S1, [S1[0] - 18 * u, S1[1] - 0.35 * HH], [S1[0] - 26 * u + wv, S1[1] - 0.85 * HH]];
    armR = [S2, [S2[0] + 18 * u, S2[1] - 0.35 * HH], [S2[0] + 26 * u - wv, S2[1] - 0.85 * HH]];
  } else if (prop === "pointUp" || prop === "phone") {
    const S2 = sh(1);
    armR = [S2, [S2[0] + 16 * u, S2[1] - 0.22 * HH], [S2[0] + 22 * u, S2[1] - 0.78 * HH]];
    frontR = true;
  } else if (prop === "cane") {
    const S2 = sh(1), liftC = Math.max(0, propAmt) * 28 * u;
    armR = [S2, [S2[0] + 16 * u, S2[1] + 0.34 * HH - liftC * 0.5], [S2[0] + 22 * u, S2[1] + 0.56 * HH - liftC]];
    frontR = true;
  } else if (prop === "coinbag") {
    const S2 = sh(1), pull = clamp(propAmt, 0, 1) * 14 * u;
    armR = [S2, [S2[0] + 18 * u, S2[1] + 0.22 * HH], [S2[0] + 24 * u - pull, S2[1] - 0.08 * HH]];
    frontR = true;
  } else if (prop === "mallet") {
    const S2 = sh(1), hit = clamp(propAmt, 0, 1);
    armR = [S2, [S2[0] + 16 * u, S2[1] + (-0.1 + 0.35 * hit) * HH], [S2[0] + 26 * u, S2[1] + (-0.42 + 0.65 * hit) * HH]];
    frontR = true;
  } else if (prop === "scroll" || prop === "ruler") {
    const S2 = sh(1);
    armR = [S2, [S2[0] + 14 * u, S2[1] + 0.36 * HH], [S2[0] + 5 * u, S2[1] + 0.26 * HH]];
    frontR = true;
  }

  const drawArm = (pts: [P2, P2, P2]) => {
    p.stroke(curve(pts[0], pts[1], pts[2]), 5.2 * u, armCol);
    if (o.cuffs) {
      const [wx, wy] = pts[2], [ex, ey] = pts[1];
      const dx = ex - wx, dy = ey - wy, l = Math.hypot(dx, dy) || 1;
      p.band([[wx, wy], [wx + (dx / l) * 10 * u, wy + (dy / l) * 10 * u]], o.cuffs, 9.5 * u, 1.8 * u, "round");
    }
    p.dot(pts[2][0], pts[2][1], 5.6 * u);
  };
  if (!frontL) drawArm(armL);
  if (!frontR) drawArm(armR);

  // 3. Period Costume Details Clipped Inside Bean Torso!
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.vest) {
      p.poly([[tcx - 20 * u, chin - 10 * u], [tcx + 20 * u, chin - 10 * u], [tcx + 14 * u, torsoBot], [tcx - 14 * u, torsoBot]], o.vest, 2.0 * u);
    }
    if (o.ermineFur) {
      // White spotted ermine fur lapels on the 1689 Mayor's scarlet robe!
      for (const s of [-1, 1]) {
        const lx = tcx + s * 22 * u;
        p.poly([[lx - 7 * u, chin - 8 * u], [lx + 7 * u, chin - 8 * u], [lx + 5 * u, torsoBot], [lx - 5 * u, torsoBot]], "#faf7f0", 1.8 * u);
        for (let k = 0; k < 4; k++) p.dot(lx, chin + (16 + k * 24) * u, 1.6 * u, INK);
      }
    }
    if (o.cravat) {
      // Ruffled white 17th-century lace cravat/jabot at throat
      p.poly([[tcx - 11 * u, chin - 4 * u], [tcx + 11 * u, chin - 4 * u], [tcx + 7 * u, chin + 28 * u], [tcx, chin + 33 * u], [tcx - 7 * u, chin + 28 * u]], "#ffffff", 1.8 * u);
    }
    if (o.pocketChain) {
      // Draped gold pocket-watch chain across waistcoat (just like @ricksclips3000!)
      p.arc(tcx + 12 * u, torsoBot - 36 * u, 18 * u, 10 * u, 10, 170, 2.4 * u, "#eab949");
      p.dot(tcx + 28 * u, torsoBot - 34 * u, 2.6 * u, "#eab949");
    }
    if (o.goldCollar) {
      p.arc(tcx, chin + 10 * u, 38 * u, 30 * u, 15, 165, 5.2 * u, "#f2c94c");
      p.ell(tcx, chin + 46 * u, 7.5 * u, 8.5 * u, "#f2c94c", 2.0 * u);
    }
    if (o.leatherApron) {
      p.poly([[tcx - 28 * u, chin + 22 * u], [tcx + 28 * u, chin + 22 * u], [tcx + 32 * u, torsoBot], [tcx - 32 * u, torsoBot]], "#9c6839", 2.2 * u);
    }
    if (o.cameraStrap) {
      p.band([[tcx - 28 * u, chin], [tcx + 16 * u, torsoBot - 24 * u]], "#232630", 4.5 * u, 1.0 * u);
      p.poly([[tcx + 4 * u, torsoBot - 36 * u], [tcx + 26 * u, torsoBot - 36 * u], [tcx + 26 * u, torsoBot - 18 * u], [tcx + 4 * u, torsoBot - 18 * u]], "#2d313d", 2.0 * u);
      p.ell(tcx + 15 * u, torsoBot - 27 * u, 6 * u, 6 * u, "#78b7eb", 1.8 * u);
    }
    if (!o.leatherApron) {
      for (let i = 0; i < 3; i++) {
        const y = chin + 0.34 * HH + i * 0.20 * HH;
        p.dot(tcx + 2 * u * facing, y, 2.8 * u, INK);
        p.dot(tcx + 2 * u * facing, y, 2.0 * u, o.buttons ?? shade(o.jacket, 0.75));
      }
    }
  });
  p.inkRing(tp, ow, thick);

  // 4. Foreground Arms + Held Period/Modern Props
  if (frontL) drawArm(armL);
  if (frontR) {
    drawArm(armR);
    const [hx, hy] = armR[2];
    if (prop === "scroll") {
      p.band([[hx - 14 * u, hy + 10 * u], [hx + 28 * u, hy - 14 * u]], "#f7f0d8", 11 * u, 2.2 * u, "round");
      p.stroke([[hx + 5 * u, hy - 2 * u], [hx + 9 * u, hy + 5 * u]], 2.4 * u, "#c8323a");
      p.dot(hx, hy, 5.6 * u);
    } else if (prop === "ruler") {
      p.band([[hx, hy + 8 * u], [hx + 8 * u, hy - 44 * u]], "#f0c850", 7.5 * u, 2.0 * u, "butt");
      p.dot(hx, hy, 5.6 * u);
    } else if (prop === "cane") {
      // Gold-knobbed ceremonial cane reaching the stone floor!
      p.band([[hx, hy], [hx + 4 * u, sole - 4 * u]], "#4a2e1b", 4.2 * u, 1.4 * u, "round");
      p.ell(hx, hy - 2 * u, 6.5 * u, 5.5 * u, "#f2c94c", 2.0 * u);
      p.dot(hx, hy, 5.4 * u);
    } else if (prop === "coinbag") {
      // Bulging tan money pouch with gold coins peeking out!
      p.ell(hx + 2 * u, hy + 18 * u, 16 * u, 18 * u, "#d4a45a", 2.6 * u);
      p.poly([[hx - 6 * u, hy + 2 * u], [hx + 10 * u, hy + 2 * u], [hx + 6 * u, hy - 7 * u], [hx - 2 * u, hy - 7 * u]], "#d4a45a", 2.2 * u);
      p.dot(hx + 2 * u, hy + 18 * u, 5.5 * u, "#f5cc4d");
      p.dot(hx, hy, 5.6 * u);
    } else if (prop === "mallet") {
      p.band([[hx, hy + 8 * u], [hx + 10 * u, hy - 28 * u]], "#8a5a34", 4.5 * u, 1.5 * u, "round");
      p.poly([[hx - 2 * u, hy - 38 * u], [hx + 22 * u, hy - 34 * u], [hx + 19 * u, hy - 20 * u], [hx - 5 * u, hy - 24 * u]], "#6b4728", 2.2 * u);
      p.dot(hx, hy, 5.6 * u);
    } else if (prop === "phone") {
      p.poly([[hx - 7 * u, hy - 24 * u], [hx + 9 * u, hy - 24 * u], [hx + 9 * u, hy + 4 * u], [hx - 7 * u, hy + 4 * u]], "#1f2430", 2.0 * u);
      p.ell(hx + u, hy - 16 * u, 3.2 * u, 3.2 * u, "#8bd3ff", 1.2 * u);
      p.dot(hx, hy, 5.4 * u);
    }
  }

  // 5. Pure-White Bean Head + Rising Liquid Purple Level + Wig + Hat + Face!
  const talkTilt = talk > 0.12 ? Math.sin(phase * 18) * talk * 3.5 : 0;
  const Ah = A + headTilt + talkTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;

  drawWigBehind(p, o, H, 300, hc, u);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, PAPER_HEAD, mul(PAPER_HEAD, SH_WHITE), light, H.a);

  // Rising purple rage fill from chin -> crown (`0 < purpleLevel <= 1`, exact @ricksclips3000 liquid fill!)
  if (purpleLevel > 0.01) {
    const pClamped = clamp(purpleLevel, 0, 1);
    const yTop = (hc + H.b * 1.05) - pClamped * (2.15 * H.b);
    p.clip(hp, () => {
      const box: P2[] = [[300 - H.a * 1.4, yTop], [300 + H.a * 1.4, yTop], [300 + H.a * 1.4, hc + H.b * 1.4], [300 - H.a * 1.4, hc + H.b * 1.4]];
      p.shadedFill(box, RAGE_PURPLE, mul(RAGE_PURPLE, SH_RAGE), light, H.a);
      if (pClamped < 0.98) p.stroke([[300 - H.a * 1.3, yTop], [300 + H.a * 1.3, yTop]], 2.5 * u, "#5e22b8");
    });
  }

  p.inkRing(hp, ow, thick);
  drawHatOn(p, o, hp, H, 300, hc, light, seed, facing);

  const F = FACE[expr], fx = 300 + 7 * u * facing, ex = 13 * u, ey = hc;
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "cap" && o.hat !== "mason_cap";
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], blink);
    drawEye(p, kind, x, ey, u, side, look, lookY);
    const [dI, dO] = F.brow, by = ey - (brim ? 16.5 : 19.5) * u - talk * 2.2 * u;
    taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5.2 * u, 2.5 * u);
  }
  const mx = 300 + 8 * u * facing, my = hc + 20 * u;
  drawMouth(p, F.mouth, mx, my, u, talk);
  if (o.moustache) {
    for (const s of [-1, 1]) taper(p, [mx + s * 1.5 * u, hc + 12 * u], [mx + s * 18 * u, hc + 10 * u], 5.2 * u, 1.6 * u, o.moustache);
  }
  if (expr === "nervous") p.ell(300 + 40 * u * (facing || 1), hc - 20 * u, 3.2 * u, 5.4 * u, "#9fd4ff", 2 * u);
  p.rot = null;
};

// ---------------- 2D Cartoon FX Sprites ----------------
export const fxSteam = (p: Pen, t: number, dir = 1) => {
  // 45-degree temple steam puffs (matched to @ricksclips3000 railroad boss!)
  const e = 1 - (1 - clamp(t, 0, 1)) ** 2;
  for (let i = 0; i < 4; i++) {
    const x = 150 + dir * (18 + (38 + i * 26) * e), y = 195 - (24 + i * 28) * e;
    const r = (16 + i * 9) * (1 - 0.30 * t);
    p.ell(x, y, r * 1.15, r * 0.92, WHITE, Math.max(2.5, 5.5 * (1 - 0.45 * t)));
  }
};

export const fxSquiggle = (p: Pen, t: number) => {
  // Golden frustration/question squiggle beside character cheek (seen in Hwacha commander strip!)
  const pts: P2[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    pts.push([100 + Math.sin(u * Math.PI * 5 + t * 12) * 22 * (1 - 0.3 * u), 210 - u * 150]);
  }
  p.band(pts, "#f5cc4d", 9, 3, "round");
};

export const fxCameraFlash = (p: Pen, t: number) => {
  const a = 1 - clamp(t, 0, 1);
  p.ell(250, 250, 180 * a, 180 * a, `rgba(255,255,240,${(0.9 * a).toFixed(2)})`, 0);
  for (let i = 0; i < 8; i++) {
    const ang = rad(i * 45), r = 230 * (0.4 + 0.6 * (1 - a));
    p.stroke([[250, 250], [250 + Math.cos(ang) * r, 250 + Math.sin(ang) * r]], 10 * a, "#ffffff");
  }
};

export const fxBurst = (p: Pen, t: number, col = "#fff3b0") => {
  const c = 250, e = 1 - (1 - clamp(t, 0, 1)) ** 3;
  for (let i = 0; i < 10; i++) {
    const a = rad(i * 36 + 7 * (i % 2)), r0 = 40, ra = r0 + 185 * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 7 * (1 - t)));
  }
};

export const fxGapBadge = (p: Pen, pulse = 0) => {
  const g = p.g;
  const y0 = 95 - pulse * 4, y1 = 205 + pulse * 4;
  p.stroke([[150, y0], [150, y1]], 10, "#ffd84a");
  p.poly([[150, y0 - 18], [132, y0 + 10], [168, y0 + 10]], "#ffd84a", 5);
  p.poly([[150, y1 + 18], [132, y1 - 10], [168, y1 - 10]], "#ffd84a", 5);
  g.fillStyle = "#181926";
  g.strokeStyle = "#ffd84a";
  g.lineWidth = 6;
  g.beginPath(); g.roundRect(172, 114, 218, 72, 16); g.fill(); g.stroke();
  g.fillStyle = "#ffffff";
  g.font = "900 37px Arial Black, Inter, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("2 IN GAP", 281, 152);
};

export const fxContact = (p: Pen, hex: string) => {
  const g = p.g;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 8, 64, 64, 60);
  gr.addColorStop(0, hex); gr.addColorStop(0.65, hex); gr.addColorStop(1, "#ffffff");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

export const fxShadow = (p: Pen, hex: string) => {
  const g = p.g;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 256);
  g.save(); g.translate(64, 140); g.scale(0.75, 1.55);
  const gr = g.createRadialGradient(0, 0, 6, 0, 0, 68);
  gr.addColorStop(0, hex); gr.addColorStop(0.55, hex); gr.addColorStop(1, "#ffffff");
  g.fillStyle = gr; g.fillRect(-80, -80, 160, 160);
  g.restore();
};
