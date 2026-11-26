// Shared Engine: Declarative Take & Shot Sequence API (engine/camera/takes_api.ts)
import * as THREE from "three";
import { Mode } from "../look/lights";
import { V3, clamp01 } from "../core/clock";
import { Cam, Key, dolly, pushK } from "./camera";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: Mode;
  sunAz?: number;
  sunEl?: number;
  note: string;
  /** Optional flags for Phase 2 framing checker (e.g., characters entering from frame edge). */
  allowEdgeEntry?: boolean;
};

export type DofRule = {
  a: number;
  b: number;
  cInf: number;
  focus?: (f: number) => V3;
};

export type LayerItem = {
  id: number;
  alpha: number;
  frameOverride?: number;
};

export interface TimelineConfig {
  total: number;
  shots: ShotDef[];
  flashAt?: number;
  xfade?: Record<number, number>;
  loopXfadeStart?: number;
}

/** Finds active shot at frame `f`. */
export function shotAt(shots: ShotDef[], f: number): ShotDef {
  return shots.find((s) => f >= s.a && f < s.b) ?? shots[shots.length - 1];
}

/** Resolves shot compositing layers including seamless loop crossfade & scene crossfades. */
export function layersAt(cfg: TimelineConfig, f: number): LayerItem[] {
  if (cfg.loopXfadeStart !== undefined && f >= cfg.loopXfadeStart) {
    const alpha = clamp01((f - cfg.loopXfadeStart + 2) / Math.max(1, cfg.total - cfg.loopXfadeStart));
    const lastId = cfg.shots[cfg.shots.length - 1].id;
    return [{ id: lastId, alpha: 1 }, { id: cfg.shots[0].id, alpha, frameOverride: 0 }];
  }
  if (cfg.xfade) {
    for (const s of cfg.shots) {
      const x = cfg.xfade[s.id];
      if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
        return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
      }
    }
  }
  return [{ id: shotAt(cfg.shots, f).id, alpha: 1 }];
}

/** Evaluates thin-lens Depth-of-Field rule for frame `f`. */
export function dofAt(rules: DofRule[], f: number): DofRule {
  return rules.find((d) => f >= d.a && f < d.b) ?? { a: 0, b: 99999, cInf: 0 };
}

/** Helper to define a push-in camera take cleanly without boilerplate. */
export function pushTake(
  fStart: number,
  pos: V3,
  look: V3,
  opts: { rate?: number; punch?: number; fov?: number; roll?: number; dur?: number; cut?: boolean } = {}
): Key {
  const { rate = 0.0022, punch = 0, fov = 40, roll = 0, dur, cut } = opts;
  return {
    f: fStart,
    dur,
    cut,
    s: (f: number) => dolly(pos, look, pushK(f, fStart, rate, punch), { fov, roll }),
  };
}

/** Applies solved Cam state directly to a Three.js PerspectiveCamera. */
export function applyCameraToThree(c: Cam, camera: THREE.PerspectiveCamera): void {
  camera.position.set(...c.pos);
  camera.lookAt(...c.look);
  if (Math.abs(c.roll) > 1e-5) camera.rotateZ(c.roll);
  if (Math.abs(camera.fov - c.fov) > 1e-3) {
    camera.fov = c.fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
}
