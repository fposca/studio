import * as THREE from 'three';
import { actorPosition, signatureTargetAlive } from './kartSignatureRules.js';

// Fixed pools: no meshes, materials or textures allocated during combat.
export class KartSignatureVisual {
  constructor(scene) {
    this.root = new THREE.Group(); this.root.name = 'Vehicle signature powers'; scene.add(this.root);
    this.geometries = []; this.materials = []; this.dummy = new THREE.Object3D();
    const geo = g => (this.geometries.push(g), g), mat = m => (this.materials.push(m), m);
    const pool = (g, m, count) => { const mesh = new THREE.InstancedMesh(g, m, count); mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(mesh); return mesh; };
    this.ice = pool(geo(new THREE.OctahedronGeometry(1)), mat(new THREE.MeshStandardMaterial({ color: 0x9defff, emissive: 0x247da5, emissiveIntensity: .65, metalness: .25, roughness: .18, transparent: true, opacity: .72, depthWrite: false })), 192);
    this.fly = pool(geo(new THREE.SphereGeometry(1, 8, 6)), mat(new THREE.MeshStandardMaterial({ color: 0x172519, emissive: 0x375c15, emissiveIntensity: .7, metalness: .65, roughness: .3 })), 96);
    this.wings = pool(geo(new THREE.SphereGeometry(1, 6, 4)), mat(new THREE.MeshBasicMaterial({ color: 0xcaff97, transparent: true, opacity: .62, depthWrite: false, toneMapped: false })), 192);
    this.eyes = pool(geo(new THREE.SphereGeometry(1, 6, 4)), mat(new THREE.MeshBasicMaterial({ color: 0xff7545, toneMapped: false })), 192);
    this.nitro = new THREE.Group(); this.root.add(this.nitro);
    const exhaust = geo(new THREE.ConeGeometry(.28, 1, 12, 1, true));
    const outer = mat(new THREE.MeshBasicMaterial({ color: 0x198fff, transparent: true, opacity: .65, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    const inner = mat(new THREE.MeshBasicMaterial({ color: 0xcdffff, transparent: true, opacity: .94, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    for (const side of [-1, 1]) for (let layer = 0; layer < 2; layer++) {
      const jet = new THREE.Mesh(exhaust, layer ? inner : outer); jet.rotation.x = Math.PI / 2;
      jet.position.set(side * .85, .55, layer ? 2.4 : 2.7); jet.scale.set(layer ? .5 : 1, layer ? 1.4 : 2.2, layer ? .5 : 1);
      this.nitro.add(jet);
    }
    this.charge = new THREE.Mesh(geo(new THREE.TorusGeometry(1.55, .035, 6, 56)), mat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    this.charge.rotation.x = Math.PI / 2; this.root.add(this.charge); this.reset();
  }
  put(pool, index, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    if (index >= pool.instanceMatrix.count) return index;
    this.dummy.position.set(x, y, z); this.dummy.scale.set(sx, sy, sz); this.dummy.rotation.set(rx, ry, rz); this.dummy.updateMatrix(); pool.setMatrixAt(index, this.dummy.matrix); return index + 1;
  }
  update(now, { position, heading, scale = 1, charge = 0, config, inVehicle }, state) {
    let iceCount = 0, flies = 0, wings = 0, eyes = 0;
    this.charge.visible = inVehicle && charge > 0 && config.id !== 'orb';
    if (this.charge.visible) { this.charge.position.copy(position); this.charge.position.y += .15 + charge * .7; this.charge.material.color.set(config.color); this.charge.material.opacity = .45 + charge * .5; this.charge.scale.setScalar(scale * (1 + Math.sin(now * 22) * .03)); }
    this.nitro.visible = inVehicle && now < state.nitroUntil;
    if (this.nitro.visible) { this.nitro.position.copy(position); this.nitro.rotation.y = heading; this.nitro.scale.set(scale, scale, scale * (1 + Math.sin(now * 64) * .11)); }
    if (state.wave && now - state.wave.start < .65) {
      const w = state.wave, age = now - w.start, reach = Math.min(24, age * 45), fade = Math.max(.05, 1 - age / .65);
      for (let i = 0; i < 64; i++) {
        const angle = w.heading + Math.sin(i * 7.13) * .84, d = reach * (.72 + (i % 7) / 25), size = (.11 + (i % 4) * .035) * fade;
        iceCount = this.put(this.ice, iceCount, w.origin.x - Math.sin(angle) * d, w.origin.y + .6 + (i % 5) * .35, w.origin.z - Math.cos(angle) * d, size, size * 2.8, size, age * 9, angle, i);
      }
    }
    for (const [actor, until] of state.frozen) {
      if (now >= until || !signatureTargetAlive(actor)) continue;
      const p = actorPosition(actor), large = actor.driver || ['police', 'fbiCar', 'armyTank', 'vendeajo', 'whiteShark'].includes(actor.kind), r = large ? 1.7 : .8;
      const size = Math.min(1, (until - now) * 4);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4, height = (large ? 1.3 : 1.05) + Math.sin(i * 11) * .25;
        iceCount = this.put(this.ice, iceCount, p.x + Math.sin(angle) * r, p.y + height * .65, p.z + Math.cos(angle) * r, .29 * size, height * size, .32 * size, .15 * Math.cos(angle), angle, .16 * Math.sin(angle));
      }
    }
    if (state.swarm) {
      const s = state.swarm, age = now - s.start, travel = Math.min(1, age / .6), fade = Math.min(1, (4 - age) * 3);
      if (age < 4) for (let t = 0; t < s.targets.length; t++) {
        const actor = s.targets[t], target = actorPosition(actor) || s.origin;
        for (let i = 0; i < 28; i++) {
          const phase = i * 2.4 + t * 5, angle = now * (7 + i % 4) + phase, radius = .65 + (i % 5) * .2;
          const x = THREE.MathUtils.lerp(s.origin.x, target.x, travel) + Math.sin(angle) * radius;
          const y = THREE.MathUtils.lerp(s.origin.y + 1, Math.max(.1, target.y) + 1.2, travel) + Math.sin(angle * 1.3 + phase) * .75;
          const z = THREE.MathUtils.lerp(s.origin.z, target.z, travel) + Math.cos(angle) * radius;
          const size = .085 * Math.max(0, fade);
          flies = this.put(this.fly, flies, x, y, z, size, size * .8, size * 1.6, 0, -angle, 0);
          for (const side of [-1, 1]) {
            const flap = Math.sin(now * 100 + phase) * .85;
            wings = this.put(this.wings, wings, x + Math.cos(angle) * side * .12, y + .055, z + Math.sin(angle) * side * .12, size * 1.7, size * .1, size * .9, 0, -angle, flap * side);
            eyes = this.put(this.eyes, eyes, x - Math.sin(angle) * .1 + Math.cos(angle) * side * .045, y + .03, z + Math.cos(angle) * .1 + Math.sin(angle) * side * .045, size * .38, size * .38, size * .38);
          }
        }
      }
    }
    for (const [pool, count] of [[this.ice, iceCount], [this.fly, flies], [this.wings, wings], [this.eyes, eyes]]) { pool.count = count; if (count) pool.instanceMatrix.needsUpdate = true; }
  }
  reset() { this.nitro.visible = this.charge.visible = false; for (const pool of [this.ice, this.fly, this.wings, this.eyes]) pool.count = 0; }
  dispose() { this.root.removeFromParent(); this.geometries.forEach(g => g.dispose()); this.materials.forEach(m => m.dispose()); }
}
