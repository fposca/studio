import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { setActiveTrack, sampleTrack, canDrive, advanceCheckpoints, TRACK_WIDTH } from './track.js';
import { UnderwaterHazards, underwaterContact, underwaterTarget, UNDERWATER_FISH_COUNT, PLANT_REACH, FISH_WINDUP_TIME, MAX_ATTACKING_FISH } from './UnderwaterHazards.js';

test('underwater road has clear rival lanes and a complete lap', () => {
  setActiveTrack('underwater');
  assert.equal(TRACK_WIDTH, 27);
  let stage=0,laps=0,previous=sampleTrack(0).position.z;
  for(let i=1;i<=2001;i++){
    for(const lane of [-9,0,9]){const p=sampleTrack(i/2000,lane).position;assert.equal(canDrive(p.x,p.z),true);}
    const p=sampleTrack(i/2000).position,result=advanceCheckpoints(stage,p.x,p.z,previous);
    stage=result.stage;laps+=Number(result.lap);previous=p.z;
  }
  assert.equal(laps,1);
});

function setup() {
  setActiveTrack('underwater');
  const scene=new THREE.Scene(),hits=[];
  const hazards=new UnderwaterHazards(scene,{impact(){}},{onPlayer:(kind,point)=>{hits.push({id:'player',kind,point:point.clone()});return true;},onRival:(id,kind)=>{hits.push({id,kind});return true;},onSound(){}});
  return {scene,hazards,hits};
}

function quietFish(hazards){for(const fish of hazards.fish)fish.cooldown=999;}

test('plant contact hurts immediately during cooldown, but cannot hit every frame',()=>{
  const {scene,hazards,hits}=setup();quietFish(hazards);
  const plant=hazards.plants[0];plant.cooldown=100;
  const actor={id:'player',to:plant.position.clone()};
  hazards.update(1/60,[actor]);assert.equal(hits.length,1);assert.equal(hits[0].kind,'plant');assert.equal(plant.charge,0);
  for(let i=0;i<50;i++)hazards.update(1/60,[actor]);assert.equal(hits.length,1);
  actor.to.x+=20;hazards.update(.5,[actor]);actor.to.copy(plant.position);hazards.update(1/60,[actor]);
  assert.equal(hits.length,2,'a later contact can hurt again');
  hazards.dispose();assert.equal(scene.children.length,0);
});

test('fast crossings hit the plant body even when both frame endpoints are outside',()=>{
  const {hazards,hits}=setup();quietFish(hazards);const plant=hazards.plants[0];plant.cooldown=100;
  const actor={id:'player',from:plant.position.clone().add(new THREE.Vector3(-8,0,0)),to:plant.position.clone().add(new THREE.Vector3(8,0,0))};
  hazards.update(.1,[actor]);assert.equal(hits.length,1);
  const airborne={id:'player',from:actor.from.clone().setY(6),to:actor.to.clone().setY(6)};
  assert.equal(underwaterContact(airborne,plant.position,2,2.1),false);
  hazards.dispose();
});

test('plant stretches its visible mouth and stem toward a nearby kart, then retracts',()=>{
  const {hazards,hits}=setup();quietFish(hazards);const plant=hazards.plants[0],root=plant.root.position.clone(),rest=plant.headPosition.clone();
  const actor={id:'player',to:plant.position.clone().add(new THREE.Vector3(5.7,0,0))};
  assert.equal(underwaterTarget([actor],plant.position,11.5),actor);
  for(let i=0;i<55;i++)hazards.update(1/60,[actor]);
  assert.ok(plant.reach.x>4.5);assert.ok(plant.reach.length()<=PLANT_REACH+.001);
  assert.ok(plant.headPosition.x>rest.x+4.5);assert.ok(plant.root.position.equals(root),'roots remain fixed');
  assert.ok(hits.some(hit=>hit.kind==='plant'),'contact with the extended mouth hurts beyond the root radius');
  const pos=plant.stalk.geometry.attributes.position;let maximumX=-Infinity;
  for(let i=0;i<pos.count;i++)maximumX=Math.max(maximumX,pos.getX(i));
  assert.ok(maximumX>1,'stem bends with the head rather than leaving a gap');
  for(let i=0;i<240;i++)hazards.update(1/60,[]);
  assert.ok(plant.reach.length()<.01);assert.ok(plant.headPosition.distanceTo(rest)<.02);
  hazards.dispose();
});

test('a nearby kart is safe until it actually touches the reaching plant',()=>{
  const {hazards,hits}=setup();quietFish(hazards);const plant=hazards.plants[0];
  const actor={id:'player',to:plant.position.clone().add(new THREE.Vector3(10,0,0))};
  for(let i=0;i<90;i++)hazards.update(1/60,[actor]);
  assert.ok(plant.charge>0);assert.ok(plant.reach.length()>0);assert.equal(hits.length,0);
  actor.to.copy(plant.position);actor.to.y=7;
  for(let i=0;i<90;i++)hazards.update(1/60,[actor]);assert.equal(hits.length,0);
  hazards.dispose();
});

test('fish warn before lunging, can hit a stationary kart and cannot attack in a pack',()=>{
  const {hazards,hits}=setup();assert.equal(hazards.fish.length,UNDERWATER_FISH_COUNT);assert.equal(hazards.fish.length,12);
  quietFish(hazards);const fish=hazards.fish[0];fish.cooldown=0;
  const actor={id:'player',to:fish.origin.clone().add(new THREE.Vector3(18,0,0))};actor.to.y=0;actor.from=actor.to.clone();
  hazards.update(1/60,[actor]);
  assert.ok(fish.windup>0);assert.equal(fish.warning.visible,true);assert.equal(hits.length,0);
  for(let i=0;i<Math.floor(FISH_WINDUP_TIME*60)-3;i++)hazards.update(1/60,[actor]);
  assert.equal(hits.length,0,'the warning grants a real dodge window');
  for(let i=0;i<150&&!hits.length;i++)hazards.update(1/60,[actor]);
  assert.equal(hits.filter(hit=>hit.kind==='fish').length,1);
  assert.equal(fish.attack,0);assert.ok(fish.cooldown>2);
  hazards.dispose();
});

test('fast movement can evade a committed fish dash',()=>{
  const {hazards,hits}=setup();quietFish(hazards);
  const fish=hazards.fish[0];fish.cooldown=0;
  const actor={id:'player',to:fish.origin.clone().add(new THREE.Vector3(18,0,0)),from:new THREE.Vector3()};
  actor.to.y=0;actor.from.copy(actor.to);
  for(let i=0;i<145;i++){actor.from.copy(actor.to);actor.to.z+=27/60;hazards.update(1/60,[actor]);}
  assert.equal(hits.filter(hit=>hit.kind==='fish').length,0);
  hazards.dispose();
});

test('fish can be defeated with two shots or one heavy hit and reset cleanly',()=>{
  const {hazards}=setup();const fish=hazards.fish[0];
  assert.equal(hazards.hitFish(fish.actor,'pistol','shot1'),true);
  assert.equal(fish.health,1);
  assert.equal(hazards.hitFish(fish.actor,'pistol','shot1'),false);
  assert.equal(hazards.hitFish(fish.actor,'pistol','shot2'),true);
  assert.equal(fish.actor.gone,true);
  assert.equal(hazards.hitFish(fish.actor,'pistol','shot3'),false);
  hazards.reset();
  assert.equal(fish.actor.gone,false);
  assert.equal(hazards.hitFish(fish.actor,'bazooka','rocket'),true);
  assert.equal(fish.actor.gone,true);
  hazards.dispose();
});

test('at most two fish charge at the same time',()=>{
  const {hazards}=setup();quietFish(hazards);
  const actors=hazards.fish.slice(0,4).map((fish,index)=>{
    fish.cooldown=0;
    const to=fish.origin.clone().add(new THREE.Vector3(18,0,0));to.y=0;
    return {id:'kart'+index,to,from:to.clone()};
  });
  hazards.update(1/60,actors);
  assert.equal(hazards.fish.filter(fish=>fish.windup>0||fish.attack>0).length,MAX_ATTACKING_FISH);
  hazards.dispose();
});

test('moving fish and kart collision is swept in relative space',()=>{
  const actor={from:new THREE.Vector3(-5,0,0),to:new THREE.Vector3(5,0,0)};
  assert.equal(underwaterContact(actor,new THREE.Vector3(-5,2,0),1.5,3.5,new THREE.Vector3(5,2,0)),true);
  actor.from.z=actor.to.z=4;
  assert.equal(underwaterContact(actor,new THREE.Vector3(-5,2,0),1.5,3.5,new THREE.Vector3(5,2,0)),false);
});

test('pause freezes reach and contact timers; reset restores all plant poses',()=>{
  const {hazards,hits}=setup();quietFish(hazards);const plant=hazards.plants[0],actor={id:'player',to:plant.position.clone()};
  hazards.update(.2,[actor]);const time=hazards.time,reach=plant.reach.clone(),charge=plant.charge,count=hits.length;
  hazards.update(0,[actor]);assert.equal(hazards.time,time);assert.equal(plant.charge,charge);assert.ok(plant.reach.equals(reach));assert.equal(hits.length,count);
  actor.to.x+=5;for(let i=0;i<35;i++)hazards.update(1/60,[actor]);assert.ok(plant.reach.length()>2);
  hazards.reset();assert.equal(plant.damageUntil.size,0);assert.equal(plant.reach.length(),0);assert.equal(plant.charge,0);assert.equal(plant.head.position.x,.45);
  assert.notEqual(plant.stalk.geometry,hazards.plants[1].stalk.geometry,'independent deformation does not stretch every plant');
  hazards.dispose();
});
