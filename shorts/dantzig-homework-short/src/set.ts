// Rich 3-Zone 1939 UC Berkeley Set + Act 2 Glowing Math Blueprint + Porch (src/set.ts)
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { twoTone } from "engine/look/shade";
import { NOINK } from "engine/look/ink";
import { planksHD, beamHD, brick, grassHD, stoneHD, facadeHD, roofHD, ctex, rep } from "engine/look/paint";
import { Batch, V, boxGeo, quad, lam } from "engine/kits/geometry";
import { clamp01, smooth } from "engine/core/clock";
import { SHOTS } from "./timeline";

export interface SetAssembly {
  root: THREE.Group;
  initAssets: () => Promise<void>;
  update: (shotId: number, f: number) => void;
}

const makeChalkboardTex = () =>
  ctex("dantzigChalkboard", 1024, 512, (g) => {
    // Rich slate-green chalkboard
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#1c3c30");
    grad.addColorStop(0.5, "#234a3b");
    grad.addColorStop(1, "#183328");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 512);

    // Subtle chalk dust smudge
    g.fillStyle = "rgba(255,255,255,0.045)";
    for (let i = 0; i < 18; i++) {
      g.beginPath();
      g.ellipse(140 + i * 48, 250 + ((i % 3) - 1) * 60, 70, 35, 0.2, 0, Math.PI * 2);
      g.fill();
    }

    // Header
    g.fillStyle = "rgba(245, 245, 232, 0.92)";
    g.font = "bold 28px Georgia, serif";
    g.fillText("STATISTICS 201 — OPEN PROBLEMS", 64, 54);
    g.strokeStyle = "rgba(245, 245, 232, 0.45)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(64, 68);
    g.lineTo(960, 68);
    g.stroke();

    // Problem 1 & Problem 2 crisp hand-drawn math
    g.fillStyle = "#f4f4e6";
    g.font = "bold 34px Georgia, serif";
    g.fillText("1)  ∃ C(X) :  P(θ ∈ C(X)) = 1 − α   ∀ θ", 88, 165);
    g.font = "italic 26px Georgia, serif";
    g.fillStyle = "#cde8db";
    g.fillText("      ∫ f(x | θ) dx  ⇒  student t-test invariant?", 102, 212);

    g.fillStyle = "#f4f4e6";
    g.font = "bold 34px Georgia, serif";
    g.fillText("2)  H₀ vs H₁ :  E[N | θ]  ≤  inf  E[N*]", 88, 320);
    g.font = "italic 26px Georgia, serif";
    g.fillStyle = "#cde8db";
    g.fillText("      ∑ pₙ(x₁…xₙ)  ≥  1 − β   (Sequential)", 102, 368);

    // Chalk box underline
    g.strokeStyle = "#fde68a";
    g.lineWidth = 3;
    g.strokeRect(70, 118, 884, 120);
    g.strokeRect(70, 274, 884, 120);
  });

const makeBookCoverTex = () =>
  ctex("phdThesisCover", 512, 512, (g) => {
    g.fillStyle = "#5c1b24"; // Rich crimson-burgundy leather
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#f5c542"; // Gold leaf border
    g.lineWidth = 14;
    g.strokeRect(28, 28, 456, 456);
    g.lineWidth = 4;
    g.strokeRect(46, 46, 420, 420);

    g.fillStyle = "#fde047";
    g.textAlign = "center";
    g.font = "bold 62px Georgia, serif";
    g.fillText("Ph.D.", 256, 195);
    g.font = "bold 54px Georgia, serif";
    g.fillText("THESIS", 256, 265);
    g.font = "28px Georgia, serif";
    g.fillStyle = "#fef3c7";
    g.fillText("G. B. DANTZIG", 256, 355);
    g.fillText("UC BERKELEY · 1939", 256, 398);
  });

const makeBlueprintSignTex = (label: string, bg: string, fg: string, border: string) =>
  ctex(`bp_${label}_${bg}`, 512, 160, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = border;
    g.lineWidth = 10;
    g.strokeRect(8, 8, 496, 144);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "900 72px Arial Black, sans-serif";
    g.fillText(label, 256, 82);
  });

export function buildProjectSet(): SetAssembly {
  const root = new THREE.Group();

  // Shared procedural materials (twoTone for crisp InkPass + warm/cool shadows)
  const floorOakMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(planksHD(), 6, 6), color: "#c99663" }));
  const wainscotMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 3, 2), color: "#78492a" }));
  const plasterCreamMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("wallCream", ["#f4ead8", "#eadcc5", "#f8f0e1", "#e0d0b8"]), 4, 3) }));
  const walnutMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 2, 2), color: "#57321d" }));
  const deskWoodMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(beamHD(), 2, 1), color: "#9c6334" }));
  const brassMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e0b341" }));
  const paperMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f7f3e6" }));
  const lawnMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(grassHD(), 8, 8), color: "#7ea858" }));
  const brickMat = twoTone(new THREE.MeshLambertMaterial({ map: rep(brick(), 4, 2), color: "#b65a46" }));

  const colMat = (col: string) => lam(`col_${col}`, () => ({ color: col }));
  const porchStoneMat = twoTone(new THREE.MeshLambertMaterial({ map: stoneHD("porchStone") }));
  const roofTerracottaMat = twoTone(new THREE.MeshLambertMaterial({ map: roofHD("#7f3a2e", false) }));
  const roofDarkMat = twoTone(new THREE.MeshLambertMaterial({ map: roofHD("#593222", false) }));

  // ---------------- ZONE A: 1939 UC BERKELEY LECTURE HALL (x = 0) ----------------
  const bA = new Batch();
  // Hardwood floor
  bA.add(boxGeo(V(-6, -0.25, -7), V(6, 0.0, 4), 2, false), floorOakMat);
  // Front chalkboard wall with left & right window openings (x = -3.3, x = +3.3)
  bA.add(boxGeo(V(-4.5, 0.0, -5.55), V(4.5, 1.05, -5.20), 2), wainscotMat); // lower wainscot
  bA.add(boxGeo(V(-2.4, 1.05, -5.55), V(2.4, 4.20, -5.20), 2), plasterCreamMat); // center behind board
  bA.add(boxGeo(V(-4.5, 1.05, -5.55), V(-3.8, 4.20, -5.20), 2), plasterCreamMat); // far left pier
  bA.add(boxGeo(V(3.8, 1.05, -5.55), V(4.5, 4.20, -5.20), 2), plasterCreamMat); // far right pier
  bA.add(boxGeo(V(-3.8, 3.25, -5.55), V(-2.4, 4.20, -5.20), 2), plasterCreamMat); // left header
  bA.add(boxGeo(V(2.4, 3.25, -5.55), V(3.8, 4.20, -5.20), 2), plasterCreamMat); // right header
  // Side walls (openings keep camera clear!)
  bA.add(boxGeo(V(-4.8, 0.0, -5.6), V(-4.4, 4.2, 3.0), 2), plasterCreamMat);
  bA.add(boxGeo(V(4.4, 0.0, -5.6), V(4.8, 4.2, 3.0), 2), plasterCreamMat);
  // Window mullions (left & right)
  for (const wx of [-3.1, 3.1]) {
    bA.add(boxGeo(V(wx - 0.04, 1.05, -5.42), V(wx + 0.04, 3.25, -5.34)), walnutMat);
    bA.add(boxGeo(V(wx - 0.70, 2.12, -5.42), V(wx + 0.70, 2.20, -5.34)), walnutMat);
  }
  // Chalkboard frame & tray
  bA.add(boxGeo(V(-2.12, 1.18, -5.22), V(2.12, 3.18, -5.12)), walnutMat);
  bA.add(boxGeo(V(-2.15, 1.12, -5.22), V(2.15, 1.22, -4.98)), walnutMat); // chalk tray
  // Chalk sticks & felt eraser on tray
  bA.add(boxGeo(V(-0.65, 1.22, -5.10), V(-0.45, 1.28, -5.02)), paperMat);
  bA.add(boxGeo(V(0.35, 1.22, -5.12), V(0.55, 1.29, -5.01)), colMat("#4c3a2b"));
  // Lectern (inside solids.ts bounds)
  bA.add(boxGeo(V(-1.38, 0.0, -4.30), V(-0.82, 1.02, -3.80)), deskWoodMat);
  // Tiered Student Desks (Row 1 & Row 2 matching solids.ts)
  for (const dz of [-2.30, -0.60]) {
    bA.add(boxGeo(V(-2.30, 0.68, dz - 0.22), V(2.30, 0.76, dz + 0.22)), deskWoodMat);
    for (const lx of [-2.1, -0.7, 0.7, 2.1]) {
      bA.add(boxGeo(V(lx - 0.05, 0.0, dz - 0.16), V(lx + 0.05, 0.68, dz + 0.16)), walnutMat);
    }
    // Books & notebooks on desks
    bA.add(boxGeo(V(-1.3, 0.76, dz - 0.12), V(-0.9, 0.84, dz + 0.12)), colMat("#2b4c7e"));
    bA.add(boxGeo(V(0.4, 0.76, dz - 0.10), V(0.75, 0.81, dz + 0.14)), paperMat);
    bA.add(boxGeo(V(1.2, 0.76, dz - 0.12), V(1.55, 0.85, dz + 0.10)), colMat("#8a2b2b"));
  }
  bA.build(root, true);

  // Chalkboard Slate Face (high-res painted equations)
  const boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.08, 1.88),
    twoTone(new THREE.MeshLambertMaterial({ map: makeChalkboardTex() }))
  );
  boardMesh.position.set(0, 2.18, -5.11);
  root.add(boardMesh);

  // Brass Wall Clock (animated minute hand!)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(1.28, 3.32, -5.14); // v2: fully inside right/top margin
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 24), paperMat);
  clockFace.rotation.x = Math.PI / 2;
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 10, 24), brassMat);
  const clockHand = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.02), colMat("#18141e"));
  clockHand.geometry.translate(0, 0.08, 0.03);
  clockGroup.add(clockFace, clockRim, clockHand);
  root.add(clockGroup);

  // Diagonal Volumetric Sunbeams through Lecture Hall Windows (NOINK additive)
  const sunbeams = new THREE.Group();
  for (const bx of [-2.85, 2.85]) {
    const beamM = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 4.2),
      new THREE.MeshBasicMaterial({
        color: "#fff2cc",
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beamM.position.set(bx * 0.82, 2.1, -3.9);
    beamM.rotation.z = -0.35;
    beamM.rotation.y = 0.2;
    beamM.layers.set(NOINK);
    sunbeams.add(beamM);
  }
  root.add(sunbeams);

  // ---------------- ACT 2: GLOWING 3D MATH BLUEPRINT CUTAWAY (x = 0, Shot 6) ----------------
  const blueprintGroup = new THREE.Group();
  blueprintGroup.visible = false;
  const cyanGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.55, 2.2), toneMapped: false });
  const goldGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.55, 0.35), toneMapped: false });

  // Floating 3D probability bell curve ribbon in Z depth
  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 - 1;
    const x = u * 1.45;
    const y = 2.05 + Math.exp(-u * u * 3.8) * 0.95;
    curvePts.push(new THREE.Vector3(x, y, -3.75));
  }
  const curveGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 40, 0.028, 8, false);
  const curveMesh = new THREE.Mesh(curveGeo, cyanGlow);
  curveMesh.layers.set(NOINK);
  blueprintGroup.add(curveMesh);

  // Glowing golden vector arrows & baseline
  const baseLine = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.03, 0.03), goldGlow);
  baseLine.position.set(0, 2.02, -3.75);
  baseLine.layers.set(NOINK);
  blueprintGroup.add(baseLine);

  const unsolvedBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 0.38),
    new THREE.MeshBasicMaterial({ map: makeBlueprintSignTex("UNSOLVED", "#991b1b", "#fef2f2", "#f87171"), toneMapped: false })
  );
  unsolvedBadge.position.set(0, 2.58, -3.55);
  unsolvedBadge.scale.setScalar(0.62);
  unsolvedBadge.layers.set(NOINK);
  blueprintGroup.add(unsolvedBadge);

  const solvedBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 0.38),
    new THREE.MeshBasicMaterial({ map: makeBlueprintSignTex("PROVED!", "#166534", "#f0fdf4", "#4ade80"), toneMapped: false })
  );
  solvedBadge.position.set(0, 2.54, -3.50);
  solvedBadge.scale.setScalar(0.62);
  solvedBadge.layers.set(NOINK);
  solvedBadge.visible = false;
  blueprintGroup.add(solvedBadge);
  root.add(blueprintGroup);

  // ---------------- ZONE B: NEYMAN'S OFFICE & PAPER TOWER (x = +20) ----------------
  const bB = new Batch();
  bB.add(boxGeo(V(15.5, -0.25, -5.0), V(24.5, 0.0, 4.0), 2, false), floorOakMat);
  bB.add(boxGeo(V(15.5, 0.0, -4.55), V(24.5, 4.2, -4.20), 2), plasterCreamMat);
  bB.add(boxGeo(V(15.5, 0.0, -4.55), V(24.5, 1.1, -4.18), 2), wainscotMat);
  // Tall bookshelves flanking office desk
  for (const bx of [17.3, 22.7]) {
    bB.add(boxGeo(V(bx - 0.85, 0.0, -4.18), V(bx + 0.85, 3.1, -3.72)), walnutMat);
    for (let sy = 0.65; sy <= 2.65; sy += 0.65) {
      bB.add(boxGeo(V(bx - 0.72, sy, -4.08), V(bx - 0.25, sy + 0.42, -3.78)), colMat("#274c77"));
      bB.add(boxGeo(V(bx - 0.20, sy, -4.08), V(bx + 0.30, sy + 0.46, -3.78)), colMat("#7f2929"));
      bB.add(boxGeo(V(bx + 0.34, sy, -4.08), V(bx + 0.70, sy + 0.38, -3.78)), colMat("#386641"));
    }
  }
  // Professor Neyman's Desk (matches solids.ts)
  bB.add(boxGeo(V(18.95, 0.74, -2.40), V(21.05, 0.82, -1.60)), deskWoodMat);
  bB.add(boxGeo(V(19.05, 0.0, -2.35), V(19.55, 0.74, -1.65)), walnutMat);
  bB.add(boxGeo(V(20.45, 0.0, -2.35), V(20.95, 0.74, -1.65)), walnutMat);
  // Green Banker's Lamp on desk
  bB.add(boxGeo(V(19.25, 0.82, -2.10), V(19.45, 0.87, -1.90)), brassMat);
  bB.add(boxGeo(V(19.33, 0.87, -2.02), V(19.37, 1.18, -1.98)), brassMat);
  bB.add(boxGeo(V(19.20, 1.16, -2.12), V(19.50, 1.28, -1.88)), colMat("#15803d"));
  // Neat tilted stack of off-white manuscript sheets with crisp dark page lines
  for (let k = 0; k < 6; k++) {
    const yy = 0.84 + k * 0.055;
    bB.add(boxGeo(V(19.78 + (k % 2) * 0.015, yy, -2.18), V(20.20 - (k % 2) * 0.012, yy + 0.038, -1.84)), paperMat);
    bB.add(boxGeo(V(19.79, yy + 0.038, -2.17), V(20.19, yy + 0.044, -1.85), colMat("#4a4351")));
  }
  bB.build(root, true);

  // Animated extra paper stack + George's assignment pages (drops in Shot 3)
  const georgePages = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.34), paperMat);
  georgePages.position.set(19.72, 1.28, -2.0); // v2: offset left so Neyman stays unobstructed
  georgePages.castShadow = true;
  root.add(georgePages);

  // Sunday Alarm Clock on right side of desk (Shot 4)
  const alarmGroup = new THREE.Group();
  alarmGroup.position.set(20.05, 1.35, -1.00);
  const alarmBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20), brassMat);
  alarmBody.rotation.x = Math.PI / 2;
  const alarmFace = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), paperMat);
  alarmFace.position.z = 0.045;
  const bellL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), brassMat);
  bellL.position.set(-0.11, 0.13, 0);
  const bellR = bellL.clone();
  bellR.position.x = 0.11;
  const ringL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.16, 0.014), colMat("#bae6fd"));
  ringL.position.set(-0.20, 0.17, 0);
  ringL.rotation.z = -0.5;
  const ringR = ringL.clone();
  ringR.position.x = 0.20;
  ringR.rotation.z = 0.5;
  ringL.layers.set(NOINK);
  ringR.layers.set(NOINK);
  alarmGroup.add(alarmBody, alarmFace, bellL, bellR, ringL, ringR);
  root.add(alarmGroup);

  // ---------------- ZONE C: SUNDAY MORNING DOORWAY & PORCH (x = -20) ----------------
  const bC = new Batch();
  bC.add(boxGeo(V(-28.0, -0.25, -6.0), V(-12.0, 0.0, 8.0), 4, false), lawnMat);
  bC.add(boxGeo(V(-21.2, 0.0, -3.2), V(-18.8, 0.18, -1.4), 1), porchStoneMat); // stone porch slab
  bC.add(boxGeo(V(-20.8, 0.0, -1.4), V(-19.2, 0.04, 5.0), 1), brickMat); // brick walkway
  // House facade flanking doorway (matches solids.ts)
  bC.add(boxGeo(V(-24.0, 0.0, -3.35), V(-20.55, 3.8, -3.00), 2), plasterCreamMat);
  bC.add(boxGeo(V(-19.45, 0.0, -3.35), V(-16.0, 3.8, -3.00), 2), plasterCreamMat);
  bC.add(boxGeo(V(-20.55, 2.25, -3.35), V(-19.45, 3.8, -3.00), 2), plasterCreamMat); // door header
  bC.add(boxGeo(V(-24.2, 3.8, -3.5), V(-15.8, 4.8, -2.5), 2), roofTerracottaMat);
  // Porch columns
  bC.add(boxGeo(V(-21.1, 0.18, -1.6), V(-20.95, 2.5, -1.45)), paperMat);
  bC.add(boxGeo(V(-19.05, 0.18, -1.6), V(-18.90, 2.5, -1.45)), paperMat);
  bC.add(boxGeo(V(-21.2, 2.45, -3.1), V(-18.8, 2.62, -1.35)), roofDarkMat);
  bC.build(root, true);

  // Animated Front Door (swings open in Shot 5)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-20.50, 0.18, -3.12);
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 2.05, 0.08),
    twoTone(new THREE.MeshLambertMaterial({ color: "#4d2c1b" }))
  );
  doorMesh.position.set(0.49, 1.025, 0);
  doorMesh.castShadow = true;
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), brassMat);
  doorKnob.position.set(0.86, 1.0, 0.06);
  doorPivot.add(doorMesh, doorKnob);
  root.add(doorPivot);

  // Hero Hardcover Ph.D. Thesis Book (Shot 7 golden payoff — centered cleanly between George & Neyman)
  const thesisBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.48, 0.08),
    new THREE.MeshBasicMaterial({ map: makeBookCoverTex() })
  );
  thesisBook.position.set(-19.84, 1.45, -1.35); // v2: raised clear of caption zone
  thesisBook.visible = false;
  thesisBook.layers.set(NOINK);
  root.add(thesisBook);

  // Background houses & trees outside Berkeley windows (Zone A) and Porch (Zone C)
  const bgGroup = new THREE.Group();
  const distantHouseTex = facadeHD("berkeley_hall", 4, 3, { wall: "#d8c7ad", shutter: "#355e47", door: true, brick: false });
  const distantHouseMat = twoTone(new THREE.MeshLambertMaterial({ map: distantHouseTex }));
  for (const [hx, hz] of [[-5.2, -12], [5.4, -13], [-24.5, 4.5], [-15.2, 4.0]]) {
    const hMesh = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 3.2), distantHouseMat);
    hMesh.position.set(hx, 1.6, hz);
    bgGroup.add(hMesh);
  }
  root.add(bgGroup);

  const treeGroup = new THREE.Group();
  root.add(treeGroup);

  const initAssets = async () => {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync("./assets/models/grass-trees-tall.glb");
      const treeSrc = gltf.scene;
      treeSrc.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          if (m.material) {
            const old = m.material as THREE.MeshStandardMaterial;
            m.material = twoTone(new THREE.MeshLambertMaterial({
              color: old.color ? old.color.clone().multiplyScalar(1.1) : "#4d7c3f",
              map: old.map ?? null,
            }));
          }
        }
      });
      // Place leafy campus trees outside Zone A windows & Zone C yard
      const placements: [number, number, number, number][] = [
        [-3.4, 0, -9.2, 1.2],
        [3.6, 0, -9.8, 1.35],
        [-23.2, 0, -1.5, 1.15],
        [-16.8, 0, -1.2, 1.25],
        [-22.0, 0, 5.5, 1.3],
      ];
      for (const [tx, ty, tz, ts] of placements) {
        const clone = treeSrc.clone();
        clone.position.set(tx, ty, tz);
        clone.scale.setScalar(ts);
        clone.rotation.y = tx * 0.7;
        treeGroup.add(clone);
      }
    } catch {
      // Fallback stylized trees if GLB unavailable
      for (const [tx, tz] of [[-3.4, -9.2], [3.6, -9.8], [-23.2, -1.5], [-16.8, -1.2]]) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.6, 8), walnutMat);
        trunk.position.set(tx, 0.8, tz);
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), colMat("#4d7c3f"));
        canopy.position.set(tx, 2.3, tz);
        treeGroup.add(trunk, canopy);
      }
    }
  };

  const update = (shotId: number, f: number) => {
    // Clock hand ticks sharply in Shot 1
    clockHand.rotation.z = shotId === 1 || shotId === 2 ? -smooth(clamp01(f / 120)) * 1.5 - 0.35 : -1.10;

    // Sunbeams visible during Act 1 daylight in Lecture Hall
    sunbeams.visible = shotId === 1 || shotId === 2;

    // George's pages drop onto Neyman's overflowing desk in Shot 3
    if (shotId === 3) {
      const s3 = SHOTS.find((x) => x.id === 3) ?? SHOTS[0];
      const dropU = smooth(clamp01((f - (s3.b - 40)) / 30));
      georgePages.position.y = 1.42 - dropU * 0.14;
      georgePages.rotation.z = (1 - dropU) * 0.08;
    } else {
      georgePages.position.y = 1.28;
      georgePages.rotation.z = 0;
    }

    // Sunday twin-bell alarm clock: visible in Shot 4, rocking with ringing lines at 8 a.m.
    const s4 = SHOTS.find((x) => x.id === 4) ?? SHOTS[0];
    const ringing = shotId === 4 && f >= s4.b - 20;
    alarmGroup.visible = shotId === 4;
    ringL.visible = ringing;
    ringR.visible = ringing;
    if (ringing) {
      alarmGroup.rotation.z = Math.sin(f * 1.9) * 0.16;
      alarmGroup.position.y = 1.35 + Math.abs(Math.sin(f * 1.4)) * 0.04;
    } else {
      alarmGroup.rotation.z = 0;
      alarmGroup.position.y = 1.35;
    }

    // Porch front door vibrates then swings wide open in Shot 5
    if (shotId === 5) {
      const openU = smooth(clamp01((f - 755) / 28));
      doorPivot.rotation.y = openU * 1.35 + (f < 755 ? Math.sin(f * 2.1) * 0.03 : 0);
    } else if (shotId === 7 || shotId === 8) {
      doorPivot.rotation.y = 1.35;
    } else {
      doorPivot.rotation.y = 0;
    }

    // Shot 6: Glowing 3D Math Blueprint Cutaway
    blueprintGroup.visible = shotId === 6;
    if (shotId === 6) {
      const u = clamp01((f - 869) / 156);
      curveMesh.position.z = Math.sin(f * 0.08) * 0.06;
      const unlocked = u > 0.62;
      unsolvedBadge.visible = !unlocked;
      solvedBadge.visible = unlocked;
      if (unlocked) {
        const pop = 1.0 + Math.sin(clamp01((u - 0.62) * 5) * Math.PI) * 0.18;
        solvedBadge.scale.setScalar(0.62 * pop);
      }
    }

    // Shots 7 & 8: Golden Ph.D. Thesis book stays visible through the loop cut.
    thesisBook.visible = shotId === 7 || shotId === 8;
    if (thesisBook.visible) {
      const u = smooth(clamp01((f - 1027) / 45));
      thesisBook.position.y = 1.45 + smooth(u) * 0.10 + Math.sin(f * 0.05) * 0.02;
      thesisBook.rotation.y = -0.35 + u * 0.35 + Math.sin(f * 0.03) * 0.08;
    }
  };

  return { root, initAssets, update };
}
