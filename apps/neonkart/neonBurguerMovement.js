export const SHOP_WALK_SPEED = 3.7;

// Keep lateral steps, diagonal movement and body turns continuous across frames.
export function advanceShopMotion(current, forward, lateral, dt) {
  const seconds = Math.max(0, Math.min(.5, dt));
  const length = Math.hypot(forward, lateral);
  const targetX = length ? lateral / length * SHOP_WALK_SPEED : 0;
  const targetZ = length ? -forward / length * SHOP_WALK_SPEED : 0;
  const moveAlpha = 1 - Math.exp(-11 * seconds);
  const vx = current.vx + (targetX - current.vx) * moveAlpha;
  const vz = current.vz + (targetZ - current.vz) * moveAlpha;
  const targetYaw = length ? Math.atan2(-lateral, forward) : current.yaw;
  const angle = Math.atan2(Math.sin(targetYaw - current.yaw), Math.cos(targetYaw - current.yaw));
  const yaw = current.yaw + angle * (1 - Math.exp(-9 * seconds));
  const speed = Math.hypot(vx, vz);
  const targetBlend = Math.min(1, speed / 2.7);
  const blend = current.blend + (targetBlend - current.blend) * (1 - Math.exp(-9 * seconds));
  return { vx, vz, yaw, blend, speed };
}
