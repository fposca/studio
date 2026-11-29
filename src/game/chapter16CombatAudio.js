// Original, cached sound effects. No downloads or continuously running oscillators.
const DURATIONS = { charge: .72, beam: 1.05, wave: 1.55, anomaly: 1.8, hit: .62, shield: 1.25, blocked: .32, hurt: .45, core: 2.2 };

export function synthesizeChapter16Sound(kind, sampleRate = 44100) {
  const duration = DURATIONS[kind];
  if (!duration) return new Float32Array(0);
  const samples = new Float32Array(Math.ceil(duration * sampleRate));
  let seed = 16049, low = 0, bass = 0, phase = 0;
  const sine = (frequency, t) => Math.sin(2 * Math.PI * frequency * t);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate, u = t / duration;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    low += (noise - low) * (1 - Math.exp(-2 * Math.PI * 1250 / sampleRate));
    bass += (noise - bass) * (1 - Math.exp(-2 * Math.PI * 180 / sampleRate));
    let sound = 0;
    if (kind === 'charge') {
      phase += 2 * Math.PI * (110 + 520 * u * u) / sampleRate;
      sound = (Math.sin(phase) * .28 + sine(83, t) * .18 + low * .55) * Math.sin(Math.PI * u) ** .8;
    } else if (kind === 'beam') {
      phase += 2 * Math.PI * (170 + 1100 * Math.exp(-t * 12)) / sampleRate;
      sound = (Math.sin(phase) * .42 + Math.sin(phase * 1.49) * .17 + low * .7) * Math.exp(-t * 3.8);
      sound += (noise - low) * .28 * Math.exp(-t * 32);
    } else if (kind === 'wave' || kind === 'anomaly') {
      phase += 2 * Math.PI * (kind === 'wave' ? 48 + 145 * Math.exp(-t * 8) : 39 + 90 * Math.exp(-t * 4)) / sampleRate;
      sound = (Math.sin(phase) * .65 + bass * 1.5 + low * .28) * Math.exp(-t * 2.7);
      sound += (sine(146.8, t) + sine(kind === 'wave' ? 220 : 156, t)) * .09 * Math.sin(Math.PI * u);
    } else if (kind === 'hit' || kind === 'hurt' || kind === 'blocked') {
      phase += 2 * Math.PI * (58 + 210 * Math.exp(-t * 25)) / sampleRate;
      sound = (Math.sin(phase) * .65 + low * .85) * Math.exp(-t * 12);
      sound += (sine(kind === 'blocked' ? 480 : 740, t) * .18 + sine(1137, t) * .08) * Math.exp(-t * 9);
      sound += (noise - low) * .4 * Math.exp(-t * 60);
      if (kind === 'hurt') sound *= .75;
    } else if (kind === 'shield') {
      sound = (sine(74, t) * .6 + low * .8) * Math.exp(-t * 6);
      for (let j = 0; j < 4; j++) sound += sine(385 + j * 271, t) * .09 * Math.exp(-t * (3 + j)) * (.6 + .4 * Math.sin(t * (19 + j)));
    } else if (kind === 'core') {
      sound = (sine(55, t) * .5 + bass * 1.2) * Math.exp(-t * 3);
      sound += (sine(220, t) * .15 + sine(330, t) * .1 + sine(440, t) * .07) * Math.sin(Math.PI * u) * Math.exp(-t * .7);
      sound += low * .4 * Math.exp(-t * 2);
    }
    samples[i] = Math.tanh(sound) * .62 * Math.min(1, t / .005) * Math.min(1, (duration - t) / .08);
  }
  return samples;
}

export function createChapter16CombatAudio({ contextFactory, gestureTarget = globalThis.window, visibilityTarget = globalThis.document } = {}) {
  let context = null, master = null, compressor = null, paused = false, disposed = false, transitioning = false;
  const buffers = new Map(), voices = new Set();
  const counts = Object.fromEntries(Object.keys(DURATIONS).map(kind => [kind, 0]));
  const blocked = () => paused || !!visibilityTarget?.hidden;
  function finish(voice, stop = false) {
    if (!voices.delete(voice)) return;
    voice.source.onended = null;
    if (stop) try { voice.source.stop(); } catch { /* Already ended. */ }
    voice.source.disconnect(); voice.gain.disconnect(); voice.pan?.disconnect();
  }
  function stop() { for (const voice of [...voices]) finish(voice, true); }
  function reconcile() {
    if (!context || disposed || transitioning || context.state === 'closed') return;
    const method = blocked() && context.state === 'running' ? 'suspend' : !blocked() && context.state === 'suspended' ? 'resume' : null;
    if (!method) return;
    transitioning = true;
    Promise.resolve(context[method]()).then(() => { transitioning = false; reconcile(); }, () => { transitioning = false; });
  }
  function unlock() {
    if (disposed) return;
    try {
      if (!context) {
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!contextFactory && !Context) return;
        context = contextFactory ? contextFactory() : new Context();
        master = context.createGain(); master.gain.value = .55;
        compressor = context.createDynamicsCompressor(); compressor.threshold.value = -16; compressor.ratio.value = 5; compressor.knee.value = 16;
        master.connect(compressor).connect(context.destination);
        for (const kind of Object.keys(DURATIONS)) {
          const samples = synthesizeChapter16Sound(kind, context.sampleRate);
          const buffer = context.createBuffer(1, samples.length, context.sampleRate);
          buffer.copyToChannel(samples, 0); buffers.set(kind, buffer);
        }
      }
      reconcile();
    } catch { /* Audio availability must not block gameplay. */ }
  }
  function play(kind, { pan = 0, volume = 1 } = {}) {
    if (disposed || blocked() || context?.state !== 'running' || !buffers.has(kind)) return false;
    if (voices.size >= 6) finish(voices.values().next().value, true);
    const source = context.createBufferSource(), gain = context.createGain(), panner = context.createStereoPanner?.();
    source.buffer = buffers.get(kind); gain.gain.value = Math.max(0, Math.min(1, volume));
    source.connect(gain);
    if (panner) { panner.pan.value = Math.max(-.7, Math.min(.7, pan)); gain.connect(panner).connect(master); }
    else gain.connect(master);
    const voice = { source, gain, pan: panner, kind }; voices.add(voice);
    source.onended = () => finish(voice); source.start(); counts[kind]++;
    return true;
  }
  function onVisibility() { if (blocked()) stop(); reconcile(); }
  gestureTarget?.addEventListener('pointerdown', unlock);
  gestureTarget?.addEventListener('keydown', unlock);
  visibilityTarget?.addEventListener('visibilitychange', onVisibility);
  return {
    play, unlock, stop,
    stopAttacks() { for (const voice of [...voices]) if (["charge", "beam", "wave", "anomaly"].includes(voice.kind)) finish(voice, true); },
    setPaused(value) { if (paused === !!value) return; paused = !!value; if (paused) stop(); reconcile(); },
    get stats() { return { ...counts, voices: voices.size, ready: context?.state === 'running', paused }; },
    dispose() {
      if (disposed) return;
      disposed = true; stop(); buffers.clear();
      gestureTarget?.removeEventListener('pointerdown', unlock); gestureTarget?.removeEventListener('keydown', unlock);
      visibilityTarget?.removeEventListener('visibilitychange', onVisibility);
      master?.disconnect(); compressor?.disconnect(); context?.close().catch(() => {}); context = null;
    },
  };
}
