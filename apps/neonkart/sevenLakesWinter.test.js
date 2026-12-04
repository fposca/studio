import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceIceTravelHeading, advanceSnowTravelHeading, ICE_BRAKE_DECELERATION, ICE_COAST_DRAG, SNOW_BRAKE_DECELERATION, SNOW_COAST_DRAG, SNOW_ACCELERATION } from './kartIceHandling.js';

test('packed snow drifts gently and recovers steering sooner than glacier ice', () => {
  for (const speed of [5, 18, 30, -8]) {
    const ice = advanceIceTravelHeading(0, .6, speed, .1);
    const snow = advanceSnowTravelHeading(0, .6, speed, .1);
    assert.ok(snow > ice && snow < .6, `controlled drift at ${speed}`);
    let settled = snow;
    for (let i = 0; i < 60; i++) settled = advanceSnowTravelHeading(settled, .6, speed, 1 / 60);
    assert.ok(Math.abs(settled - .6) < .003);
  }
  assert.ok(SNOW_BRAKE_DECELERATION > ICE_BRAKE_DECELERATION && SNOW_BRAKE_DECELERATION < 39);
  assert.ok(SNOW_COAST_DRAG > ICE_COAST_DRAG && SNOW_COAST_DRAG < 1.45);
  assert.ok(SNOW_ACCELERATION > 19 && SNOW_ACCELERATION < 24);
});

test('snow steering handles angle wrapping and remains consistent across frame rates', () => {
  assert.equal(advanceSnowTravelHeading(.4, 1, 30, 0), .4);
  const wrapped = advanceSnowTravelHeading(3.1, -3.1, 20, .1);
  assert.ok(wrapped > 3.1 && wrapped < Math.PI + .0416);
  const simulate = steps => {
    let heading = 0;
    for (let i = 0; i < steps; i++) heading = advanceSnowTravelHeading(heading, .7, 28, 1 / steps);
    return heading;
  };
  assert.ok(Math.abs(simulate(30) - simulate(120)) < 1e-10);
});
