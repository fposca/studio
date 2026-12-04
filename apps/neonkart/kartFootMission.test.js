import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUIT_ORDER } from './kartDifficulty.js';
import * as THREE from 'three';
import { KartFootMission } from './KartFootMission.js';
import { FOOT_MISSIONS, FOOT_MISSION_RADIUS } from './kartFootMissionRules.js';

test('every circuit has a beacon configuration; practice and underwater beacons remain inactive', () => {
  assert.deepEqual(Object.keys(FOOT_MISSIONS).sort(), [...CIRCUIT_ORDER].sort());
  assert.equal(new Set(Object.values(FOOT_MISSIONS).map(mission => mission.progress)).size > 1, true);
});

test('G starts the challenge immediately when the player is on foot by the beacon', () => {
  let starts = 0, effects = 0;
  const mission = Object.create(KartFootMission.prototype);
  mission.game = { circuit: 'city', mode: 'race', skin: { id: 'original' }, onFoot: { active: true },
    player: { root: { position: new THREE.Vector3(0, 0, 0) } },
    completeFootMission() { starts++; } };
  mission.position = new THREE.Vector3(FOOT_MISSION_RADIUS - .1, 0, 0);
  mission.state = { completed: false };
  mission.visual = { complete() { effects++; } };
  assert.equal(mission.interact(), true);
  assert.equal(mission.state.completed, true);
  assert.equal(starts, 1); assert.equal(effects, 1);
  assert.equal(mission.interact(), false);
  mission.state.completed = false;
  mission.position.x = FOOT_MISSION_RADIUS + .1;
  assert.equal(mission.interact(), false);
  assert.equal(starts, 1);
});

test('Casa Rosada exposes its optional beacon during the race', () => {
  const mission = Object.create(KartFootMission.prototype);
  mission.game = { circuit: 'casaRosada', mode: 'race', skin: { id: 'original' },
    collectibles: { state: { ids: [] } },
    combat: { status: { objective: 'ELIMINÁ 1 PEATÓN CON PISTOLA' } },
    onFoot: { active: false },
    player: { root: { position: new THREE.Vector3() } },
    camera: {} };
  mission.config = FOOT_MISSIONS.casaRosada;
  mission.state = { completed: false };
  mission.near = false;
  mission.distance = 4;
  mission.position = new THREE.Vector3(4, 0, 0);
  mission.root = { visible: false };
  mission.visual = { finishAge: 0, update() { return true; } };
  assert.equal(mission.status.available, true);
  mission.update(.016);
  assert.equal(mission.root.visible, true);
});
