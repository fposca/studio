import test from 'node:test';
import assert from 'node:assert/strict';
import { setActiveTrack, ACTIVE_CIRCUIT, TRACK_LENGTH, TRACK_WIDTH, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';
import { groundHazardHit, flyingHazardHit, geyserIsActive } from './infernalHazardRules.js';

test('the infernal circuit has a wider 1.8 km loop with no overlapping road sections', () => {
  setActiveTrack('infernal');
  try {
    assert.equal(ACTIVE_CIRCUIT,'infernal');
    assert.equal(TRACK_WIDTH,22);
    assert.ok(TRACK_LENGTH>1800);
    const positions=Array.from({length:400},(_,i)=>sampleTrack(i/400).position);
    for(let i=0;i<positions.length;i++){
      assert.ok(canDrive(positions[i].x,positions[i].z),`track point ${i} lies outside the road`);
      for(let j=i+10;j<positions.length;j++){
        if(j-i>positions.length-10)continue;
        assert.ok(positions[i].distanceTo(positions[j])>TRACK_WIDTH+2,`track overlaps at ${i},${j}`);
      }
    }
  } finally {setActiveTrack('city');}
  assert.equal(ACTIVE_CIRCUIT,'city');assert.equal(TRACK_WIDTH,20);
});

test('the infernal finish line only awards a lap after the whole route', () => {
  setActiveTrack('infernal');
  try {
    let stage=0,laps=0,previousZ=sampleTrack(0).position.z+1;
    for(let i=0;i<=1200;i++){
      const p=sampleTrack(i/1200).position;
      const result=advanceCheckpoints(stage,p.x,p.z,previousZ);
      stage=result.stage;if(result.lap)laps++;previousZ=p.z;
    }
    assert.equal(laps,1);assert.equal(stage,0);
    assert.equal(crossedStart(-43,-81,-79),true);
    assert.equal(crossedStart(0,-81,-79),false);
  }finally{setActiveTrack('city');}
});

test('lava and fire columns can be jumped; flying fireballs use the whole frame',()=>{
  const actor=(from,to)=>({from,to});
  const point=(x,y=0,z=0)=>({x,y,z});
  const hazard=point(0);
  assert.equal(groundHazardHit(hazard,actor(point(-5),point(5)),3),true);
  assert.equal(groundHazardHit(hazard,actor(point(-5,1.8),point(5,1.8)),3),false);
  assert.equal(flyingHazardHit(point(-5,1),point(5,1),actor(point(0),point(0))),true);
  assert.equal(flyingHazardHit(point(-5,5),point(5,5),actor(point(0),point(0))),false);
  assert.equal(geyserIsActive(1.4,0),true);
  assert.equal(geyserIsActive(.5,0),false);
});
