import test from 'node:test';
import assert from 'node:assert/strict';
import { CASA_ROSADA_TRACK_POINTS, CASA_ROSADA_TRACK_WIDTH, ACTIVE_CIRCUIT, TRACK_WIDTH,
  TRACK_LENGTH, setActiveTrack, sampleTrack, canDrive, advanceCheckpoints } from './track.js';
import { coinStations, TRAMPOLINE_SPOTS } from './kartCoinRules.js';
import { rivalKartsForCircuit } from './kartRivalRoster.js';
import { circuitCrowd, getCircuitProfile, CIRCUIT_ORDER } from './kartDifficulty.js';
import { COMBAT_OBJECTIVES, KartCombatChallenge } from './kartCombatChallenge.js';
import { elderWomanSpawns } from './kartElderWoman.js';
import { COLLECTIBLES } from './KartCollectibles.js';

test('Casa Rosada is the first race and has a complete, drivable Plaza de Mayo loop', () => {
  setActiveTrack('casaRosada');
  try {
    assert.equal(ACTIVE_CIRCUIT, 'casaRosada');
    assert.equal(CIRCUIT_ORDER[1], 'casaRosada');
    assert.equal(CIRCUIT_ORDER[2], 'city');
    assert.equal(getCircuitProfile('casaRosada').number, '01');
    assert.equal(getCircuitProfile('city').number, '02');
    assert.equal(TRACK_WIDTH, CASA_ROSADA_TRACK_WIDTH);
    assert.ok(CASA_ROSADA_TRACK_POINTS.length >= 12);
    assert.ok(TRACK_LENGTH > 700);
    for (let i = 0; i < 240; i++) for (const lane of [-8, 0, 8]) {
      const p = sampleTrack(i / 240, lane).position;
      assert.ok(canDrive(p.x, p.z), `off track at ${i} / ${lane}`);
    }
    let stage = 0, laps = 0, previousZ = sampleTrack(0).position.z + 1;
    for (let i = 0; i <= 1500; i++) {
      const p = sampleTrack(i / 1500).position;
      const outcome = advanceCheckpoints(stage, p.x, p.z, previousZ);
      stage = outcome.stage; laps += Number(outcome.lap); previousZ = p.z;
    }
    assert.equal(laps, 1);
  } finally { setActiveTrack('city'); }
});

test('Casa Rosada has pedestrians, stone throwers, four ramps and a one-target optional mission', () => {
  setActiveTrack('casaRosada');
  try {
    assert.equal(rivalKartsForCircuit('casaRosada').length, 4);
    const crowd = circuitCrowd('casaRosada');
    assert.equal(crowd.length, 11);
    assert.equal(crowd.filter(ped => ped.kind === 'elder').length, 6);
    assert.equal(crowd.filter(ped => ped.kind === 'zombie').length, 2);
    assert.equal(crowd.filter(ped => ped.kind === 'linyera').length, 3);
    assert.ok(crowd.some(ped => Math.abs(ped.progress - .4) < .04), 'a target should be close to the beacon');
    assert.deepEqual(elderWomanSpawns('casaRosada'), []);
    assert.deepEqual(COMBAT_OBJECTIVES.casaRosada, [['elder', 'pistol', 1]]);
    const mission = new KartCombatChallenge('casaRosada');
    mission.start();
    assert.equal(mission.status.objective, 'ELIMINÁ 1 PEATÓN CON PISTOLA');
    assert.equal(mission.record('elder', 'pistol', false).counted, false);
    assert.equal(mission.record('elder', 'kick', true).counted, false);
    assert.equal(mission.record('elder', 'pistol', true).completed, true);
    assert.ok(COLLECTIBLES.some(item => item.id === 'casaRosada'));

    const profile = getCircuitProfile('casaRosada');
    assert.ok(profile.rivalSpeed > 0 && profile.rivalSpeed < getCircuitProfile('city').rivalSpeed);
    assert.equal(profile.rammers, 0);
    for (const threat of ['police', 'reinforcements', 'fbi', 'vendeajo']) assert.equal(profile[threat], false);

    const pads = TRAMPOLINE_SPOTS.casaRosada;
    assert.equal(pads.length, 4);
    const stations = coinStations('casaRosada', TRACK_LENGTH);
    const other = coinStations('city', TRACK_LENGTH);
    assert.equal(stations.length, 152);
    assert.equal(stations.filter(coin => coin.kind === 'ground').length, 124);
    assert.equal(stations.filter(coin => coin.kind === 'flight').length, 28);
    assert.notDeepEqual(stations.map(coin => coin.progress), other.map(coin => coin.progress));
    for (const station of [...stations, ...pads]) {
      const point = sampleTrack(station.progress, station.lane).position;
      assert.ok(canDrive(point.x, point.z), 'pickup or ramp ' + station.progress + ' is off the road');
    }
  } finally { setActiveTrack('city'); }
});
