// Eight distinct 3D dioramas, each at its own X origin; only the active set is visible.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { twoTone } from "engine/look/shade";
import { NOINK } from "engine/look/ink";
import { Batch, V, boxGeo, lam } from "engine/kits/geometry";
import { clamp01, smooth } from "engine/core/clock";
import { SET_X, WORLD } from "./constants";
import { createShadeBallSwarm, buildDumpTruck, createAutoFitSign } from "./props3d";
import { SIGNS } from "./sign_layout";
import { SHOTS } from "./story";

export function buildProjectSet() {
  const root = new THREE.Group();
  const colMat = (col: string) => lam(`col_${col}`, () => ({ color: col }));
  const waterMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2fa6bd", polygonOffset: true, polygonOffsetFactor: 1 }));
  const concreteMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b9b4a6" }));
  const fenceMat = twoTone(new THREE.MeshLambertMaterial({ color: "#8e959c" }));
  const woodMat = twoTone(new THREE.MeshLambertMaterial({ color: "#8b5e3c" }));
  const tileMat = twoTone(new THREE.MeshLambertMaterial({ color: "#d8efe6" }));
  const indigoMat = twoTone(new THREE.MeshLambertMaterial({ color: "#202a4a" }));

  const sets: Record<string, THREE.Group> = {};
  const makeSet = (key: string) => {
    const g = new THREE.Group();
    g.position.x = (SET_X as Record<string, number>)[key];
    g.visible = false;
    sets[key] = g;
    root.add(g);
    return g;
  };
  const addBox = (g: THREE.Group, min: [number, number, number], max: [number, number, number], mat: THREE.Material) => {
    const b = new Batch();
    b.add(boxGeo(V(...min), V(...max)), mat);
    b.build(g, true);
  };
  const addPlane = (g: THREE.Group, w: number, h: number, color: string, pos: [number, number, number], rotX = -Math.PI / 2) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    m.rotation.x = rotX;
    m.position.set(...pos);
    m.layers.set(NOINK);
    g.add(m);
    return m;
  };

  // --- SET A: Reservoir dam (Shots 1 & 8) ---
  const dam = makeSet("RESERVOIR_DAM");
  const damWater = new THREE.Mesh(new THREE.PlaneGeometry(17, 12), waterMat);
  damWater.rotation.x = -Math.PI / 2;
  damWater.position.set(0, WORLD.WATER_Y, -5.2);
  dam.add(damWater);
  addBox(dam, [-7, 0, -0.8], [7, WORLD.LEDGE_TOP_Y, 1.3], concreteMat);
  for (let x = -6.5; x <= 6.5; x += 1.3) {
    addBox(dam, [x, WORLD.LEDGE_TOP_Y, WORLD.FENCE_Z - 0.05],
      [x + 0.06, WORLD.LEDGE_TOP_Y + 1.10, WORLD.FENCE_Z + 0.05], fenceMat);
  }
  addBox(dam, [-7, WORLD.LEDGE_TOP_Y + 1.05, WORLD.FENCE_Z - 0.06],
    [7, WORLD.LEDGE_TOP_Y + 1.14, WORLD.FENCE_Z + 0.06], fenceMat);
  const truck = buildDumpTruck();
  truck.position.set(-0.5, WORLD.LEDGE_TOP_Y, WORLD.TRUCK_Z);
  dam.add(truck);
  const swarm = createShadeBallSwarm(800);
  dam.add(swarm.mesh);
  const heroBall = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.2, metalness: 0.2 }));
  heroBall.position.set(-0.58, 1.42, WORLD.ACTOR_FRONT_Z - 0.1);
  heroBall.visible = false;
  dam.add(heroBall);

  // --- SET B: Sunny LA street corner (Shot 2) ---
  const street = makeSet("LA_STREET");
  addBox(street, [-7, 0, -2.0], [7, 0.12, 3.0], colMat("#d9a066"));
  addBox(street, [-6, 0.12, -2.2], [6, 3.4, -1.9], colMat("#e8d5b7"));
  addBox(street, [-2.0, 0.12, -1.85], [2.0, 2.4, -1.80], colMat("#f4ede0"));
  for (const px of [-2.6, 2.6]) addBox(street, [px - 0.22, 0.12, -1.7], [px + 0.22, 2.6, -1.66], colMat("#3d6b4f"));
  addBox(street, [-2.05, 2.25, -1.72], [2.05, 2.45, -1.40], colMat("#2f6fae"));
  const news = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.5), woodMat);
  news.position.set(1.6, 0.72, -0.6);
  street.add(news);

  // --- SET C: Sunlit kitchen (Shot 3) ---
  const kitchen = makeSet("KITCHEN_SINK");
  addBox(kitchen, [-6, 0, -3.0], [6, 0.12, 3.0], colMat("#e8dcc8"));
  addBox(kitchen, [-6, 0.85, -3.0], [6, 1.05, -1.4], woodMat);
  addBox(kitchen, [-6, 1.05, -2.98], [6, 3.0, -2.92], tileMat);
  addBox(kitchen, [-1.4, 1.05, -2.85], [1.4, 2.35, -2.83], colMat("#bfe4f5"));
  // Stainless sink basin bolted into the counter + an attached upright faucet (no floating U-pipe!)
  addBox(kitchen, [-0.85, 0.98, -1.75], [0.85, 1.04, -0.95], colMat("#b9c2cc"));
  addBox(kitchen, [-0.75, 0.82, -1.65], [0.75, 0.98, -1.05], colMat("#8f9aa6"));
  const faucetPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.52, 12), new THREE.MeshLambertMaterial({ color: "#c9ced6" }));
  faucetPost.position.set(0.62, 1.30, -1.55);
  kitchen.add(faucetPost);
  const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.05), new THREE.MeshLambertMaterial({ color: "#c9ced6" }));
  faucetSpout.position.set(0.35, 1.55, -1.55);
  kitchen.add(faucetSpout);
  const faucetTip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), new THREE.MeshLambertMaterial({ color: "#c9ced6" }));
  faucetTip.position.set(0.08, 1.46, -1.55);
  kitchen.add(faucetTip);
  const trickle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.30, 8), new THREE.MeshBasicMaterial({ color: "#bfe9ff", transparent: true, opacity: 0.75 }));
  trickle.position.set(0.08, 1.24, -1.55);
  kitchen.add(trickle);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.42, 16),
    new THREE.MeshLambertMaterial({ color: "#cfefff", transparent: true, opacity: 0.55 }));
  glass.position.set(-0.42, 1.28, -1.15);
  kitchen.add(glass);
  for (let k = 0; k < 3; k++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshLambertMaterial({ color: 0x151820 }));
    bead.position.set(-0.55 + k * 0.12, 1.47, -1.15);
    kitchen.add(bead);
  }
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.34, 16), woodMat);
  kettle.position.set(1.65, 1.25, -1.4);
  kitchen.add(kettle);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.20, 14), colMat("#c2410c"));
  mug.position.set(-1.55, 1.18, -1.4);
  kitchen.add(mug);

  // --- SET D: Blazing lake panorama (Shot 4) ---
  const lake = makeSet("SUN_LAKE_WIDE");
  const lakeWater = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), waterMat);
  lakeWater.rotation.x = -Math.PI / 2;
  lakeWater.position.set(0, WORLD.WATER_Y, -6);
  lake.add(lakeWater);
  addBox(lake, [-10, -0.08, 0.0], [10, 0.05, 2.8], colMat("#a8895c"));
  const sun = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28), new THREE.MeshBasicMaterial({ color: "#ffcf5c", toneMapped: false }));
  sun.position.set(2.8, 2.45, -7);
  sun.layers.set(NOINK);
  lake.add(sun);
  const steam: THREE.Mesh[] = [];
  for (let k = 0; k < 8; k++) {
    const s = addPlane(lake, 0.42, 1.9, "#ffedb8", [-2.6 + k * 0.72, 0.95, -3.2 - (k % 3) * 0.7], 0);
    s.material.transparent = true;
    (s.material as THREE.MeshBasicMaterial).opacity = 0.28;
    s.rotation.z = (k % 2 ? 1 : -1) * 0.18;
    steam.push(s);
  }

  // --- SET E: Underwater lab (Shot 5) ---
  const under = makeSet("UNDERWATER_LAB");
  addPlane(under, 22, 14, "#071a3a", [0, -0.4, -6], 0);
  const uvBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 3.4, 10),
    new THREE.MeshBasicMaterial({ color: "#fde68a", transparent: true, opacity: 0.85 }));
  uvBeam.position.set(0, -0.2, -3.6);
  uvBeam.layers.set(NOINK);
  under.add(uvBeam);
  const bromide = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.18, metalness: 0.25, emissive: 0x083344 }));
  bromide.position.set(-0.6, -1.25, -3.2);
  under.add(bromide);
  const chlorine = bromide.clone();
  chlorine.material = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.18, metalness: 0.25, emissive: 0x064e3b });
  chlorine.position.set(0.6, -1.25, -3.2);
  under.add(chlorine);
  const bromate = new THREE.Mesh(new THREE.IcosahedronGeometry(0.44, 1),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.22, metalness: 0.2, emissive: 0x450a0a }));
  bromate.position.set(0, -1.28, -3.0);
  under.add(bromate);
  const bubbles: THREE.Mesh[] = [];
  for (let k = 0; k < 12; k++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (k % 3) * 0.015, 8, 6),
      new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.6 }));
    b.position.set(-2 + (k * 0.73) % 4, -2 + (k * 0.37) % 2.5, -3.3);
    b.layers.set(NOINK);
    under.add(b);
    bubbles.push(b);
  }

  // --- SET F: City Hall blueprint war room (Shot 6) ---
  const war = makeSet("CITY_WAR_ROOM");
  addBox(war, [-7, 0, -3.0], [7, 0.12, 3.0], colMat("#2a211c"));
  addBox(war, [-6, 0.12, -3.0], [6, 3.4, -2.7], indigoMat);
  addBox(war, [-2.6, 0.75, -1.1], [2.6, 0.92, 1.1], woodMat);
  const holoTable = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 24),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5, wireframe: true }));
  holoTable.position.set(0, 1.0, 0);
  holoTable.layers.set(NOINK);
  war.add(holoTable);
  const roof = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.65 }));
  roof.position.set(0, 1.0, 0);
  roof.layers.set(NOINK);
  war.add(roof);

  // --- SET G: Biologist's golden-hour lab (Shot 7A) ---
  const lab = makeSet("BIOLOGIST_LAB");
  addBox(lab, [-6, 0, -3.0], [6, 0.12, 3.0], colMat("#c9a97a"));
  addBox(lab, [-6, 0.90, -2.4], [6, 1.08, -0.8], woodMat);
  addBox(lab, [-5, 1.08, -2.95], [5, 3.2, -2.90], colMat("#f0d9a8"));
  for (const bx of [-2.2, 2.2]) {
    const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.36, 14),
      new THREE.MeshLambertMaterial({ color: "#bfe9ff", transparent: true, opacity: 0.6 }));
    beaker.position.set(bx, 1.27, -1.5);
    lab.add(beaker);
  }

  // --- SET H: UV shield cross-section (Shot 7B) ---
  const uvView = makeSet("UV_SHIELD_VIEW");
  addPlane(uvView, 22, 6, "#f7c978", [0, 2.2, -6], 0);
  const uvWater = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), waterMat);
  uvWater.rotation.x = -Math.PI / 2;
  uvWater.position.set(0, WORLD.WATER_Y, -4);
  uvView.add(uvWater);
  const uvSwarm = createShadeBallSwarm(700);
  uvSwarm.mesh.position.z = -1.6;
  uvView.add(uvSwarm.mesh);
  const rays: THREE.Mesh[] = [];
  for (const rx of [-1.8, 0, 1.8]) {
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.6, 0.05),
      new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.8 }));
    ray.position.set(rx, 1.0, -2.4);
    ray.rotation.z = rx * 0.15;
    ray.layers.set(NOINK);
    uvView.add(ray);
    rays.push(ray);
  }

  // Signs (auto-fit) attached to their set groups
  for (const sd of SIGNS) {
    const mesh = createAutoFitSign(sd.text, { bg: sd.bg, fg: sd.fg, border: sd.border, worldWidth: sd.w, worldHeight: sd.h });
    const key = sd.id === "uv" ? "UV_SHIELD_VIEW"
      : sd.id === "cents" ? "BIOLOGIST_LAB"
      : sd.id <= "paper" && sd.id === "paper" ? "LA_STREET"
      : sd.id === "evap" ? "SUN_LAKE_WIDE"
      : sd.id === "toxic" ? "UNDERWATER_LAB"
      : sd.id === "roof" ? "CITY_WAR_ROOM"
      : "RESERVOIR_DAM";
    mesh.position.set(sd.pos[0] - (SET_X as Record<string, number>)[key], sd.pos[1], sd.pos[2]);
    sets[key].add(mesh);
    sd.visibleMesh = mesh;
  }

  // Ambient life objects
  const clouds: THREE.Mesh[] = [];
  for (const cx of [-4, 0, 4]) {
    const cl = addPlane(dam, 2.2, 0.8, "#ffffff", [cx, 3.55, -8], 0);
    (cl.material as THREE.MeshBasicMaterial).transparent = true;
    (cl.material as THREE.MeshBasicMaterial).opacity = 0.75;
    clouds.push(cl);
  }
  const palms: THREE.Group[] = [];
  for (const px of [-3.2, 3.2]) {
    const palm = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.8, 8), woodMat);
    trunk.position.y = 0.9;
    palm.add(trunk);
    for (const a of [0, 1.2, 2.4, 3.6, 4.8]) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.16), colMat("#3f7d3a"));
      frond.position.set(Math.cos(a) * 0.45, 1.85, Math.sin(a) * 0.25);
      frond.rotation.z = Math.sin(a) * 0.4;
      palm.add(frond);
    }
    palm.position.set(px, 0, -1.4);
    street.add(palm);
    palms.push(palm);
  }
  const cars: THREE.Mesh[] = [];
  for (const cz of [-3.6, -4.4]) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.38, 0.45), colMat(cz < -4 ? "#2563eb" : "#dc2626"));
    car.position.set(-5, 0.25, cz);
    street.add(car);
    cars.push(car);
  }
  const ripples: THREE.Mesh[] = [];
  for (const rz of [-2.4, -3.6, -4.8]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.20, 0.26, 20), new THREE.MeshBasicMaterial({ color: "#d7f8ff", transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, WORLD.WATER_Y + 0.02, rz);
    dam.add(ring);
    ripples.push(ring);
  }
  const corona: THREE.Mesh[] = [];
  for (const a of [0, 0.7, 1.4, 2.1, 2.8]) {
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.02), new THREE.MeshBasicMaterial({ color: "#ffd970", transparent: true, opacity: 0.65 }));
    ray.position.set(2.8 + Math.cos(a) * 1.35, 2.45 + Math.sin(a) * 1.35, -6.95);
    ray.rotation.z = a;
    ray.layers.set(NOINK);
    lake.add(ray);
    corona.push(ray);
  }

  const treeGroup = new THREE.Group();
  root.add(treeGroup);
  const initAssets = async () => {
    try {
      const gltf = await new GLTFLoader().loadAsync("./assets/models/grass-trees-tall.glb");
      for (const [key, tx, tz, ts] of [["RESERVOIR_DAM", -6, -10, 1.2], ["RESERVOIR_DAM", 6, -10, 1.3],
        ["LA_STREET", -4, -4, 1.1], ["SUN_LAKE_WIDE", -7, -10, 1.3]] as [string, number, number, number][]) {
        const c = gltf.scene.clone();
        c.position.set(tx, 0, tz);
        c.scale.setScalar(ts);
        sets[key].add(c);
      }
    } catch { /* painted hills remain */ }
  };

  const activeSet = (shotId: number, f: number): string => {
    if (shotId === 7) {
      const s = SHOTS[6];
      return f < s.a + (s.b - s.a) * 0.45 ? "BIOLOGIST_LAB" : "UV_SHIELD_VIEW";
    }
    if (shotId === 8) return "RESERVOIR_DAM";
    return ["RESERVOIR_DAM", "LA_STREET", "KITCHEN_SINK", "SUN_LAKE_WIDE",
      "UNDERWATER_LAB", "CITY_WAR_ROOM"][shotId - 1] ?? "RESERVOIR_DAM";
  };

  const update = (shotId: number, f: number) => {
    const t = f / 30;
    const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    const active = activeSet(shotId, f);
    for (const key of Object.keys(sets)) sets[key].visible = key === active;
    for (const sd of SIGNS) {
      const mesh = sd.visibleMesh;
      if (mesh) mesh.visible = sd.shots.includes(shotId) && (!sd.lateShot7 || u > 0.45) && !(sd.earlyShot7 && u > 0.45);
    }
    for (const cl of clouds) cl.position.x += 0.004;
    for (const palm of palms) palm.rotation.z = Math.sin(t * 1.1 + palm.position.x) * 0.05;
    for (const car of cars) { car.position.x += 0.035; if (car.position.x > 6) car.position.x = -6; }
    for (let i = 0; i < ripples.length; i++) {
      const sc = 1 + ((t * 0.6 + i * 0.33) % 1) * 2.2;
      ripples[i].scale.setScalar(sc);
      (ripples[i].material as THREE.MeshBasicMaterial).opacity = 0.5 / sc;
    }
    for (const ray of corona) ray.rotation.z += 0.006;
    trickle.position.y = 1.24 + Math.sin(t * 8) * 0.01;

    if (active === "RESERVOIR_DAM") {
      const fill = shotId === 1 ? 0.25 + u * 0.5 : 1.0;
      swarm.update(f / 30, fill, shotId === 1);
      heroBall.visible = false;
    }
    if (active === "UV_SHIELD_VIEW") {
      uvSwarm.update(f / 30, 1.0, false);
      for (const ray of rays) ray.rotation.z = Math.sin(f * 0.05 + ray.position.x) * 0.28;
    }
    if (active === "UNDERWATER_LAB") {
      const pulse = 1 + Math.sin(f * 0.22) * 0.12;
      bromate.scale.setScalar(pulse);
      bromide.position.x = -0.6 + Math.sin(f * 0.07) * 0.25;
      chlorine.position.x = 0.6 - Math.sin(f * 0.07) * 0.25;
      uvBeam.material.opacity = 0.55 + Math.sin(f * 0.1) * 0.25;
      for (const b of bubbles) b.position.y += 0.012;
    }
    if (active === "SUN_LAKE_WIDE") {
      for (let k = 0; k < steam.length; k++) {
        steam[k].position.y = 0.95 + Math.sin(f * 0.035 + k) * 0.10;
        steam[k].position.x = -2.6 + k * 0.72 + Math.sin(f * 0.05 + k * 1.3) * 0.22;
        steam[k].rotation.z = Math.sin(f * 0.04 + k) * 0.22;
      }
    }
    if (active === "CITY_WAR_ROOM") {
      roof.position.y = 1.0 + smooth(clamp01((u - 0.25) / 0.35)) * 0.55;
      roof.rotation.y = f * 0.004;
    }
    if (active === "BIOLOGIST_LAB") heroBall.position.y = 1.42 + Math.sin(f * 0.06) * 0.03;
  };

  return { root, initAssets, update };
}
