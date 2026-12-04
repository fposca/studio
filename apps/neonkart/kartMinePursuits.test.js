import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartRoadMines } from './KartRoadMines.js';
import { KartReinforcements } from './KartReinforcements.js';
import { newPoliceState } from './kartThreatRules.js';
import { setActiveTrack, sampleTrack } from './track.js';

globalThis.document = { createElement: () => ({
  getContext: () => new Proxy({
    createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (target, key) => key in target ? target[key] : () => {} }),
}) };

async function fixture(kind) {
  setActiveTrack('city');
  const scene = new THREE.Scene(), hits = [], path = sampleTrack(.04);
  const units = new KartReinforcements(scene, { burst() {} }, {
    async loadAsync() { return { scene: new THREE.Mesh(new THREE.BoxGeometry(2.5, 2, 5), new THREE.MeshStandardMaterial()) }; },
  });
  await units.ensureLoaded(kind);
  units.state = { phase: 'active', kind, remaining: 0 };
  const vehicle = units.vehicles[kind];
  vehicle.state = newPoliceState(2); vehicle.state.phase = 'chase';
  vehicle.spawn(path.position, 30);
  const mines = new KartRoadMines(scene, { impact() {} }, {
    onSound() {},
    onExplosion(position, actors) {
      const token = 'mine:' + hits.length;
      hits.push(actors);
      for (const actor of actors) if (actor.id === vehicle.actor) units.hit(kind, token, 'mine');
    },
  });
  return { mines, units, vehicle, path, hits };
}

test('a mine dropped during a close chase hits FBI cars and tanks before they pass it', async () => {
  for (const kind of ['fbiCar', 'armyTank']) {
    const { mines, units, vehicle, path, hits } = await fixture(kind);
    try {
      for (let attack = 0; attack < 2; attack++) {
        assert.equal(mines.drop(path.position, path.heading), true);
        // The pursuer starts 12 m behind and crosses in about 0.2 seconds.
        // A shared 0.8-second arming delay lets it pass unharmed.
        for (let frame = 0; frame < 60; frame++) {
          const previous = path.position.clone().addScaledVector(path.tangent, -12 + frame * 40 / 60);
          const next = path.position.clone().addScaledVector(path.tangent, -12 + (frame + 1) * 40 / 60);
          vehicle.root.position.copy(next);
          mines.update(1 / 60, [{ id: vehicle.actor, from: previous, to: next, radius: kind === 'armyTank' ? 2.1 : 1.7 }]);
        }
        assert.equal(vehicle.state.health, 1 - attack, kind + ' must lose one armor point per mine');
        assert.equal(hits.length, attack + 1, 'one explosion cannot apply damage twice');
      }
      assert.equal(vehicle.state.phase, 'down');
      assert.equal(vehicle.actor.mode, 'fall');
      assert.equal(units.state.phase, kind === 'fbiCar' ? 'waiting' : 'cooldown');
      if (kind === 'fbiCar') {
        assert.equal(units.state.kind, 'armyTank');
        await units.loads.get('armyTank');
      }
    } finally { mines.dispose(); units.dispose(); }
  }
});

test('the player cannot trigger their fresh mine, but an enemy blast still includes nearby players', async () => {
  const { mines, units, vehicle, path, hits } = await fixture('fbiCar');
  try {
    mines.drop(path.position, path.heading);
    const center = mines.mines[0].position.clone().setY(0);
    mines.update(.1, [{ id: 'player', from: center, to: center, radius: 1.1 }]);
    assert.equal(hits.length, 0, 'keep the deployer escape grace');
    mines.update(.1, [
      { id: 'player', from: center, to: center, radius: 1.1 },
      { id: vehicle.actor, from: center, to: center, radius: 1.7 },
    ]);
    assert.equal(hits.length, 1);
    assert.ok(hits[0].some(actor => actor.id === 'player'), 'no immunity to an enemy-triggered explosion');
    assert.equal(vehicle.state.health, 1);
    mines.update(1, []);
    assert.equal(hits.length, 1);
  } finally { mines.dispose(); units.dispose(); }
});
