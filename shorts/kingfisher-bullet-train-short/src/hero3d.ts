import * as THREE from "three";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

const mat = (hex: string, lift = 1.0) =>
  twoTone(new THREE.MeshLambertMaterial({ color: hex }), lift);

export function createAutoFitSign(
  text: string,
  opts: {
    bg?: string;
    border?: string;
    fg?: string;
    cw?: number;
    ch?: number;
    w?: number;
    h?: number;
    maxFont?: number;
  } = {}
): { mesh: THREE.Mesh; w: number; h: number } {
  const cw = opts.cw ?? 760;
  const ch = opts.ch ?? 150;
  const w = opts.w ?? 2.35;
  const h = opts.h ?? (w * ch) / cw;
  const bg = opts.bg ?? "#131c2e";
  const border = opts.border ?? "#ffd166";
  const fg = opts.fg ?? "#ffffff";

  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = ch;
  const g = cv.getContext("2d")!;

  const r = 34;
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(8, 8, cw - 16, ch - 16, r);
  g.fill();

  g.lineWidth = 10;
  g.strokeStyle = "#18101c";
  g.stroke();

  g.lineWidth = 5;
  g.strokeStyle = border;
  g.beginPath();
  g.roundRect(14, 14, cw - 28, ch - 28, r - 6);
  g.stroke();

  let fontSize = opts.maxFont ?? 64;
  g.textAlign = "center";
  g.textBaseline = "middle";
  while (fontSize > 20) {
    g.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;
    if (g.measureText(text).width <= cw * 0.84) break;
    fontSize -= 2;
  }

  g.lineWidth = Math.max(4, fontSize * 0.14);
  g.strokeStyle = "#0b0e14";
  g.strokeText(text, cw / 2, ch / 2 + 2);
  g.fillStyle = fg;
  g.fillText(text, cw / 2, ch / 2 + 2);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.layers.set(NOINK);
  return { mesh, w, h };
}

export function buildShinkansen500(): THREE.Group {
  const g = new THREE.Group();
  const whiteM = mat("#f2f6fb", 1.15);
  const cobaltM = mat("#1d4ed8", 1.05);
  const navyM = mat("#0f2347", 1.0);
  const glassM = mat("#1f2e45", 1.25);
  const darkM = mat("#262b36", 0.9);
  const glowM = new THREE.MeshBasicMaterial({ color: "#fff8cf" });

  // Main sleek fuselage (rear section)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 4.6, 20), whiteM);
  body.rotation.z = Math.PI / 2;
  body.position.set(-2.3, 0.88, 0);
  body.scale.set(1, 0.88, 1);
  g.add(body);

  // Cobalt aerodynamic upper stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.22, 1.34), cobaltM);
  stripe.position.set(-2.3, 1.02, 0);
  g.add(stripe);

  // Lower dark skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.34, 1.26), navyM);
  skirt.position.set(-0.5, 0.42, 0);
  g.add(skirt);

  // 50ft scaled Kingfisher-beak tapered nose (4.2m long tapered cone/wedges)
  const nosePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const rad = Math.max(0.03, 0.66 * Math.pow(1 - t, 1.38));
    nosePts.push(new THREE.Vector2(rad, t * 4.2));
  }
  const noseGeo = new THREE.LatheGeometry(nosePts, 20);
  const nose = new THREE.Mesh(noseGeo, whiteM);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(0.0, 0.72, 0);
  nose.scale.set(0.84, 1, 1);
  g.add(nose);

  // Cobalt nose tip accent
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 16), cobaltM);
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(3.75, 0.72, 0);
  g.add(tip);

  // Sleek cockpit canopy bubble
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), glassM);
  canopy.scale.set(2.4, 0.55, 1.1);
  canopy.position.set(0.65, 1.22, 0);
  g.add(canopy);

  // Passenger windows along fuselage
  for (let i = 0; i < 6; i++) {
    const wx = -4.1 + i * 0.72;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 1.36), glassM);
    win.position.set(wx, 1.02, 0);
    g.add(win);
  }

  // Headlights
  for (const sz of [-0.28, 0.28]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), glowM);
    hl.position.set(2.25, 0.68, sz);
    hl.layers.set(NOINK);
    g.add(hl);
  }

  // Bogies & wheels
  for (const bx of [-3.4, -0.9, 1.3]) {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 1.05), darkM);
    bogie.position.set(bx, 0.22, 0);
    g.add(bogie);
    for (const wx of [-0.34, 0.34]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.12, 12), darkM);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(bx + wx, 0.18, 0);
      g.add(wheel);
    }
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export function buildBluntShinkansen(): THREE.Group {
  const g = new THREE.Group();
  const ivoryM = mat("#f7f4eb", 1.15);
  const blueM = mat("#1e40af", 1.05);
  const glassM = mat("#202d42", 1.2);
  const darkM = mat("#282d38", 0.9);
  const glowM = new THREE.MeshBasicMaterial({ color: "#fff0a8" });

  // Boxy-round fuselage
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 5.4, 20), ivoryM);
  body.rotation.z = Math.PI / 2;
  body.position.set(-1.5, 0.92, 0);
  body.scale.set(1, 0.96, 1);
  g.add(body);

  // Classic 0-Series blue window band
  const band = new THREE.Mesh(new THREE.BoxGeometry(5.42, 0.34, 1.46), blueM);
  band.position.set(-1.5, 1.05, 0);
  g.add(band);

  // Blunt bulbous nose dome
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 16), ivoryM);
  nose.scale.set(1.35, 0.92, 1.0);
  nose.position.set(1.2, 0.88, 0);
  g.add(nose);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), ivoryM);
  noseTip.position.set(2.05, 0.72, 0);
  g.add(noseTip);

  // Cockpit windshield
  const ws = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.30, 1.02), glassM);
  ws.position.set(1.55, 1.22, 0);
  ws.rotation.z = -0.35;
  g.add(ws);

  // Round headlights
  for (const sz of [-0.36, 0.36]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 12), glowM);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(2.02, 0.86, sz);
    hl.layers.set(NOINK);
    g.add(hl);
  }

  // Skirt & wheels
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.35, 1.32), blueM);
  skirt.position.set(-0.9, 0.40, 0);
  g.add(skirt);

  for (const bx of [-3.2, -0.3]) {
    for (const wx of [-0.35, 0.35]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 1.18, 12), darkM);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(bx + wx, 0.20, 0);
      g.add(wheel);
    }
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export function buildKingfisherBird(): THREE.Group {
  const g = new THREE.Group();
  const cobaltM = mat("#0ea5e9", 1.15);
  const deepBlueM = mat("#0369a1", 1.05);
  const orangeM = mat("#f97316", 1.15);
  const whiteM = mat("#ffffff", 1.2);
  const beakM = mat("#1e293b", 1.0);
  const eyeM = new THREE.MeshBasicMaterial({ color: "#0b0d12" });

  // Streamlined teardrop body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), cobaltM);
  body.scale.set(1.0, 1.65, 1.0);
  g.add(body);

  // Burnt-orange chest
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), orangeM);
  chest.scale.set(0.95, 1.35, 0.72);
  chest.position.set(0, -0.04, 0.08);
  g.add(chest);

  // White throat patch
  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), whiteM);
  throat.position.set(0, 0.16, 0.12);
  g.add(throat);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), deepBlueM);
  head.position.set(0, 0.34, 0.03);
  g.add(head);

  // Long sharp kingfisher beak (hero feature!)
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.56, 12), beakM);
  beak.position.set(0, 0.62, 0.06);
  g.add(beak);

  // Eyes
  for (const sx of [-0.11, 0.11]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeM);
    eye.position.set(sx, 0.37, 0.12);
    g.add(eye);
  }

  // Swept-back diving wings
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.05), deepBlueM);
    wing.position.set(side * 0.28, 0.06, -0.08);
    wing.rotation.z = side * -0.58;
    wing.rotation.y = side * 0.22;
    g.add(wing);
  }

  // Tail feathers
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 8), deepBlueM);
  tail.rotation.x = Math.PI;
  tail.position.set(0, -0.40, -0.04);
  g.add(tail);

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return g;
}

export function buildDecibelGauge(): { group: THREE.Group; needle: THREE.Group } {
  const group = new THREE.Group();
  const rimM = mat("#2a3240", 1.0);
  const faceM = mat("#f8fafc", 1.2);
  const greenM = new THREE.MeshBasicMaterial({ color: "#22c55e" });
  const redM = new THREE.MeshBasicMaterial({ color: "#ef4444" });

  const frame = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.14, 28), rimM);
  frame.rotation.x = Math.PI / 2;
  group.add(frame);

  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.16, 28), faceM);
  face.rotation.x = Math.PI / 2;
  group.add(face);

  // Safe green arc (left) & danger red arc (right)
  const gArc = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.84, 16, 1, Math.PI * 0.45, Math.PI * 0.45), greenM);
  gArc.position.z = 0.09;
  gArc.layers.set(NOINK);
  group.add(gArc);

  const rArc = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.84, 16, 1, Math.PI * 0.05, Math.PI * 0.40), redM);
  rArc.position.z = 0.09;
  rArc.layers.set(NOINK);
  group.add(rArc);

  const sign = createAutoFitSign("70 dB LIMIT", {
    bg: "#1e293b",
    border: "#ef4444",
    fg: "#ffffff",
    cw: 420,
    ch: 100,
    w: 1.45,
    h: 0.34,
    maxFont: 50,
  });
  sign.mesh.position.set(0, -0.45, 0.11);
  group.add(sign.mesh);

  const needle = new THREE.Group();
  needle.position.set(0, -0.05, 0.12);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.72, 8), redM);
  ptr.position.y = 0.32;
  ptr.layers.set(NOINK);
  needle.add(ptr);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), rimM);
  needle.add(cap);
  group.add(needle);

  return { group, needle };
}
