import { footWeaponDamage } from './kartFootWeapons.js';
import * as THREE from 'three';
import { KartPolice } from './KartPolice.js';
import { newPoliceState } from './kartThreatRules.js';
import { newReinforcementState, queueReinforcement, advanceReinforcement, escapeReinforcement,
  REINFORCEMENT_HITS, REINFORCEMENT_NAMES } from './kartReinforcementRules.js';

const definitions = {
  fbiCar: { url: new URL('./models/web/fbi-car.glb', import.meta.url).href,
    name: 'FBI / vehículo de intercepción', height: 2.5, length: 4.7,
    health: REINFORCEMENT_HITS, siren: true, roofHeight: 2.2, gunHeight: 1.1,
    shotInterval: 1.7, shotRange: 40, bulletSpeed: 72, maxSpeed: 50, ramSpeed: 54, ramBonus: 16, hitRadius: 1.65 },
  armyTank: { url: new URL('./models/web/ejercito-tanque.glb', import.meta.url).href,
    name: 'Ejército / tanque de persecución', height: 3.1, length: 5.8,
    health: REINFORCEMENT_HITS, siren: false, extraGuns: false, gunHeight: 1.65,
    shotInterval: 3.2, shotRange: 44, bulletSpeed: 57, bulletSize: .18, bulletColor: 0xff9c42,
    maxSpeed: 46, ramSpeed: 49, ramBonus: 17, hitRadius: 2.05, shotSound: 'tankShot' },
};

function disposeModel(model) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  model.traverse(object => {
    if (!object.isMesh) return;
    geometries.add(object.geometry);
    for (const material of [].concat(object.material || [])) {
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
}

export class KartReinforcements {
  constructor(scene, items, loader, callbacks = {}) {
    Object.assign(this, callbacks);
    this.loader = loader; this.disposed = false; this.loads = new Map(); this.state = newReinforcementState();
    this.vehicles = Object.fromEntries(Object.entries(definitions).map(([kind, profile]) => {
      const vehicle = new KartPolice(scene, items, {
        onSpawn: () => this.onSpawn?.(kind),
        onPlayerRam: (actor, token) => this.onPlayerRam?.(actor, `${kind}:${token}`),
        onEnemyRam: side => this.onEnemyRam?.(kind, side),
        onBullet: position => this.onBullet?.(kind, position),
        onSound: (event, position) => this.onSound?.(event, position),
        onHit: () => this.onHit?.(kind, vehicle.state.health),
        onDefeat: () => {
          this.defeated(kind);
          this.onDefeat?.(kind);
        },
        onEscape: () => { escapeReinforcement(this.state, kind); this.onEscape?.(kind); },
      }, { ...profile, kind, autoSpawn: false } );
      return [kind, vehicle];
    }));
    this.reset();
  }

  get blocksPolice() { return this.state.phase !== 'idle'; }
  get activeVehicles() { return Object.values(this.vehicles).filter(vehicle => vehicle.active); }
  get actors() { return Object.values(this.vehicles).map(vehicle => vehicle.actor); }
  get roots() { return Object.values(this.vehicles).flatMap(vehicle => [vehicle.root, vehicle.bulletRoot]); }
  get status() {
    const { phase, kind, remaining } = this.state;
    return { phase, kind, remaining, health: phase === 'active' ? this.vehicles[kind].state.health : 0, maximum: REINFORCEMENT_HITS };
  }

  ensureLoaded(kind) {
    const vehicle = this.vehicles[kind];
    if (!vehicle || vehicle.actor.loaded || this.loads.has(kind)) return this.loads.get(kind);
    const profile = definitions[kind];
    const pending = this.loader.loadAsync(profile.url).then(source => {
      if (this.disposed) { disposeModel(source.scene); return; }
      const model = source.scene;
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model), size = bounds.getSize(new THREE.Vector3());
      if (size.y < .001) { disposeModel(model); throw Error('Vehículo vacío'); }
      const scale = Math.min(profile.height / size.y, profile.length / Math.max(size.x, size.z));
      // Use the normalized GLB footprint for bumper and side contact.
      vehicle.profile.body = { length: Math.max(size.x, size.z) * scale, width: Math.min(size.x, size.z) * scale };
      const normalize = new THREE.Group(), orientation = new THREE.Group();
      normalize.scale.setScalar(scale);
      normalize.position.set(-(bounds.min.x + bounds.max.x) * .5 * scale, -bounds.min.y * scale, -(bounds.min.z + bounds.max.z) * .5 * scale);
      normalize.add(model); orientation.add(normalize);
      orientation.rotation.y = size.x > size.z ? -Math.PI / 2 : Math.PI;
      vehicle.root.add(orientation); vehicle.model = orientation;
      model.traverse(object => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; } });
      vehicle.beacons.forEach((beacon, i) => beacon.bulb.position.set(i ? .48 : -.48, size.y * scale + .08, .15));
      vehicle.actor.loaded = true;
      this.onLoaded?.(kind);
    }).catch(error => {
      this.loads.delete(kind);
      console.warn(`NeonKart: no se pudo cargar ${REINFORCEMENT_NAMES[kind]}`, error);
      if (!this.disposed && this.state.phase === 'waiting' && this.state.kind === kind)
        Object.assign(this.state, { phase: 'cooldown', kind: null, remaining: 12 });
    });
    this.loads.set(kind, pending);
    return pending;
  }

  defeated(kind) {
    if (!queueReinforcement(this.state, kind)) return false;
    if (this.state.phase === 'waiting') { this.ensureLoaded(this.state.kind); this.onIncoming?.(this.state.kind); }
    return true;
  }

  hit(kind, token, weapon) { return this.vehicles[kind]?.hit(token, weapon === "orb" ? 2 : footWeaponDamage(weapon)) ?? false; }

  update(dt, context) {
    if (dt <= 0) return;
    const kind = advanceReinforcement(this.state, dt, this.vehicles[this.state.kind]?.actor.loaded);
    if (kind) {
      const vehicle = this.vehicles[kind];
      vehicle.state = newPoliceState(REINFORCEMENT_HITS);
      vehicle.state.phase = 'chase';
      vehicle.spawn(context.player, context.speed);
    }
    for (const vehicle of Object.values(this.vehicles))
      vehicle.update(dt, { ...context, allowSpawn: false });
  }

  sirenLevel(player) {
    const fbi = this.vehicles.fbiCar;
    return fbi.active ? Math.max(0, 1 - fbi.root.position.distanceTo(player) / 85) : 0;
  }

  reset() {
    this.state = newReinforcementState();
    for (const vehicle of Object.values(this.vehicles)) vehicle.reset();
  }

  dispose() {
    this.disposed = true;
    for (const vehicle of Object.values(this.vehicles)) {
      if (vehicle.model) disposeModel(vehicle.model);
      vehicle.dispose();
    }
  }
}
