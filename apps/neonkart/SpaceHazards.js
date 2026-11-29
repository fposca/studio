import * as THREE from 'three';
import { sampleTrack } from './track.js';
import { groundHazardHit, flyingHazardHit } from './infernalHazardRules.js';
import { meteorPhase } from './spaceMeteorRules.js';

function meteorTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d'), pixels = c.createImageData(256, 256);
  let seed = 16042049;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = Math.floor(62 + random() * 52);
    pixels.data[i] = v - 5; pixels.data[i + 1] = v + 2; pixels.data[i + 2] = v + 14; pixels.data[i + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 55; i++) {
    const x = random() * 256, y = random() * 256, r = 2 + random() * 11;
    c.beginPath(); c.ellipse(x, y, r, r * (.5 + random() * .5), random() * Math.PI, 0, Math.PI * 2);
    c.strokeStyle = i % 4 ? '#121b2799' : '#b39bd366'; c.lineWidth = 1 + random() * 2; c.stroke();
  }
  for (let i = 0; i < 28; i++) {
    const x = random() * 256, y = random() * 256;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + random() * 26 - 13, y + random() * 27 - 13);
    c.strokeStyle = i % 3 ? '#253548cc' : '#a366d488'; c.lineWidth = .6 + random() * 1.2; c.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4; return texture;
}

// Resonance pads and traversing plasma spheres echo the final chapter's arena.
// All damage is routed through the game's existing protection and rival recovery rules.
export class SpaceHazards {
  constructor(scene, effects, { onPlayer, onRival, onSound }) {
    this.root = new THREE.Group(); this.root.name = 'NeonKart / resonancias orbitales'; scene.add(this.root);
    this.effects = effects; this.onPlayer = onPlayer; this.onRival = onRival; this.onSound = onSound;
    this.geometries = []; this.materials = []; this.textures = []; this.time = 0;
    const geo = g => (this.geometries.push(g), g), mat = m => (this.materials.push(m), m);
    const dark = mat(new THREE.MeshStandardMaterial({ color: 0x202b44, metalness: .8, roughness: .33 }));
    const pink = mat(new THREE.MeshBasicMaterial({ color: 0xdb85ff, toneMapped: false, side: THREE.DoubleSide }));
    const cyan = mat(new THREE.MeshBasicMaterial({ color: 0x8af3ff, toneMapped: false, side: THREE.DoubleSide }));
    const live = mat(new THREE.MeshBasicMaterial({ color: 0xc24fff, toneMapped: false, transparent: true, opacity: .64, depthWrite: false, side: THREE.DoubleSide }));
    const inner = geo(new THREE.CircleGeometry(1, 32)), outer = geo(new THREE.TorusGeometry(1, .045, 6, 48));
    this.pads = [.12, .27, .43, .58, .72, .88].map((progress, index) => {
      const { position } = sampleTrack(progress, [0, -5, 5, -5, 5, 0][index]);
      const root = new THREE.Group(); root.position.set(position.x, .02, position.z); this.root.add(root);
      const base = new THREE.Mesh(geo(new THREE.CylinderGeometry(3, 3.2, .14, 32)), dark); base.position.y = -.06; root.add(base);
      const disk = new THREE.Mesh(inner, live); disk.rotation.x = -Math.PI / 2; disk.scale.setScalar(2.7); disk.position.y = .035; root.add(disk);
      const ring = new THREE.Mesh(outer, pink); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(2.85); ring.position.y = .09; root.add(ring);
      const innerRing = new THREE.Mesh(geo(new THREE.TorusGeometry(2.15, .045, 6, 48)), cyan); innerRing.rotation.x = Math.PI / 2; innerRing.position.y = .1; root.add(innerRing);
      return { root, x: position.x, z: position.z, disk, ring, active: false, cooldown: 0, phase: index * .61 };
    });
    const orbBody = geo(new THREE.IcosahedronGeometry(1, 2)), orbRing = geo(new THREE.TorusGeometry(1.3, .065, 6, 28));
    this.orbs = [.2, .51, .81].map((progress, index) => {
      const path = sampleTrack(progress), root = new THREE.Group(); this.root.add(root);
      const sphere = new THREE.Mesh(orbBody, pink); root.add(sphere);
      const ring = new THREE.Mesh(orbRing, cyan); root.add(ring);
      return { path, root, index, age: index * 1.45, previous: new THREE.Vector3(), position: new THREE.Vector3(), cooldown: 0 };
    });
    const rockTexture = meteorTexture(); if (rockTexture) this.textures.push(rockTexture);
    const meteorRock = mat(new THREE.MeshStandardMaterial({ color: 0x9aa3b9, map: rockTexture, bumpMap: rockTexture,
      bumpScale: .24, metalness: .16, roughness: .9, flatShading: true, emissive: 0x32144a, emissiveIntensity: .28 }));
    const meteorSeam = mat(new THREE.LineBasicMaterial({ color: 0xb887ff, transparent: true, opacity: .48 }));
    const meteorGlow = mat(new THREE.MeshBasicMaterial({ color: 0x9156f6, transparent: true, opacity: .36,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    const meteorCyan = mat(new THREE.MeshBasicMaterial({ color: 0x9bedff, transparent: true, opacity: .45,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    const meteorRockGeo = geo(new THREE.IcosahedronGeometry(1.72, 1));
    const vertices = meteorRockGeo.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
      const rough = 1 + Math.sin(x * 9 + y * 13) * .08 + Math.cos(z * 12 - y * 6) * .06;
      vertices.setXYZ(i, x * rough, y * rough, z * rough);
    }
    meteorRockGeo.computeVertexNormals();
    const wireGeo = geo(new THREE.WireframeGeometry(meteorRockGeo));
    const tailGeo = geo(new THREE.ConeGeometry(1.35, 6, 12, 1, true));
    const innerTailGeo = geo(new THREE.ConeGeometry(.45, 7, 8, 1, true));
    const targetGeo = geo(new THREE.RingGeometry(2.75, 3.05, 48));
    const targetInnerGeo = geo(new THREE.RingGeometry(.35, .5, 32));
    const shockGeo = geo(new THREE.RingGeometry(1, 1.16, 48));
    const debrisGeo = geo(new THREE.IcosahedronGeometry(.34, 0));
    this.meteorDummy = new THREE.Object3D();
    this.meteors = [.09, .31, .53, .76, .91].map((progress, index) => {
      const target = new THREE.Group(); target.name = 'Zona de caida / meteorito'; this.root.add(target);
      const ring = new THREE.Mesh(targetGeo, meteorGlow); ring.rotation.x = -Math.PI / 2; ring.position.y = .055; target.add(ring);
      const cross = new THREE.Mesh(targetInnerGeo, meteorCyan); cross.rotation.x = -Math.PI / 2; cross.position.y = .075; target.add(cross);
      const flashMaterial = mat(new THREE.MeshBasicMaterial({ color: 0x8beaff, transparent: true, opacity: .7,
        depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      const shock = new THREE.Mesh(shockGeo, flashMaterial); shock.rotation.x = -Math.PI / 2; shock.position.y = .1; target.add(shock);
      const debris = new THREE.InstancedMesh(debrisGeo, meteorRock, 9); debris.frustumCulled = false; target.add(debris);
      const body = new THREE.Group(); body.name = 'Meteorito en descenso'; this.root.add(body);
      body.add(new THREE.Mesh(meteorRockGeo, meteorRock), new THREE.LineSegments(wireGeo, meteorSeam));
      const tail = new THREE.Mesh(tailGeo, meteorGlow); tail.position.y = 4.2; body.add(tail);
      const innerTail = new THREE.Mesh(innerTailGeo, meteorCyan); innerTail.position.y = 4.8; body.add(innerTail);
      return { progress, index, delay: 3.5 + index * 1.65, target, body, ring, cross, shock, debris,
        cycle: -1, impactCycle: -1, hitActors: new Set(), phase: 'waiting', x: 0, z: 0 };
    });
    this.meteorLight = new THREE.PointLight(0x8edfff, 0, 24, 2); scene.add(this.meteorLight);
    this.light = new THREE.PointLight(0xc66aff, 0, 18, 2); scene.add(this.light);
    this.reset();
  }
  reset() {
    this.time = 0; this.light.intensity = 0; this.meteorLight.intensity = 0;
    for (const pad of this.pads) { pad.cooldown = 0; pad.active = false; }
    for (const orb of this.orbs) { orb.age = orb.index * 1.45; orb.cooldown = 0; orb.root.visible = false; }
    for (const meteor of this.meteors) { meteor.cycle = -1; meteor.impactCycle = -1; meteor.hitActors.clear(); meteor.phase = 'waiting'; meteor.target.visible = false; meteor.body.visible = false; }
  }
  hit(actor, kind, position, source) {
    return actor.id === 'player' ? this.onPlayer(kind, position, source) : this.onRival(actor.id, kind, position, source);
  }
  update(dt, actors) {
    if (dt <= 0) return;
    this.time += dt;
    for (const pad of this.pads) {
      pad.cooldown = Math.max(0, pad.cooldown - dt);
      const active = (this.time + pad.phase) % 4.6 < 1.45;
      if (active && !pad.active) this.onSound('spaceCharge', pad.root.position);
      pad.active = active; pad.disk.visible = active; pad.disk.material.opacity = active ? .5 + Math.sin(this.time * 12) * .13 : 0;
      pad.ring.scale.setScalar(active ? 2.85 + Math.sin(this.time * 8) * .1 : 2.85);
      if (!active || pad.cooldown) continue;
      for (const actor of actors) if (groundHazardHit(pad, actor, 2.9, .8)) {
        if (this.hit(actor, 'resonance', new THREE.Vector3(pad.x, .2, pad.z), pad)) {
          this.effects.impact(new THREE.Vector3(pad.x, .3, pad.z), 'water');
          this.onSound('spaceImpact', pad.root.position); pad.cooldown = 1; break;
        }
      }
    }
    for (const orb of this.orbs) {
      orb.cooldown = Math.max(0, orb.cooldown - dt);
      const oldAge = orb.age, period = 5.8, flight = 1.8;
      orb.age = (orb.age + dt) % period;
      if (oldAge >= flight || orb.age >= flight || orb.age < oldAge) { orb.root.visible = false; continue; }
      const side = orb.index % 2 ? 1 : -1;
      const at = t => new THREE.Vector3(
        orb.path.position.x + orb.path.tangent.z * side * (-17 + 34 * t),
        2 + .7 * Math.sin(t * Math.PI),
        orb.path.position.z - orb.path.tangent.x * side * (-17 + 34 * t));
      orb.previous.copy(at(oldAge / flight)); orb.position.copy(at(orb.age / flight));
      orb.root.visible = true; orb.root.position.copy(orb.position); orb.root.rotation.z += dt * 4;
      if (orb.cooldown) continue;
      for (const actor of actors) if (flyingHazardHit(orb.previous, orb.position, actor, 1.65)) {
        if (this.hit(actor, 'plasma', orb.position.clone(), orb)) {
          this.effects.impact(orb.position, 'water'); this.onSound('spaceImpact', orb.position);
          orb.cooldown = .9; break;
        }
      }
    }
    const player = actors.find(actor => actor.id === 'player');
    let nearestMeteor = null, meteorDistance = 38 * 38;
    for (const meteor of this.meteors) {
      const state = meteorPhase(this.time, meteor.delay);
      if (state.cycle < 0) { meteor.target.visible = meteor.body.visible = false; continue; }
      if (meteor.cycle !== state.cycle) {
        meteor.cycle = state.cycle; meteor.hitActors.clear();
        const lanes = [-6, 0, 6];
        const { position } = sampleTrack(meteor.progress, lanes[(state.cycle + meteor.index) % lanes.length]);
        meteor.x = position.x; meteor.z = position.z;
        meteor.target.position.set(meteor.x, 0, meteor.z);
      }
      if (state.phase === 'falling' && meteor.phase !== 'falling') this.onSound('meteorFall', meteor.target.position);
      meteor.phase = state.phase;
      const visible = state.phase === 'warning' || state.phase === 'falling' || state.phase === 'impact';
      meteor.target.visible = visible; meteor.body.visible = state.phase === 'falling';
      meteor.ring.scale.setScalar(state.phase === 'warning' ? 1 + Math.sin(this.time * 11) * .1 : 1);
      meteor.cross.scale.setScalar(state.phase === 'warning' ? .9 + state.progress * .7 : 1.55);
      meteor.shock.visible = meteor.debris.visible = state.phase === 'impact';
      if (state.phase === 'falling') {
        meteor.body.position.set(meteor.x, 2 + 34 * Math.pow(1 - state.progress, 1.4), meteor.z);
        meteor.body.rotation.set(this.time * 2.8 + meteor.index, this.time * 1.9, this.time * 1.3);
      }
      if (state.phase === 'impact') {
        meteor.shock.scale.setScalar(1 + state.progress * 4.5);
        meteor.shock.material.opacity = .72 * (1 - state.progress);
        for (let i = 0; i < meteor.debris.count; i++) {
          const a = i * Math.PI * 2 / meteor.debris.count, spread = 1 + state.progress * (3 + i % 3);
          this.meteorDummy.position.set(Math.cos(a) * spread, .3 + Math.sin(state.progress * Math.PI) * (1 + i % 3), Math.sin(a) * spread);
          this.meteorDummy.rotation.set(a, this.time * 3 + i, a * 2);
          this.meteorDummy.scale.setScalar(Math.max(.01, 1 - state.progress)); this.meteorDummy.updateMatrix();
          meteor.debris.setMatrixAt(i, this.meteorDummy.matrix);
        }
        meteor.debris.instanceMatrix.needsUpdate = true;
        if (meteor.impactCycle !== state.cycle) {
          meteor.impactCycle = state.cycle;
          const point = new THREE.Vector3(meteor.x, .35, meteor.z);
          this.effects.impact(point, 'water'); this.onSound('meteorImpact', point);
        }
        const point = new THREE.Vector3(meteor.x, .35, meteor.z);
        for (const actor of actors) if (!meteor.hitActors.has(actor.id) && groundHazardHit(meteor, actor, 3.7, .9)) {
          meteor.hitActors.add(actor.id);
          this.hit(actor, 'meteor', point, meteor);
        }
      }
      if (player && (state.phase === 'falling' || state.phase === 'impact')) {
        const d = (player.to.x - meteor.x) ** 2 + (player.to.z - meteor.z) ** 2;
        if (d < meteorDistance) { nearestMeteor = meteor; meteorDistance = d; }
      }
    }
    this.meteorLight.intensity = nearestMeteor ? (nearestMeteor.phase === 'impact' ? 32 : 13) : 0;
    if (nearestMeteor) this.meteorLight.position.set(nearestMeteor.x, nearestMeteor.phase === 'impact' ? 2 : 7, nearestMeteor.z);
    let nearest = null, distance = 25 * 25;
    if (player) for (const orb of this.orbs) if (orb.root.visible) {
      const d = orb.position.distanceToSquared(player.to);
      if (d < distance) { nearest = orb; distance = d; }
    }
    this.light.intensity = nearest ? 14 : 0; if (nearest) this.light.position.copy(nearest.position);
  }
  dispose() {
    this.light.removeFromParent(); this.meteorLight.removeFromParent(); this.root.removeFromParent();
    for (const g of this.geometries) g.dispose(); for (const m of this.materials) m.dispose(); for (const t of this.textures) t.dispose();
  }
}
