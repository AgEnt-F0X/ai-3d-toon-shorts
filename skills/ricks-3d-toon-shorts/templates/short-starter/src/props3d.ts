// Multi-Era 3D Architectural & Historical Asset Kit (props3d.ts) + CC0 GLB Loader:
//   - All meshes use twoTone(new THREE.MeshLambertMaterial(...)) for clean ink outlines & toon shading
//   - Architecture & Plaza: stoneArchZ, corinthianColumnGeo, buildMarketStall, buildRoyalBalcony,
//     buildStoneBridge, buildCastleWallTower, buildWorkshopTable
//   - Vehicles & Machines: buildWoodenCart, buildMontgolfierBalloon, buildSailingShipHull,
//     buildCannonOnCarriage, buildSteamBoiler
//   - Props & Cutaways: buildTreasureChest, buildBarrelCluster, buildStreetLantern,
//     buildBlueprintDiagram (Shot 6 'You see,' Night-Blue glowing cyan/gold load arrows)
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";
import { ctex } from "./paint";
import { NOINK } from "./ink";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const toNonIdx = (g: THREE.BufferGeometry, m?: THREE.Matrix4) => {
  const c = g.index ? g.toNonIndexed() : g.clone();
  if (m) c.applyMatrix4(m);
  if (!c.attributes.normal) c.computeVertexNormals();
  if (!c.attributes.uv) {
    c.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(c.attributes.position.count * 2), 2));
  }
  return c;
};

// ---------------- Architecture & Plaza Assets ----------------

/** Semicircular stone arch along Z between z0 and z1. */
export function stoneArchZ(x: number, z0: number, z1: number, springY: number, topY: number, widthX = 0.78, voussoirs = 9): THREE.BufferGeometry {
  const span = Math.abs(z1 - z0), cz = (z0 + z1) * 0.5, rad = span * 0.5 - 0.35;
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < voussoirs; i++) {
    const a0 = (Math.PI * i) / voussoirs, a1 = (Math.PI * (i + 1)) / voussoirs, am = (a0 + a1) * 0.5;
    const isKey = i === Math.floor(voussoirs / 2);
    const thickR = isKey ? 0.46 : 0.36;
    const wX = isKey ? widthX + 0.12 : widthX;
    const arcLen = rad * (a1 - a0) * 0.96;
    const box = new THREE.BoxGeometry(wX, thickR, arcLen);
    const rMid = rad + thickR * 0.42;
    const py = springY + Math.sin(am) * rMid * 0.62;
    const pz = cz - Math.cos(am) * rMid;
    const mat = new THREE.Matrix4().makeRotationX(-(am - Math.PI * 0.5)).setPosition(x, Math.min(py, topY - 0.12), pz);
    parts.push(toNonIdx(box, mat));
  }
  return mergeGeometries(parts, false);
}

/** Rich Corinthian/Composite fluted column geometry stopping at capTop. */
export function corinthianColumnGeo(capTop = 4.11): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const t1 = new THREE.TorusGeometry(0.33, 0.06, 10, 22); t1.rotateX(Math.PI / 2); t1.translate(0, 0.46, 0);
  const t2 = new THREE.TorusGeometry(0.30, 0.045, 10, 22); t2.rotateX(Math.PI / 2); t2.translate(0, 0.55, 0);
  parts.push(toNonIdx(t1), toNonIdx(t2));
  const shaftH = capTop - 0.56 - 0.46;
  const shaft = new THREE.CylinderGeometry(0.265, 0.30, shaftH, 20);
  shaft.translate(0, 0.56 + shaftH * 0.5, 0);
  parts.push(toNonIdx(shaft));
  const neckY = capTop - 0.46;
  const nk = new THREE.TorusGeometry(0.28, 0.035, 8, 20); nk.rotateX(Math.PI / 2); nk.translate(0, neckY, 0);
  const bell = new THREE.CylinderGeometry(0.38, 0.265, 0.28, 18); bell.translate(0, neckY + 0.15, 0);
  parts.push(toNonIdx(nk), toNonIdx(bell));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const lf = new THREE.SphereGeometry(0.085, 8, 6);
    const m = new THREE.Matrix4().compose(V(Math.cos(a) * 0.29, neckY + 0.10, Math.sin(a) * 0.29), new THREE.Quaternion(), V(0.9, 1.5, 0.9));
    parts.push(toNonIdx(lf, m));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const vol = new THREE.CylinderGeometry(0.095, 0.095, 0.14, 12);
    vol.rotateZ(Math.PI / 2);
    vol.translate(sx * 0.31, capTop - 0.16, sz * 0.31);
    parts.push(toNonIdx(vol));
  }
  const ab1 = new THREE.BoxGeometry(0.78, 0.08, 0.78); ab1.translate(0, capTop - 0.11, 0);
  const ab2 = new THREE.BoxGeometry(0.86, 0.07, 0.86); ab2.translate(0, capTop - 0.035, 0);
  parts.push(toNonIdx(ab1), toNonIdx(ab2));
  return mergeGeometries(parts, false);
}

/** Striped market stall + crates + barrels. */
export function buildMarketStall(x: number, z: number, yaw: number, stripeHex = "#c8463c"): THREE.Group {
  const g = new THREE.Group();
  const mWood = twoTone(new THREE.MeshLambertMaterial({ color: "#9c6a3e" }));
  const mDark = twoTone(new THREE.MeshLambertMaterial({ color: "#6e4726" }));
  const awningTex = ctex("awning_" + stripeHex, 256, 128, (ctx) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? "#f6efe0" : stripeHex;
      ctx.fillRect(i * 32, 0, 32, 128);
    }
  });
  const mAwning = twoTone(new THREE.MeshLambertMaterial({ map: awningTex, side: THREE.DoubleSide }));
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.2), mWood);
  counter.position.set(0, 0.425, 0);
  g.add(counter);
  for (const sx of [-1.18, 1.18]) for (const sz of [-0.5, 0.5]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.35, 0.10), mDark);
    post.position.set(sx, 1.175, sz);
    g.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.08, 1.65), mAwning);
  roof.position.set(0, 2.32, 0.08);
  roof.rotation.x = 0.22;
  g.add(roof);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  return g;
}

/** Ornate Stone & Gold Royal Balcony / Podium for Kings, Emperors & Mayors. */
export function buildRoyalBalcony(x = 0, z = 0, yaw = 0): THREE.Group {
  const g = new THREE.Group();
  const mStone = twoTone(new THREE.MeshLambertMaterial({ color: "#e7e5e4" }));
  const mDrape = twoTone(new THREE.MeshLambertMaterial({ color: "#991b1b" }));
  const mGold = twoTone(new THREE.MeshLambertMaterial({ color: "#fbbf24" }));

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.15, 2.2), mStone);
  base.position.y = 0.575;
  const railFront = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.85, 0.22), mStone);
  railFront.position.set(0, 1.55, -1.0);
  const banner = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.26), mDrape);
  banner.position.set(0, 1.35, -1.02);
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.30, 12), mGold);
  crest.rotation.x = Math.PI / 2;
  crest.position.set(0, 1.42, -1.03);
  g.add(base, railFront, banner, crest);

  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z); g.rotation.y = yaw;
  return g;
}

/** Upstairs Council Chamber Furniture: Green-baize council table, framed portraits & arched sash windows. */
export function buildCouncilChamberProps(upperY: number): THREE.Group {
  const g = new THREE.Group();
  const mOak = twoTone(new THREE.MeshLambertMaterial({ color: "#7d512d" }));
  const mBaize = twoTone(new THREE.MeshLambertMaterial({ color: "#2d6b45" }));
  const mGold = twoTone(new THREE.MeshLambertMaterial({ color: "#d9b04c" }));

  // Ceremonial Council Table behind the stomping councillors (z = 4.6)
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.25), mOak);
  top.position.set(0, upperY + 0.82, 4.6);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.03, 1.0), mBaize);
  cloth.position.set(0, upperY + 0.89, 4.6);
  g.add(top, cloth);
  for (const tx of [-1.65, 1.65]) for (const tz of [4.1, 5.1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.14), mOak);
    leg.position.set(tx, upperY + 0.41, tz);
    g.add(leg);
  }

  // Three gilded framed oil portraits + Royal Crest on the upstairs brick wall (z = 6.52)
  const portCols = ["#3d4f6e", "#6e3838", "#3f5944"];
  [-2.6, 0.0, 2.6].forEach((px, i) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.08), mGold);
    frame.position.set(px, upperY + 2.45, 6.54);
    const canvasM = twoTone(new THREE.MeshLambertMaterial({ color: portCols[i] }));
    const pic = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.09), canvasM);
    pic.position.set(px, upperY + 2.45, 6.53);
    g.add(frame, pic);
  });

  // Hanging wrought-iron chandeliers / lanterns
  const mIron = twoTone(new THREE.MeshLambertMaterial({ color: "#363a45" }));
  const mGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.9), fog: false });
  for (const lx of [-2.2, 2.2]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 6), mIron);
    chain.position.set(lx, 3.7, 1.8);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.28), mIron);
    lamp.position.set(lx, 3.05, 1.8);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.20), mGlow);
    core.position.set(lx, 3.05, 1.8);
    g.add(chain, lamp, core);
  }

  g.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material !== mGlow) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/** Wooden architect inspection platform/ladder beside the front pillar for Shot 7. */
export function buildArchitectScaffold(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const mWood = twoTone(new THREE.MeshLambertMaterial({ color: "#a67546" }));
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 1.1), mWood);
  deck.position.set(0, 2.36, 0);
  g.add(deck);
  for (const sx of [-0.46, 0.46]) for (const sz of [-0.46, 0.46]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08), mWood);
    post.position.set(sx, 1.2, sz);
    g.add(post);
  }
  for (let ry = 0.4; ry <= 2.1; ry += 0.42) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.92), mWood);
    rung.position.set(0.46, ry, 0);
    g.add(rung);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z);
  return g;
}

/** Stone arch bridge across a canal or street. */
export function buildStoneBridge(x: number, z: number, span = 6.0, width = 3.2): THREE.Group {
  const g = new THREE.Group();
  const mStone = twoTone(new THREE.MeshLambertMaterial({ color: "#a89f91" }));
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, span), mStone);
  deck.position.set(0, 1.6, 0);
  g.add(deck);
  for (const sx of [-width * 0.5 + 0.1, width * 0.5 - 0.1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, span), mStone);
    wall.position.set(sx, 2.15, 0);
    g.add(wall);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z);
  return g;
}

/** Castle fortification wall tower with crenellations. */
export function buildCastleWallTower(x: number, z: number, height = 5.5, radius = 1.3): THREE.Group {
  const g = new THREE.Group();
  const mStone = twoTone(new THREE.MeshLambertMaterial({ color: "#8c8275" }));
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius, height, 16), mStone);
  tower.position.set(0, height * 0.5, 0);
  g.add(tower);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const cren = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 0.25), mStone);
    cren.position.set(Math.cos(a) * (radius * 0.92), height + 0.275, Math.sin(a) * (radius * 0.92));
    cren.rotation.y = -a;
    g.add(cren);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z);
  return g;
}

/** Heavy oak carpenter/workshop bench with tools and parchment. */
export function buildWorkshopTable(x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const mWood = twoTone(new THREE.MeshLambertMaterial({ color: "#6a4528" }));
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 1.1), mWood);
  top.position.set(0, 0.85, 0);
  g.add(top);
  for (const sx of [-1.0, 1.0]) for (const sz of [-0.4, 0.4]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), mWood);
    leg.position.set(sx, 0.425, sz);
    g.add(leg);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, y, z);
  return g;
}

// ---------------- Vehicles & Historical Machines ----------------

/** Wooden spoked merchant cart. */
export function buildWoodenCart(x: number, z: number, yaw: number): THREE.Group {
  const g = new THREE.Group();
  const mWood = twoTone(new THREE.MeshLambertMaterial({ color: "#a47143" }));
  const mIron = twoTone(new THREE.MeshLambertMaterial({ color: "#434854" }));
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 2.1), mWood);
  bed.position.set(0, 0.72, 0);
  g.add(bed);
  for (const sx of [-0.76, 0.76]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 8, 18), mIron);
    rim.rotation.y = Math.PI / 2; rim.position.set(sx, 0.55, 0);
    g.add(rim);
    for (let k = 0; k < 4; k++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), mWood);
      sp.rotation.x = (k * Math.PI) / 4; sp.position.set(sx, 0.55, 0);
      g.add(sp);
    }
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z); g.rotation.y = yaw;
  return g;
}

/** 1783 Montgolfier Hot Air Balloon with gold sun motifs & wicker basket. */
export function buildMontgolfierBalloon(): THREE.Group {
  const g = new THREE.Group();
  const mSilk = twoTone(new THREE.MeshLambertMaterial({ color: "#224488" }));
  const mWicker = twoTone(new THREE.MeshLambertMaterial({ color: "#a47545" }));
  const mRope = twoTone(new THREE.MeshLambertMaterial({ color: "#d2b48c" }));
  const envelope = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 20), mSilk);
  envelope.scale.set(1.0, 1.35, 1.0);
  envelope.position.set(0, 4.5, 0);
  g.add(envelope);
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.55, 0.75, 12), mWicker);
  basket.position.set(0, 0.45, 0);
  g.add(basket);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 4), mRope);
    rope.position.set(Math.cos(a) * 0.5, 1.8, Math.sin(a) * 0.5);
    g.add(rope);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/** Wooden Sailing Ship Deck / Hull Section with Mast, Yardarm & Billowing Sail. */
export function buildSailingShipHull(x = 0, z = 0, yaw = 0): THREE.Group {
  const g = new THREE.Group();
  const mHull = twoTone(new THREE.MeshLambertMaterial({ color: "#713f12" }));
  const mDeck = twoTone(new THREE.MeshLambertMaterial({ color: "#a16207" }));
  const mSail = twoTone(new THREE.MeshLambertMaterial({ color: "#f8fafc", side: THREE.DoubleSide }));
  const mGold = twoTone(new THREE.MeshLambertMaterial({ color: "#eab308" }));

  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 7.2), mHull);
  hull.position.y = 0.7;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 7.0), mDeck);
  deck.position.y = 1.42;
  g.add(hull, deck);

  for (const sx of [-1.72, 1.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 7.0), mHull);
    rail.position.set(sx, 1.72, 0);
    g.add(rail);
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 12), mHull);
  mast.position.set(0, 4.4, 0.4);
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.8, 10), mHull);
  yard.rotation.z = Math.PI / 2;
  yard.position.set(0, 5.8, 0.4);
  const sail = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.6, 0.12), mSail);
  sail.position.set(0, 4.4, 0.55);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.25, 0.25), mGold);
  trim.position.set(0, 1.45, -3.55);
  g.add(mast, yard, sail, trim);

  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z); g.rotation.y = yaw;
  return g;
}

/** 18th/19th-Century Naval / Siege Cannon on Wooden Wheeled Carriage. */
export function buildCannonOnCarriage(x = 0, z = 0, yaw = 0): THREE.Group {
  const g = new THREE.Group();
  const mIron = twoTone(new THREE.MeshLambertMaterial({ color: "#334155" }));
  const mWood = twoTone(new THREE.MeshLambertMaterial({ color: "#854d0e" }));
  const mBrass = twoTone(new THREE.MeshLambertMaterial({ color: "#eab308" }));

  const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 1.55), mWood);
  cheekL.position.set(-0.34, 0.52, 0);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.34;
  g.add(cheekL, cheekR);

  for (const sx of [-0.46, 0.46]) for (const sz of [-0.48, 0.48]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 14), mWood);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(sx, 0.28, sz);
    g.add(wh);
  }

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.85, 16), mIron);
  barrel.rotation.x = Math.PI / 2 - 0.12;
  barrel.position.set(0, 0.78, 0.15);
  const cascabel = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mBrass);
  cascabel.position.set(0, 0.67, -0.78);
  g.add(barrel, cascabel);

  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z); g.rotation.y = yaw;
  return g;
}

/** Industrial Revolution steam boiler with brass pipe fittings. */
export function buildSteamBoiler(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const mIron = twoTone(new THREE.MeshLambertMaterial({ color: "#373b44" }));
  const mBrass = twoTone(new THREE.MeshLambertMaterial({ color: "#c29b38" }));
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 16), mIron);
  tank.position.set(0, 1.2, 0);
  g.add(tank);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 10), mBrass);
  pipe.position.set(0.65, 2.2, 0);
  g.add(pipe);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z);
  return g;
}

// ---------------- Props & Cutaway Helpers ----------------

/** Banded Oak & Gold Treasure Chest / Exchequer Coffer (for financial / tax / ransom shorts). */
export function buildTreasureChest(x = 0, y = 0, z = 0, yaw = 0): THREE.Group {
  const g = new THREE.Group();
  const mWood = twoTone(new THREE.MeshLambertMaterial({ color: "#78350f" }));
  const mGold = twoTone(new THREE.MeshLambertMaterial({ color: "#fbbf24" }));

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.72), mWood);
  box.position.y = 0.31;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.15, 14, 1, false, 0, Math.PI), mWood);
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.62;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.76), mGold);
  lock.position.y = 0.56;
  g.add(box, lid, lock);

  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, y, z); g.rotation.y = yaw;
  return g;
}

/** Cluster of wooden wine/ale barrels. */
export function buildBarrelCluster(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const mDark = twoTone(new THREE.MeshLambertMaterial({ color: "#5e3e23" }));
  for (const [bx, bz, bh] of [[0, 0, 0.8], [0.55, 0.2, 0.75], [-0.5, 0.15, 0.82]] as const) {
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, bh, 12), mDark);
    brl.position.set(bx, bh * 0.5, bz);
    g.add(brl);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z);
  return g;
}

/** Wrought-Iron Street / Courtyard Standing Lantern with Glowing Warm Core. */
export function buildStreetLantern(x = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  const mIron = twoTone(new THREE.MeshLambertMaterial({ color: "#1e293b" }));
  const mGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.85), fog: false });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 10), mIron);
  post.position.y = 1.6;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.36), mIron);
  head.position.y = 3.35;
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), mGlow);
  core.position.y = 3.35;
  core.layers.set(NOINK);
  g.add(post, head, core);

  post.castShadow = post.receiveShadow = true;
  head.castShadow = head.receiveShadow = true;
  g.position.set(x, 0, z);
  return g;
}

/** Generic Shot 6 ('You see,') Night-Blue Glowing HDR Blueprint Cutaway Path + Animated Cones. */
export function buildBlueprintDiagram(waypoints: ([number, number, number] | THREE.Vector3)[], arrowCount = 6): { group: THREE.Group; arrows: THREE.Mesh[]; points: THREE.Vector3[] } {
  const group = new THREE.Group();
  const hdrCyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.3, 3.4), fog: false });
  const hdrGold = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.3, 2.1, 0.35), fog: false });
  const points = waypoints.map((p) => p instanceof THREE.Vector3 ? p : new THREE.Vector3(...p));

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const dist = a.distanceTo(b);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, dist), hdrCyan);
    seg.position.lerpVectors(a, b, 0.5);
    seg.lookAt(b);
    seg.layers.set(NOINK);
    group.add(seg);
  }

  const coneGeo = new THREE.ConeGeometry(0.16, 0.42, 4);
  coneGeo.rotateX(Math.PI / 2);
  const arrows: THREE.Mesh[] = [];
  for (let k = 0; k < arrowCount; k++) {
    const ar = new THREE.Mesh(coneGeo, k % 2 === 0 ? hdrGold : hdrCyan);
    ar.layers.set(NOINK);
    group.add(ar);
    arrows.push(ar);
  }
  group.visible = false;
  return { group, arrows, points };
}

/** Load CC0 .glb models snapped to y=0 and converted to twoTone Lambert. */
export async function loadCC0Glb(url: string, targetHeight: number): Promise<THREE.Group | null> {
  try {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);
    const scene = gltf.scene;
    const box = new THREE.Box3().setFromObject(scene);
    const h = Math.max(0.01, box.max.y - box.min.y);
    const s = targetHeight / h;
    scene.scale.setScalar(s);
    scene.position.y = -box.min.y * s;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        const oldM = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
        m.material = twoTone(new THREE.MeshLambertMaterial({
          color: oldM?.color ? oldM.color.clone() : new THREE.Color("#c8bfb0"),
          map: oldM?.map ?? null,
        }));
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    const wrap = new THREE.Group();
    wrap.add(scene);
    return wrap;
  } catch {
    return null;
  }
}
