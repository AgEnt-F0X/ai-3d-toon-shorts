import * as THREE from "three";
import { LIGHTS, LOOK, Mode } from "./lights";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { grassHD, stoneHD, planksHD, water, roofHD, cloudHD, CLOUD_DAY, CLOUD_GOLD, rep } from "./paint";
import { loadCC0Glb } from "./props3d";
import {
  buildShinkansen500,
  buildBluntShinkansen,
  buildKingfisherBird,
  buildDecibelGauge,
  createAutoFitSign,
} from "./hero3d";
import { CastRenderer } from "./cast";
import { SHOTS, SIGN_DEFS, camAt, clamp01, smooth } from "./story";

const mat = (hex: string, lift = 1.0) =>
  twoTone(new THREE.MeshLambertMaterial({ color: hex }), lift);

const texMat = (tex: THREE.Texture, rx = 1, ry = 1, tint = "#ffffff", lift = 1.0) =>
  twoTone(new THREE.MeshLambertMaterial({ map: rep(tex, rx, ry), color: tint }), lift);

export type SignItem = {
  shotId: number;
  mesh: THREE.Mesh;
  w: number;
  h: number;
};

export class World {
  readonly root = new THREE.Group();
  readonly cast = new CastRenderer();
  readonly signs: SignItem[] = [];

  private hemi = new THREE.HemisphereLight("#cfe8ff", "#7b8899", 1.2);
  private sun = new THREE.DirectionalLight("#fff7e2", 1.8);
  private fill = new THREE.DirectionalLight("#9cc3ff", 0.5);
  private skyDome!: THREE.Mesh;
  private skyMat!: THREE.MeshBasicMaterial;
  private clouds: THREE.Mesh[] = [];
  private trees: THREE.Object3D[] = [];
  private treeProto: THREE.Group | null = null;

  // Dynamic shot objects
  private s1Train!: THREE.Group;
  private s2Train!: THREE.Group;
  private s2Rings: THREE.Mesh[] = [];
  private s3Teacup!: THREE.Group;
  private s3Window!: THREE.Group;
  private s4Needle!: THREE.Group;
  private s5Train!: THREE.Group;
  private s5Plug!: THREE.Mesh;
  private s5BoomRing!: THREE.Mesh;
  private s5AirSign!: THREE.Mesh;
  private s5BoomSign!: THREE.Mesh;
  private s6Kingfisher!: THREE.Group;
  private s6Ripples: THREE.Mesh[] = [];
  private s7WireBeak!: THREE.Group;
  private s7Train!: THREE.Group;
  private s7Ribbons: THREE.Mesh[] = [];
  private s8Train!: THREE.Group;
  private s8Motes: THREE.Mesh[] = [];

  constructor() {
    this.root.add(this.hemi, this.sun, this.fill, this.cast.root);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 45;
    const d = 12;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0008;

    this.buildSky();
    this.buildSet1Station(0);
    this.buildSet2TunnelExit(40);
    this.buildSet3Home(80);
    this.buildSet4Office(120);
    this.buildSet5XrayTunnel(160);
    this.buildSet6Pond(200);
    this.buildSet7AeroPayoff(240);
    this.buildSet8Viaduct(280);
    for (const sd of SIGN_DEFS) {
      const m = this.registerSign(sd.shotId, sd.text, sd.pos, {
        bg: sd.bg, border: sd.border, fg: sd.fg, w: sd.w, maxFont: sd.maxFont,
      });
      if (sd.shotId === 5 && sd.text === "COMPRESSED AIR") this.s5AirSign = m;
      if (sd.shotId === 5 && sd.text === "SONIC BOOM!") this.s5BoomSign = m;
    }
  }

  async initAssets() {
    try {
      this.treeProto = await loadCC0Glb("./assets/models/grass-trees-tall.glb", 3.6);
    } catch {
      this.treeProto = null;
    }
    this.populateTrees();
  }

  private addTree(x: number, y: number, z: number, sc = 1.0, cherryTint = false) {
    let tree: THREE.Object3D;
    if (this.treeProto) {
      tree = this.treeProto.clone();
      if (cherryTint) {
        tree.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (m && m.color) {
            const cloneM = m.clone();
            cloneM.color.set("#f9a8d4");
            (o as THREE.Mesh).material = cloneM;
          }
        });
      }
    } else {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.4, 8), mat("#6b442a"));
      trunk.position.y = 0.7;
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.95, 1),
        mat(cherryTint ? "#f472b6" : "#2f855a", 1.1)
      );
      crown.position.y = 2.0;
      g.add(trunk, crown);
      tree = g;
    }
    tree.position.set(x, y, z);
    tree.scale.setScalar(sc);
    this.root.add(tree);
    this.trees.push(tree);
  }

  private populateTrees() {
    // Shot 1: Cherry blossoms behind station platform
    this.addTree(-4.2, 0.0, -5.5, 1.05, true);
    this.addTree(4.2, 0.0, -5.8, 0.95, true);
    // Shot 2: Green mountain forest grounded firmly at y=0.0 (zero floating slabs!)
    this.addTree(40 - 5.2, 0.0, -5.2, 1.15, false);
    this.addTree(40 + 4.8, 0.0, -5.5, 1.05, false);
    this.addTree(40 - 2.6, 0.0, -6.8, 1.20, false);
    // Shot 3: Outside window trees
    this.addTree(80 - 2.2, 0.0, -6.2, 1.1, false);
    this.addTree(80 + 2.4, 0.0, -6.5, 1.0, false);
    // Shot 6: Pond greenery grounded at y=0.0
    this.addTree(200 - 3.8, 0.0, -4.5, 1.15, false);
    this.addTree(200 + 3.6, 0.0, -4.8, 1.1, false);
    // Shot 8: Cherry blossoms framing Mt. Fuji sunset cleanly
    this.addTree(280 - 4.2, 0.0, -4.5, 1.0, true);
    this.addTree(280 + 4.2, 0.0, -4.5, 0.95, true);
  }

  private buildSky() {
    this.skyMat = new THREE.MeshBasicMaterial({ color: "#8ec5f5", side: THREE.BackSide });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(85, 24, 16), this.skyMat);
    this.skyDome.layers.set(NOINK);
    this.root.add(this.skyDome);

    const cTex = cloudHD(1, CLOUD_DAY);
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Mesh(
        new THREE.PlaneGeometry(8.5, 4.2),
        new THREE.MeshBasicMaterial({ map: cTex, transparent: true, depthWrite: false, opacity: 0.9 })
      );
      c.layers.set(NOINK);
      c.position.set(i * 40 - 2, 7.5 + (i % 2) * 1.4, -14);
      this.root.add(c);
      this.clouds.push(c);
    }
  }

  private registerSign(shotId: number, text: string, pos: [number, number, number], opts: Parameters<typeof createAutoFitSign>[1]) {
    const s = createAutoFitSign(text, opts);
    s.mesh.position.set(pos[0], pos[1], pos[2]);
    this.root.add(s.mesh);
    this.signs.push({ shotId, mesh: s.mesh, w: s.w, h: s.h });
    return s.mesh;
  }

  private addTrackBed(cx: number, y: number, z: number, len = 24) {
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, 2.2), texMat(stoneHD("ballast"), 8, 1, "#8d8a82"));
    ballast.position.set(cx, y + 0.12, z);
    const railM = mat("#475569", 1.1);
    for (const rz of [-0.52, 0.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.10, 0.09), railM);
      rail.position.set(cx, y + 0.28, z + rz);
      this.root.add(rail);
    }
    const tieM = mat("#4b382a");
    for (let tx = -len / 2 + 0.5; tx < len / 2; tx += 0.75) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 1.5), tieM);
      tie.position.set(cx + tx, y + 0.22, z);
      this.root.add(tie);
    }
    this.root.add(ballast);
  }

  private addMtFuji(cx: number, y: number, z: number, sc = 1.0) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.ConeGeometry(8.5 * sc, 5.2 * sc, 24), mat("#4b6584", 1.05));
    base.position.y = 2.6 * sc;
    const snow = new THREE.Mesh(new THREE.ConeGeometry(3.2 * sc, 2.0 * sc, 24), mat("#f8fafc", 1.25));
    snow.position.y = 4.25 * sc;
    g.add(base, snow);
    g.position.set(cx, y, z);
    this.root.add(g);
  }

  // SHOT 1: Japanese High-Speed Station Platform (x = 0)
  private buildSet1Station(sx: number) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 30), texMat(grassHD(), 6, 6));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(sx, 0, 0);
    ground.receiveShadow = true;
    this.root.add(ground);

    this.addTrackBed(sx, 0.0, -0.8, 28);
    this.addMtFuji(sx - 2.5, 0.0, -18, 1.4);

    // Tiled station platform (surfaceY = 0.90)
    const plat = new THREE.Mesh(new THREE.BoxGeometry(16, 0.90, 4.2), texMat(stoneHD("plat"), 6, 2, "#d8dee9"));
    plat.position.set(sx, 0.45, 2.1);
    plat.receiveShadow = true;
    this.root.add(plat);

    // Yellow tactile safety strip
    const yellowStrip = new THREE.Mesh(new THREE.BoxGeometry(16, 0.03, 0.24), mat("#facc15", 1.15));
    yellowStrip.position.set(sx, 0.91, 0.24);
    this.root.add(yellowStrip);

    // Overhead steel canopy pillars & roof (clear of camera view!)
    const steelM = mat("#334155");
    for (const px of [-4.2, 4.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 10), steelM);
      col.position.set(sx + px, 2.7, 3.4);
      this.root.add(col);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(12, 0.16, 3.4), mat("#475569"));
    canopy.position.set(sx - 0.5, 4.45, 2.2);
    this.root.add(canopy);

    // Hero 500 Series Shinkansen parked at platform (sleek nose prominent!)
    this.s1Train = buildShinkansen500();
    this.s1Train.position.set(sx - 1.15, 0.30, -0.45);
    this.root.add(this.s1Train);
  }

  // SHOT 2: Forested Japanese Mountain Tunnel Exit (x = 40)
  private buildSet2TunnelExit(sx: number) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 30), texMat(grassHD(), 6, 6));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(sx, 0, 0);
    ground.receiveShadow = true;
    this.root.add(ground);

    this.addTrackBed(sx, 0.0, 0.0, 28);

    // Layered rocky mountain ridge well behind tunnel portal & sign (never clipping sign!)
    const ridge1 = new THREE.Mesh(new THREE.ConeGeometry(4.8, 5.2, 7), mat("#2d5a43", 1.0));
    ridge1.position.set(sx - 5.4, 2.4, -5.5);
    const ridge2 = new THREE.Mesh(new THREE.ConeGeometry(4.0, 4.2, 7), mat("#3b6e52", 1.0));
    ridge2.position.set(sx - 2.8, 2.0, -6.5);
    this.root.add(ridge1, ridge2);

    const portal = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.4, 3.8), texMat(stoneHD("portal"), 2, 2, "#94a3b8"));
    portal.position.set(sx - 2.4, 1.7, 0.0);
    this.root.add(portal);

    const mouth = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.5, 16), new THREE.MeshBasicMaterial({ color: "#0b0f19" }));
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(sx - 1.72, 1.35, 0.0);
    this.root.add(mouth);

    // Utility poles
    for (const ux of [1.8, 5.2]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.2, 8), mat("#475569"));
      pole.position.set(sx + ux, 2.1, -1.6);
      this.root.add(pole);
    }

    // Blunt Shinkansen
    this.s2Train = buildBluntShinkansen();
    this.s2Train.position.set(sx - 3.2, 0.28, 0.0);
    this.root.add(this.s2Train);

    // 3 concentric glowing amber-white 3D shockwave rings
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15 + i * 0.45, 0.07, 10, 28),
        new THREE.MeshBasicMaterial({ color: i === 0 ? "#ffffff" : "#fbbf24", transparent: true, opacity: 0.85 })
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(sx - 0.8, 1.35, 0.0);
      ring.layers.set(NOINK);
      this.root.add(ring);
      this.s2Rings.push(ring);
    }
  }

  // SHOT 3: Cozy Japanese Home Interior (x = 80)
  private buildSet3Home(sx: number) {
    const tatami = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), texMat(planksHD(), 4, 4, "#c5c99b"));
    tatami.rotation.x = -Math.PI / 2;
    tatami.position.set(sx, 0, 0);
    tatami.receiveShadow = true;
    this.root.add(tatami);

    // Warm walls with wood trim
    const wallM = mat("#f3ead8", 1.1);
    const backL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.5, 0.2), wallM);
    backL.position.set(sx - 2.8, 2.25, -2.0);
    const backR = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.5, 0.2), wallM);
    backR.position.set(sx + 2.8, 2.25, -2.0);
    const backTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 0.2), wallM);
    backTop.position.set(sx, 3.7, -2.0);
    const backBot = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 0.2), wallM);
    backBot.position.set(sx, 0.55, -2.0);
    this.root.add(backL, backR, backTop, backBot);

    // Shoji / glass window looking out at distant railway
    this.s3Window = new THREE.Group();
    const frameM = mat("#6b442a");
    const winTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.26), frameM);
    winTop.position.y = 2.9;
    const winBot = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.26), frameM);
    winBot.position.y = 1.1;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 0.24), frameM);
    mullion.position.y = 2.0;
    this.s3Window.add(winTop, winBot, mullion);
    this.s3Window.position.set(sx, 0, -1.98);
    this.root.add(this.s3Window);

    // Framed Japanese wall scroll
    const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.25, 0.05), mat("#e7dfc8", 1.15));
    scroll.position.set(sx - 1.85, 2.25, -1.86);
    this.root.add(scroll);

    // Low wooden chabudai table + rattling ceramic teacup & saucer
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.10, 0.85), mat("#7c4d2b"));
    table.position.set(sx + 0.72, 0.42, 0.75);
    this.root.add(table);
    for (const lx of [-0.52, 0.52]) {
      for (const lz of [-0.30, 0.30]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8), mat("#5a351c"));
        leg.position.set(sx + 0.72 + lx, 0.21, 0.75 + lz);
        this.root.add(leg);
      }
    }

    this.s3Teacup = new THREE.Group();
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.03, 14), mat("#f8fafc", 1.2));
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.11, 14), mat("#38bdf8", 1.1));
    cup.position.y = 0.07;
    this.s3Teacup.add(saucer, cup);
    this.s3Teacup.position.set(sx + 0.65, 0.49, 0.75);
    this.root.add(this.s3Teacup);
  }

  // SHOT 4: Tokyo Railway Engineering Office (x = 120)
  private buildSet4Office(sx: number) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), texMat(planksHD(), 4, 4, "#9e7b56"));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(sx, 0, 0);
    floor.receiveShadow = true;
    this.root.add(floor);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(12, 5.0, 0.25), mat("#e2e8f0", 1.05));
    wall.position.set(sx, 2.5, -2.2);
    this.root.add(wall);

    // Bookshelves
    for (const bx of [-2.4, 2.4]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.6, 0.45), mat("#5c3d28"));
      shelf.position.set(sx + bx, 1.3, -1.85);
      this.root.add(shelf);
    }

    // Tilted drafting table behind/beside engineers (never blocking faces!)
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.0), mat("#8b5a2b"));
    desk.position.set(sx, 0.85, -0.65);
    this.root.add(desk);
    const bp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.65), mat("#2563eb", 1.2));
    bp.position.set(sx - 0.35, 0.92, -0.65);
    this.root.add(bp);
    const miniTrain = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.16), mat("#f8fafc", 1.2));
    miniTrain.position.set(sx + 0.55, 0.99, -0.65);
    this.root.add(miniTrain);

    // Bold 3D Wall Decibel Gauge
    const gauge = buildDecibelGauge();
    gauge.group.position.set(sx, 2.45, -2.0);
    this.root.add(gauge.group);
    this.s4Needle = gauge.needle;
  }

  // SHOT 5: Deep-Indigo X-Ray Tunnel Cutaway (x = 160, 0 characters, sharp!)
  private buildSet5XrayTunnel(sx: number) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), mat("#0f172a", 1.0));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(sx, 0, 0);
    this.root.add(floor);

    // Glowing cyan blueprint grid lines
    const gridM = new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.32 });
    for (let gx = -10; gx <= 10; gx += 2) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 10), gridM);
      line.position.set(sx + gx, 0.02, 0);
      line.layers.set(NOINK);
      this.root.add(line);
    }

    this.addTrackBed(sx, 0.0, 0.0, 22);

    // Half-cylinder cutaway tunnel shell + glowing cyan architectural ribs
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 10.5, 24, 1, true, 0, Math.PI),
      new THREE.MeshLambertMaterial({ color: "#1e3a8a", transparent: true, opacity: 0.58, side: THREE.DoubleSide })
    );
    tube.rotation.z = Math.PI / 2;
    tube.rotation.x = -Math.PI / 2;
    tube.position.set(sx - 2.0, 1.35, 0);
    this.root.add(tube);

    const ribM = new THREE.MeshBasicMaterial({ color: "#38bdf8" });
    for (let rx = -6.5; rx <= 3.0; rx += 2.35) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.045, 8, 24, Math.PI), ribM);
      rib.rotation.y = Math.PI / 2;
      rib.position.set(sx + rx, 1.35, 0);
      rib.layers.set(NOINK);
      this.root.add(rib);
    }

    this.s5Train = buildBluntShinkansen();
    this.s5Train.position.set(sx - 5.5, 0.28, 0.0);
    this.root.add(this.s5Train);

    // Glowing amber-to-crimson 3D air-pressure plug
    this.s5Plug = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 20, 16),
      new THREE.MeshBasicMaterial({ color: "#f59e0b", transparent: true, opacity: 0.78 })
    );
    this.s5Plug.position.set(sx - 2.5, 1.05, 0.0);
    this.s5Plug.layers.set(NOINK);
    this.root.add(this.s5Plug);

    this.s5BoomRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.12, 12, 28),
      new THREE.MeshBasicMaterial({ color: "#ef4444", transparent: true, opacity: 0.9 })
    );
    this.s5BoomRing.rotation.y = Math.PI / 2;
    this.s5BoomRing.position.set(sx + 3.4, 1.35, 0);
    this.s5BoomRing.layers.set(NOINK);
    this.root.add(this.s5BoomRing);
  }

  // SHOT 6: Sunlit Japanese Nature Pond (x = 200)
  private buildSet6Pond(sx: number) {
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(32, 26), texMat(grassHD(), 6, 6));
    bank.rotation.x = -Math.PI / 2;
    bank.position.set(sx, 0, 0);
    bank.receiveShadow = true;
    this.root.add(bank);

    // Shimmering turquoise water
    const pond = new THREE.Mesh(new THREE.CircleGeometry(4.8, 32), texMat(water(), 3, 3, "#2dd4bf", 1.15));
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(sx + 1.2, 0.05, -0.4);
    this.root.add(pond);

    // Lily pads
    for (const [lx, lz] of [[0.4, 0.6], [2.2, -1.2], [1.8, 0.9]]) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 14), mat("#22c55e", 1.1));
      pad.position.set(sx + lx, 0.07, lz);
      this.root.add(pad);
    }

    // Wooden observation dock (surfaceY = 0.65)
    const dock = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 3.2), texMat(planksHD(), 2, 2));
    dock.position.set(sx - 1.1, 0.58, 0.6);
    dock.receiveShadow = true;
    this.root.add(dock);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 3.0), mat("#6b442a"));
    rail.position.set(sx - 2.3, 0.92, 0.6);
    this.root.add(rail);

    // Diving 3D Kingfisher
    this.s6Kingfisher = buildKingfisherBird();
    this.s6Kingfisher.position.set(sx + 1.1, 2.2, -0.2);
    this.s6Kingfisher.rotation.z = Math.PI * 0.88; // beak pointed down into water!
    this.root.add(this.s6Kingfisher);

    // Tiny delicate ripple rings
    for (let i = 0; i < 2; i++) {
      const rp = new THREE.Mesh(
        new THREE.RingGeometry(0.18 + i * 0.18, 0.23 + i * 0.18, 24),
        new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      rp.rotation.x = -Math.PI / 2;
      rp.position.set(sx + 1.1, 0.09, -0.2);
      rp.layers.set(NOINK);
      this.root.add(rp);
      this.s6Ripples.push(rp);
    }
  }

  // SHOT 7: Golden-Hour Aerodynamic Blueprint -> Silent Tunnel Slice (x = 240, 0 characters, sharp!)
  private buildSet7AeroPayoff(sx: number) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), mat("#1b1930", 1.0));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(sx, 0, 0);
    this.root.add(floor);

    this.addTrackBed(sx, 0.0, 0.0, 28);

    // Tunnel portal on left
    const portal = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.2, 3.6), texMat(stoneHD("p7"), 2, 2, "#94a3b8"));
    portal.position.set(sx - 2.6, 1.6, 0);
    this.root.add(portal);

    // Golden Kingfisher Beak wireframe overlay
    this.s7WireBeak = new THREE.Group();
    const wireCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 4.2, 16, 4, true),
      new THREE.MeshBasicMaterial({ color: "#fbbf24", wireframe: true, transparent: true, opacity: 0.85 })
    );
    wireCone.rotation.z = -Math.PI / 2;
    wireCone.position.set(sx + 0.9, 1.02, 0);
    this.s7WireBeak.add(wireCone);
    this.root.add(this.s7WireBeak);

    this.s7Train = buildShinkansen500();
    this.s7Train.position.set(sx - 2.2, 0.28, 0.0);
    this.root.add(this.s7Train);

    // Smooth glowing cyan laminar airflow ribbons
    for (const ry of [0.85, 1.25, 1.65]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx + 2.8, ry * 0.65, 0),
        new THREE.Vector3(sx + 0.5, ry + 0.35, 0),
        new THREE.Vector3(sx - 2.2, ry + 0.55, 0),
      ]);
      const rib = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.045, 8, false),
        new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.88 })
      );
      rib.layers.set(NOINK);
      this.root.add(rib);
      this.s7Ribbons.push(rib);
    }
  }

  // SHOT 8: Sunset Mt. Fuji Viaduct Finale (x = 280)
  private buildSet8Viaduct(sx: number) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(36, 30), texMat(grassHD(), 6, 6));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(sx, 0, 0);
    ground.receiveShadow = true;
    this.root.add(ground);

    this.addMtFuji(sx + 2.2, 0.0, -18.0, 1.35);

    // Elevated concrete Shinkansen viaduct sweeping cleanly BELOW the upper pills!
    const viaduct = new THREE.Mesh(new THREE.BoxGeometry(22, 0.45, 2.6), texMat(stoneHD("v8"), 6, 1, "#cbd5e1"));
    viaduct.position.set(sx, 1.25, -3.5);
    this.root.add(viaduct);
    for (const px of [-6, -2, 2, 6]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 1.2), mat("#94a3b8"));
      pier.position.set(sx + px, 0.62, -3.5);
      this.root.add(pier);
    }

    // Scenic overlook railing (Eiji stands at floorY = 0.0, z = 1.55)
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 0.08), mat("#475569"));
    rail.position.set(sx, 0.72, 0.45);
    this.root.add(rail);

    this.s8Train = buildShinkansen500();
    this.s8Train.scale.setScalar(0.85);
    this.s8Train.position.set(sx - 4.0, 1.48, -3.5);
    this.root.add(this.s8Train);

    // Golden dust motes
    for (let i = 0; i < 6; i++) {
      const mote = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: "#fde68a", transparent: true, opacity: 0.75 })
      );
      mote.layers.set(NOINK);
      mote.position.set(sx - 1.5 + i * 0.65, 1.4 + (i % 3) * 0.55, 0.2);
      this.root.add(mote);
      this.s8Motes.push(mote);
    }
  }

  update(shotId: number, f: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const s = SHOTS[shotId - 1];
    const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    const sx = s.setX;

    // 3-Act lighting
    const mode: Mode = s.light;
    const lp = LIGHTS[mode];
    const lk = LOOK[mode];
    this.hemi.color.set(lp.sky);
    this.hemi.groundColor.set(lp.ground);
    this.hemi.intensity = lp.hemiI;
    this.sun.color.set(lp.sunCol);
    this.sun.intensity = lp.sunI;
    this.fill.color.set(lp.sky);
    this.fill.intensity = lp.hemiI * 0.65;
    this.sun.position.set(sx + 8, 12, 9);
    this.sun.target.position.set(sx, 1, 0);
    this.sun.target.updateMatrixWorld();

    this.skyMat.color.set(lk.sky.c[0]);
    scene.background = new THREE.Color(lk.sky.c[0]);
    this.skyDome.position.set(sx, 0, 0);

    // Ambient clouds & swaying trees
    this.clouds.forEach((c, idx) => {
      c.position.y = 7.5 + (idx % 2) * 1.4 + Math.sin(f * 0.04 + idx) * 0.18;
      (c.material as THREE.MeshBasicMaterial).map = cloudHD(1, mode === "golden" ? CLOUD_GOLD : CLOUD_DAY);
    });
    this.trees.forEach((t, idx) => {
      const gust = shotId === 2 && u > 0.25 ? Math.sin(f * 0.45 + idx) * 0.08 : Math.sin(f * 0.05 + idx) * 0.018;
      t.rotation.z = gust;
    });

    // Shot-specific dynamic animation
    if (shotId === 1) {
      this.s1Train.position.x = sx - 1.35 + smooth(u) * 0.45;
    } else if (shotId === 2) {
      this.s2Train.position.x = sx - 3.2 + smooth(u) * 3.8;
      this.s2Rings.forEach((r, idx) => {
        const ru = clamp01((u - 0.18 - idx * 0.08) * 1.6);
        r.visible = ru > 0 && ru < 1;
        r.scale.setScalar(0.6 + ru * 2.4);
        (r.material as THREE.MeshBasicMaterial).opacity = (1 - ru) * 0.85;
      });
    } else if (shotId === 3) {
      const shake = Math.sin(f * 2.1) * 0.035;
      this.s3Teacup.position.x = sx + 0.65 + shake;
      this.s3Teacup.rotation.z = shake * 1.8;
      this.s3Window.position.x = sx + shake * 0.5;
    } else if (shotId === 4) {
      // Needle spikes into red zone past 70 dB!
      this.s4Needle.rotation.z = 0.65 - smooth(clamp01(u * 1.4)) * 1.25 + Math.sin(f * 0.6) * 0.06;
    } else if (shotId === 5) {
      this.s5Train.position.x = sx - 6.8 + smooth(u) * 6.5;
      this.s5Plug.position.x = sx - 3.2 + smooth(u) * 6.2;
      const comp = 0.75 + u * 0.65;
      this.s5Plug.scale.set(1.2 - u * 0.4, comp, comp);
      (this.s5Plug.material as THREE.MeshBasicMaterial).color.set(u > 0.68 ? "#ef4444" : "#f59e0b");
      const bu = clamp01((u - 0.72) * 3.5);
      this.s5BoomRing.visible = bu > 0;
      this.s5BoomRing.scale.setScalar(0.5 + bu * 2.2);
      this.s5AirSign.visible = u <= 0.55;
      this.s5BoomSign.visible = u > 0.55;
    } else if (shotId === 6) {
      const du = clamp01((u - 0.15) / 0.55);
      this.s6Kingfisher.position.y = 1.95 - smooth(du) * 1.95;
      this.s6Kingfisher.position.x = sx + 0.72 + smooth(du) * 0.30;
      this.s6Kingfisher.visible = du < 0.96;
      const ru = clamp01((u - 0.62) * 2.5);
      this.s6Ripples.forEach((rp, idx) => {
        rp.visible = ru > 0;
        rp.scale.setScalar(0.5 + ru * (1.2 + idx * 0.4));
        (rp.material as THREE.MeshBasicMaterial).opacity = (1 - ru) * 0.85;
      });
    } else if (shotId === 7) {
      this.s7WireBeak.visible = u < 0.48;
      this.s7Train.position.x = sx - 1.8 + smooth(u) * 2.2;
      this.s7Ribbons.forEach((rib, idx) => {
        rib.visible = u >= 0.35;
        rib.position.x = Math.sin(f * 0.25 + idx) * 0.15;
      });
    } else if (shotId === 8) {
      this.s8Train.position.x = sx - 4.8 + smooth(u) * 9.5;
      this.s8Motes.forEach((m, idx) => {
        m.position.y = 1.4 + (idx % 3) * 0.55 + Math.sin(f * 0.08 + idx) * 0.18;
      });
    }

    // Update camera
    const c = camAt(shotId, f);
    camera.position.set(...c.pos);
    camera.fov = c.fov;
    camera.updateProjectionMatrix();
    const target = new THREE.Vector3(...c.look);
    camera.lookAt(target);
    if (c.roll) camera.rotation.z += c.roll;

    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    this.cast.update(shotId, f, { pos: camera.position.clone(), right, sun: this.sun.position.clone() }, 1920);
    return target;
  }
}
