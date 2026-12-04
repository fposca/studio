import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVE_CIRCUIT, TRACK_LENGTH, TRACK_WIDTH, MAR_DEL_PLATA_TRACK_WIDTH,
  setActiveTrack, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';
import { coinStations, TRAMPOLINE_SPOTS } from './kartCoinRules.js';
import { circuitCrowd, getCircuitProfile } from './kartDifficulty.js';
import { VENDEAJO_CIRCUITS } from './kartVendeajoRules.js';

test('Mar del Plata completes a coastal lap with a drivable start, pickups and its requested crowd', () => {
  setActiveTrack('marDelPlata');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'marDelPlata');
    assert.equal(TRACK_WIDTH, MAR_DEL_PLATA_TRACK_WIDTH);
    assert.ok(TRACK_LENGTH > 900);
    for (let i=0;i<400;i++) for (const lane of [-10,0,10]) {
      const p=sampleTrack(i/400,lane).position;
      assert.ok(canDrive(p.x,p.z), `lane ${lane} leaves road at ${i}`);
    }
    assert.equal(crossedStart(-145,49,51),true);
    let stage=0,laps=0,previousZ=sampleTrack(0).position.z+1;
    for (let i=0;i<=1500;i++) {
      const p=sampleTrack(i/1500).position;
      const result=advanceCheckpoints(stage,p.x,p.z,previousZ);
      stage=result.stage;laps+=Number(result.lap);previousZ=p.z;
    }
    assert.equal(laps,1);assert.equal(stage,0);
    assert.equal(TRAMPOLINE_SPOTS.marDelPlata.length,2);
    assert.ok(coinStations('marDelPlata',TRACK_LENGTH).length>80);
    const kinds=circuitCrowd('marDelPlata').map(p=>p.kind);
    assert.ok(kinds.filter(kind=>kind==='cleaner').length>=12);
    assert.ok(kinds.includes('elder')&&kinds.includes('elderWoman'));
    assert.ok(kinds.every(kind=>['cleaner','elder','elderWoman','wheelchair'].includes(kind)));
    assert.equal(getCircuitProfile('marDelPlata').vendeajo,true);
    assert.ok(VENDEAJO_CIRCUITS.includes('marDelPlata'));
  } finally { setActiveTrack('city'); }
});
