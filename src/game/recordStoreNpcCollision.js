// Let a player who is already inside a moving NPC's collider walk out of it.
// New entries remain solid, while an existing overlap can only get smaller.
export function npcBlocksMovement(from, to, npc, radius = 0.88) {
  if (!npc) return false;
  const nextDistance = Math.hypot(to.x - npc.x, to.z - npc.z);
  if (nextDistance >= radius) return false;
  const currentDistance = Math.hypot(from.x - npc.x, from.z - npc.z);
  return currentDistance >= radius || nextDistance <= currentDistance + 0.0001;
}
