import { MathUtils } from 'three';

export const ICE_BRAKE_DECELERATION = 15;
export const ICE_COAST_DRAG = .28;
export const ICE_ACCELERATION = 19;

// The kart faces into the turn before its momentum follows it. Keeping these
// headings separate makes the ice slippery without changing other circuits.
export function advanceIceTravelHeading(travelHeading, facingHeading, speed, dt) {
  if (dt <= 0) return travelHeading;
  const difference = Math.atan2(Math.sin(facingHeading - travelHeading), Math.cos(facingHeading - travelHeading));
  const grip = MathUtils.lerp(3.4, 2.15, MathUtils.clamp(Math.abs(speed) / 31, 0, 1));
  return travelHeading + difference * (1 - Math.exp(-grip * dt));
}
