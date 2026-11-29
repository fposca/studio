import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { groundHazardHit, flyingHazardHit } from './infernalHazardRules.js';
import { iciclePhase } from './glacierHazardRules.js';
import { ICE_BRIDGE_STATIONS } from './GlacierTrackScenery.js';

export class GlacierHazards {
  constructor(scene, effects, { onPlayer, onRival, onSound }) {
    this.root = new THREE.Group(); this.root.name = 'NeonKart / hielo que cae y bolas de nieve'; scene.add(this.root);
    this.effects = effects; this.onPlayer = onPlayer; this.onRival = onRival; this.onSound = onSound;
    this.geometries = []; this.materials = [];
    const geo = g => (this.geometries.push(g), g), mat = m => (this.materials.push(m), m);
    const ice = mat(new THREE.MeshStandardMaterial({ color: 0xa7eeff, metalness: .15, roughness: .29, transparent: true, opacity: .92, flatShading: true }));
    const core = mat(new THREE.MeshBasicMaterial({ color: 0x3bbbe9, toneMapped: false }));
    const snow = mat(new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: .88, flatShading: true }));
    const snowShade = mat(new THREE.MeshStandardMaterial({ color: 0x93c9dd, roughness: .85, flatShading: true }));
    const warning = mat(new THREE.MeshBasicMaterial({ color: 0x77dfff, transparent: true, opacity: .65, depthWrite: false, side: THREE.DoubleSide }));
    const shatter = mat(new THREE.MeshBasicMaterial({ color: 0xe0ffff, transparent: true, opacity: .7, depthWrite: false, side: THREE.DoubleSide }));
    const icicleGeo = geo(new THREE.ConeGeometry(1.25, 5.7, 9, 2));
    const coreGeo = geo(new THREE.ConeGeometry(.46, 5.85, 7));
    const targetGeo = geo(new THREE.RingGeometry(2.75, 3.12, 40));
    const shockGeo = geo(new THREE.RingGeometry(1, 1.2, 40));
    this.icicles = ICE_BRIDGE_STATIONS.map((progress, index) => {
      const point = sampleTrack(progress, [-5, 0, 5, -4, 4][index]).position;
      const root = new THREE.Group(); root.position.set(point.x, 0, point.z); this.root.add(root);
      const circle = new THREE.Mesh(targetGeo, warning); circle.rotation.x = -Math.PI / 2; circle.position.y = .04; root.add(circle);
      const shock = new THREE.Mesh(shockGeo, shatter); shock.rotation.x = -Math.PI / 2; shock.position.y = .065; root.add(shock);
      const falling = new THREE.Group(); root.add(falling);
      const outer = new THREE.Mesh(icicleGeo, ice); outer.rotation.z = Math.PI; falling.add(outer);
      const inner = new THREE.Mesh(coreGeo, core); inner.rotation.z = Math.PI; falling.add(inner);
      return { root, circle, shock, falling, x: point.x, z: point.z, progress, index,
        delay: 3.3 + index * 1.85, cycle: -1, impactCycle: -1, hitActors: new Set(), phase: 'waiting' };
    });
    const ballGeo = geo(new THREE.IcosahedronGeometry(1.8, 2));
    const patchGeo = geo(new THREE.IcosahedronGeometry(.55, 1));
    this.snowballs = [.18, .39, .61, .81].map((progress, index) => {
      const path = sampleTrack(progress), root = new THREE.Group(); this.root.add(root);
      root.add(new THREE.Mesh(ballGeo, snow));
      for (let i = 0; i < 5; i++) {
        const patch = new THREE.Mesh(patchGeo, snowShade);
        patch.position.set(Math.sin(i * 2.4) * 1.45, Math.cos(i * 1.6) * 1.22, Math.cos(i * 2.4) * 1.3);
        patch.scale.set(.6, .3, .65); root.add(patch);
      }
      return { path, root, index, age: 0, previous: new THREE.Vector3(), position: new THREE.Vector3(), cooldown: 0 };
    });
    this.light = new THREE.PointLight(0x9befff, 0, 27, 2); scene.add(this.light);
    this.reset();
  }
  reset() {
    this.time = 0; this.light.intensity = 0;
    for (const drop of this.icicles) {
      drop.cycle = -1; drop.impactCycle = -1; drop.hitActors.clear(); drop.phase = 'waiting';
      drop.circle.visible = drop.shock.visible = drop.falling.visible = false;
    }
    for (const ball of this.snowballs) { ball.age = 1 + ball.index * 1.3; ball.cooldown = 0; ball.root.visible = false; }
  }
  hit(actor, kind, position) {
    return actor.id === 'player' ? this.onPlayer(kind, position) : this.onRival(actor.id, kind, position);
  }
  update(dt, actors) {
    if (dt <= 0) return;
    this.time += dt;
    const player = actors.find(actor => actor.id === 'player');
    let nearest = null, nearestDistance = 27 * 27;
    for (const drop of this.icicles) {
      const state = iciclePhase(this.time, drop.delay);
      if (state.cycle < 0) continue;
      if (drop.cycle !== state.cycle) { drop.cycle = state.cycle; drop.hitActors.clear(); }
      if (state.phase === 'warning' && drop.phase !== 'warning') this.onSound('icefallWarning', drop.root.position);
      drop.phase = state.phase;
      drop.circle.visible = state.phase === 'warning' || state.phase === 'falling';
      drop.falling.visible = state.phase === 'falling';
      drop.shock.visible = state.phase === 'impact';
      if (drop.circle.visible) drop.circle.scale.setScalar(1 + state.progress * .28 + Math.sin(this.time * 12) * .04);
      if (drop.falling.visible) {
        drop.falling.position.y = 2.9 + 15.3 * Math.pow(1 - state.progress, 1.35);
        drop.falling.rotation.y += dt * 2.5;
      }
      if (state.phase === 'impact') {
        drop.shock.scale.setScalar(1 + state.progress * 4.2);
        if (drop.impactCycle !== state.cycle) {
          drop.impactCycle = state.cycle;
          const p = new THREE.Vector3(drop.x, .3, drop.z);
          this.effects?.impact?.(p, 'water'); this.onSound('icefallImpact', p);
        }
        for (const actor of actors) if (!drop.hitActors.has(actor.id) && groundHazardHit(drop, actor, 3.7, .8)) {
          drop.hitActors.add(actor.id); this.hit(actor, 'icicle', new THREE.Vector3(drop.x, .3, drop.z));
        }
      }
      if (player && (state.phase === 'falling' || state.phase === 'impact')) {
        const d = (player.to.x - drop.x) ** 2 + (player.to.z - drop.z) ** 2;
        if (d < nearestDistance) { nearest = drop.root.position; nearestDistance = d; }
      }
    }
    const period = 6.4, crossing = 3.5;
    for (const ball of this.snowballs) {
      ball.cooldown = Math.max(0, ball.cooldown - dt);
      const previousAge = ball.age; ball.age = (ball.age + dt) % period;
      if (ball.age < previousAge) this.onSound('snowballRoll', ball.path.position);
      if (ball.age >= crossing) { ball.root.visible = false; continue; }
      const side = ball.index % 2 ? 1 : -1;
      const at = t => new THREE.Vector3(
        ball.path.position.x + ball.path.tangent.z * side * (-TRACK_WIDTH / 2 - 5 + (TRACK_WIDTH + 10) * t),
        1.8,
        ball.path.position.z - ball.path.tangent.x * side * (-TRACK_WIDTH / 2 - 5 + (TRACK_WIDTH + 10) * t));
      ball.previous.copy(at(Math.max(0, previousAge) / crossing));
      ball.position.copy(at(ball.age / crossing)); ball.root.position.copy(ball.position);
      ball.root.rotation.x += dt * 5.5; ball.root.rotation.z += dt * 2.1; ball.root.visible = true;
      if (!ball.cooldown) for (const actor of actors) if (flyingHazardHit(ball.previous, ball.position, actor, 2.7)) {
        if (this.hit(actor, 'snowball', ball.position.clone())) {
          this.effects?.impact?.(ball.position, 'water'); this.onSound('snowballImpact', ball.position);
          ball.cooldown = 1.1; break;
        }
      }
      if (player) {
        const d = ball.position.distanceToSquared(player.to);
        if (d < nearestDistance) { nearest = ball.position; nearestDistance = d; }
      }
    }
    this.light.intensity = nearest ? 24 : 0;
    if (nearest) this.light.position.copy(nearest);
  }
  dispose() {
    this.light.removeFromParent(); this.root.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
  }
}
