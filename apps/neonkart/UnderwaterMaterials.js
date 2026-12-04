import * as THREE from 'three';

// Tileable Voronoi boundaries make a soft moving network of refracted light.
// It is generated once; the surfaces need just two texture reads per fragment.
function causticTexture() {
  const size = 256, cells = 7, data = new Uint8Array(size * size * 4);
  const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const wrap = n => (n % cells + cells) % cells;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = x / size * cells, py = y / size * cells, ix = Math.floor(px), iy = Math.floor(py);
    let first = 10, second = 10;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const gx = ix + ox, gy = iy + oy;
      const dx = gx + .15 + hash(wrap(gx), wrap(gy)) * .7 - px;
      const dy = gy + .15 + hash(wrap(gx) + 18, wrap(gy) + 41) * .7 - py;
      const d = Math.hypot(dx, dy);
      if (d < first) { second = first; first = d; } else if (d < second) second = d;
    }
    const v = Math.round(255 * Math.exp(-(second - first) * 24));
    data.set([v, v, v, 255], (y * size + x) * 4);
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true; return texture;
}

export function createUnderwaterMaterials({ mat, textures, renderer }) {
  let alive = true;
  const pending = [], time = { value: 0 }, caustics = causticTexture(); textures.add(caustics);
  function load(url, normal = false) {
    let texture;
    pending.push(new Promise(resolve => {
      texture = new THREE.TextureLoader().load(url.href, value => { if (!alive) value.dispose(); resolve(); }, undefined,
        error => { console.warn('NeonKart: textura submarina', error); resolve(); });
    }));
    texture.colorSpace = normal ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 4);
    textures.add(texture); return texture;
  }
  const sandMap = load(new URL('./assets/valle-de-la-luna/sand-v2.webp', import.meta.url));
  const sandNormal = load(new URL('./assets/valle-de-la-luna/sand-normal-v2.webp', import.meta.url), true);
  const gravelMap = load(new URL('./assets/valle-de-la-luna/gravel-v2.webp', import.meta.url));
  const gravelNormal = load(new URL('./assets/valle-de-la-luna/gravel-normal-v2.webp', import.meta.url), true);
  const rockMap = load(new URL('./assets/patagonia-rock-v3.webp', import.meta.url));
  const metalMap = load(new URL('./assets/cabin/steel-color.webp', import.meta.url));
  const metalNormal = load(new URL('./assets/cabin/steel-normal.webp', import.meta.url), true);

  function refract(material, kind, strength = .26) {
    const isRock = kind === 'rock' || kind === 'rock-light';
    material.onBeforeCompile = shader => {
      shader.uniforms.abyssTime = time; shader.uniforms.abyssCaustics = { value: caustics };
      shader.vertexShader = 'varying vec3 vAbyssWorld; varying vec3 vAbyssWorldNormal; varying vec2 vAbyssUv;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
        vec4 abyssPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          abyssPosition = instanceMatrix * abyssPosition;
        #endif
        vAbyssWorld = (modelMatrix * abyssPosition).xyz; vAbyssUv = uv;
        vAbyssWorldNormal = inverseTransformDirection(transformedNormal, viewMatrix);
        #include <project_vertex>`);
      shader.fragmentShader = `varying vec3 vAbyssWorld; varying vec3 vAbyssWorldNormal; varying vec2 vAbyssUv;
        uniform float abyssTime; uniform sampler2D abyssCaustics;\n` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        ${isRock ? `
          vec3 rockWeights = pow(abs(normalize(vAbyssWorldNormal)), vec3(4.));
          rockWeights /= max(.001, rockWeights.x+rockWeights.y+rockWeights.z);
          vec3 rockP = vAbyssWorld*.32;
          diffuseColor *= texture2D(map, rockP.yz)*rockWeights.x + texture2D(map, rockP.xz)*rockWeights.y + texture2D(map, rockP.xy)*rockWeights.z;
        ` : '#include <map_fragment>'}
        float luminance = dot(diffuseColor.rgb, vec3(.299,.587,.114));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(luminance), .38);
        vec2 lightUv = vAbyssWorld.xz * .032 + vAbyssWorld.y * .006;
        lightUv += vec2(sin(lightUv.y*17. + abyssTime*.35), cos(lightUv.x*15. - abyssTime*.28))*.016;
        float a = texture2D(abyssCaustics, lightUv + vec2(abyssTime*.009, abyssTime*.006)).r;
        float b = texture2D(abyssCaustics, lightUv*1.27 + vec2(-abyssTime*.007, abyssTime*.004)).r;
        float light = min(a,b)*1.3 + max(a,b)*.38;
        diffuseColor.rgb *= .88 + .07*sin(vAbyssWorld.x*.08 + sin(vAbyssWorld.z*.12));
        diffuseColor.rgb += vec3(.45,.81,.77) * light * ${strength.toFixed(3)};
        ${isRock ? `
          float colony = sin(vAbyssWorld.x*1.4+sin(vAbyssWorld.z*.8))*sin(vAbyssWorld.z*1.1+vAbyssWorld.y*.9);
          float algae = smoothstep(.15,.72,colony)*(1.-smoothstep(.4,4.,vAbyssWorld.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.52,.82,.58), algae*.55);
          float strata = sin(vAbyssWorld.y*7. + sin(vAbyssWorld.x*.7+vAbyssWorld.z*.9));
          diffuseColor.rgb *= .91+.09*smoothstep(-.7,.5,strata);
          float silt = max(0.,vAbyssWorldNormal.y)*(1.-smoothstep(-.7,1.2,vAbyssWorld.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3,.34,.26),silt*.32);
        ` : ''}
        ${kind === 'road' ? `
          float lane = vAbyssUv.x*4.5-13.5;
          float sediment = smoothstep(8.5,13.5,abs(lane)+sin(vAbyssWorld.z*.7)*.3);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.26,.31,.26)*(1.+light*.3), sediment*.48);
          float wear = exp(-pow((abs(lane)-3.8)*1.4,2.));
          diffuseColor.rgb *= 1.-wear*.13;
        ` : ''}
      `);
    };
    material.customProgramCacheKey = () => `abyss-surface-v3-${kind}`;
    return mat(material);
  }
  const road = refract(new THREE.MeshStandardMaterial({ name: 'Pista / grava sumergida y sedimento', color: 0x81969a, map: gravelMap, normalMap: gravelNormal, normalScale: new THREE.Vector2(.65,.65), roughness:.86, side:THREE.DoubleSide }), 'road', .115);
  const sand = refract(new THREE.MeshStandardMaterial({ name: 'Arena submarina / grano y ondulaciones', color: 0xb6c5ac, map:sandMap, normalMap:sandNormal, normalScale:new THREE.Vector2(.72,.72), roughness:.94, side:THREE.DoubleSide }), 'sand', .19);
  const rock = refract(new THREE.MeshStandardMaterial({ name:'Roca sumergida / erosion', color:0xacc2b4, map:rockMap, bumpMap:rockMap, bumpScale:.2, roughness:.9 }), 'rock', .18);
  const rockLight = refract(new THREE.MeshStandardMaterial({ color:0xbdc4b3, map:rockMap, bumpMap:rockMap, bumpScale:.18, roughness:.91 }), 'rock-light', .23);
  const steel = refract(new THREE.MeshStandardMaterial({ name:'Acero sumergido', color:0x657d80, map:metalMap, normalMap:metalNormal, normalScale:new THREE.Vector2(.22,.22), metalness:.57, roughness:.53 }), 'steel', .12);
  return {road,sand,rock,rockLight,steel,maps:{metal:metalMap,stone:rockMap},ready:Promise.all(pending),
    update(elapsed){time.value=elapsed;},dispose(){alive=false;}};
}
