import test from "node:test";
import assert from "node:assert/strict";
import { finalRaceScore, recordRace, RACE_RECORDS_KEY } from "./kartRaceRecords.js";

function memoryStorage() {
  const items = new Map();
  return {
    getItem: key => items.get(key) || null,
    setItem: (key, value) => items.set(key, value),
  };
}

test("finish score combines collected coin points, time and full-set bonus", () => {
  const complete = finalRaceScore({ trackPoints: 2400, seconds: 80, trackLength: 700, coins: 24, totalCoins: 24 });
  const partial = finalRaceScore({ trackPoints: 2300, seconds: 80, trackLength: 700, coins: 23, totalCoins: 24 });
  assert.equal(complete.collectionBonus, 1500);
  assert.equal(partial.collectionBonus, 0);
  assert.equal(complete.speedBonus, partial.speedBonus);
  assert.equal(complete.total, complete.trackPoints + complete.speedBonus + 1500);
  assert.ok(finalRaceScore({ trackPoints: 0, seconds: 9999, trackLength: 700, coins: 0, totalCoins: 24 }).speedBonus === 0);
});

test("records compare current, previous and best race independently per circuit", () => {
  const storage = memoryStorage();
  const first = recordRace(storage, "city", { total: 3000, seconds: 90, coins: 24, totalCoins: 24 });
  assert.equal(first.newRecord, true);
  assert.equal(first.previousBest, null);
  const second = recordRace(storage, "city", { total: 2800, seconds: 82, coins: 18, totalCoins: 24 });
  assert.equal(second.newRecord, false);
  assert.equal(second.place, 2);
  assert.equal(second.previousBest.total, 3000);
  const third = recordRace(storage, "city", { total: 3000, seconds: 75, coins: 22, totalCoins: 24 });
  assert.equal(third.newRecord, true);
  assert.equal(third.previous.total, 2800);
  assert.equal(third.place, 1);
  const tied = recordRace(storage, "city", { total: 3000, seconds: 75, coins: 22, totalCoins: 24 });
  assert.equal(tied.newRecord, false);
  const infernal = recordRace(storage, "infernal", { total: 500, seconds: 130, coins: 5, totalCoins: 24 });
  assert.equal(infernal.previous, null);
  assert.equal(JSON.parse(storage.getItem(RACE_RECORDS_KEY)).city.length, 4);
});

test("invalid and blocked storage do not interrupt result calculation", () => {
  const storage = { getItem: () => "{", setItem: () => { throw new Error("blocked"); } };
  assert.equal(recordRace(storage, "space", { total: 100, seconds: 300, coins: 1, totalCoins: 24 }).place, 1);
});
