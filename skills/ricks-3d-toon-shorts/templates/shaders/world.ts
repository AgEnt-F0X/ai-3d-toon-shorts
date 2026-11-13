// V2 Upgraded 3D Windsor Guildhall + English Market Square (world.ts):
//   - Carved Corinthian/Composite fluted columns (volutes + acanthus ring + abacus stopping at CAP_TOP = 4.11 m)
//   - Semicircular stone arcade arches with keystones between every outer pier
//   - Upstairs Council Chamber furniture (green-baize oak table, gilded portraits, wrought-iron chandeliers)
//   - Wooden architect scaffold in Shot 7, 17th-century striped market stalls, wooden cart & CC0 Kenney fountain GLB!
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { stoneHD, cobbleHD, grassHD, planksHD, beamHD, facadeHD, roofHD, brick, cloudHD, ctex, rng, rep } from "./paint";
import {
  stoneArchZ, corinthianColumnGeo, buildMarketStall, buildWoodenCart,
  buildCouncilChamberProps, buildArchitectScaffold, loadCC0Glb,
} from "./props3d";
import { LIGHTS, LOOK, Mode, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stageAt } from "./cast";
import { FPS, SHOTS, BEAM_Y, CAP_TOP, UPPER_Y, COL_Z, camAt, columnBuild, ShotDef, smooth } from "./story";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u1, 0, u1, v1, 0, 0, u1, v1, 0, v1], 2));
  return g;
};

const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};

const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = true) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

const matCache = new Map<string, THREE.Material>();
const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = matCache.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); matCache.set(key, m); }
  return m;
};

type Ray = { o: THREE.Vector3; d: THREE.Vector3; len: number };
const buildSightRays = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a; f < s.b; f += 3) {
    const c = camAt(s.id, f), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    out.push({ o, d: fw, len });
  }
  return out;
};
const hitsRay = (rays: Ray[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
  for (const { o, d, len } of rays) {
    let t0 = 0, t1 = len;
    for (const [oo, dd, a, b] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) {
      if (Math.abs(dd) < 1e-9) { if (oo < a || oo > b) t0 = Infinity; continue; }
      const ta = (a - oo) / dd, tb = (b - oo) / dd;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    }
    if (t0 <= t1) return true;
  }
  return false;
};

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,240,210,0.65)"); gr.addColorStop(0.45, "rgba(255,205,150,0.22)"); gr.addColorStop(1, "rgba(255,180,120,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const shaftTex = () => ctex("gapShaft", 256, 64, (g) => {
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, "rgba(255,222,150,0.0)");
  gr.addColorStop(0.25, "rgba(255,222,150,0.55)");
  gr.addColorStop(0.65, "rgba(255,205,120,0.35)");
  gr.addColorStop(1, "rgba(255,190,100,0.0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 28, 260);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<Mode, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private columns: THREE.Group[] = [];
  private scaffold: THREE.Group;
  private loadDiagram = new THREE.Group();
  private loadArrows: { mesh: THREE.Mesh; side: number; idx: number; bz: number }[] = [];
  private gapShafts: THREE.Mesh[] = [];

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(5.5, 4.0, 2.2), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 4;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff4e2", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
    };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4, d = 420 + (i % 3) * 50;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: false }));
      const w = 110 + (i % 3) * 28;
      m.position.set(Math.cos(a) * d, 95 + (i % 3) * 32, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    const mCobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    const mGrass = lam("grassHD", () => ({ map: grassHD() }));
    const mFlags = lam("flagsHD", () => ({ map: stoneHD("copeHD", ["#e6dccb", "#ddd1bd", "#ece3d3", "#d5c8b2"], "#9c8f7d") }));
    const mStone = lam("pierStone", () => ({ map: stoneHD("towerHD") }));
    const mTrim = lam("trimCream", () => ({ color: "#f1e6cf" }));
    const mOak = lam("oakBeam", () => ({ map: beamHD() }));
    const mPlanks = lam("oakPlanks", () => ({ map: planksHD() }));
    const mBrick = lam("guildBrick", () => ({ map: rep(brick(), 3, 2) }));

    const b = new Batch();
    b.add(quad(V(-280, -0.02, 280), V(280, -0.02, 280), V(280, -0.02, -280), V(-280, -0.02, -280), 140, 140), mGrass);
    b.add(quad(V(-55, 0, 55), V(55, 0, 55), V(55, 0, -55), V(-55, 0, -55), 27.5, 27.5), mCobble);
    b.add(boxGeo(V(-5.45, -0.1, -7.85), V(5.45, 0.02, 7.85), 2, false), mFlags);

    // Outer Load-Bearing Stone Arcade Piers + Semicircular Voussoir Stone Arches!
    const pierZ = [-7.2, -3.6, 0.0, 3.6, 7.2];
    for (const sx of [-1, 1]) {
      const px = sx * 4.8;
      for (const pz of pierZ) {
        b.add(boxGeo(V(px - 0.58, 0.0, pz - 0.58), V(px + 0.58, 0.46, pz + 0.58), 2, false), mTrim);
        b.add(boxGeo(V(px - 0.46, 0.46, pz - 0.46), V(px + 0.46, 3.85, pz + 0.46), 2, false), mStone);
        b.add(boxGeo(V(px - 0.56, 3.85, pz - 0.56), V(px + 0.56, BEAM_Y, pz + 0.56), 2, true), mTrim);
      }
      for (let i = 0; i < pierZ.length - 1; i++) {
        b.add(stoneArchZ(px, pierZ[i], pierZ[i + 1], 2.95, 3.98, 0.78, 9), mTrim);
      }
      b.add(boxGeo(V(px - 0.42, 3.92, -7.7), V(px + 0.42, UPPER_Y, 7.7), 2, true), mStone);
      b.add(boxGeo(V(px - 0.54, 4.46, -7.82), V(px + 0.54, UPPER_Y + 0.02, 7.82), 2, true), mTrim);
    }
    for (const bx of [-1.8, 1.8]) {
      b.add(boxGeo(V(bx - 0.48, 0.0, 7.2 - 0.48), V(bx + 0.48, 0.44, 7.2 + 0.48), 2, false), mTrim);
      b.add(boxGeo(V(bx - 0.38, 0.44, 7.2 - 0.38), V(bx + 0.38, BEAM_Y, 7.2 + 0.38), 2, false), mStone);
    }
    b.add(boxGeo(V(-5.2, 3.95, 6.8), V(5.2, UPPER_Y, 7.6), 2, true), mStone);

    // Heavy Spanning Oak Ceiling Beams + Angled Arch-Like Corbel Struts
    for (const bz of [-7.2, ...COL_Z, 7.2]) {
      b.add(boxGeo(V(-4.95, BEAM_Y, bz - 0.24), V(4.95, UPPER_Y, bz + 0.24), 2.5, true), mOak);
      for (const sx of [-1, 1]) {
        const knee = new THREE.BoxGeometry(1.15, 0.24, 0.32);
        const mK = new THREE.Matrix4().makeRotationZ(sx * 0.46).setPosition(sx * 4.05, BEAM_Y - 0.16, bz);
        b.add(knee, mOak, mK);
      }
    }
    for (const jx of [-3.2, -1.6, 1.6, 3.2]) {
      b.add(boxGeo(V(jx - 0.12, 4.38, -7.4), V(jx + 0.12, UPPER_Y, 7.4), 2.5, true), mOak);
    }
    b.add(boxGeo(V(-5.0, 4.54, -7.6), V(5.0, UPPER_Y + 0.01, 7.6), 2.0, true), mPlanks);

    // Four Central Column Stone Plinths
    for (const cz of COL_Z) {
      b.add(boxGeo(V(-0.48, 0.0, cz - 0.48), V(0.48, 0.42, cz + 0.48), 1.5, false), mTrim);
    }

    // Upstairs Council Chamber Walls
    b.add(boxGeo(V(-5.25, UPPER_Y, 6.6), V(5.25, UPPER_Y + 4.2, 7.35), 2, false), mBrick);
    for (const sx of [-1, 1]) {
      b.add(boxGeo(V(sx * 5.0, UPPER_Y, -1.5), V(sx * 5.35, UPPER_Y + 4.2, 7.2), 2, false), mBrick);
      b.add(boxGeo(V(sx * 5.05, UPPER_Y + 0.02, -7.6), V(sx * 5.32, UPPER_Y + 1.05, -1.5), 2, false), mTrim);
    }
    b.add(boxGeo(V(-4.9, UPPER_Y, 6.45), V(4.9, UPPER_Y + 1.5, 6.62), 2, false), mOak);

    // Surrounding English Market Town Houses & Trees (Sight-Line Culled)
    const rays = buildSightRays();
    const r = rng(42);
    const styles = [
      { wall: "#ecdab2", shutter: "#3f6fb5", roof: "#d27a62", timber: true },
      { wall: "#c47a5c", shutter: "#2f5f6a", roof: "#8f97a8", brick: true },
      { wall: "#d8a95f", shutter: "#2f6a43", roof: "#b8644f" },
      { wall: "#e2c49a", shutter: "#8c3b4a", roof: "#c9775a", timber: true },
    ];
    const addHouse = (hx: number, hz: number, yaw: number, w: number, d: number, h: number, si: number) => {
      const radX = Math.max(w, d) * 0.65;
      if (hitsRay(rays, hx - radX, hx + radX, 0, h + 4, hz - radX, hz + radX)) return;
      const st = styles[si % styles.length];
      const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(hx, 0, hz);
      const mFront = lam(`fac_${si}_${w}_${h}`, () => ({ map: facadeHD(`fac_${si}_${w}_${h}`, w, h, { ...st, door: true }) }));
      const mWall = lam(`w_${st.wall}`, () => ({ color: st.wall }));
      const mRoof = lam(`rf_${st.roof}`, () => ({ map: roofHD(st.roof, st.roof === "#8f97a8"), side: THREE.DoubleSide }));
      const hw = w / 2, hd = d / 2, rh = d * 0.42, ov = 0.35;
      b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), mFront, m);
      b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), mFront, m);
      b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), mWall, m);
      b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), mWall, m);
      b.add(tri(V(-hw, h, -hd), V(-hw, h, hd), V(-hw, h + rh, 0)), mWall, m);
      b.add(tri(V(hw, h, hd), V(hw, h, -hd), V(hw, h + rh, 0)), mWall, m);
      b.add(quad(V(-hw - ov, h - 0.2, hd + ov), V(hw + ov, h - 0.2, hd + ov), V(hw + ov, h + rh, 0), V(-hw - ov, h + rh, 0), w / 4, 2), mRoof, m);
      b.add(quad(V(hw + ov, h - 0.2, -hd - ov), V(-hw - ov, h - 0.2, -hd - ov), V(-hw - ov, h + rh, 0), V(hw + ov, h + rh, 0), w / 4, 2), mRoof, m);
    };

    for (let x = -36; x <= 36; x += 10.5) addHouse(x, 30 + (Math.abs(x) % 3), Math.PI, 9, 8, 8.4, Math.floor(r() * 4));
    for (const sx of [-1, 1]) for (let z = -24; z <= 24; z += 11) addHouse(sx * 28, z, sx < 0 ? Math.PI / 2 : -Math.PI / 2, 9, 8, 8.4, Math.floor(r() * 4));

    const mLeaf = lam("leafToon", () => ({ color: "#61ae46" }));
    const mBark = lam("barkToon", () => ({ color: "#8a5838" }));
    const spG = new THREE.SphereGeometry(1, 16, 12);
    const trG = new THREE.CylinderGeometry(0.22, 0.34, 3.2, 10).translate(0, 1.6, 0);
    for (const [tx, tz, th] of [[-15, 19, 1.0], [16, 20, 1.1], [-18, -12, 0.95], [18, -10, 1.05], [-9, 23, 0.9], [10, 23, 0.95]] as const) {
      if (hitsRay(rays, tx - 3, tx + 3, 0, 9, tz - 3, tz + 3)) continue;
      b.add(trG, mBark, new THREE.Matrix4().makeTranslation(tx, 0, tz).scale(V(th, th, th)));
      for (const [ox, oy, oz, sr] of [[0, 4.2, 0, 1.85], [-1.1, 3.7, 0.6, 1.35], [1.1, 3.8, -0.5, 1.4], [0.2, 5.2, 0.2, 1.3]] as const) {
        b.add(spG, mLeaf, new THREE.Matrix4().compose(V(tx + ox * th, oy * th, tz + oz * th), new THREE.Quaternion(), V(sr * th, sr * 0.9 * th, sr * th)));
      }
    }
    b.build(R, true);

    // Rich Props: Council Chamber Table/Portraits + Market Stalls + Wooden Cart + Architect Scaffold!
    R.add(buildCouncilChamberProps(UPPER_Y));
    R.add(buildMarketStall(-9.2, 14.5, 0.35, "#c8463c"));
    R.add(buildMarketStall(9.6, 15.2, -0.4, "#2f6a4c"));
    R.add(buildWoodenCart(7.8, 11.5, 0.8));
    this.scaffold = buildArchitectScaffold(0.55, -1.85);
    R.add(this.scaffold);

    // Carved Corinthian/Composite Central Columns (stop cleanly at CAP_TOP = 4.11 m!)
    const colGeo = corinthianColumnGeo(CAP_TOP);
    const mCol = lam("centralCorinthianCol", () => ({ color: "#efe4ce" }));
    for (const cz of COL_Z) {
      const grp = new THREE.Group();
      const mesh = new THREE.Mesh(colGeo, mCol);
      mesh.castShadow = true; mesh.receiveShadow = true;
      grp.add(mesh);
      grp.position.set(0, 0, cz);
      this.columns.push(grp);
      R.add(grp);

      const shMat = new THREE.MeshBasicMaterial({
        map: shaftTex(), transparent: true, depthWrite: false, fog: false, toneMapped: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      const shMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, BEAM_Y - CAP_TOP - 0.01), shMat);
      shMesh.position.set(0.25, (CAP_TOP + BEAM_Y) * 0.5, cz);
      shMesh.layers.set(NOINK);
      shMesh.visible = false;
      this.gapShafts.push(shMesh);
      R.add(shMesh);
    }

    // Night-Blue Structural Load Chevrons
    const hdrCyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.3, 3.4), fog: false });
    const hdrGold = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.3, 2.1, 0.35), fog: false });
    const chevGeo = new THREE.ConeGeometry(0.16, 0.42, 4);
    chevGeo.rotateZ(-Math.PI / 2);

    for (const bz of [-5.4, -1.8, 1.8]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.06, 0.06), hdrCyan);
      bar.position.set(0, BEAM_Y + 0.16, bz - 0.26);
      bar.layers.set(NOINK);
      this.loadDiagram.add(bar);
      for (const sx of [-1, 1]) {
        const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.8, 0.07), hdrGold);
        vbar.position.set(sx * 4.75, 2.1, bz - 0.26);
        vbar.layers.set(NOINK);
        this.loadDiagram.add(vbar);
        for (let k = 0; k < 3; k++) {
          const ar = new THREE.Mesh(chevGeo, k === 2 ? hdrGold : hdrCyan);
          ar.layers.set(NOINK);
          this.loadDiagram.add(ar);
          this.loadArrows.push({ mesh: ar, side: sx, idx: k, bz: bz - 0.26 });
        }
      }
    }
    this.loadDiagram.visible = false;
    R.add(this.loadDiagram);
  }

  /** Async init to place downloaded CC0 Kenney fountain GLB in the market plaza! */
  async initAssets() {
    const fountain = await loadCC0Glb("./assets/models/pavement-fountain.glb", 2.4);
    if (fountain) {
      fountain.position.set(0, 0.01, 18.5);
      this.root.add(fountain);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    const c = camAt(id, Math.floor((s.a + s.b) * 0.5));
    let fx = c.look[0] - c.pos[0], fz = c.look[2] - c.pos[2];
    const fn = Math.hypot(fx, fz) || 1; fx /= fn; fz /= fn;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.15; cam.far = 1200; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = s.light === "golden" ? Math.max(24, dist * 1.2 + 8) : THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 65);
    this.sun.position.copy(focus).addScaledVector(sunDir, 140); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 10; sc.far = 320; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;

    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 700);
      this.sunDisc.scale.setScalar(2 * 700 * Math.tan(THREE.MathUtils.degToRad(1.8)));
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 700 * Math.tan(THREE.MathUtils.degToRad(22)));
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }

    this.scaffold.visible = id === 7;
    this.columns.forEach((grp, idx) => {
      const u = columnBuild(id, t, idx);
      grp.visible = u > 0.01;
      grp.scale.set(1, 0.2 + 0.8 * u, 1);
    });

    const showShafts = id === 7 || id === 8 || id === 1;
    this.gapShafts.forEach((sh) => {
      sh.visible = showShafts;
      if (showShafts) {
        sh.lookAt(cam.position.x, sh.position.y, cam.position.z);
        (sh.material as THREE.MeshBasicMaterial).opacity = id === 1 ? 0.55 : 0.92;
      }
    });

    this.loadDiagram.visible = id === 6;
    if (id === 6) {
      for (const ar of this.loadArrows) {
        const u = ((t * 0.72 + ar.idx / 3) % 1);
        if (u < 0.62) {
          const x = ar.side * (0.4 + (u / 0.62) * 4.2);
          ar.mesh.position.set(x, BEAM_Y + 0.16, ar.bz);
          ar.mesh.rotation.set(0, ar.side > 0 ? 0 : Math.PI, 0);
        } else {
          const v = (u - 0.62) / 0.38;
          ar.mesh.position.set(ar.side * 4.75, BEAM_Y - v * 3.4, ar.bz);
          ar.mesh.rotation.set(0, 0, -Math.PI / 2);
        }
      }
    }

    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stageAt(id, f, { pos: cam.position, right, sun: sunDir });
    let ai = 0;
    const usedA: Actor[] = [];
    for (const p of st.places) {
      const a = this.actor(ai++);
      const sc2 = p.scale ?? 1;
      a.r = this.pool.req(p.key, p.size[0], p.size[1], p.size[2], p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      a.mesh.scale.set(sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      usedA.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;

    let fi = 0;
    const usedF: Fx[] = [];
    for (const p of st.fx) {
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      usedF.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    this.pool.flush();
    for (const a of usedA) a.bind();
    for (const e of usedF) e.bind();
    return focus;
  }
}
