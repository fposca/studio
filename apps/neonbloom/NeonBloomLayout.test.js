import test from 'node:test';
import assert from 'node:assert/strict';
import { projectileBlocked, constrainCamera, spawnPositions, waveDestination } from './NeonBloomLayout.js';
test('progression needs the gate and power before leaving the restaurant',()=>{
  assert.equal(waveDestination(0,0,3),'next');
  assert.equal(waveDestination(0,1,3),'gate');
  assert.equal(waveDestination(0,3,3),'power');
  assert.equal(waveDestination(1,2,2),'exit');
});
test('projectiles cannot tunnel through a closed shutter or wall',()=>{
  const p={prevX:0,prevZ:18,x:0,z:23};
  assert.equal(projectileBlocked(p),true);
  assert.equal(projectileBlocked(p,{gateOpen:true}),false);
  assert.equal(projectileBlocked({...p,prevX:6,x:6},{gateOpen:true}),true);
  assert.equal(projectileBlocked({x:0,z:41},{stage:1}),true);
});
test('camera can follow the expanded floors but not cross solid walls',()=>{
  const eye={x:0,y:2,z:16},desired={x:0,y:3,z:25};
  assert.ok(constrainCamera(eye,desired).z<19);
  assert.deepEqual(constrainCamera(eye,desired,{gateOpen:true}),desired);
  assert.ok(constrainCamera({...eye,x:6},{...desired,x:6},{gateOpen:true}).z<19);
  const depot=constrainCamera({x:0,y:2,z:48},{x:0,y:4,z:58},{stage:1});
  assert.equal(depot.z,58);
});
test('spawn order favors entrances away from the player',()=>{
  const points=spawnPositions('arcade',{x:-7.8,z:23});
  assert.ok(points[0].distance>=5);
  assert.equal(points.at(-1).distance,0);
});

test('cemetery is a long walkable avenue with three distinct combat sectors',()=>{
  assert.equal(waveDestination(2,1,5),'walkToRows');
  assert.equal(waveDestination(2,3,5),'walkToCrypt');
  assert.equal(waveDestination(2,5,5),'grave-exit');
  const point=spawnPositions('graveCrypt',{x:-125,z:-78});
  assert.equal(point.length,6);
  assert.ok(point.every(p=>p.x>=-137&&p.x<=-113&&p.z>=-107&&p.z<=-64));
  assert.equal(projectileBlocked({x:-125,z:-84},{stage:2}),false);
  assert.equal(projectileBlocked({x:-145,z:-84},{stage:2}),true);
  const camera=constrainCamera({x:-125,y:2,z:-70},{x:-125,y:5,z:-83},{stage:2});
  assert.equal(camera.z,-83);
});
