export const KART_MUSIC = Object.freeze({
  intro: { title: 'Neon Kart Racer', scene: 'INTRO', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neon Kart RacerINTRO.mp3', import.meta.url).href },
  casaRosada: { title: 'Neuro-Ruta', scene: 'CASA ROSADA / PLAZA DE MAYO', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
  city: { title: 'Neuro-Ruta', scene: 'BUENOS AIRES', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
  infernal: { title: 'Turbo Inferno', scene: 'INFRAMUNDO', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Turbo Inferno-segundonivel.mp3', import.meta.url).href },
  underwater: { title: 'Nebula Dash', scene: 'ABISMO SUBMARINO', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Nebula Dash-nivel3.mp3', import.meta.url).href },
  space: { title: 'Nebula Dash', scene: 'ORBITA FINAL', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Nebula Dash-nivel3.mp3', import.meta.url).href },
  cemetery: { title: 'Midnight Kart Chase', scene: 'CEMENTERIO', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Midnight Kart Chase.mp3', import.meta.url).href },
  glacier: { title: 'Frozen World Dash', scene: 'GLACIAR ARGENTINO', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Frozen World Dash.mp3', import.meta.url).href },
  iguazu: { title: 'Neuro-Ruta', scene: 'CATARATAS DEL IGUAZU', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
  valleDeLaLuna: { title: 'Neuro-Ruta', scene: 'VALLE DE LA LUNA / ISCHIGUALASTO', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
  marDelPlata: { title: 'Neuro-Ruta', scene: 'MAR DEL PLATA / RAMBLA NOCTURNA', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
  puertoMadryn: { title: 'Neuro-Ruta', scene: 'PUERTO MADRYN / COSTA PATAGÓNICA', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
  puertoMadero: { title: 'Neuro-Ruta', scene: 'PUERTO MADERO / DIQUES', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
  sevenLakes: { title: 'Frozen World Dash', scene: 'RUTA DE LOS SIETE LAGOS', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Frozen World Dash.mp3', import.meta.url).href },
  floralis: { title: 'Neuro-Ruta', scene: 'FLORALIS / RECOLETA', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
  caminito: { title: 'Neuro-Ruta', scene: 'CAMINITO / LA BOCA', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },
});

// Stream the MP3s instead of retaining three decoded albums in mobile memory.
// This mixer outlives scene reloads, so browsing circuits never restarts the intro.
export class KartMusic {
  constructor(onStatus = () => {}) {
    this.onStatus = onStatus; this.context = null; this.decks = []; this.current = -1;
    this.settings = { mode: 'menu', circuit: 'city', muted: false, volume: 75, musicVolume: 65 };
    this.focused = document.hasFocus(); this.unlocked = false; this.disposed = false; this.lastStatus = '';
    this.onFocus = () => { this.focused = true; if (this.unlocked) this.context?.resume().catch(() => {}); this.apply(); };
    this.onBlur = () => { this.focused = false; this.apply(); };
    this.onVisibility = () => { if (!document.hidden && this.unlocked) this.context?.resume().catch(() => {}); this.apply(); };
    window.addEventListener('focus', this.onFocus); window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibility);
  }
  get track() { return this.settings.mode === 'menu' ? 'intro' : this.settings.circuit === 'valleDeLaLuna' ? 'valleDeLaLuna' : this.settings.circuit === 'marDelPlata' ? 'marDelPlata' : this.settings.circuit === 'puertoMadryn' ? 'puertoMadryn' : this.settings.circuit === 'puertoMadero' ? 'puertoMadero' : this.settings.circuit === 'sevenLakes' ? 'sevenLakes' : this.settings.circuit === 'floralis' ? 'floralis' : this.settings.circuit === 'caminito' ? 'caminito' : this.settings.circuit === 'iguazu' ? 'iguazu' : this.settings.circuit === 'glacier' ? 'glacier' : this.settings.circuit === 'cemetery' ? 'cemetery' : this.settings.circuit === 'underwater' ? 'underwater' : this.settings.circuit === 'space' ? 'space' : this.settings.circuit === 'infernal' ? 'infernal' : 'city'; }
  get audible() { return this.unlocked && !this.settings.muted && this.settings.volume > 0 && this.settings.musicVolume > 0 && this.settings.mode !== 'pause' && this.focused && !document.hidden; }
  unlock() {
    if (this.disposed || this.settings.muted) return;
    try {
      if (!this.context) {
        this.context = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.context.createGain(); this.master.gain.value = 0; this.master.connect(this.context.destination);
        this.decks = [0, 1].map(() => {
          const media = new Audio(); media.loop = true; media.preload = 'metadata';
          const source = this.context.createMediaElementSource(media), gain = this.context.createGain();
          gain.gain.value = 0; source.connect(gain); gain.connect(this.master);
          const deck = { media, source, gain, key: null, timer: null, pending: false, failed: false };
          media.addEventListener('playing', () => this.publish());
          media.addEventListener('error', () => { deck.failed = true; this.publish(); });
          return deck;
        });
      }
      this.unlocked = true;
      this.context.resume().then(() => { if (!this.disposed) this.publish(); }).catch(() => {});
      this.apply(); // Called inside the gesture, including HTMLMediaElement.play().
    } catch { this.unlocked = false; this.publish(); }
  }
  sync(settings) { if (!this.disposed) { this.settings = settings; this.apply(); } }
  ramp(param, value, seconds = .15) {
    const now = this.context.currentTime;
    param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); param.linearRampToValueAtTime(value, now + seconds);
  }
  stop(deck, rewind = false) {
    clearTimeout(deck.timer); deck.timer = null; deck.playId = (deck.playId ?? 0) + 1; deck.pending = false;
    deck.media.pause(); this.ramp(deck.gain.gain, 0, .01);
    if (rewind && deck.media.readyState) deck.media.currentTime = 0;
  }
  play(deck) {
    if (deck.pending || !deck.media.paused || deck.failed) return;
    deck.pending = true; const playId = deck.playId = (deck.playId ?? 0) + 1;
    deck.media.play().then(() => {
      if (playId !== deck.playId) return;
      deck.pending = false;
      if (this.disposed || !this.audible || this.decks[this.current] !== deck) deck.media.pause();
      this.publish();
    }).catch(error => {
      if (playId !== deck.playId) return;
      deck.pending = false;
      if (this.disposed) return;
      if (error.name === 'NotAllowedError') this.unlocked = false;
      else if (error.name !== 'AbortError') deck.failed = true;
      this.publish();
    });
  }
  apply() {
    if (this.disposed) return;
    if (!this.context) { this.publish(); return; }
    if (!this.audible) {
      this.ramp(this.master.gain, 0, .035);
      this.decks.forEach(deck => this.stop(deck));
      this.publish(); return;
    }
    const old = this.decks[this.current];
    if (old?.key !== this.track) {
      this.current = (this.current + 1) % 2;
      const next = this.decks[this.current]; this.stop(next, true);
      next.key = this.track; next.failed = false; next.media.src = KART_MUSIC[next.key].url;
      // Crossfade only two decks, even when the player changes scenes rapidly.
      if (old) {
        this.ramp(old.gain.gain, 0, .55);
        old.timer = setTimeout(() => { if (this.decks[this.current] !== old) this.stop(old, true); }, 600);
      }
    }
    const current = this.decks[this.current];
    this.ramp(current.gain.gain, 1, .55); this.play(current);
    const duck = this.settings.mode === 'countdown' ? .18 : ['win', 'over'].includes(this.settings.mode) ? .6 : 1;
    this.ramp(this.master.gain, this.settings.volume / 100 * this.settings.musicVolume / 100 * .38 * duck, .22);
    this.publish();
  }
  publish() {
    if (this.disposed) return;
    const deck = this.decks[this.current];
    const status = { unlocked: this.unlocked, track: this.track, playing: !!(this.audible && deck && !deck.media.paused && !deck.failed), error: !!deck?.failed };
    const key = JSON.stringify(status); if (key !== this.lastStatus) { this.lastStatus = key; this.onStatus(status); }
  }
  dispose() {
    this.disposed = true;
    window.removeEventListener('focus', this.onFocus); window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.decks.forEach(deck => { clearTimeout(deck.timer); deck.media.pause(); deck.media.removeAttribute('src'); deck.media.load(); deck.source.disconnect(); deck.gain.disconnect(); });
    this.master?.disconnect(); this.context?.close().catch(() => {});
  }
}
