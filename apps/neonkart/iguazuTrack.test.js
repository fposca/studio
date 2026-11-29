import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { IguazuHazards } from './IguazuHazards.js';
import { ACTIVE_CIRCUIT, IGUAZU_TRACK_WIDTH, TRACK_LENGTH, TRACK_WIDTH,
  setActiveTrack, sampleTrack, canDrive, crossedStart, advanceCheckpoints } from './track.js';

test('Iguazu is a complete wide circuit with a valid finish line and checkpoints', () => {
  setActiveTrack('iguazu');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'iguazu');
    assert.equal(TRACK_WIDTH, IGUAZU_TRACK_WIDTH);
    assert.ok(TRACK_LENGTH > 1200);
    for (let i = 0; i < 360; i++) {
      for (const lane of [-11, 0, 11]) {
        const p = sampleTrack(i / 360, lane).position;
        assert.ok(canDrive(p.x, p.z), `lane ${lane} is off the Iguazu track at ${i}`);
      }
    }
    assert.equal(crossedStart(-155, 20, 26), true);
    let stage = 0, laps = 0, previousZ = sampleTrack(0).position.z + 1;
    for (let i = 0; i <= 1500; i++) {
      const p = sampleTrack(i / 1500).position;
      const result = advanceCheckpoints(stage, p.x, p.z, previousZ);
      stage = result.stage; laps += Number(result.lap); previousZ = p.z;
    }
    assert.equal(laps, 1);
    assert.equal(stage, 0);
  } finally { setActiveTrack('city'); }
});

test('water jets warn before striking, and a jump clears their hit zone', () => {
  setActiveTrack('iguazu');
  const hits = [], sounds = [], scene = new THREE.Scene();
  const hazards = new IguazuHazards(scene, null, {
    onPlayer: kind => (hits.push(kind), true), onRival() { return true; }, onSound: kind => sounds.push(kind),
  });
  try {
    const jet = hazards.sprays[0];
    const actor = y => ({ id: 'player', from: new THREE.Vector3(jet.x, y, jet.z), to: new THREE.Vector3(jet.x, y, jet.z) });
    hazards.update(.4, [actor(0)]);
    assert.deepEqual(hits, []);
    assert.ok(jet.warningRing.visible);
    hazards.update(.6, [actor(0)]);
    assert.deepEqual(hits, ['spray']);
    assert.ok(sounds.includes('iguazuSpray'));
    hazards.reset(); hits.length = 0;
    hazards.update(1, [actor(2)]);
    assert.deepEqual(hits, []);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});

test('a log respawns at the river edge without sweeping backward through a kart', () => {
  setActiveTrack('iguazu');
  const hits = [], scene = new THREE.Scene();
  const hazards = new IguazuHazards(scene, null, {
    onPlayer: kind => (hits.push(kind), true), onRival() { return true; }, onSound() {},
  });
  try {
    const p = sampleTrack(hazards.logs[0].progress).position;
    const actor = { id: 'player', from: new THREE.Vector3(p.x, 0, p.z), to: new THREE.Vector3(p.x, 0, p.z) };
    hazards.logs[0].age = 7.59;
    hazards.update(.02, [actor]);
    assert.deepEqual(hits, []);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});
