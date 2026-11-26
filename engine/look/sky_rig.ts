// Shared Engine: Three-Act Sky Dome, Clouds, Sun Disc & Shadow-Sun Rig (engine/look/sky_rig.ts)
import * as THREE from "three";
import { LIGHTS, LOOK, Mode, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { cloudHD, ctex } from "./paint";
import { NOINK } from "./ink";
import { ShotDef } from "../camera/takes_api";
import { Cam } from "../camera/camera";

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
});

const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,240,210,0.65)");
  gr.addColorStop(0.45, "rgba(255,205,150,0.22)");
  gr.addColorStop(1, "rgba(255,180,120,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
});

export class SkyLightingRig {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 28, 260);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private cloudMaps: Record<Mode, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sunCache = new Map<number, THREE.Vector3>();

  constructor(root: THREE.Group) {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() },
        c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() },
        e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), this.skyMat);
    this.sky.renderOrder = -1;
    this.sky.frustumCulled = false;
    this.sky.layers.set(NOINK);
    root.add(this.sky);

    this.sunDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(5.5, 4.0, 2.2), fog: false, depthWrite: false })
    );
    this.sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false,
        transparent: true, blending: THREE.AdditiveBlending,
      })
    );
    this.sunDisc.renderOrder = -0.5;
    this.sunHalo.renderOrder = 4;
    for (const m of [this.sunDisc, this.sunHalo]) {
      m.frustumCulled = false;
      m.layers.set(NOINK);
      root.add(m);
    }

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff4e2", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    root.add(this.hemi, this.sun, this.sun.target);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
    };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const d = 420 + (i % 3) * 50;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: false })
      );
      const w = 110 + (i % 3) * 28;
      m.position.set(Math.cos(a) * d, 95 + (i % 3) * 32, Math.sin(a) * d);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      root.add(m);
    }
  }

  private shotSun(s: ShotDef, midCam: Cam, L: LightPreset): THREE.Vector3 {
    let v = this.sunCache.get(s.id);
    if (v) return v;
    let fx = midCam.look[0] - midCam.pos[0];
    let fz = midCam.look[2] - midCam.pos[2];
    const fn = Math.hypot(fx, fz) || 1;
    fx /= fn;
    fz /= fn;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az);
    const el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az);
    const hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(s.id, v);
    return v;
  }

  /** Synchronizes sky, directional shadow sun, fog, TONE & CHAR uniforms for the current frame. */
  apply(s: ShotDef, cam: THREE.PerspectiveCamera, scene: THREE.Scene, midCam: Cam, lookOverride?: Partial<LightPreset>): { sunDir: THREE.Vector3; preset: LightPreset } {
    const base = LIGHTS[s.light];
    const L: LightPreset = lookOverride ? { ...base, ...lookOverride } : base;
    const K = LOOK[s.light];
    const focus = new THREE.Vector3(...midCam.look);
    const dist = cam.position.distanceTo(focus);

    const sunDir = this.shotSun(s, midCam, L);
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;

    const Rr = s.light === "golden" ? Math.max(24, dist * 1.2 + 8) : THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 65);
    this.sun.position.copy(focus).addScaledVector(sunDir, 140);
    this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr;
    sc.near = 10; sc.far = 320;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;

    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);

    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;
    scene.background = null;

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

    return { sunDir, preset: L };
  }
}
