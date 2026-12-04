import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { setActiveTrack, sampleTrack, TRACK_LENGTH } from './track.js';
import { applySignatureStatus } from './kartSignatureRules.js';
import { CasaRosadaBirds, PLAZA_BIRD_STATIONS, BIRD_WARNING_SECONDS, URBAN_BIRD_CIRCUITS } from './CasaRosadaBirds.js';

function fixture() {
  setActiveTrack('casaRosada');
  const scene = new THREE.Scene(), hits = [], sounds = [], rewards = [];
  const birds = new CasaRosadaBirds(scene, {
    onPlayer: kind => hits.push(kind), onSound: event => sounds.push(event),
    onDefeat: point => rewards.push(point),
  });
  const point = sampleTrack(PLAZA_BIRD_STATIONS[0] - 14 / TRACK_LENGTH).position;
  const player = { id: 'player', from: point.clone(), to: point.clone() };
  const step = (seconds) => { for (let i = 0; i < Math.ceil(seconds * 60); i++) birds.update(1 / 60, [player]); };
  const until = phase => {
    for (let i = 0; i < 600 && birds.birds[0].phase !== phase; i++) step(1 / 60);
    assert.equal(birds.birds[0].phase, phase);
  };
  return { scene, birds, bird: birds.birds[0], hits, sounds, rewards, player, step, until };
}

test('a bird warns before diving, only one attacks, and contact hits once', () => {
  const { birds, bird, hits, sounds, step, until } = fixture();
  until('warning');
  step(BIRD_WARNING_SECONDS * .8);
  assert.equal(bird.phase, 'warning');
  assert.equal(bird.marker.visible, true);
  assert.deepEqual(hits, []);
  assert.ok(sounds.includes('birdWarning'));
  assert.equal(birds.birds.filter(b => ['warning', 'dive'].includes(b.phase)).length, 1);
  until('dive');
  assert.ok(sounds.includes('birdDive'));
  until('retreat'); step(.5);
  assert.deepEqual(hits, ['bird']);
  assert.equal(bird.marker.visible, false);
  birds.dispose();
});

test('the dive commits to its marked location so moving away avoids it', () => {
  const { birds, bird, hits, player, step, until } = fixture();
  until('dive');
  const aim = bird.aim.clone();
  player.to.x += 30; player.from.copy(player.to);
  step(1.2);
  assert.deepEqual(bird.aim.toArray(), aim.toArray());
  assert.equal(bird.phase, 'retreat');
  assert.deepEqual(hits, []);
  birds.dispose();
});

test('shooting a bird cancels its attack, rewards once and reset restores it', () => {
  const { scene, birds, bird, hits, rewards, step, until } = fixture();
  until('warning');
  assert.equal(birds.hit(bird.actor), true);
  assert.equal(birds.hit(bird.actor), false);
  assert.equal(rewards.length, 1);
  assert.equal(bird.actor.gone, true);
  assert.equal(bird.marker.visible, false);
  step(2);
  assert.deepEqual(hits, []);
  assert.equal(bird.holder.visible, false);
  birds.reset();
  assert.equal(bird.phase, 'patrol');
  assert.equal(bird.actor.gone, false);
  assert.equal(bird.holder.visible, true);
  birds.dispose();
  assert.equal(scene.children.length, 0);
});

test('pause and signature freeze stop an active dive', () => {
  const { birds, bird, player, until } = fixture();
  until('dive');
  const before = bird.holder.position.clone(), elapsed = bird.elapsed;
  birds.update(0, [player]);
  assert.deepEqual(bird.holder.position.toArray(), before.toArray());
  assert.equal(bird.elapsed, elapsed);
  applySignatureStatus(bird.actor, 'ice', birds.time + 2);
  birds.update(.3, [player]);
  assert.deepEqual(bird.holder.position.toArray(), before.toArray());
  assert.equal(bird.elapsed, elapsed);
  birds.dispose();
});


test('urban circuits spawn visible birds that warn and dive while the school stays safe', () => {
  assert.deepEqual(URBAN_BIRD_CIRCUITS, [
    'casaRosada', 'city', 'caminito', 'floralis', 'puertoMadero', 'puertoMadryn', 'marDelPlata',
  ]);
  assert.equal(URBAN_BIRD_CIRCUITS.includes('tutorial'), false);
  for (const circuit of URBAN_BIRD_CIRCUITS) {
    setActiveTrack(circuit);
    const warnings = [], hits = [], scene = new THREE.Scene();
    const birds = new CasaRosadaBirds(scene, {
      onWarning: () => warnings.push(circuit),
      onPlayer: kind => hits.push(kind),
    });
    const point = sampleTrack(PLAZA_BIRD_STATIONS[0] - 14 / TRACK_LENGTH).position;
    const player = { id: 'player', from: point.clone(), to: point.clone() };
    let sawDive = false;
    for (let i = 0; i < 600 && !hits.length; i++) {
      birds.update(1 / 60, [player]);
      if (birds.birds[0].phase === 'dive') sawDive = true;
    }
    assert.ok(warnings.length, circuit + ' never warned');
    assert.ok(sawDive, circuit + ' never dived');
    assert.deepEqual(hits, ['bird'], circuit + ' did not hit the player');
    assert.equal(birds.actors.length, PLAZA_BIRD_STATIONS.length);
    birds.dispose();
    assert.equal(scene.children.length, 0);
  }
});
