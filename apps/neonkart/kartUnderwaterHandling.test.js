import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceUnderwaterSpeed, advanceUnderwaterHeading, UNDERWATER_JUMP_SPEED, UNDERWATER_GRAVITY } from './kartUnderwaterHandling.js';

const simulate = (speed, input, seconds, fps) => {
  for (let i = 0; i < seconds * fps; i++) speed = advanceUnderwaterSpeed(speed, input, 1 / fps);
  return speed;
};

test('water resists acceleration and coasting; braking remains responsive', () => {
  const speed = simulate(0, {throttle:true}, 1, 60);
  assert.ok(speed > 12 && speed < 18, 'launch builds progressively below dry-road acceleration');
  const coast = simulate(27, {}, 1, 60), brake = simulate(27, {brake:true}, .5, 60);
  assert.ok(coast > 12 && coast < 23, 'momentum dissipates without an instant stop');
  assert.ok(brake < coast, 'braking still controls speed');
  assert.ok(simulate(0,{throttle:true,acceleration:29},1,60) > speed, 'turbo can overcome the water');
  assert.equal(advanceUnderwaterSpeed(17,{throttle:true},0),17);
});

test('water handling is consistent at low and high frame rates and handles wrapped headings', () => {
  const slow = simulate(0,{throttle:true},3,30),fast = simulate(0,{throttle:true},3,144);
  assert.ok(Math.abs(slow-fast)<.025);
  const initial = Math.PI-.04,target = -Math.PI+.12;
  const turn = fps => { let angle=initial;for(let i=0;i<fps;i++)angle=advanceUnderwaterHeading(angle,target,25,1/fps);return angle; };
  assert.ok(Math.abs(turn(30)-turn(144))<1e-9);
  assert.ok(turn(60)>initial && turn(60)<Math.PI+.12, 'velocity follows the shortest turn with inertia');
  assert.equal(advanceUnderwaterHeading(initial,target,25,0),initial);
});

test('ordinary underwater hops float longer while staying near the race surface', () => {
  assert.ok(2*UNDERWATER_JUMP_SPEED/UNDERWATER_GRAVITY > 1.2);
  assert.ok(UNDERWATER_JUMP_SPEED**2/(2*UNDERWATER_GRAVITY) < 2.5);
});
