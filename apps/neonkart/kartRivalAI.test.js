import test from "node:test";
import assert from "node:assert/strict";
import { createRivalDriver, advanceRivalDriver, deflectRivalDriver, deflectRivalFromHazard, RIVAL_WALL_LANE } from "./kartRivalAI.js";
import { rivalContact, KartCollisionState } from "./kartCollisionRules.js";
import { sampleTrack, canDrive, setActiveTrack, TRACK_LENGTH } from "./track.js";
import { CIRCUIT_ORDER, CIRCUIT_PROFILES } from "./kartDifficulty.js";

const context = { dt: .05, baseSpeed: 21, index: 1, gap: 9, distance: 10, playerLane: 3, playerSpeed: 23, allowed: true, stunned: false };
test("rival telegraphs, commits to a lane, and cools down between attacks", () => {
  const state = createRivalDriver(1, 21); state.cooldown = 0;
  assert.equal(advanceRivalDriver(state, context), true); assert.equal(state.phase, "aim");
  for (let i = 0; i < 15; i++) advanceRivalDriver(state, context);
  assert.equal(state.phase, "ram"); assert.equal(state.targetLane, 3);
  const lane = state.lane;
  advanceRivalDriver(state, { ...context, playerLane: -4 });
  assert.equal(state.targetLane, 3, "a dodged ram must not track the player instantly");
  assert.ok(Math.abs(state.lane - lane) <= .321); assert.ok(state.speed <= 35);
  for (let i = 0; i < 25; i++) advanceRivalDriver(state, context);
  assert.equal(state.phase, "recover"); assert.ok(state.cooldown > 3);
});
test("stun cancels pursuit, pause freezes decisions, and recovery accelerates gradually", () => {
  const state = createRivalDriver(1, 21); state.phase = "ram"; state.remaining = 1;
  advanceRivalDriver(state, { ...context, stunned: true });
  assert.equal(state.speed, 0); assert.equal(state.phase, "recover");
  const frozen = { ...state }; advanceRivalDriver(state, { ...context, dt: 0 });
  assert.deepEqual(state, frozen);
  advanceRivalDriver(state, context); assert.ok(state.speed > 0 && state.speed <= .5);
  assert.ok(state.cooldown > 3);
});
test("lateral attacks stay inside the circuit and count as incoming hits", () => {
  const state = createRivalDriver(1, 21); state.cooldown = 0;
  for (let i = 0; i < 1200; i++) {
    advanceRivalDriver(state, { ...context, playerLane: i % 200 < 100 ? -20 : 20 });
    assert.ok(Math.abs(state.lane) <= 5.1);
    const p = sampleTrack(i / 1200, state.lane).position;
    assert.ok(canDrive(p.x, p.z));
  }
  const hit = rivalContact({ x: 0, z: 0, speed: 22, heading: 0 }, { x: -2.5, z: 0, speed: 22, heading: 0, vx: 6, vz: -22 });
  assert.equal(hit.enemyRam, true); assert.equal(hit.playerRam, false);
  const rear = rivalContact({ x: 0, z: 2.5, speed: 31, heading: 0 }, { x: 0, z: 0, speed: 21, heading: 0 });
  assert.equal(rear.playerRam, true); assert.equal(rear.enemyRam, false);
});

test("an impact launches the rival into the wall before the stun can start", () => {
  for (const wallLane of [RIVAL_WALL_LANE, 8.25]) for (const startLane of [-5.2, 0, 5.2]) {
    const state=createRivalDriver(1,21); state.lane=startLane;
    deflectRivalDriver(state,startLane<0?-1:1,24,31);
    const direction=Math.sign(state.impactLaneSpeed),initial=state.lane,yaw=state.impactYaw;
    const input={wallLane,dt:1/60,baseSpeed:21,index:1,gap:0,distance:2,playerLane:0,playerSpeed:31,allowed:false,stunned:false};
    const frozen={...state}; advanceRivalDriver(state,{...input,dt:0}); assert.deepEqual(state,frozen);
    let wallFrame=-1;
    for(let i=0;i<100;i++) {
      const before=state.lane;advanceRivalDriver(state,input);
      assert.ok(Math.abs(state.lane)<=wallLane);
      if(state.phase==='knockback'){
        assert.ok((state.lane-before)*direction>=0);
        assert.equal(state.wallImpact,0);
        assert.ok(state.speed>=31);
      }
      if(state.wallImpact){wallFrame=i;break;}
    }
    assert.ok(wallFrame>0);
    assert.equal(Math.abs(state.lane),wallLane);
    assert.ok(Math.abs(state.lane-initial)>.6);
    assert.ok(state.wallImpact>6);
    assert.ok(Math.abs(state.impactYaw)<Math.abs(yaw));
    const p=sampleTrack(.12,state.lane).position;assert.ok(canDrive(p.x,p.z));
  }
});

test("a rival stunned on infernal lava slides clear and resumes racing", () => {
  setActiveTrack("infernal");
  try {
    for (const hazardLane of [-5, 0, 4.5]) {
      const state = createRivalDriver(1, 21), collision = new KartCollisionState();
      state.lane = hazardLane; state.speed = 0;
      deflectRivalFromHazard(state, hazardLane);
      collision.start(13);
      let progress = .21, elapsed = 0, resumed = false;
      for (let i = 0; i < 100; i++) {
        const dt = .05; elapsed += dt;
        collision.update(dt);
        advanceRivalDriver(state, { ...context, dt, allowed:false, stunned:collision.remaining > 0 });
        if (!collision.remaining) { progress += state.speed * dt / TRACK_LENGTH; resumed ||= state.speed > 0; }
        const position = sampleTrack(progress, state.lane).position;
        assert.ok(canDrive(position.x, position.z));
        if (i === 45) assert.ok(Math.abs(state.lane - hazardLane) > 3.25, "rival must leave the lava before recovery");
      }
      assert.equal(resumed, true);
      assert.ok(progress > .21);
    }
  } finally { setActiveTrack("city"); }
});

test("rivals maintain a competitive pace from the first circuit without braking while aiming later", () => {
  const first = CIRCUIT_PROFILES.city.rivalSpeed, last = CIRCUIT_PROFILES.infernal.rivalSpeed;
  assert.ok(25.5 * first >= 23 && 22.5 * first >= 20, "the opening grid should stay near the player's cruising speed");
  assert.ok(25.5 * last >= 30, "late circuits should have a rival near the player's 31 m/s top speed");
  for (let i = 1; i < CIRCUIT_ORDER.length; i++)
    assert.ok(CIRCUIT_PROFILES[CIRCUIT_ORDER[i]].rivalSpeed >= CIRCUIT_PROFILES[CIRCUIT_ORDER[i - 1]].rivalSpeed);
  const baseSpeed = 25.5 * last, state = createRivalDriver(1, baseSpeed);
  state.cooldown = 0;
  advanceRivalDriver(state, { ...context, baseSpeed, playerSpeed: 31, distance: 12, gap: 8 });
  assert.equal(state.phase, "aim");
  for (let i = 0; i < 10; i++) advanceRivalDriver(state, { ...context, baseSpeed, playerSpeed: 31, distance: 12, gap: 8 });
  assert.ok(state.speed >= baseSpeed, "aiming must not brake a fast rival");
  assert.ok(state.speed <= 36, "the speed boost must remain bounded");
});
