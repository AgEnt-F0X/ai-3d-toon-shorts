// Environment Kit: Early 1900s Grocery Store Counter, Crates & Shelves (engine/kits/grocery_store/index.ts)
import * as THREE from "three";
import { SolidBox, boxFromBounds } from "../../core/solids";
import { planksHD, beamHD, brick, rep } from "../../look/paint";
import { buildBarrelCluster } from "../props3d";
import { Batch, V, boxGeo, lam } from "../geometry";

export interface GroceryStoreResult {
  group: THREE.Group;
  solids: SolidBox[];
  floorY: number;
}

export function buildGroceryStoreKit(): GroceryStoreResult {
  const group = new THREE.Group();
  const solids: SolidBox[] = [];

  const mFloor = lam("gr_floor", () => ({ map: rep(planksHD(), 6, 6) }));
  const mWall = lam("gr_wall", () => ({ color: "#ece0c6" }));
  const mBrick = lam("gr_brick", () => ({ map: rep(brick(), 2, 2) }));
  const mWood = lam("gr_wood", () => ({ map: beamHD() }));
  const mBrass = lam("gr_brass", () => ({ color: "#d4a63b" }));
  const mProduce = lam("gr_produce", () => ({ color: "#d95b38" }));
  const mGreens = lam("gr_greens", () => ({ color: "#4f8c42" }));

  const b = new Batch();
  // Wooden floorboards
  b.add(boxGeo(V(-8, -0.2, -8), V(8, 0, 8), 3, false), mFloor);
  // Back & side plaster/brick walls (leave -Z camera side open!)
  b.add(boxGeo(V(-7.5, 0, 4.2), V(7.5, 4.8, 4.6), 2, false), mWall);
  b.add(boxGeo(V(-7.8, 0, -7.5), V(-7.2, 4.8, 4.6), 2, false), mBrick);
  b.add(boxGeo(V(7.2, 0, -7.5), V(7.8, 4.8, 4.6), 2, false), mBrick);

  // Main wooden checkout counter (x = -2.2 .. +2.2, z = -0.35 .. +0.45, h = 0.96)
  b.add(boxGeo(V(-2.2, 0, -0.35), V(2.2, 0.96, 0.45), 1.5, false), mWood);
  // Brass counter-top scale base (kept offset to x = +1.35 so center character face is never occluded!)
  b.add(boxGeo(V(1.15, 0.96, -0.15), V(1.65, 1.24, 0.25), 1, true), mBrass);

  // Rear shelving unit along back wall
  b.add(boxGeo(V(-5.4, 0, 3.2), V(5.4, 2.8, 4.1), 1.5, false), mWood);
  for (let sy = 0.7; sy <= 2.3; sy += 0.75) {
    for (let sx = -4.6; sx <= 4.6; sx += 1.1) {
      b.add(boxGeo(V(sx - 0.25, sy, 3.35), V(sx + 0.25, sy + 0.35, 3.75), 1, true), sx % 2 === 0 ? mProduce : mGreens);
    }
  }

  // Foreground side produce crate display (x = -4.2 .. -2.7)
  b.add(boxGeo(V(-4.2, 0, -1.8), V(-2.8, 0.75, -0.4), 1, false), mWood);
  b.add(boxGeo(V(-4.05, 0.75, -1.65), V(-2.95, 0.95, -0.55), 1, true), mProduce);

  b.build(group, true);

  const barrels = buildBarrelCluster(3.6, 1.8);
  group.add(barrels);

  solids.push(boxFromBounds("grocery_counter", -2.2, 0, -0.35, 2.2, 0.96, 0.45, { occludesActors: false }));
  solids.push(boxFromBounds("counter_scale", 1.15, 0.96, -0.15, 1.65, 1.26, 0.25, { occludesActors: true }));
  solids.push(boxFromBounds("rear_shelves", -5.4, 0, 3.2, 5.4, 2.8, 4.1));
  solids.push(boxFromBounds("produce_crates", -4.2, 0, -1.8, -2.8, 0.95, -0.4));
  solids.push(boxFromBounds("back_wall", -7.5, 0, 4.2, 7.5, 4.8, 4.6));
  solids.push(boxFromBounds("barrels_east", 2.9, 0, 1.1, 4.3, 1.2, 2.5));

  return { group, solids, floorY: 0 };
}
