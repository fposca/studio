import * as THREE from 'three';

export const EARTH_SPELL = Object.freeze({ windup: 1.55, duration: 2.75, radius: 2.3, damage: 24, cooldown: 6.8, range: 23 });

export function playEarthSpellSound(audio, erupt = false) {
  if (!audio) return;
  const now = audio.currentTime, duration = erupt ? .65 : .45;
  for (let i = 0; i < 2; i++) {
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = erupt ? (i ? 'sawtooth' : 'triangle') : 'sine';
    oscillator.frequency.setValueAtTime(erupt ? 72 + i * 34 : 160 + i * 80, now);
    oscillator.frequency.exponentialRampToValueAtTime(erupt ? 25 + i * 12 : 480 + i * 80, now + duration);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(erupt ? .06 : .045, now + .04);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain).connect(audio.bloomOutput || audio.destination);
    oscillator.start(now); oscillator.stop(now + duration + .02);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
}

// Fixed ground targets, pooled geometry and instanced debris. The spell only
// advances with gameplay time and disappears if its caster dies or the level resets.
export class NeonBloomEarthSpell {
  constructor(scene) {
    this.scene = scene; this.casts = []; this.resources = new Set();
    const keep = resource => { this.resources.add(resource); return resource; };
    this.ringGeometry = keep(new THREE.RingGeometry(.94, 1, 64));
    this.discGeometry = keep(new THREE.CircleGeometry(1, 64));
    this.stoneGeometry = keep(new THREE.CylinderGeometry(.12, .52, 1, 5, 1));
    this.debrisGeometry = keep(new THREE.IcosahedronGeometry(1, 0));
    const map = keep(new THREE.TextureLoader().load(new URL('../neonkart/assets/recoleta-stone-v1.webp', import.meta.url).href));
    map.colorSpace = THREE.SRGBColorSpace;
    this.stoneMaterial = keep(new THREE.MeshStandardMaterial({ map, color: 0x8c9a90, roughness: .92, emissive: 0x133622, emissiveIntensity: .3, transparent: true }));
    this.glowMaterial = keep(new THREE.MeshBasicMaterial({ color: 0x9dffc1, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    this.lineMaterial = keep(new THREE.LineBasicMaterial({ color: 0x90ffb4, transparent: true, opacity: .8, depthWrite: false, toneMapped: false }));
    this.dummy = new THREE.Object3D();
  }
  cast(caster, target) {
    const root = new THREE.Group(); root.name = 'Recoleta / hechizo de tierra';
    // Lock the location at the beginning; running away must reliably evade it.
    root.position.set(target.x, .035, target.z);
    const materials = [this.glowMaterial.clone(), this.glowMaterial.clone(), this.lineMaterial.clone(), this.stoneMaterial.clone()];
    const [glow, wash, lines, stone] = materials;
    wash.opacity = .065;
    const rune = new THREE.Mesh(this.ringGeometry, glow);
    rune.rotation.x = -Math.PI / 2; rune.scale.setScalar(EARTH_SPELL.radius); root.add(rune);
    const inner = new THREE.Mesh(this.ringGeometry, glow);
    inner.rotation.x = -Math.PI / 2; inner.position.y = .008; root.add(inner);
    const disc = new THREE.Mesh(this.discGeometry, wash);
    disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(EARTH_SPELL.radius); root.add(disc);
    const shock = new THREE.Mesh(this.ringGeometry, glow);
    shock.rotation.x = -Math.PI / 2; shock.position.y = .09; shock.visible = false; root.add(shock);
    const vertices = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      for (let j = 0; j < 3; j++) {
        const r = .35 + j * .58, next = r + .57, bend = a + (j % 2 ? .17 : -.17);
        vertices.push(Math.cos(a)*r, .02, Math.sin(a)*r, Math.cos(bend)*next, .02, Math.sin(bend)*next);
      }
    }
    // A broken luminous trail links the monster's feet to the marked ground.
    const dx = caster.root.position.x - target.x, dz = caster.root.position.z - target.z;
    const distance = Math.hypot(dx, dz), steps = Math.min(30, Math.ceil(distance / .7));
    for (let i = 0; i < steps; i++) {
      const t = i / steps, end = (i + .8) / steps, bend = Math.sin(i * 2.1) * .25;
      vertices.push(dx*t + bend, .025, dz*t, dx*end - bend, .025, dz*end);
    }
    const cracksGeometry = new THREE.BufferGeometry();
    cracksGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const cracks = new THREE.LineSegments(cracksGeometry, lines); root.add(cracks);
    const pillars = new THREE.InstancedMesh(this.stoneGeometry, stone, 9);
    const rubble = new THREE.InstancedMesh(this.debrisGeometry, stone, 18);
    pillars.instanceMatrix.setUsage(THREE.DynamicDrawUsage); rubble.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (const batch of [pillars, rubble]) { batch.frustumCulled = false; batch.visible = false; root.add(batch); }
    const spell = { caster, root, rune, inner, shock, glow, wash, lines, stone, pillars, rubble, age: 0, erupted: false, x: target.x, z: target.z, materials, cracksGeometry };
    this.casts.push(spell); this.scene.add(root); return spell;
  }
  update(dt, player, onErupt) {
    for (let index = this.casts.length - 1; index >= 0; index--) {
      const spell = this.casts[index];
      if (spell.caster.hp <= 0) { this.remove(index); continue; }
      spell.age += dt;
      if (spell.age >= EARTH_SPELL.duration) { this.remove(index); continue; }
      const charge = Math.min(1, spell.age / EARTH_SPELL.windup);
      spell.inner.scale.setScalar(EARTH_SPELL.radius * (.12 + charge * .8));
      spell.glow.opacity = .65 + Math.sin(spell.age * (8 + charge * 12)) * .25;
      spell.lines.opacity = .45 + charge * .5;
      spell.wash.opacity = .045 + charge * .065;
      if (spell.age < EARTH_SPELL.windup) continue;
      if (!spell.erupted) {
        spell.erupted = true;
        onErupt(spell, Math.hypot(player.x - spell.x, player.z - spell.z) <= EARTH_SPELL.radius);
      }
      const t = spell.age - EARTH_SPELL.windup;
      const rise = Math.min(1, t / .16), fade = Math.max(0, 1 - Math.max(0, t - .6) / .6);
      spell.pillars.visible = spell.rubble.visible = spell.shock.visible = true;
      spell.stone.opacity = fade; spell.glow.opacity = .9 * fade; spell.lines.opacity = fade;
      spell.wash.opacity = .12 * fade; spell.shock.scale.setScalar(EARTH_SPELL.radius * (1 + t * .55));
      for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 8, radius = i === 8 ? 0 : 1.15 + (i % 3) * .23;
        const height = (i === 8 ? 3.1 : 1.4 + (i % 3) * .4) * rise * fade;
        this.dummy.position.set(Math.cos(a) * radius, height * .5 - .15, Math.sin(a) * radius);
        this.dummy.rotation.set(Math.cos(a) * .2, a, Math.sin(a) * .22);
        this.dummy.scale.set(.85 + (i % 2) * .3, Math.max(.001, height), .8);
        this.dummy.updateMatrix(); spell.pillars.setMatrixAt(i, this.dummy.matrix);
      }
      for (let i = 0; i < 18; i++) {
        const a = i * 2.399, radius = .25 + t * (1.1 + i % 4 * .4), size = .09 + i % 3 * .04;
        this.dummy.position.set(Math.cos(a) * radius, Math.max(.05, .2 + t * (3.6 + i % 5 * .4) - 4.8 * t * t), Math.sin(a) * radius);
        this.dummy.rotation.set(t * 3 + i, a, t * 2);
        this.dummy.scale.set(size, size * .7, size * 1.2); this.dummy.updateMatrix(); spell.rubble.setMatrixAt(i, this.dummy.matrix);
      }
      spell.pillars.instanceMatrix.needsUpdate = spell.rubble.instanceMatrix.needsUpdate = true;
    }
  }
  remove(index) {
    const spell = this.casts[index]; this.scene.remove(spell.root);
    spell.cracksGeometry.dispose(); spell.pillars.dispose(); spell.rubble.dispose();
    spell.materials.forEach(material => material.dispose()); this.casts.splice(index, 1);
  }
  cancel(caster) { for (let i = this.casts.length - 1; i >= 0; i--) if (this.casts[i].caster === caster) this.remove(i); }
  reset() { while (this.casts.length) this.remove(this.casts.length - 1); }
  dispose() { this.reset(); this.resources.forEach(resource => resource.dispose()); }
}
