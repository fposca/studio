const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const approach = (value, target, step) => value + clamp(target - value, -step, step);
export const RIVAL_WALL_LANE = 6.25;

export function createRivalDriver(index, speed) {
  return { lane: [-2.6, 2.2, 0][index - 1], speed, phase: "race", remaining: 0,
    cooldown: 2 + index * .8, targetLane: 0, attackSpeed: speed, impactLaneSpeed: 0, impactYaw: 0, wallImpact: 0 };
}

export function deflectRivalDriver(state, direction, impactSpeed, playerSpeed = 0) {
  // The struck kart is launched toward the nearest barrier. Its birds only
  // appear once that lateral momentum actually reaches the curb.
  const side = Math.abs(state.lane) > 3.4 ? Math.sign(state.lane) : direction < 0 ? -1 : 1;
  state.impactLaneSpeed = side * clamp(8 + impactSpeed * .38, 9, 20);
  state.impactYaw = side * clamp(.16 + impactSpeed * .012, .18, .55);
  state.speed = Math.max(state.speed, playerSpeed + 4);
  state.phase = "knockback"; state.remaining = 0; state.cooldown = 4.5;
  state.wallImpact = 0;
}

// Push a stunned rival clear of a stationary hazard before it starts moving again.
export function deflectRivalFromHazard(state, hazardLane, wallLane = RIVAL_WALL_LANE) {
  const clearance = direction => Math.abs(clamp(state.lane + direction * 4.7, -wallLane, wallLane) - hazardLane);
  const direction = clearance(1) > clearance(-1) ? 1 : -1;
  state.impactLaneSpeed = direction * 27;
  state.impactYaw = direction * .36;
  state.wallImpact = 0;
  return direction;
}

// Advance in track coordinates, with bounded acceleration and lateral travel.
// Attacks commit to a lane after a visible windup, leaving room to dodge.
export function advanceRivalDriver(state, { dt, baseSpeed, index, gap, distance, playerLane, playerSpeed, allowed, stunned, wallLane = RIVAL_WALL_LANE }) {
  if (dt <= 0) return false;
  if (state.phase === "knockback") {
    const next = state.lane + state.impactLaneSpeed * dt;
    state.lane = clamp(next, -wallLane, wallLane);
    state.impactYaw *= Math.exp(-dt * 1.5);
    if (Math.abs(next) >= wallLane) {
      state.wallImpact = Math.abs(state.impactLaneSpeed);
      state.impactLaneSpeed = 0; state.speed = 0;
      state.phase = "recover"; state.remaining = 1.4;
    }
    return false;
  }
  const decay = Math.exp(-dt * 5.5);
  state.lane = clamp(state.lane + state.impactLaneSpeed * (1 - decay) / 5.5, -wallLane, wallLane);
  state.impactLaneSpeed *= decay; state.impactYaw *= Math.exp(-dt * 2.8);
  if (stunned) {
    state.speed = 0; state.phase = "recover"; state.remaining = .8;
    state.cooldown = 3.2 + index * .6; return false;
  }
  state.cooldown = Math.max(0, state.cooldown - dt);
  state.remaining = Math.max(0, state.remaining - dt);
  let started = false;
  if (state.phase === "aim" && state.remaining === 0) {
    state.phase = "ram"; state.remaining = 1.15;
    state.targetLane = clamp(playerLane, -5.1, 5.1);
    state.attackSpeed = gap > -2 ? Math.min(35, Math.max(baseSpeed + 8, playerSpeed + 6)) : Math.max(12, Math.min(baseSpeed, playerSpeed * .82));
  } else if (state.phase === "ram" && state.remaining === 0) {
    state.phase = "recover"; state.remaining = 1.4; state.cooldown = 4.5 + index * .65;
  } else if (state.phase === "recover" && state.remaining === 0) state.phase = "race";
  if (allowed && state.phase === "race" && state.cooldown === 0 && distance < 28 && gap > -10 && gap < 25) {
    state.phase = "aim"; state.remaining = .7; state.targetLane = clamp(playerLane, -5.1, 5.1); started = true;
  }
  let targetLane = [-2.6, 2.2, 0][index - 1];
  let targetSpeed = baseSpeed + (gap > 12 && gap < 85 ? Math.min(5, gap * .09) : 0);
  if (state.phase === "aim") {
    targetLane = clamp(playerLane, -5.1, 5.1);
    targetSpeed = gap > 2 ? Math.min(36, baseSpeed + 5) : Math.max(12, Math.min(baseSpeed, playerSpeed));
  } else if (state.phase === "ram") {
    targetLane = state.targetLane; targetSpeed = state.attackSpeed;
  }
  state.lane = approach(state.lane, targetLane, dt * (state.phase === "ram" ? 6.4 : state.phase === "aim" ? 2.5 : 1.8));
  state.speed = approach(state.speed, targetSpeed, dt * (targetSpeed > state.speed ? 10 : 16));
  return started;
}
