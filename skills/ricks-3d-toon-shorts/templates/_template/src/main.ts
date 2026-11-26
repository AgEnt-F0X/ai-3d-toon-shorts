// Entry Point Compositor (_template/src/main.ts)
import * as THREE from "three";
import { mountShortApp, ShortWorldHooks, ShortAppConfig } from "engine/look/renderer";
import { Pool, Actor, renderPlacedActor, getActorLandmarks } from "engine/chars/rig";
import { applyCameraToThree } from "engine/camera/takes_api";
import { buildProjectSet } from "./set";
import { stageAt } from "./stage";
import { SHOTS, solveTakeCamera, DOF_RULES } from "./takes";
import { TOTAL_FRAMES } from "./timeline";

const pool = new Pool();
const castGroup = new THREE.Group();
const actorMap = new Map<string, Actor>();

function getActor(id: string): Actor {
  let a = actorMap.get(id);
  if (!a) {
    a = new Actor(castGroup);
    actorMap.set(id, a);
  }
  return a;
}

let voiceEnv: number[] = [];
const set = buildProjectSet();
const worldRoot = new THREE.Group();
worldRoot.add(set.root);
worldRoot.add(castGroup);

const lookTarget = new THREE.Vector3();
let lastPlacements: ReturnType<typeof stageAt> = [];

const worldHooks: ShortWorldHooks = {
  root: worldRoot,
  initAssets: async () => {},
  update: (shotId: number, f: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene) => {
    if (set.update) set.update(f);

    // Hide all actors initially
    actorMap.forEach((act) => {
      act.mesh.visible = false;
    });

    lastPlacements = stageAt(f, voiceEnv);
    const t = f / 30.0;
    for (const p of lastPlacements) {
      const act = getActor(p.id);
      renderPlacedActor(pool, act, p, t, camera.position);
    }
    pool.flush();
    for (const p of lastPlacements) {
      getActor(p.id).bind();
    }

    const camPose = solveTakeCamera(f);
    applyCameraToThree(camPose, camera);

    lookTarget.set(...camPose.look);
    return lookTarget;
  },
};

const appConfig: ShortAppConfig = {
  world: worldHooks,
  timeline: {
    total: TOTAL_FRAMES,
    shots: SHOTS,
    flashAt: 135,
  },
  dofRules: DOF_RULES,
  setVoiceEnvelope: (env: number[]) => {
    voiceEnv = env;
  },
  getActorLandmarks: () => {
    return lastPlacements.map((p) => getActorLandmarks(p));
  },
};

mountShortApp(appConfig);
