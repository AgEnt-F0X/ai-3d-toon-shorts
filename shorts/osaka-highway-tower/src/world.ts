// Eight distinct diorama zones, X = 0..840; only the active zone is visible.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Batch, V, boxGeo, lam } from "engine/kits/geometry";
import { ctex } from "engine/look/paint";
import { NOINK } from "engine/look/ink";
import { clamp01, smooth } from "engine/core/clock";
import { SET_X, WORLD } from "./constants";
import { SHOTS } from "./story";
import { buildTower, buildHighwayDeck, buildCar, makePill, makeCloud, makeBoard } from "./props3d";

export function buildProjectSet() {
  const root = new THREE.Group();
  const col = (c: string) => lam(`c_${c}`, () => ({ color: c }));
  const sets: Record<string, THREE.Group> = {};
  const PALETTE: Record<string, string> = {
    PLAZA: "#bcd8ef", LOT: "#b9a482", COUNCIL: "#6b4a33", CUTAWAY: "#0f172a",
    SOUNDPROOF: "#93c5fd", ELEVATOR: "#5c4a2e", DIRECTORY: "#efe8d8", MIDAIR: "#f08a6e",
  };
  const mk = (key: string) => {
    const g = new THREE.Group();
    g.position.x = (SET_X as Record<string, number>)[key];
    g.visible = false; sets[key] = g; root.add(g);
    let bg: THREE.Mesh;
    if (key === "MIDAIR") {
      const tex = ctex("osaka_evening_sky", 1024, 1024, (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, 1024);
        grad.addColorStop(0.00, "#2b254a"); grad.addColorStop(0.32, "#6e4b7e");
        grad.addColorStop(0.62, "#e07a7f"); grad.addColorStop(0.84, "#ffa45b"); grad.addColorStop(1.00, "#ffd28e");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, 1024, 1024);
        const sun = ctx.createRadialGradient(780, 740, 20, 780, 740, 210);
        sun.addColorStop(0, "rgba(255,246,200,0.92)"); sun.addColorStop(0.45, "rgba(255,190,110,0.42)");
        sun.addColorStop(1, "rgba(255,160,90,0)");
        ctx.fillStyle = sun; ctx.fillRect(500, 480, 524, 524);
        for (const [bx, by, bw, bh] of [[20,620,95,404],[125,560,110,464],[245,650,85,374],
          [680,590,105,434],[795,530,115,494],[918,635,95,389]] as number[][]) {
          ctx.fillStyle = "#2e294e"; ctx.fillRect(bx, by, bw, bh);
          ctx.fillStyle = "#ffe599";
          for (let wy = by + 18; wy < 960; wy += 24) for (let wx = bx + 12; wx < bx + bw - 14; wx += 18) {
            if (((wx * 13 + wy * 7) % 11) < 5) ctx.fillRect(wx, wy, 8, 12);
          }
        }
      });
      bg = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    } else {
      bg = new THREE.Mesh(new THREE.PlaneGeometry(44, 26),
        new THREE.MeshBasicMaterial({ color: PALETTE[key] ?? "#bcd8ef", toneMapped: false }));
    }
    bg.position.set(0, 6, -9); bg.layers.set(NOINK); g.add(bg);
    return g;
  };
  const box = (g: THREE.Group, min: [number, number, number], max: [number, number, number], m: THREE.Material) => {
    const b = new Batch(); b.add(boxGeo(V(...min), V(...max)), m); b.build(g, true);
  };
  const pill = (g: THREE.Group, text: string, y: number) => {
    const p = makePill(text); p.position.set(0, y, -0.6); g.add(p); return p;
  };

  // S1 — Plaza hero reveal
  const plaza = mk("PLAZA");
  box(plaza, [-9, 0, -2.2], [9, WORLD.ROAD_Y, 2.8], col("#c9bda8"));
  for (let i = -8; i < 9; i += 1.2) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.07), new THREE.MeshBasicMaterial({ color: "#f8f4e8" }));
    d.rotation.x = -Math.PI / 2; d.position.set(i, WORLD.DASH_Y, 0.5); plaza.add(d);
  }
  const tower1 = buildTower(); tower1.position.set(0, 0, -1.9); plaza.add(tower1);
  const deck1 = buildHighwayDeck(); deck1.position.z = -1.9; plaza.add(deck1);
  const cars1 = [buildCar("#2563eb"), buildCar("#dc2626")];
  cars1.forEach((c, i) => { c.position.set(-1.5 + i * 3.0, 3.16, -2.4); plaza.add(c); });
  pill(plaza, "OSAKA, JAPAN", 3.85);

  // S2 — 1983 lot standoff
  const lot = mk("LOT");
  box(lot, [-9, 0, -2.4], [9, 0.08, 2.8], col("#b9a482"));
  for (const px of [-3, -2, -1, 0, 1, 2, 3]) box(lot, [px, 0, -1.2], [px + 0.04, 1.1, -1.15], col("#8e959c"));
  box(lot, [-9, 0.82, -1.22], [9, 0.92, -1.17], col("#6b5642"));
  box(lot, [-9, 0, -1.25], [9, 0.09, -1.18], col("#8e959c"));
  for (let i = -2.6; i < 3; i += 0.8) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.06), new THREE.MeshBasicMaterial({ color: "#fde68a" }));
    d.rotation.x = -Math.PI / 2; d.position.set(i, 0.10, -0.4); lot.add(d);
  }
  const sale = makeBoard("NOT FOR\nSALE", 1.1, 0.8); sale.position.set(1.45, 2.25, -1.2); lot.add(sale);
  box(lot, [1.40, 0, -1.42], [1.50, 2.25, -1.32], col("#6b4a33")); // pole BEHIND sign
  pill(lot, "1983: LAND DISPUTE", 4.20);

  // S3 — council room, law change
  const council = mk("COUNCIL");
  box(council, [-7, 0, -3.2], [7, 3.6, -2.9], col("#6b4a33"));
  box(council, [-1.3, 0.72, -1.6], [1.3, 0.92, -0.6], col("#5b3a24"));
  const calendar = makeBoard("5 YEARS", 1.5, 1.0);
  calendar.position.set(-2.4, 2.25, -2.85); calendar.visible = false; council.add(calendar);
  box(council, [-4.6, 0.5, -2.86], [-2.1, 2.9, -2.80], col("#6b4a33"));
  for (let k = 0; k < 6; k++) box(council, [-4.4 + k * 0.38, 1.0 + (k % 2) * 0.35, -2.78],
    [-4.1 + k * 0.38, 1.85 + (k % 2) * 0.35, -2.76], col(k % 2 ? "#1d4ed8" : "#7f1d1d"));
  box(council, [2.2, 1.2, -2.86], [4.6, 3.2, -2.84], col("#bfe4f5"));
  const cal = makeBoard("1983 > 1988", 1.5, 0.7);
  cal.position.set(-1.5, 2.85, -2.75); council.add(cal);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 16), col("#15803d"));
  lampShade.position.set(-0.55, 1.85, -1.1); council.add(lampShade);
  const wallLaw = makeBoard("SHARED SPACE LAW", 2.2, 0.72);
  wallLaw.position.set(0.0, 2.60, -2.74); council.add(wallLaw);
  const blankPaper = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.72),
    new THREE.MeshBasicMaterial({ color: "#f7f1e3", toneMapped: false }));
  blankPaper.position.set(0.15, 0.96, -0.95); council.add(blankPaper);
  const law = makeBoard("SHARED\nSPACE LAW", 1.35, 0.72);
  law.position.set(0.15, 0.97, -0.94); law.visible = false; council.add(law);
  pill(council, "5 YEARS LATER: NEW LAW", 4.20);

  // S4 — independent bridge cutaway (tack sharp)
  const cut = mk("CUTAWAY");
  const tower4 = buildTower(); tower4.position.set(0, 0, -2.1); cut.add(tower4);
  const deck4 = buildHighwayDeck(); deck4.position.z = -2.1; cut.add(deck4);
  for (const gx of [-1.02, 1.02]) {
    const gapLine = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.35, 0.04),
      new THREE.MeshBasicMaterial({ color: "#22d3ee", transparent: true, opacity: 0.9 }));
    gapLine.position.set(gx, 3.68, -1.55); gapLine.layers.set(NOINK); cut.add(gapLine);
  }
  const cars4 = [buildCar("#f59e0b"), buildCar("#38bdf8")];
  cars4.forEach((c, i) => { c.position.set(-2 + i * 3.5, 3.16, -2.4); cut.add(c); });
  pill(cut, "ZERO CONTACT WITH WALLS", 5.4);

  // S5 — soundproof tube vs calm office
  const snd = mk("SOUNDPROOF");
  box(snd, [-7, 0, -3], [7, 0.08, 2.6], col("#cbd5e1"));
  box(snd, [-6, 4.45, -2.9], [6, 6.4, -2.82], col("#f2ece0"));
  box(snd, [-1.5, 4.95, -2.80], [1.5, 6.05, -2.78], col("#bfe4f5"));
  box(snd, [-5.2, 3.0, -2.6], [5.2, 3.08, -1.4], col("#94a3b8"));
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 5.0, 20, 1, true, 0, Math.PI),
    new THREE.MeshLambertMaterial({ color: "#bfe9ff", transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
  tube.rotation.z = Math.PI / 2; tube.position.set(0, 3.45, -2.0); snd.add(tube);
  const soundRings: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.12 + k * 0.08, 0.15 + k * 0.08, 18),
      new THREE.MeshBasicMaterial({ color: "#93c5fd", transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    ring.position.set(0.2 + k * 0.35, 3.45, -2.0); ring.layers.set(NOINK); snd.add(ring); soundRings.push(ring);
  }
  const car5 = buildCar("#e11d48"); car5.position.set(-2.5, 3.16, -2.0); snd.add(car5);
  box(snd, [-2.2, 4.55, -1.9], [2.2, 4.63, -0.9], col("#8b5e3c"));
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.22, 14), col("#f8f4e8"));
  mug.position.set(1.3, 4.75, -1.3); snd.add(mug);
  const plant = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), col("#3f7d3a"));
  plant.position.set(1.9, 4.85, -1.3); snd.add(plant);
  pill(snd, "SOUNDPROOF TUNNEL", 6.80);

  // S6 — elevator
  const elev = mk("ELEVATOR");
  box(elev, [-3.2, 0, -2.5], [3.2, 3.8, -2.2], col("#94a3b8"));
  box(elev, [-1.2, 0, -2.15], [1.2, 3.2, -2.1], col("#cbd5e1"));
  const panel = makeBoard("1 2 3 4\n        \n8 9 10", 1.6, 2.0);
  panel.position.set(1.20, 2.1, -2.05); elev.add(panel);
  const dial4 = makePill("4", "#0f172a", "#f8f4e8", 0.75, "#f87171");
  dial4.position.set(1.20, 3.25, -1.95); elev.add(dial4);
  const dial8 = makePill("8", "#0f172a", "#f8f4e8", 0.75, "#22d3ee");
  dial8.position.set(1.20, 3.25, -1.94); dial8.visible = false; elev.add(dial8);
  const ding = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.18, 20), new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.9 }));
  ding.position.set(1.20, 3.25, -1.9); ding.layers.set(NOINK); ding.visible = false; elev.add(ding);
  pill(elev, "ELEVATOR SKIPS 5–7", 4.4);

  // S7 — lobby directory
  const lobby = mk("DIRECTORY");
  box(lobby, [-7, 0, -3], [7, 0.08, 2.6], col("#e8e0d0"));
  box(lobby, [-6, 0.08, -3.05], [6, 4.2, -2.95], col("#efe8d8"));
  const board = makeBoard("8F–16F OFFICES\n5F–7F HIGHWAY\n1F–4F OFFICES", 2.2, 1.9);
  board.position.set(0, 2.85, -2.4); lobby.add(board);
  box(lobby, [-4.2, 0, -2.6], [-2.6, 1.0, -1.8], col("#7c5a3a"));
  const paid = makePill("RENT PAID", "#166534", "#dcfce7", 1.2);
  paid.position.set(1.10, 2.45, -2.3); paid.visible = false; lobby.add(paid);
  pill(lobby, "RENT-PAYING TENANT", 3.85);

  // S8 — midair bridge finale
  const mid = mk("MIDAIR");
  box(mid, [-10, 0, -2.2], [10, WORLD.ROAD_Y, 2.8], col("#d8b98a"));
  const tower8 = buildTower(); tower8.position.set(0, 0, -2.0); mid.add(tower8);
  const deck8 = buildHighwayDeck(); deck8.position.z = -2.0; mid.add(deck8);
  const cars8 = [buildCar("#2563eb"), buildCar("#f59e0b")];
  cars8.forEach((c, i) => { c.position.set(-1.8 + i * 3.2, 3.16, -2.4); mid.add(c); });
  pill(mid, "STILL STANDS IN MIDAIR", 5.4);

  // skyline + clouds reused across exteriors
  const clouds: THREE.Group[] = [];
  for (const g of [plaza, lot, mid]) {
    for (const cx of [-3.4, 3.2]) {
      const c = makeCloud(); c.position.set(cx, 4.3, -5.5); g.add(c); clouds.push(c);
    }
  }
  const trees = new THREE.Group(); root.add(trees);
  const initAssets = async () => {
    try {
      const gltf = await new GLTFLoader().loadAsync("./assets/models/grass-trees-tall.glb");
      for (const key of ["PLAZA", "MIDAIR"]) {
        const c = gltf.scene.clone(); c.position.set(-6, 0, -8); c.scale.setScalar(1.2); sets[key].add(c);
      }
    } catch { /* painted skyline remains */ }
  };

  const activeFor = (id: number) => ["PLAZA","LOT","COUNCIL","CUTAWAY","SOUNDPROOF","ELEVATOR","DIRECTORY","MIDAIR"][id-1];
  const update = (shotId: number, f: number) => {
    const defs = [plaza, lot, council, cut, snd, elev, lobby, mid];
    for (let i = 0; i < defs.length; i++) defs[i].visible = i === shotId - 1;
    const s = shotId;
    // cars zoom through their active zone
    const activeCars = s === 1 ? cars1 : s === 4 ? cars4 : s === 5 ? [car5] : s === 8 ? cars8 : [];
    for (const car of activeCars) {
      car.position.x += 0.035;
      if (car.position.x > 3.2) car.position.x = -3.2;
    }
    for (const c of clouds) c.position.x += 0.002;
    const S3 = SHOTS[2], S6 = SHOTS[5], S7 = SHOTS[6], S8 = SHOTS[7];
    if (s === 3) law.visible = f > S3.a + (S3.b - S3.a) * 0.58;
    if (s === 5) {
      tube.material.opacity = 0.36 + Math.sin(f * 0.06) * 0.08;
      mug.position.y = 4.75;
      for (let k = 0; k < soundRings.length; k++) {
        soundRings[k].scale.setScalar(1 + ((f * 0.03 + k * 0.3) % 1) * 1.6);
        (soundRings[k].material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - ((f * 0.03 + k * 0.3) % 1));
      }
    }
    if (s === 6) {
      const jumping = f > S6.a + (S6.b - S6.a) * 0.55;
      dial4.visible = !jumping; dial8.visible = jumping;
      ding.visible = jumping; ding.scale.setScalar(1 + Math.sin(f * 0.14) * 0.2);
    }
    if (s === 7) paid.visible = f > S7.a + (S7.b - S7.a) * 0.55;
    if (s === 8) {
      const u = clamp01((f - (S8.a + 40)) / 40);
      const fade = smooth(u);
      tower8.visible = fade < 0.995;
      tower8.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m && "opacity" in m) { m.transparent = true; m.opacity = 1 - fade; }
      });
    }
  };
  return { root, initAssets, update };
}
