import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SpaceHazards } from './SpaceHazards.js';
import { meteorPhase, METEOR_WARNING, METEOR_FALL, METEOR_IMPACT, METEOR_CYCLE } from './spaceMeteorRules.js';
import { setActiveTrack, ACTIVE_CIRCUIT, TRACK_LENGTH, TRACK_WIDTH, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';

test('the orbital circuit has a wide complete loop without crossing its own road', () => {
  setActiveTrack('space');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'space');
    assert.equal(TRACK_WIDTH, 26);
    assert.ok(TRACK_LENGTH > 1000);
    const centers = Array.from({ length: 360 }, (_, i) => sampleTrack(i / 360).position);
    for (let i = 0; i < centers.length; i++) {
      for (const lane of [-10, 0, 10]) {
        const p = sampleTrack(i / 360, lane).position;
        assert.ok(canDrive(p.x, p.z), `lane ${lane} outside the track at ${i}`);
      }
      for (let j = i + 12; j < centers.length; j++) {
        if (j - i > centers.length - 12) continue;
        assert.ok(centers[i].distanceTo(centers[j]) > TRACK_WIDTH + 2, `road overlaps between ${i} and ${j}`);
      }
    }
  } finally { setActiveTrack('city'); }
});

test('the orbital finish only counts after all five checkpoints', () => {
  setActiveTrack('space');
  try {
    assert.equal(crossedStart(-165, -1, 1), true);
    assert.equal(advanceCheckpoints(0, -165, -1, 1).lap, false);
    let stage = 0, laps = 0, previousZ = sampleTrack(0).position.z + 1;
    for (let i = 0; i <= 1500; i++) {
      const p = sampleTrack(i / 1500).position;
      const result = advanceCheckpoints(stage, p.x, p.z, previousZ);
      stage = result.stage; laps += Number(result.lap); previousZ = p.z;
    }
    assert.equal(laps, 1); assert.equal(stage, 0);
  } finally { setActiveTrack('city'); }
});


test('orbital resonance pads hit grounded karts once and can be jumped', () => {
  setActiveTrack('space');
  const hits = [], scene = new THREE.Scene();
  const hazards = new SpaceHazards(scene, { impact() {} }, {
    onPlayer: kind => (hits.push(kind), true), onRival() { return true; }, onSound() {},
  });
  try {
    const pad = hazards.pads[0];
    const actor = y => ({ id: 'player', from: new THREE.Vector3(pad.x, y, pad.z), to: new THREE.Vector3(pad.x, y, pad.z) });
    hazards.update(.1, [actor(0)]); hazards.update(.1, [actor(0)]);
    assert.deepEqual(hits, ['resonance']);
    hazards.reset(); hazards.update(.1, [actor(2)]);
    assert.deepEqual(hits, ['resonance']);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});

test('meteor timing gives a warning before falling, impact, and repeat', () => {
  const delay = 3.5;
  assert.equal(meteorPhase(delay - .01, delay).phase, 'waiting');
  assert.equal(meteorPhase(delay, delay).phase, 'warning');
  assert.equal(meteorPhase(delay + METEOR_WARNING + .001, delay).phase, 'falling');
  assert.equal(meteorPhase(delay + METEOR_WARNING + METEOR_FALL + .001, delay).phase, 'impact');
  assert.equal(meteorPhase(delay + METEOR_WARNING + METEOR_FALL + METEOR_IMPACT + .001, delay).phase, 'cooldown');
  assert.deepEqual(meteorPhase(delay + METEOR_CYCLE, delay), { phase: 'warning', cycle: 1, progress: 0 });
});

test('orbital meteors warn, hit a grounded kart once, and can be jumped', () => {
  setActiveTrack('space');
  const hits = [], rivalHits = [], sounds = [], scene = new THREE.Scene();
  const hazards = new SpaceHazards(scene, { impact() {} }, {
    onPlayer: kind => (hits.push(kind), true), onRival: (id, kind) => (rivalHits.push([id, kind]), true),
    onSound: name => sounds.push(name),
  });
  try {
    const meteor = hazards.meteors[0], point = sampleTrack(meteor.progress, -6).position;
    const actor = y => ({ id: 'player', from: new THREE.Vector3(point.x, y, point.z),
      to: new THREE.Vector3(point.x, y, point.z) });
    for (let i = 0; i < 80; i++) hazards.update(.05, [actor(0)]);
    assert.equal(meteor.phase, 'warning');
    assert.equal(meteor.target.visible, true);
    for (let i = 0; i < 40; i++) hazards.update(.05, [actor(0)]);
    assert.deepEqual(hits, ['meteor']);
    const rival = { id: 'rival-1', from: new THREE.Vector3(point.x, 0, point.z), to: new THREE.Vector3(point.x, 0, point.z) };
    hazards.update(.05, [actor(0), rival]);
    hazards.update(.05, [actor(0), rival]);
    assert.deepEqual(hits, ['meteor']);
    assert.deepEqual(rivalHits, [['rival-1', 'meteor']]);
    assert.ok(sounds.includes('meteorFall'));
    assert.ok(sounds.includes('meteorImpact'));
    hazards.reset();
    for (let i = 0; i < 140; i++) hazards.update(.05, [actor(3)]);
    assert.deepEqual(hits, ['meteor']);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});
