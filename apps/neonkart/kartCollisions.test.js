import test from "node:test";
import assert from "node:assert/strict";
import { KartCollisionState, KartRecoil, KartProtection, KartWallHitStreak, KART_PROTECTION_SECONDS, WALL_HITS_FOR_STUN, kartContactSweep, rivalContact, stunDuration } from "./kartCollisionRules.js";

test("four separate hard wall hits are needed for birds; scrapes and soft taps cannot stack", () => {
  const wall = new KartWallHitStreak();
  assert.equal(WALL_HITS_FOR_STUN, 4);
  assert.equal(wall.hit(6, 1), null);
  for (let hit = 1; hit <= 4; hit++) {
    const time = hit * 1.5;
    assert.equal(wall.hit(25, time)?.stun, hit === 4);
    assert.equal(wall.hit(25, time + .05), null, "a continuous scrape counts only once");
    wall.rearm(.4);
    assert.equal(wall.hit(25, time + .1), null, "the kart must return into the lane");
    wall.rearm(.7);
  }
  assert.equal(wall.count, 0);
});

test("wall streak expires after a driving gap and resets with a new race", () => {
  const wall = new KartWallHitStreak();
  assert.equal(wall.hit(22, 2)?.count, 1);
  wall.rearm(1);
  assert.equal(wall.hit(22, 4)?.count, 2);
  wall.rearm(1);
  assert.equal(wall.hit(22, 12.1)?.count, 1);
  wall.reset();
  assert.equal(wall.hit(22, 13)?.count, 1);
});

test("soft taps have no penalty; medium and hard impacts have progressively longer bounded stuns", () => {
  for (const speed of [0, .1, 2, 5.99, 6]) assert.equal(stunDuration(speed), 0);
  assert.ok(stunDuration(10) < stunDuration(20));
  assert.ok(stunDuration(20) < stunDuration(31));
  assert.ok(stunDuration(31) < stunDuration(44));
  assert.equal(stunDuration(1000), 4);
});

test("a contact cannot perpetually renew a stun; pause, recovery grace and reset are respected", () => {
  const state = new KartCollisionState(); assert.equal(state.start(4), false); assert.equal(state.start(25), true);
  const original = state.remaining; state.update(0); assert.equal(state.remaining, original);
  state.update(.4); assert.equal(state.start(44), false); assert.equal(state.remaining, original - .4);
  state.update(10); assert.equal(state.remaining, 0); assert.equal(state.start(25), false);
  state.update(.71); assert.equal(state.start(25), true);
  state.reset(); assert.equal(state.remaining, 0); assert.equal(state.duration, 0); assert.equal(state.grace, 0);
});

test("a player rear-ending a rival never loses health; incoming rear/side/head-on rams qualify", () => {
  const kart = (x, z, speed, heading = 0) => ({ x, z, speed, heading });
  assert.equal(rivalContact(kart(0, 3, 31), kart(0, 0, 21)).enemyRam, false);
  assert.equal(rivalContact(kart(0, 0, 10), kart(0, 3, 21)).enemyRam, true);
  assert.equal(rivalContact(kart(0, 0, 0), kart(-3, 0, 21, -Math.PI / 2)).enemyRam, true);
  assert.equal(rivalContact(kart(0, 0, 31), kart(0, -3, 21, Math.PI)).enemyRam, true);
  assert.equal(rivalContact(kart(0, 0, 31), kart(0, 3, 21)).enemyRam, false, "separating karts cannot hurt");
  assert.equal(rivalContact(kart(0, 0, 20), kart(0, 3, 21)).enemyRam, false, "gentle bumper touch cannot hurt");
  assert.equal(rivalContact(kart(0, 3, 31), kart(0, 0, 0)).enemyRam, false, "stationary rival is an obstacle, not an incoming attack");
});

test("kart contact sweeps stop fast head-on and side rams without blocking a clear pass", () => {
  const hit = kartContactSweep({x:0,z:4},{x:0,z:-4},{x:0,z:0},{x:0,z:0});
  assert.ok(hit.time > 0 && hit.time < 1); assert.equal(hit.nz, 1);
  const headOn = kartContactSweep({x:0,z:4},{x:0,z:-1},{x:0,z:-4},{x:0,z:1});
  assert.ok(headOn.time > 0 && headOn.time < 1);
  assert.equal(kartContactSweep({x:4,z:4},{x:4,z:-4},{x:0,z:0},{x:0,z:0}), null);
  const overlap = kartContactSweep({x:0,z:0},{x:0,z:0},{x:0,z:0},{x:0,z:0});
  assert.ok(Number.isFinite(overlap.nx) && Number.isFinite(overlap.nz));
});

test("rival recoil is a short displacement that freezes at zero dt and resets without a stun", () => {
  const recoil = new KartRecoil(); recoil.kick(1,0,31);
  assert.deepEqual(recoil.step(0),{x:0,z:0});
  let x=0; for(let i=0;i<120;i++)x+=recoil.step(1/60).x;
  assert.ok(x>.3&&x<.7); assert.ok(recoil.x<.001);
  recoil.kick(0,-1,15); recoil.reset(); assert.deepEqual(recoil.step(.1),{x:0,z:0});
});

test("five seconds of protection use race time, survive pause, expire, and reset", () => {
  const guard = new KartProtection();
  assert.equal(KART_PROTECTION_SECONDS, 5);
  assert.equal(guard.active(10), false);
  guard.start(10);
  assert.equal(guard.remaining(10), 5);
  assert.equal(guard.remaining(12), 3);
  assert.equal(guard.remaining(12), 3, "paused race time does not advance protection");
  assert.equal(guard.active(14.99), true);
  assert.equal(guard.active(15), false);
  guard.start(20); guard.reset();
  assert.equal(guard.active(20), false);
});
