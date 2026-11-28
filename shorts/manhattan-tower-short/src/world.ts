// 8 Spaced 3D Diorama Zones (120m apart on X: 0..840) — Manhattan Tower Short (src/world.ts)
import * as THREE from "three";
import { twoTone } from "engine/look/shade";
import { NOINK } from "engine/look/ink";
import { planksHD, beamHD, brick, stoneHD, roofHD, ctex, rep } from "engine/look/paint";
import { clamp01, smooth } from "engine/core/clock";
import { ZONE_X } from "./constants";
import { SHOTS, STING_FRAME } from "./story";

export interface SetAssembly {
  root: THREE.Group;
  initAssets: () => Promise<void>;
  update: (shotId: number, f: number) => void;
}

const unlit = (tex: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false });

const skyTexFacade = () =>
  ctex("towerAluminumFacade", 512, 1024, (g) => {
    g.fillStyle = "#dce6f2";
    g.fillRect(0, 0, 512, 1024);
    for (let y = 16; y < 1010; y += 36) {
      g.fillStyle = "#26364d";
      g.fillRect(14, y, 484, 18);
      for (let x = 22; x < 490; x += 48) {
        g.fillStyle = (x + y) % 96 === 0 ? "#93c5fd" : "#3b5270";
        g.fillRect(x, y + 2, 34, 14);
      }
    }
    // Diagonal wind-bracing X lines subtle hint under skin
    g.strokeStyle = "rgba(100,116,139,0.28)";
    g.lineWidth = 4;
    for (let y = 0; y < 1024; y += 144) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 144); g.lineTo(512, y); g.stroke();
    }
  });

const makeSignTex = (
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D) => void
) => ctex(key, w, h, draw);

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

export function buildProjectSet(): SetAssembly {
  const root = new THREE.Group();

  const stoneMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("manhattanStone", ["#cbd5e1", "#b8c4d4", "#d8e0ea", "#94a3b8"]), 4, 4) }));
  const sidewalkMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("sidewalkTile", ["#d6d3cd", "#c8c4bd", "#e2dfd9", "#b0aba2"]), 8, 8) }));
  const asphaltMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3b4252" }));
  const brickMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(brick(), 3, 2), color: "#c26c58" }));
  const limestoneMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("churchLimestone", ["#efe7d6", "#e4d8c1", "#f6f0e4", "#d2c4aa"]), 3, 3) }));
  const churchRoofMat = twoTone(new THREE.MeshLambertMaterial({ map: roofHD("#546376", false) }));
  const towerFacadeMat = twoTone(new THREE.MeshLambertMaterial({ map: skyTexFacade(), color: "#eef4fb" }));
  const stiltMat = twoTone(new THREE.MeshLambertMaterial({ color: "#cbd5e1" }));
  const woodOakMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(planksHD(), 4, 4), color: "#b67e4d" }));
  const walnutMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 2, 2), color: "#5c3520" }));
  const darkNavyGridMat = twoTone(new THREE.MeshLambertMaterial({ color: "#131c36" }));
  const steelBeamMat = twoTone(new THREE.MeshLambertMaterial({ color: "#8c2f27" }));
  const plateMat = twoTone(new THREE.MeshLambertMaterial({ color: "#475569" }));
  const goldMat = twoTone(new THREE.MeshLambertMaterial({ color: "#facc15" }));
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.9, 2.5), fog: false });
  const redBoltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.55, 0.25), fog: false });

  // Helper: Grounded 3D Midtown Plaza Floor + Flanking Midtown Blocks (clean bright horizon separation)
  const addStreetBase = (g: THREE.Group, dark = false) => {
    g.add(mkBox(26, 0.4, 24, dark ? asphaltMat : sidewalkMat, 0, -0.2, -5, false, true));
    g.add(mkBox(26, 0.41, 4.5, asphaltMat, 0, -0.2, 4.2, false, true));
    for (let sx = -9; sx <= 9; sx += 2.2) {
      g.add(mkBox(1.1, 0.02, 1.8, twoTone(new THREE.MeshLambertMaterial({ color: "#facc15" })), sx, 0.01, 2.4, false, true));
    }
    // Distant background blocks pushed well back (Z = -18) with lighter tones so dark actors never merge
    g.add(mkBox(6.5, 16, 4.5, brickMat, -9.2, 8.0, -18.5, true, true));
    g.add(mkBox(6.5, 19, 4.5, limestoneMat, 9.6, 9.5, -19.0, true, true));
  };

  // Helper: Iconic 59-Story Tower with 4 MID-WALL Stilts (open floating corners!) + 45° slanted crown
  const buildHeroTower = (highlightStilts = false): THREE.Group => {
    const tg = new THREE.Group();
    const sMat = highlightStilts
      ? twoTone(new THREE.MeshLambertMaterial({ color: "#fde047" }))
      : stiltMat;
    // 4 massive stilts at MID-WALL (+X, -X, +Z, -Z centers) -> corners stay completely OPEN!
    const stiltH = 5.4;
    tg.add(mkBox(1.15, stiltH, 1.15, sMat, -2.25, stiltH / 2, 0));
    tg.add(mkBox(1.15, stiltH, 1.15, sMat, 2.25, stiltH / 2, 0));
    tg.add(mkBox(1.15, stiltH, 1.15, sMat, 0, stiltH / 2, 2.25));
    tg.add(mkBox(1.15, stiltH, 1.15, sMat, 0, stiltH / 2, -2.25));
    // Central elevator core
    tg.add(mkBox(1.6, stiltH, 1.6, stiltMat, 0, stiltH / 2, 0));

    // Upper tower main body starting cleanly at y = 5.4 (corners hover visibly over plaza!)
    const shaftH = 15.0;
    tg.add(mkBox(5.2, shaftH, 5.2, towerFacadeMat, 0, stiltH + shaftH / 2, 0));

    // 45° Slanted Triangular Crown at top
    const shape = new THREE.Shape();
    shape.moveTo(-2.6, 0);
    shape.lineTo(2.6, 0);
    shape.lineTo(-2.6, 3.6);
    shape.closePath();
    const crownGeo = new THREE.ExtrudeGeometry(shape, { depth: 5.2, bevelEnabled: false });
    crownGeo.translate(0, 0, -2.6);
    const crown = new THREE.Mesh(crownGeo, towerFacadeMat);
    crown.position.set(0, stiltH + shaftH, 0);
    crown.castShadow = true;
    tg.add(crown);
    return tg;
  };

  // Helper: Mounted Diegetic Sign with Grounded Posts (wrapped in a Group so .visible hides frame + face together!)
  const addSignBoard = (
    parent: THREE.Group,
    key: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    posts: boolean,
    draw: (g: CanvasRenderingContext2D) => void
  ) => {
    const sg = new THREE.Group();
    const tex = makeSignTex(key, 512, Math.round(512 * (h / w)), draw);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), unlit(tex));
    board.position.set(x, y, z);
    board.layers.set(NOINK);
    sg.add(board);

    const frame = mkBox(w + 0.08, h + 0.08, 0.06, plateMat, x, y, z - 0.04, true, false);
    sg.add(frame);

    if (posts) {
      const postH = y - h / 2;
      if (postH > 0.05) {
        sg.add(mkBox(0.08, postH, 0.08, plateMat, x - w * 0.35, postH / 2, z - 0.04));
        sg.add(mkBox(0.08, postH, 0.08, plateMat, x + w * 0.35, postH / 2, z - 0.04));
      }
    }
    parent.add(sg);
    return sg;
  };

  // =========================================================================
  // ZONE 1 (X = 0): Midtown Plaza — Hero Tower on 4 Stilts + Wind Sway + Rich Cityscape
  // =========================================================================
  const z1 = new THREE.Group();
  z1.position.x = ZONE_X.Z1_PLAZA;
  addStreetBase(z1);
  // Neighboring brick/glass Manhattan buildings on left/right midground
  z1.add(mkBox(3.8, 12.5, 3.6, brickMat, -5.2, 6.25, -13.2));
  z1.add(mkBox(3.6, 14.0, 3.6, limestoneMat, 6.2, 7.0, -13.5));
  const z1Tower = buildHeroTower(false);
  z1Tower.position.set(0.95, 0, -8.8);
  z1.add(z1Tower);
  // Foreground streetlamp with warm globe & hydrant cleanly on left/far edges
  z1.add(mkBox(0.14, 3.6, 0.14, plateMat, -3.1, 1.8, -2.5));
  const z1LampGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), goldMat);
  z1LampGlobe.position.set(-3.1, 3.72, -2.5);
  z1.add(z1LampGlobe);
  z1.add(mkBox(0.28, 0.65, 0.28, steelBeamMat, -2.3, 0.325, -2.2));
  // Slowly drifting cartoon clouds behind skyline
  const z1Clouds = new THREE.Group();
  for (const [cx, cy, cz, sx] of [[-2.4, 9.2, -15.5, 1.3], [1.8, 10.6, -16.5, 1.6], [4.5, 8.8, -15.0, 1.1]]) {
    const cl = mkBox(1.8 * sx, 0.55, 0.4, limestoneMat, cx, cy, cz, false, false);
    z1Clouds.add(cl);
  }
  z1.add(z1Clouds);
  // Sweeping white wind-gust ribbons during "blew straight over"
  const z1WindRibbons = new THREE.Group();
  const windRibbonMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.78, fog: false });
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.08), windRibbonMat);
    rib.position.set(-2.5 + i * 0.4, 4.8 + i * 1.4, -7.2);
    rib.layers.set(NOINK);
    z1WindRibbons.add(rib);
  }
  z1.add(z1WindRibbons);
  addSignBoard(z1, "sign_z1", 0.72, 1.38, -3.75, 1.16, 0.62, true, (g) => {
    g.fillStyle = "#162033"; g.fillRect(0, 0, 512, 273);
    g.strokeStyle = "#facc15"; g.lineWidth = 12; g.strokeRect(10, 10, 492, 253);
    g.fillStyle = "#facc15"; g.textAlign = "center"; g.font = "900 66px Arial Black, sans-serif";
    g.fillText("59 FLOORS", 256, 112);
    g.fillStyle = "#ffffff"; g.font = "900 58px Arial Black, sans-serif";
    g.fillText("4 STILTS", 256, 205);
  });
  root.add(z1);

  // =========================================================================
  // ZONE 2 (X = 120): Corner Church Plaza — Consistent Silver Stilts + Gothic Window
  // =========================================================================
  const z2 = new THREE.Group();
  z2.position.x = ZONE_X.Z2_CHURCH;
  addStreetBase(z2);
  const z2Tower = buildHeroTower(false);
  z2Tower.position.set(0.55, 0, -7.8);
  z2.add(z2Tower);

  // Compact Corner Limestone Church with arched Gothic stained-glass window & bell-spire
  const church = new THREE.Group();
  church.position.set(-1.35, 0, -6.7);
  church.add(mkBox(2.6, 2.8, 2.6, limestoneMat, 0, 1.4, 0));
  const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.5, 4), churchRoofMat);
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.position.y = 3.55;
  church.add(roofMesh);
  // Small roof bell-spire + cross
  church.add(mkBox(0.14, 0.75, 0.14, goldMat, 0, 4.55, 0));
  church.add(mkBox(0.42, 0.12, 0.12, goldMat, 0, 4.72, 0));
  // Arched Gothic stained-glass window (no archery target!)
  const stainedWin = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), unlit(makeSignTex("gothic_win", 128, 156, (g) => {
    g.fillStyle = "#e4d8c1"; g.fillRect(0, 0, 128, 156);
    g.fillStyle = "#1e3a8a";
    g.beginPath(); g.arc(64, 58, 42, Math.PI, 0); g.lineTo(106, 146); g.lineTo(22, 146); g.closePath(); g.fill();
    g.strokeStyle = "#facc15"; g.lineWidth = 6; g.stroke();
    // Cross mullions
    g.strokeStyle = "#e2e8f0"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(64, 18); g.lineTo(64, 144); g.moveTo(24, 78); g.lineTo(104, 78); g.stroke();
  })));
  stainedWin.position.set(0, 2.02, 1.32);
  stainedWin.layers.set(NOINK);
  church.add(stainedWin);
  church.add(mkBox(0.75, 1.25, 0.08, walnutMat, 0, 0.625, 1.31));
  z2.add(church);
  // Sidewalk planter + tree & wooden bench on right background
  z2.add(mkBox(0.7, 0.45, 0.7, brickMat, 2.1, 0.225, -4.6));
  z2.add(mkBox(0.16, 0.9, 0.16, walnutMat, 2.1, 0.9, -4.6));
  const treeCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), twoTone(new THREE.MeshLambertMaterial({ color: "#15803d" })));
  treeCrown.position.set(2.1, 1.75, -4.6);
  z2.add(treeCrown);
  z2.add(mkBox(1.1, 0.35, 0.45, walnutMat, 2.2, 0.175, -3.5));

  addSignBoard(z2, "sign_z2", -0.58, 1.16, -3.65, 1.18, 0.78, true, (g) => {
    g.fillStyle = "#162033"; g.fillRect(0, 0, 512, 341);
    g.strokeStyle = "#38bdf8"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 325);
    g.fillStyle = "#facc15"; g.textAlign = "center"; g.font = "900 48px Arial Black, sans-serif";
    g.fillText("MID-WALL STILTS", 256, 68);
    // Clean top-down plan showing 4 mid-wall dots (NOT corners!)
    g.strokeStyle = "#e2e8f0"; g.lineWidth = 8; g.strokeRect(186, 112, 140, 140);
    g.fillStyle = "#facc15";
    for (const [px, py] of [[256, 112], [256, 252], [186, 182], [326, 182]]) {
      g.beginPath(); g.arc(px, py, 16, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = "#93c5fd"; g.font = "bold 28px Arial, sans-serif";
    g.fillText("CORNERS OPEN", 256, 304);
  });
  root.add(z2);

  // =========================================================================
  // ZONE 3 (X = 240): Student Alcove (Left) + Architect Office (Right)
  // =========================================================================
  const z3 = new THREE.Group();
  z3.position.x = ZONE_X.Z3_OFFICE;
  z3.add(mkBox(16, 0.3, 12, woodOakMat, 0, -0.15, -3.0, false, true));
  // Left campus alcove wall + bookshelf
  z3.add(mkBox(5.2, 4.6, 0.3, brickMat, -2.5, 2.3, -4.0));
  z3.add(mkBox(0.85, 1.6, 0.35, walnutMat, -3.25, 0.8, -3.7));
  z3.add(mkBox(0.22, 0.35, 0.22, steelBeamMat, -3.35, 1.78, -3.7));
  z3.add(mkBox(0.22, 0.32, 0.22, goldMat, -3.08, 1.76, -3.7));
  // Partition pillar between phone booths
  z3.add(mkBox(0.35, 4.6, 1.4, walnutMat, 0.1, 2.3, -3.5));
  // Right office oak panel wall & mullioned Midtown skyline window + framed sketch + mug/papers
  z3.add(mkBox(6.0, 4.6, 0.3, twoTone(new THREE.MeshLambertMaterial({ color: "#e8dfd1" })), 3.2, 2.3, -4.0));
  const z3Skyline = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.9),
    unlit(makeSignTex("z3_skyline", 512, 286, (g) => {
      g.fillStyle = "#7dd3fc"; g.fillRect(0, 0, 512, 286);
      g.fillStyle = "#334155";
      for (const [bx, bw, bh] of [[24, 58, 150], [92, 74, 210], [180, 62, 165], [260, 82, 235], [358, 66, 175], [435, 58, 145]]) {
        g.fillRect(bx, 286 - bh, bw, bh);
      }
      // Dark window mullions
      g.strokeStyle = "#1e293b"; g.lineWidth = 14;
      g.strokeRect(7, 7, 498, 272);
      g.beginPath(); g.moveTo(170, 0); g.lineTo(170, 286); g.moveTo(342, 0); g.lineTo(342, 286); g.moveTo(0, 143); g.lineTo(512, 143); g.stroke();
    }))
  );
  z3Skyline.position.set(2.8, 2.35, -3.82);
  z3Skyline.layers.set(NOINK);
  z3.add(z3Skyline);
  // Walnut office desk on right + coffee mug + paper stack
  z3.add(mkBox(1.55, 0.82, 0.65, walnutMat, 1.95, 0.41, -3.22));
  z3.add(mkBox(0.32, 0.08, 0.24, limestoneMat, 1.65, 0.86, -3.15));
  z3.add(mkBox(0.11, 0.14, 0.11, goldMat, 2.35, 0.89, -3.15));
  // Pinboard reading "45° WIND?" cleanly placed in upper-right clear of student head & phone!
  addSignBoard(z3, "sign_z3", -1.78, 2.42, -3.76, 1.24, 0.76, false, (g) => {
    g.fillStyle = "#fef9ec"; g.fillRect(0, 0, 512, 315);
    g.strokeStyle = "#241726"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 299);
    g.fillStyle = "#dc2626"; g.textAlign = "center"; g.font = "900 66px Arial Black, sans-serif";
    g.fillText("45° WIND?", 256, 98);
    g.strokeStyle = "#1e293b"; g.lineWidth = 8; g.strokeRect(230, 150, 110, 110);
    g.strokeStyle = "#0284c7"; g.lineWidth = 14;
    g.beginPath(); g.moveTo(115, 280); g.lineTo(222, 175); g.stroke();
    g.fillStyle = "#0284c7";
    g.beginPath(); g.moveTo(234, 163); g.lineTo(192, 172); g.lineTo(224, 204); g.closePath(); g.fill();
  });
  root.add(z3);

  // =========================================================================
  // ZONE 4 (X = 360): Late-Night Drafting Room — Night Skyline + Blueprint + Lamp Cone
  // =========================================================================
  const z4 = new THREE.Group();
  z4.position.x = ZONE_X.Z4_DRAFTING;
  z4.add(mkBox(16, 0.3, 12, woodOakMat, 0, -0.15, -3.0, false, true));
  z4.add(mkBox(10, 5.0, 0.3, darkNavyGridMat, 0, 2.5, -4.4));
  // Midnight skyline window with lit windows & crescent moon
  const z4NightWin = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.2),
    unlit(makeSignTex("z4_night_win", 512, 296, (g) => {
      g.fillStyle = "#0b1120"; g.fillRect(0, 0, 512, 296);
      // Crescent moon
      g.fillStyle = "#fef08a"; g.beginPath(); g.arc(415, 62, 26, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#0b1120"; g.beginPath(); g.arc(427, 56, 22, 0, Math.PI * 2); g.fill();
      // City skyline silhouettes + warm lit windows
      g.fillStyle = "#1e293b";
      for (const [bx, bw, bh] of [[20, 62, 140], [96, 78, 195], [190, 68, 155], [274, 84, 215], [372, 70, 160]]) {
        g.fillRect(bx, 296 - bh, bw, bh);
        g.fillStyle = "#facc15";
        for (let wy = 296 - bh + 18; wy < 276; wy += 28) {
          g.fillRect(bx + 14, wy, 12, 12); g.fillRect(bx + bw - 26, wy, 12, 12);
        }
        g.fillStyle = "#1e293b";
      }
      g.strokeStyle = "#334155"; g.lineWidth = 12; g.strokeRect(6, 6, 500, 284);
    }))
  );
  z4NightWin.position.set(-0.35, 2.48, -4.2);
  z4NightWin.layers.set(NOINK);
  z4.add(z4NightWin);
  // Tilted walnut drafting desk (top y = 0.88) + flat cyan blueprint sheet
  z4.add(mkBox(1.42, 0.88, 0.72, walnutMat, 0.55, 0.44, -3.00));
  z4.add(mkBox(0.74, 0.02, 0.50, cyanGlowMat, 0.50, 0.89, -2.98, false, true));
  // Brass drafting lamp base cleanly seated ON desk surface (y = 0.88) + warm light cone
  z4.add(mkBox(0.22, 0.08, 0.22, goldMat, 1.02, 0.92, -3.18));
  z4.add(mkBox(0.06, 0.56, 0.06, goldMat, 1.02, 1.22, -3.18));
  const lampHead = mkBox(0.26, 0.14, 0.20, goldMat, 0.90, 1.48, -3.06);
  lampHead.rotation.z = 0.4;
  z4.add(lampHead);
  const lampCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.58, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, fog: false })
  );
  lampCone.position.set(0.70, 1.18, -3.02);
  lampCone.layers.set(NOINK);
  z4.add(lampCone);
  // Crumpled paper balls cleanly resting ON desk top (y = 0.94)
  for (const [px, pz] of [[0.18, -2.85], [0.95, -2.76]]) {
    const wad = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06, 0), limestoneMat);
    wad.position.set(px, 0.94, pz);
    z4.add(wad);
  }
  const z4StampBoard = addSignBoard(z4, "sign_z4", 0.50, 2.06, -3.45, 1.24, 0.64, false, (g) => {
    g.fillStyle = "#172554"; g.fillRect(0, 0, 512, 264);
    g.strokeStyle = "#93c5fd"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 248);
    g.fillStyle = "#fef2f2"; g.fillRect(28, 42, 456, 180);
    g.strokeStyle = "#dc2626"; g.lineWidth = 10; g.strokeRect(28, 42, 456, 180);
    g.fillStyle = "#dc2626"; g.textAlign = "center"; g.font = "900 44px Arial Black, sans-serif";
    g.fillText("WELDS -> BOLTS", 256, 146);
  });
  root.add(z4);

  // =========================================================================
  // ZONE 5 (X = 480): 3D Wind-Tunnel Cutaway (CRITICAL: cInf = 0, ZERO DOF BLUR)
  // =========================================================================
  const z5 = new THREE.Group();
  z5.position.x = ZONE_X.Z5_CUTAWAY;
  const bpFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 16),
    unlit(makeSignTex("bp_grid", 512, 512, (g) => {
      g.fillStyle = "#0b152c"; g.fillRect(0, 0, 512, 512);
      g.strokeStyle = "rgba(56,189,248,0.28)"; g.lineWidth = 2;
      for (let i = 0; i <= 512; i += 32) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
      }
    }))
  );
  bpFloor.rotation.x = -Math.PI / 2;
  bpFloor.layers.set(NOINK);
  z5.add(bpFloor);

  // Translucent cutaway skyscraper core + solid chevron V-braces + animated shear top
  const z5LowerCore = new THREE.Group();
  z5LowerCore.position.set(0, 0, -5.0);
  // 4 mid-wall stilts
  z5LowerCore.add(mkBox(0.32, 1.4, 0.32, plateMat, -0.85, 0.7, 0));
  z5LowerCore.add(mkBox(0.32, 1.4, 0.32, plateMat, 0.85, 0.7, 0));
  z5LowerCore.add(mkBox(0.32, 1.4, 0.32, plateMat, 0, 0.7, 0.85));
  z5LowerCore.add(mkBox(0.32, 1.4, 0.32, plateMat, 0, 0.7, -0.85));

  const z5ShearGroup = new THREE.Group();
  z5ShearGroup.position.set(0, 1.4, 0);
  // Wireframe aluminum frame
  const wf = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.9, 3.8, 1.9)),
    new THREE.LineBasicMaterial({ color: 0x7dd3fc })
  );
  wf.position.y = 1.9;
  wf.layers.set(NOINK);
  z5ShearGroup.add(wf);
  // Solid diagonal V-braces (two tiers)
  for (const tierY of [0.8, 2.4]) {
    for (const s of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.55, 0.11), steelBeamMat);
      bar.position.set(s * 0.45, tierY, 0.92);
      bar.rotation.z = s * 0.56;
      z5ShearGroup.add(bar);
    }
  }
  // 4 Glowing Bolt Joint Nodes (split during snap!)
  const boltNodes: THREE.Mesh[] = [];
  for (const [bx, by] of [[-0.85, 0.2], [0.85, 0.2], [0, 1.5], [0, 3.1]]) {
    const bNode = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), redBoltMat);
    bNode.position.set(bx, by, 0.96);
    bNode.layers.set(NOINK);
    z5ShearGroup.add(bNode);
    boltNodes.push(bNode);
  }
  z5LowerCore.add(z5ShearGroup);
  z5.add(z5LowerCore);

  // Diagonal 45° glowing cyan wind arrows sweeping toward tower corner
  const z5WindArrows = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.55), cyanGlowMat);
    shaft.position.set(-1.35, 2.2 + i * 0.68, -3.55);
    shaft.rotation.y = Math.PI / 4;
    shaft.layers.set(NOINK);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 10), cyanGlowMat);
    tip.position.set(-0.76, 2.2 + i * 0.68, -4.14);
    tip.rotation.x = -Math.PI / 2;
    tip.rotation.z = -Math.PI / 4;
    tip.layers.set(NOINK);
    z5WindArrows.add(shaft, tip);
  }
  z5.add(z5WindArrows);

  // Tack-sharp technical signs inside safe center box (zero sphere collision!)
  addSignBoard(z5, "sign_z5_load", 0.05, 0.62, -3.45, 1.42, 0.42, false, (g) => {
    g.fillStyle = "#082f49"; g.fillRect(0, 0, 512, 152);
    g.strokeStyle = "#38bdf8"; g.lineWidth = 8; g.strokeRect(6, 6, 500, 140);
    g.fillStyle = "#38bdf8"; g.textAlign = "center"; g.font = "900 40px Arial Black, sans-serif";
    g.fillText("45° WIND: +40% LOAD", 256, 88);
  });
  const z5SnapCard = addSignBoard(z5, "sign_z5_snap", -0.15, 3.05, -3.55, 1.18, 0.42, false, (g) => {
    g.fillStyle = "#7f1d1d"; g.fillRect(0, 0, 512, 176);
    g.strokeStyle = "#facc15"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 160);
    g.fillStyle = "#fef08a"; g.textAlign = "center"; g.font = "900 58px Arial Black, sans-serif";
    g.fillText("BOLTS SNAP!", 256, 108);
  });
  root.add(z5);

  // =========================================================================
  // ZONE 6 (X = 600): Stormy Manhattan Street + Glowing Radar TV Window
  // =========================================================================
  const z6 = new THREE.Group();
  z6.position.x = ZONE_X.Z6_STORM;
  addStreetBase(z6, true);
  const z6Tower = buildHeroTower(false);
  z6Tower.position.set(-1.3, 0, -11.5);
  z6.add(z6Tower);

  // Corner TV-Shop / Kiosk displaying bright Hurricane Radar (cleanly separated text & arrow)
  z6.add(mkBox(1.55, 2.75, 0.85, brickMat, 0.48, 1.375, -4.1));
  addSignBoard(z6, "sign_z6_radar", 0.48, 2.15, -3.62, 1.28, 0.82, false, (g) => {
    g.fillStyle = "#062b1f"; g.fillRect(0, 0, 512, 331);
    g.strokeStyle = "#34d399"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 315);
    g.fillStyle = "#166534";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(220, 0); g.lineTo(175, 195); g.lineTo(115, 331); g.lineTo(0, 331); g.closePath(); g.fill();
    // Swirl bottom-right, yellow arrow cleanly pointing toward mid-left NYC dot
    g.fillStyle = "#ef4444";
    g.beginPath(); g.arc(395, 232, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(395, 232, 12, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#facc15"; g.lineWidth = 12;
    g.beginPath(); g.moveTo(352, 206); g.lineTo(230, 148); g.stroke();
    g.fillStyle = "#facc15";
    g.beginPath(); g.moveTo(212, 138); g.lineTo(248, 138); g.lineTo(234, 168); g.closePath(); g.fill();
    g.fillStyle = "#fef08a"; g.font = "900 40px Arial Black, sans-serif"; g.textAlign = "left";
    g.fillText("HURRICANE", 22, 54);
    g.fillStyle = "#f87171"; g.font = "900 44px Arial Black, sans-serif";
    g.fillText("NYC", 26, 148);
  });

  // Full-screen animated layer of 34 crisp thin slanted translucent rain streaks across entire frame
  const rainGroup = new THREE.Group();
  const rainDrops: THREE.Mesh[] = [];
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.62, fog: false });
  for (let i = 0; i < 34; i++) {
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.55, 0.018), rainMat);
    drop.position.set(-2.4 + ((i * 0.71) % 4.8), (i * 0.9) % 4.6, -1.5 - ((i * 0.53) % 2.4));
    drop.rotation.z = -0.26;
    drop.layers.set(NOINK);
    rainGroup.add(drop);
    rainDrops.push(drop);
  }
  z6.add(rainGroup);
  root.add(z6);

  // =========================================================================
  // ZONE 7 (X = 720): Secret Night Welding Shift Behind Hanging Curtains
  // =========================================================================
  const z7 = new THREE.Group();
  z7.position.x = ZONE_X.Z7_WELDING;
  z7.add(mkBox(16, 0.3, 12, plateMat, 0, -0.15, -3.0, false, true));
  // Dark night city window behind steel bay
  z7.add(mkBox(8.2, 4.6, 0.16, darkNavyGridMat, 0, 2.3, -5.0));
  // Parted beige/gray canvas drop-curtains visibly framing left & right edges ("behind hidden curtains")
  const curtainMat = twoTone(new THREE.MeshLambertMaterial({ color: "#cbd5e1" }));
  z7.add(mkBox(0.56, 4.4, 0.12, curtainMat, -1.20, 2.2, -2.35));
  z7.add(mkBox(0.56, 4.4, 0.12, curtainMat, 1.20, 2.2, -2.35));
  // Heavy crimson-oxide structural steel chevron V-brace + gusset plate at center
  const z7LeftDiag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), steelBeamMat);
  z7LeftDiag.position.set(-0.7, 1.85, -3.55);
  z7LeftDiag.rotation.z = 0.58;
  const z7RightDiag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), steelBeamMat);
  z7RightDiag.position.set(0.7, 1.85, -3.55);
  z7RightDiag.rotation.z = -0.58;
  // Steel gusset reinforcement plate over joint
  const z7Gusset = mkBox(1.15, 0.85, 0.40, plateMat, 0, 1.25, -3.48);
  z7.add(z7LeftDiag, z7RightDiag, z7Gusset);

  const z7WeldLight = new THREE.PointLight("#7dd3fc", 0, 7.5);
  z7WeldLight.position.set(-0.2, 1.35, -2.85);
  z7.add(z7WeldLight);

  addSignBoard(z7, "sign_z7_shift", 0.05, 2.48, -3.30, 1.28, 0.66, false, (g) => {
    g.fillStyle = "#1e293b"; g.fillRect(0, 0, 512, 273);
    g.strokeStyle = "#f97316"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 257);
    g.fillStyle = "#fdba74"; g.textAlign = "center"; g.font = "900 54px Arial Black, sans-serif";
    g.fillText("NIGHT SHIFT", 256, 110);
    g.fillStyle = "#ffffff"; g.font = "900 50px Arial Black, sans-serif";
    g.fillText("200+ JOINTS", 256, 198);
  });
  root.add(z7);

  // =========================================================================
  // ZONE 8 (X = 840): Golden-Hour Avenue Finale + Wooden Newsstand + Yellow Cab
  // =========================================================================
  const z8 = new THREE.Group();
  z8.position.x = ZONE_X.Z8_FINALE;
  addStreetBase(z8);
  const z8Tower = buildHeroTower(false);
  z8Tower.position.set(0.95, 0, -8.8);
  z8.add(z8Tower);
  // Wooden NYC sidewalk newsstand on left (placard sits cleanly on newsstand, zero poles behind heads!)
  z8.add(mkBox(1.45, 2.15, 0.72, walnutMat, -0.78, 1.075, -3.72));
  z8.add(mkBox(1.60, 0.16, 0.90, steelBeamMat, -0.78, 2.22, -3.65));
  addSignBoard(z8, "sign_z8_news", -0.10, 2.66, -3.55, 1.34, 0.62, false, (g) => {
    g.fillStyle = "#fef3c7"; g.fillRect(0, 0, 512, 236);
    g.strokeStyle = "#241726"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 220);
    g.fillStyle = "#b91c1c"; g.textAlign = "center"; g.font = "900 44px Arial Black, sans-serif";
    g.fillText("17 YEARS LATER", 256, 94);
    g.fillStyle = "#1e293b"; g.font = "900 38px Arial Black, sans-serif";
    g.fillText("SECRET REVEALED", 256, 170);
  });
  // Passing yellow NYC cab gliding in midground
  const z8Cab = new THREE.Group();
  z8Cab.position.set(-2.8, 0.35, -5.8);
  z8Cab.add(mkBox(1.35, 0.45, 0.68, goldMat, 0, 0, 0));
  z8Cab.add(mkBox(0.75, 0.34, 0.62, goldMat, -0.05, 0.36, 0));
  z8.add(z8Cab);
  root.add(z8);

  return {
    root,
    initAssets: async () => {},
    update: (shotId: number, f: number) => {
      // Shot 1: Subtle cartoon tower sway + sweeping wind ribbons + drifting clouds
      const s1 = SHOTS[0];
      const windU = shotId === 1 ? smooth(clamp01((f - s1.a - 55) / 35)) : 0;
      z1Tower.rotation.z = Math.sin(f * 0.25) * 0.028 * windU;
      z1Clouds.position.x = ((f - s1.a) * 0.012);
      z1WindRibbons.visible = shotId === 1 && windU > 0.05;
      z1WindRibbons.position.x = ((f - s1.a) * 0.16) % 5.5 - 2.0;

      // Shot 4: clean reveal right on sting moment
      z4StampBoard.visible = shotId !== 4 || f >= STING_FRAME - 6;

      // Shot 5: Continuous 45° wind arrows + bolt flash/burst + visible tower shear tilt
      const s5 = SHOTS[4];
      const shearU = shotId === 5 ? smooth(clamp01((f - (s5.a + 85)) / 24)) : 0;
      z5ShearGroup.rotation.z = -0.20 * shearU;
      z5WindArrows.position.x = (((f - s5.a) * 0.045) % 0.9) - 0.35;
      boltNodes.forEach((b, i) => {
        b.position.z = 0.96 + shearU * (0.36 + i * 0.08);
        b.scale.setScalar(1.0 + shearU * 0.48);
      });
      z5SnapCard.visible = shotId === 5 && f >= s5.a + 80;

      // Shot 6: Full-screen diagonal falling rain
      if (shotId === 6) {
        rainDrops.forEach((d, idx) => {
          const speed = 0.28 + (idx % 3) * 0.06;
          const baseY = ((idx * 0.9 - f * speed) % 4.6 + 4.6) % 4.6;
          d.position.y = baseY;
        });
      }

      // Shot 7: Arc-welding point light flicker
      if (shotId === 7) {
        const pulse = Math.max(0, Math.sin(f * 1.4)) * (0.5 + 0.5 * Math.cos(f * 0.9));
        z7WeldLight.intensity = 2.0 + 4.5 * pulse;
      } else {
        z7WeldLight.intensity = 0;
      }

      // Shot 8: Passing yellow NYC cab gliding across background street
      if (shotId === 8) {
        const s8 = SHOTS[7];
        z8Cab.position.x = -3.4 + ((f - s8.a) * 0.045);
      }
    },
  };
}
