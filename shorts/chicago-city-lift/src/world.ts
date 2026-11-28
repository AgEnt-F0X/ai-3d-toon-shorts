// 8 Spaced 3D Diorama Zones (120m apart on X: 0..840) — The City That Lifted Itself (src/world.ts)
import * as THREE from "three";
import { twoTone } from "engine/look/shade";
import { NOINK } from "engine/look/ink";
import { planksHD, beamHD, brick, stoneHD, roofHD, ctex, rep } from "engine/look/paint";
import { clamp01, smooth } from "engine/core/clock";
import { ZONE_X } from "./constants";
import { SHOTS } from "./story";

export interface SetAssembly {
  root: THREE.Group;
  initAssets: () => Promise<void>;
  update: (shotId: number, f: number) => void;
}

const unlit = (tex: THREE.Texture, transparent = false) =>
  new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false, transparent });

const mkBox = (
  w: number, h: number, d: number,
  mat: THREE.Material,
  x: number, y: number, z: number,
  cast = true, recv = true
) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
};

// Sleek Kingfisher-v3-style rounded pill badge in upper 15-24% (NO poles behind characters!)
const addPillBadge = (
  parent: THREE.Group,
  key: string,
  x: number, y: number, z: number,
  w: number, h: number,
  borderHex: string,
  line1: string,
  line2?: string
) => {
  const tex = ctex(key, 640, Math.round(640 * (h / w)), (g) => {
    const H = g.canvas.height;
    g.clearRect(0, 0, 640, H);
    g.fillStyle = "#081022";
    g.strokeStyle = borderHex;
    g.lineWidth = 10;
    const rad = Math.min(36, H * 0.28);
    g.beginPath();
    g.roundRect(10, 10, 620, H - 20, rad);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (line2) {
      g.font = "900 44px Arial Black, sans-serif";
      g.fillText(line1, 320, H * 0.34);
      g.fillStyle = borderHex;
      g.font = "900 40px Arial Black, sans-serif";
      g.fillText(line2, 320, H * 0.69);
    } else {
      g.font = "900 46px Arial Black, sans-serif";
      g.fillText(line1, 320, H * 0.52);
    }
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), unlit(tex, true));
  mesh.position.set(x, y, z);
  mesh.layers.set(NOINK);
  parent.add(mesh);
  return mesh;
};

// Consistent 1860s Terracotta 6-Story Brick Hotel Texture
const hotelFacadeTex = () =>
  ctex("chicagoHotelBrick6Story", 512, 768, (g) => {
    g.fillStyle = "#b8543d";
    g.fillRect(0, 0, 512, 768);
    // Subtle brick courses
    g.fillStyle = "rgba(90, 32, 22, 0.25)";
    for (let y = 0; y < 768; y += 16) g.fillRect(0, y, 512, 2);
    // Cream stone cornice at top
    g.fillStyle = "#f3e7cf";
    g.fillRect(0, 0, 512, 32);
    // 6 floors of arched cream-trimmed windows with cyan glass
    for (let row = 0; row < 5; row++) {
      const wy = 60 + row * 124;
      for (let col = 0; col < 4; col++) {
        const wx = 34 + col * 116;
        g.fillStyle = "#f3e7cf";
        g.fillRect(wx - 6, wy - 6, 76, 86);
        g.fillStyle = (row + col) % 2 === 0 ? "#7dd3fc" : "#bae6fd";
        g.fillRect(wx, wy, 64, 74);
        g.strokeStyle = "#334155";
        g.lineWidth = 4;
        g.strokeRect(wx, wy, 64, 74);
        g.beginPath();
        g.moveTo(wx + 32, wy); g.lineTo(wx + 32, wy + 74);
        g.moveTo(wx, wy + 37); g.lineTo(wx + 64, wy + 37);
        g.stroke();
      }
    }
    // Ground-floor grand arched entrance & shop windows
    g.fillStyle = "#f3e7cf";
    g.fillRect(184, 650, 144, 118);
    g.fillStyle = "#3b2316";
    g.fillRect(198, 666, 116, 102);
  });

export function buildProjectSet(): SetAssembly {
  const root = new THREE.Group();

  const stoneMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("chiStone", ["#cbd5e1", "#b8c4d4", "#d8e0ea", "#94a3b8"]), 4, 4) }));
  const walkMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(planksHD(), 6, 6), color: "#b68352" }));
  const mudMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4a3525" }));
  const puddleMat = new THREE.MeshBasicMaterial({ color: "#3b5266", fog: false });
  const brickShopMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(brick(), 3, 2), color: "#9c4e3d" }));
  const hotelMat = twoTone(new THREE.MeshLambertMaterial({ map: hotelFacadeTex(), color: "#f6ebe6" }));
  const creamStoneMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("chiTrim", ["#efe7d6", "#e4d8c1", "#f6f0e4", "#d2c4aa"]), 3, 3) }));
  const walnutMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 2, 2), color: "#5c3520" }));
  const timberMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 3, 2), color: "#8c5b34" }));
  const ironMat = twoTone(new THREE.MeshLambertMaterial({ color: "#334155" }));
  const brassMat = twoTone(new THREE.MeshLambertMaterial({ color: "#eab308" }));
  const cloudMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f8fafc" }));
  const darkCloudMat = twoTone(new THREE.MeshLambertMaterial({ color: "#475569" }));
  const greenFumeMat = new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.45, fog: false });

  // Helper: Consistent 6-story terracotta brick hotel
  const buildHotel = (w = 4.6, h = 8.4, d = 3.8) => {
    const g = new THREE.Group();
    g.add(mkBox(w, h, d, hotelMat, 0, h / 2, 0));
    g.add(mkBox(w + 0.25, 0.35, d + 0.25, creamStoneMat, 0, h + 0.15, 0));
    return g;
  };

  // Helper: Wooden cribbing & vertical iron jackscrew
  const buildJackscrew = (h = 1.45) => {
    const jg = new THREE.Group();
    jg.add(mkBox(0.55, 0.22, 0.55, timberMat, 0, 0.11, 0));
    jg.add(mkBox(0.14, h, 0.14, ironMat, 0, 0.22 + h / 2, 0));
    jg.add(mkBox(0.32, 0.14, 0.32, brassMat, 0, 0.22 + h * 0.45, 0));
    return jg;
  };

  // =========================================================================
  // ZONE 1 (X = 0): Grand Hotel Rising 6 Feet (day)
  // =========================================================================
  const z1 = new THREE.Group();
  z1.position.x = ZONE_X.Z1_HOTEL;
  z1.add(mkBox(24, 0.4, 22, walkMat, 0, -0.2, -5.0, false, true));
  z1.add(mkBox(24, 0.41, 4.5, mudMat, 0, -0.2, 4.2, false, true));
  // Left low 1860s wooden shopfront + gas streetlamp
  z1.add(mkBox(3.4, 4.2, 3.2, brickShopMat, -3.5, 2.1, -9.2));
  z1.add(mkBox(0.12, 3.3, 0.12, ironMat, -2.35, 1.65, -3.2));
  z1.add(mkBox(0.28, 0.36, 0.28, brassMat, -2.35, 3.42, -3.2));
  // Jackscrews & cribbing resting on floor beneath rising hotel
  for (const jx of [-0.9, 0.3, 1.5, 2.7]) {
    const jk = buildJackscrew(1.6);
    jk.position.set(jx, 0, -6.4);
    z1.add(jk);
  }
  const z1Hotel = buildHotel(4.6, 8.4, 3.6);
  z1Hotel.position.set(0.90, 0.45, -8.2);
  z1.add(z1Hotel);
  // Drifting clouds
  const z1Clouds = new THREE.Group();
  for (const [cx, cy, cz, sx] of [[-2.5, 8.2, -15.5, 1.4], [1.8, 9.6, -16.5, 1.7], [4.6, 7.8, -15.0, 1.2]]) {
    z1Clouds.add(mkBox(1.8 * sx, 0.55, 0.4, cloudMat, cx, cy, cz, false, false));
  }
  z1.add(z1Clouds);
  addPillBadge(z1, "pill_z1", 0.0, 3.55, -3.20, 1.45, 0.58, "#38bdf8", "6-STORY HOTEL", "LIFTED 6 FEET");
  root.add(z1);

  // =========================================================================
  // ZONE 2 (X = 120): Swampy Mud Street (1854) + "NO BOTTOM HERE"
  // =========================================================================
  const z2 = new THREE.Group();
  z2.position.x = ZONE_X.Z2_MUD;
  z2.add(mkBox(24, 0.4, 22, mudMat, 0, -0.2, -4.0, false, true));
  // Glossy mud puddles + crooked wooden plank sidewalk + tilted barrel
  for (const [px, pz, pw, pd] of [[-0.5, -2.1, 1.8, 1.1], [1.1, -2.8, 1.4, 0.9], [-1.6, -3.4, 1.3, 0.8]]) {
    z2.add(mkBox(pw, 0.02, pd, puddleMat, px, 0.01, pz, false, true));
  }
  const plankWalk = mkBox(3.4, 0.14, 1.2, walkMat, -1.6, 0.07, -3.8);
  plankWalk.rotation.z = -0.05;
  z2.add(plankWalk);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.68, 12), timberMat);
  barrel.position.set(1.45, 0.30, -3.5);
  barrel.rotation.z = 0.28;
  z2.add(barrel);
  z2.add(mkBox(6.8, 4.4, 2.8, brickShopMat, 0, 2.2, -7.2));
  // Historical crooked wooden sign in mud: "NO BOTTOM HERE" (post stops cleanly below board!)
  const mudSign = new THREE.Group();
  mudSign.position.set(0.68, 0, -2.95);
  mudSign.rotation.z = -0.11;
  mudSign.add(mkBox(0.08, 0.90, 0.08, timberMat, 0, 0.45, 0));
  mudSign.add(mkBox(0.99, 0.50, 0.04, timberMat, 0, 1.12, 0.01));
  const msFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.46),
    unlit(ctex("sign_no_bottom", 384, 186, (g) => {
      g.fillStyle = "#e7d3b1"; g.fillRect(0, 0, 384, 186);
      g.strokeStyle = "#451a03"; g.lineWidth = 10; g.strokeRect(5, 5, 374, 176);
      g.fillStyle = "#7f1d1d"; g.textAlign = "center"; g.font = "900 36px Arial Black, sans-serif";
      g.fillText("NO BOTTOM", 192, 74);
      g.fillText("HERE", 192, 132);
    }))
  );
  msFace.position.set(0, 1.12, 0.04);
  msFace.layers.set(NOINK);
  mudSign.add(msFace);
  z2.add(mudSign);
  // Sewer fume wisps curling upward
  const z2Fumes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const fume = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), greenFumeMat);
    fume.position.set(0.25 + i * 0.35, 0.3 + i * 0.4, -3.6);
    fume.layers.set(NOINK);
    z2.add(fume);
    z2Fumes.push(fume);
  }
  const z2Clouds = new THREE.Group();
  z2Clouds.add(mkBox(2.8, 0.7, 0.5, darkCloudMat, -1.2, 4.6, -9.5, false, false));
  z2Clouds.add(mkBox(3.2, 0.7, 0.5, darkCloudMat, 2.0, 4.9, -10.5, false, false));
  z2.add(z2Clouds);
  addPillBadge(z2, "pill_z2", 0.0, 2.65, -2.65, 1.38, 0.44, "#f97316", "1854: NO DRAINAGE");
  root.add(z2);

  // =========================================================================
  // ZONE 3 (X = 240): Chief Engineer's Drafting Studio + Animated 3D Model
  // =========================================================================
  const z3 = new THREE.Group();
  z3.position.x = ZONE_X.Z3_STUDIO;
  z3.add(mkBox(16, 0.3, 12, walkMat, 0, -0.15, -3.0, false, true));
  z3.add(mkBox(8.5, 4.6, 0.3, timberMat, 0, 2.3, -4.2));
  // Paned window showing Chicago rooftops outside
  const z3Win = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.7),
    unlit(ctex("z3_chicago_win", 512, 310, (g) => {
      g.fillStyle = "#bae6fd"; g.fillRect(0, 0, 512, 310);
      g.fillStyle = "#9c4e3d";
      for (const [bx, bw, bh] of [[24, 90, 120], [130, 110, 145], [260, 95, 110], [375, 110, 135]]) {
        g.fillRect(bx, 310 - bh, bw, bh);
      }
      g.strokeStyle = "#451a03"; g.lineWidth = 12; g.strokeRect(6, 6, 500, 298);
      g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 310); g.moveTo(0, 155); g.lineTo(512, 155); g.stroke();
    }))
  );
  z3Win.position.set(0.35, 2.45, -4.02);
  z3Win.layers.set(NOINK);
  z3.add(z3Win);
  // Central wooden display table (y = 0.88)
  z3.add(mkBox(1.40, 0.88, 0.90, walnutMat, 0.78, 0.44, -3.05));
  // Animated 3D Cutaway Street Model on table: sewer pipes -> earth fill -> rising houses!
  const z3Pipes = new THREE.Group();
  for (const pz of [-2.88, -3.20]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 12), ironMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0.78, 0.96, pz);
    z3Pipes.add(pipe);
  }
  z3.add(z3Pipes);
  const z3EarthLayer = mkBox(1.25, 0.22, 0.72, mudMat, 0.78, 0.99, -3.05);
  z3.add(z3EarthLayer);
  const z3MiniHouses = new THREE.Group();
  z3MiniHouses.position.set(0.78, 1.10, -3.05);
  z3MiniHouses.add(mkBox(0.34, 0.38, 0.34, hotelMat, -0.32, 0.19, 0));
  z3MiniHouses.add(mkBox(0.34, 0.46, 0.34, brickShopMat, 0.28, 0.23, 0));
  z3.add(z3MiniHouses);
  addPillBadge(z3, "pill_z3", 0.08, 2.75, -2.75, 1.38, 0.44, "#facc15", "RAISE THE STREETS");
  root.add(z3);

  // =========================================================================
  // ZONE 4 (X = 360): Under the 35,000-Ton City Block (1860)
  // =========================================================================
  const z4 = new THREE.Group();
  z4.position.x = ZONE_X.Z4_BLOCK;
  z4.add(mkBox(18, 0.4, 16, mudMat, 0, -0.2, -3.5, false, true));
  // Massive cantilevered 5-story brick block hovering overhead (y = 2.55..10.5)
  z4.add(mkBox(7.2, 8.0, 4.8, hotelMat, 0, 6.55, -4.4));
  // Dense forest of timber cribbing & foreground iron jackscrews
  const z4Jacks: THREE.Group[] = [];
  for (const [jx, jz] of [[-0.65, -3.15], [0.05, -3.15], [0.75, -3.15], [-0.95, -4.2], [0.0, -4.2], [0.95, -4.2]]) {
    const jk = buildJackscrew(2.25);
    jk.position.set(jx, 0, jz);
    z4.add(jk);
    z4Jacks.push(jk);
  }
  addPillBadge(z4, "pill_z4", 0.0, 2.42, -2.05, 1.24, 0.50, "#38bdf8", "600 MEN", "6,000 JACKSCREWS");
  root.add(z4);

  // =========================================================================
  // ZONE 5 (X = 480): Whistle-Sync Jackscrew Cutaway (cInf = 0, ZERO BLUR)
  // =========================================================================
  const z5 = new THREE.Group();
  z5.position.x = ZONE_X.Z5_CUTAWAY;
  z5.add(mkBox(18, 0.4, 16, stoneMat, 0, -0.2, -3.5, false, true));
  // Dark technical studio backdrop
  z5.add(mkBox(10.0, 6.0, 0.2, twoTone(new THREE.MeshLambertMaterial({ color: "#1e293b" })), 0, 3.0, -5.2));
  // 3 oversized jackscrews under heavy brick foundation slab
  const z5ScrewCollars: THREE.Mesh[] = [];
  for (const sx of [-0.55, 0.15, 0.85]) {
    z5.add(mkBox(0.50, 0.35, 0.50, timberMat, sx, 0.175, -3.5));
    z5.add(mkBox(0.14, 1.55, 0.14, ironMat, sx, 1.12, -3.5));
    const col = mkBox(0.32, 0.16, 0.32, brassMat, sx, 1.25, -3.5);
    z5.add(col);
    z5ScrewCollars.push(col);
  }
  // Semi-transparent right-fading brick slab overlapping left edge of meter at low brightness!
  const z5SlabMat = new THREE.MeshBasicMaterial({
    map: hotelFacadeTex(),
    color: "#c8a8a2",
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    fog: false,
  });
  const z5BrickSlab = mkBox(2.25, 0.68, 0.90, z5SlabMat, 0.05, 2.15, -3.02, false, false);
  z5BrickSlab.renderOrder = 2;
  z5.add(z5BrickSlab);
  // Vertical brass Height Gauge Ruler (0 FT -> 5 FT) cleanly inside right edge
  const gaugeBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 2.2),
    unlit(ctex("z5_gauge", 160, 640, (g) => {
      g.fillStyle = "#0f172a"; g.fillRect(0, 0, 160, 640);
      g.strokeStyle = "#facc15"; g.lineWidth = 8; g.strokeRect(4, 4, 152, 632);
      g.fillStyle = "#facc15"; g.textAlign = "center"; g.font = "900 32px Arial Black, sans-serif";
      for (let ft = 0; ft <= 5; ft++) {
        const yy = 560 - ft * 100;
        g.fillRect(14, yy - 3, 32, 6);
        g.fillText(`${ft} FT`, 98, yy + 10);
      }
    }))
  );
  gaugeBoard.position.set(1.02, 1.85, -3.22);
  gaugeBoard.layers.set(NOINK);
  z5.add(gaugeBoard);
  const z5GaugeArrow = mkBox(0.24, 0.10, 0.08, twoTone(new THREE.MeshLambertMaterial({ color: "#ef4444" })), 0.68, 1.05, -2.92);
  z5.add(z5GaugeArrow);
  addPillBadge(z5, "pill_z5", -0.05, 3.10, -2.85, 1.38, 0.44, "#facc15", "1 WHISTLE = 1 TURN");
  root.add(z5);

  // =========================================================================
  // ZONE 6 (X = 600): Hotel Dining Room + Sinking City Outside Arched Window
  // =========================================================================
  const z6 = new THREE.Group();
  z6.position.x = ZONE_X.Z6_DINING;
  z6.add(mkBox(16, 0.3, 12, walkMat, 0, -0.15, -3.0, false, true));
  // Left & Right warm dining room walls framing tall center-right arched window opening
  const wallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f3e7cf" }));
  z6.add(mkBox(3.4, 4.6, 0.3, wallMat, -1.9, 2.3, -3.8));
  z6.add(mkBox(2.2, 4.6, 0.3, wallMat, 2.4, 2.3, -3.8));
  z6.add(mkBox(3.0, 1.3, 0.3, wallMat, 0.45, 3.95, -3.8));
  z6.add(mkBox(3.0, 1.1, 0.3, wallMat, 0.45, 0.55, -3.8));
  // Sky backdrop & sinking neighboring buildings OUTSIDE the window!
  z6.add(mkBox(5.5, 4.5, 0.1, new THREE.MeshBasicMaterial({ color: "#93c5fd", fog: false }), 0.45, 2.3, -6.5, false, false));
  const z6OutsideCity = new THREE.Group();
  z6OutsideCity.position.set(0.45, 0.0, -5.2);
  z6OutsideCity.add(mkBox(0.95, 2.6, 0.6, brickShopMat, -0.45, 1.3, 0));
  z6OutsideCity.add(mkBox(0.90, 2.2, 0.6, stoneMat, 0.55, 1.1, 0));
  z6OutsideCity.add(mkBox(0.08, 1.8, 0.08, ironMat, 0.05, 0.9, 0.45));
  z6.add(z6OutsideCity);
  // Dining table with draped white cloth, brass teapot & chandelier overhead
  z6.add(mkBox(1.20, 0.82, 0.72, walnutMat, 0.68, 0.41, -2.90));
  z6.add(mkBox(1.26, 0.08, 0.78, cloudMat, 0.68, 0.84, -2.90));
  z6.add(mkBox(0.18, 0.22, 0.18, brassMat, 0.72, 0.99, -2.85));
  const z6Chandelier = mkBox(0.55, 0.25, 0.55, brassMat, -0.15, 3.15, -2.75);
  z6.add(z6Chandelier);
  addPillBadge(z6, "pill_z6", 0.05, 2.45, -2.55, 1.34, 0.42, "#34d399", "OPEN FOR BUSINESS");
  root.add(z6);

  // =========================================================================
  // ZONE 7 (X = 720): The Baffled Checkout — Steep New Front Steps (+6 FT)
  // =========================================================================
  const z7 = new THREE.Group();
  z7.position.x = ZONE_X.Z7_STAIRS;
  z7.add(mkBox(18, 0.4, 16, walkMat, 0, -0.2, -3.5, false, true));
  // Elevated terracotta hotel perched on 1.65m raised brick-infill foundation
  z7.add(mkBox(5.2, 1.65, 3.6, stoneMat, 0.0, 0.825, -5.8));
  const z7Hotel = buildHotel(4.8, 8.2, 3.4);
  z7Hotel.position.set(0.0, 1.65, -5.8);
  z7.add(z7Hotel);
  // Brand-new steep wooden staircase descending from front doorway (y = 1.65 -> 0.0)
  for (let st = 0; st < 7; st++) {
    const sy = 1.55 - st * 0.23;
    const sz = -3.95 + st * 0.22;
    z7.add(mkBox(1.25, 0.20, 0.24, walkMat, -0.10, sy, sz));
  }
  addPillBadge(z7, "pill_z7", 0.0, 3.22, -2.95, 1.24, 0.42, "#ef4444", "+6 FT HIGHER");
  root.add(z7);

  // =========================================================================
  // ZONE 8 (X = 840): Elevated Chicago Avenue Finale + Rolling Carriage
  // =========================================================================
  const z8 = new THREE.Group();
  z8.position.x = ZONE_X.Z8_FINALE;
  z8.add(mkBox(24, 0.4, 22, stoneMat, 0, -0.2, -5.0, false, true));
  z8.add(mkBox(24, 0.41, 4.5, twoTone(new THREE.MeshLambertMaterial({ color: "#475569" })), 0, -0.2, 4.2, false, true));
  const z8Hotel = buildHotel(4.8, 8.6, 3.6);
  z8Hotel.position.set(0.85, 0.0, -8.8);
  z8.add(z8Hotel);
  // Ornate iron gas streetlamp
  z8.add(mkBox(0.12, 3.2, 0.12, ironMat, -1.65, 1.6, -3.5));
  z8.add(mkBox(0.28, 0.34, 0.28, brassMat, -1.65, 3.35, -3.5));
  // Vintage 1860s wooden carriage rolling smoothly in midground
  const z8Carriage = new THREE.Group();
  z8Carriage.position.set(-2.6, 0.45, -5.4);
  z8Carriage.add(mkBox(1.40, 0.72, 0.75, walnutMat, 0, 0.36, 0));
  for (const wx of [-0.45, 0.45]) {
    const whl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.10, 12), timberMat);
    whl.rotation.x = Math.PI / 2;
    whl.position.set(wx, -0.12, 0.42);
    z8Carriage.add(whl);
  }
  z8.add(z8Carriage);
  addPillBadge(z8, "pill_z8", 0.0, 2.82, -3.15, 1.34, 0.54, "#34d399", "ZERO CRACKED", "WINDOWS");
  root.add(z8);

  return {
    root,
    initAssets: async () => {},
    update: (shotId: number, f: number) => {
      // Shot 1: Entire 6-story brick hotel visibly rises + drifting clouds
      const s1 = SHOTS[0];
      const u1 = shotId === 1 ? smooth(clamp01((f - s1.a) / Math.max(1, s1.b - s1.a))) : 0;
      z1Hotel.position.y = 0.25 + u1 * 1.45;
      z1Clouds.position.x = (f - s1.a) * 0.015;

      // Shot 2: Rising green sewer fumes + drifting overcast clouds
      if (shotId === 2) {
        const s2 = SHOTS[1];
        z2Fumes.forEach((fm, i) => {
          const cyc = ((f - s2.a) * 0.03 + i * 0.33) % 1;
          fm.position.y = 0.25 + cyc * 1.35;
        });
        z2Clouds.position.x = Math.sin((f - s2.a) * 0.02) * 0.6;
      }

      // Shot 3: Animated 3D street model (pipes drop -> earth rises -> houses pop up!)
      if (shotId === 3) {
        const s3 = SHOTS[2];
        const u3 = clamp01((f - s3.a) / Math.max(1, s3.b - s3.a));
        const pipeDrop = smooth(clamp01(u3 / 0.35));
        const earthRise = smooth(clamp01((u3 - 0.30) / 0.35));
        const housePop = smooth(clamp01((u3 - 0.55) / 0.40));
        z3Pipes.position.y = (1 - pipeDrop) * 0.45;
        z3EarthLayer.scale.y = 0.1 + 0.9 * earthRise;
        z3EarthLayer.position.y = 0.89 + 0.10 * earthRise;
        z3MiniHouses.position.y = 1.00 + housePop * 0.24;
      }

      // Shot 5: Whistle-sync jackscrew rotation, brick slab climbing, and gauge arrow 0 FT -> 5 FT
      if (shotId === 5) {
        const s5 = SHOTS[4];
        const u5 = smooth(clamp01((f - s5.a) / Math.max(1, s5.b - s5.a)));
        z5ScrewCollars.forEach((c) => { c.rotation.y = u5 * Math.PI * 6; });
        z5BrickSlab.position.y = 2.02 + u5 * 0.58;
        z5GaugeArrow.position.y = 1.02 + u5 * 1.45;
      }

      // Shot 6: Outside buildings smoothly SINK past arched window + gentle chandelier sway!
      if (shotId === 6) {
        const s6 = SHOTS[5];
        const u6 = smooth(clamp01((f - s6.a) / Math.max(1, s6.b - s6.a)));
        z6OutsideCity.position.y = 0.25 - u6 * 1.15;
        z6Chandelier.rotation.z = Math.sin(f * 0.08) * 0.04;
      }

      // Shot 8: Vintage wooden carriage rolling smoothly across background street
      if (shotId === 8) {
        const s8 = SHOTS[7];
        z8Carriage.position.x = -3.2 + ((f - s8.a) * 0.042);
      }
    },
  };
}
