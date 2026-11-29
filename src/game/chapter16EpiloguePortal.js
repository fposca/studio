import * as THREE from 'three';

const vertex = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const membrane = `
uniform float uTime; uniform float uOpen; uniform float uCrossing; varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x),t=uTime*.23;
  float n=noise(p*4.+vec2(t,-t))*.65+noise(p*9.-vec2(t*.7,t))*.35;
  float spiral=sin(a*4.+r*21.-t*5.+n*4.);
  float veins=pow(max(0.,spiral),12.);
  float rim=exp(-abs(r-.94)*48.);
  float depth=pow(max(0.,1.-r),2.);
  float ripple=pow(max(0.,sin(r*45.-t*9.+n*2.)),14.)*.18;
  vec3 color=mix(vec3(.006,.016,.036),vec3(.025,.18,.2),n);
  color+=vec3(.06,.72,.65)*(veins*.36+ripple)*smoothstep(.15,.85,r);
  color+=vec3(.18,.19,.48)*depth*(.4+n);
  color+=vec3(.32,1.,.88)*rim*.9;
  color+=vec3(.35,.8,.75)*uCrossing*(.25+veins*.5);
  float alpha=(.82+rim*.15)*uOpen*(1.-smoothstep(.97,1.,r));
  gl_FragColor=vec4(color,alpha);
  #include <colorspace_fragment>
}`;
const floorFragment = `varying vec2 vUv;uniform float uOpen;
void main(){float r=length(vUv-.5)*2.;float glow=exp(-r*r*4.)*.16+exp(-abs(r-.68)*65.)*.55;
gl_FragColor=vec4(.15,.9,.8,glow*uOpen*(1.-smoothstep(.88,1.,r)));
#include <colorspace_fragment>
}`;

// Resources belong to the existing scene. No render target, dynamic shadows or extra loop.
export function createEpiloguePortal(scene, { mobile = false, reducedMotion = false, initialProgress = {} } = {}) {
  const root = new THREE.Group(); root.name = 'Epilogue / temporal aperture';
  root.position.set(8.65, 1.45, -10.7); root.rotation.y = -.2; root.visible = false; scene.add(root);
  const aperture = new THREE.Group(); root.add(aperture);
  const steel = new THREE.MeshStandardMaterial({ color: 0x274149, roughness: .3, metalness: .84, transparent: true });
  const trim = new THREE.MeshStandardMaterial({ color: 0xa3adb0, roughness: .24, metalness: .8, transparent: true });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x86fff1, transparent: true, depthWrite: false, toneMapped: false });
  const amber = new THREE.MeshBasicMaterial({ color: 0xf6cf95, transparent: true, depthWrite: false, toneMapped: false });
  const uniforms = { uTime: { value: 0 }, uOpen: { value: 0 }, uCrossing: { value: 0 } };
  const fieldMat = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: membrane, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const add = (geometry, material, z = 0, parent = aperture) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.z = z; parent.add(mesh); return mesh;
  };
  add(new THREE.TorusGeometry(1.22, .07, 8, 72), steel);
  add(new THREE.TorusGeometry(1.29, .018, 5, 72), trim, -.025);
  add(new THREE.TorusGeometry(1.16, .022, 5, 72), cyan, .055);
  add(new THREE.TorusGeometry(1.235, .012, 5, 72), amber, .071);
  const field = add(new THREE.PlaneGeometry(2.3, 2.3), fieldMat, .012); field.renderOrder = 2;
  const rotors = [];
  for (let i = 0; i < 3; i++) {
    const rotor = add(new THREE.TorusGeometry(1.1 + i * .026, .012, 4, 40, Math.PI * 1.22), i === 1 ? amber : cyan, .035 + i * .024);
    rotor.rotation.z = i * 2.1; rotors.push(rotor);
  }
  const dummy = new THREE.Object3D();
  const clamps = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .15, .14), trim, 12);
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.018, .048, .014), cyan, 60);
  [clamps, ticks].forEach((mesh, j) => {
    for (let i = 0; i < mesh.count; i++) {
      const a = i / mesh.count * Math.PI * 2, radius = j ? 1.31 : 1.22;
      dummy.position.set(Math.sin(a) * radius, Math.cos(a) * radius, .04);
      dummy.rotation.set(0, 0, -a); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    aperture.add(mesh);
  });
  aperture.traverse(object => { if (object.isMesh && object !== field) object.renderOrder = 3; });
  const floorMat = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: floorFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.42; root.add(floor);
  const pointCount = mobile ? 32 : 64, seeds = new Float32Array(pointCount * 3);
  for (let i = 0; i < pointCount; i++) seeds.set([i / pointCount, (i * .61803398875) % 1, (i * .381966) % 1], i * 3);
  const particleGeometry = new THREE.BufferGeometry(); particleGeometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const particleMat = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `uniform float uTime;uniform float uOpen;varying float vAlpha;
    void main(){float age=fract(position.x+uTime*.09);float a=position.y*6.283+age*1.5;
    float r=1.17+age*.36;vec3 p=vec3(cos(a)*r,sin(a)*r,(position.z-.5)*.5);
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(32./max(1.,-mv.z),1.5,5.);vAlpha=sin(age*3.14159)*uOpen;}`,
    fragmentShader: `varying float vAlpha;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.45,1.,.88,pow(max(0.,1.-r),2.)*vAlpha);}`,
  });
  const particles = new THREE.Points(particleGeometry, particleMat); particles.frustumCulled = false; aperture.add(particles);
  const light = new THREE.PointLight(0x6fffee, 0, 5, 2); light.position.z = .5; root.add(light);
  let elapsed = 0, opening = 0, closing = initialProgress.farewellSeen ? 4 : 0, departed = !!initialProgress.farewellSeen;
  function update(dt, progress, companion, paused = false) {
    const step = paused ? 0 : Math.min(.05, Math.max(0, dt));
    if (progress.farewellSeen && !departed) closing = Math.min(4, closing + step);
    const active = progress.epilogueTalked?.length === 3 && closing < 3.7 && !departed;
    opening = THREE.MathUtils.damp(opening, active ? 1 : 0, 3.5, step);
    const close = THREE.MathUtils.smoothstep(closing, 2.25, 3.7);
    const strength = opening * (1 - close);
    root.visible = active || strength > .002;
    if (root.visible) {
      if (!reducedMotion) elapsed += step;
      uniforms.uTime.value = elapsed; uniforms.uOpen.value = strength;
      uniforms.uCrossing.value = reducedMotion ? 0 : Math.max(0, 1 - Math.abs(closing - 1.9) / .5) * .5;
      aperture.scale.set(Math.max(.01, 1 - close * .98), Math.max(.01, 1 - close * .8), 1);
      [steel, trim, cyan, amber].forEach(mat => { mat.opacity = strength; });
      rotors.forEach((rotor, i) => { rotor.rotation.z = i * 2.1 + elapsed * (i === 1 ? -.15 : .12); });
    }
    light.intensity = root.visible ? strength * (3.5 + uniforms.uCrossing.value * 3) : 0;
    if (companion && progress.farewellSeen) {
      // Cross at the original scale; disappear into the light instead of shrinking.
      const travel = THREE.MathUtils.smoothstep(closing, .2, 1.9);
      companion.position.set(6.4 + travel * 2.25, 0, -10.6 - travel * .1);
      companion.rotation.y = Math.PI / 2;
      companion.visible = !departed && closing < 1.9;
      if (companion.visible) {
        const fade = 1 - THREE.MathUtils.smoothstep(closing, 1.5, 1.9);
        companion.traverse(object => { if (object.isMesh) for (const mat of [object.material].flat()) {
          if (!mat) continue;
          if (mat.userData.epilogueOpacity === undefined) mat.userData.epilogueOpacity = mat.opacity;
          mat.transparent = true; mat.opacity = mat.userData.epilogueOpacity * fade;
        } });
      }
    }
    if (closing >= 3.7) { departed = true; root.visible = false; light.intensity = 0; }
  }
  return { root, update, get status() { return { visible: root.visible, strength: uniforms.uOpen.value, time: elapsed, departed, particles: pointCount }; } };
}
