import * as THREE from 'three';
import { segmentSphereHit } from './kartItemRules.js';
import { bombFlight } from './kartCrowdRules.js';

export class KartThrownStones {
  constructor(scene, { onHit, onSound }) {
    this.onHit = onHit; this.onSound = onSound;
    this.root = new THREE.Group(); this.root.name = 'Enemigos / piedras'; scene.add(this.root);
    this.stones = []; this.charges = new Map(); this.chips = [];
    this.geometry = new THREE.IcosahedronGeometry(.34, 1);
    const positions = this.geometry.attributes.position, colors = [];
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      const noise = Math.sin(x * 27 + y * 43 + z * 17);
      const scale = 1 + noise * .15;
      positions.setXYZ(i, x * scale * 1.16, y * scale * .82, z * scale);
      const shade = .52 + noise * .15;
      colors.push(shade, shade * .92, shade * .8);
    }
    this.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    this.geometry.computeVertexNormals();
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94, metalness: .02 });
    this.previous = new THREE.Vector3(); this.next = new THREE.Vector3();
  }
  launchPosition(actor, target) {
    actor.holder.updateMatrixWorld(true);
    const point = actor.holder.position.clone(), direction = target.clone().sub(point);
    direction.y = 0; direction.normalize();
    if (actor.throwHand) actor.throwHand.getWorldPosition(point);
    else point.y += 1.55;
    return point.addScaledVector(direction, .28);
  }
  charge(actor, target) {
    let mesh = this.charges.get(actor);
    if (!mesh) { mesh = new THREE.Mesh(this.geometry, this.material); this.root.add(mesh); this.charges.set(actor, mesh); }
    mesh.position.copy(this.launchPosition(actor, target));
    mesh.scale.setScalar(.65 + Math.min(1, actor.attack.elapsed / .95) * .35);
  }
  cancelCharge(actor) {
    const mesh = this.charges.get(actor);
    if (mesh) { mesh.removeFromParent(); this.charges.delete(actor); }
  }
  launch(actor, player, heading, speed) {
    this.cancelCharge(actor);
    if (this.stones.length >= 6) return false;
    const start = this.launchPosition(actor, player), target = player.clone();
    target.y = .25;
    target.x -= Math.sin(heading) * Math.max(0, speed) * .22;
    target.z -= Math.cos(heading) * Math.max(0, speed) * .22;
    const mesh = new THREE.Mesh(this.geometry, this.material); mesh.position.copy(start); this.root.add(mesh);
    this.stones.push({ mesh, start, age: 0, flight: bombFlight(start, target) });
    this.onSound('stoneThrow', start); return true;
  }
  impact(stone, direct) {
    const point = stone.mesh.position;
    this.onSound('stoneImpact', point);
    if (direct) this.onHit(point);
    // All fragments share one geometry/material; bound their count and lifetime.
    for (let i = 0; i < 8 && this.chips.length < 48; i++) {
      const mesh = new THREE.Mesh(this.geometry, this.material);
      mesh.scale.setScalar(.12 + (i % 3) * .06); mesh.position.copy(point);
      this.root.add(mesh);
      const angle = i * 2.4;
      this.chips.push({ mesh, life: .55, velocity: new THREE.Vector3(Math.cos(angle) * 2.4, 1.5 + i * .13, Math.sin(angle) * 2.4) });
    }
    stone.mesh.removeFromParent();
  }
  update(dt, playerFrom, playerTo) {
    if (dt <= 0) return;
    for (let i = this.stones.length - 1; i >= 0; i--) {
      const stone = this.stones[i], f = stone.flight;
      this.previous.copy(stone.mesh.position);
      stone.age = Math.min(f.duration, stone.age + dt);
      const t = stone.age;
      this.next.set(stone.start.x + f.vx * t, stone.start.y + f.vy * t - 6 * t * t, stone.start.z + f.vz * t);
      const from = { x: this.previous.x - playerFrom.x, y: this.previous.y - playerFrom.y - .95, z: this.previous.z - playerFrom.z };
      const to = { x: this.next.x - playerTo.x, y: this.next.y - playerTo.y - .95, z: this.next.z - playerTo.z };
      const hit = segmentSphereHit(from, to, { x: 0, y: 0, z: 0 }, 1.15);
      stone.mesh.position.copy(this.previous).lerp(this.next, hit ?? 1);
      stone.mesh.rotation.x += dt * 9; stone.mesh.rotation.z += dt * 5;
      if (hit !== null || stone.age >= f.duration) { this.impact(stone, hit !== null); this.stones.splice(i, 1); }
    }
    for (let i = this.chips.length - 1; i >= 0; i--) {
      const chip = this.chips[i]; chip.life -= dt; chip.velocity.y -= dt * 10;
      chip.mesh.position.addScaledVector(chip.velocity, dt); chip.mesh.position.y = Math.max(.06, chip.mesh.position.y);
      chip.mesh.rotation.x += dt * 8;
      if (chip.life <= 0) { chip.mesh.removeFromParent(); this.chips.splice(i, 1); }
    }
  }
  reset() {
    for (const stone of this.stones) stone.mesh.removeFromParent();
    for (const chip of this.chips) chip.mesh.removeFromParent();
    for (const actor of [...this.charges.keys()]) this.cancelCharge(actor);
    this.stones = []; this.chips = [];
  }
  dispose() { this.reset(); this.geometry.dispose(); this.material.dispose(); this.root.removeFromParent(); }
}
