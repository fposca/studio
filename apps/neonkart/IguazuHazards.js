import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { groundHazardHit, flyingHazardHit } from './infernalHazardRules.js';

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
    const water = mat(new THREE.MeshPhysicalMaterial({ color: 0xc4f8ed, transparent: true, opacity: .7,
      roughness: .22, metalness: .05, clearcoat: .7, depthWrite: false, side: THREE.DoubleSide }));
    const spray = mat(new THREE.MeshBasicMaterial({ color: 0xedfff6, transparent: true, opacity: .4,
      depthWrite: false, side: THREE.DoubleSide }));
    const warning = mat(new THREE.MeshBasicMaterial({ color: 0x75e8d4, transparent: true, opacity: .65,
      depthWrite: false, side: THREE.DoubleSide }));
    const bark = mat(new THREE.MeshStandardMaterial({ color: 0x54432e, roughness: 1, flatShading: true }));
    const heartwood = mat(new THREE.MeshStandardMaterial({ color: 0xb49b71, roughness: 1 }));
    const ringGeo = geo(new THREE.RingGeometry(2.5, 3.1, 32));
    const coneGeo = geo(new THREE.CylinderGeometry(.38, 2.35, 4.6, 12, 1, true));
    const foamGeo = geo(new THREE.IcosahedronGeometry(.55, 0));
    this.sprays = SPRAY_STATIONS.map((station, index) => {
      const point = sampleTrack(station.progress, station.lane).position;
      const group = new THREE.Group(); group.position.set(point.x, 0, point.z); this.root.add(group);
      const warningRing = new THREE.Mesh(ringGeo, warning); warningRing.rotation.x = -Math.PI / 2;
      warningRing.position.y = .08; group.add(warningRing);
      const jet = new THREE.Mesh(coneGeo, water); jet.position.y = 2.1; group.add(jet);
      const droplets = Array.from({ length: 7 }, (_, i) => {
        const d = new THREE.Mesh(foamGeo, spray); group.add(d); return d;
      });
      return { ...station, x: point.x, z: point.z, group, warningRing, jet, droplets, index,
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
    for (const jet of this.sprays) { jet.phase = ''; jet.hitActors.clear(); jet.group.visible = false; }
    for (const log of this.logs) { log.age = log.index * 2; log.cooldown = 0; log.group.visible = false; }
  }
  hit(actor, kind, position) {
    return actor.id === 'player' ? this.onPlayer(kind, position) : this.onRival(actor.id, kind, position);
  }
  update(dt, actors) {
    if (dt <= 0) return;
    this.time += dt;
    for (const jet of this.sprays) {
      const cycle = (this.time + jet.delay) % 5.2;
      const phase = cycle < .9 ? 'warning' : cycle < 2.1 ? 'active' : 'off';
      if (phase !== jet.phase) {
        if (phase === 'warning') this.onSound('iguazuWarning', jet.group.position);
        if (phase === 'active') { jet.hitActors.clear(); this.onSound('iguazuSpray', jet.group.position); }
        jet.phase = phase;
      }
      jet.group.visible = phase !== 'off';
      jet.warningRing.visible = phase === 'warning'; jet.jet.visible = phase === 'active';
      jet.droplets.forEach((d, i) => {
        d.visible = phase === 'active';
        const a = i * 2.399963 + this.time * 3.2;
        d.position.set(Math.cos(a) * (1.3 + i % 3 * .42), 2.7 + Math.sin(this.time * 7 + i) * .8, Math.sin(a) * (1.3 + i % 3 * .42));
      });
      if (phase === 'active') for (const actor of actors) {
        if (!jet.hitActors.has(actor.id) && groundHazardHit(jet, actor, 3.1, 1.2)) {
          jet.hitActors.add(actor.id); this.hit(actor, 'spray', new THREE.Vector3(jet.x, 0, jet.z));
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
  dispose() {
    this.root.removeFromParent();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}
