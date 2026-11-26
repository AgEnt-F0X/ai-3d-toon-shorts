// Environment Kit: 1870s Victorian Bank Interior, Teller Counter & Vault (engine/kits/bank_interior/index.ts)
import * as THREE from "three";
import { SolidBox, boxFromBounds } from "../../core/solids";
import { stoneHD, planksHD, beamHD, rep } from "../../look/paint";
import { Batch, V, boxGeo, lam } from "../geometry";

export interface BankInteriorResult {
  group: THREE.Group;
  solids: SolidBox[];
  floorY: number;
}

export function buildBankInteriorKit(): BankInteriorResult {
  const group = new THREE.Group();
  const solids: SolidBox[] = [];

  const mMarble = lam("bk_marble", () => ({ map: stoneHD("bk_tile", ["#e8e2d5", "#dad3c4", "#efeae0", "#cfc7b7"], "#8e877a") }));
  const mWood = lam("bk_oak", () => ({ map: rep(beamHD(), 2, 1) }));
  const mFloor = lam("bk_floor", () => ({ map: rep(planksHD(), 6, 6) }));
  const mBrass = lam("bk_brass", () => ({ color: "#d4a63b" }));
  const mIron = lam("bk_iron", () => ({ color: "#2d323e" }));

  const b = new Batch();
  // Polished marble/oak lobby floor
  b.add(boxGeo(V(-9, -0.2, -9), V(9, 0, 9), 3, false), mFloor);
  // Stone back & side walls (camera sits on -Z looking +Z)
  b.add(boxGeo(V(-8.5, 0, 4.6), V(8.5, 5.2, 5.2), 2, false), mMarble);
  b.add(boxGeo(V(-8.8, 0, -8.5), V(-8.2, 5.2, 5.2), 2, false), mMarble);
  b.add(boxGeo(V(8.2, 0, -8.5), V(8.8, 5.2, 5.2), 2, false), mMarble);

  // Heavy mahogany bank teller counter (height 1.02m, z = -0.3 .. +0.45)
  b.add(boxGeo(V(-4.8, 0, -0.3), V(4.8, 1.02, 0.45), 2, false), mWood);
  // Brass teller cage vertical posts (open wide window at x = -1.1 .. +1.1 so teller faces are 100% unoccluded!)
  for (const bx of [-4.4, -2.8, -1.25, 1.25, 2.8, 4.4]) {
    b.add(boxGeo(V(bx - 0.04, 1.02, -0.22), V(bx + 0.04, 2.25, -0.14), 1, true), mBrass);
  }
  b.add(boxGeo(V(-4.5, 2.22, -0.24), V(4.5, 2.34, -0.12), 1, true), mBrass);

  // Heavy steel vault door centered on rear wall (x = 0, z = 4.4)
  b.add(boxGeo(V(-1.6, 0, 4.15), V(1.6, 3.2, 4.6), 1, true), mIron);
  b.add(boxGeo(V(-1.2, 0.2, 4.02), V(1.2, 2.9, 4.16), 1, true), mIron);
  // Brass vault wheel
  const wheel = new THREE.TorusGeometry(0.38, 0.055, 10, 20);
  wheel.translate(0.45, 1.55, 3.98);
  b.add(wheel, mBrass);

  // Bank side desk (x = 3.2, z = -2.2)
  b.add(boxGeo(V(2.4, 0, -2.6), V(4.0, 0.78, -1.8), 1.5, false), mWood);

  b.build(group, true);

  solids.push(boxFromBounds("bank_counter", -4.8, 0, -0.3, 4.8, 1.02, 0.45, { occludesActors: false }));
  solids.push(boxFromBounds("cage_left", -4.5, 1.02, -0.24, -1.2, 2.34, -0.12));
  solids.push(boxFromBounds("cage_right", 1.2, 1.02, -0.24, 4.5, 2.34, -0.12));
  solids.push(boxFromBounds("vault_back_wall", -8.5, 0, 4.0, 8.5, 5.2, 5.2));
  solids.push(boxFromBounds("side_desk", 2.4, 0, -2.6, 4.0, 0.78, -1.8, { occludesActors: false }));

  return { group, solids, floorY: 0 };
}
