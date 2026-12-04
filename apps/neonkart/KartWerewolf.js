import { signatureMotion } from './kartSignatureRules.js';
import * as THREE from 'three';
import { nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH, canDrive } from './track.js';
import { forwardTrackGap } from './kartThreatRules.js';
import { kartContactSweep } from './kartCollisionRules.js';
import { WEREWOLF, damageWerewolf, werewolfKickMarker, werewolfKickHits, playerRamsWerewolf } from './kartWerewolfRules.js';

const clamp = THREE.MathUtils.clamp;

export class KartWerewolf {
  static walkUrl = new URL('./models/web/hombre-lobo-camina.glb', import.meta.url).href;
  static kickUrl = new URL('./models/web/hombre-lobo-patada.anim.glb', import.meta.url).href;

  constructor(scene, items, callbacks = {}) {
    Object.assign(this, callbacks); this.items = items;
    this.root = new THREE.Group(); this.root.name = 'Hombre lobo / cazador de Recoleta'; scene.add(this.root);
    this.actor = { kind: 'werewolf', holder: this.root, loaded: false, gone: true, mode: 'walk', hitHeight: 1.65, hitRadius: 1.25 };
    this.previous = new THREE.Vector3(); this.contactSerial = 0;
    this.geometries = []; this.materials = [];
    const geo = g => { this.geometries.push(g); return g; }, mat = m => { this.materials.push(m); return m; };
    this.marker = new THREE.Mesh(geo(new THREE.RingGeometry(1.55, 1.64, 48)), mat(new THREE.MeshBasicMaterial({ color: 0xff8669, transparent: true, opacity: .4, depthWrite: false, toneMapped: false })));
    this.marker.rotation.x = -Math.PI / 2; this.marker.position.y = .04; this.root.add(this.marker);
    this.warning = new THREE.Mesh(geo(new THREE.RingGeometry(2.8, WEREWOLF.kickRange, 40, 1, Math.PI / 2 - .95, 1.9)), mat(new THREE.MeshBasicMaterial({ color: 0xff564e, transparent: true, opacity: .24, depthWrite: false, toneMapped: false })));
    this.warning.rotation.x = -Math.PI / 2; this.warning.position.y = .045; this.root.add(this.warning);
    this.healthBar = new THREE.Group(); this.healthBar.position.y = WEREWOLF.height + .45; this.root.add(this.healthBar);
    const back = new THREE.Mesh(geo(new THREE.BoxGeometry(1.72, .2, .04)), mat(new THREE.MeshBasicMaterial({ color: 0x12101b })));
    this.healthBar.add(back);
    this.healthy = mat(new THREE.MeshBasicMaterial({ color: 0xffb18d, toneMapped: false }));
    this.empty = mat(new THREE.MeshBasicMaterial({ color: 0x463447 }));
    const barGeo = geo(new THREE.BoxGeometry(.46, .09, .05));
    this.bars = Array.from({ length: WEREWOLF.health }, (_, i) => {
      const bar = new THREE.Mesh(barGeo, this.healthy); bar.position.set((i - 1) * .53, 0, .03); this.healthBar.add(bar); return bar;
    });
    this.reset();
  }

  attach(visual, walkClip, kickClip) {
    this.visual = visual; this.actor.loaded = true; visual.mixer.stopAllAction();
    this.healthBar.position.y = visual.height + .45;
    // A small baked ambient contribution preserves fur detail under the cemetery's moonlight.
    // Reuse the color texture; no extra texture upload or moving light is needed.
    visual.model.traverse(node => {
      if (!node.isMesh) return;
      for (const material of [].concat(node.material)) {
        material.metalness = Math.min(material.metalness ?? 0, .08);
        material.roughness = Math.max(material.roughness ?? .8, .68);
        if (material.emissive && material.map) {
          material.emissive.setHex(0xb4c3df); material.emissiveMap = material.map;
          material.emissiveIntensity = .22; material.needsUpdate = true;
        }
      }
    });
    this.walk = visual.mixer.clipAction(walkClip);
    this.kick = visual.mixer.clipAction(kickClip).setLoop(THREE.LoopOnce, 1);
    this.kick.clampWhenFinished = true;
    this.reset();
  }

  get active() { return this.state.health > 0 && !['idle', 'down'].includes(this.state.phase); }

  reset() {
    this.state = { phase: 'idle', health: 0, hits: new Set(), cooldown: WEREWOLF.spawnDelay };
    this.time = this.speed = this.progress = this.lane = this.escapeTime = this.fallTime = this.contactCooldown = 0;
    this.attackIn = 1; this.touching = false;
    this.actor.gone = true; this.actor.mode = 'walk'; this.root.visible = false;
    this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0);
    this.warning.visible = false; this.marker.visible = this.healthBar.visible = true;
    this.visual?.mixer.stopAllAction(); this.walk?.reset().play(); this.updateHealth();
  }

  updateHealth() { this.bars.forEach((bar, i) => { bar.material = i < this.state.health ? this.healthy : this.empty; }); }

  spawn(player, speed = 0) {
    if (!this.actor.loaded) return;
    const at = nearestTrack(player.x, player.z), center = sampleTrack(at.progress);
    this.progress = (at.progress - 28 / TRACK_LENGTH + 1) % 1;
    this.lane = clamp((player.x - center.position.x) * center.tangent.z - (player.z - center.position.z) * center.tangent.x, -TRACK_WIDTH / 2 + 2, TRACK_WIDTH / 2 - 2);
    const start = sampleTrack(this.progress, this.lane);
    this.root.position.copy(start.position); this.previous.copy(start.position); this.root.rotation.set(0, start.heading, 0);
    this.state.phase = 'chase'; this.state.health = WEREWOLF.health; this.state.hits.clear();
    this.root.visible = this.marker.visible = this.healthBar.visible = true; this.warning.visible = false;
    this.actor.gone = false; this.actor.mode = 'walk'; this.touching = false; this.contactCooldown = 0;
    this.escapeTime = 0; this.attackIn = 1.1; this.speed = clamp(Math.abs(speed) + 8, 18, WEREWOLF.speed);
    this.kick.stop(); this.walk.reset().play(); this.updateHealth();
    this.onSound?.('werewolfGrowl', this.root.position); this.onSpawn?.();
  }

  beginKick(player, speed) {
    this.state.phase = 'kick'; this.actor.mode = 'kick';
    this.root.rotation.y = Math.atan2(this.root.position.x - player.x, this.root.position.z - player.z);
    this.kickHeading = this.root.rotation.y;
    this.speed = Math.sign(this.speed || 1) * Math.min(42, Math.abs(speed) + 3);
    this.walk.stop(); this.kick.reset().setDuration(WEREWOLF.kickSeconds).play(); this.warning.visible = true;
  }

  hit(token, damage = 1) {
    if (!damageWerewolf(this.state, token, damage)) return false;
    this.updateHealth(); this.speed *= .35; this.contactCooldown = .75; this.warning.visible = false;
    this.items.burst(this.root.position.clone().add(new THREE.Vector3(0, 2, 0)), 0xffc0a0, 16, 3.5);
    this.onSound?.('werewolfHit', this.root.position);
    if (this.state.phase === 'down') {
      this.actor.mode = 'fall'; this.fallTime = 0; this.fallStart = this.root.position.clone(); this.fallHeading = this.root.rotation.y;
      this.marker.visible = this.healthBar.visible = false; this.visual.mixer.stopAllAction(); this.onDefeat?.();
    } else {
      // Every valid hit interrupts the wind-up; a continuous overlap is not another ram.
      this.state.phase = 'recover'; this.recover = .65; this.attackIn = 1;
      this.actor.mode = 'walk'; this.kick.stop(); this.walk.reset().play(); this.onHit?.();
    }
    return true;
  }

  move(dt) {
    const progress = (this.progress + this.speed * dt / TRACK_LENGTH + 1) % 1;
    const next = sampleTrack(progress, this.lane);
    if (canDrive(next.position.x, next.position.z, 1)) { this.root.position.copy(next.position); this.progress = progress; }
  }

  update(dt, { player, from, speed, camera, powerTime = 0 }) {
    if (!(dt > 0) || !this.actor.loaded) return;
    this.time += dt; this.previous.copy(this.root.position);
    this.contactCooldown = Math.max(0, this.contactCooldown - dt);
    if (this.state.phase === 'idle') {
      this.state.cooldown -= dt;
      if (this.state.cooldown <= 0) this.spawn(player, speed);
      return;
    }
    if (this.state.phase === 'down') {
      const t = this.fallTime += dt;
      this.root.position.copy(this.fallStart).add(new THREE.Vector3(-Math.sin(this.fallHeading) * t * 3, 4 * t - 4.8 * t * t, -Math.cos(this.fallHeading) * t * 3));
      this.root.rotation.set(-t * 1.8, this.fallHeading, t * .7);
      if (t > 1.8) { this.root.visible = false; this.actor.gone = true; this.state.phase = 'idle'; this.state.cooldown = WEREWOLF.respawnDelay; }
      return;
    }
    const distance = this.root.position.distanceTo(player);
    this.escapeTime = distance > 110 ? this.escapeTime + dt : 0;
    if (this.escapeTime > 4) {
      this.root.visible = false; this.actor.gone = true; this.state.phase = 'idle'; this.state.health = 0; this.state.cooldown = 25; this.onEscape?.(); return;
    }
    this.healthBar.quaternion.copy(this.root.quaternion).invert().multiply(camera.quaternion);
    const aiDt = dt * signatureMotion(this.actor, powerTime);
    if (aiDt > 0) {
    this.attackIn = Math.max(0, this.attackIn - aiDt);
    if (this.state.phase === 'chase') {
      const at = nearestTrack(player.x, player.z), center = sampleTrack(at.progress), gap = forwardTrackGap(this.progress, at.progress, TRACK_LENGTH);
      const targetLane = clamp((player.x - center.position.x) * center.tangent.z - (player.z - center.position.z) * center.tangent.x, -TRACK_WIDTH / 2 + 2, TRACK_WIDTH / 2 - 2);
      this.lane += clamp((targetLane - this.lane) * 3 * aiDt, -9 * aiDt, 9 * aiDt);
      const desired = Math.sign(gap) * clamp(Math.abs(speed) + (Math.abs(gap) > 8 ? 12 : 4), 8, WEREWOLF.speed);
      this.speed = THREE.MathUtils.damp(this.speed, desired, 5, aiDt); this.move(aiDt);
      this.root.rotation.y = Math.atan2(this.root.position.x - player.x, this.root.position.z - player.z);
      this.walk.setEffectiveTimeScale(clamp(Math.abs(this.speed) / 13, 1.1, 2.2)); this.visual.mixer.update(aiDt);
      if (this.root.position.distanceTo(player) < 5.5 && this.attackIn <= 0) this.beginKick(player, speed);
    } else if (this.state.phase === 'kick') {
      // Lock lane and facing during the strike so the player can dodge or jump it.
      this.move(aiDt); this.root.rotation.y = this.kickHeading;
      const previous = this.kick.time; this.visual.mixer.update(aiDt);
      const alpha = werewolfKickMarker(previous, this.kick.time, this.kick.getClip().duration);
      if (alpha !== null) {
        this.onSound?.('werewolfKick', this.root.position);
        const at = from.clone().lerp(player, alpha), wolfAt = this.previous.clone().lerp(this.root.position, alpha);
        if (werewolfKickHits(at.sub(wolfAt), this.kickHeading)) {
          const length = Math.max(.01, Math.hypot(at.x, at.z));
          this.items.burst(player.clone().add(new THREE.Vector3(0, 1, 0)), 0xffb9a3, 16, 4); this.onKick?.(at.x / length, at.z / length);
        }
      }
      if (this.kick.time >= this.kick.getClip().duration) {
        this.state.phase = 'recover'; this.actor.mode = 'walk'; this.recover = .55; this.attackIn = 1.15;
        this.warning.visible = false; this.kick.stop(); this.walk.reset().play();
      }
    } else if (this.state.phase === 'recover') {
      this.speed = THREE.MathUtils.damp(this.speed, 0, 5, aiDt); this.move(aiDt); this.visual.mixer.update(aiDt);
      this.recover -= aiDt; if (this.recover <= 0) this.state.phase = 'chase';
    }
    }
    this.marker.material.opacity = this.state.phase === 'kick' ? .6 : .3;
    this.warning.material.opacity = .18 + Math.sin(this.time * 22) * .07;
    if (this.root.position.distanceTo(player) > 4.2) this.touching = false;
    const contact = kartContactSweep(from, player, this.previous, this.root.position);
    if (contact && !this.touching && this.contactCooldown <= 0 && player.y < 1.3) {
      this.touching = true;
      if (playerRamsWerewolf(contact, from, player, this.previous, this.root.position, dt)) this.onRam?.(this.actor, `wolf-ram:${++this.contactSerial}`);
    }
  }

  dispose() {
    this.reset(); this.visual?.mixer.uncacheRoot(this.visual.model); this.root.removeFromParent();
    this.geometries.forEach(g => g.dispose()); this.materials.forEach(m => m.dispose());
  }
}
