import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartSpecialAttacks } from './KartSpecialAttacks.js';
import { SPECIAL_ENEMIES, newSpecialAttack, advanceSpecialAttack } from './kartSpecialEnemies.js';
import { CIRCUIT_ORDER, circuitCrowd } from './kartDifficulty.js';
import { setActiveTrack, sampleTrack } from './track.js';

const fixture = () => {
  const scene = new THREE.Scene(), hits = [], sounds = [], rivalHits = [];
  const attacks = new KartSpecialAttacks(scene, { hot: { emit() {} }, soft: { emit() {} } }, {
    onHit: (kind, position) => { hits.push({ kind, position: position.clone() }); return true; },
    onRival: id => { rivalHits.push(id); return true; }, onSound: name => sounds.push(name),
  });
  const actor = kind => {
    const holder = new THREE.Group(), throwHand = new THREE.Object3D();
    holder.add(throwHand); throwHand.position.set(.4, 2, 0); scene.add(holder);
    return { kind, holder, throwHand, attack: newSpecialAttack(kind) };
  };
  return { scene, attacks, hits, sounds, rivalHits, actor };
};

test('demons live only in inferno and alien reptiles only in space', () => {
  for (const circuit of CIRCUIT_ORDER) {
    const kinds = circuitCrowd(circuit).map(p => p.kind);
    assert.equal(kinds.includes('demon'), circuit === 'infernal');
    assert.equal(kinds.includes('spaceReptile'), circuit === 'space');
    if (circuit === 'space') assert.ok(kinds.every(kind => kind === 'spaceReptile'));
  }
});

for (const kind of Object.keys(SPECIAL_ENEMIES)) {
  test(`${kind} releases once at the animation marker; pause, loading, range and death suppress attacks`, () => {
    const state = newSpecialAttack(kind), config = SPECIAL_ENEMIES[kind];
    assert.equal(advanceSpecialAttack(state, kind, 10, 100), null);
    assert.equal(advanceSpecialAttack(state, kind, .01, 12, false), null);
    assert.equal(advanceSpecialAttack(state, kind, .01, 12), 'windup');
    assert.equal(advanceSpecialAttack(state, kind, config.release - .01, 12), null);
    const paused = { ...state }; assert.equal(advanceSpecialAttack(state, kind, 0, 12), null); assert.deepEqual(state, paused);
    assert.equal(advanceSpecialAttack(state, kind, .01, 12), 'release');
    assert.equal(advanceSpecialAttack(state, kind, .01, 12), null);
    assert.equal(advanceSpecialAttack(state, kind, config.seconds, 12), 'recover');
    assert.equal(advanceSpecialAttack(state, kind, config.cooldown - .1, 12), null);
    state.phase = 'down'; assert.equal(advanceSpecialAttack(state, kind, 100, 12), null);
  });
}

test('lava warns without damage, then rises and hits fast crossings once per actor', () => {
  setActiveTrack('infernal');
  const { attacks, actor, hits, rivalHits, sounds } = fixture(), demon = actor('demon');
  const player = sampleTrack(.2).position;
  attacks.windup(demon, player, 0, 0); const lava = attacks.lava.get(demon), center = lava.root.position.clone(); center.y = 0;
  attacks.update(1, center, center); assert.equal(hits.length, 0); assert.equal(lava.jets.visible, false);
  assert.equal(attacks.release(demon, player, 0, 0), true);
  assert.equal(attacks.release(demon, player, 0, 0), false);
  const high = center.clone(); high.y = 5;
  attacks.update(.1, high, high); assert.equal(hits.length, 0);
  const outside = center.clone().add(new THREE.Vector3(10, 0, 0));
  attacks.update(.1, outside, outside); assert.equal(hits.length, 0);
  const opposite = center.clone().add(new THREE.Vector3(-10, 0, 0));
  attacks.update(.02, outside, opposite, [{ id: 'rival', from: outside, to: opposite }]);
  assert.equal(hits.length, 1); assert.equal(hits[0].kind, 'lava'); assert.deepEqual(rivalHits, ['rival']);
  attacks.update(.1, center, center, [{ id: 'rival', from: center, to: center }]); assert.equal(hits.length, 1); assert.equal(rivalHits.length, 1);
  assert.ok(lava.jets.scale.y > .9); assert.ok(sounds.includes('demonErupt'));
  attacks.update(3, center, center); assert.equal(attacks.lava.size, 0); attacks.dispose();
});

test('interrupting either enemy removes its pending attack, while erupted lava lasts until expiry', () => {
  const { attacks, actor } = fixture(), player = new THREE.Vector3(0, 0, -15);
  for (const kind of ['demon', 'spaceReptile']) {
    const enemy = actor(kind); attacks.windup(enemy, player, 0, 0); attacks.cancel(enemy);
    assert.equal(attacks.charges.size, 0); assert.equal(attacks.lava.size, 0); assert.equal(attacks.root.children.length, 0);
  }
  const demon = actor('demon'); attacks.windup(demon, player, 0, 0); attacks.release(demon, player, 0, 0); attacks.cancel(demon);
  assert.equal(attacks.lava.size, 1); attacks.update(3, player, player); assert.equal(attacks.lava.size, 0); attacks.dispose();
});

test('green substance launches from the animated hand, damages on impact and leaves a short-lived puddle', () => {
  const { attacks, actor, hits, sounds } = fixture(), reptile = actor('spaceReptile'), player = new THREE.Vector3(0, 0, -15);
  attacks.windup(reptile, player, 0, 0); assert.equal(attacks.charges.size, 1); assert.equal(attacks.shots.length, 0);
  reptile.throwHand.position.set(1, 2.6, -.8); attacks.release(reptile, player, 0, 0);
  assert.equal(attacks.charges.size, 0); assert.equal(attacks.shots.length, 1);
  const origin = attacks.shots[0].start; assert.equal(origin.y, 2.6); assert.equal(origin.x, 1); assert.ok(origin.z < -.8);
  for (let i = 0; i < 180; i++) attacks.update(.01, player, player);
  assert.equal(attacks.shots.length, 0); assert.equal(hits.length, 1); assert.equal(hits[0].kind, 'slime'); assert.equal(attacks.puddles.length, 1);
  assert.ok(sounds.includes('reptileThrow')); assert.ok(sounds.includes('reptileImpact'));
  attacks.update(3, player, player); assert.equal(attacks.puddles.length, 0); assert.equal(hits.length, 1); attacks.dispose();
});

test('missed green shots still harm karts crossing the splash and respect immunity until it expires', () => {
  const { attacks, actor, hits } = fixture(), player = new THREE.Vector3(0, 0, -15), away = new THREE.Vector3(50, 0, 50);
  attacks.release(actor('spaceReptile'), player, 0, 0);
  for (let i = 0; i < 160; i++) attacks.update(.01, away, away);
  assert.equal(hits.length, 0); assert.equal(attacks.puddles.length, 1);
  const accepted = attacks.onHit; attacks.onHit = () => false;
  attacks.update(.01, player, player); assert.equal(attacks.puddles[0].hits.size, 0);
  attacks.onHit = accepted; attacks.update(.01, player, player); assert.equal(hits.length, 1);
  attacks.update(.1, player, player); assert.equal(hits.length, 1); attacks.dispose();
});

test('restart clears all threats and disposal releases shared GPU resources', () => {
  const { attacks, actor, scene } = fixture(), player = new THREE.Vector3(0, 0, -15);
  attacks.windup(actor('demon'), player, 0, 0); attacks.windup(actor('spaceReptile'), player, 0, 0); attacks.release(actor('spaceReptile'), player, 0, 0);
  const resources = [...attacks.geometries, ...attacks.materials], disposed = new Set();
  for (const resource of resources) resource.addEventListener('dispose', () => disposed.add(resource));
  attacks.reset(); assert.equal(attacks.root.children.length, 0); assert.equal(attacks.shots.length, 0); assert.equal(attacks.charges.size, 0); assert.equal(attacks.lava.size, 0);
  attacks.dispose(); assert.equal(disposed.size, resources.length); assert.equal(scene.children.includes(attacks.root), false);
});
