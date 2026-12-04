import * as THREE from 'three';

const bounds = new THREE.Box3();

// Measure deformed vertices at the resting pose. Cached mesh boxes describe an
// earlier pose and leave rotated/skinned bodies floating above the floor.
// Called only on landing or when a death animation finishes, never per frame.
export function groundActorBody(actor, groundY) {
  actor.root.updateWorldMatrix(true, false);
  actor.root.updateMatrixWorld(true); // Also refresh SkinnedMesh bindMatrixInverse.
  bounds.setFromObject(actor.model, true);
  if (bounds.isEmpty() || !Number.isFinite(bounds.min.y)) return 0;
  const correction = groundY - bounds.min.y;
  actor.root.position.y += correction;
  if (actor.contactShadow) {
    actor.contactShadow.position.y = groundY - actor.root.position.y;
  }
  actor.root.updateMatrixWorld(true);
  return correction;
}
