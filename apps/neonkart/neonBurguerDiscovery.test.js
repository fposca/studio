import test from 'node:test';
import assert from 'node:assert/strict';
import { NeonBurguerDiscovery, SHOP_DISCOVERY_SECONDS, SHOP_BEACON_INTERVAL } from './neonBurguerDiscovery.js';
import { shopEntranceState } from './neonBurguerAccess.js';
import { KartTutorial } from './kartTutorial.js';

const road = { circuit: 'city', mode: 'race', x: 22, z: 65, lap: 0 };

test('roadside notice stays readable after passing and does not allow remote entry', () => {
  const n = new NeonBurguerDiscovery();
  n.update(0, {...road, z: 0}); assert.equal(n.state, null);
  n.update(0, road); assert.equal(n.state.duration, SHOP_DISCOVERY_SECONDS);
  assert.equal(shopEntranceState(road), null);
  n.update(3, {...road, z: 140}); assert.equal(n.state.remaining, SHOP_DISCOVERY_SECONDS - 3);
  n.update(10, road); assert.equal(n.state, null);
  n.update(1, {...road, z: 0}); n.update(1, road); assert.equal(n.state, null);
  n.update(1, {...road, lap: 1}); assert.ok(n.state);
  n.reset(); n.update(0, road); assert.ok(n.state);
});

test('entry guidance replaces the notice; visited shops do not repeat it', () => {
  const n = new NeonBurguerDiscovery();
  n.update(0, road);
  n.update(.1, {...road, entrance: 'approach'}); assert.equal(n.state, null);
  n.update(.1, road); assert.equal(n.state, null);
  n.update(.1, {...road, lap: 1, visits: 1}); assert.equal(n.state, null);
});

test('no notices on other tracks, opposite avenue, menus or during guided lessons', () => {
  for (const context of [
    {...road, circuit: 'cemetery'}, {...road, x: -22},
    {...road, mode: 'menu'}, {...road, mode: 'countdown'},
    {...road, circuit: 'tutorial', tutorial: {held: true, current: {id: 'shopIntro'}}},
    {...road, circuit: 'tutorial', tutorial: {held: false, current: {id: 'drive'}}},
  ]) {
    const n = new NeonBurguerDiscovery();
    n.update(1, context); assert.equal(n.state, null);
  }
  const n = new NeonBurguerDiscovery();
  n.update(0, {...road, circuit: 'tutorial', tutorial: {held: false, current: {id: 'finish'}}});
  assert.ok(n.state);
});

test('pausing preserves reading time', () => {
  const n = new NeonBurguerDiscovery();
  n.update(0, road);
  n.update(20, {...road, mode: 'pause'}); assert.equal(n.state, null);
  n.update(1, road); assert.equal(n.state.remaining, SHOP_DISCOVERY_SECONDS - 1);
});

test('presentation does not complete the separate shop practice', () => {
  const t = new KartTutorial();
  t.index = t.state.steps.findIndex(s => s.id === 'shopIntro');
  assert.equal(t.current.info, true);
  assert.equal(t.next(), true); assert.equal(t.current.id, 'shop');
  assert.equal(t.done.shop, undefined); assert.equal(t.next(), false);
  t.begin(); t.event('shop'); t.observe({dt: 5});
  assert.equal(t.canContinue, true);
});

test('beacon pulses once on appearance and at a bounded cadence while visible', () => {
  const n = new NeonBurguerDiscovery();
  assert.equal(n.update(0, road), true);
  for (let i = 0; i < 60; i++) assert.equal(n.update(.01, road), false);
  assert.equal(n.update(SHOP_BEACON_INTERVAL, road), true);
  assert.equal(n.update(0, road), false, 'no duplicate tick on a UI refresh');
  assert.equal(n.update(20, road), false, 'expiration cannot emit a late tick');
});

test('beacon stays silent in pause, shops, other levels and after entering the lot', () => {
  const n = new NeonBurguerDiscovery(); n.update(0, road);
  assert.ok(!n.update(20, {...road, mode: 'pause'}));
  assert.equal(n.update(.1, road), false, 'pause cannot queue catch-up pulses');
  assert.ok(!n.update(20, {...road, mode: 'shop'}));
  assert.ok(!n.update(20, {...road, circuit: 'cemetery'}));
  assert.ok(!n.update(1, {...road, entrance: 'approach'}));
  assert.equal(n.state, null);
  assert.ok(!n.update(1, {...road, visits: 1}));
});
