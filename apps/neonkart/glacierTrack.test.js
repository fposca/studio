import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GlacierHazards } from './GlacierHazards.js';
import { iciclePhase, ICICLE_WARNING, ICICLE_FALL } from './glacierHazardRules.js';
import { advanceIceTravelHeading, ICE_BRAKE_DECELERATION, ICE_COAST_DRAG } from './kartIceHandling.js';
import { ACTIVE_CIRCUIT, GLACIER_TRACK_WIDTH, TRACK_LENGTH, TRACK_WIDTH, setActiveTrack, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';

test('glacier is a broad closed loop and requires every checkpoint to complete a lap', () => {
  setActiveTrack('glacier');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'glacier');
    assert.equal(TRACK_WIDTH, GLACIER_TRACK_WIDTH);
    assert.ok(TRACK_LENGTH > 1250);
    const centers = Array.from({ length: 360 }, (_, i) => sampleTrack(i / 360).position);
    for (let i = 0; i < centers.length; i++) {
      for (const lane of [-11, 0, 11]) {
        const p = sampleTrack(i / 360, lane).position;
        assert.ok(canDrive(p.x, p.z), `lane ${lane} outside ice at ${i}`);
      }
      for (let j = i + 12; j < centers.length; j++) {
        if (j - i > centers.length - 12) continue;
        assert.ok(centers[i].distanceTo(centers[j]) > TRACK_WIDTH + 2, `ice overlaps ${i}-${j}`);
      }
    }
    assert.equal(crossedStart(-160, 19, 21), true);
    assert.equal(advanceCheckpoints(0, -160, 19, 21).lap, false);
    let stage = 0, laps = 0, previousZ = sampleTrack(0).position.z + 1;
    for (let i = 0; i <= 1500; i++) {
      const p = sampleTrack(i / 1500).position;
      const result = advanceCheckpoints(stage, p.x, p.z, previousZ);
      stage = result.stage; laps += Number(result.lap); previousZ = p.z;
    }
    assert.equal(laps, 1); assert.equal(stage, 0);
  } finally { setActiveTrack('city'); }
});

test('ice keeps momentum through steering and brakes less than asphalt', () => {
  assert.ok(ICE_BRAKE_DECELERATION < 39);
  assert.ok(ICE_COAST_DRAG < 1.45);
  const initial = advanceIceTravelHeading(0, 1, 31, .1);
  assert.ok(initial > 0 && initial < .4, `turn lag ${initial}`);
  const later = advanceIceTravelHeading(initial, 1, 31, .5);
  assert.ok(later > initial && later < 1);
  assert.equal(advanceIceTravelHeading(later, 1, 31, 0), later);
  assert.ok(Math.abs(advanceIceTravelHeading(3.1, -3.1, 20, .1) - 3.1) < .1);
});

test('icicles warn, fall, then strike grounded karts; jumping clears the impact', () => {
  setActiveTrack('glacier');
  const hits = [], sounds = [], scene = new THREE.Scene();
  const hazards = new GlacierHazards(scene, { impact() {} }, {
    onPlayer: kind => (hits.push(kind), true), onRival() { return true; }, onSound: name => sounds.push(name),
  });
  try {
    const drop = hazards.icicles[0];
    const actor = y => ({ id: 'player', from: new THREE.Vector3(drop.x, y, drop.z), to: new THREE.Vector3(drop.x, y, drop.z) });
    assert.equal(iciclePhase(drop.delay + .1, drop.delay).phase, 'warning');
    assert.equal(iciclePhase(drop.delay + ICICLE_WARNING + .1, drop.delay).phase, 'falling');
    assert.equal(iciclePhase(drop.delay + ICICLE_WARNING + ICICLE_FALL + .1, drop.delay).phase, 'impact');
    hazards.update(3.4, [actor(0)]);
    assert.deepEqual(hits, []); assert.ok(sounds.includes('icefallWarning'));
    hazards.update(2.2, [actor(0)]);
    assert.deepEqual(hits, ['icicle']);
    assert.ok(sounds.includes('icefallImpact'));
    hazards.reset(); hits.length = 0;
    hazards.update(5.6, [actor(2)]);
    assert.deepEqual(hits, []);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});

test('rolling snowball can hit a kart while crossing the ice', () => {
  setActiveTrack('glacier');
  const hits = [], scene = new THREE.Scene();
  const hazards = new GlacierHazards(scene, { impact() {} }, {
    onPlayer: kind => (hits.push(kind), true), onRival() { return true; }, onSound() {},
  });
  try {
    const p = sampleTrack(.18).position;
    const actor = { id: 'player', from: new THREE.Vector3(p.x, 0, p.z), to: new THREE.Vector3(p.x, 0, p.z) };
    hazards.update(.75, [actor]);
    assert.deepEqual(hits, ['snowball']);
    hazards.reset(); hits.length = 0;
    hazards.snowballs[0].age = 6.39;
    hazards.update(.02, [actor]);
    assert.deepEqual(hits, [], 'respawning off the road must not hit a kart at its center');
  } finally { hazards.dispose(); setActiveTrack('city'); }
});
