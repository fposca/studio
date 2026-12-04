import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { KartVoiceLines, KART_VOICE_LINES } from './KartVoiceLines.js';

function fixture(t) {
  t.mock.method(globalThis, 'fetch', async url => ({ ok: true, arrayBuffer: async () => ({ url }) }));
  const played = [], sources = [];
  const context = {
    currentTime: 0,
    decodeAudioData: async ({ url }) => ({ duration: 1, url }),
    createGain: () => ({ gain: { value: 0 }, connect() {}, disconnect() {} }),
    createBufferSource() {
      const source = { connect() {}, disconnect() {},
        start() { this.endsAt = context.currentTime + this.buffer.duration; played.push(Object.keys(KART_VOICE_LINES).find(key => KART_VOICE_LINES[key].url === this.buffer.url)); },
        stop() { this.stopped = true; },
      };
      sources.push(source); return source;
    },
  };
  const voice = new KartVoiceLines(context, {});
  let state = { audible: true };
  voice.update(state);
  const tick = (seconds, next = {}) => {
    state = { ...state, ...next }; voice.update(state);
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      context.currentTime += .1;
      for (const source of sources) if (!source.stopped && source.endsAt <= context.currentTime) { source.stopped = true; source.onended?.(); }
      voice.update(state);
    }
  };
  t.after(() => voice.dispose());
  return { voice, played, sources, tick };
}

test('all twelve requested recordings exist and decode into the voice bank', async t => {
  assert.equal(Object.keys(KART_VOICE_LINES).length, 12);
  for (const line of Object.values(KART_VOICE_LINES)) assert.ok(statSync(new URL(line.url)).size > 1000, line.url);
  const { voice } = fixture(t); await voice.loading;
  assert.equal(voice.buffers.size, 12);
});

test('each police and FBI phrase plays once per pursuit, without the old nine-second loop', async t => {
  const { voice, tick, played } = fixture(t); await voice.loading;
  tick(35, { police: true, fbi: true });
  assert.deepEqual(played, ['policeFreeze', 'fbiFreeze', 'policeMoveOut', 'fbiSlowDown']);
  tick(1, { police: false, fbi: false });
  tick(15, { police: true, fbi: true });
  for (const event of ['policeFreeze', 'policeMoveOut', 'fbiFreeze', 'fbiSlowDown']) assert.equal(played.filter(x => x === event).length, 2);
});

test('ending a pursuit cancels its remaining announcement and current voice', async t => {
  const { voice, tick, played, sources } = fixture(t); await voice.loading;
  tick(.4, { fbi: true }); assert.deepEqual(played, ['fbiFreeze']);
  tick(10, { fbi: false });
  assert.equal(sources[0].stopped, true); assert.equal(voice.speaking, false);
  assert.deepEqual(played, ['fbiFreeze']);
});

test('pause or mute stops speech, freezes pending lines and never replays a consumed phrase', async t => {
  const { voice, tick, played } = fixture(t); await voice.loading;
  tick(.4, { police: true });
  tick(20, { audible: false });
  assert.equal(voice.play('jump'), false); assert.equal(voice.speaking, false);
  assert.deepEqual(played, ['policeFreeze']);
  tick(10, { audible: true });
  assert.deepEqual(played, ['policeFreeze', 'policeMoveOut']);
});

test('driver reactions do not overlap or spam, and a hurt reaction can interrupt a cheer', async t => {
  const { voice, tick, played, sources } = fixture(t); await voice.loading;
  assert.equal(voice.play('jump'), true);
  assert.equal(voice.play('runOver'), false);
  assert.equal(voice.play('ramp'), true); assert.equal(sources[0].stopped, true);
  assert.equal(voice.play('hurt'), true); assert.equal(sources[1].stopped, true);
  tick(1.1); assert.equal(voice.play('hurt'), false);
  tick(1); assert.equal(voice.play('hurt'), true);
  tick(1.4, { police: true });
  assert.equal(voice.current.pursuit, 'police');
  assert.equal(voice.play('barrier'), false, 'an announcement is not interrupted by driver speech');
  assert.deepEqual(played.slice(0, 4), ['jump', 'ramp', 'hurt', 'hurt']);
});

test('reset permits a fresh pursuit and disposal stops every source', async t => {
  const { voice, tick, played, sources } = fixture(t); await voice.loading;
  tick(8, { fbi: true }); voice.reset();
  tick(1, { fbi: true });
  assert.equal(played.filter(x => x === 'fbiFreeze').length, 2);
  voice.dispose(); assert.ok(sources.every(source => source.stopped));
  assert.equal(voice.buffers.size, 0); assert.equal(voice.request.signal.aborted, true);
  assert.equal(voice.play('turbo'), false);
});
