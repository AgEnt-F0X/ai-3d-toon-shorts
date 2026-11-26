// Shared Engine: Solid AABB Bounds & Deterministic Collision Math (engine/core/solids.ts)
import { V3 } from "./clock";

export interface SolidBox {
  id: string;
  min: [number, number, number];
  max: [number, number, number];
  blocksCamera?: boolean;
  blocksCharacters?: boolean;
  /** If true, raycast framing occlusion checks treat this solid as an occluding prop/wall. */
  occludesActors?: boolean;
}

/** Returns true if point p lies inside SolidBox expanded horizontally by `radius`. */
export function pointInsideBox(
  p: [number, number, number],
  box: SolidBox,
  radius = 0.25
): boolean {
  return (
    p[0] > box.min[0] - radius && p[0] < box.max[0] + radius &&
    p[1] > box.min[1]          && p[1] < box.max[1] &&
    p[2] > box.min[2] - radius && p[2] < box.max[2] + radius
  );
}

/** Creates an axis-aligned SolidBox from bottom-center position [x, y_base, z] and dimensions [w, h, d]. */
export function boxFromBaseCenter(
  id: string,
  baseCenter: V3,
  size: V3,
  opts: Partial<Omit<SolidBox, "id" | "min" | "max">> = {}
): SolidBox {
  const hw = size[0] * 0.5;
  const hd = size[2] * 0.5;
  return {
    id,
    min: [baseCenter[0] - hw, baseCenter[1], baseCenter[2] - hd],
    max: [baseCenter[0] + hw, baseCenter[1] + size[1], baseCenter[2] + hd],
    blocksCamera: true,
    blocksCharacters: true,
    occludesActors: true,
    ...opts,
  };
}

/** Creates an axis-aligned SolidBox from arbitrary opposite corners, auto-normalizing min <= max. */
export function boxFromBounds(
  id: string,
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number,
  opts: Partial<Omit<SolidBox, "id" | "min" | "max">> = {}
): SolidBox {
  return {
    id,
    min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)],
    max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)],
    blocksCamera: true,
    blocksCharacters: true,
    occludesActors: true,
    ...opts,
  };
}

/**
 * Slab-method ray-AABB intersection test.
 * Returns normalized hit fraction in [0, maxDist] (or exact distance along normalized `dir`), or null if no hit.
 */
export function rayIntersectsBox(
  origin: V3,
  dirNormalized: V3,
  maxDist: number,
  box: SolidBox,
  pad = 0.0
): number | null {
  let tmin = 0;
  let tmax = maxDist;
  for (let i = 0; i < 3; i++) {
    const bmin = box.min[i] - pad;
    const bmax = box.max[i] + pad;
    const d = dirNormalized[i];
    if (Math.abs(d) < 1e-8) {
      if (origin[i] < bmin || origin[i] > bmax) return null;
    } else {
      let t1 = (bmin - origin[i]) / d;
      let t2 = (bmax - origin[i]) / d;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin > 0.02 && tmin < maxDist ? tmin : null;
}

/** Returns all character-blocking boxes containing point p (e.g., actor waist/foot probe). */
export function findCharacterCollisions(
  pos: V3,
  solids: SolidBox[],
  radius = 0.25
): SolidBox[] {
  const hits: SolidBox[] = [];
  for (const b of solids) {
    if (b.blocksCharacters === false) continue;
    if (pointInsideBox(pos, b, radius)) hits.push(b);
  }
  return hits;
}

/** Returns all camera-blocking boxes containing camera position. */
export function findCameraCollisions(
  camPos: V3,
  solids: SolidBox[],
  radius = 0.15
): SolidBox[] {
  const hits: SolidBox[] = [];
  for (const b of solids) {
    if (b.blocksCamera === false) continue;
    if (pointInsideBox(camPos, b, radius)) hits.push(b);
  }
  return hits;
}
