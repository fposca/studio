import test from "node:test";
import assert from "node:assert/strict";
import { coinHitTime } from "./kartCoinRules.js";
import { KART_SKINS, KART_MENU_SKINS, getKartSkin, skinAcceleration, skinCoinRadius, skinDamage,
  skinJumpSpeed, skinMaxSpeed, skinRecovery, skinWeaponRadius, canChillRival } from "./kartSkins.js";

test("seven kart models remain available while only four appear in the garage", () => {
  assert.equal(KART_SKINS.length, 7);
  assert.deepEqual(KART_MENU_SKINS.map(skin => skin.id), ["original", "fast", "zombie", "icecream"]);
  assert.equal(new Set(KART_SKINS.map(skin => skin.model)).size, 7);
  assert.equal(getKartSkin("missing").id, "original");
  assert.equal(getKartSkin("morgue").id, "zombie");
  assert.equal(KART_SKINS.filter(skin => skin.id === "zombie").length, 1);
  assert.equal(getKartSkin("original").headingOffset, Math.PI);
  assert.equal(getKartSkin("toilet").headingOffset, Math.PI);
  for (const skin of KART_SKINS.filter(skin => !["original", "toilet"].includes(skin.id))) {
    assert.equal(skin.headingOffset, -Math.PI / 2);
  }
  assert.equal(getKartSkin("monster").visualScale, 1.22);
  assert.equal(getKartSkin("zombie").visualScale, 1.18);
  assert.equal(getKartSkin("icecream").visualScale, 1.28);
});

test("speed, acceleration, jump height and weapon impact use the selected kart", () => {
  const fast = getKartSkin("fast"), roman = getKartSkin("roman"), toilet = getKartSkin("toilet");
  assert.equal(skinMaxSpeed(31, fast), 31 * 1.12);
  assert.equal(skinAcceleration(24, fast), 24 * .92);
  assert.equal(skinMaxSpeed(31, roman), 31 * .96);
  assert.equal(skinWeaponRadius(5, roman), 5 * 1.12);
  assert.ok(Math.abs((skinJumpSpeed(7.8, toilet) / 7.8) ** 2 - 1.2) < 1e-12);
});

test("collector reaches a coin that other karts miss; monster and zombie affect health", () => {
  const from = {x: 2, y: 0, z: 0}, coin = {x: 0, y: 1.2, z: 0, radius: 1.7, collected: false};
  assert.equal(coinHitTime(from, from, coin), null);
  assert.equal(coinHitTime(from, from, coin, skinCoinRadius(1, getKartSkin("original"))), 0);
  assert.equal(skinDamage(1, getKartSkin("monster")), .85);
  const zombie = getKartSkin("zombie");
  assert.equal(skinRecovery(2, 9, zombie), 2);
  assert.ok(Math.abs(skinRecovery(2, 10, zombie) - 2.15) < 1e-12);
  assert.equal(skinRecovery(2.98, 20, zombie), 3);
});

test("ice cream chill has a three-second cooldown and a one-second slow", () => {
  const icecream = getKartSkin("icecream");
  assert.equal(icecream.chillSpeed, .85);
  assert.equal(icecream.chillSeconds, 1);
  assert.equal(canChillRival(icecream, 12, 10), false);
  assert.equal(canChillRival(icecream, 13, 10), true);
  assert.equal(canChillRival(getKartSkin("original"), 13, -Infinity), false);
});
