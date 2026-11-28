// 8 Spaced Open-Horizon 3D Diorama Zones (120m apart on X: 0..840) — Sweden Dagen H v2 (src/world.ts)
import * as THREE from "three";
import { twoTone } from "engine/look/shade";
import { NOINK } from "engine/look/ink";
import { planksHD, beamHD, brick, stoneHD, ctex, rep } from "engine/look/paint";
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

// Sleek Compact Kingfisher-v3-style rounded pill badge (~30% shorter vertically!)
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
    const rad = Math.min(34, H * 0.34);
    g.beginPath();
    g.roundRect(10, 10, 620, H - 20, rad);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (line2) {
      g.font = "900 38px Arial Black, sans-serif";
      g.fillText(line1, 320, H * 0.33);
      g.fillStyle = borderHex;
      g.font = "900 34px Arial Black, sans-serif";
      g.fillText(line2, 320, H * 0.69);
    } else {
      g.font = "900 40px Arial Black, sans-serif";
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

  const asphaltMat = twoTone(new THREE.MeshLambertMaterial({ color: "#334155" }));
  const sidewalkMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("sweWalkV2", ["#cbd5e1", "#b8c4d4", "#d8e0ea", "#94a3b8"]), 6, 12) }));
  const woodMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(planksHD(), 4, 4), color: "#b67e4d" }));
  const walnutMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 2, 2), color: "#5c3520" }));
  const brickMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(brick(), 3, 2), color: "#b85c4a" }));
  const ochreMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e9b872" }));
  const sageMat = twoTone(new THREE.MeshLambertMaterial({ color: "#9bbfa8" }));
  const slateMat = twoTone(new THREE.MeshLambertMaterial({ color: "#64748b" }));
  const pineMat = twoTone(new THREE.MeshLambertMaterial({ color: "#15803d" }));
  const ironMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1e293b" }));
  const rubberMat = twoTone(new THREE.MeshLambertMaterial({ color: "#111827" }));
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.34, fog: false });
  const headlightMat = new THREE.MeshBasicMaterial({ color: "#fef08a", fog: false });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: "#ef4444", fog: false });
  const redMat = twoTone(new THREE.MeshLambertMaterial({ color: "#dc2626" }));
  const goldMat = twoTone(new THREE.MeshLambertMaterial({ color: "#facc15" }));
  const whiteMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f8fafc" }));
  const bagMat = twoTone(new THREE.MeshLambertMaterial({ color: "#18181b" }));
  const cloudMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f8fafc" }));

  // Upgraded Wheeled 1960s Boxy European Sedan with OPAQUE hood/doors (covers driver waist-down!) + headlights + solid roof
  const buildSedan = (hex: string, waistUpCabin = false, facingCamera = false): THREE.Group => {
    const cg = new THREE.Group();
    const bodyMat = twoTone(new THREE.MeshLambertMaterial({ color: hex }));
    // Solid opaque lower body & hood (height up to y = 0.68 hides lower legs cleanly!)
    cg.add(mkBox(0.96, 0.50, 1.96, bodyMat, 0, 0.40, 0));
    // Chrome bumpers
    cg.add(mkBox(1.00, 0.10, 0.08, sidewalkMat, 0, 0.24, 1.00));
    cg.add(mkBox(1.00, 0.10, 0.08, sidewalkMat, 0, 0.24, -1.00));
    // Bright headlights on facing end, red taillights on trailing end
    const hz = facingCamera ? 0.99 : -0.99;
    const tz = -hz;
    for (const lx of [-0.34, 0.34]) {
      const hl = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), headlightMat);
      hl.position.set(lx, 0.42, hz + (facingCamera ? 0.01 : -0.01));
      if (!facingCamera) hl.rotation.y = Math.PI;
      hl.layers.set(NOINK);
      cg.add(hl);
      const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.08), tailLightMat);
      tl.position.set(lx, 0.44, tz + (facingCamera ? -0.01 : 0.01));
      if (facingCamera) tl.rotation.y = Math.PI;
      tl.layers.set(NOINK);
      cg.add(tl);
    }
    if (waistUpCabin) {
      // Opaque dashboard/door skirt up to y = 0.72 + sleek roof pillars + solid roof cap (no dangling leg cube!)
      cg.add(mkBox(0.92, 0.22, 1.02, bodyMat, 0, 0.62, -0.05));
      for (const [px, pz] of [[-0.41, 0.42], [0.41, 0.42], [-0.41, -0.52], [0.41, -0.52]]) {
        cg.add(mkBox(0.05, 0.40, 0.05, ironMat, px, 0.92, pz));
      }
      cg.add(mkBox(0.88, 0.06, 1.04, bodyMat, 0, 1.12, -0.05));
      const ws = mkBox(0.76, 0.34, 0.03, glassMat, 0, 0.90, 0.44, false, false);
      ws.layers.set(NOINK);
      cg.add(ws);
    } else {
      // Solid opaque cabin with crisp sky-tinted side/front windows
      cg.add(mkBox(0.86, 0.42, 1.06, bodyMat, 0, 0.86, -0.05));
      cg.add(mkBox(0.76, 0.26, 1.08, ironMat, 0, 0.88, -0.05));
    }
    // 4 Protruding Dark Rubber Tires + Hubcaps seated flush at y = 0.0
    for (const [tx, tz] of [[-0.47, 0.62], [0.47, 0.62], [-0.47, -0.62], [0.47, -0.62]]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 14), rubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(tx, 0.19, tz);
      cg.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.15, 10), sidewalkMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(tx, 0.19, tz);
      cg.add(hub);
    }
    return cg;
  };

  // Helper: 1960s Street Keep-Right Sign
  const buildKeepRightSign = (withBag = false) => {
    const sg = new THREE.Group();
    sg.add(mkBox(0.07, 1.65, 0.07, ironMat, 0, 0.825, 0));
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 0.54),
      unlit(ctex("sign_keep_right_v2", 256, 256, (g) => {
        g.fillStyle = "#0284c7"; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#ffffff"; g.lineWidth = 10; g.stroke();
        g.fillStyle = "#ffffff";
        g.beginPath(); g.moveTo(85, 165); g.lineTo(155, 95); g.lineTo(130, 82); g.lineTo(175, 75); g.lineTo(168, 120); g.lineTo(155, 105); g.lineTo(95, 175); g.closePath(); g.fill();
      }), true)
    );
    face.position.set(0, 1.55, 0.05);
    face.layers.set(NOINK);
    sg.add(face);
    let bag: THREE.Mesh | null = null;
    if (withBag) {
      bag = mkBox(0.60, 0.62, 0.18, bagMat, 0, 1.55, 0.04);
      sg.add(bag);
    }
    return { sg, bag };
  };

  // Helper: Real Analog Street Clock on Iron Arch
  const buildClockArch = (label: string, key: string) => {
    const ag = new THREE.Group();
    ag.add(mkBox(0.10, 2.8, 0.10, ironMat, -1.35, 1.4, 0));
    ag.add(mkBox(0.10, 2.8, 0.10, ironMat, 1.35, 1.4, 0));
    ag.add(mkBox(2.85, 0.12, 0.12, ironMat, 0, 2.75, 0));
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.38, 22),
      unlit(ctex(key, 256, 256, (g) => {
        g.fillStyle = "#f8fafc"; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#1e293b"; g.lineWidth = 14; g.stroke();
        // Clock tick marks
        g.fillStyle = "#1e293b";
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI) / 6;
          g.beginPath(); g.arc(128 + Math.cos(ang) * 96, 128 + Math.sin(ang) * 96, 5, 0, Math.PI * 2); g.fill();
        }
        // Analog hands (pointing to 4:50 or 5:00)
        g.strokeStyle = "#1e293b"; g.lineWidth = 10; g.lineCap = "round";
        g.beginPath(); g.moveTo(128, 128); g.lineTo(156, 178); g.stroke(); // ~5 hr
        g.strokeStyle = "#dc2626"; g.lineWidth = 7;
        g.beginPath();
        g.moveTo(128, 128);
        if (label === "4:50") g.lineTo(66, 86);
        else g.lineTo(128, 42);
        g.stroke();
        g.fillStyle = "#1e293b"; g.beginPath(); g.arc(128, 128, 10, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#dc2626"; g.font = "900 34px Arial Black, sans-serif"; g.textAlign = "center";
        g.fillText(label, 128, 212);
      }))
    );
    face.position.set(0, 2.75, 0.09);
    face.layers.set(NOINK);
    ag.add(face);
    return ag;
  };

  // Helper: Open-Horizon Stockholm Avenue (ZERO dead-end blocking wall in center!)
  const buildAvenueBase = (g: THREE.Group) => {
    // Road extends cleanly out to z = -48 toward open sky
    g.add(mkBox(24, 0.4, 56, asphaltMat, 0, -0.2, -20.0, false, true));
    // Raised Left & Right Sidewalks (strictly outside x = ±1.15!)
    g.add(mkBox(5.5, 0.44, 56, sidewalkMat, -3.9, -0.18, -20.0, false, true));
    g.add(mkBox(5.5, 0.44, 56, sidewalkMat, 3.9, -0.18, -20.0, false, true));
    // Flanking Stockholm gabled facades strictly along outer edges (x <= -3.4 and x >= +3.4)
    g.add(mkBox(3.4, 6.2, 4.2, ochreMat, -3.4, 3.1, -7.8));
    g.add(mkBox(3.4, 7.0, 4.2, brickMat, 3.4, 3.5, -8.2));
    g.add(mkBox(3.4, 5.4, 4.2, sageMat, -3.6, 2.7, -14.5));
    g.add(mkBox(3.4, 6.0, 4.2, ochreMat, 3.6, 3.0, -14.8));
    // Distant low skyline silhouettes off on flanks (open center horizon!)
    g.add(mkBox(4.0, 3.5, 2.0, slateMat, -3.8, 1.75, -34.0, false, false));
    g.add(mkBox(4.0, 4.2, 2.0, slateMat, 3.8, 2.10, -35.0, false, false));
    // Dashed road stripes extending toward distant horizon
    for (let dz = -30; dz <= 2; dz += 1.6) {
      g.add(mkBox(0.08, 0.02, 0.72, whiteMat, 0, 0.01, dz, false, true));
    }
  };

  // =========================================================================
  // ZONE 1 (X = 0): Open-Horizon Stockholm Avenue + Analog 4:50 Clock Arch
  // =========================================================================
  const z1 = new THREE.Group();
  z1.position.x = ZONE_X.Z1_AVENUE;
  buildAvenueBase(z1);
  const z1CarA = buildSedan("#f5efe0", false, true);
  z1CarA.position.set(-0.60, 0, -4.4);
  const z1CarB = buildSedan("#0f766e", false, true);
  z1CarB.position.set(-0.60, 0, -7.6);
  z1.add(z1CarA, z1CarB);
  // Real Analog Street Clock Arch + Glowing Streetlamp Lantern
  const z1Arch = buildClockArch("4:50", "z1_analog_clock");
  z1Arch.position.set(0, 0, -7.8);
  z1.add(z1Arch);
  z1.add(mkBox(0.10, 2.7, 0.10, ironMat, -1.25, 1.35, -3.4));
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), goldMat);
  lantern.position.set(-1.25, 2.78, -3.4);
  z1.add(lantern);
  const z1Clouds = new THREE.Group();
  z1Clouds.add(mkBox(2.4, 0.55, 0.4, cloudMat, -1.6, 5.2, -24.0, false, false));
  z1Clouds.add(mkBox(2.8, 0.55, 0.4, cloudMat, 1.8, 5.8, -26.0, false, false));
  z1.add(z1Clouds);
  addPillBadge(z1, "pill_z1", 0.0, 2.95, -2.55, 1.24, 0.38, "#38bdf8", "SWEDEN, 1967", "SWITCH LANES");
  root.add(z1);

  // =========================================================================
  // ZONE 2 (X = 120): Blind-Pass Highway Cutaway (cInf = 0, Seated Waist-Up Driver)
  // =========================================================================
  const z2 = new THREE.Group();
  z2.position.x = ZONE_X.Z2_HIGHWAY;
  z2.add(mkBox(22, 0.4, 48, asphaltMat, 0, -0.2, -16.0, false, true));
  z2.add(mkBox(10, 0.42, 48, sageMat, -6.2, -0.19, -16.0, false, true));
  z2.add(mkBox(10, 0.42, 48, sageMat, 6.2, -0.19, -16.0, false, true));
  const z2Stripes = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    z2Stripes.add(mkBox(0.10, 0.02, 0.85, whiteMat, 0, 0.01, -20.0 + i * 2.0, false, true));
  }
  z2.add(z2Stripes);
  const z2Pines = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    for (const px of [-2.2, 2.2]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 7), pineMat);
      cone.position.set(px, 0.9, -16.0 + i * 2.4);
      z2Pines.add(cone);
    }
  }
  z2.add(z2Pines);
  // Hero Cream Sedan with OPAQUE body/hood hiding driver legs + waist-up windshield cabin!
  const z2HeroCar = buildSedan("#f5efe0", true, false);
  z2HeroCar.position.set(-0.62, 0, -2.80);
  z2.add(z2HeroCar);
  // Tall green box truck ahead in LEFT lane
  const z2Truck = new THREE.Group();
  z2Truck.position.set(-0.62, 0, -5.50);
  z2Truck.add(mkBox(1.18, 1.65, 2.2, pineMat, 0, 1.05, 0));
  z2Truck.add(mkBox(1.05, 0.72, 0.75, ochreMat, 0, 0.60, 1.42));
  z2.add(z2Truck);
  // Animated Red Dashed Sightline Arrows peeking out from LHD driver toward oncoming lane & box truck
  const z2SightDashes = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const sx = -0.35 + Math.sin(t * Math.PI) * 0.24 - t * 0.14;
    z2SightDashes.add(mkBox(0.11, 0.09, 0.34, redMat, sx, 1.24, -2.90 - i * 0.44));
  }
  z2.add(z2SightDashes);
  // Red oncoming car FACING TOWARD CAMERA with bright headlights in right lane (+0.64)
  const z2Oncoming = buildSedan("#b91c1c", false, true);
  z2Oncoming.position.set(0.64, 0, -11.5);
  z2.add(z2Oncoming);
  addPillBadge(z2, "pill_z2", 0.0, 2.75, -2.65, 1.32, 0.38, "#ef4444", "90% LEFT-HAND CARS", "BLIND PASS");
  root.add(z2);

  // =========================================================================
  // ZONE 3 (X = 240): Referendum Hall + Unclipped 83% NO + Blank->APPROVED Slam
  // =========================================================================
  const z3 = new THREE.Group();
  z3.position.x = ZONE_X.Z3_HALL;
  z3.add(mkBox(16, 0.3, 12, woodMat, 0, -0.15, -3.0, false, true));
  z3.add(mkBox(8.5, 4.6, 0.3, walnutMat, 0, 2.3, -4.2));
  // Wall chart positioned inset so 83% NO NEVER clips off left edge!
  const z3Chart = new THREE.Mesh(
    new THREE.PlaneGeometry(1.30, 0.85),
    unlit(ctex("z3_chart_v2", 384, 250, (g) => {
      g.fillStyle = "#fef9ec"; g.fillRect(0, 0, 384, 250);
      g.strokeStyle = "#1e293b"; g.lineWidth = 10; g.strokeRect(5, 5, 374, 240);
      g.fillStyle = "#dc2626"; g.fillRect(40, 40, 270, 66);
      g.fillStyle = "#ffffff"; g.font = "900 34px Arial Black, sans-serif"; g.textAlign = "left";
      g.fillText("83% NO", 56, 84);
      g.fillStyle = "#16a34a"; g.fillRect(40, 138, 56, 54);
      g.fillStyle = "#1e293b"; g.fillText("17% YES", 108, 176);
    }))
  );
  z3Chart.position.set(-0.32, 2.15, -3.95);
  z3Chart.layers.set(NOINK);
  z3.add(z3Chart);
  // Ballot box + playful popping red NO ballots
  z3.add(mkBox(0.65, 0.92, 0.55, woodMat, -0.78, 0.46, -2.85));
  const z3Ballots = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const slip = mkBox(0.20, 0.28, 0.04, redMat, -0.90 + i * 0.09, 1.05, -2.85);
    slip.rotation.z = -0.35 + i * 0.22;
    z3Ballots.add(slip);
  }
  z3.add(z3Ballots);
  // Government desk + Blank Sheet that flips to APPROVED only when stamp slams down!
  z3.add(mkBox(1.45, 0.84, 0.72, walnutMat, 0.62, 0.42, -2.65));
  const z3DocBlank = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.44),
    unlit(ctex("z3_blank_v2", 256, 180, (g) => {
      g.fillStyle = "#f8fafc"; g.fillRect(0, 0, 256, 180);
      g.strokeStyle = "#cbd5e1"; g.lineWidth = 6;
      for (const y of [45, 78, 111]) { g.beginPath(); g.moveTo(32, y); g.lineTo(224, y); g.stroke(); }
    }))
  );
  z3DocBlank.rotation.x = -Math.PI / 2 + 0.42;
  z3DocBlank.position.set(0.45, 0.94, -2.55);
  z3DocBlank.layers.set(NOINK);
  const z3DocApproved = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.48),
    unlit(ctex("z3_approved_v2", 256, 180, (g) => {
      g.fillStyle = "#f8fafc"; g.fillRect(0, 0, 256, 180);
      g.strokeStyle = "#dc2626"; g.lineWidth = 10; g.strokeRect(18, 36, 220, 108);
      g.fillStyle = "#dc2626"; g.font = "900 34px Arial Black, sans-serif"; g.textAlign = "center";
      g.fillText("APPROVED", 128, 102);
    }))
  );
  z3DocApproved.rotation.x = -Math.PI / 2 + 0.42;
  z3DocApproved.position.set(0.45, 0.945, -2.55);
  z3DocApproved.layers.set(NOINK);
  z3DocApproved.visible = false;
  z3.add(z3DocBlank, z3DocApproved);
  addPillBadge(z3, "pill_z3", 0.02, 2.82, -2.55, 1.18, 0.30, "#ef4444", "83% VOTED NO");
  root.add(z3);

  // =========================================================================
  // ZONE 4 (X = 360): Checkered Kitchen Radio + Milk Bottle -> Covered Signs
  // =========================================================================
  const z4 = new THREE.Group();
  z4.position.x = ZONE_X.Z4_PREP;
  // Left Kitchen Half (-2.35): Checkered tablecloth counter + recognizable vintage radio!
  z4.add(mkBox(4.8, 0.3, 6.0, woodMat, -2.35, -0.15, -3.0, false, true));
  z4.add(mkBox(4.4, 4.4, 0.3, ochreMat, -2.35, 2.2, -4.0));
  z4.add(mkBox(1.10, 0.82, 0.70, walnutMat, -2.72, 0.41, -2.75));
  const checkCloth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, 0.74),
    unlit(ctex("z4_check", 128, 128, (g) => {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? "#f8fafc" : "#38bdf8";
        g.fillRect(x * 16, y * 16, 16, 16);
      }
    }))
  );
  checkCloth.rotation.x = -Math.PI / 2;
  checkCloth.position.set(-2.72, 0.83, -2.75);
  checkCloth.layers.set(NOINK);
  z4.add(checkCloth);
  // Vintage 1960s Radio with speaker grille, knobs & whip antenna
  const z4Radio = new THREE.Group();
  z4Radio.position.set(-2.65, 1.00, -2.65);
  const radFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.36, 0.24),
    unlit(ctex("z4_radio_tex", 256, 176, (g) => {
      g.fillStyle = "#b45309"; g.fillRect(0, 0, 256, 176);
      g.fillStyle = "#fef3c7"; g.fillRect(18, 22, 145, 132);
      g.strokeStyle = "#78350f"; g.lineWidth = 5;
      for (let yy = 36; yy < 146; yy += 18) { g.beginPath(); g.moveTo(26, yy); g.lineTo(155, yy); g.stroke(); }
      g.fillStyle = "#facc15";
      g.beginPath(); g.arc(204, 62, 16, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(204, 118, 16, 0, Math.PI * 2); g.fill();
    }))
  );
  z4Radio.add(radFace);
  z4Radio.add(mkBox(0.02, 0.35, 0.02, sidewalkMat, 0.18, 0.34, 0));
  z4.add(z4Radio);
  addPillBadge(z4, "pill_z4L", -2.30, 2.70, -2.55, 1.24, 0.30, "#facc15", "KEEP RIGHT BLITZ");
  // Right Street Corner Half (+2.20): Signs draped by worker
  z4.add(mkBox(4.8, 0.3, 6.0, sidewalkMat, 2.20, -0.15, -3.0, false, true));
  z4.add(mkBox(4.4, 4.4, 0.3, brickMat, 2.20, 2.2, -4.4));
  const z4SignObjs: { sg: THREE.Group; bag: THREE.Mesh | null }[] = [];
  for (const sx of [1.55, 2.25, 2.95]) {
    const sObj = buildKeepRightSign(true);
    sObj.sg.position.set(sx, 0, -3.25);
    z4.add(sObj.sg);
    z4SignObjs.push(sObj);
  }
  addPillBadge(z4, "pill_z4R", 2.20, 2.70, -2.55, 1.32, 0.30, "#38bdf8", "350,000 COVERED SIGNS");
  root.add(z4);

  // =========================================================================
  // ZONE 5 (X = 480): Open-Horizon 4:50 AM Dawn Freeze + Loudspeaker Waves
  // =========================================================================
  const z5 = new THREE.Group();
  z5.position.x = ZONE_X.Z5_DAWN;
  buildAvenueBase(z5);
  z5.add(mkBox(0.10, 2.6, 0.10, ironMat, -1.05, 1.3, -3.2));
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 14), goldMat);
  horn.rotation.z = -Math.PI / 2.2;
  horn.position.set(-0.88, 2.15, -3.15);
  z5.add(horn);
  const z5CarA = buildSedan("#f5efe0", true, true);
  z5CarA.position.set(0.28, 0, -2.85);
  const z5CarB = buildSedan("#d97706", false, true);
  z5CarB.position.set(0.28, 0, -5.75);
  z5.add(z5CarA, z5CarB);
  addPillBadge(z5, "pill_z5", 0.0, 2.85, -2.60, 1.24, 0.30, "#f97316", "4:50 AM: FULL STOP");
  root.add(z5);

  // =========================================================================
  // ZONE 6 (X = 600): Sidewalk Worker Safe Offset + 5:00 Clock + Lane Crossover
  // =========================================================================
  const z6 = new THREE.Group();
  z6.position.x = ZONE_X.Z6_CROSS;
  buildAvenueBase(z6);
  const z6Arch = buildClockArch("5:00", "z6_analog_clock");
  z6Arch.position.set(0, 0, -7.2);
  z6.add(z6Arch);
  // Curb sign on right (+1.58, -2.55), worker slightly inward on sidewalk (+1.24, -3.25) -> ZERO sign/face overlap!
  const z6SignObj = buildKeepRightSign(true);
  z6SignObj.sg.position.set(1.58, 0, -2.55);
  z6.add(z6SignObj.sg);
  const z6CarA = buildSedan("#f5efe0", false, true);
  z6CarA.position.set(-0.58, 0, -3.50);
  const z6CarB = buildSedan("#0f766e", false, true);
  z6CarB.position.set(-0.58, 0, -6.30);
  const z6CarC = buildSedan("#b91c1c", false, true);
  z6CarC.position.set(-0.58, 0, -9.10);
  z6.add(z6CarA, z6CarB, z6CarC);
  addPillBadge(z6, "pill_z6", 0.15, 3.00, -2.85, 1.28, 0.30, "#34d399", "5:00 AM: ROLL RIGHT");
  root.add(z6);

  // =========================================================================
  // ZONE 7 (X = 720): Left Sidewalk Brick Corner + Calm Right-Lane Sedans
  // =========================================================================
  const z7 = new THREE.Group();
  z7.position.x = ZONE_X.Z7_PEEK;
  buildAvenueBase(z7);
  // Brick building corner strictly on LEFT sidewalk (pedestrians stand off asphalt road!)
  z7.add(mkBox(1.20, 3.8, 0.90, brickMat, -2.35, 1.9, -2.85));
  const z7CarA = buildSedan("#0f766e", false, true);
  z7CarA.position.set(0.55, 0, -5.2);
  const z7CarB = buildSedan("#f5efe0", false, true);
  z7CarB.position.set(0.55, 0, -8.5);
  z7.add(z7CarA, z7CarB);
  addPillBadge(z7, "pill_z7", 0.0, 2.65, -2.65, 1.12, 0.30, "#38bdf8", "ZERO CHAOS?!");
  root.add(z7);

  // =========================================================================
  // ZONE 8 (X = 840): Open Sunlit Boulevard + 15 KM/H Above Captions + Sidewalk Ped
  // =========================================================================
  const z8 = new THREE.Group();
  z8.position.x = ZONE_X.Z8_FINALE;
  buildAvenueBase(z8);
  const z8Sign = buildKeepRightSign(false);
  z8Sign.sg.position.set(-1.30, 0, -4.80);
  z8.add(z8Sign.sg);
  // Hero slow-crawling sedan in left-center lane with opaque doors/hood (waist-up seated driver!)
  const z8HeroCar = buildSedan("#f5efe0", true, true);
  z8HeroCar.position.set(-0.35, 0, -3.20);
  const z8SecondCar = buildSedan("#0f766e", false, true);
  z8SecondCar.position.set(-0.35, 0, -6.50);
  z8.add(z8HeroCar, z8SecondCar);
  // 15 KM/H sleek indicator placed high/right cleanly ABOVE lower-center captions & clear of ped!
  addPillBadge(z8, "z8_speed_pill", 0.50, 2.04, -2.85, 0.88, 0.28, "#facc15", "MAX: 15 KM/H");
  addPillBadge(z8, "pill_z8", 0.10, 2.85, -2.95, 1.24, 0.30, "#34d399", "0 FATAL CRASHES");
  root.add(z8);

  return {
    root,
    initAssets: async () => {},
    update: (shotId: number, f: number) => {
      if (shotId === 1) {
        const s1 = SHOTS[0];
        const u1 = smooth(clamp01((f - s1.a) / 55));
        z1CarA.position.z = -6.2 + u1 * 1.8;
        z1CarB.position.z = -9.0 + u1 * 1.8;
        z1CarA.rotation.x = f > s1.a + 50 && f < s1.a + 70 ? 0.04 : 0;
        z1Clouds.position.x = (f - s1.a) * 0.018;
      }

      if (shotId === 2) {
        const s2 = SHOTS[1];
        const df = f - s2.a;
        z2Stripes.position.z = (df * 0.26) % 2.0;
        z2Pines.position.z = (df * 0.22) % 2.4;
        const passU = (df * 0.018) % 1;
        z2Oncoming.position.z = -11.5 + passU * 13.0;
      }

      if (shotId === 3) {
        const s3 = SHOTS[2];
        const popU = smooth(clamp01((f - s3.a) / 22));
        z3Ballots.position.y = -0.15 + popU * 0.20;
        const stamped = f >= s3.a + 62;
        z3DocBlank.visible = !stamped;
        z3DocApproved.visible = stamped;
      }

      if (shotId === 4) {
        const s4 = SHOTS[3];
        const pulse = 1.0 + 0.045 * Math.sin((f - s4.a) * 0.48);
        z4Radio.scale.set(pulse, pulse, 1);
        const mid = Math.round((s4.a + s4.b) / 2);
        const bagDrop = smooth(clamp01((f - mid - 10) / 26));
        if (z4SignObjs[1].bag) z4SignObjs[1].bag.position.y = 1.88 - bagDrop * 0.33;
      }

      if (shotId === 5) {
        const s5 = SHOTS[4];
        const stopU = smooth(clamp01((f - s5.a) / 48));
        z5CarA.position.z = -4.6 + stopU * 1.75;
        z5CarB.position.z = -7.5 + stopU * 1.75;
        const dip = f >= s5.a + 44 && f < s5.a + 66 ? Math.sin(((f - s5.a - 44) / 22) * Math.PI) * 0.06 : 0;
        z5CarA.rotation.x = dip;
      }

      if (shotId === 6) {
        const s6 = SHOTS[5];
        const yankU = smooth(clamp01((f - s6.a) / 30));
        if (z6SignObj.bag) {
          z6SignObj.bag.position.y = 1.55 + yankU * 0.90;
          z6SignObj.bag.visible = yankU < 0.85;
        }
        const steerU = smooth(clamp01((f - s6.a - 28) / 55));
        const rollU = smooth(clamp01((f - s6.a - 80) / 45));
        for (const [idx, c] of [z6CarA, z6CarB, z6CarC].entries()) {
          // Crosses cleanly from x = -0.58 to x = +0.42 (keeps >= 1.06m clear of sidewalk worker at +1.48!)
          c.position.x = -0.58 + steerU * 1.00;
          c.position.z = -3.5 - idx * 2.8 - rollU * 2.4;
          c.rotation.y = Math.sin(steerU * Math.PI) * -0.20;
        }
      }

      if (shotId === 7) {
        const s7 = SHOTS[6];
        const u7 = clamp01((f - s7.a) / Math.max(1, s7.b - s7.a));
        z7CarA.position.z = -7.2 + u7 * 4.8;
        z7CarB.position.z = -10.5 + u7 * 4.8;
      }

      if (shotId === 8) {
        const s8 = SHOTS[7];
        const u8 = clamp01((f - s8.a) / Math.max(1, s8.b - s8.a));
        z8HeroCar.position.z = -3.60 + u8 * 0.35;
        z8SecondCar.position.z = -7.0 + u8 * 0.45;
      }
    },
  };
}
