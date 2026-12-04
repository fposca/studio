import * as THREE from 'three';

// Two draw calls, fixed particle/decal limits, and no new meshes per impact.
export class NeonBloomBlood {
  constructor(scene, groundHeight = () => .012) {
    this.groundHeight = groundHeight; this.cursor = 0; this.markCursor = 0;
    this.drops = Array.from({ length: 160 }, () => ({ life: 0 }));
    this.marks = Array.from({ length: 56 }, () => ({ life: 0 }));
    this.dummy = new THREE.Object3D(); this.velocity = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0); this.color = new THREE.Color();
    this.geometry = new THREE.SphereGeometry(1, 8, 5);
    this.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .22, metalness: 0, emissive: 0x163409, emissiveIntensity: .18 });
    this.root = new THREE.InstancedMesh(this.geometry, this.material, this.drops.length);
    this.root.name = 'Zombies / green blood droplets'; this.root.frustumCulled = false;
    this.root.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.markGeometry = new THREE.PlaneGeometry(1, 1);
    this.opacity = new THREE.InstancedBufferAttribute(new Float32Array(this.marks.length), 1).setUsage(THREE.DynamicDrawUsage);
    this.markGeometry.setAttribute('opacity', this.opacity);
    this.markMaterial = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: `attribute float opacity; varying vec2 vUv; varying float vOpacity;
        void main(){vUv=uv;vOpacity=opacity;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv; varying float vOpacity;
        void main(){
          vec2 p=vUv*2.-1.; float a=atan(p.y,p.x), r=length(p);
          float edge=.65+.08*sin(a*5.)+.05*cos(a*9.+1.);
          float body=1.-smoothstep(edge-.035,edge,r);
          float flecks=1.-smoothstep(.055,.085,length(p-vec2(.74,.25)));
          flecks=max(flecks,1.-smoothstep(.035,.065,length(p-vec2(-.72,-.47))));
          float alpha=max(body,flecks)*vOpacity;
          if(alpha<.005)discard;
          vec3 tint=mix(vec3(.06,.21,.02),vec3(.23,.47,.045),(1.-smoothstep(.1,.65,r)));
          float shine=pow(max(0.,1.-length((p-vec2(-.15,.17))*vec2(3.,7.))),4.);
          gl_FragColor=vec4(tint+vec3(.12,.22,.06)*shine,alpha);
        }`,
    });
    this.splats = new THREE.InstancedMesh(this.markGeometry, this.markMaterial, this.marks.length);
    this.splats.name = 'Zombies / fading green blood stains'; this.splats.frustumCulled = false;
    this.splats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.root, this.splats); this.reset();
  }
  hit(x, y, z, dx, dz, strength = 1) {
    const count = Math.round(11 * strength), length = Math.hypot(dx, dz) || 1;
    dx /= length; dz /= length;
    for (let i = 0; i < count; i++) {
      const p = this.drops[this.cursor], angle = i * 2.399 + this.cursor * .17;
      const speed = (1.1 + (i % 4) * .32) * Math.sqrt(strength), spread = .65 + i % 3 * .22;
      Object.assign(p, { x, y, z, vx: -dx*speed + Math.cos(angle)*spread, vy: .7 + (i % 5)*.31,
        vz: -dz*speed + Math.sin(angle)*spread, life: 1.3, size: (.017 + (i % 4)*.007)*Math.sqrt(strength), mark: i % 3 === 0 });
      this.root.setColorAt(this.cursor, this.color.setHex([0x50aa22, 0x2a731b, 0x6cc42e][i % 3]));
      this.cursor = (this.cursor + 1) % this.drops.length;
    }
    this.root.instanceColor.needsUpdate = true; this.root.visible = true;
  }
  runover(x, y, z, dx, dz, strength = 1) {
    const start = this.cursor;
    this.hit(x, y, z, dx, dz, 3 + strength);
    // A broad, upward liquid spray, reusing the same bounded droplet pool.
    for (let i = start; i !== this.cursor; i = (i + 1) % this.drops.length) {
      const p = this.drops[i];
      p.vx *= 1.5; p.vz *= 1.5; p.vy = 2.4 + (i % 6) * .7;
      p.size *= 1.5; p.life = 2.4;
    }
    this.stain(x, z, .35 + strength * .25);
  }
  stain(x, z, size) {
    const i = this.markCursor, p = this.marks[i];
    p.life = 6.5; this.dummy.position.set(x, this.groundHeight(x, z), z);
    this.dummy.rotation.set(-Math.PI / 2, 0, i * 2.399);
    this.dummy.scale.set(size*2, size*(1.3+i%3*.2), 1); this.dummy.updateMatrix();
    this.splats.setMatrixAt(i, this.dummy.matrix); this.opacity.array[i] = .86;
    this.splats.instanceMatrix.needsUpdate = true; this.splats.visible = true;
    this.markCursor = (i + 1) % this.marks.length;
  }
  update(dt) {
    let active = 0, stains = 0;
    for (let i = 0; i < this.drops.length; i++) {
      const p = this.drops[i]; if (p.life <= 0) continue;
      p.life = Math.max(0, p.life - dt); p.vy -= dt * 8.5;
      p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
      if (p.y <= this.groundHeight(p.x,p.z) + p.size) {
        if (p.mark) this.stain(p.x,p.z,p.size*5);
        p.life = 0;
      }
      this.dummy.position.set(p.x,p.y,p.z);
      this.velocity.set(p.vx,p.vy,p.vz).normalize(); this.dummy.quaternion.setFromUnitVectors(this.up,this.velocity);
      const size = p.life > 0 ? p.size*Math.min(1,p.life*5) : 0;
      this.dummy.scale.set(size,size*(1.5+Math.min(.7,Math.abs(p.vy)*.12)),size);
      this.dummy.updateMatrix(); this.root.setMatrixAt(i,this.dummy.matrix);
      if (p.life > 0) active++;
    }
    for (let i = 0; i < this.marks.length; i++) {
      const p = this.marks[i]; p.life = Math.max(0,p.life-dt);
      this.opacity.array[i] = Math.min(.86,p.life*.43); if (p.life > 0) stains++;
    }
    this.root.instanceMatrix.needsUpdate = true; this.opacity.needsUpdate = true;
    this.root.visible = active > 0; this.splats.visible = stains > 0;
  }
  reset() {
    for (const p of this.drops) p.life = 0;
    for (const p of this.marks) p.life = 0;
    this.dummy.scale.setScalar(0); this.dummy.updateMatrix();
    for (let i = 0; i < this.drops.length; i++) this.root.setMatrixAt(i,this.dummy.matrix);
    this.cursor = this.markCursor = 0; this.update(0);
  }
  dispose() {
    this.root.removeFromParent(); this.splats.removeFromParent(); this.root.dispose(); this.splats.dispose();
    this.geometry.dispose(); this.material.dispose(); this.markGeometry.dispose(); this.markMaterial.dispose();
  }
}
