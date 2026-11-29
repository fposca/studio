import test from 'node:test';
import assert from 'node:assert/strict';
import { createChapter16CombatAudio, synthesizeChapter16Sound } from './chapter16CombatAudio.js';

function fakeContext() {
  const nodes = [], sources = [];
  const node = props => { const value = { connect(other) { return other; }, disconnect() { this.disconnected = true; }, ...props }; nodes.push(value); return value; };
  return {
    state: 'running', sampleRate: 8000, destination: {}, nodes, sources,
    createGain: () => node({ gain: { value: 0 } }),
    createStereoPanner: () => node({ pan: { value: 0 } }),
    createDynamicsCompressor: () => node({ threshold: {}, ratio: {}, knee: {} }),
    createBuffer: () => ({ copyToChannel() {} }),
    createBufferSource() { const source = node({ start() { this.started = true; }, stop() { this.stopped = true; } }); sources.push(source); return source; },
    suspend() { this.state = 'suspended'; return Promise.resolve(); },
    resume() { this.state = 'running'; return Promise.resolve(); },
    close() { this.state = 'closed'; return Promise.resolve(); },
  };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('combat effects produce finite, audible, distinct PCM with bounded peaks and soft endings', () => {
  const signatures = new Set();
  for (const rate of [8000, 44100]) for (const kind of ['charge','beam','wave','anomaly','hit','shield','blocked','hurt','core']) {
    const samples = synthesizeChapter16Sound(kind, rate); let peak = 0, energy = 0;
    for (const sample of samples) { assert.ok(Number.isFinite(sample)); peak = Math.max(peak, Math.abs(sample)); energy += sample * sample; }
    assert.ok(peak > .08 && peak <= .62, kind);
    assert.ok(Math.sqrt(energy / samples.length) > .015, kind);
    assert.equal(Math.abs(samples[0]), 0); assert.ok(Math.abs(samples.at(-1)) < .002);
    signatures.add(energy);
  }
  assert.equal(signatures.size, 18);
});

test('gesture unlock, bounded voices, pause, tab hiding and disposal never leave sound playing', async () => {
  const context = fakeContext(), gestures = new EventTarget(), visibility = new EventTarget(); visibility.hidden = false;
  const audio = createChapter16CombatAudio({ contextFactory: () => context, gestureTarget: gestures, visibilityTarget: visibility });
  assert.equal(audio.play('beam'), false);
  gestures.dispatchEvent(new Event('pointerdown'));
  for (let i = 0; i < 15; i++) audio.play('hit');
  assert.equal(audio.stats.voices, 6); assert.equal(context.sources.filter(s => s.stopped).length, 9);
  audio.setPaused(true); assert.equal(audio.stats.voices, 0); assert.equal(audio.play('wave'), false);
  gestures.dispatchEvent(new Event('keydown')); assert.equal(context.state, 'suspended');
  await tick(); audio.setPaused(false); await tick(); assert.equal(audio.play('wave'), true);
  visibility.hidden = true; visibility.dispatchEvent(new Event('visibilitychange')); await tick();
  assert.equal(audio.stats.voices, 0); assert.equal(audio.play('beam'), false);
  visibility.hidden = false; visibility.dispatchEvent(new Event('visibilitychange')); await tick();
  audio.play('hit'); audio.dispose(); audio.dispose(); gestures.dispatchEvent(new Event('pointerdown'));
  assert.equal(context.state, 'closed'); assert.equal(audio.play('hit'), false);
  assert.ok(context.sources.every(s => s.stopped && s.disconnected));
});

test('dialogue or victory cancels enemy attacks but lets the confirming impact finish naturally', () => {
  const context = fakeContext(), audio = createChapter16CombatAudio({ contextFactory: () => context }); audio.unlock();
  audio.play('beam'); audio.play('wave'); audio.play('shield'); audio.stopAttacks();
  assert.ok(context.sources[0].stopped && context.sources[1].stopped); assert.ok(!context.sources[2].stopped);
  context.sources[2].onended(); assert.equal(audio.stats.voices, 0);
  assert.ok(context.sources[2].disconnected); audio.dispose();
});
