import * as THREE from 'three';

const images = {
  sand: [new URL('./assets/valle-de-la-luna/sand-v2.webp', import.meta.url), new URL('./assets/valle-de-la-luna/sand-normal-v2.webp', import.meta.url)],
  gravel: [new URL('./assets/valle-de-la-luna/gravel-v2.webp', import.meta.url), new URL('./assets/valle-de-la-luna/gravel-normal-v2.webp', import.meta.url)],
  sandstone: [new URL('./assets/valle-de-la-luna/sandstone-v2.webp', import.meta.url), new URL('./assets/valle-de-la-luna/sandstone-normal-v2.webp', import.meta.url)],
};

// Broad mineral variation is in world space, so tiling stays inconspicuous from
// the chase camera. The photographed microstructure uses the normal maps.
function mineralVariation(material, kind) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vValleWorld; varying vec2 vValleUv;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vec4 vallePosition = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        vallePosition = instanceMatrix * vallePosition;
      #endif
      vValleWorld = (modelMatrix * vallePosition).xyz; vValleUv = uv;
      #include <project_vertex>`);
    shader.fragmentShader = `varying vec3 vValleWorld; varying vec2 vValleUv;
      float valleHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float valleNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(valleHash(i),valleHash(i+vec2(1,0)),f.x),mix(valleHash(i+vec2(0,1)),valleHash(i+1.),f.x),f.y);}
    ` + shader.fragmentShader;
    const variation = kind === 'road' ? `
      float lane = vValleUv.x * 3.3 - 12.;
      float meters = vValleUv.y * 3.3;
      float wavering = sin(meters*.067)*.09 + sin(meters*.017)*.14;
      float trackDistance = min(abs(abs(lane+wavering)-3.1), abs(abs(lane-wavering)-5.4));
      float wheelWear = 1.-smoothstep(.13,.55,trackDistance);
      float compacted = valleNoise(vValleWorld.xz*.21)*.15 + valleNoise(vValleWorld.xz*.054)*.16;
      float tread = smoothstep(.55,.8,sin(meters*19.+lane*11.)*.5+.5)*wheelWear;
      diffuseColor.rgb *= .79 + compacted - wheelWear*.13 - tread*.025;
      float edgeDust = smoothstep(8.8,12.4,abs(lane)+valleNoise(vValleWorld.xz*.4)*1.4);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.49,.405,.30), edgeDust*.55);
    ` : kind === 'sand' ? `
      float minerals = valleNoise(vValleWorld.xz*.045)*.24 + valleNoise(vValleWorld.xz*.21)*.11;
      diffuseColor.rgb *= .82 + minerals;
    ` : `
      float deposits = valleNoise(vValleWorld.xz*.07+vValleWorld.y*.035);
      diffuseColor.rgb *= .86 + deposits*.22;
    `;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + variation);
  };
  material.customProgramCacheKey = () => 'valle-mineral-v2-' + kind;
  return material;
}

export function createValleMaterials({ renderer, mat, textures, canvas, rand }) {
  let alive = true;
  const pending = [], anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 4);
  function load(url, normal = false) {
    let texture;
    pending.push(new Promise(resolve => {
      texture = new THREE.TextureLoader().load(url.href, value => { if (!alive) value.dispose(); resolve(); }, undefined,
        error => { console.warn('Valle de la Luna: textura no disponible', url.pathname, error); resolve(); });
    }));
    texture.colorSpace = normal ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = anisotropy;
    textures.add(texture); return texture;
  }
  const maps = Object.fromEntries(Object.entries(images).map(([name, urls]) => [name, { map: load(urls[0]), normalMap: load(urls[1], true) }]));
  const make = (name, surface, tint, normalStrength, kind, vertexColors = false) => {
    const value = mat(new THREE.MeshStandardMaterial({ name, ...maps[surface], color: tint, normalScale: new THREE.Vector2(normalStrength, normalStrength), roughness: .96, vertexColors }));
    return mineralVariation(value, kind);
  };
  const sand = make('Arena mineral / ondulaciones y grano fino', 'sand', 0xf1e7d5, .65, 'sand');
  const shoulder = make('Banquina / arena y ripio fino', 'sand', 0xcac0af, .7, 'sand');
  const road = make('Ripio compactado / huellas y polvo acumulado', 'gravel', 0xc6bcaa, .78, 'road');
  const sandstone = make('Arenisca / estratos y erosión natural', 'sandstone', 0xffffff, .85, 'rock', true);
  const chalk = make('Roca clara erosionada', 'sandstone', 0xd6c4ae, .7, 'rock');
  const rock = make('Cantos y fragmentos minerales', 'gravel', 0x9b8976, .72, 'rock');
  const markingMask = canvas(256, 256, (c, w, h) => {
    c.fillStyle = '#eeeeee'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i++) { c.fillStyle = i % 3 ? '#666666' : '#111111'; c.fillRect(rand()*w, rand()*h, .8+rand()*4, .8+rand()*3); }
  });
  markingMask.colorSpace = THREE.NoColorSpace; markingMask.wrapS = markingMask.wrapT = THREE.RepeatWrapping;
  const paint = mat(new THREE.MeshStandardMaterial({ color: 0xcac3ad, alphaMap: markingMask, alphaTest: .45, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }));
  return { sand, shoulder, road, sandstone, chalk, rock, paint, maps,
    ready: Promise.all(pending), dispose() { alive = false; } };
}
