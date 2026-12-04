import test from 'node:test';
import assert from 'node:assert/strict';
import { clampToArena, moveInArena, nextWave, projectileHits, canFire } from './NeonBloomRules.js';
import { STAGES } from './NeonBloomData.js';
import { AREAS } from './NeonBloomLayout.js';
test('arena limits keep actors on the fight floor', () => {
  assert.deepEqual(clampToArena({ x: 20, z: -20 }), { x: AREAS.dining.x2, z: AREAS.dining.z1 });
});
test('stage transitions after the final wave', () => {
  assert.equal(nextWave(STAGES[0], 1), 2);
  assert.equal(nextWave(STAGES[0], STAGES[0].waves.length-1), null);
});
test('shotgun and bazooka use finite ammo while pistol does not', () => {
  assert.equal(canFire('pistol', { shotgun: 0, rocketLauncher: 0 }, 0), true);
  assert.equal(canFire('shotgun', { shotgun: 0 }, 0), false);
  assert.equal(canFire('rocketLauncher', { rocketLauncher: 2 }, .1), false);
  assert.equal(canFire('chainsaw', {}, 0), true);
  assert.equal(canFire('grenade', {grenade:0}, 0), false);
});
test('projectile contact uses both hit radii', () => {
  assert.equal(projectileHits({ x: 0, z: 0, radius: .5 }, { x: .8, z: 0, radius: .3 }), true);
  assert.equal(projectileHits({ x: 0, z: 0, radius: .5 }, { x: .81, z: 0, radius: .3 }), false);
});
test('fast projectiles cannot tunnel through enemies on slow frames', () => {
  assert.equal(projectileHits({ x: 0, z: 0, radius: .5 }, { prevX: -3, prevZ: 0, x: 3, z: 0, radius: .1 }), true);
  assert.equal(projectileHits({ x: 0, z: 2, radius: .5 }, { prevX: -3, prevZ: 0, x: 3, z: 0, radius: .1 }), false);
});


test('closed shutter prevents movement into the new hall', () => {
  const p=moveInArena({x:0,z:16},{x:0,z:27});
  assert.equal(p.z,17.8);
});
test('open shutter allows the passage but never the solid wall beside it', () => {
  const options={gateOpen:true};
  const p=moveInArena({x:0,z:16},{x:0,z:27},options);
  assert.ok(Math.abs(p.z-27)<.001);
  const wall=moveInArena({x:4.5,z:16},{x:4.5,z:27},options);
  assert.equal(wall.z,17.8);
  const back=moveInArena({x:8,z:24},{x:8,z:14},options);
  assert.equal(back.z,20.8);
});
test('depot movement uses its own playable floor', () => {
  assert.deepEqual(clampToArena({x:20,z:70},{stage:1}),{x:8.5,z:64.5});
});


test('aerial shots pass over enemies while normal shots still hit at torso height',()=>{
  const target={x:0,z:5,radius:.5,minY:0,maxY:2.5};
  const shot={prevX:0,prevZ:6,x:0,z:4,radius:.17,prevY:7,y:8};
  assert.equal(projectileHits(target,shot),false);
  shot.prevY=shot.y=1.3;assert.equal(projectileHits(target,shot),true);
});
