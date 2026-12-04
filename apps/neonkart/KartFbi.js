import { signatureMotion } from './kartSignatureRules.js';
import * as THREE from 'three';
import { nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH, canDrive } from './track.js';
import { segmentSphereHit } from './kartItemRules.js';
import { forwardTrackGap } from './kartThreatRules.js';
import { FBI_BULLET_SPEED, FBI_FIRE_SECONDS, FBI_MAX_HEALTH, newFbiState, recordFbiRam, activateFbi, damageFbi, fbiShotMarkers, fbiAim } from './kartFbiRules.js';

const UP = new THREE.Vector3(0, 0, -1);
const clamp = THREE.MathUtils.clamp;
export class KartFbi {
  static walkUrl = new URL('./models/web/fbi-camina.glb', import.meta.url).href;
  static fireUrl = new URL('./models/web/fbi-dispara.anim.glb', import.meta.url).href;

  constructor(scene, items, callbacks = {}) {
    Object.assign(this, callbacks); this.items = items;
    this.root = new THREE.Group(); this.root.name = 'FBI / agente de intercepción'; scene.add(this.root);
    this.actor = { kind: 'fbi', holder: this.root, loaded: false, gone: true, mode: 'walk', hitHeight: 1.1, hitRadius: .9 };
    this.effects = new THREE.Group(); this.effects.name = 'FBI / arma y disparos'; scene.add(this.effects);
    this.previous = new THREE.Vector3(); this.velocity = new THREE.Vector3(); this.target = new THREE.Vector3();
    this.geometries = []; this.materials = []; this.bullets = []; this.contactSerial = 0;
    const geo = g => { this.geometries.push(g); return g; };
    const mat = m => { this.materials.push(m); return m; };
    const metal = mat(new THREE.MeshStandardMaterial({ color: 0x303945, metalness: .83, roughness: .32 }));
    const grip = mat(new THREE.MeshStandardMaterial({ color: 0x131820, roughness: .8 }));
    const steel = mat(new THREE.MeshStandardMaterial({ color: 0x7f929d, metalness: .9, roughness: .23 }));
    this.gun = new THREE.Group(); this.effects.add(this.gun);
    const box = (size, position, material) => {
      const m = new THREE.Mesh(geo(new THREE.BoxGeometry(...size)), material); m.position.set(...position); this.gun.add(m); return m;
    };
    box([.11, .12, .4], [0, .06, -.12], metal);
    box([.085, .19, .11], [0, -.08, .01], grip).rotation.x = -.2;
    box([.07, .045, .18], [0, -.025, -.14], steel);
    box([.015, .035, .03], [0, .135, -.27], steel);
    box([.08, .03, .03], [0, .135, .035], grip);
    const guard = new THREE.Mesh(geo(new THREE.TorusGeometry(.055, .009, 5, 10)), metal); guard.rotation.y = Math.PI / 2; guard.position.set(0, -.06, -.1); this.gun.add(guard);
    this.muzzle = new THREE.Mesh(geo(new THREE.OctahedronGeometry(.13)), mat(new THREE.MeshBasicMaterial({ color: 0xffe5a0, toneMapped: false })));
    this.muzzle.position.set(0, .06, -.38); this.muzzle.scale.set(.7, .7, 2); this.gun.add(this.muzzle);
    this.tracerGeometry = geo(new THREE.BoxGeometry(.045, .045, .9));
    this.tracerMaterial = mat(new THREE.MeshBasicMaterial({ color: 0xffdc83, toneMapped: false }));
    this.marker = new THREE.Mesh(geo(new THREE.RingGeometry(.82, .87, 40)), mat(new THREE.MeshBasicMaterial({ color: 0xffb65f, transparent: true, opacity: .65, depthWrite: false })));
    this.marker.rotation.x = -Math.PI / 2; this.marker.position.y = .035; this.root.add(this.marker);
    this.healthBar = new THREE.Group(); this.healthBar.position.y = 2.85; this.root.add(this.healthBar);
    const barGeo = geo(new THREE.BoxGeometry(.17, .055, .025));
    const healthy = mat(new THREE.MeshBasicMaterial({ color: 0xffc675, toneMapped: false }));
    const empty = mat(new THREE.MeshBasicMaterial({ color: 0x28333f }));
    this.bars = Array.from({ length: FBI_MAX_HEALTH }, (_, i) => {
      const b = new THREE.Mesh(barGeo, healthy); b.position.x = (i - 2.5) * .21; this.healthBar.add(b); return b;
    });
    this.healthyMaterial = healthy; this.emptyMaterial = empty; this.reset();
  }

  attach(visual, walkClip, fireClip) {
    this.visual = visual; this.actor.loaded = true;
    visual.model.traverse(node => { if (node.isBone && /RightHand$/.test(node.name)) this.hand = node; });
    visual.mixer.stopAllAction();
    this.walk = visual.mixer.clipAction(walkClip);
    this.fire = visual.mixer.clipAction(fireClip).setLoop(THREE.LoopOnce, 1);
    this.fire.clampWhenFinished = true; this.fire.setDuration(FBI_FIRE_SECONDS);
    const rams = this.state.rams, victims = this.state.victims;
    this.reset();
    this.state.rams = rams; this.state.victims = victims;
  }

  get active() { return this.state.health > 0 && !['idle', 'down'].includes(this.state.phase); }
  recordRam(actor, byPlayer, weapon) { return recordFbiRam(this.state, actor, byPlayer, weapon); }
  reset() {
    this.state = newFbiState(); this.time = 0; this.attackIn = 1.1; this.escapeTime = 0; this.muzzleTime = 0;
    this.touching = false; this.contactCooldown = 0; this.fallTime = 0;
    this.actor.gone = true; this.actor.mode = 'walk'; this.root.visible = false; this.gun.visible = false;
    this.root.rotation.set(0, 0, 0); this.root.position.set(0, 0, 0); this.marker.visible = this.healthBar.visible = true;
    this.velocity.set(0, 0, 0); this.visual?.mixer.stopAllAction(); this.walk?.reset().play();
    this.clearBullets(); this.updateHealth();
  }

  clearBullets() { for (const bullet of this.bullets) bullet.mesh.removeFromParent(); this.bullets.length = 0; }
  updateHealth() { this.bars.forEach((b, i) => { b.material = i < this.state.health ? this.healthyMaterial : this.emptyMaterial; }); }

  spawn(player) {
    const track = nearestTrack(player.x, player.z), center = sampleTrack(track.progress);
    const lane = clamp((player.x - center.position.x) * center.tangent.z - (player.z - center.position.z) * center.tangent.x, -TRACK_WIDTH / 2 + 2, TRACK_WIDTH / 2 - 2);
    this.progress = track.progress + 36 / TRACK_LENGTH; this.lane = lane;
    const at = sampleTrack(this.progress, lane);
    this.root.position.copy(at.position); this.previous.copy(at.position); this.root.rotation.set(0, at.heading + Math.PI, 0);
    this.root.visible = this.gun.visible = this.marker.visible = this.healthBar.visible = true;
    this.actor.gone = false; this.actor.mode = 'walk'; this.attackIn = .85; this.escapeTime = 0; this.touching = false;
    this.fire.stop(); this.walk.reset().play(); this.updateHealth(); this.onSpawn?.();
  }

  hit(weapon, token) {
    if (!damageFbi(this.state, weapon, token)) return false;
    this.items.burst(this.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffd5a0, 12, 3);
    this.onSound?.('policeHit', this.root.position); this.updateHealth();
    if (this.state.phase === 'down') {
      this.actor.mode = 'fall'; this.fallStart = this.root.position.clone(); this.fallTime = 0;
      this.fallHeading = this.root.rotation.y; this.marker.visible = this.healthBar.visible = this.gun.visible = false;
      this.clearBullets(); this.visual.mixer.stopAllAction(); this.onDefeat?.();
    } else {
      // Armored agents hold their ground; ramming does not remove them in one hit.
      this.contactCooldown = .9; this.onHit?.();
    }
    return true;
  }

  lineClear(from, to) {
    const distance = Math.hypot(to.x - from.x, to.z - from.z), steps = Math.ceil(distance / .75);
    for (let i = 1; i <= steps; i++) if (!canDrive(THREE.MathUtils.lerp(from.x, to.x, i / steps), THREE.MathUtils.lerp(from.z, to.z, i / steps), .05)) return false;
    return true;
  }

  aim(player) {
    this.root.updateMatrixWorld(true);
    if (this.hand) this.hand.getWorldPosition(this.gun.position);
    else this.gun.position.copy(this.root.position).add(new THREE.Vector3(0, 1.45, 0));
    this.target.copy(fbiAim(this.gun.position, player, this.velocity));
    const direction = this.target.clone().sub(this.gun.position).normalize();
    this.gun.quaternion.setFromUnitVectors(UP, direction);
    this.gun.updateMatrixWorld(true);
  }

  shoot(player) {
    if (this.bullets.length >= 9) return;
    this.aim(player);
    const origin = this.muzzle.getWorldPosition(new THREE.Vector3());
    const direction = this.target.clone().sub(origin).normalize();
    const mesh = new THREE.Mesh(this.tracerGeometry, this.tracerMaterial); mesh.position.copy(origin); mesh.quaternion.setFromUnitVectors(UP, direction); this.effects.add(mesh);
    this.bullets.push({ mesh, direction, age: 0 }); this.muzzleTime = .065;
    this.onSound?.('fbiShot', origin);
  }

  updateBullets(dt, from, player) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i], old = b.mesh.position.clone(), next = old.clone().addScaledVector(b.direction, FBI_BULLET_SPEED * dt); b.age += dt;
      const a = old.clone().sub(from), z = next.clone().sub(player); a.y -= 1; z.y -= 1;
      const hit = segmentSphereHit(a, z, { x: 0, y: 0, z: 0 }, .94);
      let wall = Infinity;
      const steps = Math.max(1, Math.ceil(old.distanceTo(next) / .4));
      for (let j = 1; j <= steps; j++) { const p = old.clone().lerp(next, j / steps); if (!canDrive(p.x, p.z, .05)) { wall = j / steps; break; } }
      const impact = hit !== null && hit < wall;
      b.mesh.position.copy(old).lerp(next, Math.min(impact ? hit : 1, wall));
      if (impact) { this.items.burst(b.mesh.position, 0xffd18a, 8, 2); this.onBullet?.(); }
      if (impact || wall < Infinity || b.age > .9) { b.mesh.removeFromParent(); this.bullets.splice(i, 1); }
    }
  }

  update(dt, { player, from, speed, camera, powerTime = 0 }) {
    if (dt <= 0) return;
    this.time += dt; this.previous.copy(this.root.position);
    this.muzzleTime = Math.max(0, this.muzzleTime - dt); this.contactCooldown = Math.max(0, this.contactCooldown - dt);
    this.state.cooldown = Math.max(0, this.state.cooldown - dt);
    this.updateBullets(dt, from, player);
    if (activateFbi(this.state, this.actor.loaded)) this.spawn(player);
    if (this.state.phase === 'down') {
      this.fallTime += dt; const t = this.fallTime;
      this.root.position.copy(this.fallStart).add(new THREE.Vector3(Math.sin(this.fallHeading) * t * 3, Math.max(-.8, 5 * t - 5 * t * t), Math.cos(this.fallHeading) * t * 3));
      this.root.rotation.set(-t * 2, this.fallHeading + t * 2.3, t * 1.6);
      if (t > 1.8) { this.root.visible = false; this.actor.gone = true; this.state.phase = 'idle'; this.state.cooldown = 12; }
      return;
    }
    if (!this.active) return;
    const distance = this.root.position.distanceTo(player);
    this.escapeTime = distance > 85 ? this.escapeTime + dt : 0;
    if (this.escapeTime > 3) {
      this.root.visible = this.gun.visible = false; this.actor.gone = true; this.state.phase = 'idle'; this.state.health = 0; this.state.cooldown = 12; this.clearBullets(); this.onEscape?.(); return;
    }
    const observed = player.clone().sub(from).multiplyScalar(1 / dt);
    if (observed.length() > 65) observed.setLength(65);
    this.velocity.lerp(observed, 1 - Math.exp(-12 * dt));
    const dx = player.x - this.root.position.x, dz = player.z - this.root.position.z;
    this.root.rotation.set(0, Math.atan2(-dx, -dz), 0);
    this.healthBar.quaternion.copy(this.root.quaternion).invert().multiply(camera.quaternion);
    const aiDt = dt * signatureMotion(this.actor, powerTime);
    if (aiDt > 0) {
    this.attackIn -= aiDt;
    if (this.state.phase === 'advance') {
      const at = { progress: this.progress }, targetTrack = nearestTrack(player.x, player.z);
      const direction = Math.sign(forwardTrackGap(at.progress, targetTrack.progress, TRACK_LENGTH));
      const center = sampleTrack(at.progress), normalX = center.tangent.z, normalZ = -center.tangent.x;
      const lane = this.lane;
      const targetLane = clamp(lane + dx * normalX + dz * normalZ, -TRACK_WIDTH / 2 + 1.5, TRACK_WIDTH / 2 - 1.5);
      const progress = at.progress + direction * (distance > 6 ? 5.8 : 1.4) * aiDt / TRACK_LENGTH;
      const nextLane = THREE.MathUtils.damp(lane, targetLane, 1.5, aiDt), next = sampleTrack(progress, nextLane);
      if (canDrive(next.position.x, next.position.z, .8)) { this.root.position.copy(next.position); this.progress = ((progress % 1) + 1) % 1; this.lane = nextLane; }
      this.visual.mixer.update(aiDt);
      if (distance < 52 && this.attackIn <= 0) {
        if (this.lineClear(this.root.position, player)) {
          this.state.phase = 'fire'; this.walk.stop(); this.fire.reset().setDuration(FBI_FIRE_SECONDS).play();
        } else this.attackIn = .18; // Bound road/line-of-sight sampling around corners.
      }
    } else if (this.state.phase === 'fire') {
      // The animation action itself is the source of truth, including frame stalls.
      const previous = this.fire.time; this.visual.mixer.update(aiDt);
      for (const marker of fbiShotMarkers(previous, this.fire.time, this.fire.getClip().duration)) this.shoot(player);
      if (this.fire.time >= this.fire.getClip().duration) {
        this.state.phase = 'advance'; this.fire.stop(); this.walk.reset().play(); this.attackIn = .7;
      }
    }
    }
    this.aim(player); this.muzzle.visible = this.muzzleTime > 0;
    this.marker.material.opacity = this.state.phase === 'fire' ? .5 + Math.sin(this.time * 22) * .25 : .35;
    if (distance > 3.3) this.touching = false;
    const a = from.clone().sub(this.previous), b = player.clone().sub(this.root.position); a.y = b.y = 0;
    if (!this.touching && this.contactCooldown <= 0 && player.y < 1.2 && Math.abs(speed) > 4 && segmentSphereHit(a, b, { x: 0, y: 0, z: 0 }, 1.75) !== null) {
      this.touching = true; this.contactCooldown = .9; this.onRam?.(this.actor, `fbi-ram:${++this.contactSerial}`);
    }
  }

  dispose() {
    this.reset(); this.visual?.mixer.uncacheRoot(this.visual.model); this.root.removeFromParent(); this.effects.removeFromParent();
    this.geometries.forEach(g => g.dispose()); this.materials.forEach(m => m.dispose());
  }
}
