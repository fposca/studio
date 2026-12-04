import * as THREE from 'three';

export const SPAWN_TIMING = Object.freeze({ warning: .35, reveal: .95, linger: .5, stagger: .065 });
const CAPACITY = 32, PARTICLES = 20;

function runeTexture() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d'); c.translate(128, 128);
  c.strokeStyle = '#a8ffb8'; c.shadowColor = '#36eb84'; c.shadowBlur = 7;
  const circle = (radius, width, start = 0, end = Math.PI * 2) => {
    c.lineWidth = width; c.beginPath(); c.arc(0, 0, radius, start, end); c.stroke();
  };
  circle(109, 2); circle(99, 1); circle(69, 2); circle(41, 1);
  for (let i = 0; i < 12; i++) {
    c.save(); c.rotate(i * Math.PI / 6);
    c.lineWidth = 2; c.beginPath(); c.moveTo(-4, -82); c.lineTo(0, -92);
    c.lineTo(4, -82); c.moveTo(0, -86); c.lineTo(0, -76); c.stroke();
    c.restore();
    circle(117, 2, i * Math.PI / 6, i * Math.PI / 6 + .27);
  }
  c.lineWidth = 1.5;
  for (let turn = 0; turn < 2; turn++) {
    c.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = i * Math.PI * 2 / 3 + turn * Math.PI / 3;
      const x = Math.sin(a) * 64, y = Math.cos(a) * 64;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Shared sigils and wisps: two draw calls regardless of the number of arrivals.
// Only the dissolving actor gets temporary materials; loaded models stay untouched.
export class NeonBloomSpawnEffects {
  constructor(scene, groundHeight) {
    this.groundHeight = groundHeight; this.entries = Array(CAPACITY).fill(null);
    this.dummy = new THREE.Object3D(); this.clock = 0;
    this.texture = runeTexture();
    this.ringGeometry = new THREE.PlaneGeometry(1, 1);
    this.ringAlpha = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY), 1).setUsage(THREE.DynamicDrawUsage);
    this.ringGeometry.setAttribute('spawnAlpha', this.ringAlpha);
    this.ringMaterial = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.texture } }, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `attribute float spawnAlpha; varying vec2 vUv; varying float vAlpha;
        void main(){vUv=uv;vAlpha=spawnAlpha;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vAlpha;
        void main(){vec4 ink=texture2D(map,vUv);float a=ink.a*vAlpha;if(a<.005)discard;gl_FragColor=vec4(ink.rgb,a);}`,
    });
    this.rings = new THREE.InstancedMesh(this.ringGeometry, this.ringMaterial, CAPACITY);
    this.rings.name = 'Zombie arrivals / green summoning seals';
    this.rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.rings.frustumCulled = false;
    this.particleGeometry = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['size', 1], ['fade', 1], ['mist', 1]])
      this.particleGeometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(CAPACITY * PARTICLES * size), size).setUsage(THREE.DynamicDrawUsage));
    this.particleMaterial = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: `attribute float size; attribute float fade; attribute float mist;
        varying float vFade; varying float vMist;
        void main(){vFade=fade;vMist=mist;vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*560./max(.1,-p.z),1.,150.);}`,
      fragmentShader: `uniform float time; varying float vFade; varying float vMist;
        void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
          float curl=.78+.22*sin(p.x*8.+sin(p.y*6.+time*1.7));
          float a=pow(max(0.,1.-r*r),mix(2.,1.5,vMist))*vFade*mix(1.,curl,vMist);
          if(a<.005)discard;
          vec3 color=mix(vec3(.65,1.,.5),vec3(.13,.58,.31),vMist);
          gl_FragColor=vec4(color,a);}`,
    });
    this.particles = new THREE.Points(this.particleGeometry, this.particleMaterial);
    this.particles.name = 'Zombie arrivals / emerald mist and rising embers'; this.particles.frustumCulled = false;
    scene.add(this.rings, this.particles); this.reset();
  }
  begin(actor, index = 0) {
    let slot = this.entries.findIndex(entry => !entry);
    if (slot < 0) { slot = 0; this.remove(slot); }
    const position = actor.root.position;
    const entry = { actor, age: -Math.min(index, 7) * SPAWN_TIMING.stagger,
      x: position.x, z: position.z, y: this.groundHeight(position.x, position.z) + .018,
      radius: Math.max(.9, actor.radius * 1.7), height: actor.visualHeight,
      reveal: { value: 0 }, range: { value: new THREE.Vector2(position.y, actor.visualHeight) },
      originals: [], materials: new Map(), restored: false,
      orientationVisible: actor.orientation.visible, shadowVisible: actor.contactShadow?.visible,
      lightVisible: actor.bossLight?.visible };
    actor.spawning = true; actor.orientation.visible = false;
    if (actor.contactShadow) actor.contactShadow.visible = false;
    if (actor.bossLight) actor.bossLight.visible = false;
    const isolate = source => {
      if (entry.materials.has(source)) return entry.materials.get(source);
      const material = source.clone();
      material.customProgramCacheKey = () => 'bloom-zombie-materialize-v1';
      material.onBeforeCompile = shader => {
        shader.uniforms.spawnReveal = entry.reveal; shader.uniforms.spawnRange = entry.range;
        shader.vertexShader = 'varying vec3 vSpawnPosition;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
          'vSpawnPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
        shader.fragmentShader = 'uniform float spawnReveal; uniform vec2 spawnRange; varying vec3 vSpawnPosition;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
          #include <clipping_planes_fragment>
          float spawnNoise=fract(sin(dot(floor(vSpawnPosition*19.),vec3(12.9898,78.233,37.719)))*43758.5453);
          float spawnHeight=(vSpawnPosition.y-spawnRange.x)/spawnRange.y;
          float spawnDistance=spawnReveal*1.35-spawnHeight-spawnNoise*.16;
          if(spawnDistance<0.)discard;
          float spawnEdge=(1.-smoothstep(0.,.18,spawnDistance))*(1.-smoothstep(.87,1.,spawnReveal));`);
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
          'outgoingLight+=vec3(.12,1.6,.38)*spawnEdge;\n#include <opaque_fragment>');
      };
      entry.materials.set(source, material); return material;
    };
    actor.model.traverse(mesh => {
      if (!mesh.isMesh) return;
      entry.originals.push({ mesh, material: mesh.material, castShadow: mesh.castShadow });
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(isolate) : isolate(mesh.material);
      mesh.castShadow = false;
    });
    this.entries[slot] = entry; return entry;
  }
  restore(entry) {
    if (entry.restored) return;
    entry.restored = true;
    for (const { mesh, material, castShadow } of entry.originals) { mesh.material = material; mesh.castShadow = castShadow; }
    for (const material of entry.materials.values()) material.dispose();
    entry.materials.clear(); entry.originals.length = 0;
    const actor = entry.actor; actor.spawning = false; actor.orientation.visible = entry.orientationVisible;
    if (actor.contactShadow) actor.contactShadow.visible = entry.shadowVisible;
    if (actor.bossLight) actor.bossLight.visible = entry.lightVisible;
  }
  update(dt) {
    this.clock += dt; this.particleMaterial.uniforms.time.value = this.clock;
    const attrs = this.particleGeometry.attributes;
    attrs.fade.array.fill(0); this.ringAlpha.array.fill(0);
    let active = 0;
    for (let slot = 0; slot < CAPACITY; slot++) {
      const entry = this.entries[slot]; if (!entry) continue;
      const actor = entry.actor;
      entry.age += dt;
      const t = entry.age, formed = SPAWN_TIMING.warning + SPAWN_TIMING.reveal;
      if (actor.hp <= 0 || !actor.root.parent || t >= formed + SPAWN_TIMING.linger) { this.remove(slot); continue; }
      if (t < 0) continue;
      active++;
      const fade = Math.min(1, t / .16) * (1 - THREE.MathUtils.smoothstep(t, formed, formed + SPAWN_TIMING.linger));
      entry.reveal.value = THREE.MathUtils.smoothstep(t, SPAWN_TIMING.warning, formed);
      if (!entry.restored) {
        actor.orientation.visible = t > SPAWN_TIMING.warning;
        if (t >= formed) this.restore(entry);
      }
      const radius = entry.radius * (.8 + .2 * THREE.MathUtils.smoothstep(t, 0, .3));
      this.dummy.position.set(entry.x, entry.y, entry.z);
      this.dummy.rotation.set(-Math.PI / 2, 0, t * .35);
      this.dummy.scale.setScalar(radius * 2.5); this.dummy.updateMatrix();
      this.rings.setMatrixAt(slot, this.dummy.matrix); this.ringAlpha.array[slot] = fade * (.82 + Math.sin(t * 13) * .12);
      for (let i = 0; i < PARTICLES; i++) {
        const id = slot * PARTICLES + i, j = id * 3, mist = i < 8;
        const phase = (t * (mist ? .65 : .8) + i * .137) % 1;
        const angle = i * 2.399 + t * (mist ? .9 : -1.9);
        const spread = radius * (mist ? .48 + phase * .45 : .9 - phase * .45);
        attrs.position.array[j] = entry.x + Math.cos(angle) * spread;
        attrs.position.array[j + 1] = entry.y + .1 + phase * entry.height * (mist ? .85 : 1.1);
        attrs.position.array[j + 2] = entry.z + Math.sin(angle) * spread;
        attrs.size.array[id] = mist ? radius * (.75 + phase * .6) : .035 + (i % 3) * .015;
        attrs.fade.array[id] = fade * Math.sin(phase * Math.PI) * (mist ? .38 : .95);
        attrs.mist.array[id] = mist ? 1 : 0;
      }
    }
    this.rings.visible = this.particles.visible = active > 0;
    this.rings.instanceMatrix.needsUpdate = true; this.ringAlpha.needsUpdate = true;
    for (const attribute of Object.values(attrs)) attribute.needsUpdate = true;
  }
  remove(slot) {
    const entry = this.entries[slot]; if (!entry) return;
    this.restore(entry); this.entries[slot] = null;
  }
  reset() {
    for (let slot = 0; slot < CAPACITY; slot++) this.remove(slot);
    this.clock = 0; this.update(0);
  }
  dispose() {
    this.reset(); this.rings.removeFromParent(); this.particles.removeFromParent(); this.rings.dispose();
    for (const resource of [this.texture, this.ringGeometry, this.ringMaterial, this.particleGeometry, this.particleMaterial]) resource.dispose();
  }
}
