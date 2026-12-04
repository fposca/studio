import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { moveInArena, projectileHits } from './NeonBloomRules.js';
import { cityDetourTarget } from './NeonBloomLayout.js';

// A NeonKart enemy brought into the Obelisk encounter. Three complete standard
// shotgun blasts (7 pellets x 1.3 damage) defeat its 25 health points.
export const CITY_KART_HEALTH = 25;
export const CITY_KART_URL = new URL('../neonkart/models/web/neonkart-enemy-zombie.glb', import.meta.url).href;

export class NeonBloomCityKart {
  constructor(scene, source, callbacks = {}) {
    this.scene = scene; this.callbacks = callbacks;
    this.root = new THREE.Group(); this.root.name = 'Zombie kart / Obelisco';
    this.body = new THREE.Group(); this.root.add(this.body);
    const model = cloneSkeleton(source.scene);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    if (size.y < .001) throw Error('Kart enemigo sin modelo');
    const scale = Math.min(2.15 / size.y, 3.45 / Math.max(size.x, size.z));
    model.scale.setScalar(scale);
    model.position.set(-(box.min.x + box.max.x) * .5 * scale, -box.min.y * scale,
      -(box.min.z + box.max.z) * .5 * scale);
    model.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
    this.body.add(model);
    this.visualHeight = size.y * scale;
    this.radius = 1.7;
    this.maxHp = CITY_KART_HEALTH;
    this.clear();
  }
  clear() {
    this.root.removeFromParent();
    this.root.visible = false;
    this.hp = 0; this.wave = -1; this.age = 0;
    this.cooldown = 0; this.hitCooldown = 0; this.flight = null;
    this.root.rotation.set(0, 0, 0); this.body.rotation.set(0, 0, 0);
    this.body.position.set(0, 0, 0);
  }
  spawn(wave, x = 21, z = 4) {
    this.clear();
    this.hp = this.maxHp; this.wave = wave; this.root.visible = true;
    this.root.position.set(x, 0, z);
    this.scene.add(this.root);
  }
  get alive() { return this.hp > 0; }
  projectileHit(projectile) {
    return this.alive && !projectile.hit.has(this) && projectileHits({
      x: this.root.position.x, z: this.root.position.z,
      radius: this.radius, minY: 0, maxY: this.visualHeight
    }, projectile);
  }
  hit(damage, dx = 0, dz = 1) {
    if (!this.alive || damage <= 0) return false;
    this.hp = Math.max(0, this.hp - damage);
    if (!this.alive) {
      this.flight = { age: 0, origin: this.root.position.clone(), dx, dz };
      this.cooldown = 0;
      this.callbacks.onDefeat?.(this.root.position.clone(), dx, dz);
    } else {
      this.hitCooldown = .12;
      this.callbacks.onHit?.(this.root.position.clone(), dx, dz);
    }
    return true;
  }
  update(dt, hero, active, arenaOptions) {
    if (!this.root.visible) return;
    this.age += dt;
    if (this.flight) {
      const flight = this.flight; flight.age += dt;
      const t = flight.age;
      this.root.position.set(flight.origin.x + flight.dx * t * 5,
        Math.max(0, 6.8 * t - 5.8 * t * t), flight.origin.z + flight.dz * t * 5);
      this.body.rotation.set(t * 5, t * 2.7, t * 4);
      if (t > 1.8) { this.root.visible = false; this.root.removeFromParent(); }
      return;
    }
    if (!active || !this.alive) return;
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    const p = this.root.position;
    const target = cityDetourTarget(p, hero);
    const dx = target.x - p.x, dz = target.z - p.z;
    const distance = Math.hypot(dx, dz) || .01;
    const contactDistance = Math.hypot(hero.x - p.x, hero.z - p.z);
    const tx = dx / distance, tz = dz / distance;
    this.root.rotation.y = Math.atan2(-dx, -dz);
    if (contactDistance > 2.5) {
      const speed = contactDistance > 9 ? 6 : 3.7;
      const next = moveInArena(p, { x: p.x + tx * speed * dt, z: p.z + tz * speed * dt }, arenaOptions);
      p.x = next.x; p.z = next.z;
    } else if (this.cooldown === 0) {
      this.cooldown = 2.4;
      this.callbacks.onAttack?.(p.clone());
    }
    this.body.rotation.z = Math.sin(this.age * 7) * .012;
  }
  dispose() { this.clear(); }
}