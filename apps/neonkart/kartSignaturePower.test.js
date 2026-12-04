import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartSignaturePower } from './KartSignaturePower.js';
import { signatureFor, canUseSignature, signatureMotion, signatureDrive, signatureTargets, swarmPulses } from './kartSignatureRules.js';
import { KartOrbCharge, coinPerks } from './kartCoinPerks.js';
import { newPoliceState, damagePolice } from './kartThreatRules.js';

const actor = (x, z, kind = 'elder') => { const holder = new THREE.Group(); holder.position.set(x, 0, z); return { kind, holder, mode: 'walk', gone: false }; };
const origin = new THREE.Vector3();
const context = (now, skin = 'icecream') => ({ now, position: origin, heading: 0, inVehicle: true, config: signatureFor(skin), charge: 0 });

test('four cars have different powers and existing permanent unlocks survive spending', () => {
  assert.equal(new Set(['original', 'fast', 'icecream', 'zombie'].map(id => signatureFor(id).id)).size, 4);
  for (const skin of ['original', 'fast', 'icecream', 'zombie']) {
    assert.equal(canUseSignature(skin, coinPerks(0, 600).orbUnlocked, false), true);
    assert.equal(canUseSignature(skin, coinPerks(599).orbUnlocked, false), false);
    assert.equal(canUseSignature(skin, true, true), skin === 'original');
  }
  assert.equal(signatureFor('morgue'), signatureFor('zombie'));
});

test('all signatures use a 1.2s hold, normal taps and a 20s cooldown', () => {
  for (const skin of ['original', 'fast', 'icecream', 'zombie']) {
    const charge = new KartOrbCharge(), unlocked = canUseSignature(skin, true, false);
    assert.equal(charge.update(.1, true, unlocked).orb, false);
    assert.equal(charge.update(.1, false, unlocked).weapon, true);
    assert.equal(charge.update(1.2, true, unlocked).orb, true);
    assert.equal(charge.remaining, 20);
    charge.update(.1, false, unlocked);
    assert.equal(charge.update(.1, true, unlocked).weapon, true);
    assert.equal(charge.update(25, true, unlocked).orb, false, 'release required before a second power');
  }
});

test('nitro is a substantial temporary drive boost and does not multiply crate turbo', () => {
  assert.deepEqual(signatureDrive(true, true), signatureDrive(true, false));
  assert.equal(signatureDrive(true, false).speed, 1.55);
  assert.equal(signatureDrive(true, false).acceleration, 1.8);
  const power = new KartSignaturePower(new THREE.Scene(), {});
  power.activate('fast', 10, origin, 0, [], []);
  assert.equal(power.activeRemaining('fast', 12), 2);
  assert.equal(power.activeRemaining('fast', 14), 0);
  power.dispose();
});

test('ice travels forward, respects walls, stops actors and expires without damage', () => {
  let hits = 0;
  const enemy = actor(0, -8), behind = actor(0, 5), wall = actor(5, -8), far = actor(0, -25);
  const power = new KartSignaturePower(new THREE.Scene(), { isClear: x => x < 3, onTargetHit: () => hits++ });
  power.activate('icecream', 0, origin, 0, [enemy, behind, wall, far], []);
  power.update(.1, context(.1), [enemy, behind, wall, far], []);
  assert.equal(signatureMotion(enemy, .1), 1, 'wave has not arrived');
  power.update(.15, context(.25), [enemy, behind, wall, far], []);
  assert.equal(signatureMotion(enemy, .25), 0);
  for (const target of [behind, wall, far]) assert.equal(signatureMotion(target, .25), 1);
  power.update(.4, context(.65), [enemy], []);
  assert.equal(signatureMotion(enemy, 3.24), 0);
  assert.equal(signatureMotion(enemy, 3.25), 1);
  assert.equal(hits, 0);
  power.dispose();
});

test('swarm selects three nearest targets and two independent hits defeat FBI and tank', () => {
  const fbi = actor(0, -8, 'fbiCar'), tank = actor(0, -10, 'armyTank'), rival = { root: new THREE.Group(), driver: {} }, fourth = actor(0, -15);
  rival.root.position.z = -12;
  const states = new Map([[fbi, newPoliceState(2)], [tank, newPoliceState(2)]]);
  for (const state of states.values()) state.phase = 'chase';
  const hits = [], rivalHits = [];
  const power = new KartSignaturePower(new THREE.Scene(), {
    onTargetHit: (target, type, token) => { hits.push({ target, type, token }); damagePolice(states.get(target), token, 1); },
    onRivalHit: target => rivalHits.push(target),
  });
  assert.equal(power.activate('zombie', 10, origin, 0, [fourth, tank, fbi], [rival]), 3);
  assert.equal(signatureMotion(tank, 10.1), .48);
  power.update(.7, context(10.7, 'zombie'), [], []);
  assert.equal(states.get(tank).health, 1); assert.equal(states.get(fbi).health, 1);
  power.update(1.5, context(12.2, 'zombie'), [], []);
  assert.equal(states.get(tank).health, 0); assert.equal(states.get(fbi).health, 0);
  power.update(.1, context(12.3, 'zombie'), [], []);
  assert.equal(hits.length, 4); assert.equal(rivalHits.length, 2);
  assert.equal(new Set(hits.map(h => h.token)).size, 2);
  assert.equal(signatureMotion(fourth, 11), 1);
  assert.equal(signatureMotion(tank, 14), 1);
  power.dispose();
});

test('defeated, hidden and occluded actors cannot be selected; empty swarm has no active effect', () => {
  const dead = actor(0, -4); dead.gone = true;
  const falling = actor(0, -5); falling.mode = 'fall';
  const hidden = actor(0, -6); hidden.holder.visible = false;
  assert.deepEqual(signatureTargets([dead, falling, hidden], origin, 0, 30), []);
  const power = new KartSignaturePower(new THREE.Scene(), { isClear: () => false });
  assert.equal(power.activate('zombie', 0, origin, 0, [actor(0, -8)], []), 0);
  assert.equal(power.activeRemaining('zombie', 0), 0); power.dispose();
});

test('reset removes statuses and visuals so a new race cannot inherit ice or flies', () => {
  const scene = new THREE.Scene(), enemy = actor(0, -3);
  const power = new KartSignaturePower(scene, {});
  power.activate('icecream', 0, origin, 0, [enemy], []);
  power.update(.2, context(.2), [enemy], []);
  assert.equal(signatureMotion(enemy, .2), 0); assert.ok(power.visual.ice.count > 0);
  power.reset(); assert.equal(signatureMotion(enemy, 0), 1); assert.equal(power.visual.ice.count, 0);
  power.dispose(); assert.equal(scene.children.length, 0);
});

test('slow frames deliver each swarm pulse once; repeating the same time delivers none', () => {
  assert.equal(swarmPulses(0, 2.5).length, 2);
  assert.equal(swarmPulses(2.5, 2.5).length, 0);
  assert.equal(swarmPulses(.65, 2.1).length, 1);
});
