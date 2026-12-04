import test from 'node:test';
import assert from 'node:assert/strict';
import { KartTutorial } from './kartTutorial.js';
import { KartProgression, FINAL_PREREQUISITES, nextAvailableCircuit } from './kartProgression.js';
import { getCircuitProfile, circuitCrowd } from './kartDifficulty.js';
import { setActiveTrack, TRACK_LENGTH, CITY_TRACK_POINTS, TRACK_POINTS } from './track.js';

const memory = () => { const data = new Map(); return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }; };

test('practice uses the same avenue with no enemies, ranks or final-level requirement', () => {
  const profile = getCircuitProfile('tutorial');
  assert.equal(profile.number, '00');
  assert.equal(profile.police, false);
  assert.equal(profile.fbi, false);
  assert.equal(profile.vendeajo, false);
  assert.deepEqual(circuitCrowd('tutorial'), []);
  setActiveTrack('city'); const cityLength = TRACK_LENGTH;
  setActiveTrack('tutorial');
  assert.equal(TRACK_LENGTH, cityLength);
  assert.equal(TRACK_POINTS, CITY_TRACK_POINTS);
  assert.equal(FINAL_PREREQUISITES.includes('tutorial'), false);
  assert.equal(nextAvailableCircuit('tutorial', {}), 'casaRosada');
  setActiveTrack('city');
});

test('finishing or leaving practice preserves an existing victory streak', () => {
  const progress = new KartProgression(memory());
  progress.begin('city'); progress.finish(true);
  assert.equal(progress.state.streak, 1);
  assert.equal(progress.begin('tutorial'), true);
  assert.equal(progress.finish(true), null);
  assert.equal(progress.state.streak, 1);
  assert.equal(progress.begin('tutorial'), true);
  assert.equal(progress.finish(false), null);
  assert.equal(progress.state.streak, 1);
});


test('success keeps practice live for four seconds, then holds until the next button', () => {
  const t = new KartTutorial();
  assert.equal(t.begin(), false);
  t.next(); t.begin();
  t.observe({ dt: 1, speed: 5 });
  assert.equal(t.phase, 'complete');
  assert.equal(t.held, false);
  assert.equal(t.next(), false);
  t.observe({ dt: 3.99 });
  assert.equal(t.phase, 'complete');
  t.observe({ dt: .01 });
  assert.equal(t.phase, 'next');
  assert.equal(t.held, true);
  assert.equal(t.current.id, 'drive');
  assert.equal(t.state.nextStep.id, 'brake');
  const elapsed = t.practiceElapsed;
  t.observe({ dt: 30, speed: 5 }); t.event('brake');
  assert.equal(t.practiceElapsed, elapsed);
  assert.equal(t.begin(), false);
  assert.equal(t.next(), true);
  assert.equal(t.current.id, 'brake');
  assert.equal(t.held, true);
  assert.equal(t.begin(), true);
  assert.equal(t.phase, 'practice');
});

test('the countdown starts at success, even after a long attempt, and follows active elapsed time', () => {
  const t = new KartTutorial(); t.next(); t.begin();
  t.observe({ dt: 60 });
  assert.equal(t.phase, 'practice');
  t.observe({ dt: 1, speed: 5 });
  assert.equal(t.state.celebrationRemaining, 4);
  t.observe({ dt: .05, feedbackDt: 3 });
  assert.equal(t.phase, 'complete');
  assert.equal(t.state.celebrationRemaining, 1);
  t.observe({ dt: .05, feedbackDt: 1 });
  assert.equal(t.phase, 'next');
});

test('review is available during practice and cannot bypass the success countdown', () => {
  const t = new KartTutorial(); t.next(); t.begin();
  assert.equal(t.review(), true);
  t.observe({ dt: 10, speed: 5 });
  assert.equal(t.done.drive, undefined);
  assert.equal(t.next(), false);
  t.begin(); t.observe({ dt: 1, speed: 5 });
  assert.equal(t.review(), false);
  assert.equal(t.phase, 'complete');
  assert.equal(t.next(), false);
});

test('informational lessons appear in the preview and are credited when starting the exercise', () => {
  for (const [from, briefing, next] of [['crate', 'arsenal', 'fire'], ['enter', 'shopIntro', 'shop'], ['shop', 'perks', 'finish']]) {
    const t = new KartTutorial(); t.index = t.state.steps.findIndex(s => s.id === from); t.begin(); t.event(from);
    t.observe({ dt: 4 });
    assert.equal(t.phase, 'next');
    assert.equal(t.state.nextStep.id, next);
    assert.deepEqual(t.state.briefings.map(s => s.id), [briefing]);
    assert.equal(t.done[briefing], undefined);
    t.next();
    assert.equal(t.done[briefing], true);
    assert.equal(t.current.id, next);
    t.begin(); assert.equal(t.phase, 'practice');
  }
});

test('all exercises still gate the final lap; foot combat needs both actual actions', () => {
  const t = new KartTutorial(); t.next();
  while (t.current.id !== 'finish') {
    const step = t.current;
    t.begin();
    if (step.id === 'drive') t.observe({ dt: 1.1, speed: 5 });
    else if (step.id === 'brake') t.observe({ braking: true, speed: 0 });
    else if (step.id === 'turn') t.observe({ dt: .5, steer: .5, speed: 5 });
    else if (step.id === 'jump') { t.observe({ jumped: true, grounded: false }); t.observe({ grounded: true }); }
    else if (step.id === 'walk') { for (let i = 0; i < 6; i++) t.observe({ distance: .8, onFoot: true }); }
    else if (step.id === 'footFight') {
      t.event('footShot'); assert.equal(t.phase, 'practice'); t.event('kick');
    } else t.event(step.id);
    assert.equal(t.phase, 'complete', step.id);
    assert.equal(t.canFinish, false);
    t.observe({ dt: 4 });
    assert.equal(t.phase, 'next', step.id);
    assert.equal(t.next(), true, step.id);
  }
  assert.equal(t.canFinish, false);
  t.begin(); assert.equal(t.canFinish, true);
  t.event('finish');
  assert.equal(t.state.completed, t.state.total);
  assert.equal(t.state.nextStep, null);
  assert.equal(t.canFinish, false);
  t.observe({ dt: 4 });
  assert.equal(t.next(), false);
});

test('jump success starts only after the landing', () => {
  const t = new KartTutorial(); t.index = t.state.steps.findIndex(s => s.id === 'jump'); t.begin();
  t.observe({ dt: .05, jumped: true, grounded: false });
  assert.equal(t.phase, 'practice');
  t.observe({ dt: .5, grounded: true });
  assert.equal(t.phase, 'complete');
  assert.equal(t.state.celebrationRemaining, 4);
});

test('a completed objective produces one celebration, including across the held preview', () => {
  const t = new KartTutorial(); t.next(); t.begin(); t.observe({ dt: 1, speed: 5 });
  assert.equal(t.completionSerial, 1);
  t.complete(); t.event('drive');
  assert.equal(t.completionSerial, 1);
  t.observe({ dt: 4 });
  assert.equal(t.state.celebrationRemaining, 0);
  t.observe({ dt: 10 });
  assert.equal(t.completionSerial, 1);
  t.reset(); assert.equal(t.completionSerial, 0);
});
