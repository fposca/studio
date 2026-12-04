import test from 'node:test';
import assert from 'node:assert/strict';
import { NEONBURGUER_LOT as lot, neonBurguerDrive, shopEntranceState } from './neonBurguerAccess.js';
import { canDrive, setActiveTrack } from './track.js';

test('the whole drive-through joins the track, clears the building and returns to the race', () => {
  setActiveTrack('city');
  const points = [[29,lot.entryZ], [75,lot.entryZ], [75,103.3], [75,lot.exitZ], [30,lot.exitZ]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    for (let step = 0; step <= 100; step++) {
      const x = a[0] + (b[0]-a[0])*step/100, z = a[1] + (b[1]-a[1])*step/100;
      assert.equal(canDrive(x,z),true,`blocked route at ${x},${z}`);
      assert.equal(neonBurguerDrive(x,z,2.2),true,'wide vehicles fit too');
    }
  }
  assert.equal(lot.laneHalfWidth * 2, 10, 'entry and exit keep a ten-unit painted opening');
  for (const z of [lot.entryZ, lot.exitZ]) {
    for (const edge of [-1, 1]) {
      assert.equal(neonBurguerDrive(55, z + edge * (lot.laneHalfWidth - 2.2), 2.2), true,
        'wide vehicles can use the full clear lane');
      assert.equal(neonBurguerDrive(55, z + edge * (lot.laneHalfWidth - 2.2 + .05), 2.2), false,
        'vehicle radius stays inside the painted shoulder');
    }
  }
  for (const [x,z] of [[58,99],[68.8,99],[75,122],[85,103]]) assert.equal(canDrive(x,z),false);
  setActiveTrack('glacier');
  assert.equal(canDrive(75,103.3),false,'the city service lane is not a shortcut on other tracks');
  setActiveTrack('city');
});

test('window hints require braking and landing, allow any kart, and enforce one visit', () => {
  const atWindow = {circuit:'city',mode:'race',x:75,z:103.3};
  assert.equal(shopEntranceState({...atWindow,x:45,z:lot.entryZ}),'approach');
  assert.equal(shopEntranceState({...atWindow,speed:8}),'brake');
  assert.equal(shopEntranceState({...atWindow,speed:-3}),'brake');
  assert.equal(shopEntranceState({...atWindow,jumpY:1}),'brake');
  assert.equal(shopEntranceState({...atWindow,speed:.8}),'ready');
  assert.equal(shopEntranceState({...atWindow,visits:1}),'exit');
  assert.equal(shopEntranceState({...atWindow,visits:1,x:22,z:60}),null);
  assert.equal(shopEntranceState({...atWindow,visits:1,onFoot:true,x:46.7,z:99}),'walk-exit');
  assert.equal(shopEntranceState({...atWindow,circuit:'space'}),null);
  assert.equal(shopEntranceState({...atWindow,mode:'menu'}),null);
  assert.equal(shopEntranceState({...atWindow,x:68.8}),null,'no service through a wall');
  assert.equal(shopEntranceState({...atWindow,onFoot:true}),null);
  assert.equal(shopEntranceState({...atWindow,onFoot:true,x:46.7,z:99}),'ready');
});
