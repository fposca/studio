import test from 'node:test';
import assert from 'node:assert/strict';
import { tracePlasmaBeam } from './NeonBloomPlasmaRules.js';
import { WEAPONS } from './NeonBloomData.js';
import { projectileHits } from './NeonBloomRules.js';

test('plasma has the highest damage per discharge and sustained damage, including purchased upgrades',()=>{
  const plasma=WEAPONS.laser;
  for(const[id,w]of Object.entries(WEAPONS))if(id!=='laser'){
    const bonus=id==='shotgun'?1.35:id==='rocketLauncher'?1.4:1;
    const damage=w.damage*w.pellets*bonus;
    assert.ok(plasma.damage>damage,id);assert.ok(plasma.damage/plasma.cooldown>damage/w.cooldown,id);
  }
});
test('a beam stops at a closed shutter and at the side wall of an open passage',()=>{
  const origin={x:0,y:1.3,z:15},direction={x:0,y:0,z:1};
  const shut=tracePlasmaBeam(origin,direction,14,{});assert.ok(shut.blocked&&Math.abs(shut.end.z-19)<.001);
  const open=tracePlasmaBeam(origin,direction,14,{gateOpen:true});assert.equal(open.blocked,false);assert.equal(open.end.z,29);
  const wall=tracePlasmaBeam({...origin,x:6},direction,14,{gateOpen:true});assert.ok(wall.blocked&&Math.abs(wall.end.z-19)<.001);
});
test('the impact sits on walls, floors and ceilings rather than beyond them',()=>{
  const origin={x:0,y:1.3,z:10};
  const wall=tracePlasmaBeam(origin,{x:0,y:0,z:-1},28);assert.ok(wall.blocked&&Math.abs(wall.end.z+10.805)<.001);
  const ceiling=tracePlasmaBeam(origin,{x:0,y:1,z:0},28);assert.ok(ceiling.blocked&&Math.abs(ceiling.end.y-5.65)<.001);
  const floor=tracePlasmaBeam(origin,{x:0,y:-1,z:0},28);assert.ok(floor.blocked&&Math.abs(floor.end.y-.08)<.001);
});
test('open outdoor air respects normalized range and the broad beam hits adjacent targets',()=>{
  const from={x:20,y:1.3,z:60},result=tracePlasmaBeam(from,{x:0,y:3,z:-4},28,{stage:3});
  assert.equal(result.blocked,false);assert.ok(Math.abs(Math.hypot(result.end.y-from.y,result.end.z-from.z)-28)<.001);
  const ray={prevX:0,prevY:1.3,prevZ:10,x:0,y:1.3,z:-10,radius:WEAPONS.laser.beamRadius};
  for(const z of[7,2,-5])assert.equal(projectileHits({x:.8,z,radius:.5,minY:0,maxY:2.2},ray),true);
  assert.equal(projectileHits({x:2,z:2,radius:.5,minY:0,maxY:2.2},ray),false);
});
