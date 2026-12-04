import test from 'node:test';
import assert from 'node:assert/strict';
import { ELDER_WOMAN_COUNT, ELDER_WOMAN_FLIGHT_SECONDS, elderWomanWalk, elderWomanFlight } from './kartElderWoman.js';
import { CIRCUIT_ORDER, circuitCrowd } from './kartDifficulty.js';
import { crowdPoints } from './kartCrowdRules.js';
import { thrownAttackType } from './kartStreetEnemies.js';

test('six passive old women appear in combat races, with the school and Casa Rosada kept clear', () => {
  for (const id of CIRCUIT_ORDER) {
    const women = circuitCrowd(id).filter(p => p.kind === 'elderWoman');
    assert.equal(women.length, ['space','underwater','tutorial','casaRosada'].includes(id) ? 0 : ELDER_WOMAN_COUNT, id);
    assert.ok(women.every(p => p.progress > .1 && p.progress < .95));
    assert.ok(women.every(p => thrownAttackType(p.kind) === null));
    for (let i=1;i<women.length;i++) assert.ok(women[i].progress-women[i-1].progress>.15);
  }
  assert.ok(circuitCrowd('space').every(p => p.kind === 'spaceReptile'));
});

test('each woman awards 50 points while existing crowd rewards remain unchanged', () => {
  assert.equal(crowdPoints('elderWoman'), 50);
  assert.equal(crowdPoints('elder'), 100); assert.equal(crowdPoints('cleaner'), 100);
  assert.equal(crowdPoints('wheelchair'), 200); assert.equal(crowdPoints('police'), 300);
});

test('walking is slow and bounded; flight starts on contact, rises, lands and removes the actor', () => {
  for (let t=0;t<30;t+=.02) {
    const a=elderWomanWalk(t), b=elderWomanWalk(t+.02);
    assert.ok(Math.abs(a.offset)<=1.9);
    assert.ok(Math.abs(b.offset-a.offset)/.02<.46);
  }
  assert.equal(elderWomanFlight(0).y, 0);
  assert.ok(elderWomanFlight(1/60).y>.1);
  assert.ok(elderWomanFlight(ELDER_WOMAN_FLIGHT_SECONDS/2).y>5);
  assert.equal(elderWomanFlight(ELDER_WOMAN_FLIGHT_SECONDS).y, 0);
  assert.equal(elderWomanFlight(ELDER_WOMAN_FLIGHT_SECONDS).gone, false);
  assert.equal(elderWomanFlight(2.5).gone, true);
  assert.equal(elderWomanFlight(2.5).travel, ELDER_WOMAN_FLIGHT_SECONDS);
});
