// Broughton Suspension Bridge Period Cast Staging & Choreography (cast.ts):
//   - Driven by 30fps voice_env.json for authentic syllable lip-sync + head-talk bounce
//   - Synchronized 126 BPM lock-step stomping (Shots 1, 2, 4) vs. scrambled footsteps (Shot 8)
//   - Sergeant's rising purple face + temple steam eruption in Shot 3
//   - Plunged Redcoats chest-deep in river with cartoon water splashes (Shot 5)
//   - British Officer narrator beside playground swing (Shot 6) & mallet hammering warning sign (Shot 7)
//   - Continuous eye saccades & idle breathing so standing characters never freeze
import * as THREE from "three";
import {
  Pen, drawCharacter, REDCOAT_SOLDIER, REDCOAT_SERGEANT, BRITISH_OFFICER, tourist,
  fxWhistleNotes, fxSplashBurst, fxBoltSnapSpark, fxSteam, fxBurst, fxContact, fxShadow,
  Outfit, Expr, CharOpts,
} from "./toon";
import { saccadeAt, idleAlive, springImpulse } from "./anim";
import { FPS, SHOTS, TOTAL, clamp01, smooth, LOOP_XFADE_START } from "./story";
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

const DECK_Y = 0.85;       // Bridge surface
const BANK_Y = 0.00;       // Riverbank / Park lawn surface
const WATER_CHAR_Y = -2.05; // Puts soldiers chest-deep in river water (water plane is at y = -1.10)

export const stageAt = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS;
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  const mode = s.light;
  const vTalk = talkAt(f);
  const shotProgress = clamp01((f - s.a) / Math.max(1, s.b - s.a));

  // Synchronized 126 BPM cadence: 2.1 steps per second
  const marchPhase = (t * 1.05) % 1;

  // ==============================================================
  // Shot 1 (f0..119): Hook - 6 Redcoats marching whistling onto bridge
  // ==============================================================
  if (id === 1) {
    const soldiers = [
      { x: -0.65, z: -5.5, seed: 101 },
      { x:  0.65, z: -5.5, seed: 102 },
      { x: -0.65, z: -3.5, seed: 103 },
      { x:  0.65, z: -3.5, seed: 104 },
      { x: -0.65, z: -1.5, seed: 105 },
      { x:  0.65, z: -1.5, seed: 106 },
    ];

    for (let i = 0; i < soldiers.length; i++) {
      const sol = soldiers[i];
      const sac = saccadeAt(t, sol.seed, 0.0, -0.1);
      addChar(out, cam, mode, `soldier1_${i}`, sol.seed, REDCOAT_SOLDIER, sol.x, DECK_Y, sol.z, {
        mode: "stomp",
        phase: marchPhase,
        expr: "grin",
        prop: "musket",
        facing: 0,
        look: sac.look,
        lookY: sac.lookY,
        blink: lidAt(t, sol.seed),
      });
    }

    // Floating 2D musical eighth-notes drifting from front whistling soldiers
    const noteTime = (t * 1.4) % 1;
    out.fx.push({
      key: `whistle1|${q(noteTime, 24)}`, cw: 300, ch: 300,
      draw: (p) => fxWhistleNotes(p, noteTime, 1),
      x: -0.35, y: DECK_Y + 1.65, z: -5.6, w: 0.65, h: 0.65,
    });
    out.fx.push({
      key: `whistle2|${q(noteTime, 24)}`, cw: 300, ch: 300,
      draw: (p) => fxWhistleNotes(p, (noteTime + 0.5) % 1, -1),
      x: 0.95, y: DECK_Y + 1.65, z: -5.6, w: 0.65, h: 0.65,
    });
  }

  // ==============================================================
  // Shot 2 (f119..258): Setting - Wooden deck bounces under boots, Sergeant turns purple
  // ==============================================================
  else if (id === 2) {
    const s2End = s.b / FPS;
    const bounce = 0.12 * Math.sin(2.1 * Math.PI * t);
    const purpleLvl = t > s2End - 0.8 ? smooth((t - (s2End - 0.8)) / 0.7) : 0;

    // Sergeant at front of column
    const sergSac = saccadeAt(t, 201, 0.1, 0.1);
    addChar(out, cam, mode, "sergeant2", 201, REDCOAT_SERGEANT, 0.0, DECK_Y + bounce, -3.5, {
      mode: "stomp",
      phase: marchPhase,
      expr: t > s2End - 0.8 ? "rage" : "stern",
      purpleLevel: q(purpleLvl, 24),
      prop: "musket",
      facing: 0,
      look: sergSac.look,
      lookY: sergSac.lookY,
      blink: lidAt(t, 201),
    });

    if (purpleLvl >= 0.5) {
      const su = ((t - (s2End - 0.4)) * 3.0) % 1;
      for (const dir of [-1, 1]) {
        out.fx.push({
          key: `steam2|${dir}|${q(su, 20)}`, cw: 300, ch: 300,
          draw: (p) => fxSteam(p, q(su, 20), dir),
          x: dir * 0.42, y: DECK_Y + bounce + 1.40, z: -3.5, w: 0.55, h: 0.55,
        });
      }
    }

    // Soldiers marching behind looking nervously down at bouncing planks
    const soldiers = [
      { x: -0.85, z: -1.5, seed: 202 },
      { x:  0.85, z: -1.5, seed: 203 },
      { x: -0.85, z:  0.5, seed: 204 },
      { x:  0.85, z:  0.5, seed: 205 },
    ];
    for (let i = 0; i < soldiers.length; i++) {
      const sol = soldiers[i];
      const sac = saccadeAt(t, sol.seed, 0.0, 0.7); // look down at deck!
      addChar(out, cam, mode, `soldier2_${i}`, sol.seed, REDCOAT_SOLDIER, sol.x, DECK_Y + bounce, sol.z, {
        mode: "stomp",
        phase: marchPhase,
        expr: "nervous",
        lookY: 0.7, // looking down at bouncing floorboards!
        look: sac.look,
        prop: "musket",
        facing: 0,
        blink: lidAt(t, sol.seed),
      });
    }
  }

  // ==============================================================
  // Shot 3 (f258..322): Rage - Sergeant close-up shout & temple steam
  // ==============================================================
  else if (id === 3) {
    const sergIdle = idleAlive(t, 301, vTalk);
    addChar(out, cam, mode, "sergeant3", 301, REDCOAT_SERGEANT, 0.0, DECK_Y, -3.50, {
      mode: "stand",
      expr: "rage",
      purpleLevel: 1.0,
      talk: q(vTalk, 16), // authentic syllable lip-sync!
      prop: "pointUp",
      propAmt: 0.85,
      armHipL: true,
      tilt: -2.5 + sergIdle.bodyTilt * 0.2,
      headTilt: sergIdle.headNod,
      facing: 0,
      look: 0.0,
      lookY: -0.1,
      blink: lidAt(t, 301, [8.70]),
    });

    const su = ((t - 8.6) * 2.5) % 1;
    for (const dir of [-1, 1]) {
      out.fx.push({
        key: `steam3|${dir}|${q(su, 20)}`, cw: 300, ch: 300,
        draw: (p) => fxSteam(p, q(su, 20), dir),
        x: dir * 0.44, y: DECK_Y + 1.76, z: -3.50, w: 0.62, h: 0.62,
      });
    }
  }

  // ==============================================================
  // Shot 4 (f322..430): Build - Full column of 8 Redcoats stomping violently
  // ==============================================================
  else if (id === 4) {
    const bounce = 0.25 * Math.sin(2.1 * Math.PI * t);
    const soldiers = [
      { x: -0.75, z: -4.5, seed: 401 },
      { x:  0.75, z: -4.5, seed: 402 },
      { x: -0.75, z: -2.5, seed: 403 },
      { x:  0.75, z: -2.5, seed: 404 },
      { x: -0.75, z: -0.5, seed: 405 },
      { x:  0.75, z: -0.5, seed: 406 },
      { x: -0.75, z:  1.5, seed: 407 },
      { x:  0.75, z:  1.5, seed: 408 },
    ];

    for (let i = 0; i < soldiers.length; i++) {
      const sol = soldiers[i];
      const sac = saccadeAt(t, sol.seed, 0.0, 0.0);
      addChar(out, cam, mode, `soldier4_${i}`, sol.seed, REDCOAT_SOLDIER, sol.x, DECK_Y + bounce, sol.z, {
        mode: "stomp",
        phase: marchPhase, // Exact identical phase = synchronized column stomp!
        expr: "alarm", // wide-open dot eyes, NOT sleeping neutral
        prop: "musket",
        facing: 0,
        look: sac.look,
        blink: lidAt(t, sol.seed),
      });
    }
  }

  // ==============================================================
  // Shot 5 (f430..573): Crash - Anchor bolt shears, soldiers plunge into river
  // ==============================================================
  else if (id === 5) {
    // Part A (f < s.a + 28): Spawn fxBoltSnapSpark at (-2.15, 1.65, -15.8)
    if (f < s.a + 28) {
      const dtA = Math.max(0, (f - s.a) / 28);
      out.fx.push({
        key: `spark5|${q(dtA, 20)}`, cw: 300, ch: 300,
        draw: (p) => fxBoltSnapSpark(p, q(dtA, 20)),
        x: -2.15, y: 1.65, z: -15.8, w: 0.95, h: 0.95,
      });
    }
    // Part B (f >= s.a + 28): Place 5 REDCOAT_SOLDIER chest-deep in river at y = WATER_CHAR_Y (-2.05)
    else {
      const dtB = (f - (s.a + 28)) / FPS;
      const plunged = [
        { x: -1.1, z: -5.5, seed: 501 },
        { x:  0.0, z: -4.5, seed: 502 },
        { x:  1.1, z: -5.2, seed: 503 },
        { x: -0.6, z: -2.8, seed: 504 },
        { x:  0.8, z: -3.0, seed: 505 },
      ];

      for (let i = 0; i < plunged.length; i++) {
        const sol = plunged[i];
        const sac = saccadeAt(t, sol.seed, 0.0, -0.4);
        addChar(out, cam, mode, `plunged5_${i}`, sol.seed, REDCOAT_SOLDIER, sol.x, WATER_CHAR_Y, sol.z, {
          mode: "stand",
          expr: "alarm",
          prop: "cheer", // waving arms in distress!
          facing: (i % 2 === 0 ? 1 : -1) as (1 | -1),
          look: sac.look,
          lookY: sac.lookY,
          blink: lidAt(t, sol.seed),
        });

        // Water droplet splashes around soldiers
        const splashU = (dtB * 1.5 + i * 0.2) % 1;
        out.fx.push({
          key: `splash5_${i}|${q(splashU, 20)}`, cw: 300, ch: 300,
          draw: (p) => fxSplashBurst(p, q(splashU, 20)),
          x: sol.x, y: -0.85, z: sol.z, w: 0.75, h: 0.75,
        });
      }
    }
  }

  // ==============================================================
  // Shot 6 (f573..706): Pivot - Night-Blue cutaway, Officer explains resonance beside swing
  // ==============================================================
  else if (id === 6) {
    const offIdle = idleAlive(t, 601, vTalk);
    const offSac = saccadeAt(t, 601, -0.3, 0.0);

    // Narrator (British Officer) on park lawn at (-15.15, BANK_Y, -17.80) facing swing
    addChar(out, cam, mode, "officer6", 601, BRITISH_OFFICER, -15.15, BANK_Y, -17.80, {
      mode: "stand",
      expr: "sly",
      talk: q(vTalk, 16), // authentic syllable lip-sync!
      prop: "pointUp",
      propAmt: 0.75,
      armHipL: true,
      facing: 1,
      tilt: offIdle.bodyTilt * 0.3,
      headTilt: offIdle.headNod,
      look: offSac.look,
      lookY: offSac.lookY,
      blink: lidAt(t, 601),
    });

    // Kid (tourist(3)) swinging at (-13.80, BANK_Y + 0.35 + Math.abs(Math.sin(t * 2.1 * Math.PI)) * 0.25, -18.0 + Math.sin(t * 2.1 * Math.PI) * 0.85)
    const kidY = BANK_Y + 0.35 + Math.abs(Math.sin(t * 2.1 * Math.PI)) * 0.25;
    const kidZ = -18.0 + Math.sin(t * 2.1 * Math.PI) * 0.85;
    addChar(out, cam, mode, "kid6", 602, tourist(3), -13.80, kidY, kidZ, {
      mode: "sit",
      expr: "laugh",
      prop: "cheer",
      facing: -1,
      blink: lidAt(t, 602),
    }, 0.85);
  }

  // ==============================================================
  // Shot 7 (f706..844): Reveal - British Officer hammers 'BREAK STEP' sign
  // ==============================================================
  else if (id === 7) {
    const s7Start = s.a / FPS;
    const tH1 = 25.34, tH2 = 25.74, tH3 = 26.14;
    const hammerAmt = Math.abs(Math.sin((t - s7Start) * 9));

    // British Officer at (1.05, BANK_Y, -13.9) hammering warning sign
    addChar(out, cam, mode, "officer7", 701, BRITISH_OFFICER, 1.05, BANK_Y, -13.9, {
      mode: "stand",
      expr: "proud",
      talk: q(vTalk * 0.6, 12),
      prop: "mallet",
      propAmt: q(hammerAmt, 16),
      facing: 1,
      look: 0.3,
      lookY: -0.2,
      blink: lidAt(t, 701, [tH1, tH2, tH3]),
    });

    // Spark burst on nail head during hammer strikes
    for (const [st, idx] of [[tH1, 1], [tH2, 2], [tH3, 3]] as [number, number][]) {
      const dt = t - st;
      if (dt >= 0 && dt < 0.25) {
        out.fx.push({
          key: `burst7_${idx}|${q(dt, 20)}`, cw: 200, ch: 200,
          draw: (p) => fxBurst(p, q(dt / 0.25, 20), "#fde047"),
          x: 1.85, y: 1.75, z: -14.05, w: 0.42, h: 0.42,
        });
      }
    }

    // Soggy soldiers in background shallow river smiling
    const soggy = [
      { x: -1.2, z: -8.0, seed: 702 },
      { x:  0.2, z: -6.5, seed: 703 },
      { x: -0.5, z: -5.0, seed: 704 },
    ];
    for (let i = 0; i < soggy.length; i++) {
      const sol = soggy[i];
      addChar(out, cam, mode, `soggy7_${i}`, sol.seed, REDCOAT_SOLDIER, sol.x, WATER_CHAR_Y, sol.z, {
        mode: "stand",
        expr: "grin",
        facing: (i % 2 === 0 ? 1 : -1) as (1 | -1),
        blink: lidAt(t, sol.seed),
      });
    }
  }

  // ==============================================================
  // Shot 8 (f844..946): Loop Tail - Scrambled footsteps -> glides into Frame 0
  // ==============================================================
  else if (id === 8) {
    const soldiers = [
      { x: -0.65, z: -5.5, seed: 101 },
      { x:  0.65, z: -5.5, seed: 102 },
      { x: -0.65, z: -3.5, seed: 103 },
      { x:  0.65, z: -3.5, seed: 104 },
      { x: -0.65, z: -1.5, seed: 105 },
      { x:  0.65, z: -1.5, seed: 106 },
    ];

    const inLoopXfade = f >= LOOP_XFADE_START;
    const loopBlend = inLoopXfade ? clamp01((f - LOOP_XFADE_START) / Math.max(1, (TOTAL - 1) - LOOP_XFADE_START)) : 0;

    for (let i = 0; i < soldiers.length; i++) {
      const sol = soldiers[i];
      // Desynchronized ("break step") phase per soldier: (t * 1.35 + idx * 0.29) % 1
      const scramblePhase = (t * 1.35 + i * 0.29) % 1;
      const finalPhase = 0.0; // Exact match to Frame 0 (t = 0) phase!
      const activePhase = inLoopXfade ? scramblePhase * (1 - loopBlend) + finalPhase * loopBlend : scramblePhase;

      const sac = saccadeAt(t, sol.seed, 0.0, 0.0);
      const sac0 = saccadeAt(0, sol.seed, 0.0, -0.1);
      const activeLook = inLoopXfade ? sac.look * (1 - loopBlend) + sac0.look * loopBlend : sac.look;
      const activeLookY = inLoopXfade ? sac.lookY * (1 - loopBlend) + sac0.lookY * loopBlend : sac.lookY;

      addChar(out, cam, mode, `soldier8_${i}`, sol.seed, REDCOAT_SOLDIER, sol.x, DECK_Y, sol.z, {
        mode: inLoopXfade && loopBlend > 0.5 ? "stomp" : "walk",
        phase: activePhase,
        expr: inLoopXfade && loopBlend > 0.5 ? "grin" : "smile",
        prop: "musket",
        facing: 0,
        look: activeLook,
        lookY: activeLookY,
        blink: inLoopXfade ? 0 : lidAt(t, sol.seed),
      });
    }

    // In final frames, fade in the whistle notes to match Frame 0
    if (inLoopXfade && loopBlend > 0.3) {
      out.fx.push({
        key: `whistle1_loop|0`, cw: 300, ch: 300,
        draw: (p) => fxWhistleNotes(p, 0, 1),
        x: -0.35, y: DECK_Y + 1.65, z: -5.6, w: 0.65 * loopBlend, h: 0.65 * loopBlend,
      });
      out.fx.push({
        key: `whistle2_loop|0`, cw: 300, ch: 300,
        draw: (p) => fxWhistleNotes(p, 0.5, -1),
        x: 0.95, y: DECK_Y + 1.65, z: -5.6, w: 0.65 * loopBlend, h: 0.65 * loopBlend,
      });
    }
  }

  return out;
};
