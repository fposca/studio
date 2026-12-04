import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { groundHazardHit, flyingHazardHit } from './infernalHazardRules.js';
import { createIguazuCascadeVisuals } from './IguazuCascadeVisual.js';
import { IGUAZU_SURGE, iguazuSurgeAt } from './iguazuSurgeRules.js';

const SPRAY_STATIONS = Object.freeze([
  { progress: .18, lane: -5, delay: .1 },
  { progress: .41, lane: 4, delay: 1.7 },
  { progress: .67, lane: -3, delay: 2.8 },
  { progress: .87, lane: 5, delay: .9 },
]);
const LOG_STATIONS = Object.freeze([.27, .57, .79]);

export class IguazuHazards {
  constructor(scene, effects, { onPlayer, onRival, onSound }) {
    this.root = new THREE.Group(); this.root.name = 'NeonKart / corriente del Iguazu'; scene.add(this.root);
    this.onPlayer = onPlayer; this.onRival = onRival; this.onSound = onSound;
    this.geometries = []; this.materials = [];
    const geo = g => (this.geometries.push(g), g), mat = m => (this.materials.push(m), m);
    const spray = mat(new THREE.MeshBasicMaterial({ color: 0xedfff6, transparent: true, opacity: .4,
      depthWrite: false, side: THREE.DoubleSide }));
    this.cascades = createIguazuCascadeVisuals(); this.ready = this.cascades.ready;
    const bark = mat(new THREE.MeshStandardMaterial({ color: 0x54432e, roughness: 1, flatShading: true }));
    const heartwood = mat(new THREE.MeshStandardMaterial({ color: 0xb49b71, roughness: 1 }));
    this.sprays = SPRAY_STATIONS.map((station, index) => {
      const path = sampleTrack(station.progress, station.lane), point = path.position;
      const group = new THREE.Group(); group.position.set(point.x, 0, point.z);
      group.rotation.y = path.heading + Math.PI; this.root.add(group);
      const side = Math.sign(station.lane);
      const visual = this.cascades.create(group, { side, sourceOffset: TRACK_WIDTH / 2 + 3 - Math.abs(station.lane) });
      const impactOrigin = sampleTrack(station.progress, station.lane + side * 3).position;
      return { ...station, x: point.x, z: point.z, group, visual, impactOrigin, index,
        phase: '', hitActors: new Set() };
    });
    const logGeo = geo(new THREE.CylinderGeometry(.7, .85, 5.2, 10));
    const endGeo = geo(new THREE.CylinderGeometry(.71, .71, .045, 10));
    const logRingGeo = geo(new THREE.TorusGeometry(1.15, .09, 6, 24));
    this.logs = LOG_STATIONS.map((progress, index) => {
      const group = new THREE.Group(); this.root.add(group);
      const body = new THREE.Mesh(logGeo, bark); body.rotation.z = Math.PI / 2; body.castShadow = true; group.add(body);
      for (const sign of [-1, 1]) {
        const end = new THREE.Mesh(endGeo, heartwood); end.rotation.z = Math.PI / 2; end.position.x = sign * 2.62; group.add(end);
      }
      const wake = new THREE.Mesh(logRingGeo, spray); wake.rotation.x = Math.PI / 2; wake.position.y = -.32; group.add(wake);
      return { progress, index, group, body, wake, previous: new THREE.Vector3(), position: new THREE.Vector3(),
        age: index * 2, cooldown: 0 };
    });
    this.reset();
  }
  reset() {
    this.time = 0;
    this.cascades.update(0);
    for (const jet of this.sprays) {
      jet.phase = ''; jet.hitActors.clear(); jet.group.visible = true;
      jet.visual.update({ phase: 'off', strength: 0, warningProgress: 0 }, 0);
    }
    for (const log of this.logs) { log.age = log.index * 2; log.cooldown = 0; log.group.visible = false; }
  }
  hit(actor, kind, position) {
    return actor.id === 'player' ? this.onPlayer(kind, position) : this.onRival(actor.id, kind, position);
  }
  update(dt, actors) {
    if (dt <= 0) return;
    this.time += dt; this.cascades.update(this.time);
    for (const jet of this.sprays) {
      const state = iguazuSurgeAt(this.time, jet.delay), { phase } = state;
      if (phase !== jet.phase) {
        if (phase === 'warning') this.onSound('iguazuWarning', jet.group.position);
        if (phase === 'active') { jet.hitActors.clear(); this.onSound('iguazuSpray', jet.group.position); }
        jet.phase = phase;
      }
      jet.visual.update(state, this.time);
      if (state.dangerous) for (const actor of actors) {
        if (!jet.hitActors.has(actor.id) && groundHazardHit(jet, actor, IGUAZU_SURGE.radius, IGUAZU_SURGE.height)) {
          // One contact per wave also prevents a single torrent consuming every shield charge.
          jet.hitActors.add(actor.id); this.hit(actor, 'spray', jet.impactOrigin);
        }
      }
    }
    const period = 7.6, crossing = 4.25;
    for (const log of this.logs) {
      log.cooldown = Math.max(0, log.cooldown - dt);
      const old = log.age; log.age = (old + dt) % period;
      if (log.age < old) this.onSound('iguazuLog', sampleTrack(log.progress).position);
      if (log.age > crossing) { log.group.visible = false; continue; }
      const side = log.index % 2 ? -1 : 1;
      const lane = age => side * (-TRACK_WIDTH / 2 - 5 + (TRACK_WIDTH + 10) * age / crossing);
      const previous = sampleTrack(log.progress, lane(log.age < old ? 0 : old));
      const current = sampleTrack(log.progress, lane(log.age));
      log.previous.copy(previous.position).y = 1.1;
      log.position.copy(current.position).y = 1.1;
      log.group.position.copy(log.position); log.group.rotation.y = current.heading;
      log.body.rotation.x += dt * 2.1; log.group.visible = true;
      if (!log.cooldown) for (const actor of actors) if (flyingHazardHit(log.previous, log.position, actor, 2.7)) {
        if (this.hit(actor, 'log', log.position.clone())) {
          this.onSound('iguazuImpact', log.position); log.cooldown = 1.25; break;
        }
      }
    }
  }
  setQuality(tier) { this.cascades.setQuality(tier); }
  dispose() {
    this.root.removeFromParent(); this.cascades.dispose();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}
