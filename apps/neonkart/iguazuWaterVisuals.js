import * as THREE from 'three';

// The cliff stays behind z=0; the water starts at z=3.2 and falls outwards.
// Keeping these envelopes separate prevents the rocks from hiding the curtain.
export function createIguazuCliffGeometry(width, height, seed = 0, cap = false) {
  const positions = [], uvs = [], colors = [], indices = [];
  const columns = Math.ceil(width / 2), rows = cap ? 6 : 22;
  for (let i = 0; i <= columns; i++) {
    const u = i / columns, x = (u - .5) * width;
    const crown = height + Math.sin(u * 19 + seed) * 1.8 + Math.sin(u * 51 + seed) * .65;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const erosion = Math.sin(u * 38 + seed) * .65 + Math.sin(u * 91 + v * 7) * .3;
      const strata = Math.sin(v * 43 + Math.sin(u * 12 + seed)) * .5;
      const bow = -Math.sin(u * Math.PI) * 6;
      const z = bow + (cap ? -v * 22 - 1 : -1.7 + erosion + strata);
      const y = cap ? crown + Math.sin(v * 7 + u * 19) * v * .6 : -8.3 + (crown + 8.3) * v;
      positions.push(x, y, z);
      uvs.push(x / 12 + seed, cap ? v * 2.2 : y / 10);
      const shade = cap ? .66 : .58 + v * .3 + strata * .1;
      colors.push(shade * .96, shade, shade * .92);
      if (i < columns && j < rows) {
        const a = i * (rows + 1) + j;
        indices.push(a, a + 1, a + rows + 1, a + 1, a + rows + 2, a + rows + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

export function createIguazuFallGeometry(width, height, seed = 0) {
  const positions = [], uvs = [], flows = [], indices = [], columns = 24, rows = 28;
  for (let i = 0; i <= columns; i++) {
    const u = i / columns;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const crown = Math.sin(u * 11 + seed) * .18;
      const x = (u - .5) * width * (.94 + v * .12 + v * v * .22) + Math.sin(v * 9 + seed) * v * .3;
      const y = -v * height + crown * (1 - v);
      const z = 3.2 + Math.sin(v * Math.PI * .5) * 2.8 + v * v * 1.8
        + Math.sin(u * 42 + seed) * .13 + Math.sin(u * 83 + v * 8) * v * .16;
      positions.push(x, y, z); uvs.push(u, v);
      flows.push(u * width / 10 + seed * .17, v * height / 26 + seed * .31);
      if (i < columns && j < rows) {
        const a = i * (rows + 1) + j;
        indices.push(a, a + rows + 1, a + 1, a + 1, a + rows + 1, a + rows + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('flowUv', new THREE.Float32BufferAttribute(flows, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

export function createIguazuWaterMaterials(flowMap) {
  const clock = { value: 0 };
  const uniforms = () => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: clock, uFlow: { value: flowMap } });
  const waterfall = new THREE.ShaderMaterial({
    name: 'Iguazu / photographic turbulent waterfall', uniforms: uniforms(),
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    vertexShader: `uniform float uTime; attribute vec2 flowUv; varying vec2 vUv; varying vec2 vFlow;
      #include <fog_pars_vertex>
      void main(){ vUv=uv; vFlow=flowUv; vec3 p=position;
        p.z+=sin(flowUv.x*21.+uTime*3.-uv.y*13.)*.14*uv.y;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; uniform sampler2D uFlow; varying vec2 vUv; varying vec2 vFlow;
      #include <fog_pars_fragment>
      void main(){
        vec2 q=vFlow; q.x+=sin(q.y*5.-uTime*1.9)*.012;
        float a=texture2D(uFlow,q+vec2(0.,-uTime*.31)).r;
        float b=texture2D(uFlow,q*vec2(1.83,1.37)+vec2(.23,-uTime*.46)).r;
        float turbulence=clamp(a*a*.78+b*b*.22,0.,1.);
        float edgeWidth=.055+b*.095;
        float edge=smoothstep(0.,edgeWidth,vUv.x)*smoothstep(0.,edgeWidth,1.-vUv.x);
        float base=smoothstep(.66,1.,vUv.y);
        float veil=smoothstep(.02,.32,a+b*.28);
        vec3 water=mix(vec3(.045,.12,.09),vec3(.96,1.,.95),turbulence);
        water=mix(water,vec3(.94,.99,.96),base*.16);
        gl_FragColor=vec4(water,edge*mix(.45,.94,veil)*(1.-smoothstep(.96,1.,vUv.y)*.4));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const foam = new THREE.ShaderMaterial({
    name: 'Iguazu / drifting foam', uniforms: uniforms(), transparent: true, depthWrite: false,
    side: THREE.DoubleSide, fog: true,
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; uniform sampler2D uFlow; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){
        vec2 p=(vUv-.5)*2.; float radius=length(p);
        float a=texture2D(uFlow,vUv*2.3+vec2(uTime*.017,-uTime*.035)).r;
        float b=texture2D(uFlow,vUv*4.9+vec2(-uTime*.023,uTime*.02)).r;
        float edge=1.-smoothstep(.35,1.,radius+(a-.5)*.22);
        float froth=smoothstep(.13,.75,a*.7+b*.5);
        gl_FragColor=vec4(mix(vec3(.48,.71,.62),vec3(.94,1.,.96),froth),edge*froth*.8);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const river = new THREE.MeshPhysicalMaterial({ name: 'Iguazu / flowing river', color: 0x526944,
    roughness: .34, metalness: 0, clearcoat: .24, clearcoatRoughness: .3, envMapIntensity: .25,
    side: THREE.DoubleSide });
  river.onBeforeCompile = shader => {
    shader.uniforms.uRiverTime = clock; shader.uniforms.uRiverFlow = { value: flowMap };
    shader.vertexShader = 'varying vec3 vRiverWorld;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvRiverWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader = 'uniform float uRiverTime; uniform sampler2D uRiverFlow; varying vec3 vRiverWorld;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 riverUv=vRiverWorld.xz*.027;
      float streak=texture2D(uRiverFlow,riverUv+vec2(uRiverTime*.008,-uRiverTime*.019)).r;
      float fine=texture2D(uRiverFlow,riverUv*3.7+vec2(-uRiverTime*.016,uRiverTime*.011)).r;
      diffuseColor.rgb=mix(diffuseColor.rgb*.67,diffuseColor.rgb*1.38,streak);
      diffuseColor.rgb+=vec3(.15,.2,.17)*smoothstep(.59,.85,streak*fine);`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float dx=cos(vRiverWorld.x*.72+vRiverWorld.z*.21+uRiverTime*1.5)*.09
        +cos(vRiverWorld.x*2.9-vRiverWorld.z*.7-uRiverTime*2.)*.035;
      float dz=sin(vRiverWorld.z*.9+vRiverWorld.x*.26-uRiverTime*1.2)*.08;
      normal=normalize(normal+mat3(viewMatrix)*vec3(-dx,0.,-dz));`);
  };
  river.customProgramCacheKey = () => 'iguazu-river-v2';
  return { waterfall, foam, river, update(time) {
    clock.value = time; waterfall.uniforms.uTime.value = time; foam.uniforms.uTime.value = time;
  } };
}

export function createIguazuMist(width, seed = 0) {
  const count = 42, positions = [], phases = [], sizes = [];
  for (let i = 0; i < count; i++) {
    positions.push(Math.sin(i * 7.13 + seed) * width * .46, -6.8, 7 + (i % 7) * 1.3);
    phases.push((i * .618033 + seed * .13) % 1); sizes.push(3 + i % 5 * .65);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    transparent: true, depthWrite: false, fog: true,
    vertexShader: `uniform float uTime; attribute float aPhase; attribute float aSize; varying float vAlpha;
      #include <fog_pars_vertex>
      void main(){float age=fract(aPhase+uTime*.095); vec3 p=position;
        p.y+=age*13.; p.x+=sin(aPhase*37.+uTime*.42)*2.+age*3.; p.z+=age*6.;
        vAlpha=sin(age*3.14159)*.19;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
        gl_PointSize=clamp((aSize+age*5.)*540./max(1.,-mvPosition.z),2.,110.);
        #include <fog_vertex>
      }`,
    fragmentShader: `varying float vAlpha;
      #include <fog_pars_fragment>
      void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
        float cloud=exp(-r*3.8)*(1.-smoothstep(.65,1.,r));
        gl_FragColor=vec4(.88,.96,.92,cloud*vAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mist = new THREE.Points(geometry, material); mist.name = 'Bruma ascendente / gotas en suspension';
  geometry.computeBoundingSphere(); geometry.boundingSphere.radius += 22;
  return mist;
}
