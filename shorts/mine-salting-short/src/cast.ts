// 1872 Great Diamond & Gold Mine Salting Cast Staging (cast.ts):
//   - Procedural vector bean characters with full multi-angle and lip-sync support
//   - Zero-dead-frame liveRigTransform with continuous breathing, talk bounce & squash/stretch
//   - Philip Arnold (teal hoodie, ribbed mustard beanie with wavy bangs, coffee mug / shotgun)
//   - John Slack (red flannel, suspenders, miner hat)
//   - Banker / Assayer (green headband, oriental tunic, gold scales)
//   - Tycoon & Charles Tiffany (Victorian top hat, cravat, curled mustache, jeweler loupe)
//   - Geologist Clarence King (scholar coat, bowler hat, blueprint/scroll)
import * as THREE from "three";
import {
  Pen, drawCharacter, MINER_PHILIP, MINER_SLACK, BANKER_ASSAYER, TYCOON_1872, GEOLOGIST_KING,
  fxSteam, fxSquiggle, fxBurst, fxCoinSparkle, fxSweatDrops, fxContact, fxShadow,
  Outfit, Expr, CharOpts,
} from "./toon";
import { FPS, SHOTS, clamp01, smooth } from "./story";
import { Mode } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

let VOICE_ENV: number[] = [];
export const setVoiceEnvelope = (env: number[]) => { VOICE_ENV = env; };
const talkAt = (f: number) => (f >= 0 && f < VOICE_ENV.length ? VOICE_ENV[f] : 0);

// Continuous idle breathing + voice-driven talk bounce + squash-and-stretch (Section 3B)
export function liveRigTransform(f: number, phaseOffset: number, talkAmp: number) {
  const t = f / 30;
  const breathY = Math.sin(t * 2.8 + phaseOffset) * 0.025;
  const talkBounce = talkAmp * 0.055;
  const squashX = 1.0 - talkAmp * 0.035 + Math.sin(t * 2.8 + phaseOffset) * 0.012;
  const stretchY = 1.0 + talkAmp * 0.045 - Math.sin(t * 2.8 + phaseOffset) * 0.012;
  const headTilt = Math.sin(t * 1.9 + phaseOffset) * 0.035 + talkAmp * 0.04;
  return { y: breathY + talkBounce, sx: squashX, sy: stretchY, rotZ: headTilt };
}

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

const addChar = (out: Stage, cam: CamInfo, mode: Mode, tag: string, seed: number, outfit: Outfit, x: number, y: number, z: number, opts: CharOpts, f: number, phaseOffset = 0, sc = 1) => {
  // Apply liveRigTransform for zero-dead-frame liveliness
  const talkAmp = opts.talk ?? 0;
  const rig = liveRigTransform(f, phaseOffset, talkAmp);
  const posY = y + rig.y;
  const rotZDeg = (rig.rotZ * 180) / Math.PI;

  const d = cam.pos.distanceTo(tmp.set(x, posY + 1.2, z)) / sc;
  const [w, h, k] = tier(d);
  const light = light2D(cam);
  const fullOpts: CharOpts = {
    ...opts,
    light,
    seed,
    headTilt: (opts.headTilt ?? 0) + rotZDeg,
  };
  const key = `${tag}|${JSON.stringify(fullOpts, (_k, v) => (typeof v === "number" ? q(v, 36) : v))}`;
  out.places.push({ key, x, y: posY, z, scale: sc * rig.sy, size: [w, h, k], draw: (p) => drawCharacter(p, outfit, fullOpts) });
  addBlob(out, mode, cam.sun, x, y, z, sc);
};

export const stageAt = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS;
  const out: Stage = { places: [], fx: [] };
  const mode = SHOTS[id - 1].light;
  const vTalk = talkAt(f);

  if (id === 1) {
    // Shot 1 (f0..f118): Miner Philip blasts raw diamonds from shotgun into rock wall!
    const isBlast = f >= 14 && f < 24;
    addChar(out, cam, mode, "philip1", 101, MINER_PHILIP, -0.55, 0.38, -2.3, {
      mode: "stand",
      expr: isBlast ? "rage" : "smirk",
      prop: "shotgun",
      facing: 1,
      talk: vTalk * 0.8,
      look: 0.8,
      lookY: -0.2,
      headTilt: isBlast ? -8 : 0,
      blink: lidAt(t, 101, [0.5, 2.6]),
    }, f, 0.0);

    // Muzzle blast spark & particle burst
    if (f >= 14 && f < 28) {
      const u = (f - 14) / 14;
      out.fx.push({
        key: `blast1|${q(u, 16)}`, cw: 260, ch: 260, draw: (p) => fxBurst(p, q(u, 16), "#facc15"),
        x: -0.10, y: 1.35, z: -2.5, w: 0.65, h: 0.65,
      });
    }
  } else if (id === 2) {
    // Shot 2 (f118..f326): Setting - Two prospectors hiking deep into Wyoming
    const walkPhase = (t * 1.6) % 1;
    addChar(out, cam, mode, "philip2", 101, MINER_PHILIP, -0.45, 0, -2.2, {
      mode: "walk",
      phase: walkPhase,
      expr: "sly",
      prop: "coinbag",
      facing: 1,
      look: 0.5,
      blink: lidAt(t, 101, [5.0, 8.5]),
    }, f, 0.2);
    addChar(out, cam, mode, "slack2", 102, MINER_SLACK, 0.35, 0, -2.5, {
      mode: "walk",
      phase: (walkPhase + 0.5) % 1,
      expr: "neutral",
      prop: "coinbag",
      facing: 1,
      look: 0.3,
      blink: lidAt(t, 102, [5.8, 9.4]),
    }, f, 0.8);

    // Exertion sweat drops during dusty hike
    if (t >= 6.0 && t <= 9.0) {
      out.fx.push({
        key: `sweat2|${q(t % 0.5, 12)}`, cw: 200, ch: 200, draw: (p) => fxSweatDrops(p, q(t % 0.5, 12)),
        x: 0.40, y: 1.70, z: -2.4, w: 0.30, h: 0.30,
      });
    }
  } else if (id === 3) {
    // Shot 3 (f326..f454): Bait - SF Bank mahogany counter, dumping raw gems sack!
    const isSlam = f >= 330 && f < 350;
    addChar(out, cam, mode, "assayer3", 103, BANKER_ASSAYER, -0.45, 0, -2.35, {
      mode: "stand",
      expr: "alarm",
      prop: "scales",
      facing: 1,
      look: 0.8,
      headTilt: -3,
      blink: lidAt(t, 103, [11.8]),
    }, f, 0.4);
    addChar(out, cam, mode, "slack3", 102, MINER_SLACK, 0.45, 0, -1.45, {
      mode: "stand",
      expr: "rage",
      talk: vTalk,
      prop: "coinbag",
      propAmt: isSlam ? 0.8 : 0.2,
      facing: -1,
      look: -0.7,
      blink: lidAt(t, 102, [12.4, 14.2]),
    }, f, 1.0);

    // Sparkling gems on the mahogany counter
    if (f >= 335) {
      out.fx.push({
        key: `spark3|${q(t % 0.4, 12)}`, cw: 200, ch: 200, draw: (p) => fxCoinSparkle(p, q(t % 0.4, 12)),
        x: 0.15, y: 0.95, z: -1.8, w: 0.35, h: 0.35,
      });
    }
  } else if (id === 4) {
    // Shot 4 (f454..f616): Greed - Charles Tiffany & Tycoons inspect cache with jeweler loupe
    const inspectLoupe = t >= 16.5;
    addChar(out, cam, mode, "assayer4", 103, BANKER_ASSAYER, -0.45, 0, -2.35, {
      mode: "stand",
      expr: "proud",
      facing: 1,
      prop: "scales",
      look: 0.5,
      blink: lidAt(t, 103, [16.0, 19.2]),
    }, f, 0.3);
    addChar(out, cam, mode, "tycoon4", 104, TYCOON_1872, 0.40, 0, -1.45, {
      mode: "stand",
      expr: inspectLoupe ? "grin" : "stern",
      prop: "spyglass",
      facing: -1,
      look: -0.6,
      lookY: 0.5,
      headTilt: 4,
      blink: lidAt(t, 104, [17.0, 19.8]),
    }, f, 1.2);

    // Sparkling glints on diamonds
    if (t >= 17.0) {
      out.fx.push({
        key: `spark4|${q(t % 0.4, 12)}`, cw: 200, ch: 200, draw: (p) => fxCoinSparkle(p, q(t % 0.4, 12)),
        x: 0.05, y: 1.05, z: -1.8, w: 0.40, h: 0.40,
      });
    }
  } else if (id === 5) {
    // Shot 5 (f616..f760): Payout - Syndicate hands over $600,000 cash on the spot!
    addChar(out, cam, mode, "tycoon5", 104, TYCOON_1872, -0.40, 0, -2.35, {
      mode: "stand",
      expr: "smirk",
      prop: "banknotes",
      facing: 1,
      look: 0.6,
      blink: lidAt(t, 104, [21.5, 24.2]),
    }, f, 0.5);
    addChar(out, cam, mode, "philip5", 101, MINER_PHILIP, 0.45, 0, -1.45, {
      mode: "stand",
      expr: "proud",
      prop: "banknotes",
      facing: -1,
      look: -0.6,
      blink: lidAt(t, 101, [22.0, 24.8]),
    }, f, 1.4);

    // Frantic excitement squiggles
    out.fx.push({
      key: `sq5|${q(t % 0.5, 10)}`, cw: 200, ch: 200, draw: (p) => fxSquiggle(p, q(t % 0.5, 10)),
      x: -0.40, y: 1.85, z: -2.3, w: 0.35, h: 0.35,
    });
  } else if (id === 6) {
    // Shot 6 (f760..f997): Pivot - "You see," Night-blue cutaway with geologist Clarence King
    // Headroom carefully preserved with camera positioned at lookY = 1.35m
    addChar(out, cam, mode, "geologist6", 105, GEOLOGIST_KING, -0.45, 0.45, -0.6, {
      mode: "stand",
      expr: "awe",
      prop: "blueprint",
      facing: 1,
      look: 0.7,
      lookY: 0.5,
      headTilt: 3,
      blink: lidAt(t, 105, [27.0, 30.5]),
    }, f, 0.6);
  } else if (id === 7) {
    // Shot 7 (f997..f1159): Expose - Sandstone shotgun blast marks found, swindlers vanished
    addChar(out, cam, mode, "philip7", 101, MINER_PHILIP, -0.55, 0.38, -2.3, {
      mode: "stand",
      expr: "sly",
      prop: "coffee_mug",
      facing: 1,
      look: 0.5,
      lookY: 0.0,
      headTilt: -2,
      blink: lidAt(t, 101, [34.0, 37.2]),
    }, f, 0.1);
    addChar(out, cam, mode, "slack7", 102, MINER_SLACK, 0.40, 0, -2.5, {
      mode: "stand",
      expr: "grin",
      prop: "banknotes",
      facing: -1,
      look: -0.6,
      lookY: 0.2,
      blink: lidAt(t, 102, [34.8, 38.0]),
    }, f, 0.7);
  } else if (id === 8) {
    // Shot 8 (f1159..f1286): Loop Tail - Tycoons $600,000 poorer, empty certificate & rising purple realization
    const purple = clamp01((f - 1165) / 55);
    addChar(out, cam, mode, "tycoon8", 104, TYCOON_1872, 0.25, 0, -1.8, {
      mode: "stand",
      expr: "alarm",
      prop: "scroll",
      purpleLevel: purple,
      facing: -1,
      look: 0.0,
      headTilt: 4,
      blink: lidAt(t, 104, [40.0]),
    }, f, 1.1);

    // Sweat drops & realizing steam
    out.fx.push({
      key: `sweat8|${q(t % 0.6, 12)}`, cw: 200, ch: 200, draw: (p) => fxSweatDrops(p, q(t % 0.6, 12)),
      x: 0.48, y: 1.80, z: -1.75, w: 0.35, h: 0.35,
    });
    if (purple > 0.4) {
      out.fx.push({
        key: `steam8|${q(t % 0.4, 10)}`, cw: 200, ch: 200, draw: (p) => fxSteam(p, q(t % 0.4, 10)),
        x: 0.25, y: 2.10, z: -1.8, w: 0.45, h: 0.45,
      });
    }
  }

  return out;
};
