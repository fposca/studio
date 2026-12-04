// All URLs are static so Vite includes the recordings in the offline Android build.
export const KART_VOICE_LINES = {
  footKill: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/neonboy-kills-in -first-person-walking.mp3', import.meta.url).href, cooldown: 2, priority: 1 },
  jump: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/neonboy-yahoo-JUMP.mp3', import.meta.url).href, cooldown: 1.5, priority: 1 },
  ramp: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/neonboy-rampa-voladora.mp3', import.meta.url).href, cooldown: 2, priority: 2 },
  rivalHit: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/jaaaa.mp3', import.meta.url).href, cooldown: 1.5, priority: 1 },
  runOver: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/jaja-neonboy-hits-people.mp3', import.meta.url).href, cooldown: 2, priority: 1 },
  hurt: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/neonboy-jackass-when-gets-hit.mp3', import.meta.url).href, cooldown: 2, priority: 3 },
  turbo: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/yeah-neonboy-acelera.mp3', import.meta.url).href, cooldown: 3, priority: 1 },
  barrier: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/neonboy-hits-barrera.mp3', import.meta.url).href, cooldown: 2, priority: 2 },
  fbiFreeze: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/fbi-freeeze!.mp3', import.meta.url).href },
  fbiSlowDown: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/fbi-slowdawn.mp3', import.meta.url).href },
  policeFreeze: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/police-freeze.mp3', import.meta.url).href },
  policeMoveOut: { url: new URL('../../src/assets/neonboy-animaciones/neonkart/audios/police-moveOut.mp3', import.meta.url).href },
};
const PURSUIT_LINES = { police: ['policeFreeze', 'policeMoveOut'], fbi: ['fbiFreeze', 'fbiSlowDown'] };

export class KartVoiceLines {
  constructor(context, output) {
    this.context = context; this.output = output;
    this.buffers = new Map(); this.last = new Map(); this.request = new AbortController();
    this.disposed = false; this.reset();
    this.loading = Promise.all(Object.entries(KART_VOICE_LINES).map(async ([event, { url }]) => {
      try {
        const response = await fetch(url, { signal: this.request.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const buffer = await context.decodeAudioData(await response.arrayBuffer());
        if (!this.disposed) this.buffers.set(event, buffer);
      } catch (error) {
        if (!this.disposed) console.warn(`NeonKart: no se pudo cargar la voz ${event}`, error);
      }
    }));
  }

  get speaking() { return !!this.current; }

  // Gameplay time freezes while paused, muted, in the shop or in the background.
  update({ audible = false, police = false, fbi = false } = {}) {
    if (this.disposed) return;
    const now = this.context.currentTime;
    if (audible && this.audible) this.time += Math.min(.25, Math.max(0, now - this.updatedAt));
    this.updatedAt = now; this.audible = audible;
    for (const [kind, active] of Object.entries({ police, fbi })) {
      const pursuit = this.pursuits[kind];
      if (active && !pursuit.active) { pursuit.index = 0; pursuit.nextAt = this.time + .3; }
      pursuit.active = active;
      if (!active && this.current?.pursuit === kind) this.stop();
    }
    if (!audible) { this.stop(); return; }
    if (this.current) return;
    for (const [kind, pursuit] of Object.entries(this.pursuits)) {
      const event = PURSUIT_LINES[kind][pursuit.index];
      if (!pursuit.active || !event || this.time < pursuit.nextAt) continue;
      if (!this.start(event, kind)) continue;
      pursuit.index++;
      pursuit.nextAt = this.time + this.buffers.get(event).duration + 2.3;
      break;
    }
  }

  play(event) {
    const line = KART_VOICE_LINES[event];
    if (this.disposed || !this.audible || !line?.priority || !this.buffers.has(event)) return false;
    if (this.time - (this.last.get(event) ?? -100) < line.cooldown) return false;
    // Keep speech intelligible in a pile-up. A hit or ramp may interrupt a cheer,
    // but never a pursuit announcement. Do not queue stale collision reactions.
    if (this.current && (this.current.pursuit || line.priority <= this.current.priority)) return false;
    this.stop();
    if (!this.start(event)) return false;
    this.last.set(event, this.time);
    return true;
  }

  start(event, pursuit = null) {
    const buffer = this.buffers.get(event);
    if (!buffer) return false;
    const source = this.context.createBufferSource(), gain = this.context.createGain();
    source.buffer = buffer; gain.gain.value = 1.1;
    source.connect(gain); gain.connect(this.output);
    const voice = { event, pursuit, priority: KART_VOICE_LINES[event].priority || 0, source, gain };
    this.current = voice;
    source.onended = () => {
      source.disconnect(); gain.disconnect();
      if (this.current === voice) this.current = null;
    };
    source.start(); return true;
  }

  stop() {
    const voice = this.current; this.current = null;
    if (!voice) return;
    voice.source.onended = null;
    try { voice.source.stop(); } catch { /* Already ended. */ }
    voice.source.disconnect(); voice.gain.disconnect();
  }

  reset() {
    this.stop(); this.last.clear(); this.time = 0; this.updatedAt = this.context.currentTime; this.audible = false;
    this.pursuits = Object.fromEntries(Object.keys(PURSUIT_LINES).map(kind => [kind, { active: false, index: 0, nextAt: 0 }]));
  }

  dispose() {
    this.disposed = true; this.reset(); this.request.abort(); this.buffers.clear();
  }
}
