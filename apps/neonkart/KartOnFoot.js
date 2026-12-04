import { FOOT_WEAPONS } from './kartFootWeapons.js';
import * as THREE from 'three';
import { retargetFootClip } from './kartFootAnimation.js';
import { KartHandWeapon } from './KartHandWeapon.js';
import { KartFootView } from './KartFootView.js';
import { ON_FOOT, supportsOnFoot, getFootVehicle, canLeaveKart, canEnterKart, footControls, footLook, footMotion, footUpgradeMultiplier, footJumpImpulse, kickInReach, advanceFootAttack } from './kartOnFootRules.js';
import { canDrive, canWalkNearNeonBurguer } from './track.js';
import { segmentSphereHit } from './kartItemRules.js';

const KICK_URL = new URL('./models/web/neonboy-patada.anim.glb', import.meta.url).href;
const PROFILES = {
  original: {
    urls: [new URL('./models/web/neonboy-corriendo.glb', import.meta.url).href,
      new URL('./models/web/neonboy-disparo.anim.glb', import.meta.url).href, KICK_URL,
      new URL('./models/web/neonkart-solo.glb', import.meta.url).href,
      new URL('./models/web/neonboy-inactivo.anim.glb', import.meta.url).href],
    scale: 1, bodyColor: 0x172632, accent: 0x70f2ee,
  },
  fast: {
    urls: [new URL('./models/web/neonboy-amarillo-corriendo.glb', import.meta.url).href,
      new URL('./models/web/neonboy-amarillo-dispara.anim.glb', import.meta.url).href, KICK_URL,
      new URL('./models/web/auto-amarillo-deportivo.glb', import.meta.url).href,
      new URL('./models/web/neonboy-amarillo-inactivo.anim.glb', import.meta.url).href],
    scale: 1, bodyColor: 0x262421, accent: 0xffdf36,
  },
  zombie: {
    urls: [new URL('./models/web/neonboy-morgue-camina.glb', import.meta.url).href,
      new URL('./models/web/neonboy-morgue-dispara.anim.glb', import.meta.url).href, KICK_URL,
      new URL('./models/web/auto-morgue.glb', import.meta.url).href,
      new URL('./models/web/neonboy-zombie-inactivo.anim.glb', import.meta.url).href],
    scale: 1.18, bodyColor: 0x172527, accent: 0xb6f98c,
  },
  icecream: {
    urls: [new URL('./models/web/neonboy-helado-caminando.glb', import.meta.url).href,
      new URL('./models/web/neonboy-helado-dispara.anim.glb', import.meta.url).href, KICK_URL,
      new URL('./models/web/camioneta-helados.glb', import.meta.url).href,
      new URL('./models/web/neonboy-heladero-inactivo.anim.glb', import.meta.url).href],
    scale: 1.28, bodyColor: 0x181725, accent: 0xff299f,
  },
};

export class KartOnFoot {
  constructor(game, attachModel, inPlaceClip) {
    this.game = game; this.attachModel = attachModel; this.inPlaceClip = inPlaceClip;
    this.entries = new Map(); this.loads = new Map();
    this.active = false; this.view = 'first'; this.pitch = 0; this.yaw = 0; this.orbitYaw = 0; this.orbitDistance = 4.4;
    this.parked = new THREE.Group(); this.parked.name = 'Neonboy / kart estacionado'; this.parked.visible = false; game.scene.add(this.parked);
    this.actor = new THREE.Group(); this.actor.name = 'Neonboy / a pie'; this.actor.visible = false; game.player.root.add(this.actor);
    this.handWeapon = new KartHandWeapon(); game.scene.add(this.handWeapon.root); this.handWeapon.root.visible = false;
    this.viewWeapon = new KartHandWeapon();
    this.firstPerson = new KartFootView(this.viewWeapon.root);
    this.viewRoot = this.firstPerson.root; this.viewRoot.visible = false; game.scene.add(this.viewRoot);
    this.pistolSelected = true; this.serial = 0; this.transitionSerial = 0; this.walkClock = 0; this.footstep = 0;
    this.installInput();
  }

  get ready() { return this.profileId === this.game.skin.id && this.entries.has(this.profileId); }

  startLocomotion() {
    if (!this.actions) return;
    this.locomotionBlend = 0; this.animResume = 0;
    this.actions.run.reset().setEffectiveWeight(this.actions.idle ? 0 : 1).play();
    this.actions.run.timeScale = this.actions.idle ? 1 : 0;
    if (this.actions.idle) this.actions.idle.reset().setEffectiveWeight(1).play();
    this.mixer.update(0);
  }

  load(skinId = this.game.skin.id) {
    if (!supportsOnFoot(skinId) || this.disposed) return Promise.resolve(null);
    if (!this.loads.has(skinId)) {
      const profile = PROFILES[skinId];
      const promise = Promise.allSettled(profile.urls.map(url => this.game.loader.loadAsync(url))).then(results => {
        const sources = results.filter(r => r.status === 'fulfilled').map(r => r.value);
        const failed = results.find(r => r.status === 'rejected');
        if (this.disposed || failed) {
          this.disposeSources(sources);
          if (failed) throw failed.reason;
          return null;
        }
        const [run, shot, kick, kart, idle] = sources;
        const visual = this.attachModel(this.actor, run, ON_FOOT.height, 2.4, Math.PI);
        const mixer = visual.mixer; mixer.stopAllAction();
        const kickClip = skinId !== 'original' ? retargetFootClip(kick.animations[0], kick.scene, visual.model) : kick.animations[0];
        const actions = {
          run: mixer.clipAction(this.inPlaceClip(run.animations[0])),
          shot: mixer.clipAction(this.inPlaceClip(shot.animations[0])),
          kick: mixer.clipAction(this.inPlaceClip(kickClip)),
          ...(idle ? { idle: mixer.clipAction(this.inPlaceClip(idle.animations[0])) } : {}),
        };
        for (const name of ['shot', 'kick']) { actions[name].setLoop(THREE.LoopOnce, 1); actions[name].clampWhenFinished = true; }
        const vehicle = this.attachModel(this.parked, kart, 2.35, 3.5, -Math.PI / 2, profile.scale);
        const size = new THREE.Box3().setFromObject(vehicle.orientation).getSize(new THREE.Vector3());
        const entry = { skinId, visual, vehicle, mixer, actions, halfWidth: size.x / 2 + .3, halfLength: size.z / 2 + .3 };
        visual.model.traverse(node => { if (node.isBone && /RightHand$/.test(node.name)) entry.hand = node; if (node.isBone && /RightHandMiddle1$/.test(node.name)) entry.palm = node; });
        visual.orientation.visible = vehicle.orientation.visible = false;
        this.entries.set(skinId, entry);
        return entry;
      }).catch(error => { this.loads.delete(skinId); console.error('Neonboy a pie', skinId, error); throw error; });
      this.loads.set(skinId, promise);
    }
    return this.loads.get(skinId).then(entry => {
      if (entry && !this.disposed && !this.active && this.game.skin.id === skinId) {
        for (const cached of this.entries.values()) { cached.mixer.stopAllAction(); cached.visual.orientation.visible = cached.vehicle.orientation.visible = cached === entry; }
        this.profileId = skinId; this.parked.name = getFootVehicle(skinId).parked; this.actor.name = `${getFootVehicle(skinId).actor} / a pie`;
        for (const key of ['visual', 'mixer', 'actions', 'hand', 'palm', 'halfWidth', 'halfLength']) this[key] = entry[key];
        this.firstPerson.setProfile(PROFILES[skinId].bodyColor, PROFILES[skinId].accent);
        this.startLocomotion();
        this.game.emit();
      }
      return entry;
    });
  }

  installInput() {
    const canvas = this.game.renderer.domElement;
    this.down = event => {
      if (this.game.tutorial?.held || !this.active || this.game.mode !== 'race' || event.button > (this.view === 'third' ? 2 : 0) || this.drag) return;
      this.game.enableAudio();
      if (event.pointerType === 'touch' || this.view === 'third') {
        this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0, click: event.pointerType !== 'touch' && event.button === 0 };
        canvas.setPointerCapture(event.pointerId); return;
      }
      this.pointerFireId = event.pointerId; this.game.setControl('fire', true);
      if (document.pointerLockElement !== canvas) {
        this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0, click: false };
        try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* Drag-to-look remains available. */ }
      }
    };
    this.move = event => {
      if (this.game.tutorial?.held || !this.active || this.game.mode !== 'race') return;
      const locked = document.pointerLockElement === canvas && this.view === 'first';
      if (!locked && this.drag?.id !== event.pointerId) return;
      const dx = locked ? event.movementX : event.clientX - this.drag.x, dy = locked ? event.movementY : event.clientY - this.drag.y;
      if (!locked) { this.drag.x = event.clientX; this.drag.y = event.clientY; this.drag.moved += Math.hypot(dx, dy); }
      if (locked || this.drag.moved > 4) Object.assign(this, footLook(this.view, this, dx, dy));
    };
    this.up = event => {
      if (this.drag && this.drag.id !== event.pointerId) return;
      const click = event.type === 'pointerup' && this.view === 'third' && this.drag?.click && this.drag.moved <= 4;
      this.releaseDrag();
      if (this.pointerFireId === event.pointerId) { this.pointerFireId = null; this.game.setControl('fire', false); }
      if (click && this.active && this.game.mode === 'race') this.game.fireWeapon();
    };
    this.lostCapture = event => { if (this.drag?.id === event.pointerId) { this.drag = null; this.game.cancelFireControl(); } };
    this.lockChange = () => { if (document.pointerLockElement !== canvas) { this.releaseDrag(); this.game.cancelFireControl(); } };
    this.wheel = event => {
      if (!this.active || this.game.mode !== 'race' || this.view !== 'third') return;
      event.preventDefault(); this.orbitDistance = THREE.MathUtils.clamp(this.orbitDistance + event.deltaY * .004, 2.4, 7);
    };
    this.contextMenu = event => { if (this.active && this.view === 'third') event.preventDefault(); };
    canvas.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); document.addEventListener('pointerlockchange', this.lockChange);
    canvas.addEventListener('lostpointercapture', this.lostCapture); canvas.addEventListener('wheel', this.wheel, { passive: false }); canvas.addEventListener('contextmenu', this.contextMenu);
  }

  releaseDrag() {
    const drag = this.drag; this.drag = null;
    const canvas = this.game.renderer.domElement;
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
  }
  releaseInput() { this.pointerFireId = null; this.releaseDrag(); if (document.pointerLockElement === this.game.renderer.domElement) document.exitPointerLock(); this.game.cancelFireControl(); }
  get cameraYaw() { return this.yaw + (this.view === 'third' ? this.orbitYaw : 0); }
  centerLook() { this.orbitYaw = 0; this.pitch = 0; this.orbitDistance = 4.4; }
  faceCamera() {
    this.yaw = this.cameraYaw; this.orbitYaw = 0;
    this.game.heading = this.yaw; this.game.player.root.rotation.set(0, this.yaw, 0);
  }

  notice(message) { this.game.flash = message; this.game.flashUntil = this.game.time + 2.5; this.game.emit(); }
  get distance() { return this.parked.position.distanceTo(this.game.player.root.position); }
  get personalLoadout() { return this.game.coinPerks.vehicle(this.game.skin.id); }
  get weapon() {
    if (this.personalSelected && this.personalLoadout.footWeapons.includes(this.personalSelected))
      return { type: this.personalSelected, ammo: this.personalLoadout.footAmmo[this.personalSelected] };
    return this.pistolSelected || !this.game.items.inventory.weapon ? { type: 'pistol', ammo: Infinity } : this.game.items.inventory.weapon; }
  get arsenal() {
    const loadout = this.personalLoadout;
    return [{ type: 'pistol', ammo: Infinity }, ...loadout.footWeapons.map(type => ({ type, ammo: loadout.footAmmo[type] })), ...this.game.items.inventory.arsenal];
  }
  select(type) {
    if (this.attack) return false;
    const personal = Object.hasOwn(FOOT_WEAPONS, type);
    if (personal ? !this.personalLoadout.footWeapons.includes(type) : type !== 'pistol' && !this.game.items.inventory.select(type)) return false;
    this.personalSelected = personal ? type : null;
    this.game.orb.cancel();
    this.pistolSelected = type === 'pistol'; this.game.emit(); return true;
  }
  cycle() { const list = this.arsenal; return this.select(list[(list.findIndex(w => w.type === this.weapon.type) + 1) % list.length].type); }
  cycleView() { this.releaseInput(); this.view = this.view === 'first' ? 'third' : 'first'; this.centerLook(); this.game.emit(); }

  canStand(x, z) {
    const margin = ["city", "tutorial", "caminito", "floralis", "puertoMadero", "puertoMadryn", "marDelPlata", "cemetery"].includes(this.game.circuit) ? -.9 : .35;
    if (!canDrive(x, z, margin) && !(['city', 'tutorial'].includes(this.game.circuit) && canWalkNearNeonBurguer(x, z))) return false;
    if (this.active) {
      const dx = x - this.parked.position.x, dz = z - this.parked.position.z, yaw = this.parked.rotation.y;
      if (Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < this.halfWidth && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < this.halfLength) return false;
    }
    return !this.game.cameraObstacles.some(b => b.max.y > .65 && b.min.y < 1.8 && x > b.min.x - .32 && x < b.max.x + .32 && z > b.min.z - .32 && z < b.max.z + .32);
  }
  shotClear(x, y, z) {
    return y > .03 && canDrive(x, z, -1.2) && !this.game.cameraObstacles.some(b => x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y && z > b.min.z && z < b.max.z);
  }
  async toggle() {
    const g = this.game;
    if (g.mode !== 'race' || !supportsOnFoot(g.skin.id)) return false;
    if (g.tutorial && (g.tutorial.held || !['exit', 'enter', 'finish'].includes(g.tutorial.current.id))) return false;
    // Keep the posture earned by these lessons until their four-second
    // success preview finishes; later lessons rely on being on foot/in the kart.
    if (g.tutorial?.current.id === 'exit' && this.active || g.tutorial?.current.id === 'enter' && !this.active) return false;
    if (this.active) {
      if (!canEnterKart(this.distance, g.mode, g.jumpY)) { this.notice(`ACERCATE ${getFootVehicle(g.skin.id).to.toUpperCase()} PARA SUBIR / E`); return false; }
      const position = this.parked.position.clone(), heading = this.parked.rotation.y;
      this.reset(); g.player.root.position.copy(position); g.heading = heading; g.player.root.rotation.set(0, heading, 0);
      g.itemPrevious.copy(position); g.keys.clear(); g.setJoystick(0, 0); for (const key in g.touch) g.touch[key] = false; g.speed = 0; g.recoil.reset(); g.jumpY = 0; g.verticalSpeed = 0; g.cameraRig.reset(heading); g.cameraRig.mode = this.savedCamera || 'chase'; Object.assign(g.cameraRig, this.savedCameraLook); g.iceTravelHeading = heading;
      g.tutorial?.event('enter'); g.emit(); return true;
    }
    if (this.loading) return false;
    const request = ++this.transitionSerial;
    if (!this.ready) {
      this.loading = true; this.notice('PREPARANDO A NEONBOY');
      try { await this.load(); } catch { if (!this.disposed) this.notice('NO SE PUDO CARGAR A NEONBOY / VOLVÉ A INTENTAR'); return false; }
      finally { this.loading = false; }
    }
    if (this.disposed || request !== this.transitionSerial || !canLeaveKart(g.skin.id, g.mode, g.jumpY, this.ready)) return false;
    const origin = g.player.root.position, yaw = g.heading;
    let exit = null;
    const sideExit = Math.max(2.4, this.halfWidth + .6), rearExit = Math.max(2.8, this.halfLength + .6);
    for (const [side, rear] of [[sideExit, 0], [-sideExit, 0], [0, rearExit], [0, -rearExit]]) {
      const x = origin.x + side * Math.cos(yaw) + rear * Math.sin(yaw), z = origin.z - side * Math.sin(yaw) + rear * Math.cos(yaw);
      if (this.canStand(x, z)) { exit = new THREE.Vector3(x, 0, z); break; }
    }
    if (!exit) { this.notice('BUSCÁ UN LUGAR CON ESPACIO PARA BAJAR'); return false; }
    this.parked.position.copy(origin); this.parked.rotation.set(0, yaw, 0); this.parked.visible = true;
    this.savedCamera = g.cameraRig.mode; this.savedCameraLook = { yaw: g.cameraRig.yaw, pitch: g.cameraRig.pitch, distance: g.cameraRig.distance }; this.active = true; this.yaw = yaw; this.centerLook(); this.pistolSelected = true;
    if (g.tutorial || !this.personalLoadout.footWeapons.includes(this.personalSelected)) this.personalSelected = null;
    for (const visual of g.skinVisuals.values()) visual.orientation.visible = false;
    g.player.fallback.visible = false; this.actor.visible = true;
    g.player.root.position.copy(exit); g.itemPrevious.copy(exit); g.speed = 0; g.acceleration = 0; g.recoil.reset();
    g.orb.cancel(); g.keys.clear(); g.setJoystick(0, 0); for (const key in g.touch) g.touch[key] = false;
    this.startLocomotion();
    g.tutorial?.event('exit');
    this.notice(`${getFootVehicle(g.skin.id).actor} A PIE / V CAMBIA LA VISTA`); return true;
  }

  reset() {
    this.transitionSerial++;
    const g = this.game;
    if (this.active) {
      const visual = g.skinVisuals.get(g.skin.id); if (visual) visual.orientation.visible = true; else g.player.fallback.visible = true;
      this.releaseInput(); g.cameraRig.mode = this.savedCamera || 'chase';
    }
    this.active = false; this.centerLook(); this.attack = null; this.viewWeapon.reset(); this.handWeapon.reset(); this.actor.visible = this.parked.visible = this.viewRoot.visible = this.handWeapon.root.visible = false;
    this.parked.position.set(0, 0, 0); this.parked.rotation.set(0, 0, 0);
    this.mixer?.stopAllAction(); this.startLocomotion(); this.footstep = 0;
  }

  attackWith(kind) {
    const g = this.game;
    if (g.tutorial?.held || !this.active || g.mode !== 'race' || this.attack || g.collisions.remaining > 0 || g.freezeRemaining > 0) return false;
    if (kind === 'shot' && g.items.inventory.cooldown > 0) return false;
    if (kind === 'shot' && this.weapon.ammo === 0) {
      this.notice('SIN MUNICIONES / RECARGÁ EN NEONBURGUER / Q CAMBIA DE ARMA');
      if (!g.muted) g.audio?.play('weaponEmpty');
      return false;
    }
    this.faceCamera();
    const action = this.actions[kind], duration = kind === 'shot' ? (FOOT_WEAPONS[this.weapon.type]?.duration || .58) : .8;
    this.actions.run.fadeOut(.09); this.actions.idle?.fadeOut(.09); action.reset().setEffectiveTimeScale(action.getClip().duration / duration).setEffectiveWeight(1).fadeIn(.06).play();
    this.attack = { kind, duration, marker: kind === 'shot' ? ON_FOOT.shotMarker : ON_FOOT.kickMarker, elapsed: 0, emitted: false, weapon: this.weapon.type, token: `foot:${++this.serial}` };
    return true;
  }
  targets() {
    const g = this.game;
    return [...g.pedestrians, g.police.actor, g.fbi.actor, ...g.reinforcements.actors, ...(g.werewolf ? [g.werewolf.actor] : []), ...(g.shark?.active ? [g.shark.actor] : []), ...(g.vendeajo?.state.phase === 'active' ? [g.vendeajo.actor] : [])].filter(p => !p.gone && p.mode !== 'fall' && p.holder.visible);
  }
  aim() {
    const g = this.game;
    const direction = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.cameraYaw, 0, 'YXZ'));
    const eye = g.player.root.position.clone().add(new THREE.Vector3(0, 1.73, 0));
    // In third person converge on the crosshair, so shoulder parallax does not change the target.
    if (this.view === 'third') {
      const from = g.camera.position.clone(), to = from.clone().addScaledVector(direction, 70);
      let t = 1;
      for (const target of this.targets()) {
        const center = target.holder.position.clone(); center.y += target.hitHeight ?? 1;
        const hit = segmentSphereHit(from, to, center, (target.hitRadius ?? .65) + .12); if (hit !== null) t = Math.min(t, hit);
      }
      direction.copy(from.lerp(to, t).sub(eye)).normalize();
    }
    return { origin: eye, direction, onFoot: true };
  }
  resolveAttack(attack) {
    const g = this.game;
    if (attack.kind === 'shot') {
      const personal = FOOT_WEAPONS[attack.weapon];
      if (g.items.inventory.cooldown > 0) return;
      if (personal) { if (!g.coinPerks.useFootAmmo(attack.weapon, g.skin.id)) return; }
      else if (attack.weapon !== 'pistol' && !g.items.inventory.select(attack.weapon)) return;
      const fired = g.items.fire(g.player.root.position, this.yaw, 0, { ...this.aim(), pistol: attack.weapon === 'pistol', personalWeapon: personal ? attack.weapon : null });
      if (fired) { g.tutorial?.event('footShot'); this.handWeapon.shoot(); this.viewWeapon.shoot(); g.cameraRig.impact(.08 * (personal?.recoil || 1)); g.emit(); }
    } else {
      const origin = g.player.root.position;
      const candidates = this.targets().filter(p => kickInReach(origin, p.holder.position, this.yaw, p.hitRadius));
      candidates.sort((a, b) => a.holder.position.distanceToSquared(origin) - b.holder.position.distanceToSquared(origin));
      const target = candidates.find(p => {
        const end = p.holder.position;
        for (let t = .15; t < 1; t += .15) if (!this.shotClear(THREE.MathUtils.lerp(origin.x, end.x, t), origin.y + 1, THREE.MathUtils.lerp(origin.z, end.z, t))) return false;
        return true;
      });
      let contact = target?.holder;
      if (target?.kind === 'vendeajo') g.vendeajo.hit('kick', attack.token, g.time);
      else if (target) g.hitPedestrian(target, true, 'kick', attack.token);
      else {
        const rival = g.karts.slice(1).find(k => kickInReach(origin, k.root.position, this.yaw, 1));
        if (rival) { contact = rival.root; g.hitRivalHazard(rival, 'shrapnel', origin); }
      }
      if (contact) {
        const impact = contact.position.clone(); impact.y += Math.min(1.15, target?.hitHeight ?? 1);
        impact.x += Math.sin(this.yaw) * .35; impact.z += Math.cos(this.yaw) * .35;
        g.items.effects.kickImpact(impact, this.yaw);
      }
      g.tutorial?.event('kick');
      if (!g.muted) g.audio?.play(contact ? 'footKickHit' : 'footKick');
    }
  }

  update(dt, stunned) {
    const g = this.game, current = g.player.root.position;
    g.itemPrevious.copy(current); g.playerMovedThisStep = true; g.pedestrianSweepReady = true;
    const { x, y, turn } = footControls(g.keys, g.stick);
    if (!stunned) this.yaw += turn * ON_FOOT.turnSpeed * dt;
    const sprint = g.keys.has('ShiftLeft') || g.keys.has('ShiftRight') || g.touch.brake;
    const stickMoving = this.view === 'third' && Math.hypot(g.stick.x, g.stick.y) > .1;
    const cameraYaw = this.cameraYaw;
    const upgrades = g.coinPerks.vehicle(g.skin.id).avatar;
    const velocity = footMotion(x, y, stickMoving ? cameraYaw : this.yaw, sprint, stunned ? 0 : g.curse.multiplier * footUpgradeMultiplier(upgrades, sprint));
    if (stickMoving && !stunned && Math.hypot(velocity.x, velocity.z) > .1) {
      this.yaw = Math.atan2(-velocity.x, -velocity.z); this.orbitYaw = cameraYaw - this.yaw;
    }
    const move = (dx, dz) => {
      if (this.canStand(current.x + dx, current.z + dz)) { current.x += dx; current.z += dz; }
      else { if (this.canStand(current.x + dx, current.z)) current.x += dx; if (this.canStand(current.x, current.z + dz)) current.z += dz; }
    };
    move(velocity.x * dt, velocity.z * dt);
    const recoil = g.recoil.step(dt); if (recoil) move(recoil.x || 0, recoil.z || 0);
    const jump = g.keys.has('Space') || g.touch.jump;
    if (jump && !g.jumpHeld && !stunned && g.jumpY <= .001) g.verticalSpeed = footJumpImpulse(upgrades);
    g.jumpHeld = jump; g.verticalSpeed -= 19 * dt; g.jumpY = Math.max(0, g.jumpY + g.verticalSpeed * dt); if (g.jumpY === 0) g.verticalSpeed = 0;
    current.y = g.jumpY; g.heading = this.yaw; g.player.root.rotation.set(0, this.yaw, 0);
    const moving = Math.hypot(current.x - g.itemPrevious.x, current.z - g.itemPrevious.z) / Math.max(dt, .001);
    g.speed = moving; g.accelerating = moving > .1; g.braking = false; g.steering = 0; g.acceleration = 0;
    this.walkClock += moving * dt; this.footstep += moving * dt;
    if (this.footstep > 2.3 && g.jumpY < .01) { this.footstep = 0; if (!g.muted) g.audio?.play('footstep', .35); }
    if (this.actions.idle) {
      this.locomotionBlend = THREE.MathUtils.damp(this.locomotionBlend, moving > .12 ? Math.min(1, moving / 2.7) : 0, 10, dt);
      this.animResume = Math.max(0, this.animResume - dt);
      if (!this.attack && this.animResume === 0) {
        this.actions.run.setEffectiveWeight(this.locomotionBlend);
        this.actions.idle.setEffectiveWeight(1 - this.locomotionBlend);
      }
    }
    this.actions.run.timeScale = this.attack ? 1 : this.actions.idle ? Math.max(.62, moving / 5) : moving / 5;
    this.mixer.update(dt);
    if (this.attack) {
      const attack = this.attack, result = advanceFootAttack(attack, dt);
      if (result.emit && !stunned) this.resolveAttack(attack);
      if (result.finished) {
        this.actions[attack.kind].fadeOut(.12);
        this.actions.run.reset().setEffectiveWeight(this.actions.idle ? this.locomotionBlend : 1).fadeIn(.12).play();
        if (this.actions.idle) { this.actions.idle.reset().setEffectiveWeight(1 - this.locomotionBlend).fadeIn(.12).play(); this.animResume = .12; }
        this.attack = null;
      }
    }
    const weaponType = this.attack?.kind === "shot" ? this.attack.weapon : this.weapon.type;
    this.handWeapon.setType(weaponType); this.viewWeapon.setType(weaponType); this.handWeapon.update(dt); this.viewWeapon.update(dt);
    g.items.collect(g.itemPrevious, current, g.health, ON_FOOT.height, g.maxHealth);
    g.coins.collect(g.itemPrevious, current, () => g.collectCoin(), .8);
    current.y = g.jumpY; g.player.root.updateMatrixWorld(true);
  }

  updateCamera(dt) {
    const g = this.game, camera = g.camera, position = g.player.root.position;
    const rotation = new THREE.Euler(this.pitch, this.cameraYaw, 0, 'YXZ');
    const first = this.view === 'first';
    camera.rotation.copy(rotation);
    const eye = position.clone().add(new THREE.Vector3(0, 1.73, 0));
    camera.position.copy(eye);
    if (!first) {
      const offset = new THREE.Vector3(.7, .65, this.orbitDistance).applyEuler(rotation);
      const ray = new THREE.Ray(eye, offset.clone().normalize()), hit = new THREE.Vector3(); let distance = offset.length();
      for (const box of g.cameraObstacles) if (ray.intersectBox(box, hit)) distance = Math.min(distance, Math.max(.4, eye.distanceTo(hit) - .25));
      camera.position.addScaledVector(ray.direction, distance); camera.position.y = Math.max(.3, camera.position.y);
    } else if (g.jumpY < .01) camera.position.y += Math.sin(this.walkClock * 2.8) * Math.min(.025, g.speed * .004);
    camera.fov = first ? 76 : 65; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    g.player.root.visible = !first; this.actor.visible = !first;
    this.handWeapon.root.visible = !first; this.viewRoot.visible = first;
    if (this.palm || this.hand) (this.palm || this.hand).getWorldPosition(this.handWeapon.root.position); else this.handWeapon.root.position.copy(eye);
    const weaponRotation = new THREE.Euler(this.attack?.kind === 'shot' ? this.pitch : 0, this.yaw, 0, 'YXZ');
    this.handWeapon.root.position.add(new THREE.Vector3(0, .12, -.025).applyEuler(weaponRotation));
    this.handWeapon.root.rotation.copy(weaponRotation); this.handWeapon.root.rotateX(this.handWeapon.recoil * .075);
    this.viewRoot.position.copy(camera.position); this.viewRoot.quaternion.copy(camera.quaternion);
    this.firstPerson.update(dt, { attack: this.attack, recoil: this.viewWeapon.recoil, walkClock: this.walkClock, speed: g.speed, aspect: camera.aspect });
    this.viewRoot.updateMatrixWorld(true);
    if (g.mode !== 'race') this.releaseInput();
  }

  disposeSources(sources) {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    for (const source of sources) (source.scene || source).traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of [].concat(node.material || [])) { materials.add(material); for (const value of Object.values(material)) if (value?.isTexture) textures.add(value); }
    });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
  }
  dispose() {
    this.disposed = true; this.reset();
    for (const entry of this.entries.values()) { entry.mixer.stopAllAction(); entry.mixer.uncacheRoot(entry.mixer.getRoot()); }
    const canvas = this.game.renderer.domElement; canvas.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); document.removeEventListener('pointerlockchange', this.lockChange);
    canvas.removeEventListener('lostpointercapture', this.lostCapture); canvas.removeEventListener('wheel', this.wheel); canvas.removeEventListener('contextmenu', this.contextMenu);
    this.disposeSources([this.actor, this.parked]); this.actor.removeFromParent(); this.parked.removeFromParent(); this.entries.clear(); this.loads.clear();
    this.handWeapon.dispose(); this.viewWeapon.dispose(); this.firstPerson.dispose();
  }
}
