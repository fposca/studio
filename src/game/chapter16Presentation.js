import * as THREE from 'three';
import { chapter16EffectBudget, chapter16PresentationState } from './chapter16PresentationState.js';

const vertex = `varying vec2 vUv;varying vec3 vLocal;void main(){vUv=uv;vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

// Art driven by the real chapter state. These objects never enter collision queries.
export function createChapter16Presentation(root, { rim, bossRoot, palette, tier, reducedMotion }) {
  let budget = chapter16EffectBudget(tier), time = 0, closureAge = 0, lastPhase = '', phasePulse = 0, attackPulse = 0, hitPulse = 0;
  let resonancePulse = 0, lastResonance = 0, lastShield = false, breakAge = 3;
  let state = chapter16PresentationState({});
  const uniform = { time: { value: 0 }, tint: { value: new THREE.Color(0x985acb) }, power: { value: .35 },
    boss: { value: new THREE.Vector2() }, radius: { value: 0 }, wake: { value: 0 }, resonance: { value: 0 }, closure: { value: 0 } };
  function shader(name, fragmentShader) {
    return new THREE.ShaderMaterial({ name, uniforms: uniform, vertexShader: vertex, fragmentShader,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  }
  for (const mat of [palette.floor, palette.plateAlt]) {
    const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = function(program, renderer) {
      compile.call(this, program, renderer);
      program.vertexShader = 'varying vec3 deckWorld;\n' + program.vertexShader;
      program.vertexShader = program.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\ndeckWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
      program.fragmentShader = 'varying vec3 deckWorld;\n' + program.fragmentShader;
      program.fragmentShader = program.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 plate=floor(deckWorld.xz/2.4);
        float wear=fract(sin(dot(plate,vec2(127.1,311.7)))*43758.5453);
        roughnessFactor=clamp(roughnessFactor*(.82+wear*.32),.28,.95);
        diffuseColor.rgb*=.91+wear*.14;`);
    };
    mat.customProgramCacheKey = () => key + '/ch16-panel-wear-v1'; mat.needsUpdate=true;
  }
  const ringMat = shader('Arena / reactive frequency rim', `varying vec2 vUv;uniform float time,power;uniform vec3 tint;
    void main(){float bands=.45+.55*pow(.5+.5*sin(vUv.x*201.-time*2.),6.);
    gl_FragColor=vec4(tint*(.6+power*.7),(.35+power*.6)*bands);
    #include <colorspace_fragment>
    }`);
  rim.material = ringMat; rim.userData.invasionVisionPreserve = true;
  const groundMat = shader('Arena / embedded frequency circuits', `varying vec3 vLocal;
    uniform float time,power,radius,wake,resonance,closure;uniform vec2 boss;uniform vec3 tint;
    void main(){vec2 p=vLocal.xy;float r=length(p),a=atan(p.y,p.x);
      float circuit=pow(max(0.,cos(a*12.+.12*sin(r*2.))),70.)*smoothstep(2.5,5.,r)*(1.-smoothstep(10.8,11.6,r));
      float packet=pow(max(0.,sin(r*3.-time*3.)),14.);
      float distanceToBoss=length(p-boss);float shock=exp(-abs(distanceToBoss-radius)*14.)*wake;
      float crack=pow(max(0.,cos(atan(p.y-boss.y,p.x-boss.x)*17.+sin(distanceToBoss*3.))),36.)*shock;
      float finalWave=exp(-abs(r-closure*17.)*5.)*step(.01,closure)*(1.-closure);
      gl_FragColor=vec4(tint,circuit*(.05+packet*.16+resonance*.3)+crack*.36+finalWave*.65);
      #include <colorspace_fragment>
    }`);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(11.65, 64), groundMat);
  ground.name = 'chapter16-arena-frequency-inlays'; ground.rotation.x = -Math.PI / 2; ground.position.set(0, .068, -25);
  ground.userData.invasionVisionPreserve = true; root.add(ground);

  // Warm key/cool rim distinguish skin and leather from the violet core. No shadows.
  const faceLight = new THREE.PointLight(0xffcf9e, 9, 7, 2);
  const backLight = new THREE.PointLight(0x83dfff, 5, 6, 2); root.add(faceLight, backLight);
  const aura = { value: 0 }, auraColor = { value: new THREE.Color(0x95e7ef) };
  function registerBoss(model) {
    const handled = new Set();
    model.traverse(object => { for (const mat of [object.material].flat()) {
      if (!mat?.isMeshStandardMaterial || handled.has(mat)) continue;
      handled.add(mat);
      const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
      mat.onBeforeCompile = function(program, renderer) {
        compile.call(this, program, renderer); program.uniforms.ruloAura = aura; program.uniforms.ruloAuraColor = auraColor;
        program.fragmentShader = 'uniform float ruloAura;uniform vec3 ruloAuraColor;\n' + program.fragmentShader;
        program.fragmentShader = program.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float ruloRim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.);
          totalEmissiveRadiance+=ruloAuraColor*ruloRim*ruloAura;`);
      };
      mat.customProgramCacheKey = () => key + '/rulo-frequency-rim-v1'; mat.needsUpdate = true;
    } });
  }
  const shieldRings = new THREE.Group(); shieldRings.name = 'chapter16-shield-harmonics'; root.add(shieldRings);
  const shieldMat = new THREE.MeshBasicMaterial({ color: 0xc093ff, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const geometry = new THREE.TorusGeometry(1.45, .015, 4, 64);
  for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(geometry, shieldMat); ring.rotation.x = Math.PI / 2 + (i - 1) * .3; shieldRings.add(ring); }
  shieldRings.traverse(o => { o.userData.invasionVisionPreserve = true; });
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.095), shieldMat, 18);
  shards.name = 'chapter16-shield-frequency-fragments'; shards.userData.invasionVisionPreserve = true; root.add(shards);
  const dummy = new THREE.Object3D();
  const seeds = new Float32Array(80 * 3);
  for (let i = 0; i < 80; i++) seeds.set([i / 80, (i * .618034) % 1, (i * .381966) % 1], i * 3);
  const pointsGeo = new THREE.BufferGeometry(); pointsGeo.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const pointsMat = new THREE.ShaderMaterial({ uniforms: { ...uniform, origin: { value: bossRoot.position }, pull: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time,pull;uniform vec3 origin;varying float alpha;
      void main(){float life=fract(position.x+time*.13);float angle=position.y*6.283+time*.2;
        vec3 start=origin+vec3(cos(angle)*(.5+position.z),.7+position.z*1.4,sin(angle)*.65);
        vec3 p=mix(start,vec3(0.,4.1,-36.),life*pull);
        alpha=sin(life*3.14159);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(32./max(1.,-mv.z),1.,4.);}`,
    fragmentShader: `uniform vec3 tint;varying float alpha;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tint,(1.-smoothstep(.1,1.,r))*alpha*.65);}`,
  });
  const points = new THREE.Points(pointsGeo, pointsMat); points.frustumCulled = false; points.userData.invasionVisionPreserve = true; root.add(points);
  const playerRingMat = new THREE.MeshBasicMaterial({ color: 0x8effe3, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const playerRing = new THREE.Mesh(new THREE.RingGeometry(.94, 1.03, 48), playerRingMat); playerRing.rotation.x = -Math.PI / 2; playerRing.userData.invasionVisionPreserve = true; root.add(playerRing);
  const memories = [], memoryMaterials = new Map();
  function registerMemories(groups) {
    // Screen-door dissolution keeps opaque depth sorting and never changes collision proxies.
    const convert = source => {
      if (memoryMaterials.has(source)) return memoryMaterials.get(source);
      const mat = source.clone(), compile = source.onBeforeCompile, key = source.customProgramCacheKey();
      if (source.isShaderMaterial) mat.uniforms = source.uniforms;
      mat.onBeforeCompile = function(program, renderer) {
        compile.call(this, program, renderer); program.uniforms.memoryClosure = uniform.closure;
        program.fragmentShader = 'uniform float memoryClosure;\n' + program.fragmentShader;
        program.fragmentShader = program.fragmentShader.replace(/void main\(\)\s*\{/, `void main(){
          float memoryNoise=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
          if(memoryClosure>memoryNoise) discard;`);
      };
      mat.customProgramCacheKey = () => key + '/ch16-memory-dissolve';
      memoryMaterials.set(source, mat); return mat;
    };
    for (const group of groups) if (group) {
      memories.push(group);
      group.traverse(object => { if (object.material) object.material = Array.isArray(object.material) ? object.material.map(convert) : convert(object.material); });
    }
  }
  const targetColor = new THREE.Color();
  const violet = new THREE.Color(0xb66df8), red = new THREE.Color(0xed647d), cyan = new THREE.Color(0x71eedb);
  function applyQuality(tier) { budget = chapter16EffectBudget(tier); pointsGeo.setDrawRange(0, budget.motes); }
  applyQuality(tier);
  return {
    registerBoss, registerMemories, applyQuality,
    attack() { attackPulse = 1; }, impact() { hitPulse = 1; },
    update(dt, p, player, attacks, contained = false) {
      const step = Math.max(0, dt); if (!reducedMotion) time += step;
      if (p.completed) closureAge = contained ? 6.8 : closureAge + step; else closureAge = 0;
      state = chapter16PresentationState(p, closureAge);
      if (state.state !== lastPhase) { phasePulse = 1; lastPhase = state.state; }
      if (state.resonance > lastResonance) resonancePulse = 1; lastResonance = state.resonance;
      if (lastShield && p.shieldBroken) breakAge = 0; lastShield = state.shield;
      breakAge = Math.min(3, breakAge + step);
      attackPulse = Math.max(0, attackPulse - step * 1.7); hitPulse = Math.max(0, hitPulse - step * 2.6);
      phasePulse = Math.max(0, phasePulse - step * .5); resonancePulse = Math.max(0, resonancePulse - step * .8);
      uniform.time.value = time; targetColor.copy(violet).lerp(red, state.red).lerp(cyan, state.cyan); uniform.tint.value.lerp(targetColor,1-Math.exp(-step*2.6));
      uniform.power.value = .2 + state.energy * .25 + (reducedMotion ? 0 : attackPulse * .55 + phasePulse * .3 + Math.sin(time) * .06);
      uniform.closure.value = state.closure;
      for (const memory of memories) memory.visible = state.closure < 1;
      uniform.boss.value.set(bossRoot.position.x, -(bossRoot.position.z + 25));
      uniform.radius.value = attacks.waveRadius; uniform.wake.value = attacks.wave ? 1 : 0; uniform.resonance.value = state.cyan * .4 + resonancePulse;
      faceLight.position.set(bossRoot.position.x - 1.6, 3.1, bossRoot.position.z + 2.7);
      backLight.position.set(bossRoot.position.x + 1, 2.4, bossRoot.position.z - 1.8);
      faceLight.intensity = p.bossIntroduced ? p.defeated ? 5.5 : 10 : 0;
      backLight.intensity = p.bossIntroduced && !p.defeated ? 5 + attackPulse * 2 : 0;
      aura.value = p.defeated ? 0 : (state.shield ? .2 : .025) + state.red * .3 + attackPulse * .4 + hitPulse * .3;
      auraColor.value.copy(cyan).lerp(violet, state.red * .6);
      shieldRings.position.copy(bossRoot.position); shieldRings.position.y += 1.5;
      shieldRings.visible = state.shield || breakAge < 1.2;
      shieldRings.children.forEach((ring, i) => {
        ring.position.y = (i - 1) * .65; ring.rotation.z = time * (.25 + i * .1);
        ring.scale.setScalar(1 + hitPulse * .1 + (state.shield ? 0 : breakAge * 1.8));
      });
      shieldMat.opacity = state.shield ? .3 + attackPulse * .2 + hitPulse * .35 : Math.max(0, 1 - breakAge / 1.2) * .6;
      shards.visible = !state.shield && breakAge < 1.2;
      if (shards.visible) for (let i = 0; i < 18; i++) {
        const a = i * 2.39996, r = 1.3 + breakAge * 2;
        dummy.position.set(bossRoot.position.x + Math.cos(a) * r, 1.5 + Math.sin(i * 1.7) * r * .6, bossRoot.position.z + Math.sin(a) * r);
        dummy.rotation.set(a + time, a, 0); dummy.scale.setScalar(1 - breakAge / 1.2); dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix);
      }
      if (shards.visible) shards.instanceMatrix.needsUpdate = true;
      points.visible = p.bossIntroduced && !p.defeated && (state.shield || state.red > .02 || attackPulse > .1);
      pointsMat.uniforms.pull.value = state.red;
      playerRing.position.set(player.x, .09, player.z); playerRing.scale.setScalar(1 + (1 - resonancePulse) * 2.8);
      playerRing.visible = resonancePulse > 0; playerRingMat.opacity = resonancePulse * .6;
      palette.floor.envMapIntensity = .62; palette.plateAlt.envMapIntensity = .85;
    },
    get state() { return state; },
    get status() { return { ...state, budget, ringPower: uniform.power.value, ruloLight: faceLight.intensity, shieldBreaking: shards.visible, resonancePulse, closureAge, memoriesVisible: state.closure < 1 }; },
    dispose() { shards.dispose(); for (const mat of memoryMaterials.values()) mat.dispose(); memoryMaterials.clear(); },
  };
}
