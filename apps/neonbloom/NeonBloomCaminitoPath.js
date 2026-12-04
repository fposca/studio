import * as THREE from 'three';
import { CAMINITO_TRACK_POINTS } from '../neonkart/track.js';

const curve=new THREE.CatmullRomCurve3(CAMINITO_TRACK_POINTS.map(([x,z])=>new THREE.Vector3(x,0,z)),true,'centripetal',.5);
curve.arcLengthDivisions=1600;curve.updateArcLengths();
export const CAMINITO_END=.36;
const COUNT=144;
const samples=Array.from({length:COUNT+1},(_,i)=>{const progress=CAMINITO_END*i/COUNT,p=curve.getPointAt(progress);return {progress,x:p.x,z:p.z};});
export const CAMINITO_WAVES=Object.freeze([.026,.086,.146,.206,.266,.326]);
export function caminitoPoint(progress,lane=0){
  const t=THREE.MathUtils.clamp(progress,0,CAMINITO_END),p=curve.getPointAt(t),direction=curve.getTangentAt(t).normalize();
  return {x:p.x+direction.z*lane,z:p.z-direction.x*lane,progress:t,heading:Math.atan2(-direction.x,-direction.z)};
}
export function nearestCaminito(position){
  let best={distance:Infinity,x:samples[0].x,z:samples[0].z,progress:0};
  for(let i=0;i<COUNT;i++){
    const a=samples[i],b=samples[i+1],dx=b.x-a.x,dz=b.z-a.z;
    const t=THREE.MathUtils.clamp(((position.x-a.x)*dx+(position.z-a.z)*dz)/Math.max(.001,dx*dx+dz*dz),0,1);
    const x=a.x+dx*t,z=a.z+dz*t,d=Math.hypot(position.x-x,position.z-z);
    if(d<best.distance)best={distance:d,x,z,progress:a.progress+(b.progress-a.progress)*t};
  }
  return best;
}
export function clampCaminito(position,halfWidth=10.8){
  const near=nearestCaminito(position);
  if(near.distance<=halfWidth)return {x:position.x,z:position.z};
  const ratio=halfWidth/near.distance;
  return {x:near.x+(position.x-near.x)*ratio,z:near.z+(position.z-near.z)*ratio};
}
export function caminitoChaseTarget(from,to){
  const here=nearestCaminito(from),there=nearestCaminito(to),gap=there.progress-here.progress;
  if(Math.abs(gap)<.014)return to;
  return caminitoPoint(here.progress+Math.sign(gap)*.014);
}