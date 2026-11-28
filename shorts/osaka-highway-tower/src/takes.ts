import { Cam, dolly, pushK, fullCam, cameraDrift, mixCam } from "engine/camera/camera";
import { DofRule } from "engine/camera/takes_api";
import { SHOTS, TOTAL_FRAMES } from "./story";
import { SET_X } from "./constants";
import { clamp01, smooth } from "engine/core/clock";

const P = (set:number,x:number,y:number,z:number):[number,number,number]=>[set+x,y,z];
const L = (set:number,x:number,y:number,z:number):[number,number,number]=>[set+x,y,z];

export const LOOP_CAM_POS: [number,number,number] = P(SET_X.PLAZA,1.35,2.00,6.40);
export const LOOP_CAM_LOOK: [number,number,number] = L(SET_X.PLAZA,0,1.75,-1.90);
export const LOOP_CAM_FOV = 40;

export function camAt(shotId:number,f:number):Cam {
  const s = SHOTS.find(x=>x.id===shotId) ?? SHOTS[0];
  let base: Cam;
  const creep = (v:number)=>pushK(f,s.a,v);
  switch(shotId){
    case 1: base=fullCam(dolly(LOOP_CAM_POS,LOOP_CAM_LOOK,creep(0.0004),{fov:LOOP_CAM_FOV})); break;
    case 2: base=fullCam(dolly(P(SET_X.LOT,-1.30,1.95,7.60),L(SET_X.LOT,0,1.35,-0.90),creep(0.0004),{fov:46})); break;
    case 3: base=fullCam(dolly(P(SET_X.COUNCIL,1.20,2.05,5.60),L(SET_X.COUNCIL,0,1.30,-0.90),creep(0.0004),{fov:42})); break;
    case 4: base=fullCam(dolly(P(SET_X.CUTAWAY,0.95,2.90,7.20),L(SET_X.CUTAWAY,0,3.10,-2.10),creep(0.0005),{fov:42})); break;
    case 5: {
      const u=smooth(clamp01((f-s.a)/(s.b-s.a)));
      base=mixCam(fullCam({pos:P(SET_X.SOUNDPROOF,1.25,4.30,6.60),look:L(SET_X.SOUNDPROOF,0,4.85,-2.0),fov:44}),
                  fullCam({pos:P(SET_X.SOUNDPROOF,0.60,5.20,6.00),look:L(SET_X.SOUNDPROOF,0,5.00,-1.4),fov:44}),u); break;
    }
    case 6: base=fullCam(dolly(P(SET_X.ELEVATOR,-1.10,1.95,5.20),L(SET_X.ELEVATOR,0.6,1.60,-2.05),creep(0.0004),{fov:40})); break;
    case 7: base=fullCam(dolly(P(SET_X.DIRECTORY,-1.20,1.95,5.60),L(SET_X.DIRECTORY,0,1.55,-2.40),creep(0.0004),{fov:46})); break;
    default: {
      const u=smooth(clamp01((f-s.a)/Math.max(1,TOTAL_FRAMES-s.a)));
      base=mixCam(fullCam({pos:P(SET_X.MIDAIR,-1.40,2.30,7.20),look:L(SET_X.MIDAIR,0,2.00,-2.0),fov:42}),
                  fullCam({pos:P(SET_X.MIDAIR,-0.70,2.80,7.80),look:L(SET_X.MIDAIR,0,2.30,-2.2),fov:42}),u); break;
    }
  }
  return cameraDrift(base,f,f,0.006);
}
export function midCamForShot(shotId:number):Cam {
  const s = SHOTS.find(x=>x.id===shotId) ?? SHOTS[0];
  return camAt(shotId, Math.round((s.a+s.b)/2));
}
export const DOF_RULES: DofRule[] = SHOTS.map(s=>({a:s.a,b:s.b,cInf:0,focus:()=>[0,2.0,-2.0] as [number,number,number]}));
