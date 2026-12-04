import * as THREE from "three";

const noiseGLSL = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
float fbm(vec2 p){return .57*noise(p)+.28*noise(p*2.03)+.15*noise(p*4.07);}`;

class ParticleLayer {
  constructor(root, additive, capacity, time) {
    this.particles = []; this.capacity = capacity;
    const plane = new THREE.PlaneGeometry(1, 1);
    this.geometry = new THREE.InstancedBufferGeometry();
    this.geometry.index = plane.index.clone();
    this.geometry.setAttribute("position", plane.attributes.position.clone());
    this.geometry.setAttribute("uv", plane.attributes.uv.clone()); plane.dispose();
    for (const [name, size] of [["offset", 3], ["size", 2], ["meta", 4]]) {
      this.geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(THREE.DynamicDrawUsage));
    }
    this.geometry.instanceCount = 0;
    this.material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { time },
      vertexShader: `attribute vec3 offset; attribute vec2 size; attribute vec4 meta;
        varying vec2 vUv; varying vec4 vMeta;
        void main(){vUv=uv;vMeta=meta;vec4 center=modelViewMatrix*vec4(offset,1.);
          float a=meta.w;vec2 p=position.xy*size;center.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
          gl_Position=projectionMatrix*center;}`,
      fragmentShader: `uniform float time;varying vec2 vUv;varying vec4 vMeta;${noiseGLSL}
        void main(){vec2 q=vUv*2.-1.;float age=vMeta.x,kind=vMeta.y,seed=vMeta.z;
          float fade=(1.-smoothstep(.55,1.,age));vec3 color;float alpha;
          if(kind<.5){
            float n=fbm(vec2(vUv.x*5.+seed,vUv.y*5.-time*3.5));
            float x=vUv.x-.5+(n-.5)*.56*vUv.y+sin(vUv.y*7.-time*4.+seed)*.08*vUv.y;
            float width=(.34*pow(1.-vUv.y,.8)+.02)*(.65+n*.7);
            float body=1.-smoothstep(width*.15,width,abs(x));
            alpha=body*smoothstep(0.,.1,vUv.y)*(1.-smoothstep(.48,1.,vUv.y))*fade*(.35+n*.7)*smoothstep(.12,.42,n+(1.-vUv.y)*.24);
            float hot=pow(body,2.)*(1.-vUv.y)*(.7+n*.6);
            color=mix(vec3(1.,.065,.006),vec3(1.,.58,.08),clamp(hot,0.,1.));
            color=mix(color,vec3(1.,.92,.55),smoothstep(.68,1.,hot));
          }else if(kind<1.5){alpha=pow(max(0.,1.-length(q)),3.)*fade;color=vec3(1.,.52,.09)*1.5;
          }else if(kind<2.5){float n=fbm(q*3.+seed+time*.15);alpha=(1.-smoothstep(.25,1.,length(q)))*n*.38*fade;
            color=mix(vec3(.085,.075,.075),vec3(.24),n);
          }else if(kind<3.5){float r=dot(q,q);if(r>1.)discard;float z=sqrt(1.-r);
            vec3 normal=vec3(q,z);float rim=pow(1.-z,2.);
            float highlight=pow(max(0.,dot(normal,normalize(vec3(-.4,.65,1.)))),24.);
            color=mix(vec3(.07,.33,.46),vec3(.52,.84,.92),rim)+vec3(highlight)*1.3;
            alpha=(.36+rim*.46+highlight*.3)*(1.-smoothstep(.88,1.,r))*fade;
          }else if(kind<4.5){alpha=(1.-smoothstep(0.,1.,length(q)))*.13*fade;color=vec3(.67,.87,.93);
          }else if(kind<5.5){float r=dot(q,q);if(r>1.)discard;float z=sqrt(1.-r);
            float shine=pow(max(0.,dot(vec3(q,z),normalize(vec3(-.4,.6,1.)))),30.);
            color=mix(vec3(.035,.13,.003),vec3(.4,.75,.025),z)+vec3(.65,.9,.28)*shine;
            alpha=(1.-smoothstep(.83,1.,r))*.92*fade;
          }else{float r=dot(q,q);if(r>1.)discard;
            float grain=fbm(q*4.+seed);color=mix(vec3(.72,.85,.94),vec3(1.),grain);
            alpha=(1.-smoothstep(.57,1.,r))*(.65+grain*.25)*fade;}
          if(alpha<.005)discard;gl_FragColor=vec4(color,alpha);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material); this.mesh.frustumCulled = false; root.add(this.mesh);
  }
  emit(position, velocity, kind, life, size, stretch = 1, angle = 0) {
    if (this.particles.length >= this.capacity) return;
    this.particles.push({ p: position.clone(), v: velocity.clone(), kind, life, duration: life, size, stretch, angle, seed: Math.random() * 100 });
  }
  update(dt) {
    const { offset, size, meta } = this.geometry.attributes;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.p.addScaledVector(p.v, dt);
      if (p.kind === 5 && p.p.y < .055) { p.p.y = .055; p.v.multiplyScalar(0); p.life = Math.min(p.life, .2); }
      p.v.y += dt * (p.kind === 3 || p.kind === 5 ? -9.8 : p.kind === 6 ? -5.5 : p.kind === 1 ? -3 : p.kind === 0 ? 1.2 : .4);
    }
    // Compaction can move particles into earlier slots; write the packed list once.
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i], age = 1 - p.life / p.duration;
      const growth = p.kind === 2 || p.kind === 4 ? 1 + age * 1.4 : p.kind === 0 ? 1 - age * .3 : 1;
      offset.setXYZ(i, p.p.x, p.p.y, p.p.z); size.setXY(i, p.size * growth, p.size * growth * p.stretch);
      meta.setXYZW(i, age, p.kind, p.seed, p.angle);
    }
    this.geometry.instanceCount = this.particles.length;
    for (const attr of Object.values(this.geometry.attributes)) if (attr.isInstancedBufferAttribute) attr.needsUpdate = true;
  }
  reset() { this.particles.length = 0; this.geometry.instanceCount = 0; }
  dispose() { this.geometry.dispose(); this.material.dispose(); }
}

export class KartWeaponEffects {
  constructor(parent) {
    this.root = new THREE.Group(); this.root.name = "NeonKart / flame and water effects"; parent.add(this.root);
    this.time = { value: 0 }; this.burning = new Map();
    this.hot = new ParticleLayer(this.root, true, 240, this.time);
    this.soft = new ParticleLayer(this.root, false, 360, this.time);
    this.fireGeometry = new THREE.IcosahedronGeometry(.36, 3);
    this.waterGeometry = new THREE.SphereGeometry(1, 16, 10);
    this.fireMaterial = new THREE.ShaderMaterial({ uniforms: { time: this.time }, transparent: true, depthWrite: false,
      vertexShader: `uniform float time;varying vec3 vP;varying vec3 vNormal;varying vec3 vView;
        void main(){vP=position;float ripple=sin(position.x*18.+time*16.)*sin(position.y*13.-time*11.);
          vec3 p=position+normal*ripple*.028;vec4 v=modelViewMatrix*vec4(p,1.);vNormal=normalize(normalMatrix*normal);vView=-v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float time;varying vec3 vP;varying vec3 vNormal;varying vec3 vView;${noiseGLSL}
        void main(){float n=fbm(vP.xy*8.+vec2(vP.z*3.,-time*4.));
          float facing=abs(dot(normalize(vNormal),normalize(vView)));
          float heat=clamp(n*.72+facing*.48,0.,1.);
          vec3 color=mix(vec3(.9,.035,.002),vec3(1.,.53,.06),heat);
          color=mix(color,vec3(1.,.94,.67),smoothstep(.65,.97,heat));
          gl_FragColor=vec4(color,smoothstep(0.,.32,facing)*.91);
          #include <colorspace_fragment>
        }`,
    });
    this.waterMaterial = new THREE.MeshPhysicalMaterial({ color: 0x6ec3dc, metalness: .28, roughness: .09,
      clearcoat: 1, clearcoatRoughness: .06, transparent: true, opacity: .7 });
    this.waterRing = new THREE.TorusGeometry(.25, .018, 6, 32);
    this.waterGlow = new THREE.MeshBasicMaterial({ color: 0x8af9ff, transparent: true, opacity: .68,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    this.light = new THREE.PointLight(0xff801f, 0, 7, 2); this.root.add(this.light);
    this.position = new THREE.Vector3(); this.velocity = new THREE.Vector3(); this.trailLight = new THREE.Vector3(); this.trailLightLife = 0;
  }
  createProjectile(type, direction) {
    const group = new THREE.Group(); group.name = type === "fire" ? "Turbulent flame" : "Water jet";
    if (type === "fire") group.add(new THREE.Mesh(this.fireGeometry, this.fireMaterial));
    else {
      for (let i = 0; i < 3; i++) {
        const drop = new THREE.Mesh(this.waterGeometry, this.waterMaterial);
        drop.scale.set(.26 - i * .055, .26 - i * .055, .56 - i * .1); drop.position.z = -i * .42; group.add(drop);
        const ring = new THREE.Mesh(this.waterRing, this.waterGlow); ring.position.z = -.18 - i * .4;
        ring.scale.setScalar(1 - i * .18); group.add(ring);
      }
      const core = new THREE.Mesh(this.waterGeometry, this.waterGlow); core.scale.set(.11, .11, .48); group.add(core);
    }
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction); return group;
  }
  trail(shot, previous, dt) {
    if (dt <= 0) return;
    const fire = shot.type === "fire", distance = previous.distanceTo(shot.mesh.position);
    const count = Math.min(shot.type === "snow" ? 8 : 16, Math.max(1, Math.ceil(distance / (fire ? .23 : shot.type === "snow" ? .26 : .14))));
    for (let i = 0; i < count; i++) {
      this.position.copy(previous).lerp(shot.mesh.position, (i + .5) / count);
      this.velocity.copy(shot.direction).multiplyScalar(-1.5);
      this.velocity.y += fire ? .7 : .1;
      if (fire) {
        this.hot.emit(this.position, this.velocity, 0, .25 + Math.random() * .18, .65 + Math.random() * .35, 1.8);
        if (i % 3 === 0) { this.velocity.y += 1.8; this.hot.emit(this.position, this.velocity, 1, .36, .13); }
        if (i % 4 === 0) this.soft.emit(this.position, this.velocity, 2, .55, .5);
      } else if (shot.type === "snow") {
        this.velocity.x += (Math.random() - .5) * 2; this.velocity.y += Math.random() * 1.5;
        this.velocity.z += (Math.random() - .5) * 2;
        this.soft.emit(this.position, this.velocity, 6, .32 + Math.random() * .22, .12 + Math.random() * .14);
      } else {
        this.velocity.x += (Math.random() - .5) * 2; this.velocity.y += Math.random(); this.velocity.z += (Math.random() - .5) * 2;
        this.soft.emit(this.position, this.velocity, 3, .22 + Math.random() * .2, .1 + Math.random() * .12, 1.9, Math.random());
        if (i % 3 === 0) this.soft.emit(this.position, this.velocity, 4, .3, .45);
      }
    }
    if (fire) { this.trailLight.copy(shot.mesh.position); this.trailLightLife = .1; }
  }
  lateralJet(origin, direction, length, power = 1) {
    if (length < .2 || power <= 0) return;
    for (let i = 0; i < 6; i++) {
      const distance = (i + Math.random()) / 6 * length * .87;
      this.position.copy(origin).addScaledVector(direction, distance);
      this.position.y += (Math.random() - .5) * .12 * distance;
      this.velocity.copy(direction).multiplyScalar(.8); this.velocity.y = .5 + Math.random();
      this.hot.emit(this.position, this.velocity, 0, .18 + Math.random() * .15, (.3 + distance * .12) * power, 1.5);
      if (i % 2 === 0) this.hot.emit(this.position, this.velocity, 1, .24, .07 + Math.random() * .05);
      if (i === 5) this.soft.emit(this.position, this.velocity, 2, .38, .5);
    }
  }
  impact(position, type) {
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2, power = 2 + Math.random() * 5;
      this.velocity.set(Math.sin(a) * power, 1 + Math.random() * 5, Math.cos(a) * power);
      if (type === "fire") {
        this.hot.emit(position, this.velocity, i % 3 ? 1 : 0, .35 + Math.random() * .4, i % 3 ? .11 : .65, i % 3 ? 1.5 : 2);
        if (i % 5 === 0) this.soft.emit(position, this.velocity.clone().multiplyScalar(.25), 2, .75, .7);
      } else if (type === "snow") {
        this.soft.emit(position, this.velocity, 6, .42 + Math.random() * .36, .13 + Math.random() * .18);
        if (i % 4 === 0) this.soft.emit(position, this.velocity.clone().multiplyScalar(.35), 6, .7, .33);
      } else {
        this.soft.emit(position, this.velocity, 3, .35 + Math.random() * .4, .08 + Math.random() * .13, 1.8, a);
        if (i % 5 === 0) this.soft.emit(position, this.velocity.clone().multiplyScalar(.3), 4, .5, .9);
      }
    }
  }
  kickImpact(position, heading) {
    // A short contact burst reads in both camera views, without an explosion.
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI * 2 / 12, power = .7 + Math.random() * 1.6;
      this.velocity.set(Math.cos(angle) * power + Math.sin(heading) * .6,
        Math.sin(angle) * power + .4, Math.sin(angle * 2) * .6 + Math.cos(heading) * .6);
      this.hot.emit(position, this.velocity, 1, .13 + Math.random() * .12, .045 + Math.random() * .025, 1.7, angle);
      if (i % 3 === 0) this.soft.emit(position, this.velocity.clone().multiplyScalar(.3), 4, .28, .28);
    }
  }
  greenImpact(position, heading, strength = 1) {
    for (let i = 0; i < 44; i++) {
      const angle = Math.random() * Math.PI * 2, spread = 1 + Math.random() * 4;
      this.velocity.set(Math.sin(angle) * spread - Math.sin(heading) * strength * 3,
        1 + Math.random() * 5, Math.cos(angle) * spread - Math.cos(heading) * strength * 3);
      this.soft.emit(position, this.velocity, 5, .45 + Math.random() * .5,
        .07 + Math.random() * .2, 1.2 + Math.random(), angle);
    }
  }
  ignite(ped) { if (!this.burning.has(ped)) this.burning.set(ped, { remaining: 1.25, emission: 0 }); }
  update(dt) {
    if (dt <= 0) return;
    this.time.value += dt; this.trailLightLife -= dt; this.light.intensity = 0;
    if (this.trailLightLife > 0) { this.light.position.copy(this.trailLight); this.light.intensity = 13; }
    for (const [ped, burn] of this.burning) {
      burn.remaining -= dt;
      if (burn.remaining <= 0 || ped.gone) { this.burning.delete(ped); continue; }
      burn.emission += dt;
      if (burn.emission >= .025) {
        burn.emission %= .025;
        for (let i = 0; i < 5; i++) {
          this.position.set((Math.random() - .5) * .7, .7 + Math.random() * .9, (Math.random() - .5) * .45)
            .applyQuaternion(ped.holder.quaternion).add(ped.holder.position);
          this.velocity.set((Math.random() - .5) * .7, 1.3 + Math.random(), 0);
          this.hot.emit(this.position, this.velocity, 0, .3 + Math.random() * .2, .45 + Math.random() * .3, 2.1, (Math.random() - .5) * .35);
          if (i === 0) { this.soft.emit(this.position, this.velocity, 2, .55, .65); this.hot.emit(this.position, this.velocity, 1, .5, .12); }
        }
      }
      this.light.position.copy(ped.holder.position); this.light.position.y += 1;
      this.light.intensity = 12 + Math.sin(this.time.value * 27) * 3;
    }
    this.hot.update(dt); this.soft.update(dt);
  }
  reset() { this.hot.reset(); this.soft.reset(); this.burning.clear(); this.time.value = 0; this.light.intensity = 0; this.trailLightLife = 0; }
  dispose() { this.reset(); this.hot.dispose(); this.soft.dispose(); this.fireGeometry.dispose(); this.waterGeometry.dispose(); this.fireMaterial.dispose(); this.waterMaterial.dispose(); this.waterRing.dispose(); this.waterGlow.dispose(); this.root.removeFromParent(); }
}
