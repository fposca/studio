const TRACKS = {
  menu: new URL('../../src/assets/neonboy-animaciones/neonBoom/musica/Arcade Combat Loop.mp3', import.meta.url).href,
  stage: new URL('../../src/assets/neonboy-animaciones/neonBoom/musica/general.mp3', import.meta.url).href,
};
const STORAGE_KEY = 'neonbloom.sound.v1';

function savedSound() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      volume: Number.isFinite(value.volume) ? Math.max(0, Math.min(100, value.volume)) : 70,
      muted: value.muted === true,
    };
  } catch {
    return { volume: 70, muted: false };
  }
}

export class NeonBloomSound {
  constructor() {
    const settings = savedSound();
    this.volume = settings.volume;
    this.muted = settings.muted;
    this.track = 'menu';
    this.stage = -1;
    this.phase = 'menu';
    this.output = null;
    this.music = new Audio(TRACKS.menu);
    this.music.loop = true;
    this.music.preload = 'none';
    this.apply();
  }

  get silent() { return this.muted || this.volume === 0; }
  get snapshot() { return { soundVolume: this.volume, soundMuted: this.silent, musicTrack: this.track }; }

  attachEffects(context) {
    if (this.output) return;
    this.output = context.createGain();
    this.output.connect(context.destination);
    context.bloomOutput = this.output;
    this.apply();
  }

  apply() {
    const level = this.silent ? 0 : this.volume / 100;
    this.music.volume = level * .58;
    if (this.output) this.output.gain.value = level;
  }

  save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ volume: this.volume, muted: this.muted })); } catch {}
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(100, Number(value) || 0));
    if (this.volume > 0) this.muted = false;
    this.apply(); this.save();
  }

  toggleMute() {
    if (this.silent) {
      if (this.volume === 0) this.volume = 70;
      this.muted = false;
    } else this.muted = true;
    this.apply(); this.save();
  }

  play(track, restart = false) {
    if (this.track !== track) {
      this.music.pause();
      this.track = track;
      this.music.src = TRACKS[track];
      restart = true;
    }
    if (restart) {
      try { this.music.currentTime = 0; } catch {}
    }
    if (this.music.paused) this.music.play().catch(() => {});
  }

  playMenu() { this.play('menu'); }
  playStage(index) { this.stage = index; this.play('stage', true); }

  syncPhase(phase) {
    if (this.phase === phase) return;
    this.phase = phase;
    if (phase === 'menu') this.playMenu();
    else if (phase === 'playing') this.play('stage');
    else if (phase !== 'loading') this.music.pause();
  }

  dispose() {
    this.music.pause();
    this.music.removeAttribute('src');
    this.music.load();
    this.output?.disconnect();
    this.output = null;
  }
}
