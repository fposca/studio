import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUIT_PROFILES } from './kartDifficulty.js';
import { VENDEAJO_CIRCUITS, VENDEAJO_HEALTH, damageVendeajo, newVendeajoState, roadblockContact } from './kartVendeajoRules.js';

test('the obstacle appears only on the city circuits', () => {
  assert.deepEqual(VENDEAJO_CIRCUITS, ['city','cemetery','caminito','floralis','puertoMadero','puertoMadryn','marDelPlata']);
  for(const circuit of ['infernal','space','glacier','iguazu','sevenLakes'])assert.ok(!VENDEAJO_CIRCUITS.includes(circuit));
});

test('difficulty enables the musical roadblock in all six urban races, including level one', () => {
  const urbanCircuits = ['city', 'caminito', 'floralis', 'puertoMadero', 'puertoMadryn', 'marDelPlata'];
  for (const [id, profile] of Object.entries(CIRCUIT_PROFILES)) {
    assert.equal(profile.vendeajo, urbanCircuits.includes(id), id);
    if (profile.vendeajo) assert.ok(VENDEAJO_CIRCUITS.includes(id), `${id}: supported roadblock`);
  }
});

test('three distinct rams or shots destroy the truck; a bazooka destroys it immediately', () => {
  const state=newVendeajoState();state.phase='active';
  assert.equal(state.health,VENDEAJO_HEALTH);
  assert.equal(damageVendeajo(state,'ram','ram:1',2),true);
  assert.equal(damageVendeajo(state,'ram','ram:2',2.2),false);
  assert.equal(damageVendeajo(state,'water','weapon:1',2.3),true);
  assert.equal(damageVendeajo(state,'shrapnel','weapon:1',2.4),false);
  assert.equal(damageVendeajo(state,'ram','ram:3',2.8),true);
  assert.equal(state.health,0);assert.equal(state.phase,'destroyed');
  assert.equal(damageVendeajo(state,'water','weapon:2',3),false);
  const rocket=newVendeajoState();rocket.phase='active';
  assert.equal(damageVendeajo(rocket,'bazooka','weapon:9',5),true);
  assert.equal(rocket.health,0);
});

test('the entire marked roadblock catches a fast kart while leaving earlier approach free', () => {
  const center={x:0,z:0},tangent={x:0,z:-1};
  const hit=roadblockContact({x:8,z:12},{x:8,z:-9},center,tangent,8.5);
  assert.ok(hit);assert.equal(hit.x,8);assert.equal(hit.z,4.2);
  assert.equal(roadblockContact({x:0,z:20},{x:0,z:15},center,tangent,8.5),null);
  assert.equal(roadblockContact({x:9,z:12},{x:9,z:-9},center,tangent,8.5),null);
  assert.equal(roadblockContact({x:0,z:-8},{x:0,z:-12},center,tangent,8.5),null);
});
