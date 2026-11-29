import test from 'node:test';
import assert from 'node:assert/strict';
import { chapter16PresentationState, chapter16EffectBudget } from './chapter16PresentationState.js';
import { createChapter16Cinematics } from './chapter16Cinematics.js';

test('visual stages follow real health, shield and resonance without mutating progress', () => {
  const p = Object.freeze({ bossIntroduced: true, bossHealth: 6, shieldBroken: false });
  assert.equal(chapter16PresentationState({}).state, 'stable');
  assert.equal(chapter16PresentationState({ ...p, bossHealth: 10 }).state, 'alert');
  assert.equal(chapter16PresentationState(p).state, 'control');
  for (let count = 0; count < 4; count++) {
    const state = chapter16PresentationState({ ...p, shieldBroken: true, bossHealth: 3, anomalyAwake: true, finalInput: Array(count).fill('pulse') });
    assert.equal(state.state, 'overload'); assert.equal(state.cyan, count / 3); assert.equal(state.red, 1 - count / 3);
  }
  assert.equal(p.bossHealth, 6); assert.equal(p.shieldBroken, false);
});

test('defeat keeps the core present for dialogue; full containment follows completed dialogue', () => {
  const defeated = { defeated: true, completed: false };
  assert.equal(chapter16PresentationState(defeated, 60).closure, 0);
  const start = chapter16PresentationState({ ...defeated, completed: true }, 0);
  const middle = chapter16PresentationState({ ...defeated, completed: true }, 3);
  const end = chapter16PresentationState({ ...defeated, completed: true }, 6);
  assert.equal(start.closure, 0); assert.equal(middle.closure, .5); assert.equal(end.state, 'contained');
  assert.equal(end.energy, 0); assert.equal(end.cyan, 1);
});

test('mobile tiers reduce particles and shadows while preserving essential state', () => {
  const low = chapter16EffectBudget('low'), medium = chapter16EffectBudget('medium'), high = chapter16EffectBudget('high');
  for (const key of ['ambient','core','motes','sparks']) assert.ok(low[key] < medium[key] && medium[key] < high[key]);
  assert.equal(low.shadowSize, 0); assert.equal(medium.shadowSize, 512); assert.equal(high.shadowSize, 1024);
});

test('cinematic shots are bounded, skippable, pause-safe and never activate during live combat', () => {
  const camera = createChapter16Cinematics(), boss = { x: 0, z: -26 }, player = { x: 0, z: -18 };
  assert.equal(camera.sample(.1, {}, boss, player), null);
  assert.ok(camera.sample(.1, { cue: 'encounter' }, boss, player));
  const age = camera.status.age; camera.sample(1, { cue: 'encounter', paused: true }, boss, player);
  assert.equal(camera.status.age, age);
  assert.equal(camera.sample(.1, { cue: 'encounter', skip: 1 }, boss, player), null);
  assert.ok(camera.sample(.1, { cue: 'shield', skip: 1 }, boss, player));
  assert.equal(camera.sample(4, { cue: 'shield', skip: 1 }, boss, player), null);
  assert.equal(camera.sample(.1, { cue: 'anomaly', skip: 1 }, boss, player, true), null);
  assert.equal(camera.status.active, false);
  assert.equal(camera.sample(.1, { cue: null, skip: 1 }, boss, player), null);
});
