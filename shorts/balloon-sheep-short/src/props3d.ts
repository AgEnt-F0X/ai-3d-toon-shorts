// Reusable 3D Architectural & Historical Prop Kit (props3d.ts) + CC0 GLB Loader:
//   - Semicircular Stone Arcade Arches with Keystones
//   - Carved Corinthian/Composite Column Capitals (volutes + acanthus ring + abacus)
//   - Wrought-Iron Hanging Arcade Lanterns
//   - 17th-Century Striped Market Stalls, Barrels & Spoked Wooden Cart
//   - Builder's Wooden Step-Platform / Ladder (for Wren at the 2-inch gap)
//   - Upstairs Council Chamber Furniture (Green-Baize Council Table, Framed Oil Portraits, Arched Sash Windows)
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";
import { ctex } from "./paint";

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

/** Semicircular stone arch along Z between z0 and z1, resting at springY up to crownTopY, thickness widthX. */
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

/** Rich Corinthian/Composite fluted column geometry stopping EXACTLY at capTop (e.g. 4.11 m, below beam 4.25 m!). */
export function corinthianColumnGeo(capTop = 4.11): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Attic base mouldings (y = 0.42 .. 0.58)
  const t1 = new THREE.TorusGeometry(0.33, 0.06, 10, 22); t1.rotateX(Math.PI / 2); t1.translate(0, 0.46, 0);
  const t2 = new THREE.TorusGeometry(0.30, 0.045, 10, 22); t2.rotateX(Math.PI / 2); t2.translate(0, 0.55, 0);
  parts.push(toNonIdx(t1), toNonIdx(t2));
  // Fluted shaft (20 facets give subtle vertical fluting shading without heavy wireframe ink)
  const shaftH = capTop - 0.56 - 0.46;
  const shaft = new THREE.CylinderGeometry(0.265, 0.30, shaftH, 20);
  shaft.translate(0, 0.56 + shaftH * 0.5, 0);
  parts.push(toNonIdx(shaft));
  // Astragal necking ring + Acanthus bell + 4 corner Ionic/Composite volutes + Moulded Abacus top at capTop!
  const neckY = capTop - 0.46;
  const nk = new THREE.TorusGeometry(0.28, 0.035, 8, 20); nk.rotateX(Math.PI / 2); nk.translate(0, neckY, 0);
  const bell = new THREE.CylinderGeometry(0.38, 0.265, 0.28, 18); bell.translate(0, neckY + 0.15, 0);
  parts.push(toNonIdx(nk), toNonIdx(bell));
  // 8 carved acanthus leaves around the bell
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const lf = new THREE.SphereGeometry(0.085, 8, 6);
    const m = new THREE.Matrix4().compose(V(Math.cos(a) * 0.29, neckY + 0.10, Math.sin(a) * 0.29), new THREE.Quaternion(), V(0.9, 1.5, 0.9));
    parts.push(toNonIdx(lf, m));
  }
  // 4 corner scroll volutes right under the abacus corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const vol = new THREE.CylinderGeometry(0.095, 0.095, 0.14, 12);
    vol.rotateZ(Math.PI / 2);
    vol.translate(sx * 0.31, capTop - 0.16, sz * 0.31);
    parts.push(toNonIdx(vol));
  }
  // Two-step carved abacus slab whose flat upper face sits at EXACTLY y = capTop!
  const ab1 = new THREE.BoxGeometry(0.78, 0.08, 0.78); ab1.translate(0, capTop - 0.11, 0);
  const ab2 = new THREE.BoxGeometry(0.86, 0.07, 0.86); ab2.translate(0, capTop - 0.035, 0);
  parts.push(toNonIdx(ab1), toNonIdx(ab2));
  return mergeGeometries(parts, false);
}

/** 17th-century striped market stall + crates + barrels for the English town plaza. */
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

  // Counter + 4 posts + sloped awning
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

  // Two barrels beside the stall
  for (const [bx, bz, bh] of [[1.65, 0.2, 0.78], [1.95, -0.35, 0.68]] as const) {
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, bh, 12), mDark);
    brl.position.set(bx, bh * 0.5, bz);
    g.add(brl);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  return g;
}

/** Wooden spoked merchant cart in the market square. */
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

/** 1783 Versailles Royal Montgolfier Hot Air Balloon + Wicker Basket + Sheep Montauciel. */
export function buildMontgolfierBalloon(): THREE.Group {
  const g = new THREE.Group();

  // Custom royal blue & gold vertical ribbed balloon envelope
  const balloonTex = ctex("balloon_envelope", 512, 256, (ctx) => {
    const ribs = 16;
    const w = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#1e3a8a" : "#f59e0b";
      ctx.fillRect(i * w, 0, w, 256);
      // Gold ornate border trim
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(i * w + 1, 0, 2, 256);
      // Middle sunburst / royal emblem
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(i * w + w / 2, 128, w * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Wicker basket texture with warm golden reeds and dark weave gaps
  const wickerTex = ctex("wicker_basket", 256, 256, (ctx) => {
    ctx.fillStyle = "#b47a42";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#6b3f18";
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 32) {
        const off = (y / 16) % 2 ? 16 : 0;
        ctx.fillRect(x + off, y, 4, 16);
      }
    }
    ctx.fillStyle = "#e5af6c";
    for (let y = 0; y < 256; y += 16) {
      ctx.fillRect(0, y + 6, 256, 4);
    }
    ctx.fillStyle = "#5c3312";
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 244, 256, 12);
    ctx.fillStyle = "#f5cb84";
    ctx.fillRect(0, 12, 256, 4);
  });

  const mBalloon = twoTone(new THREE.MeshLambertMaterial({ map: balloonTex }));
  const mGold = twoTone(new THREE.MeshLambertMaterial({ color: "#fbbf24" }));
  const mWicker = twoTone(new THREE.MeshLambertMaterial({ map: wickerTex }));
  const mBurner = new THREE.MeshBasicMaterial({ color: "#f97316", fog: false });

  // Main teardrop envelope
  const envelope = new THREE.Mesh(new THREE.SphereGeometry(2.3, 32, 24), mBalloon);
  envelope.scale.set(1.0, 1.45, 1.0);
  envelope.position.y = 5.2;
  g.add(envelope);

  // Gold crown finial on top
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.65, 8), mGold);
  crown.position.y = 5.2 + 2.3 * 1.45 + 0.3;
  g.add(crown);

  // Skirt and burner ring at bottom of envelope
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.45, 0.6, 16, 1, true), mGold);
  skirt.position.y = 5.2 - 2.1;
  g.add(skirt);

  // Glowing burner flame
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.55, 8), mBurner);
  flame.position.y = 5.2 - 2.25;
  g.add(flame);

  // Wicker basket at bottom (height 0.52, radius 0.60..0.50, resting at y = 1.10)
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.50, 0.52, 16), mWicker);
  basket.position.y = 1.10;
  g.add(basket);

  // 4 suspension ropes connecting burner skirt down to basket rim
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.85, 6), mGold);
    rope.position.set(Math.cos(a) * 0.48, 2.25, Math.sin(a) * 0.48);
    g.add(rope);
  }

  // Cute 3D Montauciel sheep inside basket, facing the camera!
  const sheepGrp = new THREE.Group();
  const mSheepWool = twoTone(new THREE.MeshLambertMaterial({ color: "#fefefe" }));
  const mSheepFace = twoTone(new THREE.MeshLambertMaterial({ color: "#1e293b" }));
  const mSheepPink = twoTone(new THREE.MeshLambertMaterial({ color: "#fb7185" }));
  const mGrass = new THREE.MeshBasicMaterial({ color: "#22c55e", fog: false });
  const mWhite = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
  const mPupil = new THREE.MeshBasicMaterial({ color: "#000000", fog: false });

  // Fluffy sheep body cloud sitting inside basket
  const sheepBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), mSheepWool);
  sheepBody.scale.set(1.1, 0.9, 1.1);
  sheepBody.position.set(0.0, 1.25, 0.0);
  sheepGrp.add(sheepBody);

  // Sheep head angled slightly forward (radius ~0.24)
  const sheepHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), mSheepFace);
  sheepHead.scale.set(0.95, 1.0, 1.05);
  sheepHead.position.set(0.0, 1.48, 0.32);
  sheepGrp.add(sheepHead);

  // Fluffy wool cap on top of head
  const woolCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mSheepWool);
  woolCap.scale.set(1.0, 0.75, 1.0);
  woolCap.position.set(0.0, 1.68, 0.28);
  sheepGrp.add(woolCap);

  // Cute floppy sheep ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.22, 8), mSheepFace);
    ear.rotation.set(0.1, 0, sx * 0.9);
    ear.position.set(sx * 0.26, 1.54, 0.30);
    sheepGrp.add(ear);
  }

  // Cute smiling pink snout (placed right on front tip z = 0.56)
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), mSheepPink);
  snout.scale.set(1.2, 0.75, 0.9);
  snout.position.set(0.0, 1.41, 0.56);
  sheepGrp.add(snout);

  // Big cute cartoon eyes (sclera + black pupil) on front surface z = 0.54
  for (const sx of [-1, 1]) {
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mWhite);
    eyeWhite.position.set(sx * 0.10, 1.53, 0.54);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), mPupil);
    pupil.position.set(sx * 0.10, 1.53, 0.58);
    sheepGrp.add(eyeWhite, pupil);
  }

  // Crisp green clover sprig sticking out from side of snout
  const grassStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 6), mGrass);
  grassStem.rotation.set(0.2, 0.3, Math.PI / 3.4);
  grassStem.position.set(0.15, 1.40, 0.60);
  for (let k = 0; k < 3; k++) {
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), mGrass);
    leaf.rotation.set(0.2, k * ((Math.PI * 2) / 3), 0);
    leaf.position.set(0.30 + Math.cos(k * 2) * 0.025, 1.48 + Math.sin(k * 2) * 0.025, 0.64);
    sheepGrp.add(leaf);
  }
  sheepGrp.add(grassStem);

  sheepGrp.rotation.y = Math.PI;
  sheepGrp.position.y = 0.12;
  g.add(sheepGrp);

  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.material !== mBurner && m.material !== mGrass) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  return g;
}

/** Load optional CC0 .glb models (e.g. Kenney fountain) snapped to y=0 and converted to twoTone Lambert! */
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
