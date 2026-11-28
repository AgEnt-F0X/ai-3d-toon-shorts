// Reusable 3D builders: tiered Osaka tower, wheeled highway cars, soft clouds, compact pills.
import * as THREE from "three";
import { ctex } from "engine/look/paint";
import { NOINK } from "engine/look/ink";
import { Batch, V, boxGeo, lam } from "engine/kits/geometry";

const C = {
  beige: "#cbb998", glass: "#7fb6c9", steel: "#9aa3ad", ink: "#1b1f26",
  road: "#3d434b", yellow: "#f2b705", green: "#2f9e44",
};

export function buildTower(withFloors = true): THREE.Group {
  const g = new THREE.Group();
  const beige = lam("osaka_beige", () => ({ color: C.beige }));
  const glass = lam("osaka_glass", () => ({ color: C.glass }));
  const steel = lam("osaka_steel", () => ({ color: C.steel }));
  const road = lam("osaka_road", () => ({ color: C.road }));
  const win = lam("osaka_win", () => ({ color: "#17324d" }));
  const b = new Batch();
  // 16 tiered floor bands with a clean open bay at floors 5-7
  for (let f = 1; f <= 16; f++) {
    const y = f * 0.55;
    if (f >= 5 && f <= 7) {
      b.add(boxGeo(V(-1.3, y, -2.2), V(-0.95, y + 0.5, -1.6)), beige);
      b.add(boxGeo(V(0.95, y, -2.2), V(1.3, y + 0.5, -1.6)), beige);
    } else {
      b.add(boxGeo(V(-1.3, y, -2.15), V(1.3, y + 0.5, -1.63)), f % 2 ? beige : glass);
      for (const wx of [-0.95, -0.48, 0.0, 0.48, 0.95]) {
        b.add(boxGeo(V(wx - 0.10, y + 0.13, -1.62), V(wx + 0.10, y + 0.37, -1.61)), win);
      }
    }
  }
  // side pylons framing the tunnel opening
  b.add(boxGeo(V(-1.35, 2.7, -2.25), V(-1.05, 4.35, -1.55)), steel);
  b.add(boxGeo(V(1.05, 2.7, -2.25), V(1.35, 4.35, -1.55)), steel);
  b.build(g, true);
  if (withFloors) {
    const label = (txt: string, y: number, x: number) => {
      const tex = ctex(`fl_${txt}`, 256, 96, (ctx) => {
        ctx.fillStyle = "#1b1f26"; ctx.fillRect(0, 0, 256, 96);
        ctx.fillStyle = "#f8f4e8"; ctx.font = "900 62px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(txt, 128, 50);
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23),
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(x, y, -1.42); // +0.18m in front of facade: zero Z-fighting
      m.layers.set(NOINK);
      g.add(m);
    };
    label("4F", 2.35, 0); label("5F-7F", 3.6, 0); label("8F", 4.5, 0);
  }
  // rooftop helipad
  const heli = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.48, 24), new THREE.MeshBasicMaterial({ color: "#f8f4e8", side: THREE.DoubleSide }));
  heli.rotation.x = -Math.PI / 2; heli.position.set(0, 8.85, -1.9); heli.layers.set(NOINK); g.add(heli);
  const hTex = ctex("helipad_H", 128, 128, (ctx) => { ctx.fillStyle = "#1b1f26"; ctx.fillRect(0,0,128,128); ctx.fillStyle="#fff"; ctx.font="900 100px Arial"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("H",64,68); });
  const h = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: hTex, toneMapped: false }));
  h.rotation.x = -Math.PI / 2; h.position.set(0, 8.86, -1.9); h.layers.set(NOINK); g.add(h);
  return g;
}

export function buildHighwayDeck(): THREE.Group {
  const g = new THREE.Group();
  const road = lam("osaka_road", () => ({ color: C.road }));
  const b = new Batch();
  b.add(boxGeo(V(-3.2, 3.0, -3.05), V(3.2, 3.16, -1.75)), road);
  b.add(boxGeo(V(-3.2, 3.16, -3.05), V(3.2, 3.24, -2.95), lam("rail", () => ({ color: C.steel }))));
  b.add(boxGeo(V(-3.2, 3.16, -1.85), V(3.2, 3.24, -1.75), lam("rail2", () => ({ color: C.steel }))));
  for (const px of [-2.4, 2.4]) {
    b.add(boxGeo(V(px - 0.2, 0, -2.95), V(px + 0.2, 3.0, -2.55), lam("pier", () => ({ color: "#8c949e" }))));
  }
  b.build(g, true);
  for (let d = -2.8; d < 3; d += 0.75) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.06), new THREE.MeshBasicMaterial({ color: "#f8f4e8" }));
    dash.rotation.x = -Math.PI / 2; dash.position.set(d, 3.17, -2.4); g.add(dash);
  }
  return g;
}

export function buildCar(color: string): THREE.Group {
  const g = new THREE.Group();
  const body = lam(`car_${color}`, () => ({ color }));
  const b = new Batch();
  b.add(boxGeo(V(-0.52, 0.26, -0.26), V(0.52, 0.60, 0.26)), body);
  b.add(boxGeo(V(-0.24, 0.60, -0.22), V(0.20, 0.86, 0.22), lam("car_glass", () => ({ color: "#8ecae6" }))));
  b.build(g, true);
  for (const wx of [-0.33, 0.33]) for (const wz of [-0.27, 0.27]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.10, 12), lam("tire", () => ({ color: "#14161b" })));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.15, wz); g.add(wheel);
  }
  for (const lz of [-0.16, 0.16]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff3c4" }));
    lamp.position.set(0.54, 0.42, lz); g.add(lamp);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.10, 0.12), new THREE.MeshBasicMaterial({ color: "#dc2626" }));
    tail.position.set(-0.54, 0.42, lz); g.add(tail);
  }
  // sloped dark windshield is painted onto the solid cabin; no floating roof stick
  return g;
}

export function makePill(text: string, bg = "#0f172a", fg = "#f8f4e8", w = 1.7, border = "#22d3ee"): THREE.Mesh {
  const tex = ctex(`pill2_${text}`, 768, 160, (ctx) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(6, 6, 756, 148);
    let fs = 84; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    while (fs > 26) { ctx.font = `900 ${fs}px Arial`; if (ctx.measureText(text).width < 680) break; fs -= 4; }
    ctx.fillStyle = fg; ctx.fillText(text, 384, 84);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 160 / 768), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  m.layers.set(NOINK);
  return m;
}

export function makeCloud(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 });
  for (const [x, y, s] of [[0, 0, 0.45], [0.38, 0.05, 0.34], [-0.37, 0.04, 0.32], [0.12, 0.16, 0.30]] as [number, number, number][]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), mat);
    p.position.set(x, y, 0); p.scale.y = 0.55; g.add(p);
  }
  return g;
}

export function makeBoard(text: string, w = 1.7, h = 1.2): THREE.Mesh {
  const tex = ctex(`board_${text}`, 512, 384, (ctx) => {
    ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 12; ctx.strokeRect(8, 8, 496, 368);
    ctx.fillStyle = "#f8f4e8"; ctx.font = "900 44px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    text.split("\n").forEach((line, i, arr) => ctx.fillText(line, 256, 190 + (i - (arr.length - 1) / 2) * 64));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.layers.set(NOINK);
  return m;
}
