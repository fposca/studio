import test from 'node:test';
import assert from 'node:assert/strict';
import { rivalKartsForCircuit } from './kartRivalRoster.js';

test('only the two ice circuits use the new kart rivals, preserving the race grid', () => {
  const expected = ['ice-kart-lobo', 'ice-kart-pinguino', 'ice-kart-zombie'];
  for (const circuit of ['glacier', 'sevenLakes']) {
    const roster = rivalKartsForCircuit(circuit);
    assert.equal(roster.length, 4);
    assert.equal(roster[0].id, 'neonboy');
    assert.deepEqual(roster.slice(1).map(kart => kart.file), expected);
    assert.deepEqual(roster.slice(1).map(kart => kart.headingOffset), [-Math.PI / 2, -Math.PI / 2, Math.PI]);
    assert.ok(roster.slice(1).every(kart => kart.speed > 0));
  }
  assert.deepEqual(rivalKartsForCircuit('city').slice(1).map(kart => kart.file),
    ['neonkart-enemy-devil', 'neonkart-enemy-reptil', 'neonkart-enemy-zombie']);
});
