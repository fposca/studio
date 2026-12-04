import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartWerewolf } from './KartWerewolf.js';
import { WEREWOLF, damageWerewolf, werewolfKickMarker, werewolfKickHits } from './kartWerewolfRules.js';
import { setActiveTrack, sampleTrack, TRACK_LENGTH, canDrive } from './track.js';

function fixture() {
  setActiveTrack('cemetery');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), kicks = [], rams = [], sounds = [], defeats = [];
  const wolf = new KartWerewolf(scene, { burst() {} }, {
    onKick: () => kicks.push(wolf.kick.time), onSound: event => sounds.push(event),
    onRam: (_, token) => { rams.push(token); wolf.hit(token); }, onDefeat: () => defeats.push(true),
  });
  const model = new THREE.Group(); wolf.root.add(model);
  wolf.attach({ model, mixer: new THREE.AnimationMixer(model) }, new THREE.AnimationClip('walk', 1.8, []), new THREE.AnimationClip('kick', 2.4, []));
  const player = sampleTrack(.15).position;
  const update = (dt = 1 / 60, from = player, speed = 0) => wolf.update(dt, { player, from, speed, camera });
  return { wolf, player, update, kicks, rams, sounds, defeats };
}

test('werewolf needs three distinct hits, including mixed shots/rams and multi-pellet bursts', () => {
  const { wolf, player, defeats } = fixture();
  wolf.spawn(player);
  assert.equal(wolf.hit('weapon:1'), true); assert.equal(wolf.state.health, 2);
  for (let i = 0; i < 8; i++) assert.equal(wolf.hit('weapon:1'), false);
  assert.equal(wolf.hit('wolf-ram:1'), true); assert.equal(wolf.state.health, 1);
  assert.equal(wolf.active, true); assert.equal(defeats.length, 0);
  wolf.hit('weapon:2'); assert.equal(wolf.state.phase, 'down'); assert.equal(defeats.length, 1);
  assert.equal(wolf.hit('weapon:3'), false); assert.equal(defeats.length, 1);
  assert.equal(damageWerewolf({ phase: 'idle', health: 3, hits: new Set() }, 'late-shot'), false);
  wolf.dispose();
});

test('hunter waits for a loaded model and racing time, then catches a moving kart on the road', () => {
  const { wolf, player, update, sounds } = fixture();
  wolf.actor.loaded = false; update(30); assert.equal(wolf.root.visible, false);
  wolf.actor.loaded = true; update(0); assert.equal(wolf.state.cooldown, WEREWOLF.spawnDelay);
  update(WEREWOLF.spawnDelay - .1); assert.equal(wolf.active, false);
  update(.11, player, 25); assert.equal(wolf.active, true);
  const distance = wolf.root.position.distanceTo(player);
  for (let i = 0; i < 120; i++) {
    const old = player.clone(); player.copy(sampleTrack(.15 + (i + 1) * 25 / 60 / TRACK_LENGTH).position);
    update(1 / 60, old, 25);
    assert.equal(canDrive(wolf.root.position.x, wolf.root.position.z, 1), true);
  }
  assert.ok(wolf.root.position.distanceTo(player) < distance - 8);
  assert.ok(wolf.speed > 25); assert.deepEqual(sounds, ['werewolfGrowl']);
  wolf.dispose();
});

test('kick damage occurs once at the animation marker; pause freezes both clocks', () => {
  const { wolf, player, update, kicks } = fixture(); wolf.spawn(player);
  player.copy(wolf.root.position).add(new THREE.Vector3(0, 0, -3)); wolf.beginKick(player, 0);
  update(WEREWOLF.kickSeconds * (WEREWOLF.kickMarker - .02)); assert.equal(kicks.length, 0);
  const time = wolf.kick.time; update(0); assert.equal(wolf.kick.time, time);
  update(.06); assert.equal(kicks.length, 1);
  assert.ok(kicks[0] >= wolf.kick.getClip().duration * WEREWOLF.kickMarker);
  update(.8); assert.equal(kicks.length, 1); assert.equal(wolf.state.phase, 'recover');
  wolf.dispose();
});

test('late lateral movement, jumping and moving behind the fixed strike can evade a kick', () => {
  assert.ok(Math.abs(werewolfKickMarker(0, 2.4, 2.4) - WEREWOLF.kickMarker) < 1e-8);
  assert.equal(werewolfKickMarker(2.4 * WEREWOLF.kickMarker, 2.4, 2.4), null);
  assert.equal(werewolfKickHits({ x: 0, y: 0, z: -3 }, 0), true);
  for (const target of [{ x: 6, y: 0, z: -3 }, { x: 0, y: 2, z: -3 }, { x: 0, y: 0, z: 3 }]) {
    const { wolf, player, update, kicks } = fixture(); wolf.spawn(player);
    player.copy(wolf.root.position).add(new THREE.Vector3(0, 0, -3)); wolf.beginKick(player, 0);
    player.copy(wolf.root.position).add(new THREE.Vector3(target.x, target.y, target.z));
    update(.7); assert.equal(kicks.length, 0); wolf.dispose();
  }
});

test('three separated swept rams defeat it; sustained overlap cannot drain its health', () => {
  const { wolf, player, update, rams, defeats } = fixture(); wolf.spawn(player);
  for (let hit = 0; hit < 3; hit++) {
    const position = wolf.root.position.clone();
    wolf.state.phase = 'recover'; wolf.recover = 10; wolf.speed = 0;
    player.copy(position).add(new THREE.Vector3(0, 0, -3));
    update(.05, position.clone().add(new THREE.Vector3(0, 0, 4)), 30);
    assert.equal(rams.length, hit + 1);
    if (hit === 2) break;
    player.copy(position); for (let i = 0; i < 80; i++) update(.016, position, 30);
    assert.equal(rams.length, hit + 1);
    player.copy(position).add(new THREE.Vector3(10, 0, 0)); update(.05);
  }
  assert.equal(defeats.length, 1); assert.equal(wolf.state.health, 0); wolf.dispose();
});

test('being overtaken by the hunter never counts as a player ram; hits cancel a pending kick', () => {
  const { wolf, player, update, rams, kicks } = fixture(); wolf.spawn(player, 30);
  player.copy(wolf.root.position).add(new THREE.Vector3(0, 0, -2));
  wolf.beginKick(player, 30); update(.05, player, 30); assert.equal(rams.length, 0);
  wolf.hit('interrupt'); update(1); assert.equal(kicks.length, 0); assert.equal(wolf.state.health, 2);
  wolf.hit('second'); wolf.hit('third'); update(2);
  assert.equal(wolf.root.visible, false); assert.equal(wolf.actor.gone, true);
  update(10); assert.equal(wolf.active, false);
  wolf.reset(); assert.equal(wolf.state.hits.size, 0); assert.equal(wolf.root.visible, false);
  assert.equal(wolf.warning.visible, false); assert.equal(wolf.state.cooldown, WEREWOLF.spawnDelay);
  wolf.dispose();
});

test('a natural chase reaches the kart and lands a kick without forced attack state', () => {
  const { wolf, player, update, kicks, rams } = fixture(); wolf.spawn(player, 0);
  for (let i = 0; i < 720 && !kicks.length; i++) update(1 / 60);
  assert.ok(kicks.length > 0, 'the kick lunge closes the telegraph distance');
  assert.equal(rams.length, 0, 'a stationary kart cannot ram the hunter');
  wolf.dispose();
});

test('hunter catches a racing kart but a sustained turbo can outrun it', () => {
  for (const speed of [25, 50]) {
    const { wolf, player, update, kicks } = fixture(); wolf.spawn(player, speed);
    for (let i = 0; i < 600 && !kicks.length; i++) {
      const from = player.clone(); player.copy(sampleTrack(.15 + (i + 1) * speed / 60 / TRACK_LENGTH).position);
      update(1 / 60, from, speed);
    }
    assert.equal(kicks.length > 0, speed === 25, `kart speed ${speed}`);
    wolf.dispose();
  }
});
