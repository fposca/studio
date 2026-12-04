import * as THREE from 'three';
import { nearestTrack, sampleTrack } from './track.js';
import { NEONBURGUER_LOT } from './neonBurguerAccess.js';

// The guide frames real scene objects; no second renderer or heavyweight assets.
export class KartTutorialDirector {
  constructor(game) {
    this.game = game; this.focus = new THREE.Vector3(); this.eye = new THREE.Vector3();
    this.look = new THREE.Vector3(); this.destination = new THREE.Vector3(); this.previous = new THREE.Vector3();
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.85, 48),
      new THREE.MeshBasicMaterial({ color: 0x8cf5df, side: THREE.DoubleSide, transparent: true, opacity: .8, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; game.scene.add(this.ring); this.reset();
  }
  reset() { this.prepared = -1; this.phaseKey = ''; this.age = 0; this.cameraStarted = false; this.ring.visible = false; }
  stopInput() {
    const g = this.game;
    g.keys.clear(); g.setJoystick(0, 0); for (const key in g.touch) g.touch[key] = false;
    g.accelerating = false; g.braking = false; g.steering = 0; g.onFoot.releaseInput(); g.orb.cancel();
  }
  place(x, z, heading = 0) {
    const g = this.game;
    g.player.root.position.set(x, 0, z); g.player.root.rotation.set(0, heading, 0); g.heading = heading;
    g.itemPrevious.copy(g.player.root.position); g.speed = 0; g.acceleration = 0; g.jumpY = 0; g.verticalSpeed = 0;
    g.recoil.reset(); g.collisions.reset(); g.cameraRig.reset(heading);
    g.player.root.updateMatrixWorld(true);
  }
  prepare() {
    const g = this.game, step = g.tutorial.current, id = step.id;
    this.stopInput(); g.flash = ''; g.goRemaining = 0;
    if (['welcome', 'drive', 'brake', 'turn', 'jump', 'camera', 'fire', 'exit'].includes(id)) {
      this.place(-22, id === 'welcome' ? 47 : -20); g.items.inventory.boostRemaining = 0;
    }
    if (id === 'coin' || id === 'crate') {
      const target = id === 'coin' ? g.coins.coins.find(c => c.kind === 'ground') : g.items.crates[1];
      const path = sampleTrack(nearestTrack(target.x, target.z).progress);
      if (id === 'coin') { target.collected = false; g.coins.update(0); this.coin = target; }
      else { target.cooldown = 0; g.items.tick(0); this.box = target; }
      this.place(target.x - path.tangent.x * 8, target.z - path.tangent.z * 8, path.heading);
    }
    if (id === 'perks') this.place(-22, 47);
    if (id === 'fire') { g.items.inventory.stock.shrapnel = 3; g.items.inventory.selectedType = 'shrapnel'; g.items.inventory.cooldown = 0; }
    if (id === 'exit') { g.cameraRig.mode = 'chase'; void g.onFoot.load().catch(() => {}); }
    if (id === 'mission') {
      // A rehearsal beacon uses the real interaction without starting combat.
      g.footMission.reset(); g.footMission.position.set(-27, 0, -30);
      g.footMission.root.position.set(-27, .035, -30);
      this.place(-27, -27); g.onFoot.yaw = 0; g.onFoot.view = 'third'; g.onFoot.centerLook();
    }
    if (id === 'enter') {
      const p = g.onFoot.parked.position;
      this.place(p.x + Math.max(2.4, g.onFoot.halfWidth + .6), p.z, g.onFoot.parked.rotation.y);
      g.onFoot.yaw = g.heading;
    }
    if (id === 'shopIntro') this.place(22, NEONBURGUER_LOT.entryZ - 24, Math.PI);
    if (id === 'shop') { this.place(NEONBURGUER_LOT.windowX, NEONBURGUER_LOT.windowZ, Math.PI); g.shopVisits = 0; }
    if (id === 'finish') {
      this.place(-22, 47); g.stage = 0; g.lap = 0; g.raceCrossings = 0;
      g.items.inventory.boostRemaining = 0; g.cameraRig.mode = 'chase';
    }
    this.previous.copy(g.player.root.position); this.prepared = g.tutorial.index;
  }
  returnFromShop() {
    const g = this.game;
    if (g.tutorial.current.id !== 'shop') return;
    this.stopInput();
    if (g.onFoot.active) g.onFoot.reset();
    this.place(-22, 47); g.stage = 0; g.lap = 0; g.raceCrossings = 0;
    g.cameraRig.mode = 'chase'; this.previous.copy(g.player.root.position);
    g.tutorial.event('shop');
    g.flash = 'VISITA COMPLETADA / DE VUELTA EN LA PISTA'; g.flashUntil = g.time + 3;
  }
  sync() {
    const g = this.game;
    if (!g.tutorial || !['race', 'pause'].includes(g.mode)) { this.ring.visible = false; return; }
    if (this.prepared !== g.tutorial.index) this.prepare();
    const key = g.tutorial.index + ':' + g.tutorial.phase;
    if (this.phaseKey !== key) {
      this.phaseKey = key; this.cameraStarted = false;
      if (g.tutorial.held) this.stopInput();
    }
    this.ring.visible = ['coin', 'crate', 'mission', 'shop'].includes(g.tutorial.current.id) && !['complete', 'next'].includes(g.tutorial.phase);
    if (g.tutorial.current.id === 'mission') g.footMission.root.visible = true;
    else g.footMission.root.visible = false;
  }
  action(action) {
    const g = this.game, t = g.tutorial;
    if (g.mode !== 'race') return;
    if (action === 'startNext' && t.phase === 'next' && t.next()) {
      this.sync(); t.begin();
      this.stopInput(); g.speed = t.current.id === 'brake' ? 9 : 0;
      g.cameraRig.reset(g.heading); this.previous.copy(g.player.root.position);
    }
    else if (action === 'next') { this.observe(0); t.next(); }
    else if (action === 'review') t.review();
    else if (action === 'begin' && t.begin()) {
      this.stopInput(); g.speed = t.current.id === 'brake' ? 9 : 0;
      g.cameraRig.reset(g.heading); this.previous.copy(g.player.root.position);
    }
    this.sync(); g.clock.getDelta(); g.emit();
  }
  observe(dt, feedbackDt = dt) {
    const g = this.game, before = g.tutorial.phase, distance = this.previous.distanceTo(g.player.root.position);
    g.tutorial.observe({ dt, feedbackDt, speed: Math.abs(g.speed), braking: g.braking, steer: g.steering,
      jumped: g.jumpY > .12, grounded: g.jumpY <= .01, attacking: Boolean(g.onFoot.attack), distance, onFoot: g.onFoot.active });
    if (!g.tutorial.held && g.tutorial.current.id === 'fire' && !g.items.inventory.stock.shrapnel) {
      g.items.inventory.stock.shrapnel = 3;
      g.items.inventory.selectedType = 'shrapnel';
    }
    this.previous.copy(g.player.root.position);
    if (before !== g.tutorial.phase) { this.sync(); g.emit(); }
  }
  updateCamera(dt) {
    const g = this.game, step = g.tutorial.current;
    this.sync();
    if (!g.tutorial.held || !['race', 'pause'].includes(g.mode)) return false;
    if (g.tutorial.phase === 'next') { g.cameraRig.enabled = false; return true; }
    g.coins.update(dt);
    if (step.id === 'mission') g.footMission.visual.update(dt, { near: true, onFoot: true, channeling: false, progress: 0, distance: 3, camera: g.camera });
    this.age += g.mode === 'pause' ? 0 : dt;
    const target = step.focus;
    this.focus.copy(target === 'parked' ? g.onFoot.parked.position : g.player.root.position); this.focus.y += 1.1;
    let offset = [7, 4, 9];
    if (target === 'avenue') { this.focus.set(-7, 7, -8); offset = [-30, 25, 47]; }
    if (target === 'coin' && this.coin) { this.focus.set(this.coin.x, this.coin.y, this.coin.z); offset = [4, 2.5, 5]; }
    if (target === 'crate' && this.box) { this.focus.set(this.box.x, 1, this.box.z); offset = [4.6, 2.8, 5.5]; }
    if (target === 'mission') { this.focus.copy(g.footMission.position); this.focus.y = 1.4; offset = [6, 4.5, 7]; }
    if (target === 'shop') { this.focus.set(NEONBURGUER_LOT.x, 4.5, NEONBURGUER_LOT.z); offset = [-26, 12, -23]; }
    if (target === 'shopWindow') { this.focus.set(NEONBURGUER_LOT.windowX - 3, 2, NEONBURGUER_LOT.windowZ); offset = [16, 5, 14]; }
    if (target === 'player') offset = [4, 2.2, -5];
    const marker = step.id === 'shop' ? g.player.root.position : this.focus;
    this.ring.position.set(marker.x, .08, marker.z);
    this.ring.scale.setScalar(1 + Math.sin(this.age * 2) * .06);
    this.destination.copy(this.focus).add(new THREE.Vector3(...offset));
    // Portrait framing leaves the object above the readable lesson sheet.
    if (g.camera.aspect < .85) this.focus.y -= target === 'avenue' || target === 'shop' ? 7 : target === 'shopWindow' ? 4 : 2;
    if (!this.cameraStarted) { this.eye.copy(g.camera.position); this.look.copy(this.focus); this.cameraStarted = true; }
    const blend = 1 - Math.exp(-Math.max(dt, .001) * 4);
    this.eye.lerp(this.destination, blend); this.look.lerp(this.focus, blend);
    g.cameraRig.enabled = false; g.camera.position.copy(this.eye); g.camera.lookAt(this.look);
    g.camera.fov = 53; g.camera.updateProjectionMatrix(); g.camera.updateMatrixWorld(true);
    g.player.root.visible = true; g.cockpit.root.visible = false;
    g.onFoot.viewRoot.visible = false; g.onFoot.handWeapon.root.visible = false;
    if (g.onFoot.active) g.onFoot.actor.visible = true;
    g.fillLight.position.copy(g.player.root.position).add(new THREE.Vector3(0, 5, 3));
    return true;
  }
  dispose() { this.ring.geometry.dispose(); this.ring.material.dispose(); this.ring.removeFromParent(); }
}
