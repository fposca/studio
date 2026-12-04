import * as THREE from 'three';
import { NeonBloomBlood } from './NeonBloomBlood.js';
import { combatBuilder } from '../neonkart/kartCombatGeometry.js';
import { createBloomGrenadeModel } from './NeonBloomGrenadeModel.js';
import { NeonBloomGrenadeBlast } from './NeonBloomGrenadeBlast.js';

// Fixed-size particle buffers and shared projectile geometry keep shotgun bursts cheap.
class ParticlePool {
  constructor(scene, keep, count, smoke = false) {
    this.count = count; this.cursor = 0; this.smoke = smoke;
    this.items = Array.from({ length: count }, () => ({ life: 0 }));
    this.geometry = keep(new THREE.BufferGeometry());
    for (const [name, size] of [['position', 3], ['tint', 3], ['size', 1], ['fade', 1]]) {
      this.geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage));
    }
    this.material = keep(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 tint; attribute float size; attribute float fade; varying vec3 vTint; varying float vFade; void main(){ vTint=tint; vFade=fade; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=clamp(size*540./max(.1,-p.z),1.,160.); }',
      fragmentShader: 'varying vec3 vTint; varying float vFade; void main(){vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); float a=pow(max(0.,1.-r),2.3)*vFade; if(a<.003)discard; gl_FragColor=vec4(vTint,a);}',
    }));
    this.root = new THREE.Points(this.geometry, this.material); this.root.frustumCulled = false;
    this.root.name = smoke ? 'Ballistics / pooled smoke' : 'Ballistics / pooled sparks'; scene.add(this.root);
    this.color = new THREE.Color();
  }
  add(x, y, z, vx, vy, vz, life, size, color) {
    this.color.setHex(color);
    Object.assign(this.items[this.cursor], { x, y, z, vx, vy, vz, life, total: life, size, r: this.color.r, g: this.color.g, b: this.color.b });
    this.cursor = (this.cursor + 1) % this.count;
  }
  update(dt) {
    const a = this.geometry.attributes;
    for (let i = 0; i < this.count; i++) {
      const p = this.items[i]; p.life = Math.max(0, p.life - dt);
      if (!p.life) { a.fade.array[i] = 0; a.size.array[i] = 0; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy += dt * (this.smoke ? .22 : -2.7);
      const fade = p.life / p.total, j = i * 3;
      a.position.array[j] = p.x; a.position.array[j + 1] = p.y; a.position.array[j + 2] = p.z;
      a.tint.array[j] = p.r; a.tint.array[j + 1] = p.g; a.tint.array[j + 2] = p.b;
      a.size.array[i] = p.size * (this.smoke ? 1 + (1 - fade) * 2.5 : .5 + fade * .5);
      a.fade.array[i] = fade * (this.smoke ? .38 * Math.min(1, (1 - fade) * 5) : .95);
    }
    for (const attribute of Object.values(a)) attribute.needsUpdate = true;
  }
  reset() { for (const p of this.items) p.life = 0; this.update(0); }
}

export class NeonBloomBallistics {
  constructor(scene, groundHeight) {
    this.scene = scene; this.resources = new Set();
    const keep = r => { this.resources.add(r); return r; };
    this.keep = keep;
    const metal = color => keep(new THREE.MeshStandardMaterial({ color, metalness: .7, roughness: .32 }));
    const steel = metal(0x80949c), brass = metal(0xcfa960), dark = metal(0x1c2932), red = metal(0xb73e53);
    const hot = keep(new THREE.MeshBasicMaterial({ color: 0xffe7ba, toneMapped: false }));
    const bullet = combatBuilder(keep);
    bullet.tube(.023, .11, brass, [0, 0, -.02]);
    bullet.part(new THREE.ConeGeometry(.023, .065, 10), hot, [0, 0, -.104], [-Math.PI / 2, 0, 0]);
    this.bullet = bullet.finish('Machined tracer / copper core');
    const r = combatBuilder(keep);
    r.tube(.081, .42, steel, [0, 0, -.04]);
    r.part(new THREE.ConeGeometry(.084, .23, 24), red, [0, 0, -.365], [-Math.PI / 2, 0, 0]);
    r.ring(.083, .009, brass, [0, 0, -.245]);
    r.tube(.06, .11, dark, [0, 0, .223]);
    r.ring(.063, .009, steel, [0, 0, .283]);
    r.tube(.048, .005, hot, [0, 0, .291]);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      r.box([.1, .012, .18], dark, [Math.cos(a) * .092, Math.sin(a) * .092, .145], [0, -.2, a], .003);
      r.box([.034, .013, .12], brass, [Math.cos(a) * .14, Math.sin(a) * .14, .14], [0, 0, a], .002);
    }
    this.rocket = r.finish('KRAKEN / fin-stabilized rocket');
    this.grenade=createBloomGrenadeModel(keep,null,true);
    this.grenadeBlast=new NeonBloomGrenadeBlast(scene,groundHeight);
    this.trailGeometry = keep(new THREE.PlaneGeometry(1, 1)); this.trailGeometry.rotateX(Math.PI / 2);
    const trailMaterial = color => keep(new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(color) } }, transparent: true, side: THREE.DoubleSide,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 tint;varying vec2 vUv;void main(){float cross=pow(max(0.,1.-abs(vUv.x*2.-1.)),3.);float tail=pow(1.-vUv.y,1.8);float core=pow(cross,3.);gl_FragColor=vec4(mix(tint,vec3(1.,.96,.84),core*.65),cross*tail*.85);}',
    }));
    this.trailMaterials = { pistol: trailMaterial(0xffd775), shotgun: trailMaterial(0xffa454), rocketLauncher: trailMaterial(0xff793c), orb: trailMaterial(0x57dcff), grenade: trailMaterial(0xffa741), machineGun: trailMaterial(0xffde85) };
    this.blood = new NeonBloomBlood(scene, groundHeight);
    this.sparks = new ParticlePool(scene, keep, 192);
    this.smoke = new ParticlePool(scene, keep, 96, true);
    const ring = keep(new THREE.RingGeometry(.62, 1, 64));
    this.rings = Array.from({ length: 8 }, () => {
      const mat = keep(new THREE.ShaderMaterial({
        uniforms: { tint: { value: new THREE.Color(0xffbe6b) }, opacity: { value: 0 } },
        transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform vec3 tint;uniform float opacity;varying vec2 vUv;void main(){float r=length(vUv*2.-1.);float a=smoothstep(.62,.83,r)*(1.-smoothstep(.85,1.,r));gl_FragColor=vec4(tint,a*opacity);}',
      }));
      const mesh = new THREE.Mesh(ring, mat); mesh.rotation.x = -Math.PI / 2; mesh.visible = false;
      mesh.name = 'Ballistics / shockwave'; scene.add(mesh); return { mesh, life: 0, radius: 1 };
    });
    this.ringCursor = 0;
  }
  create(type, dx, dz) {
    const root = new THREE.Group(); root.name = 'NeonBloom projectile / ' + type;
    root.rotation.y = Math.atan2(-dx, -dz);
    if (type !== 'orb') {
      const model = (type === 'rocketLauncher' ? this.rocket : type === 'grenade' ? this.grenade : this.bullet).clone();
      if (type === 'shotgun') model.scale.setScalar(.65);
      root.add(model);root.userData.model=model;
    }
    const length = type === 'rocketLauncher' ? .85 : type === 'grenade' ? .35 : type === 'orb' ? .95 : type === 'shotgun' ? .48 : .72;
    const width = type === 'rocketLauncher' ? .23 : type === 'grenade' ? .11 : type === 'orb' ? .2 : type === 'shotgun' ? .045 : .065;
    const trails = new THREE.Group();
    if(type!=='grenade')for (let i = 0; i < 2; i++) {
      const mesh = new THREE.Mesh(this.trailGeometry, this.trailMaterials[type]);
      mesh.scale.set(width, 1, length); mesh.rotation.z = i * Math.PI / 2; mesh.position.z = length * .5;
      trails.add(mesh);
    }
    trails.position.z = type === 'rocketLauncher' ? .29 : type === 'orb' ? .2 : .02;
    root.add(trails); root.userData.trails = trails; root.userData.emission = 0; root.userData.age = 0;
    this.scene.add(root); return root;
  }
  updateProjectile(p, dt) {
    const data = p.mesh.userData; data.age += dt; data.emission += dt;
    data.trails.scale.x = 1 + Math.sin(data.age * 53) * .12;
    if(p.type==='grenade'&&data.model){data.model.rotation.x+=dt*8;data.model.rotation.z+=dt*3.2;}
    if (p.type === 'rocketLauncher' && data.emission >= .025) {
      data.emission %= .025;
      this.smoke.add(p.mesh.position.x - p.dx * .35, p.mesh.position.y, p.mesh.position.z - p.dz * .35, -p.dx * .35, .22, -p.dz * .35, .7, .21, 0x69747a);
      this.sparks.add(p.mesh.position.x - p.dx * .4, p.mesh.position.y, p.mesh.position.z - p.dz * .4, -p.dx, .15, -p.dz, .16, .17, 0xffad58);
    } else if (p.type === 'orb' && data.emission >= .025) {
      data.emission %= .025;
      this.sparks.add(p.x + Math.sin(data.age * 23) * .16, p.mesh.position.y + Math.cos(data.age * 23) * .16, p.z, -p.dx * .5, .2, -p.dz * .5, .35, .15, 0x68e5ff);
    }
  }
  impact(x, y, z, type, dx = 0, dz = 0) {
    const energy = type === 'orb' || type === 'laser', color = type === 'laser' ? 0x83ffae : energy ? 0x83f2ff : 0xffce84;
    this.sparks.add(x, y, z, 0, 0, 0, .12, energy ? .9 : .42, color);
    for (let i = 0; i < (type === 'shotgun' ? 4 : 8); i++) {
      const a = i * 2.399;
      this.sparks.add(x, y, z, Math.cos(a) * 1.8 - dx * .7, .5 + (i % 3) * .65, Math.sin(a) * 1.8 - dz * .7, .2 + i * .026, .045 + (i % 2) * .025, color);
    }
    if (!energy) this.smoke.add(x, y, z, -dx * .12, .3, -dz * .12, .65, .22, 0x88949d);
  }
  explode(x, y, z, radius = 2.9, energy = false) {
    const color = energy ? 0x69eaff : 0xffa750;
    this.sparks.add(x, y, z, 0, 0, 0, .16, radius * .85, energy ? 0xb7ffff : 0xffeed0);
    for (let i = 0; i < 30; i++) {
      const a = i * 2.399, speed = 1.2 + (i % 6) * .55;
      this.sparks.add(x, y, z, Math.cos(a) * speed, .3 + (i % 5) * .62, Math.sin(a) * speed, .3 + (i % 5) * .11, .07 + (i % 4) * .035, color);
      if (i < 9 && !energy) this.smoke.add(x + Math.cos(a) * .22, y + (i % 3) * .12, z + Math.sin(a) * .22, Math.cos(a) * .8, .4 + (i % 3) * .2, Math.sin(a) * .8, .9, .4, 0x6e6a66);
    }
    const ring = this.rings[this.ringCursor]; this.ringCursor = (this.ringCursor + 1) % this.rings.length;
    ring.life = .5; ring.radius = radius; ring.mesh.position.set(x, .065, z); ring.mesh.material.uniforms.tint.value.setHex(color);
    ring.mesh.scale.setScalar(.15); ring.mesh.material.uniforms.opacity.value = .55; ring.mesh.visible = true;
  }
  update(dt) {
    this.sparks.update(dt); this.smoke.update(dt); this.blood.update(dt);this.grenadeBlast.update(dt);
    for (const r of this.rings) if (r.life > 0) {
      r.life = Math.max(0, r.life - dt); r.mesh.visible = r.life > 0;
      r.mesh.scale.setScalar(.15 + (1 - r.life / .5) * r.radius); r.mesh.material.uniforms.opacity.value = r.life / .5 * .55;
    }
  }
  remove(mesh) { mesh.removeFromParent(); }
  reset() { this.grenadeBlast.reset();this.blood.reset(); this.sparks.reset(); this.smoke.reset(); for (const r of this.rings) { r.life = 0; r.mesh.visible = false; } }
  dispose() {
    this.grenadeBlast.dispose();this.blood.dispose();
    this.sparks.root.removeFromParent(); this.smoke.root.removeFromParent();
    for (const r of this.rings) r.mesh.removeFromParent();
    for (const resource of this.resources) resource.dispose(); this.resources.clear();
  }
}
