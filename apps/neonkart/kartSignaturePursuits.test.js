import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartReinforcements } from './KartReinforcements.js';
import { newPoliceState } from './kartThreatRules.js';
import { applySignatureStatus, clearSignatureStatus } from './kartSignatureRules.js';
import { setActiveTrack, sampleTrack } from './track.js';

globalThis.document = { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };

test('frozen FBI and tank stop moving and shooting, while existing bullets and player rams still work', () => {
  setActiveTrack('city');
  for (const kind of ['fbiCar', 'armyTank']) {
    const scene = new THREE.Scene(), units = new KartReinforcements(scene, { burst() {} }, null, {
      onPlayerRam(actor, token) { units.hit(actor.kind, token); },
    });
    const vehicle = units.vehicles[kind], path = sampleTrack(.04);
    vehicle.actor.loaded = true; vehicle.state = newPoliceState(2); vehicle.state.phase = 'chase';
    vehicle.spawn(path.position, 15); vehicle.progress = .04; vehicle.lane = 0;
    vehicle.root.position.copy(path.position); vehicle.root.rotation.y = path.heading;
    vehicle.state.age = 5; vehicle.state.shotIn = 0;
    const player = path.position.clone().addScaledVector(path.tangent, 16);
    vehicle.shoot(player, path.heading, 0);
    const bullet = vehicle.bullets[0].mesh.position.clone(), original = vehicle.root.position.clone();
    applySignatureStatus(vehicle.actor, 'ice', 4);
    vehicle.update(.05, { player, from: player, heading: path.heading, speed: 0, powerTime: 1 });
    assert.ok(vehicle.root.position.distanceTo(original) < .001, kind);
    assert.equal(vehicle.bullets.length, 1, 'freeze prevents a second shot');
    assert.ok(vehicle.bullets[0].mesh.position.distanceTo(bullet) > 1, 'existing projectile keeps moving');
    const from = path.position.clone().addScaledVector(path.tangent, -4), to = path.position.clone();
    vehicle.update(.05, { player: to, from, heading: path.heading, speed: 40, powerTime: 1.1 });
    assert.equal(vehicle.state.health, 1, 'a frozen opponent can still be rammed');
    vehicle.touching = false;
    vehicle.update(.1, { player, from: player, heading: path.heading, speed: 20, powerTime: 4.1 });
    assert.ok(vehicle.root.position.distanceTo(original) > .01, 'movement resumes after ice expires');
    clearSignatureStatus(vehicle.actor); units.dispose();
  }
});
