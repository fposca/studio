import test from "node:test";
import assert from "node:assert/strict";
import { CRATE_HEIGHT, KartItemInventory, crateStations, crateHitTime, segmentSphereHit, blastHits } from "./kartItemRules.js";
import { sampleTrack, canDrive, setActiveTrack } from "./track.js";

test("driving through a road box collects it without jumping, even at speed", () => {
  const box = { x: 0, y: CRATE_HEIGHT, z: 0, cooldown: 0 };
  const hit = crateHitTime({x:0,y:0,z:6}, {x:0,y:0,z:-6}, box);
  assert.ok(hit > 0 && hit < 1);
  assert.equal(crateHitTime({x:3,y:0,z:6}, {x:3,y:0,z:-6}, box), null);
  assert.equal(crateHitTime({x:0,y:3,z:6}, {x:0,y:3,z:-6}, box), null);
  assert.equal(crateHitTime({x:0,y:0,z:6}, {x:0,y:0,z:-6}, {...box,cooldown:5}), null);
});

test("a fast kart sweeps the entire rotated, bobbing road box", () => {
  const box = {x:0,y:CRATE_HEIGHT-.04,previousY:CRATE_HEIGHT+.04,z:0,cooldown:0,rotation:Math.PI / 4};
  const time = crateHitTime({x:0,y:0,z:6}, {x:0,y:0,z:-6}, box, 2.1);
  assert.ok(time > 0 && time < 1);
  assert.equal(crateHitTime({x:3,y:0,z:6}, {x:3,y:0,z:-6}, box), null);
});

test("one fire charge or three water/shrapnel/mine charges cannot be reused; cooldown preserves ammo", () => {
  for (const [type, count] of [["fire",1],["water",3],["shrapnel",3],["mine",3],["bazooka",1]]) {
    const items = new KartItemInventory(); items.award(type, 3);
    for (let shot = 0; shot < count; shot++) {
      assert.equal(items.fire(), type);
      const ammo = items.weapon?.ammo;
      assert.equal(items.fire(), null); assert.equal(items.weapon?.ammo, ammo);
      items.update(.9);
    }
    assert.equal(items.weapon, null); assert.equal(items.fire(), null);
  }
});

test("health caps at three; full health becomes turbo without erasing a weapon", () => {
  const items = new KartItemInventory(); items.award("water", 2);
  assert.deepEqual(items.award("health", 2), {type:"health",health:3});
  assert.deepEqual(items.award("health", 3), {type:"boost",health:3});
  assert.equal(items.boostRemaining, 6); assert.equal(items.weapon.ammo, 3);
});

test("turbo lasts six simulation seconds, does not stack, and reset clears everything", () => {
  const items = new KartItemInventory(); items.award("boost", 3);
  items.update(2); items.update(0); assert.equal(items.boostRemaining, 4);
  items.award("boost", 3); assert.equal(items.boostRemaining, 6);
  items.update(5.99); assert.ok(items.boostRemaining > 0);
  items.update(.02); assert.equal(items.boostRemaining, 0);
  items.award("fire", 2); items.award("boost", 2); items.reset();
  assert.equal(items.weapon, null); assert.equal(items.boostRemaining, 0);
});

test("reward bag includes every reward and repeated turbo opportunities", () => {
  const items = new KartItemInventory(() => .4), bag = Array.from({length:8}, () => items.draw());
  assert.deepEqual(bag.sort(), ["bazooka","boost","boost","fire","health","mine","shrapnel","water"]);
});

test("fast projectiles hit targets between frames, and reject targets behind or off-axis", () => {
  const from={x:0,y:1,z:0}, to={x:0,y:1,z:-10};
  assert.equal(segmentSphereHit(from,to,{x:0,y:1,z:-5},1),.4);
  assert.equal(segmentSphereHit(from,to,{x:4,y:1,z:-5},1),null);
  assert.equal(segmentSphereHit(from,to,{x:0,y:1,z:5},1),null);
  assert.equal(segmentSphereHit(from,to,{x:0,y:1,z:0},1),0);
});

test("all supply lanes rest on a drivable road in every circuit", () => {
  try {
    for (const circuit of ["casaRosada", "city", "infernal", "space"]) {
      setActiveTrack(circuit);
      for (const { progress, lane } of crateStations(circuit)) {
        const {position} = sampleTrack(progress,lane);
        assert.ok(canDrive(position.x,position.z), circuit + " box at " + progress + "/" + lane + " is off-road");
      }
    }
  } finally { setActiveTrack("city"); }
});

test("Casa Rosada supplies weapons before its roadblock", () => {
  const spots = crateStations("casaRosada");
  assert.equal(spots.length, 15);
  assert.deepEqual([...new Set(spots.filter(spot => spot.progress < .39).map(spot => spot.reward))], ["shrapnel", "bazooka"]);
  assert.ok(spots.filter(spot => spot.progress < .39).every(spot => spot.reward && spot.progress > .075));
});

test("weapon pickups accumulate by type and keep the previous arsenal", () => {
  const items = new KartItemInventory();
  items.award("water", 3); items.award("water", 3);
  assert.deepEqual(items.weapon, {type:"water",ammo:6});
  items.award("fire", 3); items.award("bazooka", 3);
  assert.deepEqual(items.arsenal, [
    {type:"water",ammo:6}, {type:"fire",ammo:1}, {type:"bazooka",ammo:1},
  ]);
  assert.equal(items.select("water"), true);
  assert.equal(items.fire(), "water");
  assert.equal(items.weapon.ammo, 5);
  items.update(1);
  assert.equal(items.cycle(), true);
  assert.equal(items.weapon.type, "fire");
  assert.equal(items.fire(), "fire");
  assert.equal(items.weapon.type, "water");
  assert.equal(items.stock.water, 5);
  assert.equal(items.select("unknown"), false);
  items.reset();
  assert.deepEqual(items.arsenal, []);
});

test("bazooka splash reaches nearby targets but not targets outside its radius", () => {
  const center = {x:0,y:1,z:0};
  assert.equal(blastHits(center,{x:4,y:1,z:0},5.5),true);
  assert.equal(blastHits(center,{x:6,y:1,z:0},5.5),false);
  assert.equal(blastHits(center,{x:0,y:7,z:0},5.5),false);
});
