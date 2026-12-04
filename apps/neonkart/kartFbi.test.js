import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartFbi } from './KartFbi.js';
import { setActiveTrack, sampleTrack, TRACK_LENGTH, canDrive } from './track.js';

function fixture(circuit = 'city') {
  setActiveTrack(circuit);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), shots = [], hits = [], rams = [];
  const fbi = new KartFbi(scene, { burst() {} }, {
    onSound(event) { if (event === 'fbiShot') shots.push({ time: fbi.fire.time, phase: fbi.state.phase, bullets: fbi.bullets.length }); },
    onBullet() { hits.push(true); }, onRam(actor, token) { rams.push(token); fbi.hit(null, token); },
  });
  const model = new THREE.Group(); fbi.root.add(model);
  fbi.attach({ model, mixer: new THREE.AnimationMixer(model) }, new THREE.AnimationClip('walk', 1.8, []), new THREE.AnimationClip('fire', 3, []));
  const player = sampleTrack(.04).position;
  const update = (dt = 1 / 60, from = player, speed = 0) => fbi.update(dt, { player, from, speed, camera });
  fbi.state.rams = 5; update();
  return { fbi, player, update, shots, hits, rams };
}

test('FBI spawns on drivable ground on all thirteen circuits', () => {
  for (const circuit of ['city', 'infernal', 'space', 'cemetery', 'glacier', 'iguazu', 'caminito', 'floralis', 'sevenLakes', 'puertoMadero', 'puertoMadryn', 'marDelPlata', 'valleDeLaLuna']) {
    const { fbi } = fixture(circuit);
    assert.equal(fbi.active, true, circuit);
    assert.equal(canDrive(fbi.root.position.x, fbi.root.position.z, .8), true, circuit);
    fbi.dispose();
  }
});

test('agent actually advances at high frame rates; fire events share the real mixer clock', () => {
  const { fbi, player, update, shots, hits } = fixture();
  const initial = fbi.root.position.clone();
  for (let i = 0; i < 60; i++) update(1 / 120);
  assert.ok(initial.distanceTo(fbi.root.position) > 2, 'no snapping to nearest track sample');
  player.copy(sampleTrack(fbi.progress - 13 / TRACK_LENGTH, fbi.lane).position);
  for (let i = 0; i < 110; i++) update();
  assert.equal(shots.length, 3); assert.equal(hits.length, 3);
  shots.forEach((shot, i) => {
    assert.equal(shot.phase, 'fire'); assert.ok(shot.bullets > 0);
    assert.ok(Math.abs(shot.time - [.36, .84, 1.44][i]) < .04);
  });
  const clock = fbi.fire.time; update(0); assert.equal(fbi.fire.time, clock);
  fbi.reset(); assert.equal(fbi.bullets.length, 0); assert.equal(fbi.root.visible, false); assert.equal(fbi.active, false);
  fbi.dispose();
});

test('fast rams use swept collision, count once per contact, and leave armored agent alive', () => {
  const { fbi, player, update, rams } = fixture();
  fbi.attackIn = 99; fbi.state.phase = 'fire'; // Keep the actor stationary for the crossing.
  const position = fbi.root.position.clone();
  player.copy(position).add(new THREE.Vector3(0, 0, -4));
  update(.05, position.clone().add(new THREE.Vector3(0, 0, 4)), 30);
  assert.equal(rams.length, 1); assert.equal(fbi.state.health, 5); assert.equal(fbi.active, true);
  player.copy(position); update(.05, position, 30);
  assert.equal(rams.length, 1);
  fbi.dispose();
});

test('a late evasive turn avoids a fixed bullet; death cancels outstanding shots', () => {
  const { fbi, player, hits } = fixture();
  player.copy(sampleTrack(fbi.progress - 10 / TRACK_LENGTH).position);
  fbi.shoot(player); assert.equal(fbi.bullets.length, 1);
  const next = player.clone().add(new THREE.Vector3(4, 0, 0));
  fbi.updateBullets(.16, next, next); assert.equal(hits.length, 0);
  fbi.hit('bazooka', 'a'); fbi.hit('bazooka', 'b');
  assert.equal(fbi.state.phase, 'down'); assert.equal(fbi.bullets.length, 0);
  fbi.dispose();
});

test('loading the FBI after runovers preserves the pending pursuit', () => {
  setActiveTrack('city');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const fbi = new KartFbi(scene, { burst() {} });
  for (let i = 0; i < 5; i++) assert.equal(fbi.recordRam({ kind: 'elder' }, true, null), true);
  assert.equal(fbi.actor.loaded, false);
  const model = new THREE.Group(); fbi.root.add(model);
  fbi.attach({ model, mixer: new THREE.AnimationMixer(model) },
    new THREE.AnimationClip('walk', 1.8, []), new THREE.AnimationClip('fire', 3, []));
  assert.equal(fbi.state.rams, 5);
  const player = sampleTrack(.04).position;
  fbi.update(1 / 60, { player, from: player, speed: 0, camera });
  assert.equal(fbi.active, true);
  fbi.dispose();
});
