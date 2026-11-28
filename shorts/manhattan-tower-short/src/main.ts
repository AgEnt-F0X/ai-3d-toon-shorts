// Main Entry Compositor (shorts/manhattan-tower-short/src/main.ts)
// Ensures ZERO burned-in subtitles (captions suppressed via ?captions=0 fallback + empty chunks).
import * as THREE from "three";
import { mountShortApp, ShortWorldHooks, ShortAppConfig } from "engine/look/renderer";
import { SkyLightingRig } from "engine/look/sky_rig";
import { Pool, Actor, Fx, renderPlacedActor, getActorLandmarks } from "engine/chars/rig";
import { applyCameraToThree, shotAt } from "engine/camera/takes_api";
import { buildProjectSet } from "./world";
import { stageAt, fxAt } from "./cast";
import { camAt, midCamForShot, DOF_RULES } from "./takes";
import { TIMELINE, SHOTS, FPS } from "./story";
import { PROJECT_LIGHTS } from "./look";

// Enforce zero burned-in subtitles even if renderer URL lacks ?captions=0
if (typeof location !== "undefined" && !location.search.includes("captions=0")) {
  const sep = location.search ? "&" : "?";
  try {
    history.replaceState(null, "", `${location.pathname}${location.search}${sep}captions=0`);
  } catch { /* ignore in non-browser contexts */ }
}

const worldRoot = new THREE.Group();
const skyRig = new SkyLightingRig(worldRoot);
const set = buildProjectSet();
worldRoot.add(set.root);

const castGroup = new THREE.Group();
worldRoot.add(castGroup);

const pool = new Pool();
const actorMap = new Map<string, Actor>();
const fxMap = new Map<string, Fx>();

function getActor(id: string): Actor {
  let a = actorMap.get(id);
  if (!a) {
    a = new Actor(castGroup);
    actorMap.set(id, a);
  }
  return a;
}

function getFx(id: string): Fx {
  let x = fxMap.get(id);
  if (!x) {
    x = new Fx(castGroup);
    fxMap.set(id, x);
  }
  return x;
}

let voiceEnv: number[] = [];
const lookTarget = new THREE.Vector3();
let lastPlacements: ReturnType<typeof stageAt> = [];

const worldHooks: ShortWorldHooks = {
  root: worldRoot,
  initAssets: set.initAssets,
  update: (shotId: number, f: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene) => {
    const sDef = SHOTS.find((s) => s.id === shotId) ?? shotAt(SHOTS, f);
    const camPose = camAt(shotId, f);
    applyCameraToThree(camPose, camera);
    skyRig.apply(sDef, camera, scene, midCamForShot(shotId), PROJECT_LIGHTS[sDef.light]);

    set.update(shotId, f);

    actorMap.forEach((a) => { a.mesh.visible = false; });
    fxMap.forEach((x) => { x.mesh.visible = false; });

    lastPlacements = stageAt(shotId, f, voiceEnv);
    const t = f / FPS;
    for (const p of lastPlacements) {
      renderPlacedActor(pool, getActor(p.id), p, t, camera.position);
    }

    const fxs = fxAt(shotId, f);
    for (const fxItem of fxs) {
      const fxObj = getFx(fxItem.id);
      fxObj.use(Boolean(fxItem.soft));
      fxObj.r = pool.req(fxItem.key, 500, 500, 1, fxItem.draw);
      fxObj.mesh.visible = true;
      fxObj.mesh.position.set(...fxItem.pos);
      fxObj.mesh.scale.setScalar(fxItem.scale);
      fxObj.mesh.lookAt(camera.position.x, fxItem.pos[1], camera.position.z);
    }

    pool.flush();
    for (const p of lastPlacements) getActor(p.id).bind();
    for (const fxItem of fxs) getFx(fxItem.id).bind();

    lookTarget.set(...camPose.look);
    return lookTarget;
  },
};

const appConfig: ShortAppConfig = {
  world: worldHooks,
  timeline: TIMELINE,
  dofRules: DOF_RULES,
  setVoiceEnvelope: (env: number[]) => {
    voiceEnv = env;
  },
  getActorLandmarks: () => lastPlacements.map((p) => getActorLandmarks(p)),
};

mountShortApp(appConfig);
