import { TUTORIAL_STEPS } from './kartTutorialLessons.js';
export { TUTORIAL_STEPS } from './kartTutorialLessons.js';

export const TUTORIAL_SUCCESS_SECONDS = 4;

// Practice remains live for four seconds after success, then a held preview
// requires an explicit click before the next exercise can start.
export class KartTutorial {
  constructor() { this.reset(); }
  reset() {
    this.index = 0; this.phase = 'explain'; this.done = {}; this.completionSerial = 0;
    this.resetPractice();
  }
  resetPractice() {
    this.flags = {}; this.effort = 0; this.walked = 0;
    this.practiceElapsed = 0; this.completedAt = null; this.successElapsed = 0;
  }
  get current() { return TUTORIAL_STEPS[this.index]; }
  get held() { return this.phase === 'explain' || this.phase === 'next'; }
  get canFinish() { return this.current.id === 'finish' && this.phase === 'practice'; }
  get remaining() { return Math.max(0, TUTORIAL_SUCCESS_SECONDS - this.successElapsed); }
  get canContinue() { return this.phase === 'next'; }
  get upcomingIndex() {
    let index = this.index + 1;
    while (TUTORIAL_STEPS[index]?.info) index++;
    return index < TUTORIAL_STEPS.length ? index : null;
  }
  begin() {
    if (this.phase !== 'explain' || this.current.info) return false;
    this.phase = this.done[this.current.id] ? 'complete' : 'practice'; return true;
  }
  review() {
    if (this.phase !== 'practice') return false;
    this.phase = 'explain'; return true;
  }
  next() {
    if (!(this.current.info && this.phase === 'explain') && !this.canContinue) return false;
    const target = this.phase === 'next' ? this.upcomingIndex : this.index + 1;
    if (target === null || target >= TUTORIAL_STEPS.length) return false;
    // Informational lessons appear in the preview, before the next exercise.
    for (let i = this.index; i < target; i++) this.done[TUTORIAL_STEPS[i].id] = true;
    this.index = target; this.phase = 'explain'; this.resetPractice(); return true;
  }
  complete() {
    if (this.phase !== 'practice') return;
    this.done[this.current.id] = true; this.phase = 'complete'; this.completedAt = this.practiceElapsed;
    this.successElapsed = 0; this.completionSerial++;
  }
  event(name) {
    if (this.phase !== 'practice') return;
    this.flags[name] = true;
    const id = this.current.id;
    if (id === name || (id === 'footFight' && this.flags.footShot && this.flags.kick)) this.complete();
  }
  observe({ dt = 0, feedbackDt = dt, speed = 0, braking = false, steer = 0, jumped = false, grounded = !jumped, attacking = false, distance = 0, onFoot = false }) {
    if (this.held) return;
    this.practiceElapsed += Math.max(0, dt);
    if (this.phase === 'complete') {
      this.successElapsed += Math.max(0, feedbackDt);
      if (this.remaining < 1e-6 && this.upcomingIndex !== null) this.phase = 'next';
      return;
    }
    const id = this.current.id;
    if (id === 'drive' && speed > 2) this.effort += dt;
    if (id === 'turn' && Math.abs(steer) > .15 && speed > 1) this.effort += dt;
    if ((id === 'drive' && this.effort >= 1) || (id === 'turn' && this.effort >= .4)) this.complete();
    if (id === 'brake' && braking && speed < 1.5) this.complete();
    if (id === 'jump') {
      if (jumped) this.flags.airborne = true;
      if (this.flags.airborne && grounded) this.complete();
    }
    if (id === 'walk' && onFoot) { this.walked += Math.min(distance, .8); if (this.walked >= 4) this.complete(); }
  }
  crate() { this.event('crate'); }
  shot() { this.event('fire'); }
  get state() {
    const steps = TUTORIAL_STEPS.map(step => ({ id: step.id, title: step.title, done: Boolean(this.done[step.id]) }));
    return { steps, completed: steps.filter(step => step.done).length, total: steps.length, current: this.current,
      index: this.index, phase: this.phase, held: this.held, flags: { ...this.flags },
      practiceElapsed: this.practiceElapsed, completionSerial: this.completionSerial,
      celebrationRemaining: this.phase === 'complete' ? this.remaining : 0,
      transitionDuration: TUTORIAL_SUCCESS_SECONDS, canContinue: this.canContinue,
      nextStep: this.upcomingIndex === null ? null : TUTORIAL_STEPS[this.upcomingIndex],
      nextNumber: this.upcomingIndex === null ? null : this.upcomingIndex + 1,
      briefings: this.upcomingIndex === null ? [] : TUTORIAL_STEPS.slice(this.index + 1, this.upcomingIndex) };
  }
}
