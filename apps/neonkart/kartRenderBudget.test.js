import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { renderNearbyActors, updateActorAnimation } from './KartRenderBudget.js';
import { KartGraphicsMonitor, normalizeGraphics } from './kartGraphics.js';

test('far actors are hidden only during rendering; front camera and game visibility are preserved', () => {
  const near = new THREE.Group(), far = new THREE.Group(), gone = new THREE.Group(), front = new THREE.Group();
  far.position.x = gone.position.x = 300; gone.visible = false; front.position.x = 200;
  assert.throws(() => renderNearbyActors([near, far, gone, front], new THREE.Vector3(), new THREE.Vector3(200, 0, 0), 50, () => {
    assert.equal(near.visible, true); assert.equal(far.visible, false);
    assert.equal(gone.visible, false); assert.equal(front.visible, true);
    throw Error('render interrupted');
  }));
  assert.equal(far.visible, true); assert.equal(gone.visible, false);
});

test('distant animation ticks less often but retains elapsed time and full-rate attack animation', () => {
  const ticks = [], actor = { holder: new THREE.Group(), mixer: { update: dt => ticks.push(dt) } };
  actor.holder.position.x = 150;
  for (let i = 0; i < 10; i++) updateActorAnimation(actor, .05, new THREE.Vector3());
  assert.equal(ticks.length, 2);
  assert.ok(Math.abs(ticks.reduce((a,b) => a+b,0) + actor.animationElapsed - .5) < 1e-9);
  updateActorAnimation(actor, .02, new THREE.Vector3(), true);
  assert.equal(ticks.length, 3); assert.equal(actor.animationElapsed, 0);
});

test('Auto reacts to 25 FPS at a 30 FPS target and keeps adapting beyond Low', () => {
  const monitor = new KartGraphicsMonitor(true), settings = normalizeGraphics({}, true);
  for (let i = 0; i < 80; i++) monitor.sample(40, settings, true);
  assert.equal(monitor.tier, 'low');
  for (let i = 0; i < 240; i++) monitor.sample(40, settings, true);
  assert.equal(monitor.renderScale, .7);
  for (let i = 0; i < 40; i++) monitor.sample(1000 / 30, settings, true);
  assert.equal(monitor.renderScale, .7, 'no immediate resolution oscillation');
  for (let i = 0; i < 400; i++) monitor.sample(1000 / 30, settings, true);
  assert.equal(monitor.renderScale, .8, 'recover gradually after sustained smooth frames');
});

test('isolated stalls, pauses, menus and manual settings cannot lower quality', () => {
  const settings = normalizeGraphics({}, true), monitor = new KartGraphicsMonitor(true);
  for (let i = 0; i < 180; i++) monitor.sample(i === 75 ? 200 : 1000 / 30, settings, true);
  assert.equal(monitor.tier, 'medium');
  for (let i = 0; i < 45; i++) monitor.sample(40, settings, true);
  monitor.sample(100, settings, false);
  for (let i = 0; i < 45; i++) monitor.sample(40, settings, true);
  assert.equal(monitor.tier, 'medium');
  for (let i = 0; i < 300; i++) monitor.sample(80, { ...settings, mode: 'high' }, true);
  assert.equal(monitor.renderScale, 1); assert.equal(monitor.tier, 'medium');
});
