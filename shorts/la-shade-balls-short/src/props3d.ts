// 3D props: auto-fit signs, a real cartoon dump truck, and a jittered instanced shade-ball swarm.
import * as THREE from "three";
import { WORLD } from "./constants";

export function createAutoFitSign(
  text: string,
  opts: { bg?: string; border?: string; fg?: string; worldWidth?: number; worldHeight?: number } = {}
): THREE.Mesh {
  const cw = 768;
  const ch = 192;
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d")!;
  const r = 24;
  ctx.fillStyle = opts.bg ?? "#161B26";
  ctx.strokeStyle = opts.border ?? "#F6C945";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(10, 10, cw - 20, ch - 20, r);
  ctx.fill();
  ctx.stroke();
  let fontSize = 86;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  while (fontSize > 22) {
    ctx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;
    if (ctx.measureText(text).width <= cw * 0.84) break;
    fontSize -= 4;
  }
  ctx.fillStyle = opts.fg ?? "#FFFFFF";
  ctx.fillText(text, cw / 2, ch / 2 + 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const w = opts.worldWidth ?? 1.95;
  const h = opts.worldHeight ?? w * (ch / cw);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.userData.isSign = true;
  mesh.userData.signText = text;
  mesh.userData.signHalfW = w / 2;
  mesh.userData.signHalfH = h / 2;
  return mesh;
}

export function buildDumpTruck(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshLambertMaterial({ color: "#f2b705" });
  const steel = new THREE.MeshLambertMaterial({ color: "#9aa5b1" });
  const dark = new THREE.MeshLambertMaterial({ color: "#20242c" });
  const glass = new THREE.MeshLambertMaterial({ color: "#8ecae6" });
  const rubber = new THREE.MeshLambertMaterial({ color: "#14161b" });
  const hub = new THREE.MeshLambertMaterial({ color: "#c8ced6" });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 1.25), dark);
  chassis.position.set(0, 0.36, 0);
  g.add(chassis);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.18), yellow);
  cab.position.set(0.92, 0.94, 0);
  g.add(cab);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.92), glass);
  wind.position.set(1.46, 1.12, 0);
  g.add(wind);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.80), steel);
  grille.position.set(1.48, 0.72, 0);
  g.add(grille);
  for (const lz of [-0.38, 0.38]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color: "#fff3c4" }));
    lamp.position.set(1.52, 0.82, lz);
    g.add(lamp);
  }
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 1.20), steel);
  bed.position.set(-0.62, 1.05, 0);
  bed.rotation.z = -0.42;
  g.add(bed);
  for (const rz of [-0.58, 0.58]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.10, 0.08), yellow);
    rib.position.set(-0.62, 1.40, rz);
    rib.rotation.z = -0.42;
    g.add(rib);
  }
  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.85, 10), steel);
  lift.position.set(-0.15, 0.62, 0);
  lift.rotation.z = 0.5;
  g.add(lift);
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.70), steel);
  chute.position.set(-1.55, 0.88, 0);
  chute.rotation.z = 0.32;
  g.add(chute);
  for (const wx of [-1.05, 0.05, 1.05]) {
    for (const wz of [-0.66, 0.66]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.20, 16), rubber);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.32, wz);
      g.add(tire);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12), hub);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(wx, 0.32, wz);
      g.add(cap);
    }
  }
  return g;
}

export function createShadeBallSwarm(count = 800) {
  const geo = new THREE.SphereGeometry(0.11, 14, 12);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x161922, roughness: 0.24, metalness: 0.18,
    polygonOffset: true, polygonOffsetFactor: -1,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  const hash = (n: number) => {
    const s = Math.sin(n * 12.9898) * 43758.5453;
    return s - Math.floor(s);
  };
  const seeds = Array.from({ length: count }, (_, i) => ({
    x: (hash(i * 3 + 1) - 0.5) * 12.5,
    z: -1.55 - hash(i * 5 + 2) * 7.6,
    phase: hash(i * 7 + 3) * Math.PI * 2,
    isCascade: i < 160,
  }));
  const dummy = new THREE.Object3D();
  function update(t: number, fillProgress: number, cascadeActive: boolean) {
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      if (s.isCascade && cascadeActive) {
        const u = (t * 1.35 + s.phase) % 1;
        dummy.position.set(-0.9 + u * 2.1 + Math.sin(s.phase * 5) * 0.35,
          Math.max(WORLD.WATER_Y + 0.10, WORLD.LEDGE_TOP_Y + 1.55 - u * u * 2.45),
          WORLD.TRUCK_Z + 0.55 + u * 0.9);
        dummy.scale.setScalar(1);
      } else {
        const visible = i / count <= fillProgress;
        const bob = Math.sin(t * 2.6 + s.x * 0.7 + s.z * 0.6 + s.phase) * 0.035;
        dummy.position.set(s.x, WORLD.WATER_Y + 0.095 + bob, s.z);
        dummy.scale.setScalar(visible ? 1 : 0.0001);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(0, 0, false);
  return { mesh, update };
}
