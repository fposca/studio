import test from "node:test";
import assert from "node:assert/strict";
import { createChapter16Obstacles, chapter16BlocksMovement, chapter16ObstacleActive } from "./chapter16Collision.js";
import { canStandChapter16, canMoveChapter16Ground } from "./chapter16Layout.js";
const explored={pathSeen:true,arenaUnlocked:true,chamberReached:true,patternKnown:true};
const solids=createChapter16Obstacles();
const archive=solids.find(o=>o.id==='archive'),chamber=solids.find(o=>o.id==='chamber');
const blocked=(o,x,z,current,p=explored)=>chapter16BlocksMovement(o,x,z,current,p);
test('archive, resonator and columns stop walking; rounded corners permit sliding',()=>{
  assert.equal(blocked(archive,0,2.45,{x:0,z:2.6}),true);
  assert.equal(blocked(chamber,0,-3.45,{x:0,z:-3.3}),true);
  assert.equal(blocked(chamber,2.1,-5.5,{x:2.1,z:-5.2}),false);
  const column=solids.find(o=>o.id==='column:8.4');
  assert.equal(blocked(column,8.4,-26.95,{x:8.4,z:-26.8}),true);
  assert.equal(blocked(archive,.98,2.45,{x:.98,z:2.6}),false);
});
test('old saves inside a new prop can leave, but cannot travel deeper inside',()=>{
  assert.equal(blocked(chamber,0,-5.6,{x:0,z:-5.5}),false);
  assert.equal(blocked(chamber,0,-5.5,{x:0,z:-5.6}),true);
  assert.equal(blocked(archive,.1,1.6,{x:0,z:1.6}),false);
  let player={x:0,z:1.6};
  for(let i=0;i<30;i++){const z=player.z+.1;if(!blocked(archive,player.x,z,player))player.z=z;}
  assert.ok(player.z>4);
});
test('invisible pads and unrevealed boss never leave invisible walls',()=>{
  const pad=solids.find(o=>o.id==='pattern:1'),final=solids.find(o=>o.id==='final:1'),boss=solids.find(o=>o.id==='rulo'),shield=solids.find(o=>o.phase==='shield');
  assert.equal(chapter16ObstacleActive(pad,{}),false);
  assert.equal(chapter16ObstacleActive(pad,{chamberReached:true}),true);
  assert.equal(chapter16ObstacleActive(pad,explored),false);
  assert.equal(chapter16ObstacleActive(final,{anomalyAwake:true}),true);
  assert.equal(chapter16ObstacleActive(final,{anomalyAwake:true,finalReady:true}),false);
  assert.equal(chapter16ObstacleActive(boss,{}),false);
  assert.equal(chapter16ObstacleActive(boss,{bossIntroduced:true}),true);
  assert.equal(chapter16ObstacleActive(shield,{bossHealth:0}),false);
  assert.equal(chapter16ObstacleActive(shield,{bossIntroduced:true,bossHealth:6}),true);
});
test('sprinting stops before props across 20, 30 and 60 fps; interaction distances remain reachable',()=>{
  for(const dt of [.05,1/30,1/60]){
    let player={x:0,z:4};
    for(let i=0;i<180;i++){const z=player.z-5*dt;if(!blocked(archive,0,z,player))player.z=z;}
    assert.ok(player.z>=2.495&&player.z<2.75);
    assert.ok(player.z-1.6<2.5); // Tape interaction.
    player={x:0,z:-2};
    for(let i=0;i<180;i++){const z=player.z-5*dt;if(!blocked(chamber,0,z,player))player.z=z;}
    assert.ok(player.z>=-3.43&&player.z<-3.17);
    assert.ok(Math.abs(player.z+5.5)<2.8); // Chamber interaction.
  }
});
test('safe floor follows the visible decks and old edge saves can return',()=>{
  assert.equal(canStandChapter16(2.1,14,explored),false);
  assert.equal(canStandChapter16(6.6,0,explored),false);
  assert.equal(canMoveChapter16Ground(6.8,0,explored,{x:7,z:0}),true);
  assert.equal(canMoveChapter16Ground(7.1,0,explored,{x:7,z:0}),false);
  assert.equal(canMoveChapter16Ground(6.8,-14,{}, {x:7,z:-14}),false);
  for(let z=21;z>=-36;z-=.1)assert.equal(canStandChapter16(0,z,explored),true,`route gap at ${z}`);
});
