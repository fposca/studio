import * as THREE from 'three';
import { NeonBloomWheelDebris } from './NeonBloomWheelDebris.js';

const SPARKS = 96, FLASHES = 4;
function batch(count, attributes, vertexShader, fragmentShader) {
  const plane = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = plane.index.clone();
  geometry.setAttribute('position', plane.attributes.position.clone());
  geometry.setAttribute('uv', plane.attributes.uv.clone()); plane.dispose();
  for (const [name, size] of Object.entries(attributes))
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false;
  return mesh;
}

// Tapered, camera-facing streaks with a hot core. Fixed buffers keep hits at
// two draw calls, with no geometries, materials or textures allocated per hit.
export class NeonBloomHitEffects {
  constructor(scene, groundHeight) {
    this.groundHeight = groundHeight;
    this.sparks = Array.from({ length: SPARKS }, () => ({ life: 0 }));
    this.flashes = Array.from({ length: FLASHES }, () => ({ life: 0 }));
    this.cursor = 0; this.flashCursor = 0;
    this.trails = batch(SPARKS, { head: 3, tail: 3, thickness: 1, fade: 1, tint: 3 }, `
      attribute vec3 head; attribute vec3 tail; attribute float thickness; attribute float fade; attribute vec3 tint;
      varying vec2 vUv; varying float vFade; varying vec3 vTint;
      void main(){
        vec4 h=modelViewMatrix*vec4(head,1.), t=modelViewMatrix*vec4(tail,1.);
        vec2 axis=h.xy-t.xy; float lengthSq=dot(axis,axis);
        vec2 across=lengthSq>.000001?vec2(-axis.y,axis.x)*inversesqrt(lengthSq):vec2(1.,0.);
        vec4 center=mix(t,h,uv.x);
        center.xy+=across*position.y*thickness;
        vUv=uv;vTint=tint;vFade=(h.z<-.12&&t.z<-.12)?fade:0.;
        gl_Position=projectionMatrix*center;
      }`, `
      varying vec2 vUv; varying float vFade; varying vec3 vTint;
      void main(){
        float taper=.18+.82*sin(vUv.x*3.14159265);
        float edge=abs(vUv.y*2.-1.)/taper;
        float halo=pow(max(0.,1.-edge),1.7);
        float core=1.-smoothstep(.12,.38,edge);
        float lengthFade=smoothstep(0.,.19,vUv.x)*(1.-smoothstep(.9,1.,vUv.x));
        float a=halo*lengthFade*vFade;
        if(a<.006)discard;
        vec3 color=mix(vTint,vec3(1.,.98,.85),core*.94);
        gl_FragColor=vec4(color,a);
      }`);
    this.trails.name = 'NeonBoy damage / defined incandescent spark trails';
    this.glints = batch(FLASHES, { center: 3, extent: 1, fade: 1, turn: 1, age: 1 }, `
      attribute vec3 center; attribute float extent; attribute float fade; attribute float turn; attribute float age;
      varying vec2 vUv; varying float vFade; varying float vAge;
      void main(){
        vec4 p=modelViewMatrix*vec4(center,1.);
        float c=cos(turn),s=sin(turn);
        p.xy+=mat2(c,-s,s,c)*position.xy*extent;
        vUv=uv;vFade=p.z<-.12?fade:0.;vAge=age;
        gl_Position=projectionMatrix*p;
      }`, `
      varying vec2 vUv; varying float vFade; varying float vAge;
      void main(){
        vec2 p=vUv*2.-1.;float r=length(p),angle=atan(p.y,p.x);
        float core=exp(-r*r*68.);
        float rays=pow(abs(cos(angle*4.)),22.)*(1.-smoothstep(.08,.95,r));
        float halo=exp(-r*r*8.)*.15;
        float ring=(1.-smoothstep(.018,.06,abs(r-(.22+vAge*.55))))*.18*(1.-vAge);
        float a=(core+rays*.6+halo+ring)*vFade;
        if(a<.006)discard;
        gl_FragColor=vec4(mix(vec3(1.,.3,.07),vec3(1.,.98,.82),clamp(core+rays,.0,1.)),a);
      }`);
    this.glints.name = 'NeonBoy damage / brief impact star and halo';
    // Keep the brief contact flash readable over the hero's silhouette.
    // The moving embers still respect scene depth.
    this.glints.material.depthTest = false; this.glints.renderOrder = 25;
    scene.add(this.trails, this.glints);this.wheelDebris=new NeonBloomWheelDebris(scene,groundHeight); this.reset();
  }
  hit(point, normal, strength = 1, compact = false, kind = 'body') {
    strength = THREE.MathUtils.clamp(strength, .55, 1.5);
    const heavy=kind==='tire';
    const scale = compact ? .55 : 1, count = Math.round((heavy?38:22) + strength * 6);
    const direction = Math.atan2(normal.z, normal.x);
    for (let i = 0; i < count; i++) {
      const p = this.sparks[this.cursor], angle = i * 2.399 + this.cursor * .47;
      const speed = (1.6 + (i % 6) * .53) * Math.sqrt(strength) * scale * (heavy?1.6:1);
      // The wider fan remains legible around the silhouette; the bias locates the hit.
      const vx = (Math.cos(angle) * .85 + Math.cos(direction) * .48) * speed;
      const vz = (Math.sin(angle) * .85 + Math.sin(direction) * .48) * speed;
      const life = (heavy?.4:.28) + (i % 7) * (heavy?.07:.058);
      Object.assign(p, { x: point.x, y: point.y + Math.sin(angle) * .035, z: point.z,
        vx, vy: (.65 + (i % 5) * .52) * scale, vz, life, total: life,
        width: (.022 + (i % 3) * .009) * scale * (heavy?1.6:1), trail:heavy?1.65:1, bounce: false,
        r: 1, g: heavy?.55+(i%3)*.1:i % 6 === 0 ? .24 : .47 + (i % 3) * .1, b: heavy?.08:i % 6 === 0 ? .48 : .055 });
      this.cursor = (this.cursor + 1) % SPARKS;
    }
    const flash = this.flashes[this.flashCursor];
    Object.assign(flash, { x: point.x, y: point.y, z: point.z, life: .19, total: .19,
      size: (.65 + strength * .17) * scale * (heavy?1.4:1), turn: direction * .45 });
    this.flashCursor = (this.flashCursor + 1) % FLASHES;
    if(heavy)this.wheelDebris.hit(point,normal,compact);
    this.update(0);
  }
  update(dt) {
    const attrs = this.trails.geometry.attributes, flashAttrs = this.glints.geometry.attributes;
    let active = 0, flashes = 0;
    for (let i = 0; i < SPARKS; i++) {
      const p = this.sparks[i]; attrs.fade.array[i] = 0;
      if (p.life <= 0) continue;
      p.life = Math.max(0, p.life - dt); if (!p.life) continue;
      const drag = Math.exp(-dt * 1.8); p.vx *= drag; p.vz *= drag; p.vy -= dt * 9.6;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const ground = this.groundHeight(p.x, p.z) + .025;
      if (p.y < ground) {
        p.y = ground;
        if (!p.bounce) { p.vy = Math.abs(p.vy) * .27; p.vx *= .55; p.vz *= .55; p.bounce = true; p.life = Math.min(p.life, .18); }
        else { p.life = 0; continue; }
      }
      const remaining = p.life / p.total, trailTime = (.025 + remaining * .038) * (p.trail||1);
      attrs.head.setXYZ(i, p.x, p.y, p.z);
      attrs.tail.setXYZ(i, p.x - p.vx * trailTime, Math.max(ground, p.y - p.vy * trailTime), p.z - p.vz * trailTime);
      attrs.thickness.array[i] = p.width * (.4 + remaining * .6);
      attrs.fade.array[i] = Math.min(1, p.life / .16);
      attrs.tint.setXYZ(i, p.r, p.g * (.6 + remaining * .4), p.b);
      active++;
    }
    for (let i = 0; i < FLASHES; i++) {
      const p = this.flashes[i]; flashAttrs.fade.array[i] = 0;
      p.life = Math.max(0, p.life - dt); if (!p.life) continue;
      const age = 1 - p.life / p.total;
      flashAttrs.center.setXYZ(i, p.x, p.y, p.z);
      flashAttrs.extent.array[i] = p.size * (.7 + age * .45);
      flashAttrs.fade.array[i] = (1 - age) ** 1.6;
      flashAttrs.turn.array[i] = p.turn; flashAttrs.age.array[i] = age; flashes++;
    }
    for (const attribute of Object.values(attrs)) if (attribute.isInstancedBufferAttribute) attribute.needsUpdate = true;
    for (const attribute of Object.values(flashAttrs)) if (attribute.isInstancedBufferAttribute) attribute.needsUpdate = true;
    this.trails.visible = active > 0; this.glints.visible = flashes > 0;this.wheelDebris.update(dt);
  }
  reset() {
    for (const p of this.sparks) p.life = 0;
    for (const p of this.flashes) p.life = 0;
    this.cursor = this.flashCursor = 0; this.wheelDebris.reset();this.update(0);
  }
  dispose() {
    this.reset();this.wheelDebris.dispose();
    for (const mesh of [this.trails, this.glints]) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); }
  }
}
