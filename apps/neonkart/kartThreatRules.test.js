import test from 'node:test';
import assert from 'node:assert/strict';
import { WitchCurse, newWitchAttack, advanceWitchAttack, newPoliceState, advancePoliceTrigger, damagePolice, forwardTrackGap, POLICE_HITS_TO_DEFEAT } from './kartThreatRules.js';
test('witch curse is bounded, refreshes without stacking, freezes at zero dt and resets',()=>{
 const c=new WitchCurse();c.hit();assert.equal(c.multiplier,.46);c.update(2);assert.equal(c.remaining,2.5);c.update(0);assert.equal(c.remaining,2.5);c.hit();assert.equal(c.remaining,4.5);c.update(5);assert.equal(c.multiplier,1);c.hit();c.reset();assert.equal(c.remaining,0);
});
test('witch walks, telegraphs one spell, recovers and cannot release it after being hit',()=>{
 const s=newWitchAttack();s.cooldown=0;assert.equal(advanceWitchAttack(s,.05,15),'windup');assert.equal(advanceWitchAttack(s,1,15),null);assert.equal(advanceWitchAttack(s,.13,15),'throw');assert.equal(advanceWitchAttack(s,.1,15),null);assert.equal(advanceWitchAttack(s,1.5,15),'recover');
 s.cooldown=0;advanceWitchAttack(s,.05,15);s.phase='down';assert.equal(advanceWitchAttack(s,2,15),null);
});
test('police requires sustained high speed; braking, pause and cooldown cannot spawn it',()=>{
 const s=newPoliceState();assert.equal(advancePoliceTrigger(s,1,30),false);assert.equal(advancePoliceTrigger(s,.1,20),false);assert.equal(s.fastTime,0);
 assert.equal(advancePoliceTrigger(s,0,40),false);assert.equal(advancePoliceTrigger(s,2,40,false),false);assert.equal(advancePoliceTrigger(s,1.7,30),true);assert.equal(s.health,POLICE_HITS_TO_DEFEAT);assert.equal(advancePoliceTrigger(s,3,40),false);
 s.phase='idle';s.cooldown=24;assert.equal(advancePoliceTrigger(s,1,44),false);assert.equal(s.cooldown,23);
});
test('one kart collision or weapon hit defeats the police; repeated contact cannot count again',()=>{
 for(const firstHit of ['ram:1','weapon:1','mine:1']){
  const s=newPoliceState();advancePoliceTrigger(s,2,30);
  assert.equal(s.health,1);
  assert.equal(damagePolice(s,firstHit),true);assert.equal(s.health,0);assert.equal(s.phase,'down');
  assert.equal(damagePolice(s,firstHit),false);assert.equal(damagePolice(s,'weapon:2'),false);
 }
});
test('pursuit uses the shortest signed distance across the start line on both circuits',()=>{
 for(const length of [709,1863]){assert.ok(Math.abs(forwardTrackGap(.99,.01,length)-.02*length)<1e-8);assert.ok(Math.abs(forwardTrackGap(.01,.99,length)+.02*length)<1e-8);}
});
