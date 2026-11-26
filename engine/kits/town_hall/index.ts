// Environment Kit: 1689 Windsor Town Hall & English Market Square (engine/kits/town_hall/index.ts)
import * as THREE from "three";
import { SolidBox, boxFromBounds } from "../../core/solids";
import { stoneHD, cobbleHD, grassHD, planksHD, beamHD, brick, roofHD, rep } from "../../look/paint";
import { stoneArchZ, buildMarketStall, buildWoodenCart } from "../props3d";
import { Batch, V, boxGeo, quad, lam } from "../geometry";

export interface KitResult {
  group: THREE.Group;
  solids: SolidBox[];
  floorY: number;
}

export const TOWN_HALL_BEAM_Y = 4.25;
export const TOWN_HALL_UPPER_Y = 4.55;

export function buildTownHallKit(): KitResult {
  const group = new THREE.Group();
  const solids: SolidBox[] = [];

  const mCobble = lam("th_cobble", () => ({ map: cobbleHD() }));
  const mGrass = lam("th_grass", () => ({ map: grassHD() }));
  const mFlags = lam("th_flags", () => ({ map: stoneHD("th_copeHD", ["#e6dccb", "#ddd1bd", "#ece3d3", "#d5c8b2"], "#9c8f7d") }));
  const mStone = lam("th_stone", () => ({ map: stoneHD("th_towerHD") }));
  const mTrim = lam("th_trim", () => ({ color: "#f1e6cf" }));
  const mOak = lam("th_oak", () => ({ map: beamHD() }));
  const mPlanks = lam("th_planks", () => ({ map: planksHD() }));
  const mBrick = lam("th_brick", () => ({ map: rep(brick(), 3, 2) }));
  const mRoof = lam("th_roof", () => ({ map: rep(roofHD("#a84e3e"), 3, 2) }));

  const b = new Batch();
  b.add(quad(V(-240, -0.02, 240), V(240, -0.02, 240), V(240, -0.02, -240), V(-240, -0.02, -240), 120, 120), mGrass);
  b.add(quad(V(-55, 0, 55), V(55, 0, 55), V(55, 0, -55), V(-55, 0, -55), 27.5, 27.5), mCobble);
  b.add(boxGeo(V(-5.45, -0.1, -7.85), V(5.45, 0.02, 7.85), 2, false), mFlags);

  // Outer stone arcade piers + arches
  const pierZ = [-7.2, -3.6, 0.0, 3.6, 7.2];
  for (const sx of [-1, 1]) {
    const px = sx * 4.8;
    for (const pz of pierZ) {
      b.add(boxGeo(V(px - 0.58, 0.0, pz - 0.58), V(px + 0.58, 0.46, pz + 0.58), 2, false), mTrim);
      b.add(boxGeo(V(px - 0.46, 0.46, pz - 0.46), V(px + 0.46, 3.85, pz + 0.46), 2, false), mStone);
      b.add(boxGeo(V(px - 0.56, 3.85, pz - 0.56), V(px + 0.56, TOWN_HALL_BEAM_Y, pz + 0.56), 2, true), mTrim);
      solids.push(boxFromBounds(`pier_${sx}_${pz}`, px - 0.58, 0, pz - 0.58, px + 0.58, TOWN_HALL_BEAM_Y, pz + 0.58));
    }
    for (let i = 0; i < pierZ.length - 1; i++) {
      b.add(stoneArchZ(px, pierZ[i], pierZ[i + 1], 2.95, 3.98, 0.78, 9), mTrim);
    }
    b.add(boxGeo(V(px - 0.42, 3.92, -7.7), V(px + 0.42, TOWN_HALL_UPPER_Y, 7.7), 2, true), mStone);
  }

  // Rear piers & upper council hall enclosure
  for (const bx of [-1.8, 1.8]) {
    b.add(boxGeo(V(bx - 0.48, 0.0, 7.2 - 0.48), V(bx + 0.48, 0.44, 7.2 + 0.48), 2, false), mTrim);
    b.add(boxGeo(V(bx - 0.38, 0.44, 7.2 - 0.38), V(bx + 0.38, TOWN_HALL_BEAM_Y, 7.2 + 0.38), 2, false), mStone);
    solids.push(boxFromBounds(`rear_pier_${bx}`, bx - 0.48, 0, 6.72, bx + 0.48, TOWN_HALL_BEAM_Y, 7.68));
  }
  b.add(boxGeo(V(-5.2, 3.95, 6.8), V(5.2, TOWN_HALL_UPPER_Y, 7.6), 2, true), mStone);

  // Spanning oak ceiling beams & joists
  for (const bz of [-7.2, -3.6, 0.0, 3.6, 7.2]) {
    b.add(boxGeo(V(-4.95, TOWN_HALL_BEAM_Y, bz - 0.24), V(4.95, TOWN_HALL_UPPER_Y, bz + 0.24), 2.5, true), mOak);
  }
  b.add(boxGeo(V(-5.0, 4.54, -7.6), V(5.0, TOWN_HALL_UPPER_Y + 0.02, 7.6), 2.0, true), mPlanks);

  // Upper brick council hall & pitched roof
  b.add(boxGeo(V(-5.1, TOWN_HALL_UPPER_Y, -7.6), V(-4.35, 8.1, 7.6), 2, false), mBrick);
  b.add(boxGeo(V(4.35, TOWN_HALL_UPPER_Y, -7.6), V(5.1, 8.1, 7.6), 2, false), mBrick);
  b.add(boxGeo(V(-5.1, TOWN_HALL_UPPER_Y, 6.85), V(5.1, 8.1, 7.6), 2, false), mBrick);
  b.add(boxGeo(V(-5.3, 8.1, -7.9), V(5.3, 8.5, 7.9), 2, true), mRoof);

  b.build(group, true);

  // Plaza stalls & cart outside arcade
  const stall1 = buildMarketStall(-9.5, -3.2, 0.4, "#c8463c");
  const stall2 = buildMarketStall(9.5, -2.5, -0.45, "#2b5c8f");
  const cart = buildWoodenCart(8.5, 5.2, -0.3);
  group.add(stall1, stall2, cart);

  solids.push(boxFromBounds("stall_west", -10.8, 0, -4.2, -8.2, 2.4, -2.2));
  solids.push(boxFromBounds("stall_east", 8.2, 0, -3.5, 10.8, 2.4, -1.5));
  solids.push(boxFromBounds("wooden_cart", 7.3, 0, 4.3, 9.7, 1.4, 6.1));

  return { group, solids, floorY: 0 };
}
