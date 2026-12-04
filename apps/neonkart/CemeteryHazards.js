import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { groundHazardHit, flyingHazardHit } from './infernalHazardRules.js';

// Ghosts sweep across the road; grave hands emerge after their warning ring.
// Both have a visible safe interval and can be avoided by changing lane or jumping.
export class CemeteryHazards {
  static modelUrl = new URL('./models/web/fantasma-cementerio.glb', import.meta.url).href;
  constructor(scene, effects, { onPlayer, onRival, onSound }) {
    this.root = new THREE.Group(); this.root.name = 'NeonKart / peligros del cementerio'; scene.add(this.root);
    this.effects = effects; this.onPlayer = onPlayer; this.onRival = onRival; this.onSound = onSound;
    this.geometries = []; this.materials = []; this.textures = new Set();
    const geo = g => (this.geometries.push(g), g), mat = m => (this.materials.push(m), m);
    const hand = mat(new THREE.MeshStandardMaterial({ color: 0x4c654f, roughness: 1 }));
    const marker = mat(new THREE.MeshBasicMaterial({ color: 0xa5f2ce, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }));
    const warning = mat(new THREE.MeshBasicMaterial({ color: 0xc7a2fb, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide }));
    const ringGeo = geo(new THREE.RingGeometry(2.55, 2.9, 32));
    const fingerGeo = geo(new THREE.CylinderGeometry(.08, .17, 1.5, 6));
    this.ghosts = [.115, .32, .43, .54, .735, .91].map((progress, index) => {
      const path = sampleTrack(progress), root = new THREE.Group(); this.root.add(root);
      const ground = new THREE.Mesh(ringGeo, marker); ground.rotation.x = -Math.PI / 2; ground.position.y = -1.8; root.add(ground);
      return { path, root, ground, index, previous: new THREE.Vector3(), position: new THREE.Vector3(), cooldown: 0, visual: null, animationElapsed: 0 };
    });
    this.hands = [.21, .415, .625, .825].map((progress, index) => {
      const point = sampleTrack(progress, index % 2 ? 4.5 : -4.5).position;
      const root = new THREE.Group(); root.position.set(point.x, 0, point.z); this.root.add(root);
      const ring = new THREE.Mesh(ringGeo, warning); ring.rotation.x = -Math.PI / 2; ring.position.y = .035; root.add(ring);
      const fingers = new THREE.Group(); root.add(fingers);
      for (let i = 0; i < 5; i++) {
        const f = new THREE.Mesh(fingerGeo, hand); f.position.set(Math.cos(i * 1.25) * .6, .32, Math.sin(i * 1.25) * .6);
        f.rotation.z = (i - 2) * .17; fingers.add(f);
      }
      return { root, ring, fingers, x: point.x, z: point.z, index, cooldown: 0, active: false };
    });
    this.light = new THREE.PointLight(0x9ee9c9, 0, 23, 2); scene.add(this.light);
    this.reset();
  }
  attachGhost(source, attachModel) {
    if (this.ghosts.some(ghost => ghost.visual)) return;
    const materials = new Map(), geometries = new Set();
    for (const ghost of this.ghosts) {
      const visual = attachModel(ghost.root, source, 3.6, 3.8, Math.PI);
      visual.orientation.position.y = -visual.height / 2;
      visual.model.traverse(object => {
        if (!object.isMesh) return;
        object.castShadow = false; object.receiveShadow = false; object.frustumCulled = false;
        geometries.add(object.geometry);
        const tint = original => {
          if (!materials.has(original)) {
            const material = original.clone();
            // Keep the authored texture legible, with a restrained spectral tint.
            material.transparent = true; material.opacity = .9; material.depthWrite = false;
            material.emissive?.setHex(0x17392e); material.emissiveIntensity = .3;
            materials.set(original, material);
            for (const value of Object.values(material)) if (value?.isTexture) this.textures.add(value);
          }
          return materials.get(original);
        };
        object.material = Array.isArray(object.material) ? object.material.map(tint) : tint(object.material);
      });
      ghost.visual = visual; visual.mixer?.setTime(ghost.index * .37);
    }
    this.geometries.push(...geometries);
    this.materials.push(...materials.keys(), ...materials.values());
  }
  reset() {
    this.time = 0; this.light.intensity = 0;
    for (const hazard of [...this.ghosts, ...this.hands]) hazard.cooldown = 0;
    for (const ghost of this.ghosts) {
      ghost.root.visible = false; ghost.animationElapsed = 0;
      ghost.visual?.mixer?.setTime(ghost.index * .37);
    }
    for (const hand of this.hands) { hand.fingers.visible = false; hand.ring.visible = true; hand.active = false; }
  }
  hit(actor, kind, position) {
    return actor.id === 'player' ? this.onPlayer(kind, position) : this.onRival(actor.id, kind, position);
  }
  update(dt, actors) {
    if (dt <= 0) return;
    this.time += dt;
    let nearest = null, nearestDistance = 24 * 24;
    const player = actors.find(a => a.id === 'player');
    for (const apparition of this.ghosts) {
      apparition.cooldown = Math.max(0, apparition.cooldown - dt);
      const phase = (this.time + apparition.index * 1.07) % 6.4;
      if (!apparition.visual || phase >= 3) { apparition.root.visible = false; continue; }
      const side = apparition.index % 2 ? 1 : -1;
      const at = t => new THREE.Vector3(
        apparition.path.position.x + apparition.path.tangent.z * side * (-TRACK_WIDTH / 2 - 4 + (TRACK_WIDTH + 8) * t),
        1.75 + Math.sin(this.time * 5 + apparition.index) * .18,
        apparition.path.position.z - apparition.path.tangent.x * side * (-TRACK_WIDTH / 2 - 4 + (TRACK_WIDTH + 8) * t));
      apparition.previous.copy(at(Math.max(0, phase - dt) / 3));
      apparition.position.copy(at(phase / 3)); apparition.root.position.copy(apparition.position);
      apparition.root.visible = true; apparition.ground.rotation.z += dt * .8;
      apparition.ground.position.y = .035 - apparition.position.y;
      apparition.root.rotation.y = Math.atan2(apparition.path.tangent.x, apparition.path.tangent.z) + Math.sin(this.time * 1.2 + apparition.index) * .15;
      apparition.animationElapsed += dt;
      if (!player || apparition.position.distanceToSquared(player.to) < 10000 || apparition.animationElapsed >= .16) {
        apparition.visual.mixer?.setTime(phase + apparition.index * .37); apparition.animationElapsed = 0;
      }
      if (!apparition.cooldown) for (const actor of actors) if (flyingHazardHit(apparition.previous, apparition.position, actor, 2.4)) {
        if (this.hit(actor, 'ghost', apparition.position.clone())) {
          this.effects?.impact?.(apparition.position, 'water'); this.onSound('spaceCharge', apparition.position);
          apparition.cooldown = .85; break;
        }
      }
      if (player) { const d = apparition.position.distanceToSquared(player.to); if (d < nearestDistance) { nearest = apparition; nearestDistance = d; } }
    }
    for (const grasp of this.hands) {
      grasp.cooldown = Math.max(0, grasp.cooldown - dt);
      const phase = (this.time + grasp.index * 2.2) % 5.8;
      const active = phase >= 1.2 && phase < 2.6;
      if (active && !grasp.active) this.onSound('spaceCharge', grasp.root.position);
      grasp.active = active; grasp.fingers.visible = active; grasp.ring.visible = phase < 2.6;
      grasp.fingers.position.y = active ? Math.min(.65, (phase - 1.2) * 2) : -.5;
      grasp.ring.scale.setScalar(phase < 1.2 ? 1 + phase * .12 : 1 + Math.sin(this.time * 8) * .08);
      if (active && !grasp.cooldown) for (const actor of actors) if (groundHazardHit(grasp, actor, 2.7, .8)) {
        if (this.hit(actor, 'grasp', new THREE.Vector3(grasp.x, .2, grasp.z))) {
          this.effects?.impact?.(grasp.root.position, 'water'); this.onSound('spaceImpact', grasp.root.position);
          grasp.cooldown = 1; break;
        }
      }
    }
    this.light.intensity = nearest ? 26 : 0;
    if (nearest) this.light.position.copy(nearest.position);
  }
  dispose() {
    for (const ghost of this.ghosts) {
      const visual = ghost.visual;
      visual?.mixer?.stopAllAction(); if (visual?.mixer) visual.mixer.uncacheRoot(visual.model);
      visual?.model.traverse(object => { if (object.isSkinnedMesh) object.skeleton.dispose(); });
    }
    this.textures.forEach(texture => texture.dispose());
    this.light.removeFromParent(); this.root.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
  }
}
