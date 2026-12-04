import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUIT_ORDER, circuitCrowd, getCircuitProfile } from './kartDifficulty.js';
import { setActiveTrack, ACTIVE_CIRCUIT, sampleTrack, nearestTrack, canDrive, TRACK_LENGTH, TRACK_WIDTH, advanceCheckpoints } from './track.js';

test('Valle de la Luna is a distinct, playable high-difficulty desert circuit', () => {
  setActiveTrack('valleDeLaLuna');
  try {
    const profile = getCircuitProfile('valleDeLaLuna');
    assert.equal(ACTIVE_CIRCUIT, 'valleDeLaLuna');
    assert.equal(CIRCUIT_ORDER.indexOf('valleDeLaLuna'), CIRCUIT_ORDER.indexOf('marDelPlata') + 1);
    assert.ok(TRACK_LENGTH > 900);
    assert.equal(TRACK_WIDTH, 24);
    assert.equal(profile.special, false);
    assert.equal(profile.policeLap, 0);
    assert.equal(profile.police, true);
    assert.equal(profile.reinforcements, true);
    assert.equal(profile.fbi, true);
    assert.ok(profile.rivalSpeed >= getCircuitProfile('marDelPlata').rivalSpeed);
    const crowd = circuitCrowd('valleDeLaLuna');
    assert.ok(crowd.filter(p => p.kind === 'saladino').length >= 5);
    assert.ok(crowd.filter(p => p.kind === 'linyera').length >= 5);
    assert.ok(crowd.every(p => p.kind !== 'witch'));
    for (let i = 0; i < 100; i++) {
      const p = sampleTrack(i / 100);
      assert.ok(canDrive(p.position.x, p.position.z));
      assert.ok(nearestTrack(p.position.x, p.position.z).distance < 2);
    }
    let stage = 0;
    for (const progress of [.2, .36, .52, .68, .84]) {
      const p = sampleTrack(progress).position;
      stage = advanceCheckpoints(stage, p.x, p.z, p.z + .1).stage;
    }
    assert.equal(stage, 5);
  } finally { setActiveTrack('city'); }
});
