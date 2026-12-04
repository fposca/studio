import test from 'node:test';
import assert from 'node:assert/strict';
import { cityDetourTarget, insideCityMonument, projectileBlocked } from './NeonBloomLayout.js';
import { moveInArena } from './NeonBloomRules.js';

test('the BA plaza is open, while the Obelisk remains solid', () => {
  const plaza = moveInArena({x:20,z:30},{x:0,z:30},{stage:3});
  assert.ok(Math.abs(plaza.x)<.01);
  const monument = moveInArena({x:20,z:-5},{x:0,z:-5},{stage:3});
  assert.ok(Math.abs(monument.x-12.8)<.01);
  assert.equal(insideCityMonument(0,-5),true);
  assert.equal(projectileBlocked({x:0,z:-5},{stage:3}),true);
  assert.equal(projectileBlocked({x:-20,z:0},{stage:3}),false);
});

test('west-side zombies can route around the Obelisk to reach NeonBoy', () => {
  const target={x:20,z:0};let position={x:-20,z:0};
  for(let i=0;i<300;i++){
    const waypoint=cityDetourTarget(position,target);
    const distance=Math.hypot(waypoint.x-position.x,waypoint.z-position.z);
    if(distance<.01)break;
    position=moveInArena(position,{x:position.x+(waypoint.x-position.x)/distance*.35,
      z:position.z+(waypoint.z-position.z)/distance*.35},{stage:3});
    assert.equal(insideCityMonument(position.x,position.z),false);
  }
  assert.ok(Math.hypot(position.x-target.x,position.z-target.z)<.5);
});