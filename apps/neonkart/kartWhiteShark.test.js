import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartWhiteShark } from './KartWhiteShark.js';
import { WHITE_SHARK, damageWhiteShark, playerRamsShark } from './kartWhiteSharkRules.js';
import { setActiveTrack,sampleTrack,nearestTrack,TRACK_LENGTH } from './track.js';
import { forwardTrackGap } from './kartThreatRules.js';
import { kartContactSweep } from './kartCollisionRules.js';
import { mineTriggerTime } from './kartMineRules.js';

const state=()=>({health:WHITE_SHARK.health,phase:'chase',hits:new Set()});
function setup(){
  setActiveTrack('underwater');const scene=new THREE.Scene(),events=[];
  const shark=new KartWhiteShark(scene,{impact(){}},{onAttack:()=>events.push('attack'),onDefeat:r=>events.push(r),onRam:()=>events.push('ram')});
  const player=sampleTrack(.16).position;
  return {scene,shark,player,events};
}

test('great white needs four distinct ordinary hits; pellets and repeated blast callbacks count once',()=>{
  const s=state();
  for(let i=0;i<3;i++){assert.equal(damageWhiteShark(s,i%2?'ram':'shrapnel',`hit:${i}`),true);assert.equal(damageWhiteShark(s,'shrapnel',`hit:${i}`),false);}
  assert.equal(s.health,1);assert.equal(damageWhiteShark(s,'pistol','last'),true);assert.equal(s.phase,'down');assert.equal(damageWhiteShark(s,'orb','late'),false);
});
test('bazooka takes three health, orb four, mines and harpoons two',()=>{
  for(const [weapon,remaining] of [['bazooka',1],['orb',0],['mine',2],['fire',2],['harpoon',2]]){const s=state();damageWhiteShark(s,weapon,'one');assert.equal(s.health,remaining);}
  const s=state();damageWhiteShark(s,'bazooka','one');damageWhiteShark(s,'bazooka','two');assert.equal(s.health,0);
});
test('spawn waits for racing time and a stationary player is attacked without hurting the shark',()=>{
  const {shark,player,events}=setup();
  shark.update(0,{player});assert.equal(shark.active,false);
  shark.update(WHITE_SHARK.spawnDelay-.1,{player});assert.equal(shark.active,false);
  shark.update(.11,{player});assert.equal(shark.active,true);
  for(let i=0;i<1000&&!events.includes('attack');i++)shark.update(1/60,{player,from:player,speed:0});
  assert.ok(events.includes('attack'));assert.equal(shark.state.health,WHITE_SHARK.health);assert.equal(events.includes('ram'),false);
  shark.dispose();
});
test('each dash warns first and its locked direction can be evaded',()=>{
  const {shark,player,events}=setup();shark.spawn(player);
  shark.root.position.copy(player).add(new THREE.Vector3(0,1.6,10));shark.state.phase='windup';shark.phaseTime=0;
  shark.update(.3,{player});assert.equal(shark.state.phase,'windup');assert.equal(shark.warning.visible,true);assert.equal(events.length,0);
  shark.update(.9,{player});assert.equal(shark.state.phase,'dash');const direction=shark.direction.clone();
  const dodged=player.clone().add(new THREE.Vector3(16,0,0));
  for(let i=0;i<60;i++)shark.update(1/60,{player:dodged,from:dodged});
  assert.ok(shark.direction.equals(direction));assert.equal(events.includes('attack'),false);shark.dispose();
});
test('close contact during warning is harmless until the white shark actually dashes',()=>{
  const {shark,player,events}=setup();shark.spawn(player);
  shark.root.position.copy(player).setY(1.6);shark.state.phase='windup';shark.phaseTime=0;
  shark.update(.3,{player,from:player,speed:0,onFoot:true});
  assert.equal(shark.state.phase,'windup');assert.equal(events.includes('attack'),false);
  assert.equal(shark.touching,false);shark.dispose();
});
test('a player ram damages once; continuous overlap and on-foot contact cannot farm hits',()=>{
  const {shark,player,events}=setup();shark.spawn(player);shark.root.position.copy(player).setY(1.6);shark.state.phase='recover';shark.recoverTime=10;
  const from=player.clone().add(new THREE.Vector3(-6,0,0));
  shark.update(.1,{player,from,speed:27});assert.equal(shark.state.health,3);assert.ok(events.includes('ram'));
  for(let i=0;i<30;i++)shark.update(1/60,{player,from:player,speed:0});assert.equal(shark.state.health,3);
  const contact=kartContactSweep(from,player,shark.root.position,shark.root.position,3.25);
  assert.equal(playerRamsShark(contact,from,player,shark.root.position,shark.root.position,.1,true),false);shark.dispose();
});
test('mines can contact the low-swimming belly',()=>{
  const {shark,player}=setup();shark.spawn(player);
  const mine={position:shark.minePosition.clone().setY(.035),age:1};
  assert.notEqual(mineTriggerTime(mine,shark.minePrevious,shark.minePosition,.1,2.5),null);shark.dispose();
});
test('defeat rewards once, removes targeting and persists for the race; reset restores the boss',()=>{
  const {scene,shark,player,events}=setup();shark.spawn(player);
  shark.hit('bazooka','one');shark.hit('bazooka','two');shark.hit('bazooka','two');
  assert.equal(shark.active,false);assert.equal(shark.actor.gone,true);assert.equal(shark.healthBar.visible,false);assert.deepEqual(events,[1500]);
  for(let i=0;i<300;i++)shark.update(.1,{player});assert.equal(shark.root.visible,false);assert.equal(shark.state.phase,'down');
  shark.reset();assert.equal(shark.state.health,4);assert.equal(shark.state.phase,'waiting');assert.equal(shark.state.hits.size,0);
  shark.dispose();assert.equal(scene.children.length,0);
});
test('pausing freezes an active attack and defeat animation',()=>{
  const {shark,player}=setup();shark.spawn(player);shark.state.phase='dash';shark.direction.set(1,0,0);
  const p=shark.root.position.clone();shark.update(0,{player});assert.ok(shark.root.position.equals(p));
  shark.hit('bazooka','a');shark.hit('bazooka','b');shark.update(0,{player});assert.ok(shark.root.position.equals(p));assert.equal(shark.phaseTime,0);shark.dispose();
});

test('every approach starts ahead and swims toward the kart, including after a missed dash',()=>{
  const {shark,player,events}=setup();
  const gap=()=>forwardTrackGap(nearestTrack(player.x,player.z).progress,nearestTrack(shark.root.position.x,shark.root.position.z).progress,TRACK_LENGTH);
  const facesPlayer=()=>new THREE.Vector3(0,0,1).applyQuaternion(shark.root.quaternion).dot(new THREE.Vector3().subVectors(player,shark.root.position).setY(0).normalize());
  shark.spawn(player);
  assert.ok(gap()>75,'first appearance is ahead on the track');
  assert.ok(facesPlayer()>.7,'the shark faces the driver');
  const firstGap=gap();
  for(let i=0;i<30;i++)shark.update(1/60,{player,from:player,speed:0});
  assert.ok(gap()<firstGap,'it swims against the racing direction');
  shark.recover();shark.phaseTime=shark.recoverTime;
  shark.update(1/60,{player,from:player,speed:0});
  assert.equal(shark.state.phase,'chase');
  assert.ok(gap()>75,'the next attack is prepared ahead again');
  assert.ok(facesPlayer()>.7);
  const behindProgress=(nearestTrack(player.x,player.z).progress-.04+1)%1;
  const behind=sampleTrack(behindProgress);
  shark.root.position.copy(behind.position).setY(1.6);shark.progress=behindProgress;
  shark.update(1/60,{player,from:player,speed:0});
  assert.ok(gap()>75,'a missed pass cannot become a chase from behind');
  assert.equal(events.includes('attack'),false,'relocating does not create a phantom hit');
  shark.reset();shark.spawn(player,40);
  assert.ok(gap()>100,'a fast driver gets extra warning distance');
  assert.equal(shark.attackIn,0,'the warning can start as soon as the shark is in range');
  shark.dispose();
});
