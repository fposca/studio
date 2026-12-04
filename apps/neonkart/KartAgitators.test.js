import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { setActiveTrack, TRACK_WIDTH, canDrive } from './track.js';
import { AGITATOR_CIRCUITS, KartAgitators } from './KartAgitators.js';
import { segmentBarrierHit } from './kartItemRules.js';

class SilentAudio {
  constructor() { this.paused = true; this.currentTime = 0; }
  pause() { this.paused = true; }
  play() { this.paused = false; return Promise.resolve(); }
  removeAttribute() {}
  load() {}
}
globalThis.Audio = SilentAudio;

test('crowd roadblock is placed in the requested city circuits, including Casa Rosada', () => {
  assert.deepEqual(AGITATOR_CIRCUITS, ['casaRosada', 'city', 'caminito', 'floralis', 'puertoMadero', 'puertoMadryn', 'marDelPlata']);
  for (const circuit of ['cemetery', 'glacier', 'underwater', 'tutorial']) assert.equal(KartAgitators.supports(circuit), false);
});

test('a fast kart hits the full sound barrier and three separated crashes destroy it once', () => {
  setActiveTrack('city');
  let rewards = 0;
  const crowd = new KartAgitators(new THREE.Scene(), {onDestroy: () => rewards++});
  crowd.loaded = true;
  assert.equal(crowd.spawn(), true);
  const center = crowd.root.position, tangent = crowd.tangent;
  const cross = (side, time) => crowd.blockPlayer(
    new THREE.Vector3(center.x - tangent.x * 10 + tangent.z * side, 0, center.z - tangent.z * 10 - tangent.x * side),
    new THREE.Vector3(center.x + tangent.x * 2 + tangent.z * side, 0, center.z + tangent.z * 2 - tangent.x * side),
    20, time);
  assert.ok(cross(TRACK_WIDTH / 2 - 1.5, 1));
  assert.equal(crowd.state.health, 2);
  assert.ok(cross(0, 1.2));
  assert.equal(crowd.state.health, 2);
  assert.ok(cross(0, 1.8));
  assert.ok(cross(0, 2.5));
  assert.equal(crowd.state.phase, 'destroyed');
  assert.equal(rewards, 1);
  assert.equal(cross(0, 3), null);
  crowd.dispose();
});

test('one bazooka destroys the crowd, while duplicate shot IDs cannot multiply the reward', () => {
  setActiveTrack('marDelPlata');
  let rewards = 0;
  const crowd = new KartAgitators(new THREE.Scene(), {onDestroy: () => rewards++});
  crowd.loaded = true; crowd.spawn();
  assert.equal(crowd.hit('bazooka', 'weapon:1', 1), true);
  assert.equal(crowd.state.health, 0);
  assert.equal(crowd.hit('bazooka', 'weapon:1', 1.1), false);
  assert.equal(rewards, 1);
  crowd.dispose();
});

test('shots hit the visible LED curtain across a wide road, without early or off-road hits', () => {
  const center = {x:0,y:0,z:0}, tangent = {x:0,z:-1};
  assert.equal(segmentBarrierHit({x:12,y:1,z:8},{x:12,y:1,z:0},center,tangent,13), .485);
  assert.equal(segmentBarrierHit({x:14,y:1,z:8},{x:14,y:1,z:0},center,tangent,13), null);
  assert.equal(segmentBarrierHit({x:0,y:4,z:8},{x:0,y:4,z:0},center,tangent,13), null);
  assert.equal(segmentBarrierHit({x:0,y:1,z:20},{x:0,y:1,z:10},center,tangent,13), null);
});


test('each city spawns its blockade on drivable road', () => {
  for (const circuit of AGITATOR_CIRCUITS) {
    setActiveTrack(circuit);
    const crowd = new KartAgitators(new THREE.Scene());
    crowd.loaded = true;
    assert.equal(crowd.spawn(), true, circuit);
    assert.equal(canDrive(crowd.root.position.x, crowd.root.position.z, .05), true, circuit);
    crowd.dispose();
  }
});
