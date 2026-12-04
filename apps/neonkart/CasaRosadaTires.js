import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { flyingHazardHit } from './infernalHazardRules.js';
import { createRollingTireArt, ROLLING_TIRE_RADIUS, ROLLING_TIRE_GROUND } from './CasaRosadaTireArt.js';

export const CASA_ROSADA_TIRE_STATIONS = Object.freeze([
  { progress: .215, side: -1 },
  { progress: .435, side: 1 },
  { progress: .665, side: -1 },
  { progress: .915, side: 1 },
]);
const WARNING_SECONDS = 1.25;
const ROLL_SECONDS = 2.6;

const TIRE_CENTER_Y = ROLLING_TIRE_RADIUS + ROLLING_TIRE_GROUND;

export class CasaRosadaTires {
  constructor(scene, { onPlayer, onRival, onSound }) {
    this.root = new THREE.Group(); this.root.name = 'Casa Rosada / neumaticos rodantes'; scene.add(this.root);
    this.onPlayer = onPlayer; this.onRival = onRival; this.onSound = onSound;
    this.art = createRollingTireArt();
    const markerGeometry = new THREE.RingGeometry(2.2, 2.65, 32).rotateX(-Math.PI / 2);
    const markerMaterial = new THREE.MeshBasicMaterial({ color: 0xffaa49, transparent: true, opacity: .7,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.geometries = [markerGeometry]; this.materials = [markerMaterial];
    this.tires = CASA_ROSADA_TIRE_STATIONS.map((station, index) => {
      const center = sampleTrack(station.progress);
      const body = this.art.createModel(); body.rotation.y = center.heading; body.visible = false; this.root.add(body);
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      marker.position.set(center.position.x, .17, center.position.z); marker.visible = false; this.root.add(marker);
      return { ...station, index, center: center.position.clone(), body, marker,
        phase: 'idle', timer: 0, elapsed: 0, previous: new THREE.Vector3(), current: new THREE.Vector3(), hits: new Set() };
    });
    this.reset();
  }
  reset() {
    this.time = 0;
    for (const tire of this.tires) {
      tire.phase = 'idle'; tire.timer = tire.elapsed = 0; tire.hits.clear();
      tire.body.visible = tire.marker.visible = false;
      tire.body.rotation.z = 0;
    }
  }
  update(dt, actors) {
    if (dt <= 0) return;
    this.time += dt;
    const player = actors.find(actor => actor.id === 'player');
    for (const tire of this.tires) {
      if (tire.phase === 'idle' && player && Math.hypot(player.to.x - tire.center.x, player.to.z - tire.center.z) < 56) {
        tire.phase = 'warning'; tire.timer = WARNING_SECONDS; tire.hits.clear();
        this.onSound('tireWarning', tire.center);
      }
      if (tire.phase === 'warning') {
        tire.marker.visible = true;
        tire.marker.scale.setScalar(1 + Math.sin(this.time * 12) * .12);
        tire.timer -= dt;
        if (tire.timer <= 0) {
          tire.phase = 'rolling'; tire.elapsed = 0; tire.marker.visible = false; tire.body.visible = true;
          const point = sampleTrack(tire.progress, tire.side * (TRACK_WIDTH / 2 + 5)).position;
          tire.previous.set(point.x, TIRE_CENTER_Y, point.z); tire.current.copy(tire.previous); tire.body.position.copy(tire.current);
          this.onSound('tireRoll', tire.center);
        }
      } else if (tire.phase === 'rolling') {
        tire.previous.copy(tire.current);
        tire.elapsed = Math.min(ROLL_SECONDS, tire.elapsed + dt);
        const lane = tire.side * (TRACK_WIDTH / 2 + 5) - tire.side * (TRACK_WIDTH + 10) * tire.elapsed / ROLL_SECONDS;
        const point = sampleTrack(tire.progress, lane).position;
        tire.current.set(point.x, TIRE_CENTER_Y, point.z); tire.body.position.copy(tire.current);
        // Match angular travel to distance so the tread grips the road instead of sliding.
        tire.body.rotation.z -= tire.side * tire.previous.distanceTo(tire.current) / ROLLING_TIRE_RADIUS;
        for (const actor of actors) {
          if (tire.hits.has(actor.id) || (actor.from.y > 1.8 && actor.to.y > 1.8)) continue;
          if (!flyingHazardHit(tire.previous, tire.current, actor, 2.5)) continue;
          const accepted = actor.id === 'player'
            ? this.onPlayer('tire', tire.current.clone())
            : this.onRival(actor.id, 'tire', tire.current.clone());
          if (accepted) { tire.hits.add(actor.id); this.onSound('tireHit', tire.current); }
        }
        if (tire.elapsed >= ROLL_SECONDS) {
          tire.phase = 'cooldown'; tire.timer = 7; tire.body.visible = false;
        }
      } else if (tire.phase === 'cooldown') {
        tire.timer -= dt;
        if (tire.timer <= 0) tire.phase = 'idle';
      }
    }
  }
  dispose() {
    this.root.removeFromParent(); this.art.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
  }
}
