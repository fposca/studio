import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartSideFlameState, SIDE_FLAME, sideFlameHits } from './kartVehiclePerkRules.js';
import { KartVehiclePerks } from './KartVehiclePerks.js';
import { KartCoinPerks, coinPerks, COIN_PERKS_KEY } from './kartCoinPerks.js';

test('1000 and 1500 unlock once and legacy coin totals unlock the new rewards on reload', () => {
  let saved=JSON.stringify({total:999});
  const storage={getItem:key=>key===COIN_PERKS_KEY?saved:null,setItem:(_key,value)=>{saved=value;}};
  const perks=new KartCoinPerks(storage);
  assert.equal(perks.state.ledUnlocked,false);
  assert.equal(perks.collect().unlockedLed,true);
  assert.equal(perks.collect().unlockedLed,false);
  perks.collect(498);
  assert.equal(perks.state.sideFlameUnlocked,false);
  assert.equal(perks.collect().unlockedSideFlame,true);
  assert.equal(perks.collect().unlockedSideFlame,false);
  assert.equal(new KartCoinPerks(storage).state.sideFlameUnlocked,true);
  assert.equal(coinPerks(1600).next,null);
});

test('exactly three lateral bursts per race, with no refills from boarding or repeated unlock sync', () => {
  const ammo=new KartSideFlameState();
  assert.equal(ammo.fire(false),false);
  ammo.sync(true);
  assert.equal(ammo.fire(true,false),false);
  assert.equal(ammo.ammo,3);
  for(let i=0;i<3;i++){
    assert.equal(ammo.fire(true),true);
    assert.equal(ammo.ammo,2-i);
    assert.equal(ammo.fire(true),false,'cooldown rejects extra clicks');
    ammo.sync(true);
    ammo.update(SIDE_FLAME.cooldown+.01);
  }
  ammo.update(100);ammo.sync(true);
  assert.equal(ammo.fire(true),false);
  ammo.reset(true);
  assert.equal(ammo.ammo,3);
  assert.equal(ammo.fire(true),true);
  ammo.update(.1,false);
  assert.equal(ammo.active,0);
  assert.equal(ammo.ammo,2);
});

test('lateral cones hit both sides, rotate with the car, respect height and stop at barriers', () => {
  const position={x:0,y:0,z:0};
  for(const side of [-1,1]){
    assert.equal(sideFlameHits(position,0,{x:side*4,y:.85,z:0}),true);
    assert.equal(sideFlameHits(position,Math.PI/2,{x:0,y:.85,z:side*4}),true);
  }
  for(const target of [{x:0,y:.85,z:4},{x:0,y:.85,z:-4},{x:4,y:5,z:0},{x:10,y:.85,z:0}])assert.equal(sideFlameHits(position,0,target),false);
  assert.equal(sideFlameHits(position,0,{x:5,y:.85,z:0},.65,1.1,[6,2]),false);
});

test('one burst damages each target once, including rival karts, and a second burst can damage again', () => {
  const scene=new THREE.Scene(),hits=[],rivalHits=[];
  const effects={impact(){},lateralJet(){}};
  const perks=new KartVehiclePerks(scene,effects,{onTargetHit:(actor,type,id)=>hits.push({actor,type,id}),onRivalHit:actor=>rivalHits.push(actor)});
  const holder=new THREE.Group();holder.position.set(-4,0,0);
  const pedestrian={holder,mode:'walk',hitHeight:.85};
  const rival={root:new THREE.Group()};rival.root.position.set(4,0,0);
  const options={position:new THREE.Vector3(),heading:0,perks:coinPerks(1500),inVehicle:true};
  assert.equal(perks.fire(true),true);
  for(let i=0;i<90;i++)perks.update(1/60,options,[pedestrian],[rival]);
  assert.equal(hits.length,1);assert.equal(rivalHits.length,1);assert.equal(hits[0].type,'fire');
  perks.update(1,options);
  assert.equal(perks.fire(true),true);
  perks.update(.03,options,[pedestrian],[rival]);
  assert.equal(hits.length,2);assert.equal(rivalHits.length,2);assert.notEqual(hits[0].id,hits[1].id);
  perks.update(.01,{...options,inVehicle:false});
  assert.equal(perks.state.active,0);
  assert.equal(perks.state.ammo,1);
  perks.reset(true);assert.equal(perks.state.ammo,3);
  perks.dispose();assert.equal(scene.children.length,0);
});

test('a lateral burst catches targets crossed between frames without hitting through the road boundary', () => {
  let hits=0;
  const perks=new KartVehiclePerks(new THREE.Scene(),{impact(){},lateralJet(){}},{onTargetHit:()=>hits++,isClear:x=>x<3});
  const options={position:new THREE.Vector3(0,0,-3),heading:0,perks:coinPerks(1500),inVehicle:true};
  const target=x=>{const holder=new THREE.Group();holder.position.set(x,0,0);return {holder,hitHeight:.85};};
  const targets=[target(-4),target(5)];
  perks.fire(true);perks.update(.01,options,targets);
  options.position.z=3;perks.update(.05,options,targets);
  assert.equal(hits,1);
  perks.dispose();
});
