// Broughton Suspension Bridge 3D Environment & Harmonic Physics Engine (world.ts)
//   - River Irwell Channel with stone quays, approach roads, sloped grass banks, and expanding water foam rings
//   - 24-meter Suspension Bridge with masonry pier towers, 16 hinged deck segments, catenary chains & suspenders
//   - Standing wave harmonic resonance driven by 126 BPM marching soldiers
//   - Anchor bolt ballistic shear & 8-segment bridge deck hinge collapse into river
//   - Shot 6 Night-Blue cutaway with animated playground swing & glowing HDR resonance nodes
//   - Shot 7 Warning signpost with animated nail driven by 3 mallet strikes
//   - Shot 8 Seamless Loop Reset restoring bridge to intact level for Frame 1659 -> Frame 0 match-glide
import * as THREE from "three";
import {
  buildSuspensionBridge, buildRiverChannel, buildPlaygroundSwing, buildWarningSignPost,
  buildMarketStall, buildWoodenCart, BridgeRig,
} from "./props3d";
import { LIGHTS, LOOK, Mode, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { stoneHD, grassHD, brick, cloudHD, ctex, rep } from "./paint";
import { Pool, Actor, Fx, stageAt } from "./cast";
import { FPS, SHOTS, camAt, smooth, clamp01, ShotDef } from "./story";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const discTex = () => ctex("sunDisc", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 16, 128, 128, 120);
  gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, "#fff8e0"); gr.addColorStop(0.75, "rgba(255,230,160,0.65)"); gr.addColorStop(1, "rgba(255,200,100,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 126);
  gr.addColorStop(0, "rgba(255,240,210,0.65)"); gr.addColorStop(0.45, "rgba(255,205,150,0.22)"); gr.addColorStop(1, "rgba(255,180,120,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 28, 260);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<Mode, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];

  // 3D Historical & Narrative Assets
  bridge: BridgeRig;
  river: { group: THREE.Group; waterMesh: THREE.Mesh; splashRings: THREE.Mesh[] };
  swing: { group: THREE.Group; pivot: THREE.Group; pushArrow: THREE.Mesh };
  signPost: { group: THREE.Group; nail: THREE.Mesh; board: THREE.Mesh };

  constructor() {
    const R = this.root;

    // 1. Sky Dome Shader
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);

    // 2. Sun & Golden Halo
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(5.5, 4.0, 2.2), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 4;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }

    // 3. Directional & Hemispheric Lights
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff4e2", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);

    // 4. Stylized 2D Procedural Clouds
    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
    };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4, d = 420 + (i % 3) * 50;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: false }));
      const w = 110 + (i % 3) * 28;
      m.position.set(Math.cos(a) * d, 95 + (i % 3) * 32, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // 5. River Irwell Water Channel, Quays & Splash Foam Rings
    this.river = buildRiverChannel();
    R.add(this.river.group);

    // 6. Broughton Suspension Bridge (twin masonry towers, 16 hinged segments, chains, bolt)
    this.bridge = buildSuspensionBridge();
    R.add(this.bridge.group);

    // 7. Shot 6 Playground Swing Metaphor
    this.swing = buildPlaygroundSwing();
    this.swing.group.position.set(-13.80, 0, -18.0);
    R.add(this.swing.group);

    // 8. Shot 7 Warning Signpost ('BREAK STEP ON BRIDGES')
    this.signPost = buildWarningSignPost(1.85, -13.90);
    R.add(this.signPost.group);

    // 9. Background 1830s Town Houses & Riverbank Props
    this.buildBackgroundTown(R);
  }

  async initAssets() {
    // Optional CC0 GLB asset loader hook
  }

  private buildBackgroundTown(parent: THREE.Group) {
    const mBrick = twoTone(new THREE.MeshLambertMaterial({ map: rep(brick(), 6, 8) }));
    const mStone = twoTone(new THREE.MeshLambertMaterial({ map: rep(stoneHD("wallHD"), 4, 4) }));
    const mRoofSlate = twoTone(new THREE.MeshLambertMaterial({ color: "#334155" }));
    const mRoofTile = twoTone(new THREE.MeshLambertMaterial({ color: "#991b1b" }));

    // English riverside brick & stone houses along BOTH banks (z = 22..34 and z = -28..-22)
    const houseConfigs = [
      // North / Far Bank (z = 22..34)
      { x: -22, z: 25, w: 8.5, h: 9.5, d: 7, roof: mRoofSlate, mat: mBrick },
      { x: -12, z: 28, w: 9.0, h: 10.0, d: 8, roof: mRoofTile, mat: mStone },
      { x: 0,   z: 31, w: 8.5, h: 9.0, d: 7, roof: mRoofSlate, mat: mBrick },
      { x: 12,  z: 27, w: 9.0, h: 10.5, d: 7.5, roof: mRoofTile, mat: mStone },
      { x: 22,  z: 25, w: 8.5, h: 9.0, d: 7, roof: mRoofSlate, mat: mBrick },
      { x: -32, z: 29, w: 9.5, h: 11.0, d: 8, roof: mRoofTile, mat: mStone },
      { x: 32,  z: 28, w: 9.0, h: 10.0, d: 8, roof: mRoofSlate, mat: mBrick },

      // South / Near Bank (z = -28..-22)
      { x: 14,  z: -24, w: 8.5, h: 9.5, d: 7, roof: mRoofSlate, mat: mBrick },
      { x: 24,  z: -25, w: 9.0, h: 10.5, d: 8, roof: mRoofTile, mat: mStone },
      { x: 34,  z: -27, w: 8.5, h: 9.0, d: 7, roof: mRoofSlate, mat: mBrick },
      { x: -27, z: -26, w: 9.0, h: 10.0, d: 8, roof: mRoofTile, mat: mBrick },
      { x: -36, z: -28, w: 8.5, h: 9.0, d: 7, roof: mRoofSlate, mat: mStone },
    ];

    for (const cfg of houseConfigs) {
      const house = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), cfg.mat);
      house.position.set(cfg.x, cfg.h * 0.5, cfg.z);
      house.castShadow = true; house.receiveShadow = true;

      const roof = new THREE.Mesh(new THREE.ConeGeometry(cfg.w * 0.72, 3.4, 4), cfg.roof);
      roof.position.set(cfg.x, cfg.h + 1.7, cfg.z);
      roof.rotation.y = Math.PI * 0.25;
      roof.castShadow = true;

      parent.add(house, roof);
    }

    // Stylized Riverside & Park Zone Trees
    const mBark = twoTone(new THREE.MeshLambertMaterial({ color: "#5c3a21" }));
    const mLeafA = twoTone(new THREE.MeshLambertMaterial({ color: "#3f6d2e" }));
    const mLeafB = twoTone(new THREE.MeshLambertMaterial({ color: "#548d38" }));
    const spG = new THREE.SphereGeometry(1, 14, 10);
    const trG = new THREE.CylinderGeometry(0.22, 0.38, 3.2, 8).translate(0, 1.6, 0);

    const addTree = (tx: number, tz: number, scale = 1.0) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trG, mBark);
      trunk.castShadow = true;
      tree.add(trunk);

      const leafClusters = [
        { ox: 0, oy: 4.2, oz: 0, r: 1.85, mat: mLeafA },
        { ox: -1.0, oy: 3.7, oz: 0.5, r: 1.35, mat: mLeafB },
        { ox: 1.0, oy: 3.8, oz: -0.4, r: 1.4, mat: mLeafA },
        { ox: 0.1, oy: 5.1, oz: 0.1, r: 1.3, mat: mLeafB },
      ];
      for (const c of leafClusters) {
        const leaf = new THREE.Mesh(spG, c.mat);
        leaf.position.set(c.ox, c.oy, c.oz);
        leaf.scale.set(c.r, c.r * 0.9, c.r);
        leaf.castShadow = true;
        tree.add(leaf);
      }
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(scale);
      parent.add(tree);
    };

    // Trees on North Bank (z = 22..34)
    for (const [tx, tz, ts] of [
      [-17, 24, 1.1], [-6, 26, 0.95], [6, 26, 1.05], [17, 24, 1.0], [27, 26, 1.15], [-27, 27, 1.1],
    ] as const) addTree(tx, tz, ts);

    // Trees on South Bank (z = -28..-22)
    for (const [tx, tz, ts] of [
      [8, -24, 1.05], [19, -25, 0.95], [28, -26, 1.1], [-5, -24, 1.0], [-22, -27, 1.1],
    ] as const) addTree(tx, tz, ts);

    // Trees around Park Zone (x = -18..-10, z = -22..-14)
    for (const [tx, tz, ts] of [
      [-11, -16, 1.0], [-17, -15, 1.1], [-12, -21, 0.95], [-18, -20, 1.15], [-15, -22, 1.05], [-10, -19, 0.9],
    ] as const) addTree(tx, tz, ts);

    const cart = buildWoodenCart();
    cart.position.set(-6.5, 0, -17.5);
    cart.rotation.y = 0.45;
    parent.add(cart);

    const stall = buildMarketStall("#1e3a8a", "#f8fafc");
    stall.position.set(7.5, 0, -18.2);
    stall.rotation.y = -0.35;
    parent.add(stall);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    const c = camAt(id, Math.floor((s.a + s.b) * 0.5));
    let fx = c.look[0] - c.pos[0], fz = c.look[2] - c.pos[2];
    const fn = Math.hypot(fx, fz) || 1; fx /= fn; fz /= fn;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);

    // Camera grammar & DOF focus target
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.15; cam.far = 1200; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    // Sun & Ambient Lighting
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = s.light === "golden" ? Math.max(24, dist * 1.2 + 8) : THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 65);
    this.sun.position.copy(focus).addScaledVector(sunDir, 140); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 10; sc.far = 320; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    // Custom Cel-Shading & Toon Ink Uniforms
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // Sky Dome & Fog Updates
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;

    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 700);
      this.sunDisc.scale.setScalar(2 * 700 * Math.tan(THREE.MathUtils.degToRad(1.8)));
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 700 * Math.tan(THREE.MathUtils.degToRad(22)));
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }

    // River surface scrolling
    this.river.waterMesh.position.x = (t * 0.08) % 2.0;

    // 1. Standing-Wave Bridge Deck & Collapse Physics
    const isCollapsed = id === 5 || id === 7;
    const isCutaway = id === 6;
    const stepFreq = 2.1 * Math.PI; // 126 BPM march
    const waveAmp = id === 1 ? 0.08
      : id === 2 ? 0.06 + 0.18 * smooth((f - s.a) / (s.b - s.a))
      : id === 4 ? 0.24 + 0.30 * smooth((f - s.a) / (s.b - s.a))
      : id === 6 ? 0.32
      : 0.02;

    const collapseU = id === 5 ? smooth((f - (s.a + 8)) / 22) : id === 7 ? 1.0 : 0.0;

    this.bridge.deckSegs.forEach((seg, idx) => {
      const zc = -11.25 + idx * 1.5;
      const halfSine = Math.cos((Math.PI * zc) / 24);
      const bounce = waveAmp * halfSine * Math.sin(stepFreq * t);
      if (isCollapsed && idx < 8) {
        // Collapsed near half submerges down to the riverbed (y = -1.30m)!
        seg.position.y = 0.85 - collapseU * 2.15;
        seg.rotation.x = collapseU * 0.08;
      } else {
        seg.position.y = 0.85 + bounce;
        seg.rotation.x = (waveAmp * (Math.PI / 24) * Math.sin((Math.PI * zc) / 24) * Math.sin(stepFreq * t));
      }
    });

    // 2. Sync Catenary Chains, Suspender Rods & Shot 6 HDR Resonance Orbs
    this.bridge.chainMarkers.forEach((cm, idx) => {
      const u = cm.z / 12; // -1 .. +1
      const catenaryY = 1.65 + 4.25 * (u * u);
      const segY = this.bridge.deckSegs[idx % 16].position.y;
      const dy = segY - 0.85;
      cm.mesh.position.set(cm.side, catenaryY + dy * 0.85, cm.z);
      cm.mesh.rotation.x = Math.PI / 2 - Math.atan(0.70 * u);

      const rod = this.bridge.rods[idx];
      const rodLen = Math.max(0.2, (catenaryY + dy * 0.85) - (segY + 0.1));
      rod.mesh.scale.set(1, rodLen, 1);
      rod.mesh.position.set(cm.side, segY + 0.1 + rodLen * 0.5, cm.z);

      const orb = this.bridge.resonanceWave[idx];
      orb.visible = isCutaway;
      if (isCutaway) {
        orb.position.set(cm.side, catenaryY + dy * 1.15, cm.z);
        const pulse = 1 + 0.35 * Math.sin(stepFreq * t + idx * 0.4);
        orb.scale.setScalar(pulse);
      }
    });

    // 3. Shot 5 Anchor Bolt Shear, Whipping Backstay & Expanding Water Splash Rings
    const dtSnap = id === 5 ? Math.max(0, (f - (s.a + 2)) / FPS) : 0;
    this.bridge.boltWhole.visible = !isCollapsed || (id === 5 && dtSnap <= 0.02);
    this.bridge.boltHalfA.visible = this.bridge.boltHalfB.visible = id === 5 && dtSnap > 0.02 && dtSnap < 1.4;
    if (this.bridge.boltHalfA.visible) {
      this.bridge.boltHalfA.position.set(-2.15 - dtSnap * 1.4, 1.25 + 6.2 * dtSnap - 9.0 * dtSnap * dtSnap, -16.1 - dtSnap * 1.2);
      this.bridge.boltHalfB.position.set(-2.15 + dtSnap * 1.6, 1.25 + 5.4 * dtSnap - 9.0 * dtSnap * dtSnap, -16.1 + dtSnap * 0.9);
      this.bridge.boltHalfA.rotation.set(dtSnap * 18, dtSnap * 12, 0);
      this.bridge.boltHalfB.rotation.set(-dtSnap * 16, dtSnap * 14, 0);
    }
    this.bridge.whipChain.rotation.x = isCollapsed ? Math.min(1.15, collapseU * 1.15 + Math.sin(dtSnap * 16) * Math.exp(-dtSnap * 3) * 0.35) : 0;

    this.river.splashRings.forEach((ring, i) => {
      const showSplash = (id === 5 && dtSnap > 0.35) || id === 7;
      ring.visible = showSplash;
      if (showSplash) {
        const cyc = ((t * 1.4 + i * 0.22) % 1);
        ring.scale.setScalar(0.5 + cyc * 3.2);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.75;
      }
    });

    // 4. Shot 6 Playground Swing Metaphor & Shot 7 Hammered Warning Sign
    this.swing.group.visible = isCutaway;
    if (isCutaway) {
      this.swing.group.position.set(-13.80, 0.0, -18.0);
      const swAngle = Math.sin(stepFreq * t) * 0.65;
      this.swing.pivot.rotation.x = swAngle;
      this.swing.pushArrow.visible = swAngle < -0.35; // Glows bright gold right at the top of the back arc!
    }

    this.signPost.group.visible = id === 7 || id === 8;
    if (id === 7) {
      const hitProgress = smooth((f - (s.a + 18)) / 35);
      this.signPost.nail.position.z = -0.16 + hitProgress * 0.11;
    } else if (id === 8) {
      this.signPost.nail.position.z = -0.05;
    }

    // ==============================================================
    // 2D Character Staging & Billboard Binding
    // ==============================================================
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stageAt(id, f, { pos: cam.position, right, sun: sunDir });
    let ai = 0;
    const usedA: Actor[] = [];
    for (const p of st.places) {
      const a = this.actor(ai++);
      const sc2 = p.scale ?? 1;
      a.r = this.pool.req(p.key, p.size[0], p.size[1], p.size[2], p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      a.mesh.scale.set(sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      usedA.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;

    let fi = 0;
    const usedF: Fx[] = [];
    for (const p of st.fx) {
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      usedF.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    this.pool.flush();
    for (const a of usedA) a.bind();
    for (const e of usedF) e.bind();

    return focus;
  }
}
