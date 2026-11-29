import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CemeteryHazards } from './CemeteryHazards.js';
import { ACTIVE_CIRCUIT, CEMETERY_TRACK_WIDTH, TRACK_LENGTH, TRACK_WIDTH, setActiveTrack, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';

test('cemetery is a wide, non-overlapping loop with a working finish line', () => {
  setActiveTrack('cemetery');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'cemetery');
    assert.equal(TRACK_WIDTH, CEMETERY_TRACK_WIDTH);
    assert.ok(TRACK_LENGTH > 1000);
    const centers = Array.from({ length: 360 }, (_, i) => sampleTrack(i / 360).position);
    for (let i = 0; i < centers.length; i++) {
      for (const lane of [-9, 0, 9]) {
        const p = sampleTrack(i / 360, lane).position;
        assert.ok(canDrive(p.x, p.z), `lane ${lane} outside track at ${i}`);
      }
      for (let j = i + 12; j < centers.length; j++) {
        if (j - i > centers.length - 12) continue;
        assert.ok(centers[i].distanceTo(centers[j]) > TRACK_WIDTH + 2, `road overlaps ${i}-${j}`);
      }
    }
    assert.equal(crossedStart(-125, -1, 1), true);
    assert.equal(advanceCheckpoints(0, -125, -1, 1).lap, false);
    let stage = 0, laps = 0, previousZ = sampleTrack(0).position.z + 1;
    for (let i = 0; i <= 1500; i++) {
      const p = sampleTrack(i / 1500).position;
      const result = advanceCheckpoints(stage, p.x, p.z, previousZ);
      stage = result.stage; laps += Number(result.lap); previousZ = p.z;
    }
    assert.equal(laps, 1); assert.equal(stage, 0);
  } finally { setActiveTrack('city'); }
});

test('grave hands warn before rising, hit grounded karts, and allow jumping', () => {
  setActiveTrack('cemetery');
  const hits = [], scene = new THREE.Scene();
  const hazards = new CemeteryHazards(scene, { impact() {} }, {
    onPlayer: kind => (hits.push(kind), true), onRival() { return true; }, onSound() {},
  });
  try {
    const hand = hazards.hands[0];
    const actor = y => ({ id: 'player', from: new THREE.Vector3(hand.x, y, hand.z), to: new THREE.Vector3(hand.x, y, hand.z) });
    hazards.update(.1, [actor(0)]);
    assert.equal(hand.active, false); assert.deepEqual(hits, []);
    for (let i = 0; i < 14; i++) hazards.update(.1, [actor(0)]);
    assert.equal(hand.active, true); assert.deepEqual(hits, ['grasp']);
    hazards.reset();
    for (let i = 0; i < 15; i++) hazards.update(.1, [actor(2)]);
    assert.deepEqual(hits, ['grasp']);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});
