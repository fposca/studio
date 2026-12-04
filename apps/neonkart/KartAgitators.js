import * as THREE from 'three';
import { KartSoundBarrier } from './KartSoundBarrier.js';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { VENDEAJO_HEALTH, damageVendeajo, newVendeajoState, roadblockContact } from './kartVendeajoRules.js';

export const AGITATOR_CIRCUITS = Object.freeze(['casaRosada', 'city', 'caminito', 'floralis', 'puertoMadero', 'puertoMadryn', 'marDelPlata']);
const names = ['abuela-agitadora', 'bruja-agita', 'gorda-agitadora', 'gordo-agitador',
  'linyera-agita', 'viejo-agitador', 'villero-agitador'];
const modelUrls = [
  new URL('./models/web/abuela-agitadora.glb', import.meta.url).href,
  new URL('./models/web/bruja-agita.glb', import.meta.url).href,
  new URL('./models/web/gorda-agitadora.glb', import.meta.url).href,
  new URL('./models/web/gordo-agitador.glb', import.meta.url).href,
  new URL('./models/web/linyera-agita.glb', import.meta.url).href,
  new URL('./models/web/viejo-agitador.glb', import.meta.url).href,
  new URL('./models/web/villero-agitador.glb', import.meta.url).href,
];
const musicUrl = new URL('../../src/assets/neonboy-animaciones/neonkart/enemigos/marcha-agitadores.mp3', import.meta.url).href;
const halfWidth = TRACK_WIDTH / 2 - 1.1;
const lanePositions = [-.76, -.51, -.26, 0, .26, .51, .76];

function inPlaceClip(source) {
  const clip = source.clone();
  for (const track of clip.tracks) {
    if (!/(Hips|Root)\.position$/.test(track.name)) continue;
    const y = track.values[1];
    for (let index = 0; index < track.values.length; index += 3) {
      track.values[index] = 0;
      track.values[index + 1] = y;
      track.values[index + 2] = 0;
    }
  }
  return clip;
}

export class KartAgitators {
  static supports(circuit) { return AGITATOR_CIRCUITS.includes(circuit); }
  static get modelUrls() { return modelUrls; }

  constructor(scene, callbacks = {}) {
    Object.assign(this, callbacks);
    this.root = new THREE.Group();
    this.root.name = 'Tumulto / corte de calle';
    this.root.visible = false;
    scene.add(this.root);
    this.barrier = new KartSoundBarrier(halfWidth, true);
    // The curtain faces the approaching karts, at the same plane as the roadblock collision.
    this.barrier.root.rotation.y = Math.PI;
    this.root.add(this.barrier.root);
    this.state = newVendeajoState();
    this.actor = { kind:'agitators', holder:this.root, gone:true, mode:'walk',
      hitRadius: Math.min(halfWidth, 4.6), hitHeight:1.4, halfWidth, tangent:null };
    this.loaded = false;
    this.members = [];
    this.time = 0;
    this.contactSerial = 0;
    this.flightTime = 0;
    this.animationElapsed = 0;
    this.music = new Audio(musicUrl);
    this.music.preload = 'none';
    this.music.loop = true;
    this.music.volume = 0;
    this.healthBar = new THREE.Group();
    this.healthBar.position.set(0, 3.4, -1.5);
    this.root.add(this.healthBar);
    this.healthGeometry = new THREE.BoxGeometry(.85, .14, .06);
    this.healthMaterial = new THREE.MeshBasicMaterial({color:0xffb767, depthTest:false, toneMapped:false});
    this.healthSegments = [];
    for (let i=0; i<VENDEAJO_HEALTH; i++) {
      const segment = new THREE.Mesh(this.healthGeometry, this.healthMaterial);
      segment.position.x = (i-1)*1.02;
      this.healthBar.add(segment);
      this.healthSegments.push(segment);
    }
  }

  attach(sources) {
    if (sources.length !== names.length || this.loaded) throw Error('Modelos del tumulto incompletos');
    sources.forEach((source, index) => {
      const model = source.scene;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      if (size.y < .001) throw Error('Personaje agitador vacío: ' + names[index]);
      const scale = Math.min(1.95 / size.y, 1.6 / Math.max(size.x,size.z));
      const holder = new THREE.Group();
      holder.position.set(lanePositions[index] * halfWidth, 0, .45 + (index % 2) * .65);
      const orient = new THREE.Group();
      orient.rotation.y = Math.PI;
      const normalized = new THREE.Group();
      normalized.scale.setScalar(scale);
      normalized.position.set(-(box.min.x+box.max.x)*.5*scale, -box.min.y*scale, -(box.min.z+box.max.z)*.5*scale);
      normalized.add(model); orient.add(normalized); holder.add(orient); this.root.add(holder);
      model.traverse(object => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
        for (const material of [].concat(object.material || [])) material.side = THREE.FrontSide;
      });
      const mixer = source.animations.length ? new THREE.AnimationMixer(model) : null;
      mixer?.clipAction(inPlaceClip(source.animations[0])).play();
      this.members.push({holder, mixer, model, initial:holder.position.clone(), velocity:new THREE.Vector3()});
    });
    this.loaded = true;
  }

  reset() {
    this.state = newVendeajoState();
    this.root.visible = false;
    this.actor.gone = true;
    this.barrier.reset();
    this.healthBar.visible = true;
    this.healthSegments.forEach(segment => { segment.visible = true; });
    this.contactSerial = 0;
    this.flightTime = 0;
    this.animationElapsed = 0;
    for (const member of this.members) {
      member.holder.position.copy(member.initial);
      member.holder.rotation.set(0,0,0);
      member.mixer?.setTime(0);
    }
    this.music.pause();
    this.music.currentTime = 0;
  }

  spawn() {
    if (!this.loaded || this.state.phase !== 'waiting') return false;
    // The blockade is on the first lap, away from the start gantry and shop.
    const path = sampleTrack(.39);
    this.root.position.copy(path.position);
    this.root.rotation.set(0, path.heading, 0);
    this.tangent = path.tangent;
    this.actor.tangent = path.tangent;
    this.state.phase = 'active';
    this.actor.gone = false;
    this.root.visible = true;
    this.onSpawn?.();
    return true;
  }

  hit(kind, token, time) {
    if (!damageVendeajo(this.state, kind, token, time)) return false;
    this.healthSegments.forEach((segment,index) => { segment.visible = index < this.state.health; });
    this.barrier.hit(this.state.health, VENDEAJO_HEALTH);
    this.onHit?.(this.state.health, kind, this.root.position);
    if (this.state.phase === 'destroyed') {
      this.actor.gone = true;
      this.barrier.root.visible = false;
      this.healthBar.visible = false;
      this.music.pause();
      this.flightTime = 0;
      this.members.forEach((member,index) => {
        const side = lanePositions[index];
        member.velocity.set(side * 9 + (index % 2 ? 1.5 : -1.5), 7.5 + (index % 3) * 1.4,
          (index % 2 ? 5 : -4));
      });
      this.onDestroy?.(this.root.position);
    }
    return true;
  }

  blockPlayer(from, to, speed, time) {
    if (this.state.phase !== 'active') return null;
    const contact = roadblockContact(from, to, this.root.position, this.tangent, halfWidth);
    if (!contact) return null;
    const ram = Math.abs(speed) > 2.5;
    if (ram) this.hit('ram', 'ram:' + (++this.contactSerial), time);
    return {...contact, hit:ram, speed:Math.max(0,speed*.18)};
  }

  update(dt, player) {
    if (dt <= 0) return;
    if (this.state.phase === 'active') {
      this.barrier.update(dt);
      const distance = this.root.position.distanceToSquared(player);
      this.animationElapsed += dt;
      const interval = distance < 45*45 ? 0 : distance < 100*100 ? 1/12 : 1/5;
      if (this.animationElapsed >= interval) {
        for (const member of this.members) member.mixer?.update(this.animationElapsed);
        this.animationElapsed = 0;
      }
    } else if (this.state.phase === 'destroyed' && this.root.visible) {
      this.flightTime += dt;
      for (const member of this.members) {
        member.holder.position.addScaledVector(member.velocity, dt);
        member.velocity.y -= 15 * dt;
        member.holder.rotation.z += dt * (member.velocity.x > 0 ? 2.4 : -2.4);
        member.holder.rotation.x += dt * 1.3;
      }
      if (this.flightTime > 2.5) this.root.visible = false;
    }
  }

  updateAudio(player, active, muted, volume) {
    const audible = active && !muted && this.state.phase === 'active' && volume > 0;
    const distance = this.root.position.distanceTo(player);
    if (!audible || distance > 95) {
      if (!this.music.paused) this.music.pause();
      return;
    }
    this.music.volume = THREE.MathUtils.clamp((1-distance/95)*.55*volume, 0, 1);
    if (this.music.paused) this.music.play().catch(() => {});
  }

  dispose() {
    this.music.pause();
    this.music.removeAttribute('src');
    this.music.load();
    const geometries = new Set(), materials = new Set(), textures = new Set();
    for (const member of this.members) {
      member.mixer?.stopAllAction();
      if (member.mixer) member.mixer.uncacheRoot(member.model);
      member.model.traverse(object => {
        if (!object.isMesh) return;
        geometries.add(object.geometry);
        for (const material of [].concat(object.material || [])) {
          materials.add(material);
          for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
        }
      });
    }
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    textures.forEach(texture => texture.dispose());
    this.healthGeometry.dispose();
    this.healthMaterial.dispose();
    this.barrier.dispose();
    this.root.removeFromParent();
  }
}