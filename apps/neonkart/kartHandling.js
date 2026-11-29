import { MathUtils } from "three";

// A positive input is right. Heading zero faces -Z, so right DECREASES yaw.
// Steering builds quickly but progressively, with less lock at racing speed.
export function advanceSteering(heading, steering, input, speed, dt) {
  const value = MathUtils.damp(steering, input, input === 0 ? 12 : 9, dt);
  const rate = MathUtils.lerp(1.95, 1.28, MathUtils.clamp(Math.abs(speed) / 31, 0, 1));
  const moving = MathUtils.clamp(Math.abs(speed) / 5, 0, 1);
  return { steering: value, heading: heading - value * rate * moving * Math.sign(speed) * dt };
}
