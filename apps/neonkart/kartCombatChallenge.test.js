import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUIT_ORDER, circuitCrowd } from './kartDifficulty.js';
import { COMBAT_OBJECTIVES, KartCombatChallenge } from './kartCombatChallenge.js';
import { KartCollectibles, COLLECTIBLES } from './KartCollectibles.js';

test('each circuit has a feasible, distinct challenge; the preview includes the new Casa Rosada collectible', () => {
  assert.deepEqual(Object.keys(COMBAT_OBJECTIVES).sort(), [...CIRCUIT_ORDER].sort());
  assert.equal(COLLECTIBLES.length, 16);
  const missions = CIRCUIT_ORDER.filter(circuit => !['tutorial', 'underwater'].includes(circuit));
  assert.equal(new Set(missions.map(circuit => JSON.stringify(COMBAT_OBJECTIVES[circuit]))).size, missions.length);
  for (const circuit of missions) {
    const crowd = circuitCrowd(circuit);
    for (const [kind, , count] of COMBAT_OBJECTIVES[circuit]) {
      const available = kind === 'werewolf' ? Number(circuit === 'cemetery') :
        crowd.filter(actor => kind === 'pedestrian' ? ['elder', 'elderWoman', 'wheelchair'].includes(actor.kind) : actor.kind === kind).length;
      assert.ok(available >= count, circuit + ': ' + kind);
    }
  }
  assert.deepEqual(COMBAT_OBJECTIVES.city, [['elder', 'pistol', 2]]);
  assert.deepEqual(COMBAT_OBJECTIVES.cemetery, [['werewolf', 'any', 1]]);
  assert.deepEqual(COMBAT_OBJECTIVES.glacier, [['pedestrian', 'pistol', 5]]);
});

test('Recoleta requires a wolf defeat on foot; Glaciar counts five pedestrians', () => {
  const cemetery = new KartCombatChallenge('cemetery'); cemetery.start();
  assert.equal(cemetery.record('werewolf', 'pistol', false).counted, false);
  assert.equal(cemetery.record('elder', 'pistol', true).counted, false);
  assert.equal(cemetery.record('werewolf', 'kick', true).completed, true);
  const glacier = new KartCombatChallenge('glacier'); glacier.start();
  for (const kind of ['elder', 'elderWoman', 'wheelchair', 'elderWoman']) {
    assert.equal(glacier.record(kind, 'pistol', true).counted, true);
  }
  assert.equal(glacier.status.count, 4);
  assert.equal(glacier.record('elder', 'kick', true).counted, false);
  assert.equal(glacier.record('elder', 'pistol', true).completed, true);
});

test('later stages require the named enemy and attack; four kills still summon police', () => {
  const challenge = new KartCombatChallenge('floralis'); challenge.start();
  assert.equal(challenge.record('wheelchair', 'kick', true).counted, false);
  for (let i = 0; i < 3; i++) {
    const result = challenge.record('wheelchair', 'pistol', true);
    assert.equal(result.counted, true);
    assert.equal(result.police, i === 2);
  }
  assert.equal(challenge.status.stageIndex, 1);
  assert.equal(challenge.record('linyera', 'pistol', true).counted, false);
  assert.equal(challenge.record('linyera', 'kick', true).police, false);
  assert.equal(challenge.record('linyera', 'kick', true).completed, true);
});

test('special worlds never summon police', () => {
  for (const circuit of ['space', 'infernal']) {
    const challenge = new KartCombatChallenge(circuit); challenge.start();
    for (let i = 0; i < 7; i++) assert.equal(challenge.record('demon', 'pistol', true).police, false);
  }
});

test('collectibles persist without duplicates and unlock three posters at 5, 10, 15', () => {
  const memory = new Map();
  const storage = { getItem: key => memory.get(key), setItem: (key, value) => memory.set(key, value) };
  const collection = new KartCollectibles(storage);
  for (let i = 0; i < COLLECTIBLES.length; i++) {
    const result = collection.award(COLLECTIBLES[i].id);
    assert.equal(result.added, true);
    assert.equal(result.posters, Math.floor((i + 1) / 5));
  }
  assert.equal(collection.award('city').added, false);
  assert.equal(new KartCollectibles(storage).state.count, 16);
  assert.equal(new KartCollectibles(storage).state.posters, 3);
});
