import * as THREE from 'three';

// One seamless packed field drives all volcanic surfaces; no per-frame texture uploads.
export function createVolcanicSurface() {
  const size = 512, pixels = new Uint8Array(size * size * 4);
  const hash = (x, y, period) => {
    x = ((x % period) + period) % period; y = ((y % period) + period) % period;
    const n = Math.sin(x * 127.1 + y * 311.7 + 47.13) * 43758.5453;
    return n - Math.floor(n);
  };
  const noise = (u, v, period) => {
    const x = u * period, y = v * period, ix = Math.floor(x), iy = Math.floor(y);
    let a = x - ix, b = y - iy; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix, iy, period), hash(ix + 1, iy, period), a),
      THREE.MathUtils.lerp(hash(ix, iy + 1, period), hash(ix + 1, iy + 1, period), a), b);
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, low = noise(u, v, 8), secondary = noise(u + .31, v + .27, 16);
    const px = u * 16 + (low - .5) * 1.5, py = v * 16 + (secondary - .5) * 1.5;
    const ix = Math.floor(px), iy = Math.floor(py); let first = 9, second = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = ix + i, cy = iy + j;
      const dx = cx + .16 + hash(cx, cy, 16) * .68 - px;
      const dy = cy + .16 + hash(cx + 9, cy + 5, 16) * .68 - py;
      const d = dx * dx + dy * dy;
      if (d < first) { second = first; first = d; } else if (d < second) second = d;
    }
    const k = (y * size + x) * 4;
    pixels[k] = (low * .56 + noise(u, v, 32) * .29 + noise(u, v, 64) * .15) * 255;
    pixels[k + 1] = Math.min(1, (Math.sqrt(second) - Math.sqrt(first)) * 2) * 255;
    pixels[k + 2] = (secondary * .65 + noise(u + .2, v, 64) * .35) * 255;
    pixels[k + 3] = (noise(u, v, 128) * .7 + hash(x, y, size) * .3) * 255;
  }
  const field = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  field.wrapS = field.wrapT = THREE.RepeatWrapping;
  field.magFilter = THREE.LinearFilter; field.minFilter = THREE.LinearMipmapLinearFilter;
  field.generateMipmaps = true; field.anisotropy = 4; field.needsUpdate = true;
  field.name = 'Basalto / fracturas, escoria y grano';
  return { field, time: { value: 0 } };
}

const common = `
  uniform sampler2D nkVolcanicField;
  uniform float nkVolcanicTime;
  varying vec3 vVolcanicWorld;
  vec3 nkRelief(vec3 n, float h) {
    vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
    vec3 r1 = cross(dy, n), r2 = cross(n, dx);
    float det = dot(dx, r1);
    return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
  }
`;

function volcanicShader(material, surface, { kind, map, roughness, normal, emission }) {
  material.customProgramCacheKey = () => `neonkart-volcanic-${kind}-v1`;
  material.onBeforeCompile = shader => {
    shader.uniforms.nkVolcanicField = { value: surface.field };
    shader.uniforms.nkVolcanicTime = surface.time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVolcanicWorld;')
      .replace('#include <project_vertex>', `
        vec4 nkWorld = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          nkWorld = instanceMatrix * nkWorld;
        #endif
        vVolcanicWorld = (modelMatrix * nkWorld).xyz;
        #include <project_vertex>
      `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${common}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${map}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${roughness}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emission}`);
  };
  return material;
}

export function createScorchedRoad(surface) {
  const road = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, metalness: .04, bumpScale: .18, side: THREE.DoubleSide });
  road.name = 'Calzada / basalto abrasado con fisuras térmicas';
  return volcanicShader(road, surface, {
    kind: 'road',
    map: `
      vec2 nkUv = vVolcanicWorld.xz * .049;
      vec4 nkStone = texture2D(nkVolcanicField, nkUv);
      vec4 nkMicro = texture2D(nkVolcanicField, nkUv * 5.71);
      float nkBrokenEdge = nkStone.g + (nkMicro.r - .5) * .11;
      float nkSeam = 1. - smoothstep(.008, .065, nkBrokenEdge);
      float nkHeat = smoothstep(.32, .72, nkStone.r) * (.86 + .14 * sin(nkVolcanicTime * .65 + nkStone.b * 12.));
      float nkOriginal = dot(diffuseColor.rgb, vec3(.3, .55, .15));
      vec3 nkRock = mix(vec3(.08, .088, .105), vec3(.25, .23, .21), clamp(nkOriginal * 1.8, 0., 1.));
      diffuseColor.rgb = nkRock * (.68 + nkMicro.a * .55) * (1. - nkSeam * .78);
    `,
    roughness: 'roughnessFactor = .82 + nkMicro.a * .16 - nkSeam * .12;',
    normal: 'normal = nkRelief(normal, smoothstep(.02, .18, nkBrokenEdge) * .065 + nkMicro.a * .017);',
    emission: `
      vec3 nkEmber = mix(vec3(.16, .003, .001), vec3(1.05, .09, .002), nkHeat);
      totalEmissiveRadiance += nkEmber * nkSeam * nkHeat;
      totalEmissiveRadiance += vec3(.11, .008, .001) * (1. - smoothstep(.04, .19, nkBrokenEdge)) * nkHeat;
    `,
  });
}

export function createLavaSurface(surface, pool = false) {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, metalness: .1, side: THREE.DoubleSide });
  material.name = pool ? 'Lava de cr?ter / costra y convecci?n' : 'Mar de magma / corrientes y placas de escoria';
  (surface.lavaMaterials ??= []).push(material);
  if(surface.lavaTexture)material.map=surface.lavaTexture;
  return volcanicShader(material, surface, {
    kind: pool ? 'lava-pool' : 'lava-sea',
    map: `
      vec2 nkUv = vVolcanicWorld.xz * ${pool ? '.19' : '.062'};
      vec2 nkDrift = vec2(nkVolcanicTime * .0015, -nkVolcanicTime * .0009);
      vec4 nkFlow = texture2D(nkVolcanicField, nkUv * .16 + nkDrift);
      vec2 nkWarp = (nkFlow.rb - .5) * .24;
      vec4 nkDetail = texture2D(nkVolcanicField, nkUv * 1.3 - nkDrift * 1.7);
      vec3 nkLava = vec3(.5,.04,.001);
      #ifdef USE_MAP
        nkLava = texture2D(map, nkUv + nkWarp + nkDrift).rgb;
      #endif
      float nkMolten = smoothstep(.018,.42,nkLava.r-nkLava.b-nkLava.g*.6);
      float nkPulse = .88 + .12 * sin(nkVolcanicTime * .7 + nkFlow.r * 14.);
      float nkHeight = dot(nkLava,vec3(.3,.55,.15));
      diffuseColor.rgb = mix(nkLava * .7, vec3(.027,.013,.009), nkMolten);
    `,
    roughness: 'roughnessFactor = mix(.96 - nkDetail.a * .12, .34, nkMolten);',
    normal: 'normal = nkRelief(normal, (1. - nkMolten) * .12 + nkHeight * .16 + nkDetail.r * .025);',
    emission: `
      totalEmissiveRadiance += nkLava * nkMolten * (1.1 + nkFlow.b * .6) * nkPulse;
      totalEmissiveRadiance += vec3(.08,.002,.001) * nkMolten;
    `,
  });
}

export function createVolcanicFlameGeometry(width = 2, height = 3) {
  const positions=[],uv=[],indices=[];
  for(let i=0;i<3;i++){
    const angle=i*Math.PI/3,x=Math.cos(angle)*width/2,z=Math.sin(angle)*width/2,v=positions.length/3;
    positions.push(-x,-height/2,-z,x,-height/2,z,-x,height/2,-z,x,height/2,z);
    uv.push(0,0,1,0,0,1,1,1);indices.push(v,v+1,v+2,v+2,v+1,v+3);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);return geometry;
}

export function createBrazierFlame(surface) {
  return new THREE.ShaderMaterial({
    uniforms: { nkVolcanicField: { value: surface.field }, nkVolcanicTime: surface.time },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying float vSeed;
      void main(){vUv=uv;vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        vSeed=p.x*.31+p.z*.19;gl_Position=projectionMatrix*modelViewMatrix*p;}`,
    fragmentShader: `uniform sampler2D nkVolcanicField;uniform float nkVolcanicTime;
      varying vec2 vUv;varying float vSeed;
      void main(){
        float n=texture2D(nkVolcanicField,vec2(vUv.x*.12+vSeed,vUv.y*.19-nkVolcanicTime*.21)).r;
        float x=abs(vUv.x-.5+(n-.5)*.7*vUv.y);
        float width=.42*pow(1.-vUv.y,.8);
        float body=1.-smoothstep(width*.25,width+.015,x);
        float alpha=body*smoothstep(0.,.09,vUv.y)*(1.-smoothstep(.55,1.,vUv.y))*smoothstep(.2,.52,n+(1.-vUv.y)*.25);
        if(alpha<.01)discard;
        vec3 color=mix(vec3(1.,.055,.002),vec3(1.,.8,.26),body*(1.-vUv.y));
        gl_FragColor=vec4(color*1.35,alpha*.82);
        #include <colorspace_fragment>
      }`,
  });
}

export function createInfernalEmbers(surface, parent) {
  const count = 240, positions = new Float32Array(count * 3), seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = Math.sin(i * 127.1) * 55; positions[i * 3 + 1] = (i * .713) % 14;
    positions[i * 3 + 2] = Math.sin(i * 311.7) * 55; seeds[i] = (i * .618034) % 1;
  }
  const geometry = new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('seed',new THREE.BufferAttribute(seeds,1));
  const material = new THREE.ShaderMaterial({
    uniforms: { nkVolcanicTime: surface.time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float nkVolcanicTime;attribute float seed;varying float vFade;varying float vSeed;
      void main(){vec3 p=position;p.y=mod(p.y+nkVolcanicTime*(.4+seed*.7),14.);p.x+=sin(nkVolcanicTime*.4+seed*30.)*2.;
        vec4 mv=modelViewMatrix*vec4(p,1.);vSeed=seed;
        vFade=smoothstep(0.,1.,p.y)*(1.-smoothstep(9.,14.,p.y))*(1.-smoothstep(30.,65.,length(mv.xyz)));
        gl_PointSize=clamp((25.+seed*24.)/max(2.,-mv.z),1.,4.5);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying float vFade;varying float vSeed;
      void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
        gl_FragColor=vec4(mix(vec3(1.,.13,.008),vec3(1.,.68,.2),vSeed),(1.-r)*vFade*.8);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry,material);points.name='Ceniza y brasas suspendidas';points.frustumCulled=false;parent.add(points);
  return points;
}
