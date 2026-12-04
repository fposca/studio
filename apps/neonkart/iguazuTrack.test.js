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

test('surges telegraph before impact, strike only once per wave, and catch jumping karts', () => {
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
    assert.equal(jet.phase, 'warning');
    assert.ok(jet.visual.warning.value > 0);
    assert.ok(sounds.includes('iguazuWarning'));
    hazards.update(.95, [actor(0)]);
    assert.deepEqual(hits, ['spray']);
    assert.ok(sounds.includes('iguazuSpray'));
    hazards.update(.5, [actor(0)]);
    assert.equal(hits.length, 1, 'continuous contact cannot drain health/shields every frame');
    hazards.reset(); hits.length = 0;
    hazards.update(1.4, [actor(2)]);
    assert.deepEqual(hits, ['spray'], 'jumping into falling water must still hurt');
  } finally { hazards.dispose(); setActiveTrack('city'); }
});

test('water has a safe escape lane, a recovery interval, and swept collisions at speed', () => {
  setActiveTrack('iguazu');
  const hits = [], hazards = new IguazuHazards(new THREE.Scene(), null, {
    onPlayer: kind => (hits.push(kind), true), onRival() { return true; }, onSound() {},
  });
  try {
    const jet = hazards.sprays[0];
    const safe = sampleTrack(jet.progress, -Math.sign(jet.lane) * 9).position;
    hazards.update(1.5, [{ id: 'player', from: safe, to: safe }]);
    assert.deepEqual(hits, [], 'the other side of the track remains passable');
    const cross = { id: 'player', from: new THREE.Vector3(jet.x - 9, 0, jet.z), to: new THREE.Vector3(jet.x + 9, 0, jet.z) };
    hazards.update(.01, [cross]);
    assert.deepEqual(hits, ['spray'], 'a fast kart cannot tunnel through a torrent');
    hazards.reset(); hits.length = 0;
    const center = new THREE.Vector3(jet.x, 0, jet.z);
    hazards.update(4, [{ id: 'player', from: center, to: center }]);
    assert.equal(jet.phase, 'off'); assert.deepEqual(hits, []);
    hazards.update(3.7, [{ id: 'player', from: center, to: center }]);
    assert.deepEqual(hits, ['spray'], 'the next wave is dangerous again');
  } finally { hazards.dispose(); setActiveTrack('city'); }
});

test('surges affect rivals, respect pause and reset, and keep collisions on low graphics', () => {
  setActiveTrack('iguazu');
  const hits = [], hazards = new IguazuHazards(new THREE.Scene(), null, {
    onPlayer() { return false; }, onRival: id => (hits.push(id), true), onSound() {},
  });
  try {
    const jet = hazards.sprays[0], rival = { name: 'rival' }, point = new THREE.Vector3(jet.x, 0, jet.z);
    const actors = [{ id: rival, from: point, to: point }];
    hazards.setQuality('low'); hazards.update(1.5, actors);
    assert.deepEqual(hits, [rival]);
    const time = hazards.time, power = jet.visual.strength.value;
    hazards.update(0, actors); assert.equal(hazards.time, time); assert.equal(jet.visual.strength.value, power);
    hazards.reset(); assert.equal(jet.visual.strength.value, 0); assert.equal(jet.hitActors.size, 0);
    hazards.update(1.5, actors); assert.deepEqual(hits, [rival, rival]);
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
