import assert from 'node:assert/strict';
import * as THREE from 'three';
import { NeonBloomGame } from '../NeonBloomGame.js';
import { HEROES, WEAPONS, heroSpeedFactor } from '../NeonBloomData.js';
import { footMotion } from '../../neonkart/kartOnFootRules.js';

const expected = {
  original: { speed: 80, weaponPower: 60, resistance: 65, gunDamage: 1, hpAfterHit: 80 },
  fast: { speed: 95, weaponPower: 40, resistance: 45, gunDamage: 2 / 3, hpAfterHit: 100 - 20 * 65 / 45 },
  zombie: { speed: 55, weaponPower: 80, resistance: 70, gunDamage: 4 / 3, hpAfterHit: 100 - 20 * 65 / 70 },
  icecream: { speed: 45, weaponPower: 60, resistance: 95, gunDamage: 1, hpAfterHit: 100 - 20 * 65 / 95 },
};
const close = (actual, target) => assert.ok(Math.abs(actual - target) < 0.000001, `${actual} != ${target}`);
const originalWalk = footMotion(0, -1, 0, false, 1);

for (const hero of HEROES) {
  const want = expected[hero.id];
  assert.deepEqual(hero.stats, { speed: want.speed, weaponPower: want.weaponPower, resistance: want.resistance });
  const walk = footMotion(0, -1, 0, false, heroSpeedFactor(hero));
  close(Math.hypot(walk.x, walk.z) / Math.hypot(originalWalk.x, originalWalk.z), want.speed / 80);

  const game = Object.create(NeonBloomGame.prototype);
  game.heroProfile = hero;
  game.ballistics = { create: () => ({ position: new THREE.Vector3() }) };
  game.weaponModel = null;
  game.projectiles = [];
  game.spawnProjectile('pistol', 0, 0, 0, -1, WEAPONS.pistol);
  close(game.projectiles[0].damage, want.gunDamage);

  game.state = { phase: 'playing', hp: 100 };
  game.hero = { root: { position: new THREE.Vector3() }, heading: 0, visualHeight: 1.85 };
  game.invincible = 0;
  game.hitEffects = { hit: () => {} };
  game.emit = () => {};
  game.hurtPlayer(20);
  close(game.state.hp, want.hpAfterHit);
  console.log(`${hero.id}: speed ${hero.stats.speed}%, gun ${hero.stats.weaponPower}%, resistance ${hero.stats.resistance}%`);
}
