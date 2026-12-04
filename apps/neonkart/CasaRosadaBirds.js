import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { flyingHazardHit } from './infernalHazardRules.js';
import { clearSignatureStatus, signatureMotion } from './kartSignatureRules.js';

// Urban race circuits share the warning, dive and weapon interactions. Keep the school safe.
export const URBAN_BIRD_CIRCUITS = Object.freeze(['casaRosada', 'city', 'caminito', 'floralis', 'puertoMadero', 'puertoMadryn', 'marDelPlata']);
export const PLAZA_BIRD_STATIONS = Object.freeze([.14, .31, .4, .58, .75, .88]);
export const BIRD_WARNING_SECONDS = 1.2;
const DIVE_SECONDS = 1.1;

// Shared, coloured geometry keeps each animated bird to three draw calls.
export function birdGeometries() {
  const part = (geometry, color, scale, position, rotation = [0, 0, 0]) => {
    const original = geometry; geometry = geometry.toNonIndexed(); original.dispose();
    geometry.scale(...scale); geometry.rotateX(rotation[0]); geometry.rotateY(rotation[1]); geometry.rotateZ(rotation[2]);
    geometry.translate(...position);
    const c = new THREE.Color(color), colors = [];
    for (let i = 0; i < geometry.attributes.position.count; i++) colors.push(c.r, c.g, c.b);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  };
  const sphere = (color, scale, position, rotation) => part(new THREE.SphereGeometry(1, 12, 8), color, scale, position, rotation);
  const merge = parts => { const result = mergeGeometries(parts); parts.forEach(g => g.dispose()); return result; };
  const body = [
    sphere(0x738492, [.34, .31, .66], [0, 0, 0]),
    sphere(0xc0c8c9, [.27, .23, .49], [0, -.13, .16]),
    sphere(0x386b65, [.23, .27, .28], [0, .22, .47]),
    sphere(0x647787, [.23, .24, .27], [0, .4, .63]),
    part(new THREE.ConeGeometry(.085, .31, 8), 0xc4aa77, [1, 1, 1], [0, .36, .98], [Math.PI / 2, 0, 0]),
  ];
  for (const side of [-1, 1]) {
    body.push(sphere(0xe4bd64, [.048, .05, .052], [side * .2, .43, .77]));
    body.push(sphere(0x10151a, [.025, .029, .032], [side * .225, .435, .785]));
    body.push(sphere(0x9c655b, [.035, .07, .17], [side * .13, -.3, -.1]));
  }
  for (let i = -2; i <= 2; i++) body.push(sphere(0x3c4856, [.095, .035, .39], [i * .095, -.01, -.68], [0, i * .08, 0]));
  const wing = [sphere(0x8997a0, [.66, .075, .32], [.54, 0, -.04])];
  for (let i = 0; i < 7; i++) {
    wing.push(sphere(i % 3 ? 0x536574 : 0x344351, [.105, .038, .41 + i * .018], [.52 + i * .15, -.01, -.14 - i * .07], [0, -.22 - i * .055, 0]));
  }
  wing.push(sphere(0xb8c2c5, [.49, .035, .075], [.57, .07, .12]));
  return { body: merge(body), wing: merge(wing) };
}

export class CasaRosadaBirds {
  constructor(scene, { onPlayer, onRival, onSound, onDefeat, onWarning }) {
    Object.assign(this, { onPlayer, onRival, onSound, onDefeat, onWarning });
    this.root = new THREE.Group(); this.root.name = 'NeonKart / palomas urbanas en picada'; scene.add(this.root);
    const geometries = birdGeometries();
    this.markerGeo = new THREE.RingGeometry(1.8, 2.2, 32).rotateX(-Math.PI / 2);
    this.geometries = [...Object.values(geometries), this.markerGeo];
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .76, side: THREE.DoubleSide });
    this.markerMaterial = new THREE.MeshBasicMaterial({ color: 0xffbb54, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.goal = new THREE.Vector3();
    this.birds = PLAZA_BIRD_STATIONS.map((progress, index) => {
      const origin = sampleTrack(progress, (index % 2 ? -1 : 1) * (TRACK_WIDTH / 2 + 2)).position;
      origin.y = 9 + index % 3;
      const holder = new THREE.Group(); holder.name = 'Paloma atacante ' + (index + 1); this.root.add(holder);
      const body = new THREE.Mesh(geometries.body, this.material); body.castShadow = true; holder.add(body);
      const wings = [-1, 1].map(side => {
        const wing = new THREE.Mesh(geometries.wing, this.material); wing.scale.x = side;
        wing.position.set(side * .16, .06, 0); wing.castShadow = true; holder.add(wing); return wing;
      });
      const marker = new THREE.Mesh(this.markerGeo, this.markerMaterial); this.root.add(marker);
      const actor = { kind: 'attackingBird', holder, loaded: true, gone: false, mode: 'fly', hitHeight: 0, hitRadius: 1.15 };
      return { actor, holder, wings, marker, origin, index, phase: 'patrol', elapsed: 0, cooldown: 0,
        previous: origin.clone(), start: origin.clone(), aim: origin.clone(), flapTime: index };
    });
    this.reset();
  }
  get actors() { return this.birds.map(bird => bird.actor); }
  reset() {
    this.time = this.attackRest = 0;
    for (const bird of this.birds) {
      clearSignatureStatus(bird.actor);
      bird.phase = 'patrol'; bird.elapsed = 0; bird.cooldown = 2 + bird.index * .3;
      bird.actor.gone = false; bird.actor.mode = 'fly'; bird.holder.visible = true; bird.marker.visible = false;
      bird.holder.position.copy(bird.origin); bird.previous.copy(bird.origin); bird.holder.rotation.set(0, 0, 0);
      bird.flapTime = bird.index;
    }
  }
  hit(actor) {
    const bird = this.birds.find(b => b.actor === actor);
    if (!bird || actor.gone) return false;
    actor.gone = true; actor.mode = 'fall'; bird.phase = 'down'; bird.elapsed = 0;
    bird.marker.visible = false; this.attackRest = 2.5;
    this.onDefeat?.(bird.holder.position.clone());
    return true;
  }
  retreat(bird) { bird.phase = 'retreat'; bird.elapsed = 0; bird.marker.visible = false; this.attackRest = 2; }
  update(dt, actors, now = this.time + dt) {
    if (!(dt > 0)) return;
    this.time = now; this.attackRest = Math.max(0, this.attackRest - dt);
    const player = actors.find(actor => actor.id === 'player');
    let committed = this.birds.some(b => b.phase === 'warning' || b.phase === 'dive');
    for (const bird of this.birds) {
      if (!bird.holder.visible) continue;
      const aiDt = dt * signatureMotion(bird.actor, this.time);
      bird.previous.copy(bird.holder.position); bird.elapsed += aiDt; bird.flapTime += aiDt;
      bird.cooldown = Math.max(0, bird.cooldown - aiDt);
      if (bird.phase === 'down') {
        bird.holder.position.y -= dt * 6; bird.holder.rotation.z += dt * 4;
        if (bird.elapsed > 1.6 || bird.holder.position.y < .3) bird.holder.visible = false;
        continue;
      }
      if (bird.phase === 'patrol') {
        this.goal.set(Math.sin(this.time * .7 + bird.index) * 4, Math.sin(this.time * 1.5 + bird.index) * .6, Math.cos(this.time * .7 + bird.index) * 4).add(bird.origin);
        bird.holder.lookAt(this.goal); bird.holder.position.lerp(this.goal, 1 - Math.exp(-aiDt * 1.5));
        if (player && !committed && !this.attackRest && !bird.cooldown && aiDt > 0) {
          const dx = bird.holder.position.x - player.to.x, dz = bird.holder.position.z - player.to.z;
          const vx = player.to.x - player.from.x, vz = player.to.z - player.from.z;
          const distance = Math.hypot(dx, dz);
          if (distance < 46 && distance > 10 && (Math.hypot(vx, vz) < dt || dx * vx + dz * vz >= 0)) {
            bird.phase = 'warning'; bird.elapsed = 0; committed = true;
            this.onSound?.('birdWarning', bird.holder.position); this.onWarning?.();
          }
        }
      } else if (bird.phase === 'warning') {
        if (!player) { this.retreat(bird); continue; }
        bird.aim.copy(player.to);
        const vx = (player.to.x - player.from.x) / dt, vz = (player.to.z - player.from.z) / dt;
        const lead = Math.min(.75, 24 / Math.max(1, Math.hypot(vx, vz)));
        bird.aim.x += vx * lead; bird.aim.z += vz * lead; bird.aim.y = 1.05;
        bird.holder.position.y = THREE.MathUtils.damp(bird.holder.position.y, 6.5, 2, aiDt);
        bird.holder.lookAt(bird.aim); bird.marker.visible = true;
        bird.marker.position.set(bird.aim.x, .17, bird.aim.z); bird.marker.scale.setScalar(1 + Math.sin(this.time * 13) * .1);
        if (bird.elapsed >= BIRD_WARNING_SECONDS) {
          bird.phase = 'dive'; bird.elapsed = 0; bird.start.copy(bird.holder.position);
          this.onSound?.('birdDive', bird.holder.position);
        }
      } else if (bird.phase === 'dive') {
        const progress = Math.min(1, bird.elapsed / DIVE_SECONDS);
        bird.holder.position.lerpVectors(bird.start, bird.aim, progress); bird.holder.lookAt(bird.aim);
        if (aiDt > 0) for (const actor of actors) {
          if (!flyingHazardHit(bird.previous, bird.holder.position, actor, 1.45)) continue;
          if (actor.id === 'player') this.onPlayer?.('bird', bird.holder.position.clone());
          else this.onRival?.(actor.id, 'bird', bird.holder.position.clone());
          this.retreat(bird); break;
        }
        if (bird.phase === 'dive' && progress >= 1) this.retreat(bird);
      } else if (bird.phase === 'retreat') {
        bird.holder.lookAt(bird.origin); bird.holder.position.lerp(bird.origin, 1 - Math.exp(-aiDt * 1.1));
        if (bird.elapsed > 3) { bird.phase = 'patrol'; bird.cooldown = 8; }
      }
      bird.wings.forEach((wing, index) => {
        wing.rotation.z = (index ? 1 : -1) * (.13 + Math.sin(bird.flapTime * (bird.phase === 'dive' ? 6 : 13)) * (bird.phase === 'dive' ? .12 : .55));
      });
    }
  }
  dispose() {
    this.root.removeFromParent(); this.geometries.forEach(geometry => geometry.dispose());
    this.material.dispose(); this.markerMaterial.dispose();
  }
}

