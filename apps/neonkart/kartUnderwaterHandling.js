export const UNDERWATER_SPEED_SCALE = .88;
export const UNDERWATER_JUMP_SPEED = 5.8;
export const UNDERWATER_GRAVITY = 8.5;

// Quadratic water drag also applies while accelerating. Small integration
// steps make the same controls behave consistently across phone frame rates.
export function advanceUnderwaterSpeed(speed, { throttle = false, brake = false, acceleration = 17 } = {}, dt) {
  if (dt <= 0) return speed;
  const steps = Math.ceil(dt * 120), step = dt / steps;
  for (let i = 0; i < steps; i++) {
    const drive = brake ? (speed > 0 ? -24 : -12) : throttle ? acceleration : 0;
    const drag = .065 * speed + .018 * speed * Math.abs(speed);
    speed += (drive - drag) * step;
  }
  return speed;
}

export function advanceUnderwaterHeading(travel, facing, speed, dt) {
  const angle = Math.atan2(Math.sin(facing - travel), Math.cos(facing - travel));
  const response = 3.6 - Math.min(1, Math.abs(speed) / 29) * 1.1;
  return travel + angle * (1 - Math.exp(-response * Math.max(0, dt)));
}
