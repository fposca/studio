import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVE_CIRCUIT, FLORALIS_TRACK_WIDTH, TRACK_WIDTH, TRACK_LENGTH, setActiveTrack, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';

test('Floralis loop stays drivable around the plaza and completes one checkpointed lap', () => {
  setActiveTrack('floralis');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'floralis');
    assert.equal(TRACK_WIDTH, FLORALIS_TRACK_WIDTH);
    assert.ok(TRACK_LENGTH > 600 && TRACK_LENGTH < 1000);
    const centers = Array.from({length: 360}, (_, i) => sampleTrack(i / 360).position);
    for (let i = 0; i < centers.length; i++) {
      for (const lane of [-9, 0, 9]) {
        const p = sampleTrack(i / 360, lane).position;
        assert.ok(canDrive(p.x, p.z), `lane ${lane} outside track at ${i}`);
      }
      for (let j = i + 18; j < centers.length; j++) {
        if (j - i > centers.length - 18) continue;
        assert.ok(centers[i].distanceTo(centers[j]) > TRACK_WIDTH + 2, `track crosses itself at ${i}-${j}`);
      }
    }
    assert.equal(crossedStart(-105, 14, 17), true);
    let stage = 0, laps = 0, previousZ = sampleTrack(0).position.z + 1;
    for (let i = 0; i <= 1500; i++) {
      const p = sampleTrack(i / 1500).position;
      const result = advanceCheckpoints(stage, p.x, p.z, previousZ);
      stage = result.stage; laps += Number(result.lap); previousZ = p.z;
    }
    assert.equal(laps, 1); assert.equal(stage, 0);
  } finally { setActiveTrack('city'); }
});
