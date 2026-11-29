import { ALL_COINS_BONUS } from "./kartCoinRules.js";

﻿export const RACE_RECORDS_KEY = "neonkart-race-records-v1";

export function timeBonus(seconds, trackLength, laps = 3) {
  const target = trackLength * laps / 24;
  return Math.max(0, Math.round((target * 1.3 - seconds) * 12));
}

export function finalRaceScore({ trackPoints, seconds, trackLength, coins, totalCoins, laps = 3 }) {
  const speedBonus = timeBonus(seconds, trackLength, laps);
  const collectionBonus = totalCoins > 0 && coins === totalCoins ? ALL_COINS_BONUS : 0;
  return { trackPoints, speedBonus, collectionBonus, total: trackPoints + speedBonus + collectionBonus };
}

export function recordRace(storage, circuit, result) {
  let all = {};
  try {
    const value = JSON.parse(storage?.getItem(RACE_RECORDS_KEY) || "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) all = value;
  } catch { /* Corrupt or unavailable storage must not stop a race. */ }
  const history = Array.isArray(all[circuit]) ? all[circuit].filter(item => item && Number.isFinite(item.total) && Number.isFinite(item.seconds)) : [];
  const previous = history.at(-1) || null;
  const best = history.reduce((winner, item) => !winner || item.total > winner.total || item.total === winner.total && item.seconds < winner.seconds ? item : winner, null);
  const place = 1 + history.filter(item => item.total > result.total || item.total === result.total && item.seconds < result.seconds).length;
  const current = { total: result.total, seconds: result.seconds, coins: result.coins, totalCoins: result.totalCoins };
  all[circuit] = [...history, current];
  let saved = false;
  try { if (storage) { storage.setItem(RACE_RECORDS_KEY, JSON.stringify(all)); saved = true; } } catch { /* Private browsing and quota failures are nonfatal. */ }
  const newRecord = !best || result.total > best.total || result.total === best.total && result.seconds < best.seconds;
  return { previous, previousBest: best, newRecord, place, plays: history.length + 1, saved };
}
