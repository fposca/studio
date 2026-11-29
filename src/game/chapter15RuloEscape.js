// The central aisle avoids the record bins. Cross on the side opposite Roxy,
// then use the clear left aisle to reach the jukebox without crossing shelving.
export function createRuloEscapePath(start, roxyZ = 0) {
  const crossingZ = roxyZ >= 0 ? -2.55 : 2.55;
  return [
    { x: start.x, z: start.z },
    { x: 6.65, z: crossingZ },
    { x: -6.45, z: crossingZ },
    { x: -6.45, z: 7.45 },
    { x: -8.2, z: 7.45 },
  ];
}

export function advanceRuloEscapePath(state, path, dt, speed = 2.5) {
  let { x, z, index, yaw = 0 } = state;
  let travel = Math.max(0, Math.min(dt, 0.05)) * speed;
  while (travel > 0 && index < path.length) {
    const target = path[index];
    const dx = target.x - x, dz = target.z - z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.0001) { index += 1; continue; }
    const step = Math.min(distance, travel);
    yaw = Math.atan2(dx, dz);
    x += dx / distance * step;
    z += dz / distance * step;
    travel -= step;
    if (step >= distance - 0.0001) index += 1;
  }
  return { x, z, index, yaw, done: index >= path.length };
}
