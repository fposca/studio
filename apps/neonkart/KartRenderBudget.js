// Only visual work is culled. AI, collisions, weapons and race progress keep updating.
export function renderNearbyActors(actors, camera, player, distance, draw) {
  const hidden = [], limit = distance * distance;
  for (const actor of actors) {
    if (actor.visible && actor.position.distanceToSquared(camera) > limit && actor.position.distanceToSquared(player) > limit) {
      actor.visible = false; hidden.push(actor);
    }
  }
  try { return draw(); }
  finally { for (const actor of hidden) actor.visible = true; }
}

export function updateActorAnimation(actor, dt, player, fullRate = false) {
  if (!actor.mixer) return;
  const position = (actor.root || actor.holder).position;
  const distance = position.distanceToSquared(player);
  const interval = fullRate || distance < 45 * 45 ? 0 : distance < 100 * 100 ? 1 / 12 : 1 / 5;
  actor.animationElapsed = (actor.animationElapsed || 0) + dt;
  if (actor.animationElapsed >= interval) {
    actor.mixer.update(actor.animationElapsed); actor.animationElapsed = 0;
  }
}
