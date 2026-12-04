import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartReinforcements } from './KartReinforcements.js';
import { newPoliceState } from './kartThreatRules.js';
import { setActiveTrack, sampleTrack } from './track.js';

globalThis.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {},
}) }) };

async function fixture(kind = 'fbiCar') {
  setActiveTrack('city');
  const events = [], scene = new THREE.Scene();
  const loader = { async loadAsync() { return { scene: new THREE.Mesh(new THREE.BoxGeometry(2.5, 2, 5), new THREE.MeshStandardMaterial()) }; } };
  const units = new KartReinforcements(scene, { burst() {} }, loader, {
    onPlayerRam(actor, token) { events.push('playerRam'); units.hit(actor.kind, token); },
    onEnemyRam() { events.push('enemyRam'); },
  });
  await units.ensureLoaded(kind);
  units.state = { phase: 'active', kind, remaining: 0 };
  const vehicle = units.vehicles[kind], path = sampleTrack(.04);
  vehicle.state = newPoliceState(2); vehicle.state.phase = 'chase';
  vehicle.spawn(path.position, 0);
  function place(speed = 12) {
    vehicle.progress = .04; vehicle.lane = 0; vehicle.speed = speed;
    vehicle.root.position.copy(path.position); vehicle.root.rotation.set(0, path.heading, 0);
  }
  function contact(fromDistance, toDistance, speed = 30, reverse = true, side = 0) {
    const from = path.position.clone().addScaledVector(path.tangent, fromDistance);
    const player = path.position.clone().addScaledVector(path.tangent, toDistance);
    for (const point of [from, player]) { point.x += path.tangent.z * side; point.z -= path.tangent.x * side; }
    units.update(.02, { from, player, speed, heading: path.heading + (reverse ? Math.PI : 0) });
  }
  return { units, vehicle, events, path, place, contact };
}

test('a frontal ram damages the FBI or tank even when both vehicles are attacking', async () => {
  for (const kind of ['fbiCar', 'armyTank']) {
    const { units, vehicle, events, place, contact } = await fixture(kind);
    try {
      place(); contact(3.1, 2.5);
      assert.equal(vehicle.state.health, 1, `${kind} must receive the player's frontal impact`);
      assert.equal(events.filter(e => e === 'playerRam').length, 1);
      assert.ok(events.includes('enemyRam'), 'the incoming enemy still damages the player');
    } finally { units.dispose(); }
  }
});

test('FBI bumper contact registers before the kart reaches the center of the car', async () => {
  const { units, vehicle, place, contact } = await fixture();
  try {
    place(5); contact(-4.6, -3.7, 45, false);
    assert.equal(vehicle.state.health, 1);
  } finally { units.dispose(); }
});

test('passing beside the FBI and being rear-ended while stopped do not damage it', async () => {
  const { units, vehicle, events, place, contact } = await fixture();
  try {
    place(5); contact(-4, 4, 45, false, 3.1);
    assert.equal(vehicle.state.health, 2, 'a clear lateral pass must remain clear');
    place(20); contact(2.5, 2.5, 0, false);
    assert.equal(vehicle.state.health, 2, 'the FBI cannot destroy itself against a stationary player');
    assert.ok(events.includes('enemyRam'));
  } finally { units.dispose(); }
});

test('held contact counts once; a second separate ram defeats the FBI and queues the army', async () => {
  const { units, vehicle, events, path, place, contact } = await fixture();
  try {
    place(); contact(3.1, 2.5);
    assert.equal(vehicle.state.health, 1);
    for (let i = 0; i < 70; i++) {
      place(); contact(3.1, 2.5);
    }
    assert.equal(vehicle.state.health, 1, 'remaining in contact cannot count as another impact');
    const away = path.position.clone().addScaledVector(path.tangent, -30);
    units.update(1, { from: away, player: away, speed: 0, heading: path.heading });
    place(); contact(3.1, 2.5);
    assert.equal(vehicle.state.health, 0);
    assert.equal(vehicle.state.phase, 'down', 'the enemy ram response must not resurrect a defeated vehicle');
    assert.equal(vehicle.actor.mode, 'fall');
    assert.equal(events.filter(e => e === 'playerRam').length, 2);
    assert.equal(units.state.phase, 'waiting'); assert.equal(units.state.kind, 'armyTank');
    await units.loads.get('armyTank');
  } finally { units.dispose(); }
});
