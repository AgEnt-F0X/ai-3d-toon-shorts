// 3D Environment Set Assembly (_template/src/set.ts)
import * as THREE from "three";
import { buildTownHallKit } from "engine/kits/town_hall";

export interface SetAssembly {
  root: THREE.Group;
  update?: (frame: number) => void;
}

export function buildProjectSet(): SetAssembly {
  const root = new THREE.Group();

  // Instantiate reusable Town Hall kit
  const townHall = buildTownHallKit();
  root.add(townHall.group);

  return {
    root,
    update: (frame: number) => {
      // Dynamic set updates (e.g. animated props, daylight shafts)
    },
  };
}
