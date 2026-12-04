import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartReinforcements } from './KartReinforcements.js';
import { newReinforcementState, queueReinforcement, advanceReinforcement, escapeReinforcement } from './kartReinforcementRules.js';
import { setActiveTrack, sampleTrack, TRACK_LENGTH, canDrive } from './track.js';

globalThis.document = { createElement() { return { width:0,height:0,getContext() {
  return { createRadialGradient() { return {addColorStop(){}}; },fillRect(){} };
} }; } };

function fixture(circuit='city') {
  setActiveTrack(circuit);
  const scene=new THREE.Scene(), events=[], loaded=[];
  const loader={async loadAsync(url){loaded.push(url);const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(2.5,2,5),new THREE.MeshStandardMaterial()));return {scene:model};}};
  const units=new KartReinforcements(scene,{burst(){}},loader,{
    onSpawn:kind=>events.push(['spawn',kind]),onDefeat:kind=>events.push(['defeat',kind]),
    onSound:event=>events.push(['sound',event]),onBullet:kind=>events.push(['bullet',kind]),
    onEnemyRam:kind=>events.push(['ram',kind]),onPlayerRam:(actor,token)=>units.hit(actor.kind,token),
  });
  const path=sampleTrack(.04),player=path.position.clone();
  const context={player,from:player.clone(),speed:0,heading:path.heading};
  return {units,events,loaded,context};
}

test('police defeat starts a delayed FBI wave; army follows only after defeating the FBI',()=>{
  const s=newReinforcementState();
  assert.equal(queueReinforcement(s,'fbiCar'),false);
  assert.equal(queueReinforcement(s,'police'),true);assert.equal(s.remaining,6);
  assert.equal(queueReinforcement(s,'police'),false);
  assert.equal(advanceReinforcement(s,0,true),null);assert.equal(s.remaining,6);
  assert.equal(advanceReinforcement(s,5.9,true),null);
  assert.equal(advanceReinforcement(s,.1,false),null);assert.equal(s.phase,'waiting');
  assert.equal(advanceReinforcement(s,.01,true),'fbiCar');
  assert.equal(queueReinforcement(s,'armyTank'),false);
  assert.equal(queueReinforcement(s,'fbiCar'),true);assert.equal(s.remaining,11);
  assert.equal(advanceReinforcement(s,10.9,true),null);
  assert.equal(advanceReinforcement(s,.1,true),'armyTank');
  assert.equal(queueReinforcement(s,'armyTank'),true);assert.equal(s.phase,'cooldown');
  advanceReinforcement(s,24,true);assert.deepEqual(s,newReinforcementState());
});

test('evading a reinforcement does not count as killing it or summon the army',()=>{
  const s=newReinforcementState();queueReinforcement(s,'police');advanceReinforcement(s,6,true);
  assert.equal(escapeReinforcement(s,'fbiCar'),true);
  assert.equal(s.kind,'fbiCar');assert.equal(queueReinforcement(s,'fbiCar'),false);
  assert.equal(advanceReinforcement(s,18,true),'fbiCar');
  assert.equal(s.phase,'active');assert.equal(s.kind,'fbiCar');
});

test('evading the army keeps the army tier and never restarts the police-to-FBI chain',()=> {
  const s=newReinforcementState();
  queueReinforcement(s,'police');advanceReinforcement(s,6,true);
  queueReinforcement(s,'fbiCar');advanceReinforcement(s,11,true);
  for(let evasion=0;evasion<2;evasion++){
    assert.equal(escapeReinforcement(s,'armyTank'),true);
    assert.equal(s.phase,'cooldown');assert.equal(s.kind,'armyTank');
    assert.equal(queueReinforcement(s,'police'),false);
    assert.equal(advanceReinforcement(s,17.9,true),null);
    assert.equal(advanceReinforcement(s,.1,true),'armyTank');
    assert.equal(s.phase,'active');assert.equal(s.kind,'armyTank');
  }
  assert.equal(queueReinforcement(s,'armyTank'),true);
  advanceReinforcement(s,24,true);
  assert.deepEqual(s,newReinforcementState());
});

test('the actual tank escape callback redeploys the tank after its respite',async()=> {
  const {units,events,context}=fixture();
  units.defeated('police');await units.loads.get('fbiCar');units.update(6,context);
  units.hit('fbiCar','shot:1');units.hit('fbiCar','shot:2');
  await units.loads.get('armyTank');units.update(11,context);
  const tank=units.vehicles.armyTank;
  const at=sampleTrack(.04+160/TRACK_LENGTH);
  tank.progress=.04+160/TRACK_LENGTH;tank.root.position.copy(at.position);
  units.update(4.1,context);
  assert.equal(tank.active,false);
  assert.equal(units.state.phase,'cooldown');
  assert.equal(units.state.kind,'armyTank');
  assert.equal(units.blocksPolice,true);
  units.update(17.9,context);
  assert.equal(tank.active,false);
  units.update(.1,context);
  assert.equal(tank.active,true);
  assert.deepEqual(events.filter(e=>e[0]==='spawn').map(e=>e[1]),['fbiCar','armyTank','armyTank']);
  units.reset();assert.equal(units.blocksPolice,false);units.dispose();
});

test('vehicles load on demand, survive one hit and require two separate attacks including bazookas',async()=>{
  const {units,loaded,events,context}=fixture();
  units.update(10,context);assert.equal(loaded.length,0);assert.equal(units.blocksPolice,false);
  units.defeated('police');await units.loads.get('fbiCar');
  units.update(5.9,context);assert.equal(units.vehicles.fbiCar.active,false);
  units.update(.1,context);assert.equal(units.status.health,2);
  assert.ok(units.vehicles.fbiCar.beacons.every(b=>b.bulb.visible));
  assert.ok(units.sirenLevel(context.player)>0);
  assert.equal(units.hit('fbiCar','weapon:bazooka-1'),true);assert.equal(units.status.health,1);
  assert.equal(units.hit('fbiCar','weapon:bazooka-1'),false);assert.equal(loaded.length,1);
  units.hit('fbiCar','ram:2');assert.equal(units.state.kind,'armyTank');
  await units.loads.get('armyTank');assert.equal(loaded.length,2);
  units.update(10.9,context);assert.equal(units.vehicles.armyTank.active,false);
  units.update(.1,context);assert.equal(units.status.health,2);assert.equal(units.sirenLevel(context.player),0);
  units.hit('armyTank','mine:1');assert.equal(units.status.health,1);
  units.hit('armyTank','weapon:2');assert.equal(units.state.phase,'cooldown');
  assert.deepEqual(events.filter(e=>e[0]==='spawn').map(e=>e[1]),['fbiCar','armyTank']);
  assert.equal(units.activeVehicles.length,0);units.dispose();
});

test('both reinforcement vehicles spawn once, shoot and ram on the track',async()=>{
  for(const kind of ['fbiCar','armyTank']){
    const {units,events,context}=fixture();
    units.defeated('police');await units.loads.get('fbiCar');units.update(6,context);
    if(kind==='armyTank'){units.hit('fbiCar','a');units.hit('fbiCar','b');await units.loads.get(kind);units.update(11,context);}
    const vehicle=units.vehicles[kind];
    vehicle.progress=.04-18/TRACK_LENGTH;vehicle.lane=0;vehicle.speed=9;
    vehicle.root.position.copy(sampleTrack(vehicle.progress).position);vehicle.previous.copy(vehicle.root.position);
    vehicle.state.phase='chase';vehicle.state.age=4;vehicle.state.shotIn=0;vehicle.state.attackIn=2;
    for(let i=0;i<240;i++)units.update(1/60,context);
    assert.ok(events.some(e=>e[0]==='bullet'&&e[1]===kind),`${kind} bullets hit the player`);
    assert.ok(events.some(e=>e[0]==='ram'&&e[1]===kind),`${kind} pursues and rams`);
    assert.equal(events.filter(e=>e[0]==='spawn'&&e[1]===kind).length,1);
    assert.equal(events.filter(e=>e[1]==='fbiFreeze').length,0,'pursuit speech is owned by KartVoiceLines');
    assert.ok(canDrive(vehicle.root.position.x,vehicle.root.position.z,.8));
    units.reset();assert.equal(units.blocksPolice,false);assert.equal(vehicle.bullets.length,0);
    assert.equal(vehicle.root.visible,false);assert.equal(vehicle.sirenLight.intensity,0);units.dispose();
  }
});

test('reset cancels delayed arrival even when the requested asset finishes loading afterwards',async()=>{
  const {units,context}=fixture();
  units.defeated('police');const pending=units.loads.get('fbiCar');units.reset();await pending;
  units.update(20,context);assert.equal(units.activeVehicles.length,0);assert.equal(units.state.phase,'idle');units.dispose();
});
