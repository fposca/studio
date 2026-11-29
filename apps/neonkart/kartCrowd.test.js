import test from 'node:test';
import assert from 'node:assert/strict';
import { newSaladinoAttack, advanceSaladinoAttack, crowdPoints, wheelchairFlight, bombFlight } from './kartCrowdRules.js';

test('Saladino telegraphs, throws once, and waits before the next attack', () => {
  const state=newSaladinoAttack(), events=[];
  for(let i=0;i<240;i++){const event=advanceSaladinoAttack(state,1/60,15);if(event)events.push(event);}
  assert.deepEqual(events,['windup','throw','recover']);
  assert.ok(state.cooldown>0);
  const distant=newSaladinoAttack();for(let i=0;i<500;i++)assert.equal(advanceSaladinoAttack(distant,.05,60),null);
});
test('pausing or knocking down Saladino cannot release a pending bomb', () => {
  const state=newSaladinoAttack();state.cooldown=0;
  assert.equal(advanceSaladinoAttack(state,.1,15),'windup');
  const time=state.elapsed;assert.equal(advanceSaladinoAttack(state,0,15),null);assert.equal(state.elapsed,time);
  assert.equal(advanceSaladinoAttack(state,2,15,false),null);assert.equal(state.elapsed,time);
  state.phase='down';assert.equal(advanceSaladinoAttack(state,2,15),null);
});
test('the fast pedestrian doubles points and completes a full turn before disappearing', () => {
  assert.equal(crowdPoints('elder'),100);assert.equal(crowdPoints('saladino'),100);assert.equal(crowdPoints('wheelchair'),200);
  assert.ok(wheelchairFlight(.8).y>3);assert.equal(wheelchairFlight(.8).gone,false);
  assert.equal(wheelchairFlight(1.6).yaw,Math.PI*2);assert.equal(wheelchairFlight(1.6).gone,true);
});
test('bomb arcs reach the marked target in a bounded flight time', () => {
  for(const distance of [5,15,30]){
    const start={x:0,y:1.65,z:0},target={x:distance,y:.12,z:3},f=bombFlight(start,target),t=f.duration;
    assert.ok(t>=.65&&t<=1.4);assert.ok(Math.abs(start.x+f.vx*t-target.x)<1e-8);
    assert.ok(Math.abs(start.y+f.vy*t-6*t*t-target.y)<1e-8);
    assert.ok(Math.abs(start.z+f.vz*t-target.z)<1e-8);
  }
});
