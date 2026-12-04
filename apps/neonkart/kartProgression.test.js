import test from 'node:test';
import assert from 'node:assert/strict';
import { KartProgression, PROGRESSION_KEY, FINAL_PREREQUISITES, isCircuitUnlocked, nextAvailableCircuit, normalizeProgress } from './kartProgression.js';
import { CIRCUIT_ORDER, CIRCUIT_PROFILES, circuitCrowd } from './kartDifficulty.js';

const memory = () => { const data = new Map(); return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }; };
const win = (progress, circuit = 'city') => { assert.equal(progress.begin(circuit), true); return progress.finish(true); };

test('five consecutive victories unlock space first; five more unlock inferno, once per race', () => {
  const progress = new KartProgression(memory());
  assert.equal(progress.begin('space'), false); assert.equal(progress.begin('infernal'), false);
  for (const id of CIRCUIT_ORDER.filter(id => id !== 'tutorial').slice(0, 4)) { win(progress, id); assert.equal(progress.finish(true), null); }
  assert.equal(progress.state.streak, 4); assert.equal(isCircuitUnlocked('space', progress.state), false);
  assert.equal(win(progress, 'caminito').unlocked, 'space');
  assert.equal(progress.state.streak, 0); assert.equal(isCircuitUnlocked('space', progress.state), true);
  assert.equal(isCircuitUnlocked('infernal', progress.state), false);
  for (const id of ['space', 'floralis', 'sevenLakes', 'puertoMadero']) win(progress, id);
  assert.equal(isCircuitUnlocked('infernal', progress.state), false);
  assert.equal(win(progress, 'puertoMadryn').unlocked, 'infernal');
  assert.equal(isCircuitUnlocked('infernal', progress.state), true);
});

test('losing resets the current streak but not previously unlocked circuits', () => {
  const progress = new KartProgression(memory());
  win(progress); win(progress); progress.begin('city'); progress.finish(false);
  assert.equal(progress.state.streak, 0);
  for (let i = 0; i < 5; i++) win(progress);
  win(progress); progress.begin('space'); progress.finish(false);
  assert.equal(progress.state.space, true); assert.equal(progress.state.infernal, false); assert.equal(progress.state.streak, 0);
});

test('restart, abandonment and reload cannot protect a losing streak; pause does not change it', () => {
  const storage = memory(); let progress = new KartProgression(storage);
  win(progress); win(progress); progress.begin('city');
  assert.equal(progress.state.streak, 2); // Pausing does not finish the race.
  progress.begin('city'); assert.equal(progress.state.streak, 0);
  progress.finish(true); assert.equal(progress.state.streak, 1);
  progress.begin('city'); progress.finish(false); assert.equal(progress.state.streak, 0);
  for (let i = 0; i < 6; i++) win(progress);
  progress.begin('space'); progress = new KartProgression(storage);
  assert.equal(progress.state.space, true); assert.equal(progress.state.streak, 0); assert.equal(progress.state.inProgress, false);
  assert.equal(progress.finish(true), null);
});

test('completed progress survives reopening; invalid/unavailable storage remains playable', () => {
  const storage = memory(), progress = new KartProgression(storage);
  win(progress); win(progress);
  assert.equal(new KartProgression(storage).state.streak, 2);
  storage.setItem(PROGRESSION_KEY, '{broken'); assert.equal(new KartProgression(storage).state.streak, 0);
  assert.deepEqual(normalizeProgress({space:false,infernal:true,streak:-2}), {space:false,infernal:false,completed:[],streak:0,inProgress:false});
  const unavailable = new KartProgression({getItem(){throw Error();},setItem(){throw Error();}});
  for (let i = 0; i < 5; i++) win(unavailable);
  assert.equal(unavailable.state.space, true);
});

test('next level skips locked specials and invalid circuit IDs are rejected', () => {
  const progress = new KartProgression(memory());
  assert.equal(nextAvailableCircuit('city', progress.state), 'cemetery');
  assert.equal(nextAvailableCircuit('puertoMadryn', progress.state), 'marDelPlata');
  assert.equal(nextAvailableCircuit('marDelPlata', progress.state), 'valleDeLaLuna');
  assert.equal(progress.begin('not-a-circuit'), false);
  for (let i = 0; i < 5; i++) win(progress);
  assert.equal(nextAvailableCircuit('puertoMadryn', progress.state), 'marDelPlata');
  assert.equal(nextAvailableCircuit('valleDeLaLuna', progress.state), 'space');
  assert.equal(nextAvailableCircuit('space', progress.state), 'casaRosada');
});

test('each circuit has a distinct cast; beginners and special circuits have no security threats', () => {
  assert.deepEqual([...new Set(circuitCrowd('city').map(p=>p.kind))], ['cleaner','elder','linyera','elderWoman']);
  assert.deepEqual(circuitCrowd('tutorial'), []);
  assert.deepEqual([...new Set(circuitCrowd('cemetery').map(p=>p.kind))], ['elder','zombie','elderWoman']);
  assert.ok(circuitCrowd('glacier').some(p=>p.kind==='snowman'));
  assert.ok(circuitCrowd('glacier').some(p=>p.kind==='linyera'));
  for (const id of CIRCUIT_ORDER) {
    const profile = CIRCUIT_PROFILES[id], crowd = circuitCrowd(id);
    if (id !== 'infernal' && id !== 'valleDeLaLuna') assert.ok(crowd.every(p=>p.kind!=='witch' && p.kind!=='saladino'), id);
    if (['city','cemetery','space','infernal'].includes(id)) {
      for (const threat of ['police','fbi','reinforcements']) assert.equal(profile[threat], false, `${id}/${threat}`);
    }
    if (profile.special) assert.ok(crowd.every(p=>!['cleaner','linyera'].includes(p.kind)));
    assert.ok(crowd.every(p=>p.progress>.05 && p.progress<.95));
  }
  assert.equal(new Set(CIRCUIT_ORDER.filter(id=>id!=='tutorial'&&id!=='casaRosada').map(id=>CIRCUIT_PROFILES[id].crowd.join(','))).size, CIRCUIT_ORDER.length-2);
  for (let i=1;i<CIRCUIT_ORDER.length;i++) {
    const before=CIRCUIT_PROFILES[CIRCUIT_ORDER[i-1]], after=CIRCUIT_PROFILES[CIRCUIT_ORDER[i]];
    assert.ok(after.rivalSpeed>=before.rivalSpeed); assert.ok(after.damage>=before.damage);
    assert.ok(after.throwCooldown<=before.throwCooldown); assert.ok(after.rammers>=before.rammers);
  }
});


test('choosing the optional combat challenge preserves the current victory streak', () => {
  const storage = { getItem: () => null, setItem: () => {} };
  const progress = new KartProgression(storage);
  progress.begin('city'); progress.finish(true);
  progress.begin('cemetery'); progress.switchToChallenge();
  assert.equal(progress.state.streak, 1);
  assert.equal(progress.state.inProgress, false);
  assert.equal(progress.finish(false), null);
});

test('underwater finale opens after winning every earlier circuit, and development can preview it', () => {
  const storage = memory(), progress = new KartProgression(storage);
  assert.equal(progress.begin('underwater'), false);
  assert.equal(isCircuitUnlocked('underwater', progress.state, true), true);
  const preview = new KartProgression(memory(), true);
  assert.equal(preview.begin('underwater'), true);
  preview.finish(false);
  assert.equal(preview.state.completed.length, 0);
  for (const id of FINAL_PREREQUISITES) {
    if (!isCircuitUnlocked(id, progress.state)) {
      for (let i = 0; i < 5; i++) win(progress, 'city');
    }
    win(progress, id);
  }
  assert.equal(progress.state.completed.length, FINAL_PREREQUISITES.length);
  assert.equal(isCircuitUnlocked('underwater', progress.state), true);
  assert.equal(new KartProgression(storage).begin('underwater'), true);
});
