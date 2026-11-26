// Shared Engine: WebGL + 7-Pass Post-Processing + Window.OP Capture Contract (engine/look/renderer.ts)
import * as THREE from "three";
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction,
} from "postprocessing";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES } from "./grade";
import { Mode } from "./lights";
import { buildCaptionChunks, drawCaption, WordItem, CapChunk } from "./captions";
import { FPS } from "../core/clock";
import { ShotDef, DofRule, TimelineConfig, layersAt, dofAt } from "../camera/takes_api";

export interface ShortWorldHooks {
  root: THREE.Group;
  initAssets?: () => Promise<void>;
  update: (shotId: number, f: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene) => THREE.Vector3;
}

export interface ShortAppConfig {
  world: ShortWorldHooks;
  timeline: TimelineConfig;
  dofRules: DofRule[];
  setVoiceEnvelope: (env: number[]) => void;
  getActorLandmarks?: () => unknown[];
}

declare global {
  interface Window {
    OP: {
      ready: boolean;
      bootError?: string;
      duration: () => number;
      totalFrames: () => number;
      shots: () => { id: number; a: number; b: number; light: string; note: string }[];
      captions: () => CapChunk[];
      drawFrame: (f: number) => void;
      frameJpeg: (f: number, quality?: number, burnLabel?: boolean) => string;
      inspectFrame?: (f: number) => {
        cameraPos: [number, number, number];
        cameraFov: number;
        shotId: number;
        actors: unknown[];
      };
    };
  }
}

export function mountShortApp(cfg: ShortAppConfig): void {
  const Q = new URLSearchParams(location.search);
  const SCALE = +(Q.get("scale") || 1);
  const SHOW_CAPTIONS = Q.get("captions") !== "0";
  const W = Math.round(1080 * SCALE);
  const H = Math.round(1920 * SCALE);

  const outCanvas = document.getElementById("cv") as HTMLCanvasElement;
  outCanvas.width = W;
  outCanvas.height = H;
  const outCtx = outCanvas.getContext("2d")!;

  const glCanvas = document.createElement("canvas");
  glCanvas.width = W;
  glCanvas.height = H;

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: false,
    stencil: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.15, 1200);
  scene.add(cfg.world.root);

  const makeBloom = () => {
    const b = new BloomEffect({
      blendFunction: BlendFunction.ADD,
      intensity: 0.52,
      luminanceThreshold: 1.0,
      luminanceSmoothing: 0.2,
      mipmapBlur: true,
      levels: 6,
      radius: 0.6,
    });
    const mip = b.mipmapBlurPass;
    const origSetSize = mip.setSize.bind(mip);
    mip.setSize = (w: number, h: number) => origSetSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
    return b;
  };

  const inkPass = new InkPass(scene, camera);
  const lensBlur = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
  const bloomEffect = makeBloom();
  const toneEffect = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const gradeEffect = new GradeEffect(GRADES.day, 1.0);

  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: 4,
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(inkPass);
  composer.addPass(new EffectPass(camera, lensBlur.pre));
  composer.addPass(new EffectPass(camera, lensBlur.main));
  composer.addPass(new EffectPass(camera, bloomEffect, toneEffect, gradeEffect));
  composer.setSize(W, H);

  const fwd = new THREE.Vector3();
  const fpt = new THREE.Vector3();
  const { timeline, dofRules } = cfg;

  function renderShotLayer(shotId: number, f: number) {
    const target = cfg.world.update(shotId, f, camera, scene);
    noInkFallback(cfg.world.root);
    const d = dofAt(dofRules, f);
    camera.getWorldDirection(fwd);
    if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
    lensBlur.focus = Math.max(0.3, fpt.sub(camera.position).dot(fwd));
    lensBlur.cInf = d.cInf;
    const shotObj = timeline.shots.find((s) => s.id === shotId) ?? timeline.shots[0];
    gradeEffect.setMode(shotObj.light as Mode);
    composer.render(1 / FPS);
  }

  let chunks: CapChunk[] = [];

  function drawFrame(fInput: number) {
    const f = Math.max(0, Math.min(timeline.total - 1, Math.round(fInput)));
    const t = f / FPS;
    const layers = layersAt(timeline, f);

    outCtx.globalAlpha = 1;
    outCtx.fillStyle = "#cfe3f2";
    outCtx.fillRect(0, 0, W, H);

    for (const l of layers) {
      renderShotLayer(l.id, l.frameOverride ?? f);
      outCtx.globalAlpha = l.alpha;
      outCtx.drawImage(glCanvas, 0, 0, W, H);
    }
    outCtx.globalAlpha = 1;

    if (timeline.flashAt !== undefined && f >= timeline.flashAt && f < timeline.flashAt + 4) {
      const fl = [1.0, 0.75, 0.45, 0.20][f - timeline.flashAt];
      outCtx.fillStyle = `rgba(255,255,255,${fl})`;
      outCtx.fillRect(0, 0, W, H);
    }

    if (SHOW_CAPTIONS && chunks.length > 0) {
      drawCaption(outCtx, chunks, t, W, H);
    }
  }

  window.OP = {
    ready: false,
    duration: () => timeline.total / FPS,
    totalFrames: () => timeline.total,
    shots: () => timeline.shots.map((s: ShotDef) => ({ id: s.id, a: s.a, b: s.b, light: s.light, note: s.note })),
    captions: () => chunks,
    drawFrame,
    frameJpeg: (f: number, quality = 0.92, burnLabel = false) => {
      drawFrame(f);
      if (burnLabel) {
        const k = H / 1920;
        outCtx.save();
        outCtx.fillStyle = "rgba(0,0,0,0.78)";
        outCtx.fillRect(0, 0, Math.round(330 * k), Math.round(86 * k));
        outCtx.fillStyle = "#ffd84a";
        outCtx.font = `700 ${Math.round(46 * k)}px monospace`;
        outCtx.textBaseline = "middle";
        outCtx.fillText(`f${f} (${(f / FPS).toFixed(2)}s)`, Math.round(14 * k), Math.round(44 * k));
        outCtx.restore();
      }
      return outCanvas.toDataURL("image/jpeg", quality);
    },
  };

  (async () => {
    try {
      if (cfg.world.initAssets) await cfg.world.initAssets();
      const [rw, re] = await Promise.all([
        fetch("./data/words.json").catch(() => null),
        fetch("./data/voice_env.json").catch(() => null),
      ]);
      if (rw && rw.ok) chunks = buildCaptionChunks((await rw.json()) as WordItem[]);
      if (re && re.ok) cfg.setVoiceEnvelope((await re.json()) as number[]);
      drawFrame(0);
      window.OP.ready = true;
    } catch (err: unknown) {
      window.OP.bootError = err instanceof Error ? err.stack || err.message : String(err);
    }
  })();
}
