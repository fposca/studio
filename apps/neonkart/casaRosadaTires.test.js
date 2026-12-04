import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { setActiveTrack, sampleTrack, TRACK_LENGTH } from './track.js';
import { CasaRosadaTires, CASA_ROSADA_TIRE_STATIONS } from './CasaRosadaTires.js';
import { TRAMPOLINE_SPOTS } from './kartCoinRules.js';

function fixture() {
  setActiveTrack('casaRosada');
  const scene = new THREE.Scene(), events = [];
  const hazards = new CasaRosadaTires(scene, {
    onPlayer: (kind, point) => { events.push(kind); return true; },
    onRival: () => true,
    onSound: () => {},
  });
  return { scene, hazards, events };
}
const at = point => ({ id: 'player', from: point, to: point });

test('truck tires warn before crossing, hit once and leave the road', () => {
  const { scene, hazards, events } = fixture();
  const tire = hazards.tires[0], point = sampleTrack(tire.progress).position;
  hazards.update(.1, [at(point)]);
  assert.equal(tire.phase, 'warning');
  assert.equal(tire.marker.visible, true);
  assert.equal(events.length, 0);
  for (let i = 0; i < 90; i++) hazards.update(1/60, [at(point)]);
  assert.equal(tire.phase, 'rolling');
  for (let i = 0; i < 170; i++) hazards.update(1/60, [at(point)]);
  assert.deepEqual(events, ['tire']);
  assert.equal(tire.phase, 'cooldown');
  assert.equal(tire.body.visible, false);
  hazards.reset();
  assert.equal(tire.phase, 'idle');
  hazards.dispose();
  assert.equal(scene.children.length, 0);
});

test('tires can be avoided and their stations do not overlap ramps', () => {
  const { hazards, events } = fixture();
  const tire = hazards.tires[1], point = sampleTrack(tire.progress).position;
  const safe = sampleTrack(tire.progress + 25 / TRACK_LENGTH).position;
  hazards.update(.1, [at(point)]);
  for (let i = 0; i < 250; i++) hazards.update(1/60, [at(safe)]);
  assert.deepEqual(events, []);
  assert.equal(hazards.tires.length, CASA_ROSADA_TIRE_STATIONS.length);
  for (const station of CASA_ROSADA_TIRE_STATIONS) {
    assert.ok(TRAMPOLINE_SPOTS.casaRosada.every(pad => Math.abs(pad.progress - station.progress) > .05));
  }
  hazards.dispose();
  setActiveTrack('city');
});
