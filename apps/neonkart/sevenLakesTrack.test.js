import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SevenLakesHazards } from './SevenLakesHazards.js';
import { ACTIVE_CIRCUIT, SEVEN_LAKES_TRACK_WIDTH, TRACK_LENGTH, TRACK_WIDTH,
  setActiveTrack, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';
import { coinStations, TRAMPOLINE_SPOTS } from './kartCoinRules.js';

test('Siete Lagos is a wide complete circuit with its own finish and checkpoints', () => {
  setActiveTrack('sevenLakes');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'sevenLakes');
    assert.equal(TRACK_WIDTH, SEVEN_LAKES_TRACK_WIDTH);
    assert.ok(TRACK_LENGTH > 1200);
    for (let i = 0; i < 360; i++) for (const lane of [-11, 0, 11]) {
      const p = sampleTrack(i / 360, lane).position;
      assert.ok(canDrive(p.x, p.z), `lane ${lane} leaves road at ${i}`);
    }
    assert.equal(crossedStart(-185, 18, 23), true);
    let stage = 0, laps = 0, previousZ = sampleTrack(0).position.z + 1;
    for (let i = 0; i <= 1500; i++) {
      const p = sampleTrack(i / 1500).position;
      const result = advanceCheckpoints(stage, p.x, p.z, previousZ);
      stage = result.stage; laps += Number(result.lap); previousZ = p.z;
    }
    assert.equal(laps, 1); assert.equal(stage, 0);
    assert.equal(TRAMPOLINE_SPOTS.sevenLakes.length, 2);
    assert.ok(coinStations('sevenLakes', TRACK_LENGTH).length > 80);
  } finally { setActiveTrack('city'); }
});


test('warned rockfall crosses the road once and can be jumped', () => {
  setActiveTrack('sevenLakes');
  const hits = [], sounds = [], scene = new THREE.Scene();
  const hazards = new SevenLakesHazards(scene, null, {
    onPlayer: kind => (hits.push(kind), true), onRival: () => true, onSound: sound => sounds.push(sound),
  });
  try {
    const position = sampleTrack(hazards.rocks[0].progress).position;
    const actor = y => ({ id: 'player', from: new THREE.Vector3(position.x, y, position.z), to: new THREE.Vector3(position.x, y, position.z) });
    hazards.update(.4, [actor(0)]);
    assert.equal(hazards.rocks[0].marker.visible, true);
    assert.deepEqual(hits, []);
    for (let i = 0; i < 120; i++) hazards.update(.04, [actor(0)]);
    assert.deepEqual(hits, ['rock']);
    assert.ok(sounds.includes('lakesRockWarning') && sounds.includes('lakesRockRoll'));
    hazards.reset(); hits.length = 0;
    for (let i = 0; i < 120; i++) hazards.update(.04, [actor(3)]);
    assert.deepEqual(hits, []);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});
