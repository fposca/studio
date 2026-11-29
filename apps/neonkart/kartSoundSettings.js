export const SOUND_STORAGE_KEY = 'neonkart.sound.v1';
export const DEFAULT_SOUND = Object.freeze({ muted: false, volume: 75, musicVolume: 65 });
export function normalizeSound(value = {}) {
  const percent = (n, fallback) => typeof n === 'number' && Number.isFinite(n) ? Math.round(Math.max(0, Math.min(100, n))) : fallback;
  return { muted: value?.muted === true, volume: percent(value?.volume, DEFAULT_SOUND.volume), musicVolume: percent(value?.musicVolume, DEFAULT_SOUND.musicVolume) };
}
export function readSoundSettings() {
  try { return normalizeSound(JSON.parse(localStorage.getItem(SOUND_STORAGE_KEY))); }
  catch { return { ...DEFAULT_SOUND }; }
}
export function saveSoundSettings(settings) {
  try { localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(normalizeSound(settings))); } catch { /* Private storage must not block play. */ }
}
