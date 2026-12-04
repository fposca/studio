import test from "node:test";
import assert from "node:assert/strict";
import { APP_PREFERENCES_KEY, readAppPreferences, saveAppPreferences } from "./halloweenAppPreferences.js";
import { readHalloweenSaves, writeHalloweenSave } from "./halloweenSaves.js";

function storage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
}

test("Android preferences are separate from saved progress and survive reloads", () => {
  const store = storage();
  writeHalloweenSave(store, 0, { credits: 4, guideSeen: ["welcome"] }, 123);
  const before = store.getItem("neonboy-halloween-save-v2");
  saveAppPreferences({ confirmExit: false, musicVolume: .25, effectsVolume: .75, reduceFlashing: true }, store);
  assert.equal(store.getItem("neonboy-halloween-save-v2"), before);
  assert.equal(readHalloweenSaves(store)[0].progress.credits, 4);
  assert.deepEqual(readAppPreferences(store), { confirmExit: false, musicVolume: .25, effectsVolume: .75, reduceFlashing: true });
});

test("Old or invalid preferences fall back to safe values", () => {
  const store = storage();
  assert.deepEqual(readAppPreferences(store), { confirmExit: true, musicVolume: 1, effectsVolume: 1, reduceFlashing: false });
  store.setItem(APP_PREFERENCES_KEY, '{"musicVolume":3,"effectsVolume":-2,"confirmExit":false}');
  assert.deepEqual(readAppPreferences(store), { confirmExit: false, musicVolume: 1, effectsVolume: 0, reduceFlashing: false });
  store.setItem(APP_PREFERENCES_KEY, "not json");
  assert.equal(readAppPreferences(store).confirmExit, true);
});
