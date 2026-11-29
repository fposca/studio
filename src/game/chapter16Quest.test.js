import test from "node:test";
import assert from "node:assert/strict";
import { CHAPTER16_INITIAL, advanceChapter16, normalizeChapter16Progress } from "./chapter16Quest.js";
import { canStandChapter16 } from "./chapter16Layout.js";

function progressToArena() {
  let p = advanceChapter16(CHAPTER16_INITIAL, "start", true);
  p = advanceChapter16(p, "vision-toggle", true);
  p = advanceChapter16(p, "path-see", true);
  p = advanceChapter16(p, "path-cross", true);
  p = advanceChapter16(p, "tape-take", true);
  p = advanceChapter16(p, "chamber-enter", true);
  for (const id of ["onda", "surco", "pulso"]) p = advanceChapter16(p, `pattern:${id}`, true);
  return advanceChapter16(p, "boss-intro", true);
}

test("the memory path is gated by vision, then the tape and resonance unlock the arena", () => {
  let p = advanceChapter16(CHAPTER16_INITIAL, "start", true);
  assert.equal(advanceChapter16(p, "path-see", true).pathSeen, false);
  assert.equal(canStandChapter16(0, 4, p), false);
  p = advanceChapter16(p, "vision-toggle", true);
  p = advanceChapter16(p, "path-see", true);
  assert.equal(canStandChapter16(0, 4, p), true);
  assert.equal(canStandChapter16(5, 15, p), false);
  p = advanceChapter16(p, "path-cross", true);
  p = advanceChapter16(p, "tape-take", true);
  p = advanceChapter16(p, "chamber-enter", true);
  p = advanceChapter16(p, "pattern:surco", true);
  assert.deepEqual(p.patternInput, []);
  for (const id of ["onda", "surco", "pulso"]) p = advanceChapter16(p, `pattern:${id}`, true);
  assert.equal(p.arenaUnlocked, true);
  assert.equal(canStandChapter16(0, -25, p), true);
  assert.equal(canStandChapter16(13, -25, p), false);
});

test("Rulo's shield prevents direct damage; the final pattern and orb complete the chapter", () => {
  let p = progressToArena();
  for (let i = 0; i < 4; i++) p = advanceChapter16(p, "orb-rulo", true);
  assert.equal(p.bossHealth, 6);
  assert.equal(advanceChapter16(p, "orb-rulo", true).bossHealth, 6);
  p = advanceChapter16(p, "shield-break", true);
  assert.equal(p.shieldBroken, true);
  for (let i = 0; i < 3; i++) p = advanceChapter16(p, "orb-rulo", true);
  assert.equal(p.anomalyAwake, true);
  assert.equal(p.bossHealth, 3);
  assert.equal(advanceChapter16(p, "core-hit", true).coreHit, false);
  for (const id of ["onda", "surco", "pulso"]) p = advanceChapter16(p, `final:${id}`, true);
  p = advanceChapter16(p, "core-hit", true);
  p = advanceChapter16(p, "complete", true);
  assert.equal(p.completed, true);
  assert.equal(p.epilogueUnlocked, true);
  assert.equal(p.transmissionInterrupted, true);
});

test("checkpoints retain exploration and the final phase without a full replay", () => {
  let p = progressToArena();
  p = advanceChapter16(p, "orb-rulo", true);
  p = advanceChapter16(p, "retry", true);
  assert.equal(p.bossHealth, 10);
  assert.equal(p.patternKnown, true);
  for (let i = 0; i < 4; i++) p = advanceChapter16(p, "orb-rulo", true);
  p = advanceChapter16(p, "shield-break", true);
  for (let i = 0; i < 3; i++) p = advanceChapter16(p, "orb-rulo", true);
  p = advanceChapter16(p, "final:onda", true);
  p = advanceChapter16(p, "retry-final", true);
  assert.equal(p.anomalyAwake, true);
  assert.deepEqual(p.finalInput, []);
  assert.equal(p.tapeTaken, true);
  assert.equal(normalizeChapter16Progress(p, false).started, false);
});

test("epilogue conversations, farewell and credits are gated and survive normalization", () => {
  let p = progressToArena();
  for (let i = 0; i < 4; i++) p = advanceChapter16(p, "orb-rulo", true);
  p = advanceChapter16(p, "shield-break", true);
  for (let i = 0; i < 3; i++) p = advanceChapter16(p, "orb-rulo", true);
  for (const id of ["onda", "surco", "pulso"]) p = advanceChapter16(p, `final:${id}`, true);
  p = advanceChapter16(p, "core-hit", true);
  p = advanceChapter16(p, "complete", true);
  assert.equal(advanceChapter16(p, "epilogue-song", true).songPlayed, false);
  p = advanceChapter16(p, "epilogue-enter", true);
  p = advanceChapter16(p, "epilogue-talk:tito", true);
  p = advanceChapter16(p, "epilogue-talk:roxy", true);
  assert.equal(advanceChapter16(p, "epilogue-farewell", true).farewellSeen, false);
  p = advanceChapter16(p, "epilogue-talk:hugo", true);
  p = advanceChapter16(p, "epilogue-talk:hugo", true);
  assert.deepEqual(p.epilogueTalked, ["tito", "roxy", "hugo"]);
  p = advanceChapter16(p, "epilogue-farewell", true);
  p = advanceChapter16(p, "epilogue-song", true);
  const loaded = normalizeChapter16Progress(JSON.parse(JSON.stringify(p)), true);
  assert.equal(loaded.epilogueSeen, true);
  assert.equal(loaded.farewellSeen, true);
  assert.equal(loaded.songPlayed, true);
  assert.equal(loaded.creditsAvailable, true);
  assert.equal(normalizeChapter16Progress(p, false).songPlayed, false);
});
