import * as THREE from 'three';

const DURATIONS = { encounter: 5.6, shield: 2.6, anomaly: 3.2, defeat: 6.2, containment: 6 };
// Samples shots for the existing camera. Only dialogues/end cards can own a shot;
// a live attack or musical input never takes camera control away from the player.
export function createChapter16Cinematics() {
  let cue = null, age = 0, skip = 0, suppressed = false, reduced = false;
  const position = new THREE.Vector3(), target = new THREE.Vector3();
  return {
    sample(dt, presentation, boss, player, reducedMotion = false) {
      reduced = reducedMotion;
      const next = presentation?.cue || null;
      if (next !== cue) { cue = next; age = 0; suppressed = false; }
      if (skip !== (presentation?.skip || 0)) { skip = presentation?.skip || 0; suppressed = true; }
      if (!cue || !DURATIONS[cue] || suppressed || reducedMotion) return null;
      if (!presentation?.paused) age += Math.max(0, dt);
      if (age >= DURATIONS[cue]) return null;
      const distance = Math.max(.1,Math.hypot(player.x-boss.x,player.z-boss.z));
      const dx=(player.x-boss.x)/distance,dz=(player.z-boss.z)/distance;
      if (cue === 'encounter') {
        const approach = THREE.MathUtils.smoothstep(age, .65, 2.9);
        position.set(boss.x + 6.8 - approach * 4.9, 5.6 - approach * 3.25, boss.z + 10.8 - approach * 7.4);
        target.set(boss.x, 1.35 + approach * .18, boss.z);
        if (age > 4.2) { const reveal = THREE.MathUtils.smoothstep(age, 4.2, 5.6); target.y += reveal * .5; position.x += reveal * .7; }
      } else if (cue === 'defeat') {
        if (age < 2.7) { position.set(boss.x+dx*3.4+dz*1.5,1.7,boss.z+dz*3.4-dx*1.5); target.set(boss.x, .82, boss.z); }
        else if (age < 4.4) { position.set(player.x + 2.1, 2.1, player.z + 3.2); target.set(player.x, 1.3, player.z); }
        else { position.set(4.8, 4.6, -27); target.set(0, 3.4, -36); }
      } else if (cue === 'containment') {
        position.set(5.3 - age * .16, 4.4, -25 - age * .23); target.set(0, 4.1, -36);
      } else if (cue === 'shield') {
        position.set(boss.x+dx*5+dz*2.7,2.5,boss.z+dz*5-dx*2.7); target.set(boss.x, 1.4, boss.z);
      } else {
        position.set(boss.x + 5.2, 3.2, boss.z + 5.8); target.set(boss.x * .4, 2.5, boss.z - 3.8);
      }
      return { position, target, cue, age, remaining: DURATIONS[cue] - age };
    },
    get status() { return { cue, age, skipped: suppressed, active: !!DURATIONS[cue] && !reduced && !suppressed && age < DURATIONS[cue] }; },
  };
}
