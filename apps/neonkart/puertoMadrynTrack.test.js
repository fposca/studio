import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVE_CIRCUIT, TRACK_LENGTH, TRACK_WIDTH, PUERTO_MADRYN_TRACK_WIDTH,
  setActiveTrack, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';
import { coinStations, TRAMPOLINE_SPOTS } from './kartCoinRules.js';

test('Puerto Madryn is a drivable coastal loop with a valid finish and pickups', () => {
  setActiveTrack('puertoMadryn');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'puertoMadryn');
    assert.equal(TRACK_WIDTH, PUERTO_MADRYN_TRACK_WIDTH);
    assert.ok(TRACK_LENGTH > 900);
    for (let i = 0; i < 400; i++) for (const lane of [-10, 0, 10]) {
      const point = sampleTrack(i / 400, lane).position;
      assert.ok(canDrive(point.x, point.z), `lane ${lane} leaves road at ${i}`);
    }
    assert.equal(crossedStart(175, 39, 41), true);
    let stage = 0, laps = 0, previousZ = sampleTrack(0).position.z + 1;
    for (let i = 0; i <= 1500; i++) {
      const point = sampleTrack(i / 1500).position;
      const result = advanceCheckpoints(stage, point.x, point.z, previousZ);
      stage = result.stage; laps += Number(result.lap); previousZ = point.z;
    }
    assert.equal(laps, 1);
    assert.equal(stage, 0);
    assert.equal(TRAMPOLINE_SPOTS.puertoMadryn.length, 2);
    assert.ok(coinStations('puertoMadryn', TRACK_LENGTH).length > 80);
  } finally { setActiveTrack('city'); }
});
