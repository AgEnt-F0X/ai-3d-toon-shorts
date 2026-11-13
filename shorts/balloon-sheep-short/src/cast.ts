// V2 Lively Period Cast Staging (cast.ts):
//   - Driven by 30fps voice_env.json for authentic syllable lip-sync + head-talk bounce
//   - Rising liquid purple head-fill (f286..f306) + 45-deg temple steam puffs + golden frustration squiggle
//   - 1689 Stonemasons in leather aprons tapping mallets during column installation
//   - Modern Tourists with DSLR camera strap + smartphone flash on shutter click!
import * as THREE from "three";
import {
  Pen, drawCharacter, LOUIS_XVI, DOCTOR, NARRATOR, WREN, MAYOR, MASON, councillor, tourist,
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
  const vTalk = talkAt(f);

  if (id === 1) {
    // Shot 1 (0..3.47s): Hook - Narrator points up at hot air balloon in Versailles courtyard
    const eyeLook = t < 2.0 ? -0.5 : 0.2;
    addChar(out, cam, mode, "narrator1", 11, NARRATOR, 0.40, 0, 0.2, {
      mode: "stand", expr: "smirk", prop: "pointUp", armHipL: true,
      talk: q(vTalk, 16),
      facing: -1, look: eyeLook, headTilt: 2.5, blink: lidAt(t, 11, [1.8]),
    });
  } else if (id === 2) {
    // Shot 2 (3.57..7.68s): King Louis XVI tapping gold sceptre ("refuses to risk a single human life")
    const walking = t < 5.0;
    addChar(out, cam, mode, "king2", 22, LOUIS_XVI, 0.35, 0, 0.35, {
      mode: walking ? "walk" : "stand",
      phase: (t * 1.4) % 1,
      expr: "stern",
      talk: q(vTalk, 16),
      armHipL: true,
      prop: "cane",
      propAmt: t >= 4.2 && t < 4.8 ? 0.7 : 0.2,
      facing: -1,
      blink: lidAt(t, 22, [4.2, 6.8]),
    });
    // Courtier bowing beside king
    addChar(out, cam, mode, "courtier2", 33, councillor(0), -0.55, 0, 0.30, {
      mode: "stand", expr: "smirk", facing: 1, look: 0.8, headTilt: -4, blink: lidAt(t, 33),
    });
  } else if (id === 3) {
    // Shot 3 (7.76..9.27s): Doctor furious shout ("Toxic sky air will boil their blood!")
    addChar(out, cam, mode, "doctor3", 44, DOCTOR, 0.20, 0, 0.35, {
      mode: "stand",
      expr: "rage",
      purpleLevel: 1.0,
      talk: q(vTalk, 16),
      armHipL: true,
      prop: "ruler",
      tilt: -2.0,
      facing: -1,
      blink: lidAt(t, 44),
    });
    // Rising steam clouds from doctor's temples!
    const su = ((t - 7.76) * 2.2) % 1;
    for (const dir of [-1, 1]) {
      out.fx.push({
        key: `steamD|${dir}|${q(su, 20)}`, cw: 300, ch: 300, draw: (p) => fxSteam(p, q(su, 20), dir),
        x: 0.20 + dir * 0.44, y: 1.76, z: 0.35, w: 0.58, h: 0.58,
      });
    }
  } else if (id === 4) {
    // Shot 4 (9.37..12.50s): Inventors loading the sheep Montauciel into wicker basket
    addChar(out, cam, mode, "inventor4", 11, NARRATOR, -0.75, 0, 1.1, {
      mode: "stand", expr: "smirk", prop: "scroll", talk: q(vTalk * 0.7, 12),
      facing: 1, look: -0.2, blink: lidAt(t, 11),
    });
    addChar(out, cam, mode, "helper4", 55, councillor(1), 0.75, 0, 1.1, {
      mode: "stand", expr: "grin", facing: -1, look: 0.4, blink: lidAt(t, 55),
    });
  } else if (id === 5) {
    // Shot 5 (12.60..15.82s): Balloon flight & landing
    addChar(out, cam, mode, "narrator5", 11, NARRATOR, -0.40, 0, 0.4, {
      mode: "stand", expr: "awe", prop: "pointUp", talk: q(vTalk * 0.6, 12),
      lookY: -1.2, headTilt: -5, facing: 1, blink: lidAt(t, 11),
    });
  } else if (id === 6) {
    // Shot 6 (15.92..18.92s): "You see," Night-Blue reveal
    // Narrator pointing out the mechanism
    addChar(out, cam, mode, "narrator6", 11, NARRATOR, -0.70, 0, 1.0, {
      mode: "stand", expr: "sly", prop: "pointUp", armHipL: true,
      talk: q(vTalk, 16), facing: 1, lookY: -0.4, blink: lidAt(t, 11),
    });
  } else if (id === 7) {
    // Shot 7 (19.02..21.25s): Royal triumph - King Louis and court cheering!
    addChar(out, cam, mode, "king7", 22, LOUIS_XVI, 0.35, 0, 0.35, {
      mode: "stand", expr: "laugh", prop: "cheer", talk: q(vTalk * 0.5, 12),
      facing: -1, blink: lidAt(t, 22),
    });
    addChar(out, cam, mode, "court7", 33, councillor(0), -0.55, 0, 0.30, {
      mode: "stand", expr: "grin", prop: "cheer", facing: 1, blink: lidAt(t, 33),
    });
  } else if (id === 8) {
    // Shot 8 (21.33..22.87s): Narrator pointing to balloon as camera glides into Frame 0 anchor
    addChar(out, cam, mode, "narrator8", 11, NARRATOR, 0.40, 0, 0.2, {
      mode: "stand", expr: "sly", prop: "pointUp", armHipL: true,
      talk: q(vTalk, 16), facing: -1, look: -0.5, blink: lidAt(t, 11),
    });
  }

  return out;
};
