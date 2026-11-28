// 8 Upgraded WWII Diorama Zones — Rooftop Fake Town v2 (src/world.ts)
// Fixes applied:
//  - Zero Z-fighting/shadow seams (clean y = 0.00 turf / 0.015 asphalt / 0.048 warm-cream dashes, castShadow = false)
//  - Factory roof parapet & brick/window drop-off wall in outdoor rooftop shots (S1, S3, S8)
//  - 100% enclosed dark-steel hangar interior in S2 (zero sky/clouds inside!)
//  - Strict non-overlapping Z-lanes in S2 & S5 (zero legs touching wings or planes!)
//  - Soft white rounded NOINK puff clouds strictly clear of upper badges (zero flat grey boxes!)
//  - Flip-up house on S3 right lawn, <6ft marker clear of house roof in S4, waist-high S4 hydrant, curb sign S7, seated cockpit S8
import * as THREE from "three";
import { SetAssembly } from "engine/look/renderer";
import { twoTone } from "engine/look/shade";
import { NOINK } from "engine/look/ink";
import { planksHD, beamHD, brick, stoneHD, ctex, rep } from "engine/look/paint";
import { clamp01, smooth } from "engine/core/clock";
import { ZONE_X } from "./constants";
import { SHOTS } from "./story";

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

const addPillBadge = (
  parent: THREE.Group,
  key: string,
  x: number, y: number, z: number,
  w: number, h: number,
  borderHex: string,
  line1: string,
  line2?: string
) => {
  const H = line2 ? 128 : 92;
  const tex = ctex(`pill_${key}_${line1}`, 640, H, (g) => {
    g.clearRect(0, 0, 640, H);
    g.fillStyle = "#081022";
    g.strokeStyle = borderHex;
    g.lineWidth = 10;
    const rad = Math.min(34, H * 0.34);
    g.beginPath();
    g.roundRect(10, 10, 620, H - 20, rad);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const fitText = (txt: string, maxW: number, startPx: number) => {
      let sz = startPx;
      while (sz > 20) {
        g.font = `900 ${sz}px Arial Black, sans-serif`;
        if (g.measureText(txt).width <= maxW) break;
        sz -= 2;
      }
      return sz;
    };
    if (line2) {
      fitText(line1, 560, 36);
      g.fillText(line1, 320, H * 0.33);
      g.fillStyle = borderHex;
      fitText(line2, 560, 32);
      g.fillText(line2, 320, H * 0.69);
    } else {
      fitText(line1, 560, 38);
      g.fillText(line1, 320, H * 0.52);
    }
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), unlit(tex, true));
  mesh.position.set(x, y, z);
  mesh.layers.set(NOINK);
  parent.add(mesh);
  return mesh;
};

export function buildProjectSet(): SetAssembly {
  const root = new THREE.Group();

  const concreteMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("rftConcV2", ["#cbd5e1", "#b4c0d0", "#dce4ee", "#94a3b8"]), 6, 6) }));
  const turfMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4d7c3e" }));
  const asphaltMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2d3748" }));
  const hangarFloorMat = twoTone(new THREE.MeshLambertMaterial({ color: "#475569" }));
  const hangarWallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#243447" }));
  const steelMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1e293b" }));
  const silverMat = twoTone(new THREE.MeshLambertMaterial({ color: "#cbd5e1" }));
  const brickMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(brick(), 3, 2), color: "#9b4d3e" }));
  const woodMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(planksHD(), 3, 3), color: "#b67e4d" }));
  const burlapMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 2, 2), color: "#a16207" }));
  const dashMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e5dcc5" }));
  const whiteMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f8fafc" }));
  const redMat = twoTone(new THREE.MeshLambertMaterial({ color: "#dc2626" }));
  const goldMat = twoTone(new THREE.MeshLambertMaterial({ color: "#facc15" }));
  const waterMat = new THREE.MeshBasicMaterial({ color: "#0284c7", fog: false });
  const hillMat = new THREE.MeshBasicMaterial({ color: "#1e3a5f", fog: false });
  const sageMat = twoTone(new THREE.MeshLambertMaterial({ color: "#65a30d" }));
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, fog: false });
  const lampMat = new THREE.MeshBasicMaterial({ color: "#fef08a", fog: false });
  const cloudPuffMat = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });

  // Soft white NOINK spherical puff clouds (zero flat grey boxes, placed strictly clear of badges!)
  const addSoftPuffCloud = (parent: THREE.Group, x: number, y: number, z: number, s = 1.0) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    for (const [ox, oy, oz, r] of [[0, 0, 0, 0.55], [-0.50, -0.10, 0.05, 0.40], [0.52, -0.08, 0.05, 0.42], [0.18, 0.24, -0.04, 0.36]]) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(r * s, 12, 10), cloudPuffMat);
      sp.position.set(ox * s, oy * s, oz * s);
      sp.scale.set(1.25, 0.72, 0.65);
      sp.layers.set(NOINK);
      cg.add(sp);
    }
    parent.add(cg);
    return cg;
  };

  // Factory Rooftop Parapet Wall & Lower Industrial Brick Drop-off Overlook
  const addRoofParapet = (g: THREE.Group, sideX: number, zCenter = -4.0, lenZ = 18.0) => {
    // Coping wall on deck + multi-story brick factory wall dropping below toward water!
    g.add(mkBox(0.32, 0.38, lenZ, concreteMat, sideX, 0.19, zCenter, false, true));
    g.add(mkBox(0.85, 5.2, lenZ, brickMat, sideX + Math.sign(sideX) * 0.35, -2.6, zCenter, false, false));
    // Factory window grid rows below rooftop parapet
    for (let wz = -10; wz <= 1; wz += 2.6) {
      g.add(mkBox(0.12, 0.95, 1.10, glassMat, sideX + Math.sign(sideX) * 0.78, -1.6, wz, false, false));
    }
  };

  // Helper 1: Intentionally Sub-6-Foot Miniature Canvas House (~0.92m tall)
  const buildMiniHouse = (wallHex: string, roofHex: string, s = 1.0): THREE.Group => {
    const hg = new THREE.Group();
    const wMat = twoTone(new THREE.MeshLambertMaterial({ color: wallHex }));
    const rMat = twoTone(new THREE.MeshLambertMaterial({ color: roofHex }));
    hg.add(mkBox(0.90 * s, 0.52 * s, 0.78 * s, wMat, 0, 0.26 * s, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68 * s, 0.44 * s, 4), rMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 0.72 * s, 0);
    roof.castShadow = true;
    hg.add(roof);
    hg.add(mkBox(0.11 * s, 0.22 * s, 0.11 * s, brickMat, 0.24 * s, 0.85 * s, -0.10 * s));
    hg.add(mkBox(0.18 * s, 0.30 * s, 0.04 * s, burlapMat, 0, 0.15 * s, 0.40 * s));
    hg.add(mkBox(0.15 * s, 0.15 * s, 0.04 * s, glassMat, -0.25 * s, 0.32 * s, 0.40 * s));
    hg.add(mkBox(0.15 * s, 0.15 * s, 0.04 * s, glassMat, 0.25 * s, 0.32 * s, 0.40 * s));
    return hg;
  };

  // Helper 2: 4-Wheeled Boxy Wooden Prop Sedan (always clearly shows 4 dark wheels!)
  const buildWoodenPropCar = (hex: string, s = 0.86): THREE.Group => {
    const cg = new THREE.Group();
    const bodyMat = twoTone(new THREE.MeshLambertMaterial({ color: hex }));
    cg.add(mkBox(0.92 * s, 0.42 * s, 1.76 * s, bodyMat, 0, 0.38 * s, 0));
    cg.add(mkBox(0.80 * s, 0.32 * s, 0.94 * s, bodyMat, 0, 0.73 * s, -0.05 * s));
    cg.add(mkBox(0.72 * s, 0.20 * s, 0.96 * s, asphaltMat, 0, 0.74 * s, -0.05 * s));
    for (const [tx, tz] of [[-0.47 * s, 0.56 * s], [0.47 * s, 0.56 * s], [-0.47 * s, -0.56 * s], [0.47 * s, -0.56 * s]]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * s, 0.19 * s, 0.16 * s, 14), steelMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(tx, 0.19 * s, tz);
      cg.add(tire);
    }
    return cg;
  };

  // Helper 3: Feathered Chicken-Wire Camouflage Tree
  const buildFeatheredTree = (s = 1.0): THREE.Group => {
    const tg = new THREE.Group();
    tg.add(mkBox(0.12 * s, 0.45 * s, 0.12 * s, woodMat, 0, 0.22 * s, 0));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42 * s, 0.92 * s, 7), sageMat);
    cone.position.set(0, 0.80 * s, 0);
    cone.castShadow = true;
    tg.add(cone);
    const tuftMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3f6212" }));
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      tg.add(mkBox(0.22 * s, 0.18 * s, 0.22 * s, tuftMat, Math.cos(ang) * 0.18 * s, (0.55 + i * 0.10) * s, Math.sin(ang) * 0.18 * s));
    }
    return tg;
  };

  // Helper 4: Sleek Silver WWII Twin-Prop Airplane (proper swept wings, fuselage nose cowl, tail fin, seated canopy!)
  const buildSilverPlane = (wingSpan = 2.8, withSeatedCockpit = false): THREE.Group => {
    const pg = new THREE.Group();
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.20, 2.35, 16), silverMat);
    fuse.rotation.z = Math.PI / 2;
    fuse.position.set(0, 0.45, 0);
    fuse.castShadow = true;
    pg.add(fuse);
    // Rounded nose cone
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 14), steelMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(1.36, 0.45, 0);
    pg.add(nose);
    // Swept main wings + horizontal stabilizer + red/white vertical tail fin
    pg.add(mkBox(0.82, 0.09, wingSpan, silverMat, 0.05, 0.42, 0));
    pg.add(mkBox(0.20, 0.64, 0.08, redMat, -1.06, 0.74, 0));
    pg.add(mkBox(0.32, 0.07, wingSpan * 0.36, silverMat, -1.02, 0.50, 0));
    for (const pz of [-wingSpan * 0.26, wingSpan * 0.26]) {
      pg.add(mkBox(0.42, 0.20, 0.22, steelMat, 0.40, 0.42, pz));
      const propDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 14), whiteMat);
      propDisc.rotation.z = Math.PI / 2;
      propDisc.position.set(0.64, 0.42, pz);
      pg.add(propDisc);
    }
    if (withSeatedCockpit) {
      // Curved enclosed dark hull + raised translucent blue canopy frame covering pilot legs 100%
      pg.add(mkBox(0.95, 0.34, 0.48, steelMat, 0.14, 0.56, 0));
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        glassMat
      );
      dome.scale.set(1.45, 0.85, 0.82);
      dome.position.set(0.14, 0.72, 0);
      dome.layers.set(NOINK);
      pg.add(dome);
    } else {
      pg.add(mkBox(0.55, 0.20, 0.36, glassMat, 0.36, 0.68, 0));
    }
    return pg;
  };

  // Helper 5: Zero-Seam Ground Base (Turf y=0.00, Asphalt y=0.03 castShadow=false, Dashes y=0.048 warm cream)
  const buildOpenRoofDeck = (g: THREE.Group, edgeX?: number, sideOffsetX = 0) => {
    const turfW = edgeX !== undefined ? Math.abs(edgeX) * 2 + 12 : 24;
    const cx = edgeX !== undefined ? (edgeX > 0 ? edgeX - turfW / 2 : edgeX + turfW / 2) : sideOffsetX;
    g.add(mkBox(turfW, 0.60, 38, turfMat, cx, -0.30, -5.0, false, true));
    // Asphalt road sits cleanly at y = 0.015 (zero Z-fighting, zero self-shadow!)
    g.add(mkBox(2.0, 0.03, 38, asphaltMat, 0, 0.015, -5.0, false, true));
    // Warm pale cream center dashes at y = 0.048 (no self-shadow, never confuses white captions!)
    for (let dz = -18; dz <= 6; dz += 1.5) {
      g.add(mkBox(0.07, 0.016, 0.58, dashMat, 0, 0.048, dz, false, false));
    }
    // Puget Sound water far BELOW the factory roof (y = -5.5, zero shadow interaction!)
    g.add(mkBox(70, 0.2, 34, waterMat, 0, -5.5, -26.0, false, false));
    g.add(mkBox(24, 3.2, 4.0, hillMat, -12.0, -3.9, -40.0, false, false));
    g.add(mkBox(26, 3.8, 4.0, hillMat, 12.0, -3.6, -41.0, false, false));
    if (edgeX !== undefined) {
      addRoofParapet(g, edgeX, -5.0, 38);
    }
    // Soft NOINK cloud puffs placed strictly low/lateral away from upper badges!
    const c1 = addSoftPuffCloud(g, -2.15, 2.05, -18.0, 0.85);
    const c2 = addSoftPuffCloud(g, 2.35, 2.15, -20.0, 0.90);
    const cg = new THREE.Group();
    cg.add(c1, c2);
    g.add(cg);
    return cg;
  };

  // =========================================================================
  // ZONE 1 (X = 0): 3/4 Rooftop Corner Reveal + Parapet Drop + 4-Wheel Car
  // =========================================================================
  const z1 = new THREE.Group();
  z1.position.x = ZONE_X.Z1_ROOF_REVEAL;
  const z1Clouds = buildOpenRoofDeck(z1, 2.35);
  const z1HouseA = buildMiniHouse("#fef08a", "#dc2626", 1.0);
  z1HouseA.position.set(1.32, 0, -3.25);
  const z1HouseB = buildMiniHouse("#bae6fd", "#475569", 0.95);
  z1HouseB.position.set(-1.45, 0, -4.60);
  const z1Car = buildWoodenPropCar("#ea580c", 0.86);
  z1Car.position.set(0.55, 0, -4.90);
  const z1Tree = buildFeatheredTree(0.95);
  z1Tree.position.set(-1.35, 0, -2.95);
  // Rooftop exhaust turbine vent beside parapet
  z1.add(mkBox(0.75, 0.34, 0.75, steelMat, 1.75, 0.17, -1.85));
  z1.add(mkBox(0.58, 0.12, 0.58, goldMat, 1.75, 0.38, -1.85));
  z1.add(z1HouseA, z1HouseB, z1Car, z1Tree);
  addPillBadge(z1, "pill_z1", 0.05, 2.95, -2.85, 1.38, 0.32, "#38bdf8", "1942: FAKE ROOFTOP TOWN");
  root.add(z1);

  // =========================================================================
  // ZONE 2 (X = 120): 100% ENCLOSED WWII Hangar + Foreground Worker Z-Lane
  // =========================================================================
  const z2 = new THREE.Group();
  z2.position.x = ZONE_X.Z2_HANGAR;
  z2.add(mkBox(12, 0.5, 20, hangarFloorMat, 0, -0.25, -5.0, false, true));
  // Enclosed Steel Hangar Back Wall, Side Corrugated Bays, Overhead Roof Deck (ZERO sky!)
  z2.add(mkBox(10.5, 5.2, 0.4, hangarWallMat, 0, 2.5, -10.2, false, true));
  z2.add(mkBox(0.5, 5.2, 16, brickMat, -2.9, 2.5, -5.0, false, true));
  z2.add(mkBox(0.5, 5.2, 16, brickMat, 2.9, 2.5, -5.0, false, true));
  z2.add(mkBox(10.5, 0.35, 16, steelMat, 0, 4.15, -5.0, false, false));
  // Glowing high industrial factory clerestory windows along upper rear bay (warm lit!)
  for (const wx of [-1.6, 0.0, 1.6]) {
    z2.add(mkBox(1.15, 0.55, 0.06, lampMat, wx, 2.95, -9.95, false, false));
  }
  for (const lx of [-1.2, 1.2]) {
    z2.add(mkBox(5.8, 0.20, 0.24, steelMat, 0, 3.65, -2.8));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), lampMat);
    bulb.position.set(lx, 3.38, -2.8);
    z2.add(bulb);
  }
  // Silver WWII Airplanes safely in rear Z-lane (z = -5.2 & -8.2 -> >= 2.2m behind workers at z = -2.35!)
  const z2PlaneFront = buildSilverPlane(2.5, false);
  z2PlaneFront.rotation.y = Math.PI / 2;
  z2PlaneFront.position.set(0, 0, -5.2);
  const z2PlaneRear = buildSilverPlane(2.5, false);
  z2PlaneRear.rotation.y = Math.PI / 2;
  z2PlaneRear.position.set(0, 0, -8.3);
  z2.add(z2PlaneFront, z2PlaneRear);
  addPillBadge(z2, "pill_z2", 0.0, 2.95, -2.75, 1.28, 0.32, "#facc15", "300 PLANES / MONTH");
  root.add(z2);

  // =========================================================================
  // ZONE 3 (X = 240): Oblique Movie Set Corner + Flip-Up House on RIGHT LAWN
  // =========================================================================
  const z3 = new THREE.Group();
  z3.position.x = ZONE_X.Z3_HOLLYWOOD_SET;
  const z3Clouds = buildOpenRoofDeck(z3, -2.35);
  z3.add(mkBox(0.80, 0.40, 1.25, woodMat, -1.35, 0.20, -4.6));
  const burlapRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.00, 14), burlapMat);
  burlapRoll.rotation.x = Math.PI / 2;
  burlapRoll.position.set(-1.55, 0.26, -3.2);
  z3.add(burlapRoll);
  // Hinged Flip-Up Cottage positioned CLEANLY ON RIGHT GREEN LAWN (x = +1.28, z = -3.65), OFF road!
  const z3FlipPivot = new THREE.Group();
  z3FlipPivot.position.set(1.28, 0, -3.65);
  const z3FlipHouse = buildMiniHouse("#7dd3fc", "#b45309", 1.0);
  z3FlipPivot.add(z3FlipHouse);
  z3.add(z3FlipPivot);
  addPillBadge(z3, "pill_z3", 0.05, 2.88, -2.85, 1.34, 0.32, "#f59e0b", "26 ACRES OF MOVIE SET");
  root.add(z3);

  // =========================================================================
  // ZONE 4 (X = 360): <6 FT Unobstructed Marker + Feathered Tree + Waist-High Hydrant
  // =========================================================================
  const z4 = new THREE.Group();
  z4.position.x = ZONE_X.Z4_MINI_PROPS;
  const z4Clouds = buildOpenRoofDeck(z4);
  const z4House = buildMiniHouse("#fda4af", "#0f766e", 0.96);
  z4House.position.set(-1.28, 0, -3.05);
  z4.add(z4House);
  // Yellow ruler post to LEFT edge of cottage roof (-1.75), placard centered cleanly unclipped at -1.24, y = 1.48!
  const z4Ruler = mkBox(0.09, 0.96, 0.08, goldMat, -1.72, 0.48, -3.00);
  z4.add(z4Ruler);
  addPillBadge(z4, "z4_6ft", -1.22, 1.48, -2.95, 0.68, 0.23, "#facc15", "< 6 FT TALL");
  const z4Tree = buildFeatheredTree(1.0);
  z4Tree.position.set(-0.20, 0, -3.55);
  z4.add(z4Tree);
  // Scaled down realistic WAIST-HIGH (~0.84m) red fire hydrant exhaust vent!
  const z4Hydrant = new THREE.Group();
  z4Hydrant.position.set(1.22, 0, -2.95);
  const hydBody = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.56, 12), redMat);
  hydBody.position.set(0, 0.28, 0);
  const hydCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), silverMat);
  hydCap.position.set(0, 0.60, 0);
  z4Hydrant.add(hydBody, hydCap, mkBox(0.42, 0.10, 0.10, silverMat, 0, 0.44, 0));
  z4.add(z4Hydrant);
  addPillBadge(z4, "pill_z4", 0.05, 2.88, -2.80, 1.24, 0.32, "#38bdf8", "HOUSES UNDER 6 FT");
  root.add(z4);

  // =========================================================================
  // ZONE 5 (X = 480): Two-World Cutaway (cInf = 0) — Rear Track Plane, ZERO Leg Clip!
  // =========================================================================
  const z5 = new THREE.Group();
  z5.position.x = ZONE_X.Z5_CUTAWAY;
  z5.add(mkBox(12, 0.5, 14, hangarFloorMat, 0, -0.25, -4.0, false, true));
  z5.add(mkBox(10, 2.1, 0.4, hangarWallMat, 0, 1.05, -6.2, false, true));
  z5.add(mkBox(0.45, 2.05, 3.6, brickMat, -2.15, 1.02, -3.60));
  z5.add(mkBox(0.45, 2.05, 3.6, brickMat, 2.15, 1.02, -3.60));
  // Heavy Steel Roof Deck separating Factory Below from Suburb Above
  z5.add(mkBox(5.4, 0.24, 3.8, steelMat, 0, 2.04, -3.60));
  z5.add(mkBox(5.2, 0.10, 3.6, turfMat, 0, 2.18, -3.60));
  for (const lx of [-1.45, 0.0, 1.45]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), lampMat);
    bulb.position.set(lx, 1.88, -2.45);
    z5.add(bulb);
  }
  // Plane strictly on REAR track (z = -4.55) cleanly behind workers (z = -2.25) -> ZERO clipping!
  const z5Plane = buildSilverPlane(1.45, false);
  z5Plane.scale.setScalar(0.68);
  z5Plane.position.set(-0.85, 0.04, -4.55);
  z5.add(z5Plane);
  // Pastel Suburb + Wooden Prop Truck on UPPER deck (clean sky above truck, ZERO grey bar!)
  const z5HouseL = buildMiniHouse("#fef08a", "#dc2626", 0.72);
  z5HouseL.position.set(-1.35, 2.22, -3.25);
  const z5HouseR = buildMiniHouse("#7dd3fc", "#334155", 0.72);
  z5HouseR.position.set(1.25, 2.22, -3.25);
  const z5Car = buildWoodenPropCar("#eab308", 0.62);
  z5Car.rotation.y = Math.PI / 2;
  z5Car.position.set(-0.15, 2.22, -2.85);
  const z5Tree = buildFeatheredTree(0.75);
  z5Tree.position.set(0.65, 2.22, -3.45);
  z5.add(z5HouseL, z5HouseR, z5Car, z5Tree);
  const z5Cloud = addSoftPuffCloud(z5, -2.2, 2.85, -16.0, 0.80);
  z5.add(z5Cloud);
  addPillBadge(z5, "pill_z5", 0.0, 3.62, -2.60, 1.48, 0.40, "#34d399", "SUBURB ABOVE", "FACTORY BELOW");
  root.add(z5);

  // =========================================================================
  // ZONE 6 (X = 600): Elevated-to-Street "FAKE RESIDENTS ON BREAK" Scale Gag
  // =========================================================================
  const z6 = new THREE.Group();
  z6.position.x = ZONE_X.Z6_GIANT_NEIGHBORS;
  const z6Clouds = buildOpenRoofDeck(z6);
  const z6H1 = buildMiniHouse("#fda4af", "#0f766e", 0.94);
  z6H1.position.set(-1.42, 0, -3.40);
  const z6H2 = buildMiniHouse("#fef08a", "#b91c1c", 0.94);
  z6H2.position.set(1.42, 0, -3.40);
  const z6Tree = buildFeatheredTree(0.85);
  z6Tree.position.set(-1.35, 0, -4.85);
  z6.add(z6H1, z6H2, z6Tree);
  addPillBadge(z6, "pill_z6", 0.0, 2.85, -2.80, 1.40, 0.32, "#ef4444", "FAKE RESIDENTS ON BREAK");
  root.add(z6);

  // =========================================================================
  // ZONE 7 (X = 720): Corner Sign on Curb + No Duplicate Badge + Wide Workers
  // =========================================================================
  const z7 = new THREE.Group();
  z7.position.x = ZONE_X.Z7_SYNTHETIC_ST;
  const z7Clouds = buildOpenRoofDeck(z7, 2.35);
  // Blue wooden car moved well down-street (z = -5.20), sign post moved onto RIGHT CURB (+1.45, -2.55)
  const z7CarR = buildWoodenPropCar("#7dd3fc", 0.85);
  z7CarR.position.set(1.05, 0, -5.20);
  const z7CarL = buildWoodenPropCar("#eab308", 0.85);
  z7CarL.position.set(-1.25, 0, -6.10);
  const z7House = buildMiniHouse("#bbf7d0", "#7c2d12", 0.92);
  z7House.position.set(-1.45, 0, -3.55);
  const z7Post = new THREE.Group();
  z7Post.position.set(1.26, 0, -2.55);
  z7Post.add(mkBox(0.08, 1.72, 0.08, burlapMat, 0, 0.86, 0));
  const bladeTexA = ctex("blade_synth_v2", 384, 84, (g) => {
    g.fillStyle = "#065f46"; g.fillRect(0, 0, 384, 84);
    g.strokeStyle = "#f8fafc"; g.lineWidth = 6; g.strokeRect(4, 4, 376, 76);
    g.fillStyle = "#ffffff"; g.font = "900 36px Arial Black, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("SYNTHETIC ST", 192, 43);
  });
  const bladeTexB = ctex("blade_burlap_v2", 384, 84, (g) => {
    g.fillStyle = "#065f46"; g.fillRect(0, 0, 384, 84);
    g.strokeStyle = "#f8fafc"; g.lineWidth = 6; g.strokeRect(4, 4, 376, 76);
    g.fillStyle = "#facc15"; g.font = "900 34px Arial Black, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("BURLAP BLVD", 192, 43);
  });
  const bA = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.23), unlit(bladeTexA, true));
  bA.position.set(-0.20, 2.08, 0.07);
  bA.layers.set(NOINK);
  const bB = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.23), unlit(bladeTexB, true));
  bB.position.set(-0.20, 1.81, 0.07);
  bB.layers.set(NOINK);
  z7Post.add(bA, bB);
  z7.add(z7CarR, z7CarL, z7House, z7Post);
  addPillBadge(z7, "pill_z7", 0.0, 2.95, -2.75, 1.46, 0.32, "#34d399", "REAL ROOFTOP STREET NAMES");
  root.add(z7);

  // =========================================================================
  // ZONE 8 (X = 840): 3-Band Sunset Rooftop Edge + Seated Cockpit Scout Plane
  // =========================================================================
  const z8 = new THREE.Group();
  z8.position.x = ZONE_X.Z8_SECRET_FINALE;
  const z8Clouds = buildOpenRoofDeck(z8, -2.35);
  const z8House = buildMiniHouse("#fef08a", "#dc2626", 0.90);
  z8House.position.set(-1.35, 0, -3.20);
  const z8Car = buildWoodenPropCar("#38bdf8", 0.84);
  z8Car.position.set(1.28, 0, -4.45);
  z8.add(z8House, z8Car);
  // Sleek Silver Propeller Scout Plane flying at middle sky height (y = 2.02), no shadow cast onto foreground road!
  const z8ScoutPlane = buildSilverPlane(1.85, true);
  z8ScoutPlane.traverse((obj) => { obj.castShadow = false; });
  z8ScoutPlane.position.set(-1.35, 2.02, -4.65);
  z8.add(z8ScoutPlane);
  addPillBadge(z8, "pill_z8", 0.0, 3.48, -2.70, 1.42, 0.32, "#facc15", "30,000 KEPT THE SECRET");
  root.add(z8);

  return {
    root,
    initAssets: async () => {},
    update: (shotId: number, f: number) => {
      if (shotId === 1) {
        const s1 = SHOTS[0];
        z1Clouds.position.x = (f - s1.a) * 0.015;
      }

      if (shotId === 2) {
        const s2 = SHOTS[1];
        const u2 = clamp01((f - s2.a) / Math.max(1, s2.b - s2.a));
        z2PlaneFront.position.z = -5.4 + u2 * 0.65;
        z2PlaneRear.position.z = -8.6 + u2 * 0.65;
      }

      if (shotId === 3) {
        const s3 = SHOTS[2];
        const flipU = smooth(clamp01((f - s3.a - 10) / 40));
        z3FlipPivot.rotation.x = -(1 - flipU) * (Math.PI / 2);
        z3Clouds.position.x = (f - s3.a) * 0.014;
      }

      if (shotId === 4) {
        const s4 = SHOTS[3];
        z4Tree.rotation.z = Math.sin((f - s4.a) * 0.14) * 0.08;
        z4Hydrant.scale.y = f > s4.a + 50 ? 1 + 0.07 * Math.sin((f - s4.a) * 0.45) : 1.0;
        z4Clouds.position.x = (f - s4.a) * 0.014;
      }

      if (shotId === 5) {
        const s5 = SHOTS[4];
        const u5 = clamp01((f - s5.a) / Math.max(1, s5.b - s5.a));
        z5Plane.position.x = -0.85 + u5 * 1.70;
        z5Cloud.position.x = -2.2 + u5 * 0.8;
      }

      if (shotId === 6) {
        const s6 = SHOTS[5];
        z6Clouds.position.x = (f - s6.a) * 0.014;
      }

      if (shotId === 7) {
        const s7 = SHOTS[6];
        z7Clouds.position.x = (f - s7.a) * 0.014;
      }

      if (shotId === 8) {
        const s8 = SHOTS[7];
        const u8 = clamp01((f - s8.a) / Math.max(1, s8.b - s8.a));
        z8ScoutPlane.position.x = -1.35 + u8 * 2.70;
        z8ScoutPlane.position.y = 2.02 + Math.sin(u8 * Math.PI * 2) * 0.05;
        z8Clouds.position.x = (f - s8.a) * 0.014;
      }
    },
  };
}
