// Environment Kit: 1930s Brick Cobblestone Street & Streetlamps (engine/kits/street_1930s/index.ts)
import * as THREE from "three";
import { SolidBox, boxFromBounds } from "../../core/solids";
import { cobbleHD, stoneHD, facadeHD, roofHD, brick, rep } from "../../look/paint";
import { buildStreetLantern } from "../props3d";
import { Batch, V, boxGeo, quad, lam } from "../geometry";

export interface Street1930sResult {
  group: THREE.Group;
  solids: SolidBox[];
  floorY: number;
}

export function buildStreet1930sKit(): Street1930sResult {
  const group = new THREE.Group();
  const solids: SolidBox[] = [];

  const mRoad = lam("st30_road", () => ({ map: cobbleHD() }));
  const mSidewalk = lam("st30_walk", () => ({ map: stoneHD("st30_curb", ["#c9c2b5", "#bdb5a6", "#d2cbbd", "#b0a899"], "#70685e") }));
  const mBrick = lam("st30_brick", () => ({ map: rep(brick(), 4, 3) }));
  const mFacadeA = lam("st30_facA", () => ({ map: facadeHD("st30_1", 11, 8, { wall: "#d9ccb8", shutter: "#375a45", timber: false, door: true }) }));
  const mFacadeB = lam("st30_facB", () => ({ map: facadeHD("st30_2", 10, 10, { wall: "#c46b4b", shutter: "#2b384e", timber: false, door: true }) }));
  const mRoof = lam("st30_roof", () => ({ map: rep(roofHD("#3e3842"), 3, 2) }));

  const b = new Batch();
  // Cobblestone road center (x = -4.5 .. +4.5)
  b.add(quad(V(-4.5, 0, 50), V(4.5, 0, 50), V(4.5, 0, -50), V(-4.5, 0, -50), 4.5, 50), mRoad);
  // Raised sidewalks left/right (y = 0.14)
  b.add(boxGeo(V(-14, -0.1, -50), V(-4.5, 0.14, 50), 2, false), mSidewalk);
  b.add(boxGeo(V(4.5, -0.1, -50), V(14, 0.14, 50), 2, false), mSidewalk);

  // Left & Right 1930s brownstone / brick storefronts
  for (let i = -2; i <= 2; i++) {
    const z0 = i * 11 - 5.2;
    const z1 = i * 11 + 5.2;
    const hL = 8.4 + (Math.abs(i) % 2) * 1.8;
    const hR = 9.0 + ((Math.abs(i) + 1) % 2) * 1.4;
    b.add(boxGeo(V(-14, 0.14, z0), V(-6.4, hL, z1), 3, false), i % 2 === 0 ? mFacadeA : mBrick);
    b.add(boxGeo(V(-14.2, hL, z0 - 0.15), V(-6.2, hL + 0.45, z1 + 0.15), 2, true), mRoof);
    b.add(boxGeo(V(6.4, 0.14, z0), V(14, hR, z1), 3, false), i % 2 === 0 ? mFacadeB : mBrick);
    b.add(boxGeo(V(6.2, hR, z0 - 0.15), V(14.2, hR + 0.45, z1 + 0.15), 2, true), mRoof);
  }
  b.build(group, true);

  solids.push(boxFromBounds("west_buildings", -14.2, 0, -30, -6.35, 11, 30));
  solids.push(boxFromBounds("east_buildings", 6.35, 0, -30, 14.2, 11, 30));

  // Cast-iron streetlamps along the curb
  for (const lz of [-12, 0, 12]) {
    const lWest = buildStreetLantern(-4.85, lz);
    lWest.position.y = 0.14;
    const lEast = buildStreetLantern(4.85, lz + 4);
    lEast.position.y = 0.14;
    group.add(lWest, lEast);
    solids.push(boxFromBounds(`lamp_w_${lz}`, -5.05, 0.14, lz - 0.2, -4.65, 3.2, lz + 0.2));
    solids.push(boxFromBounds(`lamp_e_${lz}`, 4.65, 0.14, lz + 3.8, 5.05, 3.2, lz + 4.2));
  }

  return { group, solids, floorY: 0 };
}
