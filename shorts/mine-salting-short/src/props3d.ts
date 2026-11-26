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
import { ctex, planksHD, beamHD, stoneHD, chainHD, water, bed, grassHD, rep } from "./paint";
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

export type BridgeRig = {
  group: THREE.Group;
  deckSegs: THREE.Group[];
  chainMarkers: { mesh: THREE.Mesh; z: number; side: number }[];
  rods: { mesh: THREE.Mesh; z: number; side: number }[];
  boltWhole: THREE.Mesh;
  boltHalfA: THREE.Mesh;
  boltHalfB: THREE.Mesh;
  whipChain: THREE.Group;
  resonanceWave: THREE.Mesh[];
};

/** 1. Complete 1831 Broughton Suspension Bridge Rig (Articulated 16-segment deck, stone towers, chains & shearable bolt). */
export function buildSuspensionBridge(): BridgeRig {
  const group = new THREE.Group();
  const mTower = twoTone(new THREE.MeshLambertMaterial({ map: stoneHD("towerHD") }));
  const mCap = twoTone(new THREE.MeshLambertMaterial({ map: stoneHD("tstoneHD") }));
  const mPlanks = twoTone(new THREE.MeshLambertMaterial({ map: rep(planksHD(), 1, 1) }));
  const mBeam = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 1, 1) }));
  const mIron = twoTone(new THREE.MeshLambertMaterial({ color: "#3b4252", map: chainHD() }));
  const mBolt = twoTone(new THREE.MeshLambertMaterial({ color: "#64748b" }));
  const mBrass = twoTone(new THREE.MeshLambertMaterial({ color: "#eab308" }));
  const mHdrCyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.4, 3.5), fog: false });
  const mHdrGold = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.2, 0.35), fog: false });

  // Twin Masonry Pier Towers at z = -12 and z = +12
  for (const tz of [-12, 12]) {
    for (const sx of [-2.25, 2.25]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 6.8, 1.35), mTower);
      col.position.set(sx, 2.2, tz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 1.55), mCap);
      cap.position.set(sx, 5.7, tz);
      const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 12), mIron);
      saddle.position.set(sx, 6.05, tz);
      group.add(col, cap, saddle);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.85, 1.45), mCap);
    lintel.position.set(0, 5.15, tz);
    group.add(lintel);
  }

  // Stone Anchor Blocks at z = -16.5 and z = +16.5
  for (const az of [-16.5, 16.5]) {
    for (const sx of [-2.15, 2.15]) {
      const anc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 1.6), mCap);
      anc.position.set(sx, 0.5, az);
      group.add(anc);
    }
  }

  // 16 Articulated Timber Deck Segments across z = -11.25 .. +11.25 (each 1.5m long, 3.8m wide)
  const deckSegs: THREE.Group[] = [];
  for (let i = 0; i < 16; i++) {
    const zc = -11.25 + i * 1.5;
    const seg = new THREE.Group();
    seg.position.set(0, 0.85, zc);

    const road = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.48), mPlanks);
    seg.add(road);

    for (const sx of [-1.92, 1.92]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 1.48), mBeam);
      curb.position.set(sx, 0.12, 0);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 1.50), mBeam);
      topRail.position.set(sx, 1.05, 0);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.95, 0.10), mBeam);
      post.position.set(sx, 0.55, 0);
      seg.add(curb, topRail, post);
    }
    group.add(seg);
    deckSegs.push(seg);
  }

  // Catenary Chain Links & Vertical Suspender Rods (updated per-frame in world.ts)
  const chainMarkers: { mesh: THREE.Mesh; z: number; side: number }[] = [];
  const rods: { mesh: THREE.Mesh; z: number; side: number }[] = [];
  const resonanceWave: THREE.Mesh[] = [];

  for (const side of [-2.15, 2.15]) {
    for (let i = 0; i < 16; i++) {
      const zc = -11.25 + i * 1.5;
      const link = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.58, 8), mIron);
      link.rotation.x = Math.PI / 2;
      group.add(link);
      chainMarkers.push({ mesh: link, z: zc, side });

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), mIron);
      group.add(rod);
      rods.push({ mesh: rod, z: zc, side });

      // Night-Blue Shot 6 Glowing HDR Resonance Node along the chain
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), i % 2 === 0 ? mHdrGold : mHdrCyan);
      orb.layers.set(NOINK);
      orb.visible = false;
      group.add(orb);
      resonanceWave.push(orb);
    }
    // Backstay chains from tower top (z = +-12, y = 6.0) down to anchor block (z = +-16.5, y = 1.1)
    for (const dir of [-1, 1]) {
      if (side < 0 && dir < 0) continue; // Near-left backstay is our WhipChain that snaps in Shot 5!
      const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.7, 8), mIron);
      bs.position.set(side, 3.55, dir * 14.25);
      bs.rotation.x = dir * 0.74;
      group.add(bs);
    }
  }

  // Near-left backstay WhipChain + Hero Anchor Bolt at (-2.15, 1.15, -16.2)
  const whipChain = new THREE.Group();
  whipChain.position.set(-2.15, 6.0, -12.0);
  const whipBar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 6.7, 8), mIron);
  whipBar.position.set(0, -2.45, -2.25);
  whipBar.rotation.x = -0.74;
  whipChain.add(whipBar);
  group.add(whipChain);

  const boltWhole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 12), mBrass);
  boltWhole.position.set(-2.15, 1.25, -16.1);
  boltWhole.rotation.z = Math.PI / 2;

  const boltHalfA = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 12), mBrass);
  const boltHalfB = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 12), mBolt);
  boltHalfA.visible = boltHalfB.visible = false;
  group.add(boltWhole, boltHalfA, boltHalfB);

  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.layers.mask !== (1 << NOINK)) {
      m.castShadow = true; m.receiveShadow = true;
    }
  });

  return { group, deckSegs, chainMarkers, rods, boltWhole, boltHalfA, boltHalfB, whipChain, resonanceWave };
}

/** 2. River Irwell Water Channel, Stone Quays, Sloped Grass Banks & Expanding Foam Splash Rings. */
export function buildRiverChannel(): { group: THREE.Group; waterMesh: THREE.Mesh; splashRings: THREE.Mesh[] } {
  const group = new THREE.Group();
  const mWater = twoTone(new THREE.MeshLambertMaterial({ map: rep(water(), 18, 18) }));
  const mBed = twoTone(new THREE.MeshLambertMaterial({ map: rep(bed(), 16, 16) }));
  const mGrass = twoTone(new THREE.MeshLambertMaterial({ map: rep(grassHD(), 30, 30) }));
  const mWall = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("wallHD"), 8, 2) }));
  const mCobble = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("copeHD"), 12, 12) }));

  // River water plane at y = -1.10 & riverbed at y = -1.65
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 24), mWater);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -1.10, 0);
  waterMesh.receiveShadow = true;

  const bedMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 24), mBed);
  bedMesh.rotation.x = -Math.PI / 2;
  bedMesh.position.set(0, -1.65, 0);
  group.add(waterMesh, bedMesh);

  // North & South Stone Quay Retaining Walls (z = -12 and z = +12) + Approach Roads + Grass Banks
  for (const dir of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(220, 2.2, 1.2), mWall);
    wall.position.set(0, -0.2, dir * 12.4);
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), mGrass);
    bank.rotation.x = -Math.PI / 2;
    bank.position.set(0, 0.0, dir * 72);
    const road = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 95), mCobble);
    road.position.set(0, 0.02, dir * 59.5);
    wall.receiveShadow = bank.receiveShadow = road.receiveShadow = true;
    group.add(wall, bank, road);
  }

  // 5 Expanding White Water Splash Foam Rings (on NOINK layer for Shot 5 & 7)
  const splashRings: THREE.Mesh[] = [];
  const mFoam = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.58, 24), mFoam.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.position.set((i % 2 === 0 ? -0.45 : 0.45) * (i * 0.4), -1.06, -9.5 + i * 1.8);
    ring.layers.set(NOINK);
    ring.visible = false;
    group.add(ring);
    splashRings.push(ring);
  }

  return { group, waterMesh, splashRings };
}

/** 3. Shot 6 ('You see,') Playground Swing Visual Metaphor Prop + Glowing HDR Push Arrow. */
export function buildPlaygroundSwing(): { group: THREE.Group; pivot: THREE.Group; pushArrow: THREE.Mesh } {
  const group = new THREE.Group();
  const mWood = twoTone(new THREE.MeshLambertMaterial({ color: "#b47842" }));
  const mIron = twoTone(new THREE.MeshLambertMaterial({ color: "#475569" }));
  const mHdrGold = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 2.3, 0.4), fog: false });

  // A-Frame Posts + Crossbar at y = 2.55
  for (const sx of [-0.95, 0.95]) {
    for (const sz of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.7, 10), mWood);
      leg.position.set(sx, 1.3, sz * 0.5);
      leg.rotation.x = sz * 0.25;
      group.add(leg);
    }
  }
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10), mIron);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, 2.55, 0);
  group.add(topBar);

  // Swinging Pivot (rotates around X in Shot 6)
  const pivot = new THREE.Group();
  pivot.position.set(0, 2.55, 0);
  for (const sx of [-0.32, 0.32]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.75, 8), mIron);
    chain.position.set(sx, -0.88, 0);
    pivot.add(chain);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.32), mWood);
  seat.position.set(0, -1.75, 0);
  pivot.add(seat);
  group.add(pivot);

  // Glowing HDR Gold Resonance Push Arrow right behind the swing seat!
  const pushArrow = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.55, 4), mHdrGold);
  pushArrow.rotation.x = Math.PI / 2;
  pushArrow.position.set(0, 0.85, -0.85);
  pushArrow.layers.set(NOINK);
  group.add(pushArrow);

  group.visible = false;
  return { group, pivot, pushArrow };
}

/** 4. Shot 7 ('nailed up a warning sign') Wooden 'BREAK STEP' Signpost + Animated Iron Nail. */
export function buildWarningSignPost(x = 1.35, z = -13.2): { group: THREE.Group; nail: THREE.Mesh; board: THREE.Mesh } {
  const group = new THREE.Group();
  const mPost = twoTone(new THREE.MeshLambertMaterial({ color: "#78492a" }));
  const mIron = twoTone(new THREE.MeshLambertMaterial({ color: "#e2e8f0" }));

  const signTex = ctex("break_step_sign", 512, 320, (ctx) => {
    ctx.fillStyle = "#f3e5c8"; ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = "#4a2c18"; ctx.lineWidth = 18; ctx.strokeRect(9, 9, 494, 302);
    ctx.fillStyle = "#991b1b"; ctx.font = "900 54px 'Arial Black', sans-serif";
    ctx.textAlign = "center"; ctx.fillText("WAR OFFICE", 256, 86);
    ctx.fillStyle = "#1e1b18"; ctx.font = "900 66px 'Arial Black', sans-serif";
    ctx.fillText("BREAK STEP", 256, 178);
    ctx.font = "900 48px 'Arial Black', sans-serif";
    ctx.fillText("ON BRIDGES", 256, 252);
  });
  const mSign = twoTone(new THREE.MeshLambertMaterial({ map: signTex }));

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 0.16), mPost);
  post.position.y = 1.125;
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.08), mSign);
  board.position.set(0, 1.75, -0.08);
  board.rotation.y = Math.PI; // Face the camera at -Z
  const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.22, 8), mIron);
  nail.rotation.x = Math.PI / 2;
  nail.position.set(0, 1.75, -0.16);

  post.castShadow = board.castShadow = true;
  group.add(post, board, nail);
  group.position.set(x, 0, z);
  group.visible = false;
  return { group, nail, board };
}
export const buildWarningSign = buildWarningSignPost;


// ---------------- 1872 Mine Salting Kit ----------------

/** Rocky Mine Tunnel with timber frames, glowing gold/diamond vein and lantern (reference panel 2). */
export function buildMineCaveTunnel(x = 0, z = 0): {
  group: THREE.Group;
  goldVein: THREE.Mesh;
  lightBeam: THREE.Mesh;
  barrelSeat: THREE.Mesh;
} {
  const group = new THREE.Group();
  const mRock = twoTone(new THREE.MeshLambertMaterial({ color: "#8c5b3e" }));
  const mDarkRock = twoTone(new THREE.MeshLambertMaterial({ color: "#4a2a19" }));
  const mFloor = twoTone(new THREE.MeshLambertMaterial({ color: "#3d2214" }));
  const mTimber = twoTone(new THREE.MeshLambertMaterial({ color: "#5c371d" }));
  const mGold = twoTone(new THREE.MeshLambertMaterial({ color: "#facc15" }));
  const mGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 0.4), fog: false });
  const mBeam = new THREE.MeshBasicMaterial({
    color: 0xffd977,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  // Rocky ground floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 16), mFloor);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Rocky ceiling
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 16), mDarkRock);
  ceiling.position.set(0, 4.4, 0);
  group.add(ceiling);

  // Main rear cave wall
  const wall = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 1.2), mRock);
  wall.position.set(0, 2.5, -4.2);
  wall.receiveShadow = true;
  group.add(wall);

  // Side cave facets
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5, 10), mDarkRock);
  wallL.position.set(-4.5, 2.5, 0);
  const wallR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5, 10), mDarkRock);
  wallR.position.set(4.5, 2.5, 0);
  group.add(wallL, wallR);

  // Timber mine frame arches
  for (const fz of [-3.2, -0.8, 1.8]) {
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 0.24), mTimber);
    postL.position.set(-2.8, 2.1, fz);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 0.24), mTimber);
    postR.position.set(2.8, 2.1, fz);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.26, 0.28), mTimber);
    beam.position.set(0, 4.1, fz);
    group.add(postL, postR, beam);
  }

  // Glowing Gold & Diamond Vein on the back wall (reference panel 2)
  const goldVein = new THREE.Mesh(new THREE.DodecahedronGeometry(0.40, 1), mGold);
  goldVein.position.set(0.65, 1.70, -3.2);
  const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mGlow);
  coreGlow.position.copy(goldVein.position);
  coreGlow.layers.set(NOINK);
  group.add(goldVein, coreGlow);

  // Subtle volumetric light beam cone emanating downwards from vein
  const lightBeam = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 16, 1, true), mBeam);
  lightBeam.position.set(0.65, 0.65, -3.0);
  lightBeam.rotation.x = Math.PI;
  lightBeam.layers.set(NOINK);
  group.add(lightBeam);

  // Wooden barrel where the miner perches (reference panel 2)
  const barrelSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.30, 0.76, 14), mTimber);
  barrelSeat.position.set(-0.55, 0.38, -2.3);
  barrelSeat.castShadow = barrelSeat.receiveShadow = true;
  group.add(barrelSeat);

  // Supply crates nearby
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.50, 0.70), mTimber);
  crate.position.set(-1.15, 0.25, -2.5);
  crate.castShadow = true;
  group.add(crate);

  // Hanging mine lantern on left timber post
  const lanternL = buildStreetLantern(-2.55, -0.8);
  lanternL.scale.set(0.6, 0.6, 0.6);
  lanternL.position.y = 0.8;
  group.add(lanternL);

  // Wall lantern near the gold vein (reference panel 2)
  const lanternR = buildStreetLantern(0.95, -3.0);
  lanternR.scale.set(0.55, 0.55, 0.55);
  lanternR.position.y = 1.0;
  group.add(lanternR);

  group.position.set(x, 0, z);
  return { group, goldVein, lightBeam, barrelSeat };
}

/** Wyoming Wilderness Hiking Trail (Shot 2 setup). */
export function buildWyomingWilderness(x = 0, z = 0): {
  group: THREE.Group;
} {
  const group = new THREE.Group();
  const mSand = twoTone(new THREE.MeshLambertMaterial({ color: "#9c6742" }));
  const mTrail = twoTone(new THREE.MeshLambertMaterial({ color: "#c28956" }));
  const mPine = twoTone(new THREE.MeshLambertMaterial({ color: "#1e3a29" }));
  const mTrunk = twoTone(new THREE.MeshLambertMaterial({ color: "#4a2a19" }));
  const mRock = twoTone(new THREE.MeshLambertMaterial({ color: "#784b31" }));

  // Ground terrain
  const ground = new THREE.Mesh(new THREE.BoxGeometry(28, 0.2, 28), mSand);
  ground.position.set(0, -0.1, 0);
  ground.receiveShadow = true;
  group.add(ground);

  // Meandering trail
  const trail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 26), mTrail);
  trail.position.set(0, -0.09, 0);
  trail.receiveShadow = true;
  group.add(trail);

  // Distant Wyoming red rock buttes
  for (const [bx, bz, bw, bh] of [[-7, -8, 5, 4.5], [6, -9, 6, 5.2], [-8, 2, 4.5, 3.8], [7, 4, 5, 4.2]] as const) {
    const butte = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 3), mRock);
    butte.position.set(bx, bh * 0.5, bz);
    butte.castShadow = true;
    group.add(butte);
  }

  // Pine trees along trail
  for (const [px, pz, psc] of [[-2.4, -4, 1.2], [-2.8, 1, 0.9], [2.6, -3, 1.1], [2.8, 3, 1.3], [-3.2, 5, 1.0]] as const) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.2, 8), mTrunk);
    trunk.position.y = 0.6;
    tree.add(trunk);
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9 - i * 0.2, 1.2, 8), mPine);
      cone.position.y = 1.2 + i * 0.7;
      cone.castShadow = true;
      tree.add(cone);
    }
    tree.scale.set(psc, psc, psc);
    tree.position.set(px, 0, pz);
    group.add(tree);
  }

  group.position.set(x, 0, z);
  return { group };
}

/** San Francisco Bank / Assay Office Counter (reference panel 3). */
export function buildAssayBankOffice(x = 0, z = 0): {
  group: THREE.Group;
  counter: THREE.Mesh;
  scales: THREE.Group;
  gemSack: THREE.Mesh;
} {
  const group = new THREE.Group();
  const mWood = twoTone(new THREE.MeshLambertMaterial({ color: "#542c16" }));
  const mDarkWood = twoTone(new THREE.MeshLambertMaterial({ color: "#361b0c" }));
  const mFloorWood = twoTone(new THREE.MeshLambertMaterial({ color: "#482512" }));
  const mBrass = twoTone(new THREE.MeshLambertMaterial({ color: "#d4af37" }));
  const mGold = twoTone(new THREE.MeshLambertMaterial({ color: "#facc15" }));
  const mGreen = twoTone(new THREE.MeshLambertMaterial({ color: "#166534" }));
  const mLeather = twoTone(new THREE.MeshLambertMaterial({ color: "#854d0e" }));
  const mWall = twoTone(new THREE.MeshLambertMaterial({ color: "#e8dfcc" }));
  const mBrick = twoTone(new THREE.MeshLambertMaterial({ color: "#993d28" }));

  // Hardwood floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 16), mFloorWood);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Room back wall & wood wainscoting
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 0.4), mWall);
  backWall.position.set(0, 2.5, -3.8);
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(14, 1.3, 0.45), mDarkWood);
  wainscot.position.set(0, 0.65, -3.78);
  group.add(backWall, wainscot);

  // Brick fireplace/stove on the side (reference panel 3 background)
  const stove = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, 0.8), mBrick);
  stove.position.set(3.4, 1.2, -3.3);
  const stovePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 10), mDarkWood);
  stovePipe.position.set(3.4, 3.2, -3.3);
  group.add(stove, stovePipe);

  // Polished mahogany assay counter (properly proportioned: height 0.88m, depth 0.65m)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.88, 0.65), mWood);
  counter.position.set(0, 0.44, -1.9);
  counter.castShadow = counter.receiveShadow = true;
  group.add(counter);

  // Chalkboard sign ("TODAY: $206.8 per Gold" / reference panel 3)
  const boardTex = ctex("gold_rate_board", 512, 280, (ctx) => {
    ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 0, 512, 280);
    ctx.strokeStyle = "#854d0e"; ctx.lineWidth = 14; ctx.strokeRect(7, 7, 498, 266);
    ctx.fillStyle = "#facc15"; ctx.font = "900 34px sans-serif";
    ctx.textAlign = "center"; ctx.fillText("SAN FRANCISCO ASSAY", 256, 52);
    ctx.fillStyle = "#ffffff"; ctx.font = "700 26px sans-serif";
    ctx.fillText("TODAY'S RATE", 256, 102);
    ctx.fillStyle = "#4ade80"; ctx.font = "900 62px monospace";
    ctx.fillText("$206.80", 256, 178);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "700 24px sans-serif";
    ctx.fillText("per Ounce Gold", 256, 232);
  });
  const mBoard = twoTone(new THREE.MeshLambertMaterial({ map: boardTex }));
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.06), mBoard);
  sign.position.set(1.5, 2.4, -3.55);
  group.add(sign);

  // Brass balance scales on counter (decorative side placement, never blocking center actors)
  const scales = new THREE.Group();
  const scPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.45, 10), mBrass);
  scPost.position.y = 0.225;
  const scBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 8), mBrass);
  scBeam.rotation.z = Math.PI / 2;
  scBeam.position.y = 0.43;
  const trayL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.015, 0.03, 12), mBrass);
  trayL.position.set(-0.20, 0.22, 0);
  const trayR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.015, 0.03, 12), mBrass);
  trayR.position.set(0.20, 0.22, 0);
  scales.add(scPost, scBeam, trayL, trayR);
  scales.position.set(-1.15, 0.88, -1.85);
  group.add(scales);

  // Leather gem sack with uncut gems spilling
  const gemSack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mLeather);
  gemSack.position.set(0.4, 0.98, -1.85);
  group.add(gemSack);

  // Gold pan with shiny nuggets (reference panel 3)
  const goldPan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.05, 14), mBrass);
  goldPan.position.set(-0.85, 0.90, -1.85);
  const nuggets = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 6), mGold);
  nuggets.position.set(-0.85, 0.93, -1.85);
  group.add(goldPan, nuggets);

  // Stacks of banknotes on the counter
  for (let i = 0; i < 3; i++) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.15), mGreen);
    stack.position.set(0.9, 0.90 + i * 0.035, -1.85);
    group.add(stack);
  }

  group.position.set(x, 0, z);
  return { group, counter, scales, gemSack };
}

/** Anthill & Sandstone Cutaway for Shot 6 ("You see," reveal). */
export function buildAnthillCutaway(x = 0, z = 0): {
  group: THREE.Group;
  anthills: THREE.Group;
  hdrArrow: THREE.Mesh;
} {
  const group = new THREE.Group();
  const mSand = twoTone(new THREE.MeshLambertMaterial({ color: "#a85f34" }));
  const mDirt = twoTone(new THREE.MeshLambertMaterial({ color: "#613318" }));
  const mDiamond = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.8, 3.8), fog: false });
  const mRuby = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 0.5, 0.9), fog: false });
  const mHdrArrow = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 0.4), fog: false });

  // Sandy ground mesa
  const mesa = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.4, 0.8, 20), mSand);
  mesa.position.y = 0.4;
  mesa.receiveShadow = true;
  group.add(mesa);

  // Conical anthills with diamonds & rubies jammed into them!
  const anthills = new THREE.Group();
  for (const [ax, az, rad] of [[-0.7, -0.9, 0.60], [0.65, -0.6, 0.50], [-0.15, 0.7, 0.55]] as const) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, 0.72, 14), mDirt);
    hill.position.set(ax, 0.8 + 0.36, az);
    anthills.add(hill);

    // Sparkling raw diamond on top
    const gemD = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mDiamond);
    gemD.position.set(ax + 0.07, 0.8 + 0.70, az);
    gemD.layers.set(NOINK);
    anthills.add(gemD);

    // Sparkling ruby nearby
    const gemR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), mRuby);
    gemR.position.set(ax - 0.10, 0.8 + 0.63, az + 0.08);
    gemR.layers.set(NOINK);
    anthills.add(gemR);
  }
  group.add(anthills);

  // Glowing HDR pointer arrow
  const hdrArrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 4), mHdrArrow);
  hdrArrow.rotation.x = Math.PI / 2;
  hdrArrow.position.set(0, 2.3, -0.5);
  hdrArrow.layers.set(NOINK);
  group.add(hdrArrow);

  group.position.set(x, 0, z);
  return { group, anthills, hdrArrow };
}
