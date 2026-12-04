import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CemeteryHazards } from './CemeteryHazards.js';
import { ZOMBIE_ATTACK } from './kartCemeteryEnemies.js';
import { newSaladinoAttack, advanceSaladinoAttack } from './kartCrowdRules.js';
import { thrownAttackType } from './kartStreetEnemies.js';
import { circuitCrowd, CIRCUIT_ORDER } from './kartDifficulty.js';
import { setActiveTrack } from './track.js';

test('cemetery zombies also appear as stone throwers in Casa Rosada', () => {
  for (const circuit of CIRCUIT_ORDER) {
    const kinds = circuitCrowd(circuit).map(p => p.kind);
    assert.equal(kinds.includes('zombie'), circuit === 'cemetery' || circuit === 'casaRosada');
    if (circuit === 'casaRosada') assert.equal(kinds.filter(k => k === 'zombie').length, 2);
    if (circuit === 'cemetery') {
      assert.equal(kinds.filter(k => k === 'zombie').length, 3);
      assert.ok(kinds.every(k => !['cleaner', 'linyera', 'witch', 'saladino'].includes(k)));
    }
  }
  assert.equal(thrownAttackType('zombie'), 'stone');
});

test('zombie releases one stone at its pitch marker and recovers before another attack', () => {
  const state = newSaladinoAttack();
  const tick = (dt, distance = 18, ready = true) => advanceSaladinoAttack(state, dt, distance, ready, ZOMBIE_ATTACK);
  assert.equal(tick(10, 100), null); assert.equal(tick(.01, 18, false), null);
  assert.equal(tick(.01), 'windup');
  assert.equal(tick(ZOMBIE_ATTACK.release - .001), null);
  const elapsed = state.elapsed; assert.equal(tick(0), null); assert.equal(state.elapsed, elapsed);
  assert.equal(tick(.001), 'throw'); assert.equal(tick(.01), null);
  assert.equal(tick(ZOMBIE_ATTACK.seconds), 'recover');
  assert.equal(tick(ZOMBIE_ATTACK.cooldown - .1), null); assert.equal(tick(.2), 'windup');
  state.phase = 'down'; assert.equal(tick(100), null);
});

function setup() {
  setActiveTrack('cemetery');
  const scene = new THREE.Scene(), hits = [];
  const hazards = new CemeteryHazards(scene, { impact() {} }, {
    onPlayer: kind => { hits.push(kind); return true; }, onRival: () => true, onSound() {},
  });
  const ghost = hazards.ghosts[0], position = ghost.path.position.clone(); position.y = 0;
  const actors = [{ id: 'player', from: position.clone(), to: position.clone() }];
  // Small animated fixture: GPU-free, while exercising attachment, sharing and lifecycle.
  const texture = new THREE.Texture(), geometry = new THREE.BoxGeometry(1, 2, 1);
  const material = new THREE.MeshStandardMaterial({ map: texture });
  const source = new THREE.Mesh(geometry, material);
  const attach = holder => {
    const model = source.clone(), orientation = new THREE.Group(); orientation.add(model); holder.add(orientation);
    const mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(new THREE.AnimationClip('authored-motion', 3.333, [new THREE.NumberKeyframeTrack('.rotation[z]', [0, 1, 3.333], [0, .3, 0])])).play();
    return { model, orientation, mixer, height: 3.6 };
  };
  return { hazards, hits, ghost, actors, attach, source, texture, geometry, material };
}

test('a missing ghost model cannot become an invisible damaging hazard', () => {
  const { hazards, hits, actors, ghost, geometry, material, texture } = setup();
  try {
    hazards.time = 1.45; hazards.update(.05, actors);
    assert.equal(ghost.root.visible, false); assert.deepEqual(hits, []);
  } finally { hazards.dispose(); geometry.dispose(); material.dispose(); texture.dispose(); setActiveTrack('city'); }
});

test('animated apparition crosses the road, deals damage, pauses and vanishes between passes', () => {
  const { hazards, hits, actors, ghost, attach, source } = setup();
  try {
    hazards.attachGhost(source, attach); hazards.time = 1.45; hazards.update(.05, actors);
    assert.equal(ghost.root.visible, true); assert.deepEqual(hits, ['ghost']);
    assert.ok(ghost.visual.model.rotation.z > 0);
    assert.ok(Math.abs(ghost.position.y + ghost.ground.position.y - .035) < 1e-8);
    const time = ghost.visual.mixer.time; hazards.update(0, actors); assert.equal(ghost.visual.mixer.time, time);
    hazards.update(.05, actors); assert.notEqual(ghost.visual.mixer.time, time); assert.equal(hits.length, 1);
    hazards.update(1.5, actors); assert.equal(ghost.root.visible, false);
    hazards.reset(); assert.equal(ghost.root.visible, false); assert.equal(ghost.cooldown, 0); assert.equal(ghost.visual.mixer.time, 0);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});

test('ghost copies share textured geometry, retain separate animation and release resources once', () => {
  const { hazards, attach, source, geometry, material, texture } = setup();
  const disposed = { geometry: 0, texture: 0 };
  geometry.addEventListener('dispose', () => disposed.geometry++); texture.addEventListener('dispose', () => disposed.texture++);
  try {
    hazards.attachGhost(source, attach); hazards.attachGhost(source, attach);
    assert.ok(hazards.ghosts.every(g => g.root.children.length === 2));
    const models = hazards.ghosts.map(g => g.visual.model);
    assert.ok(models.every(model => model.geometry === geometry));
    assert.ok(models.every(model => model.material.map === texture));
    assert.ok(models.every(model => model.material === models[0].material));
    assert.equal(material.opacity, 1); assert.equal(material.transparent, false);
    assert.equal(new Set(hazards.ghosts.map(g => g.visual.mixer)).size, hazards.ghosts.length);
  } finally { hazards.dispose(); setActiveTrack('city'); }
  assert.deepEqual(disposed, { geometry: 1, texture: 1 });
});

test('six staggered ghosts cross repeatedly with a visible gap between passes', () => {
  const { hazards, ghost, actors, attach, source } = setup();
  try {
    hazards.attachGhost(source, attach);
    assert.equal(hazards.ghosts.length, 6);
    const samples = [], dt = .05;
    for (let i = 0; i < 400; i++) {
      hazards.update(dt, actors);
      samples.push({ visible: ghost.root.visible, position: ghost.position.clone() });
    }
    const crossings = samples.reduce((sum, sample, i) => sum + Number(sample.visible && !samples[i - 1]?.visible), 0);
    assert.equal(crossings, 4, 'the ghost should start and make three more passes in 20 seconds');
    assert.equal(samples.some((sample, i) => i > 60 && i < 120 && !sample.visible), true, 'players should see a safe gap');
    const first = samples[0].position, middle = samples[29].position, last = samples[58].position;
    assert.ok(first.distanceTo(middle) > 3 && middle.distanceTo(last) > 3);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});
