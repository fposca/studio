import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { groundHazardHit, flyingHazardHit } from './infernalHazardRules.js';
import { iciclePhase } from './glacierHazardRules.js';
import { ICE_BRIDGE_STATIONS, ICE_FALL_LANES } from './GlacierTrackScenery.js';
import { GlacierIceFall, GlacierPowder } from './GlacierIceFall.js';
import { createSnowballGeometry } from './glacierVisuals.js';

export class GlacierHazards {
  constructor(scene, effects, { onPlayer, onRival, onSound }) {
    this.root = new THREE.Group(); this.root.name = 'NeonKart / hielo que cae y bolas de nieve'; scene.add(this.root);
    this.effects = effects; this.onPlayer = onPlayer; this.onRival = onRival; this.onSound = onSound;
    this.geometries = []; this.materials = [];
    const geo = g => (this.geometries.push(g), g), mat = m => (this.materials.push(m), m);
    const snow = mat(new THREE.MeshStandardMaterial({ color: 0xe8eff2, roughness: .96, bumpMap: scene.userData.glacierIceMap ?? null, bumpScale: .075 }));
    const warning = mat(new THREE.MeshBasicMaterial({ color: 0x77dfff, transparent: true, opacity: .65, depthWrite: false, side: THREE.DoubleSide }));
    const shatter = mat(new THREE.MeshBasicMaterial({ color: 0xd8eaf1, transparent: true, opacity: .15, depthWrite: false, side: THREE.DoubleSide }));
    const targetGeo = geo(new THREE.RingGeometry(2.75, 3.12, 40));
    const shockGeo = geo(new THREE.RingGeometry(1, 1.2, 40));
    this.icicles = ICE_BRIDGE_STATIONS.map((progress, index) => {
      const point = sampleTrack(progress, ICE_FALL_LANES[index]).position;
      const root = new THREE.Group(); root.position.set(point.x, 0, point.z); this.root.add(root);
      const circle = new THREE.Mesh(targetGeo, warning); circle.rotation.x = -Math.PI / 2; circle.position.y = .04; root.add(circle);
      const shock = new THREE.Mesh(shockGeo, shatter); shock.rotation.x = -Math.PI / 2; shock.position.y = .065; root.add(shock);
      const icefall = new GlacierIceFall(root, scene.userData.glacierIceMap ?? null, index);
      const falling = icefall.body;
      return { root, circle, shock, falling, icefall, x: point.x, z: point.z, progress, index,
        delay: 3.3 + index * 1.85, cycle: -1, impactCycle: -1, hitActors: new Set(), phase: 'waiting' };
    });
    const ballGeo = geo(createSnowballGeometry());
    this.snowballs = [.18, .39, .61, .81].map((progress, index) => {
      const path = sampleTrack(progress), root = new THREE.Group(); this.root.add(root);
      root.add(new THREE.Mesh(ballGeo, snow));
      root.children[0].castShadow = true;
      const powder = new GlacierPowder(this.root, 20);
      return { path, root, index, powder, age: 0, previous: new THREE.Vector3(), position: new THREE.Vector3(), cooldown: 0 };
    });
    this.reset();
  }
  reset() {
    this.time = 0;
    for (const drop of this.icicles) {
      drop.cycle = -1; drop.impactCycle = -1; drop.hitActors.clear(); drop.phase = 'waiting';
      drop.circle.visible = drop.shock.visible = false; drop.icefall.reset();
    }
    for (const ball of this.snowballs) { ball.age = 1 + ball.index * 1.3; ball.cooldown = 0; ball.root.visible = false; ball.root.rotation.set(0, 0, 0); ball.powder.reset(); }
  }
  hit(actor, kind, position) {
    return actor.id === 'player' ? this.onPlayer(kind, position) : this.onRival(actor.id, kind, position);
  }
  update(dt, actors) {
    if (dt <= 0) return;
    this.time += dt;
    for (const drop of this.icicles) {
      const state = iciclePhase(this.time, drop.delay);
      if (state.cycle < 0) continue;
      if (drop.cycle !== state.cycle) { drop.cycle = state.cycle; drop.hitActors.clear(); }
      if (state.phase === 'warning' && drop.phase !== 'warning') this.onSound('icefallWarning', drop.root.position);
      drop.phase = state.phase; drop.icefall.update(state, this.time, dt);
      drop.circle.visible = state.phase === 'warning' || state.phase === 'falling';
      drop.shock.visible = state.phase === 'impact';
      if (drop.circle.visible) drop.circle.scale.setScalar(1 + state.progress * .28 + Math.sin(this.time * 12) * .04);
      if (state.phase === 'impact') {
        drop.shock.scale.setScalar(1 + state.progress * 4.2);
        if (drop.impactCycle !== state.cycle) {
          drop.impactCycle = state.cycle;
          const p = new THREE.Vector3(drop.x, .3, drop.z);
          this.onSound('icefallImpact', p);
        }
        for (const actor of actors) if (!drop.hitActors.has(actor.id) && groundHazardHit(drop, actor, 3.7, .8)) {
          drop.hitActors.add(actor.id); this.hit(actor, 'icicle', new THREE.Vector3(drop.x, .3, drop.z));
        }
      }
    }
    const period = 6.4, crossing = 3.5;
    for (const ball of this.snowballs) {
      ball.powder.update(dt); ball.cooldown = Math.max(0, ball.cooldown - dt);
      const previousAge = ball.age; ball.age = (ball.age + dt) % period;
      if (ball.age < previousAge) this.onSound('snowballRoll', ball.path.position);
      if (ball.age >= crossing) { ball.root.visible = false; continue; }
      const side = ball.index % 2 ? 1 : -1;
      const at = t => new THREE.Vector3(
        ball.path.position.x + ball.path.tangent.z * side * (-TRACK_WIDTH / 2 - 5 + (TRACK_WIDTH + 10) * t),
        1.8,
        ball.path.position.z - ball.path.tangent.x * side * (-TRACK_WIDTH / 2 - 5 + (TRACK_WIDTH + 10) * t));
      // A respawn starts at the edge; it must not sweep across the road in reverse.
      ball.previous.copy(at((ball.age < previousAge ? 0 : previousAge) / crossing));
      ball.position.copy(at(ball.age / crossing)); ball.root.position.copy(ball.position);
      ball.root.rotateOnWorldAxis(ball.path.tangent, -side * dt * (TRACK_WIDTH + 10) / crossing / 1.8); ball.root.visible = true;
      if (!ball.cooldown) for (const actor of actors) if (flyingHazardHit(ball.previous, ball.position, actor, 2.7)) {
        if (this.hit(actor, 'snowball', ball.position.clone())) {
          ball.powder.burst(ball.position); this.onSound('snowballImpact', ball.position);
          ball.cooldown = 1.1; break;
        }
      }
    }
  }
  dispose() {
    for (const drop of this.icicles) drop.icefall.dispose();
    for (const ball of this.snowballs) ball.powder.dispose();
    this.root.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
  }
}
