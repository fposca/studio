import test from 'node:test';
import assert from 'node:assert/strict';
import { KartCoinPerks } from './kartCoinPerks.js';
import { NEONBURGUER_CATALOG } from './NeonBurguerCatalog.js';
import { equipmentSections } from './kartEquipmentInventory.js';

test('inventory lists every purchasable improvement and reads the selected character save', () => {
  const saved = new Map();
  const storage = { getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value) };
  const wallet = new KartCoinPerks(storage);
  wallet.collect(2400);
  assert.equal(wallet.purchase('motor1', 'original').ok, true);
  assert.equal(wallet.purchase('footShotgun', 'original').ok, true);
  assert.equal(wallet.purchase('sprintBoots', 'zombie').ok, true);
  const original = equipmentSections(wallet.shopState('original'), wallet.state, 'original');
  const zombie = equipmentSections(wallet.shopState('zombie'), wallet.state, 'zombie');
  assert.deepEqual(new Set([...original.avatar, ...original.kart].map(item => item.id)), new Set(NEONBURGUER_CATALOG.map(item => item.id)));
  assert.equal(original.kart.find(item => item.id === 'motor1').equipped, true);
  assert.equal(original.avatar.find(item => item.id === 'footShotgun').owned, true);
  assert.equal(zombie.avatar.find(item => item.id === 'footShotgun').owned, false);
  assert.equal(zombie.avatar.find(item => item.id === 'sprintBoots').equipped, true);
  assert.notEqual(original.milestones.find(item => item.id === 'signature').name, zombie.milestones.find(item => item.id === 'signature').name);
  assert.equal(original.milestones.find(item => item.id === 'flame').name, 'Lanzallamas doble');
  assert.equal(original.signature.id, 'orb');
  assert.equal(zombie.signature.id, 'swarm');
  assert.deepEqual(original.milestones.map(item => item.threshold), [200, 500, 600, 1000, 1500]);
});
