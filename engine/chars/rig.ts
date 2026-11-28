// Shared Engine: Articulated 2D/2.5D Puppet Rig, Pool, Voice Lip-Sync & 3D Landmarks (engine/chars/rig.ts)
import * as THREE from "three";
import { V3 } from "../core/clock";
import { liveRigTransform, saccadeAt } from "../core/staging";
import { NOINK } from "../look/ink";
import { cardShade, blobMaterial, CARD_K } from "../look/cardshade";
import { Pen, drawCharacter, Outfit, CharOpts } from "./charparts";

let VOICE_ENV: number[] = [];
export const setVoiceEnvelope = (env: number[]): void => { VOICE_ENV = env; };
export const talkAt = (f: number): number => (f >= 0 && f < VOICE_ENV.length ? VOICE_ENV[f] : 0);

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };

const makeEntry = (w: number, h: number): Entry => {
  if (typeof document === "undefined") {
    return { cv: null as unknown as HTMLCanvasElement, tex: new THREE.Texture() as unknown as THREE.CanvasTexture, w, h };
  }
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];

  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void): Req {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }

  flush(): void {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r); else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) {
      if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0];
        const i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        if (e.cv) {
          const g = e.cv.getContext("2d")!;
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, e.w, e.h);
          g.setTransform(r.k, 0, 0, r.k, 0, 0);
          r.draw(new Pen(g));
          e.tex.needsUpdate = true;
        }
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => {
  if (typeof document === "undefined") {
    return new THREE.Texture();
  }
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();

export const SU = 0.00215;
export const BODY_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
export const CARD_GEO = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
  r: Req | null = null;

  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY_GEO, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }

  bind(): void {
    const t = this.r?.tex;
    if (t) { this.mat.map = t; this.dmat.map = t; }
  }
}

export class Fx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  soft: THREE.MeshBasicMaterial;
  blob: THREE.MeshBasicMaterial;
  r: Req | null = null;

  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.45, side: THREE.DoubleSide, fog: false, toneMapped: false });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD_GEO, this.mat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }

  use(soft: boolean): void {
    this.mesh.material = soft ? this.soft : this.mat;
  }

  bind(): void {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t;
      this.mesh.material = this.blob;
      this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t;
      this.soft.map = t;
      this.mesh.renderOrder = 2;
    }
  }
}

// ---------------- Declarative Staging & 3D Landmark Projection ----------------

export interface ActorPlacement {
  id: string;
  outfit: Outfit;
  pos: V3;
  yaw?: number;
  scale?: number;
  floorY?: number;
  airborne?: boolean;
  speaking?: boolean;
  /** Optional static seed override for deterministic eye saccades & breathing. */
  seed?: number;
  opts: CharOpts;
}

export interface ActorLandmarks {
  actorId: string;
  feetBottom: V3;
  torsoCenter: V3;
  faceCenter: V3;
  headTop: V3;
  leftShoulder: V3;
  rightShoulder: V3;
  speaking: boolean;
}

/**
 * Computes exact 3D world-space landmark coordinates of a 2D character card
 * for mathematical collision, grounding, and NDC framing gates.
 */
export function getActorLandmarks(p: ActorPlacement): ActorLandmarks {
  const sc = p.scale ?? 1.0;
  const isKid = p.outfit.build === "kid";
  const hScale = (isKid ? 0.78 : 1.0) * sc;
  const hatExtra =
    p.outfit.hat === "shako_1831" || p.outfit.hat === "top_hat" || p.outfit.hat === "helmet_plume"
      ? 0.34
      : p.outfit.hat && p.outfit.hat !== "hair"
      ? 0.22
      : 0.08;
  const headCenterY = 1.43 * hScale;
  const headTopY = (1.67 + hatExtra) * hScale;
  const torsoY = 0.90 * hScale;
  const shoulderW = (p.outfit.build === "stout" ? 0.34 : 0.28) * sc;
  const yaw = p.yaw ?? 0;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  return {
    actorId: p.id,
    feetBottom: [p.pos[0], p.pos[1], p.pos[2]],
    torsoCenter: [p.pos[0], p.pos[1] + torsoY, p.pos[2]],
    faceCenter: [p.pos[0], p.pos[1] + headCenterY, p.pos[2]],
    headTop: [p.pos[0], p.pos[1] + headTopY, p.pos[2]],
    leftShoulder: [p.pos[0] - shoulderW * cosY, p.pos[1] + torsoY + 0.16 * hScale, p.pos[2] + shoulderW * sinY],
    rightShoulder: [p.pos[0] + shoulderW * cosY, p.pos[1] + torsoY + 0.16 * hScale, p.pos[2] - shoulderW * sinY],
    speaking: Boolean(p.speaking || (p.opts.talk ?? 0) > 0.08),
  };
}

/**
 * Renders and positions an Actor mesh with automatic live breathing, squash-and-stretch,
 * and eye-dart saccades so cast members are always alive.
 */
export function renderPlacedActor(
  pool: Pool,
  actor: Actor,
  p: ActorPlacement,
  t: number,
  cameraPos?: THREE.Vector3
): void {
  const seed = p.seed ?? p.opts.seed ?? 1;
  const talk = p.opts.talk ?? 0;
  const live = liveRigTransform(t, seed, talk);
  const sac = saccadeAt(t, seed, p.opts.look ?? 0, p.opts.lookY ?? 0);

  const mergedOpts: CharOpts = {
    ...p.opts,
    look: sac.look,
    lookY: sac.lookY,
    headTilt: (p.opts.headTilt ?? 0) + live.headNod * 0.45,
    tilt: (p.opts.tilt ?? 0) + live.bodyTilt * 0.35,
  };

  const key = `${p.id}|${p.outfit.jacket}|${mergedOpts.expr ?? "neutral"}|${mergedOpts.mode ?? "stand"}|${mergedOpts.prop ?? "none"}|${mergedOpts.visor ? 1 : 0}|${mergedOpts.blink ?? 0}|${Math.round((mergedOpts.phase ?? 0) * 20)}|${Math.round(talk * 10)}|${Math.round((mergedOpts.purpleLevel ?? 0) * 20)}|${Math.round(sac.look * 10)}`;
  actor.r = pool.req(key, 600, 1000, 1, (pen) => drawCharacter(pen, p.outfit, mergedOpts));

  const sc = p.scale ?? 1.0;
  actor.mesh.visible = true;
  actor.mesh.position.set(p.pos[0], p.pos[1] + live.bounceY, p.pos[2]);
  actor.mesh.scale.set(sc * live.scaleX, sc * live.squashY, sc);

  if (p.yaw !== undefined) {
    actor.mesh.rotation.y = p.yaw;
  } else if (cameraPos) {
    actor.mesh.rotation.y = Math.atan2(cameraPos.x - p.pos[0], cameraPos.z - p.pos[2]);
  } else {
    actor.mesh.rotation.y = 0;
  }
}
