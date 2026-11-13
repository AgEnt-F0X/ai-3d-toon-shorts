// V2 Lively Period Cast Staging (cast.ts):
//   - Driven by 30fps voice_env.json for authentic syllable lip-sync + head-talk bounce
//   - Rising liquid purple head-fill (f286..f306) + 45-deg temple steam puffs + golden frustration squiggle
//   - 1689 Stonemasons in leather aprons tapping mallets during column installation
//   - Modern Tourists with DSLR camera strap + smartphone flash on shutter click!
import * as THREE from "three";
import {
  Pen, drawCharacter, WREN, MAYOR, MASON, councillor, tourist,
  fxSteam, fxSquiggle, fxCameraFlash, fxBurst, fxGapBadge, fxContact, fxShadow,
  Outfit, Expr, CharOpts,
} from "./toon";
import { FPS, SHOTS, UPPER_Y, CAP_TOP, BEAM_Y, clamp01, smooth } from "./story";
import { Mode } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

let VOICE_ENV: number[] = [];
export const setVoiceEnvelope = (env: number[]) => { VOICE_ENV = env; };
const talkAt = (f: number) => (f >= 0 && f < VOICE_ENV.length ? VOICE_ENV[f] : 0);

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00215;
const BODY_GEO = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD_GEO = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY_GEO, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}

export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.45, side: THREE.DoubleSide, fog: false, toneMapped: false });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD_GEO, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 2;
    }
  }
}

export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; size: [number, number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 40) => Math.round(v * n) / n;
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];

const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 300; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(16 + 48 * hh(i * 31 + n, 13));
  }
  return 0;
};

const tier = (d: number): [number, number, number] =>
  d < 3.8 ? [1440, 2400, 2.4] : d < 7.8 ? [960, 1600, 1.6] : [480, 800, 0.8];

const tmp = new THREE.Vector3();
const light2D = (cam: CamInfo) => {
  const sx = cam.sun.dot(cam.right), sy = -cam.sun.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

const CONTACT: Record<Mode, [number, number, number]> = {
  day: [0.22, 0.23, 0.35],
  night: [0.16, 0.17, 0.34],
  golden: [0.24, 0.20, 0.34],
};
const TAIL: [number, number, number] = [0.44, 0.46, 0.64];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

const addBlob = (out: Stage, mode: Mode, sun: THREE.Vector3, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(sun.x, sun.z) || 1, ox = -sun.x / hl, oz = -sun.z / hl, rot = Math.atan2(-ox, -oz);
  if (mode === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.15, sun.y)));
    const len = Math.min(2.0, Math.max(0.5, 1.5 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, 1);
    out.fx.push({ key: `blob|sh|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.015, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[mode], 1);
  out.fx.push({ key: `blob|ct|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.02, z: z + oz * 0.03 * sc, w: 0.54 * sc, h: 0.42 * sc, flat: true, rot });
};

const addChar = (out: Stage, cam: CamInfo, mode: Mode, tag: string, seed: number, outfit: Outfit, x: number, y: number, z: number, opts: CharOpts, sc = 1) => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / sc;
  const [w, h, k] = tier(d);
  const light = light2D(cam);
  const fullOpts: CharOpts = { ...opts, light, seed };
  const key = `${tag}|${JSON.stringify(fullOpts, (_k, v) => (typeof v === "number" ? q(v, 36) : v))}`;
  out.places.push({ key, x, y, z, scale: sc, size: [w, h, k], draw: (p) => drawCharacter(p, outfit, fullOpts) });
  addBlob(out, mode, cam.sun, x, y, z, sc);
};

export const stageAt = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS;
  const out: Stage = { places: [], fx: [] };
  const mode = SHOTS[id - 1].light;
  const GAP_Y = (CAP_TOP + BEAM_Y) * 0.5;
  const vTalk = talkAt(f);

  if (id === 1) {
    // Shot 1 (0..4.36s): Opens RIGHT on the 2-inch gap badge ("He secretly left a two-inch gap"), then glides down to Wren!
    const badgeAlpha = clamp01(1 - (t - 2.2) / 0.5);
    if (badgeAlpha > 0.02) {
      const pulse = Math.sin(t * 8);
      out.fx.push({
        key: `gapbadge1|${q(pulse, 12)}`, cw: 410, ch: 300, draw: (p) => fxGapBadge(p, q(pulse, 12)),
        x: 0.30, y: GAP_Y, z: -2.05, w: 0.52 * badgeAlpha, h: 0.38 * badgeAlpha,
      });
    }
    const sly = t >= 2.50 - LEAD;
    // Saccade eye dart: glances at viewer on "this town hall"
    const eyeLook = t < 3.2 ? -0.7 : 0.2;
    addChar(out, cam, mode, "wren", 11, WREN, 0.88, 0, -1.75, {
      mode: "stand", expr: sly ? "sly" : "smirk", prop: "scroll", armHipL: true,
      facing: -1, look: eyeLook, headTilt: sly ? 3.5 : 0, blink: lidAt(t, 11, [2.50, 3.2]),
    });
  } else if (id === 2) {
    // Shot 2 (4.36..10.53s): Mayor walks in with cane, looks up at wide ceiling, & purple liquid rises up his face (9.55..10.25s)!
    const walkU = clamp01((t - 4.45) / 2.25);
    const mz = -2.8 + 3.4 * smooth(walkU);
    const walking = walkU < 0.99;
    const lookUp = t >= 7.04 - LEAD && t < 9.35;
    const purpleLvl = clamp01((t - 9.52) / 0.65); // exact rising liquid purple fill!
    const isPurple = purpleLvl > 0.02;

    addChar(out, cam, mode, "mayor", 22, MAYOR, 0.62, 0, mz, {
      mode: walking ? "walk" : "stand",
      phase: (t * 1.45) % 1,
      expr: isPurple ? "rage" : lookUp ? "alarm" : "stern",
      purpleLevel: q(purpleLvl, 24),
      armHipL: !walking,
      prop: "cane",
      propAmt: isPurple ? 0.45 : 0,
      lookY: lookUp ? -1.3 : 0,
      headTilt: lookUp ? -9 : isPurple ? 2 * Math.sin(t * 28) : 0,
      facing: -1,
      blink: lidAt(t, 22, [7.04, 9.52]),
    });
    if (purpleLvl >= 0.85) {
      const su = ((t - 10.0) * 2.2) % 1;
      for (const dir of [-1, 1]) {
        out.fx.push({
          key: `steam2|${dir}|${q(su, 20)}`, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(su, 20), dir),
          x: 0.62 + dir * 0.44, y: 1.76, z: 0.55, w: 0.58, h: 0.58,
        });
      }
    }
    // Wren calmly examining plans beside him, glancing sideways at the purple Mayor!
    addChar(out, cam, mode, "wren", 11, WREN, -0.78, 0, 0.65, {
      mode: "stand", expr: isPurple ? "sly" : "neutral", prop: "scroll",
      facing: 1, look: isPurple ? 0.9 : 0.4, headTilt: isPurple ? -3 : 0, blink: lidAt(t, 11, [9.55]),
    });
  } else if (id === 3) {
    // Shot 3 (10.53..13.33s): Mayor FULL PURPLE + LIP-SYNCED SHOUT ("One meeting upstairs and we'll crash right through the floor!")
    const caneStamp = t >= 10.60 && t < 11.10 ? Math.sin(((t - 10.60) / 0.25) * Math.PI) : t >= 11.82 && t < 12.35 ? 0.9 : 0.2;
    addChar(out, cam, mode, "mayor3", 22, MAYOR, 0.58, 0, 0.6, {
      mode: "stand",
      expr: "rage",
      purpleLevel: 1.0,
      talk: q(vTalk, 16), // real syllable lip-sync + head-talk bounce!
      phase: t,
      armHipL: true,
      prop: "cane",
      propAmt: q(caneStamp, 16),
      tilt: -2.5,
      facing: -1,
      blink: lidAt(t, 22, [11.85]),
    });
    const su = ((t - 10.53) * 2.0) % 1;
    for (const dir of [-1, 1]) {
      out.fx.push({
        key: `steam3|${dir}|${q(su, 20)}`, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(su, 20), dir),
        x: 0.58 + dir * 0.45, y: 1.78, z: 0.55, w: 0.60, h: 0.60,
      });
    }
    addChar(out, cam, mode, "wren3", 11, WREN, -0.78, 0, 0.6, {
      mode: "stand", expr: "nervous", prop: "scroll", facing: 1, look: 0.85, blink: lidAt(t, 11),
    });
  } else if (id === 4) {
    // Shot 4 (13.33..19.13s): Mayor shakes & snatches back gold coin pouch ("refuses to pay... a single penny") -> Masons lock 4 columns!
    const snatch = smooth((t - 15.3) / 0.45);
    const columnsDone = t >= 17.5;
    addChar(out, cam, mode, "mayor4", 22, MAYOR, 0.72, 0, 0.55, {
      mode: "stand",
      expr: columnsDone ? "proud" : "stern",
      armHipL: true,
      prop: "coinbag",
      propAmt: q(snatch, 16),
      talk: t < 16.2 ? q(vTalk * 0.65, 12) : 0,
      phase: t,
      facing: -1,
      headTilt: columnsDone ? 3 : -2,
      blink: lidAt(t, 22, [15.3, 17.5]),
    });
    if (t >= 13.8 && t < 16.3) {
      out.fx.push({
        key: `sq|${q(t % 1, 16)}`, cw: 200, ch: 260, draw: (p) => fxSquiggle(p, q(t % 1, 16)),
        x: 1.12, y: 1.68, z: 0.50, w: 0.36, h: 0.46,
      });
    }
    addChar(out, cam, mode, "wren4", 11, WREN, -0.82, 0, 0.55, {
      mode: "stand",
      expr: t >= 16.8 - LEAD ? "sly" : "stern",
      prop: "scroll",
      facing: 1,
      look: t >= 16.8 ? -0.3 : 0.7,
      headTilt: t >= 16.8 ? 4 : -2,
      blink: lidAt(t, 11, [16.8]),
    });
    // Two 1689 Stonemasons in leather aprons tapping wooden mallets as columns lock in (16.8..19.1s)!
    if (t >= 16.6) {
      for (const [mIdx, mx, mz] of [[0, -0.72, -1.8], [1, 0.72, 1.8]] as const) {
        const tap = Math.abs(Math.sin((t - 17.0) * 8 + mIdx));
        addChar(out, cam, mode, `mason${mIdx}`, 60 + mIdx, MASON, mx, 0, mz, {
          mode: "stand", expr: "smirk", prop: "mallet", propAmt: q(tap, 12),
          facing: mx < 0 ? 1 : -1, blink: lidAt(t, 60 + mIdx),
        }, 0.96);
      }
    }
    const czs = [-5.4, -1.8, 1.8, 5.4];
    czs.forEach((cz, idx) => {
      const th = 17.10 + idx * 0.36 + 0.22;
      if (t >= th && t < th + 5 / FPS) {
        const bu = (t - th) / (5 / FPS);
        out.fx.push({ key: `cburst|${q(bu, 16)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(bu, 16)), x: 0, y: 0.48, z: cz, w: 0.82, h: 0.82 });
      }
    });
  } else if (id === 5) {
    // Shot 5 (19.13..24.33s): Upstairs Council Chamber (y = UPPER_Y): march -> synchronized STOMP (21.00s) -> cheer (21.90s)!
    const marching = t < 20.75;
    const stomping = t >= 20.75 && t < 21.55;
    const cheering = t >= 21.88 - LEAD;
    const spots: [number, number][] = [[0.0, 1.6], [-1.35, 2.1], [1.35, 2.1], [-2.45, 2.7], [2.45, 2.7], [-0.75, 3.1], [0.75, 3.1]];
    spots.forEach(([sx, sz], i) => {
      const zWalk = marching ? sz + (20.75 - t) * 1.05 : sz;
      const outfit = i === 0 ? MAYOR : councillor(i);
      const jumpY = stomping ? Math.max(0, Math.sin(((t - 20.75) / 0.25) * Math.PI)) * 0.26 : cheering ? Math.max(0, Math.sin(t * 8.5 + i)) * 0.10 : 0;
      addChar(out, cam, mode, i === 0 ? "mayorU" : `counc${i}`, 30 + i, outfit, sx, UPPER_Y + jumpY, zWalk, {
        mode: marching ? "walk" : stomping ? "stomp" : "stand",
        phase: marching ? (t * 1.6 + i * 0.12) % 1 : cheering ? (t * 1.8 + i * 0.2) % 1 : 0,
        expr: cheering ? (i % 2 ? "laugh" : "grin") : stomping ? "proud" : "stern",
        prop: cheering ? "cheer" : i === 0 && !marching ? "cane" : null,
        blink: lidAt(t, 30 + i, [21.00, 21.88]),
      });
    });
    if (t >= 21.00 && t < 21.00 + 6 / FPS) {
      const bu = (t - 21.00) / (6 / FPS);
      for (const bx of [-1.2, 0.0, 1.2]) {
        out.fx.push({ key: `stompB|${q(bu, 16)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(bu, 16)), x: bx, y: UPPER_Y + 0.18, z: 1.9, w: 0.75, h: 0.75 });
      }
    }
  } else if (id === 6) {
    // Shot 6 (24.33..30.80s): Night-Blue cutaway — Wren pointing up at the glowing oak beam arch load path!
    addChar(out, cam, mode, "wrenN", 11, WREN, -1.35, 0, -2.4, {
      mode: "stand", expr: "smirk", prop: "pointUp", armHipL: true,
      facing: 1, lookY: -1.0, blink: lidAt(t, 11),
    });
  } else if (id === 7) {
    // Shot 7 (30.80..34.63s): Golden Sunset macro — Wren standing on wooden inspection scaffold tapping brass caliper at the 2-inch gap!
    addChar(out, cam, mode, "wrenG", 11, WREN, 0.44, 2.38, -1.78, {
      mode: "stand", expr: t >= 33.10 - LEAD ? "sly" : "smirk", prop: "ruler",
      talk: t >= 31.0 && t < 31.8 ? q(vTalk * 0.5, 10) : 0, phase: t,
      facing: -1, look: t >= 33.4 ? 0.2 : -0.7, headTilt: t >= 33.1 ? 3.5 : 0,
      blink: lidAt(t, 11, [33.10]),
    });
    const pulse = Math.sin(t * 7);
    out.fx.push({
      key: `gapbadgeG|${q(pulse, 12)}`, cw: 410, ch: 300, draw: (p) => fxGapBadge(p, q(pulse, 12)),
      x: 0.22, y: GAP_Y, z: -2.05, w: 0.50, h: 0.37,
    });
  } else if (id === 8) {
    // Shot 8 (34.63..39.50s): Modern Tourists pointing & snapping smartphone photo (37.24s) -> seamless crane up to gap!
    const tSpots: [number, number, "pointUp" | "phone" | null][] = [
      [-0.75, -2.4, "pointUp"], [0.85, -2.1, "phone"], [-1.55, 0.5, null], [1.35, 1.2, "pointUp"], [0.15, 3.2, null],
    ];
    tSpots.forEach(([tx, tz, pr], i) => {
      const zPos = pr ? tz : tz - (t - 34.63) * 0.40;
      addChar(out, cam, mode, `tour${i}`, 80 + i, tourist(i), tx, 0, zPos, {
        mode: pr ? "stand" : "walk",
        phase: ((t - 34.63) * 1.25 + i * 0.25) % 1,
        expr: i === 0 ? "awe" : i % 2 ? "grin" : "proud",
        prop: pr,
        lookY: pr ? -1.2 : 0,
        headTilt: pr ? -6 : 0,
        facing: tx < 0 ? 1 : -1,
        blink: lidAt(t, 80 + i, [37.24]),
      }, i === 3 ? 0.76 : 1.0);
    });
    // Smartphone camera shutter flash at 37.24s!
    if (t >= 37.24 && t < 37.24 + 5 / FPS) {
      const fu = (t - 37.24) / (5 / FPS);
      out.fx.push({
        key: `cflash|${q(fu, 12)}`, cw: 500, ch: 500, draw: (p) => fxCameraFlash(p, q(fu, 12)),
        x: 1.05, y: 1.72, z: -2.15, w: 0.95, h: 0.95, soft: true,
      });
    }
    // As camera cranes up into Frame 0 (t >= 38.6s), fade in the 2-inch gap badge so it matches Frame 0 seamlessly!
    if (t >= 38.65) {
      const pop = smooth((t - 38.65) / 0.55);
      const pulse = Math.sin(t * 8);
      out.fx.push({
        key: `gapbadgeLoop|${q(pulse, 12)}`, cw: 410, ch: 300, draw: (p) => fxGapBadge(p, q(pulse, 12)),
        x: 0.30, y: GAP_Y, z: -2.05, w: 0.52 * pop, h: 0.38 * pop,
      });
    }
  }

  return out;
};
