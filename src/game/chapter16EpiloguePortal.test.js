import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createEpiloguePortal } from './chapter16EpiloguePortal.js';
import { disposeObjects } from './disposeGameObjects.js';

test('portal follows epilogue progress, preserves companion scale and closes after departure', () => {
  const scene = new THREE.Scene(), companion = new THREE.Group(); companion.scale.setScalar(.9);
  const portal = createEpiloguePortal(scene), progress = { epilogueTalked: [] };
  portal.update(.05, progress, companion); assert.equal(portal.status.visible, false);
  progress.epilogueTalked = ['tito','roxy','hugo'];
  for (let i = 0; i < 80; i++) portal.update(.05, progress, companion);
  assert.ok(portal.status.strength > .99); assert.ok(portal.status.visible);
  const time = portal.status.time;
  portal.update(.05, progress, companion, true); assert.equal(portal.status.time, time);
  progress.farewellSeen = true;
  for (let i = 0; i < 80; i++) portal.update(.05, progress, companion);
  assert.equal(companion.scale.x, .9); assert.equal(companion.visible, false); assert.equal(portal.status.visible, false);
  assert.ok(portal.status.departed); disposeObjects([scene]);
});

test('saved farewell stays closed; mobile and reduced motion use fewer, static particles', () => {
  const scene = new THREE.Scene(), companion = new THREE.Group();
  const progress = { epilogueTalked: ['tito','roxy','hugo'], farewellSeen: true };
  const restored = createEpiloguePortal(scene, { initialProgress: progress });
  restored.update(.05, progress, companion); assert.equal(companion.visible, false); assert.equal(restored.status.visible, false);
  const mobile = createEpiloguePortal(scene, { mobile: true, reducedMotion: true });
  mobile.update(.05, { ...progress, farewellSeen: false });
  assert.equal(mobile.status.time, 0); assert.ok(mobile.status.particles < restored.status.particles);
  let shadows = 0; scene.traverse(object => { if (object.isLight && object.castShadow) shadows++; });
  assert.equal(shadows, 0); disposeObjects([scene]);
});
