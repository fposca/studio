import * as THREE from 'three';
export function actorPoseBounds(actor) {
  actor.root.updateWorldMatrix(true, false);
  actor.root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(actor.model, true);
  return {minY:bounds.min.y,maxY:bounds.max.y};
}
