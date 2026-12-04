export const APP_PREFERENCES_KEY = "neonboy-halloween-preferences-v1";

export const DEFAULT_APP_PREFERENCES = Object.freeze({
  confirmExit: true,
  musicVolume: 1,
  effectsVolume: 1,
  reduceFlashing: false,
});

const volume = (value) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;

export function readAppPreferences(storage = globalThis.localStorage) {
  try {
    const value = JSON.parse(storage.getItem(APP_PREFERENCES_KEY) || "null");
    return {
      confirmExit: value?.confirmExit !== false,
      musicVolume: volume(value?.musicVolume),
      effectsVolume: volume(value?.effectsVolume),
      reduceFlashing: value?.reduceFlashing === true,
    };
  } catch {
    return { ...DEFAULT_APP_PREFERENCES };
  }
}

export function saveAppPreferences(value, storage = globalThis.localStorage) {
  storage.setItem(APP_PREFERENCES_KEY, JSON.stringify(value));
}
