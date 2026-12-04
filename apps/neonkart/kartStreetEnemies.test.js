import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { thrownAttackType, streetEnemyFlight } from './kartStreetEnemies.js';
import { KartThrownStones } from './KartThrownStones.js';
import { KartFireBombs } from './KartFireBombs.js';

test('each attacker keeps its distinctive projectile', () => {
  assert.equal(thrownAttackType('cleaner'), 'fire');
  assert.equal(thrownAttackType('linyera'), 'stone');
  assert.equal(thrownAttackType('snowman'), 'snow');
  assert.equal(thrownAttackType('saladino'), 'fire');
  assert.equal(thrownAttackType('elder'), null);
});

function stoneSetup() {
  const scene = new THREE.Scene(), hits = [], sounds = [];
  const system = new KartThrownStones(scene, { onHit: point => hits.push(point.clone()), onSound: name => sounds.push(name) });
  const actor = { holder: new THREE.Group(), attack: { elapsed: .8 } };
  scene.add(actor.holder);
  const player = new THREE.Vector3(0, 0, -13);
  return { system, actor, player, hits, sounds, scene };
}

test('a thrown stone damages once, with a solid rock and its own impact sound', () => {
  const { system, actor, player, hits, sounds } = stoneSetup();
  system.charge(actor, player); assert.equal(system.charges.size, 1);
  assert.ok(system.launch(actor, player, 0, 0)); assert.equal(system.charges.size, 0);
  for (let frame = 0; frame < 150; frame++) system.update(1 / 60, player, player);
  assert.equal(hits.length, 1); assert.equal(system.stones.length, 0);
  assert.ok(sounds.includes('stoneThrow')); assert.ok(sounds.includes('stoneImpact'));
  system.dispose();
});

test('dodging a stone avoids damage; pause, knockdown and reset clear no more than intended', () => {
  const { system, actor, player, hits, scene } = stoneSetup();
  system.charge(actor, player); system.cancelCharge(actor);
  assert.equal(system.charges.size, 0); assert.equal(system.root.children.length, 0);
  system.launch(actor, player, 0, 0);
  const position = system.stones[0].mesh.position.clone();
  system.update(0, player, player);
  assert.ok(position.equals(system.stones[0].mesh.position));
  const escaped = player.clone().add(new THREE.Vector3(5, 0, 0));
  for (let frame = 0; frame < 100; frame++) system.update(1 / 60, escaped, escaped);
  assert.equal(hits.length, 0);
  for (let i = 0; i < 10; i++) system.launch(actor, player, 0, 0);
  assert.equal(system.stones.length, 6);
  system.charge(actor, player); system.reset();
  assert.equal(system.root.children.length, 0); assert.equal(system.charges.size, 0);
  system.dispose(); assert.ok(!scene.children.includes(system.root));
});

test('cleaner fire bombs explode and hit the kart once', () => {
  const scene = new THREE.Scene(), sounds = [], hits = [];
  const effects = { createProjectile: () => new THREE.Group(), impact() {}, trail() {} };
  const system = new KartFireBombs(scene, effects, { onHit: point => hits.push(point.clone()), onSound: name => sounds.push(name) });
  const actor = { holder: new THREE.Group(), attack: { elapsed: .7 } }, player = new THREE.Vector3(0, 0, -13);
  scene.add(actor.holder); system.charge(actor, player); system.launch(actor, player, 0, 0);
  for (let frame = 0; frame < 120; frame++) system.update(1 / 60, player, player);
  assert.equal(hits.length, 1); assert.ok(sounds.includes('bombImpact'));
  system.reset(); assert.equal(system.root.children.length, 0); system.dispose();
});

test('rammed street enemies visibly fly, tumble and land before disappearing', () => {
  assert.equal(streetEnemyFlight(0).y, 0);
  const air = streetEnemyFlight(.8), ground = streetEnemyFlight(2);
  assert.ok(air.y > 4 && air.pitch > 2 && air.yaw > 2);
  assert.equal(air.gone, false); assert.equal(ground.y, 0); assert.equal(ground.gone, false);
  assert.equal(streetEnemyFlight(2.5).gone, true);
});
