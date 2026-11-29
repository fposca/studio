import * as THREE from 'three';
import { createIcicleGeometry, createGlacierBoulder, createIceMaterial } from './glacierVisuals.js';

// A bounded pool: no meshes or particle buffers are allocated on impact.
export class GlacierPowder {
  constructor(parent, count = 28) {
    const positions = [], sizes = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963, speed = 1 + i % 7 * .48;
      positions.push(Math.cos(a) * speed, .5 + i % 5 * .3, Math.sin(a) * speed);
      sizes.push(1.4 + i % 4 * .45);
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    this.material = new THREE.ShaderMaterial({
      uniforms: { uAge: { value: 2 } }, transparent: true, depthWrite: false,
      vertexShader: `attribute float aSize; uniform float uAge; varying float vOpacity;
        void main(){
          vec3 p=position*uAge; p.y=max(.08,p.y-uAge*uAge*.35);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(aSize*(1.+uAge*1.6)*170./max(1.,-mv.z),1.,96.);
          vOpacity=max(0.,1.-uAge/1.65)*smoothstep(0.,.09,uAge)*.28;
        }`,
      fragmentShader: `varying float vOpacity;
        void main(){
          vec2 uv=gl_PointCoord*2.-1.; float d=dot(uv,uv);
          float edge=pow(max(0.,1.-d),2.2);
          float grain=.85+.15*sin(uv.x*17.+sin(uv.y*23.));
          gl_FragColor=vec4(.78,.88,.94,edge*grain*vOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(this.geometry, this.material); this.points.frustumCulled = false;
    this.points.name = 'Polvo de nieve'; parent.add(this.points); this.reset();
  }
  reset() { this.age = 2; this.points.visible = false; }
  burst(position) { this.age = 0; this.points.position.copy(position); this.points.visible = true; }
  update(dt) { this.age += dt; this.points.visible = this.age < 1.65; this.material.uniforms.uAge.value = this.age; }
  dispose() { this.points.removeFromParent(); this.geometry.dispose(); this.material.dispose(); }
}

export class GlacierIceFall {
  constructor(parent, map, seed = 0) {
    this.seed = seed; this.parent = parent; this.restY = 13.45;
    this.geometry = createIcicleGeometry(seed + 1); this.capGeometry = createGlacierBoulder(seed + 3, 1);
    this.ice = createIceMaterial(map);
    this.core = new THREE.MeshStandardMaterial({ color: 0x5c95ad, roughness: .28, vertexColors: true, map, metalness: 0 });
    this.frost = new THREE.MeshStandardMaterial({ color: 0xe2edf0, roughness: .9, bumpMap: map, bumpScale: .12 });
    this.body = new THREE.Group(); this.body.name = 'Bloque de hielo fracturado'; parent.add(this.body);
    const inner = new THREE.Mesh(this.geometry, this.core); inner.scale.set(.57, .94, .57); this.body.add(inner);
    const main = new THREE.Mesh(this.geometry, this.ice); main.castShadow = true; this.body.add(main);
    for (const side of [-1, 1]) {
      const chip = new THREE.Mesh(this.geometry, this.ice); chip.position.set(side * .65, 1.1, .15);
      chip.scale.set(.3, side < 0 ? .46 : .58, .4); chip.rotation.z = -side * .14; this.body.add(chip);
    }
    const cap = new THREE.Mesh(this.capGeometry, this.frost); cap.position.y = 2.7; cap.scale.set(1.05, .25, .95); this.body.add(cap);
    this.shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x34566b, opacity: .2, transparent: true, depthWrite: false });
    this.shadowGeometry = new THREE.CircleGeometry(1.6, 32);
    this.shadow = new THREE.Mesh(this.shadowGeometry, this.shadowMaterial); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = .025; parent.add(this.shadow);
    this.fragments = new THREE.InstancedMesh(this.geometry, this.ice, 20); this.fragments.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.fragments.frustumCulled = false; this.fragments.name = 'Fragmentos de hielo / pool'; parent.add(this.fragments);
    this.dummy = new THREE.Object3D(); this.dust = new GlacierPowder(parent);
    this.reset();
  }
  reset() {
    this.phase = 'waiting'; this.debrisAge = 2; this.body.visible = true;
    this.body.position.set(0, this.restY, 0); this.body.rotation.set(0, this.seed * 1.7, 0);
    this.fragments.visible = false; this.shadow.visible = false; this.dust.reset();
  }
  update(state, time, dt) {
    if (state.phase === 'impact' && this.phase !== 'impact') {
      this.debrisAge = 0; this.dust.burst(new THREE.Vector3(0, .16, 0));
    }
    this.phase = state.phase;
    this.body.visible = state.phase === 'waiting' || state.phase === 'warning' || state.phase === 'falling';
    this.shadow.visible = state.phase === 'warning' || state.phase === 'falling';
    if (state.phase === 'warning') {
      this.body.position.set(Math.sin(time * 47) * .025, this.restY + Math.sin(time * 39) * .018, 0);
      this.body.rotation.z = Math.sin(time * 32) * .012;
      this.shadow.scale.setScalar(1.5); this.shadowMaterial.opacity = .1;
    } else if (state.phase === 'falling') {
      const p = state.progress;
      this.body.position.set(.08 * Math.sin(p * 4 + this.seed), this.restY - (this.restY - 2.85) * p * p, 0);
      this.body.rotation.set(p * .08, this.seed * 1.7 + p * .32, Math.sin(p * 2) * .08);
      this.shadow.scale.setScalar(1.5 - p * .65); this.shadowMaterial.opacity = .1 + p * .16;
    }
    this.debrisAge += dt; this.dust.update(dt);
    this.fragments.visible = this.debrisAge < 1.65;
    if (this.fragments.visible) {
      const t = this.debrisAge, fade = Math.min(1, (1.65 - t) / .4);
      for (let i = 0; i < this.fragments.count; i++) {
        const a = i * 2.399963 + this.seed, speed = 2 + i % 5 * .75, s = (.13 + i % 4 * .045) * fade;
        const vy = 3.2 + i % 6 * .45;
        this.dummy.position.set(Math.cos(a) * speed * t, Math.max(.08, .45 + vy * t - 8.5 * t * t), Math.sin(a) * speed * t);
        this.dummy.rotation.set(i + t * (1 + i % 4), a + t * 2.4, a * .7 + t * 3);
        this.dummy.scale.set(s, s * (.5 + i % 3 * .22), s); this.dummy.updateMatrix(); this.fragments.setMatrixAt(i, this.dummy.matrix);
      }
      this.fragments.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    this.body.removeFromParent(); this.shadow.removeFromParent(); this.fragments.removeFromParent(); this.fragments.dispose(); this.dust.dispose();
    for (const geometry of [this.geometry, this.capGeometry, this.shadowGeometry]) geometry.dispose();
    for (const material of [this.ice, this.core, this.frost, this.shadowMaterial]) material.dispose();
  }
}
