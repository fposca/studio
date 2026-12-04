import { KartSignatureVisual } from './KartSignatureVisual.js';
import { signatureFor, signatureTargets, actorPosition, signatureTargetAlive, applySignatureStatus, clearSignatureStatus, swarmPulses } from './kartSignatureRules.js';

export class KartSignaturePower {
  constructor(scene, { onTargetHit, onRivalHit, onSound, effects, isClear }) {
    Object.assign(this, { onTargetHit, onRivalHit, onSound, effects, isClear });
    this.visual = new KartSignatureVisual(scene); this.root = this.visual.root; this.serial = 0; this.affected = new Set(); this.reset();
  }
  reset() {
    for (const actor of this.affected) clearSignatureStatus(actor);
    this.affected.clear(); this.frozen = new Map(); this.wave = this.swarm = null; this.nitroUntil = 0; this.visual.reset();
  }
  clear(from, to) {
    if (!this.isClear) return true;
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / .7);
    for (let i = 1; i <= steps; i++) if (!this.isClear(from.x + (to.x - from.x) * i / steps, from.z + (to.z - from.z) * i / steps)) return false;
    return true;
  }
  activate(skinId, now, position, heading, targets, rivals) {
    const config = signatureFor(skinId), origin = position.clone(), actors = [...targets, ...rivals];
    if (config.id === 'nitro') { this.nitroUntil = now + config.duration; this.onSound?.('boost'); }
    if (config.id === 'ice') {
      this.wave = { origin, heading, start: now, hit: new Set() }; this.onSound?.('snowThrow'); this.effects?.impact(origin, 'water');
    }
    if (config.id === 'swarm') {
      const selected = signatureTargets(actors, origin, heading, config.range, false, (a, b) => this.clear(a, b)).slice(0, 3);
      if (!selected.length) { this.swarm = null; return 0; }
      this.swarm = { origin, start: now, previous: 0, targets: selected, rivals: new Set(rivals), id: ++this.serial };
      for (const actor of selected) { applySignatureStatus(actor, 'swarm', now + config.duration); this.affected.add(actor); }
      this.onSound?.('swarm');
      return selected.length;
    }
    return null;
  }
  update(dt, context, targets, rivals) {
    const { now } = context;
    if (this.wave) {
      const w = this.wave, age = now - w.start;
      if (age <= .6) for (const actor of signatureTargets([...targets, ...rivals], w.origin, w.heading, Math.min(24, age * 45), true, (a, b) => this.clear(a, b))) {
        if (w.hit.has(actor) || w.hit.size >= 12) continue;
        w.hit.add(actor); this.frozen.set(actor, now + 3); this.affected.add(actor); applySignatureStatus(actor, 'ice', now + 3);
        this.effects?.impact(actorPosition(actor), 'snow');
      }
      if (age > .65) this.wave = null;
    }
    for (const [actor, until] of this.frozen) if (now >= until || !signatureTargetAlive(actor)) this.frozen.delete(actor);
    if (this.swarm) {
      const s = this.swarm, age = now - s.start;
      for (const pulse of swarmPulses(s.previous, age)) for (const actor of s.targets) {
        if (!signatureTargetAlive(actor) || actorPosition(actor).distanceTo(s.origin) > 45 || !this.clear(s.origin, actorPosition(actor))) continue;
        const token = `swarm:${s.id}:${pulse.index}`;
        if (s.rivals.has(actor)) this.onRivalHit?.(actor, 'swarm', actorPosition(actor));
        else this.onTargetHit?.(actor, 'swarm', token);
      }
      s.previous = age; if (age >= 4) this.swarm = null;
    }
    this.visual.update(now, context, this);
  }
  activeRemaining(skinId, now) {
    const id = signatureFor(skinId).id;
    return Math.max(0, id === 'nitro' ? this.nitroUntil - now : id === 'swarm' && this.swarm ? 4 - (now - this.swarm.start) : id === 'ice' && this.frozen.size ? Math.max(...this.frozen.values()) - now : 0);
  }
  dispose() { this.reset(); this.visual.dispose(); }
}
