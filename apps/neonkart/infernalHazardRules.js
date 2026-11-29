import { segmentSphereHit } from './kartItemRules.js';

export function groundHazardHit(hazard, actor, radius, heightLimit = .7) {
  if (actor.to.y > heightLimit && actor.from.y > heightLimit) return false;
  const from={x:actor.from.x,y:0,z:actor.from.z},to={x:actor.to.x,y:0,z:actor.to.z};
  return segmentSphereHit(from,to,{x:hazard.x,y:0,z:hazard.z},radius)!==null;
}

export function flyingHazardHit(from,to,actor,radius=1.65) {
  const relativeFrom={x:from.x-actor.from.x,y:from.y-actor.from.y-1,z:from.z-actor.from.z};
  const relativeTo={x:to.x-actor.to.x,y:to.y-actor.to.y-1,z:to.z-actor.to.z};
  return segmentSphereHit(relativeFrom,relativeTo,{x:0,y:0,z:0},radius)!==null;
}

export function geyserIsActive(time,phase) {
  return (time+phase)%4.4>=1.3 && (time+phase)%4.4<2.55;
}
