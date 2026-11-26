import * as THREE from "three";
import {
  drawCharacter, Pen, Outfit, Expr, PropKind,
  fxBurst, fxSquiggle,
} from "./toon";
import { cardShade, CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { SHOTS, clamp01 } from "./story";

let VOICE_ENV: number[] = [];
export const setVoiceEnvelope = (env: number[]) => {
  VOICE_ENV = env;
};

export const SU = 0.00215;
export const CHAR_W = 600;
export const CHAR_H = 1000;
export const CHAR_SOLE_Y = 975;

export const RAIL_ENGINEER: Outfit = {
  jacket: "#1e3a6d", vest: "#152a52", pants: "#172540", boots: "#141824",
  hat: "cap", cap: "#1e3a6d", buttons: "#e8c458", build: "adult",
};

export const RESIDENT_HOME: Outfit = {
  jacket: "#9a4b38", vest: "#6d3226", pants: "#3a3533", boots: "#2a1f1c",
  hat: "hair", hair: "#2b201c", build: "adult",
};

export const OFFICE_ENGINEER: Outfit = {
  jacket: "#3b485e", vest: "#263042", pants: "#222936", boots: "#181d26",
  hat: "hair", hair: "#221a18", cravat: true, build: "adult",
};

export const EIJI_NAKATSU: Outfit = {
  jacket: "#9c7a4c", vest: "#6b502e", pants: "#323a45", boots: "#2a221c",
  hat: "hair", hair: "#3d3835", cameraStrap: true, build: "adult",
};

export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };

export class Pool {
  private map = new Map<string, Req>();
  get(key: string, w: number, h: number, k: number, draw: (p: Pen) => void): THREE.CanvasTexture {
    let r = this.map.get(key);
    if (!r) {
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const g = cv.getContext("2d")!;
      g.clearRect(0, 0, w, h);
      draw(new Pen(g));
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.anisotropy = 8;
      r = { key, w, h, k, draw, tex };
      this.map.set(key, r);
    }
    return r.tex!;
  }
}

// PlaneGeometry translated so sole=975 sits at exact local y=0!
const BODY_GEO = (() => {
  const g = new THREE.PlaneGeometry(CHAR_W * SU, CHAR_H * SU);
  g.translate(0, (CHAR_SOLE_Y - CHAR_H / 2) * SU, 0);
  return g;
})();

export class Actor {
  readonly group = new THREE.Group();
  readonly card: THREE.Mesh;
  readonly mat: THREE.MeshLambertMaterial;
  readonly shadow: THREE.Mesh;
  readonly footLocalY = 0;

  constructor() {
    this.mat = cardShade(
      new THREE.MeshLambertMaterial({
        color: "#ffffff",
        transparent: true,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      })
    );
    this.card = new THREE.Mesh(BODY_GEO, this.mat);
    this.card.layers.set(NOINK);
    this.card.castShadow = true;

    // Clean alpha-transparent dark ground shadow (zero white rectangle!)
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 0.42),
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.004;
    this.shadow.layers.set(NOINK);

    this.group.add(this.shadow, this.card);
  }

  setTex(tex: THREE.CanvasTexture) {
    if (this.mat.map !== tex) {
      this.mat.map = tex;
      this.mat.needsUpdate = true;
    }
  }
}

export class Fx {
  readonly mesh: THREE.Mesh;
  readonly mat: THREE.MeshBasicMaterial;
  constructor(w = 1.0, h = 1.0) {
    this.mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat);
    this.mesh.layers.set(NOINK);
  }
  setTex(tex: THREE.CanvasTexture) {
    if (this.mat.map !== tex) {
      this.mat.map = tex;
      this.mat.needsUpdate = true;
    }
  }
}

export type Place = {
  id: string;
  key: string;
  draw: (p: Pen) => void;
  x: number;
  y: number; // exact sole world Y!
  z: number;
  scale?: number;
  vx?: number;
  vz?: number;
  hopOffset?: number;
  surfaceY: number;
};

export type FxPlace = {
  key: string;
  cw: number;
  ch: number;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  rot?: number;
};

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };

export function updateCharacterLocomotion(
  surfaceY: number,
  hopOffset = 0,
  vx = 0,
  vz = 0,
  f = 0,
  scale = 1.0
): { worldCenterY: number; worldFootY: number; isWalking: boolean; walkPhase: number } {
  const speed = Math.hypot(vx, vz);
  const isWalking = speed > 0.08;
  const walkPhase = isWalking ? Math.sin(f * 0.42) : 0;
  const hop = Math.max(0, hopOffset);
  const worldFootY = surfaceY + 0.012 + hop;
  void scale;
  // Since BODY_GEO has sole at local y=0, group.position.y === worldFootY!
  return { worldCenterY: worldFootY, worldFootY, isWalking, walkPhase };
}

export function resetCastVisibility(actors: Actor[], fxs: Fx[]) {
  for (const a of actors) a.group.visible = false;
  for (const fx of fxs) fx.mesh.visible = false;
}

function drawAlphaShadow(p: Pen) {
  const g = p.g;
  g.clearRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 8, 64, 64, 60);
  gr.addColorStop(0, "rgba(22, 16, 32, 0.55)");
  gr.addColorStop(0.55, "rgba(22, 16, 32, 0.28)");
  gr.addColorStop(1, "rgba(22, 16, 32, 0.0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
}

function drawSparkleStar(p: Pen, t: number) {
  const g = p.g;
  g.save();
  g.translate(160, 160);
  const sc = 0.78 + 0.22 * Math.sin(t * 0.45);
  g.scale(sc, sc);
  g.fillStyle = "#fde047";
  g.strokeStyle = "#241726";
  g.lineWidth = 6;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 92 : 32;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

export function stageAt(id: number, f: number): Stage {
  const s = SHOTS[id - 1];
  const sx = s.setX;
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const places: Place[] = [];
  const fx: FxPlace[] = [];

  const blink = (seed: number) => ((f + seed) % 81) < 4;
  const breathe = (seed: number) => Math.sin((f + seed) * 0.14) * 0.006;
  const talk4fps = (fVal: number) => {
    const fQuant = Math.floor(fVal / 7.5) * 7.5;
    const idx = Math.min(VOICE_ENV.length - 1, Math.max(0, Math.round(fQuant)));
    return VOICE_ENV[idx] ?? (0.35 + 0.35 * Math.abs(Math.sin(fQuant * 0.6)));
  };

  if (id === 1) {
    // Shot 1: Rail engineer standing cleanly on station platform (floorY = 0.90)
    const loc = updateCharacterLocomotion(s.floorY, 0, 0, 0, f, 0.88);
    const bl = blink(11) ? 1 : 0;
    const nod = Math.sin(f * 0.12) * 0.05;
    places.push({
      id: "s1_eng",
      key: `s1_eng_${bl}_${Math.round(nod * 20)}`,
      surfaceY: s.floorY,
      x: sx + 0.88,
      y: loc.worldFootY + breathe(1),
      z: 1.55,
      scale: 0.88,
      draw: (p) =>
        drawCharacter(p, RAIL_ENGINEER, {
          facing: -1,
          look: -0.35,
          expr: "awe",
          blink: bl,
          prop: "pointUp",
          headTilt: nod,
          talk: 0,
        }),
    });
  } else if (id === 2) {
    // Shot 2: Track-side inspector startled by blunt train shockwave
    const bl = blink(23) ? 1 : 0;
    const jump = u > 0.22 && u < 0.52 ? Math.sin(((u - 0.22) / 0.30) * Math.PI) * 0.14 : 0;
    const locJ = updateCharacterLocomotion(s.floorY, jump, 0, 0, f, 0.86);
    const expr: Expr = u > 0.20 ? "alarm" : "neutral";
    places.push({
      id: "s2_eng",
      key: `s2_eng_${expr}_${bl}`,
      surfaceY: s.floorY,
      x: sx + 0.62,
      y: locJ.worldFootY + breathe(2),
      z: 2.15,
      scale: 0.86,
      hopOffset: jump,
      draw: (p) =>
        drawCharacter(p, RAIL_ENGINEER, {
          facing: -1,
          look: -0.5,
          expr,
          blink: bl,
          prop: null,
          headTilt: u > 0.20 ? -0.14 : 0,
          talk: 0,
        }),
    });
    // Anchor fxBurst right at the tunnel mouth where the boom erupts!
    if (u > 0.18 && u < 0.72) {
      const bf = Math.floor((f - s.a) / 4);
      fx.push({
        key: `s2_burst_${bf}`,
        cw: 320,
        ch: 320,
        draw: (p) => fxBurst(p, (f - s.a) * 0.14, "#ffd166"),
        x: sx - 1.35,
        y: 1.50,
        z: 0.55,
        w: 1.65,
        h: 1.65,
      });
    }
  } else if (id === 3) {
    // Shot 3: Angry resident standing clearly beside table (never blocked by table!)
    const loc = updateCharacterLocomotion(s.floorY, 0, 0, 0, f, 0.90);
    const bl = blink(37) ? 1 : 0;
    const tk = talk4fps(f);
    const tkQ = Math.round(tk * 4) / 4;
    const gesture = u < 0.48 ? "alarm" : "rage";
    const prop: PropKind = u >= 0.48 ? "pointUp" : null;
    places.push({
      id: "s3_res",
      key: `s3_res_${gesture}_${bl}_${tkQ}_${prop ?? "n"}`,
      surfaceY: s.floorY,
      x: sx - 0.42,
      y: loc.worldFootY + breathe(5),
      z: 0.55,
      scale: 0.90,
      draw: (p) =>
        drawCharacter(p, RESIDENT_HOME, {
          facing: 1,
          look: 0.25,
          expr: gesture,
          blink: bl,
          prop,
          headTilt: Math.sin(f * 0.25) * 0.08,
          talk: tkQ,
        }),
    });
    // Anchor fxSquiggle directly above/beside resident's temple!
    const sq = Math.floor(f / 5);
    fx.push({
      key: `s3_sq_${sq}`,
      cw: 240,
      ch: 240,
      draw: (p) => fxSquiggle(p, f * 0.2),
      x: sx - 0.14,
      y: loc.worldFootY + 1.82,
      z: 0.58,
      w: 0.48,
      h: 0.48,
    });
  } else if (id === 4) {
    // Shot 4: Two engineers flanking the drafting table (both full bodies + table visible!)
    const loc = updateCharacterLocomotion(s.floorY, 0, 0, 0, f, 0.88);
    const bl1 = blink(7) ? 1 : 0;
    const bl2 = blink(41) ? 1 : 0;
    places.push({
      id: "s4_e1",
      key: `s4_e1_${bl1}`,
      surfaceY: s.floorY,
      x: sx - 0.50,
      y: loc.worldFootY + breathe(3),
      z: 0.50,
      scale: 0.88,
      draw: (p) =>
        drawCharacter(p, OFFICE_ENGINEER, {
          facing: 1,
          look: 0.35,
          expr: "nervous",
          blink: bl1,
          prop: "scroll",
          headTilt: -0.06,
          talk: 0,
        }),
    });
    places.push({
      id: "s4_e2",
      key: `s4_e2_${bl2}`,
      surfaceY: s.floorY,
      x: sx + 0.50,
      y: loc.worldFootY + breathe(9),
      z: 0.50,
      scale: 0.88,
      draw: (p) =>
        drawCharacter(p, RAIL_ENGINEER, {
          facing: -1,
          look: -0.35,
          expr: "stern",
          blink: bl2,
          prop: "ruler",
          headTilt: 0.05,
          talk: 0,
        }),
    });
  } else if (id === 5) {
    // Shot 5: ZERO characters (X-ray tunnel cutaway)
  } else if (id === 6) {
    // Shot 6: Eiji Nakatsu on wooden dock left of dive zone (clear of diving bird!)
    const loc = updateCharacterLocomotion(s.floorY, 0, 0, 0, f, 0.86);
    const bl = blink(19) ? 1 : 0;
    const expr: Expr = u < 0.52 ? "awe" : "grin";
    const prop: PropKind = u > 0.55 ? "pointUp" : null;
    places.push({
      id: "s6_eiji",
      key: `s6_eiji_${expr}_${bl}_${prop ?? "n"}`,
      surfaceY: s.floorY,
      x: sx - 0.24,
      y: loc.worldFootY + breathe(6),
      z: 0.85,
      scale: 0.86,
      draw: (p) =>
        drawCharacter(p, EIJI_NAKATSU, {
          facing: 1,
          look: 0.55,
          expr,
          blink: bl,
          prop,
          headTilt: u < 0.52 ? 0.08 : -0.04,
          talk: 0,
        }),
    });
    // Anchor sparkle right beside Eiji's head (NOT in tree canopy!)
    if (u > 0.52) {
      const sf = Math.floor(f / 4);
      fx.push({
        key: `s6_spark_${sf}`,
        cw: 320,
        ch: 320,
        draw: (p) => drawSparkleStar(p, f),
        x: sx + 0.02,
        y: loc.worldFootY + 1.72,
        z: 0.88,
        w: 0.44,
        h: 0.44,
      });
    }
  } else if (id === 7) {
    // Shot 7: ZERO characters (aerodynamic blueprint -> silent tunnel slice)
  } else if (id === 8) {
    // Shot 8: Eiji Nakatsu grounded on scenic overlook grass
    const loc = updateCharacterLocomotion(s.floorY, 0, 0, 0, f, 0.84);
    const bl = blink(29) ? 1 : 0;
    const nod = Math.sin(f * 0.14) * 0.06;
    places.push({
      id: "s8_eiji",
      key: `s8_eiji_${bl}_${Math.round(nod * 20)}`,
      surfaceY: s.floorY,
      x: sx - 0.18,
      y: loc.worldFootY + breathe(4),
      z: 1.55,
      scale: 0.84,
      draw: (p) =>
        drawCharacter(p, EIJI_NAKATSU, {
          facing: 1,
          look: 0.45,
          expr: "proud",
          blink: bl,
          prop: "cheer",
          headTilt: nod,
          talk: 0,
        }),
    });
  }

  return { places, fx };
}

export class CastRenderer {
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  readonly root = new THREE.Group();

  constructor() {
    for (let i = 0; i < 4; i++) {
      const a = new Actor();
      this.actors.push(a);
      this.root.add(a.group);
    }
    for (let i = 0; i < 4; i++) {
      const fx = new Fx();
      this.fxs.push(fx);
      this.root.add(fx.mesh);
    }
  }

  update(id: number, f: number, cam: CamInfo, renderH: number) {
    CARD_K.uPx.value = renderH / 1920;
    resetCastVisibility(this.actors, this.fxs);
    const st = stageAt(id, f);

    const shTex = this.pool.get("fx_alpha_shadow", 128, 128, 1.0, drawAlphaShadow);

    st.places.forEach((pl, i) => {
      if (i >= this.actors.length) return;
      const a = this.actors[i];
      a.group.visible = true;
      const sc = pl.scale ?? 1.0;
      a.group.scale.set(sc, sc, sc);
      a.group.position.set(pl.x, pl.y, pl.z);
      a.group.lookAt(cam.pos.x, pl.y, cam.pos.z);

      const tex = this.pool.get(pl.key, CHAR_W, CHAR_H, 1.0, pl.draw);
      a.setTex(tex);

      const sm = a.shadow.material as THREE.MeshBasicMaterial;
      if (sm.map !== shTex) {
        sm.map = shTex;
        sm.needsUpdate = true;
      }
    });

    st.fx.forEach((fp, i) => {
      if (i >= this.fxs.length) return;
      const fx = this.fxs[i];
      fx.mesh.visible = true;
      fx.mesh.position.set(fp.x, fp.y, fp.z);
      fx.mesh.scale.set(fp.w, fp.h, 1);
      fx.mesh.lookAt(cam.pos.x, fp.y, cam.pos.z);
      if (fp.rot) fx.mesh.rotation.z += fp.rot;
      const tex = this.pool.get(fp.key, fp.cw, fp.ch, 1.0, fp.draw);
      fx.setTex(tex);
    });
  }
}
