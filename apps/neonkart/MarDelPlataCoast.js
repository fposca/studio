import * as THREE from 'three';

// Two compact, repeatable maps provide real grain in the beach and irregular
// wave breakup. The surf itself is animated on the GPU, with no extra meshes.
export function createMarDelPlataCoast({ root, geo, mat, canvas, rand }) {
  const size = 512;
  const color = document.createElement('canvas'), height = document.createElement('canvas');
  color.width = color.height = height.width = height.height = size;
  const colorContext = color.getContext('2d'), heightContext = height.getContext('2d');
  const albedo = colorContext.createImageData(size, size), relief = heightContext.createImageData(size, size);
  let seed = 41029;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const wave = Math.sin(y * .065 + Math.sin(x * .037) * 1.45) * 4.2;
    const ripple = Math.sin(y * .27 + Math.sin(x * .023) * 1.7) * 2.6;
    const mottling = Math.sin(x * .039 + y * .022) * 3.1 + Math.sin(x * .012 - y * .034) * 4.7;
    const grain = ((seed >>> 20) & 255) / 255 - .5;
    const n = wave + ripple + mottling + grain * 18;
    const i = (y * size + x) * 4;
    albedo.data[i] = 178 + n; albedo.data[i + 1] = 153 + n * .82;
    albedo.data[i + 2] = 116 + n * .65; albedo.data[i + 3] = 255;
    const h = THREE.MathUtils.clamp(125 + n * 2.3 + grain * 19, 0, 255);
    relief.data[i] = relief.data[i + 1] = relief.data[i + 2] = h; relief.data[i + 3] = 255;
  }
  colorContext.putImageData(albedo, 0, 0); heightContext.putImageData(relief, 0, 0);
  // Sparse shell fragments, fine pebbles and wind-cut ripple highlights.
  for (let i = 0; i < 1050; i++) {
    const x = rand() * size, y = rand() * size, length = .4 + rand() * 2.4;
    colorContext.fillStyle = i % 7 === 0 ? '#76766c99' : i % 3 ? '#d9c9a56b' : '#625e5299';
    colorContext.fillRect(x, y, length, .3 + rand() * 1.2);
    heightContext.fillStyle = i % 3 ? '#c5c5c5' : '#686868';
    heightContext.fillRect(x, y, length, .5);
  }
  for (let i = 0; i < 18; i++) {
    const y = rand() * size;
    colorContext.strokeStyle = 'rgba(226,211,181,.07)'; colorContext.lineWidth = .8;
    colorContext.beginPath(); colorContext.moveTo(0, y);
    for (let x = 0; x <= size; x += 10) colorContext.lineTo(x, y + Math.sin(x * .035 + i) * 3);
    colorContext.stroke();
  }
  const colorMap = new THREE.CanvasTexture(color), bumpMap = new THREE.CanvasTexture(height);
  colorMap.colorSpace = THREE.SRGBColorSpace; bumpMap.colorSpace = THREE.NoColorSpace;
  for (const texture of [colorMap, bumpMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(9, 155); texture.anisotropy = 8;
  }
  const sand = mat(new THREE.MeshPhysicalMaterial({
    name: 'Mar del Plata / arena seca y húmeda', map: colorMap, bumpMap, bumpScale: .025,
    roughness: .96, clearcoat: .09, clearcoatRoughness: .58,
  }));
  sand.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vCoastWorld;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvCoastWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader = `varying vec3 vCoastWorld;
      float coastHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float coastNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(coastHash(i),coastHash(i+vec2(1.,0.)),f.x),mix(coastHash(i+vec2(0.,1.)),coastHash(i+1.),f.x),f.y);}
      float wetSand(vec2 p){float edge=-200.6+sin(p.y*.036)*1.4+sin(p.y*.117)*.48;return 1.-smoothstep(edge-13.5,edge+5.0,p.x);}
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float damp=wetSand(vCoastWorld.xz);
      float patches=coastNoise(vCoastWorld.xz*.36)*.17+coastNoise(vCoastWorld.xz*.08)*.19;
      diffuseColor.rgb*=1.-damp*(.34+patches);
      float drift=coastNoise(vCoastWorld.xz*.10)*.08;
      diffuseColor.rgb*=.95+drift;
      float driftLine=-194.0+sin(vCoastWorld.z*.043)*1.7+sin(vCoastWorld.z*.12)*.28;
      float wrack=exp(-abs(vCoastWorld.x-driftLine)*.42)
        *smoothstep(.40,.67,coastNoise(vCoastWorld.xz*.27))
        *smoothstep(.30,.66,coastNoise(vCoastWorld.xz*.9));
      diffuseColor.rgb*=1.-wrack*.21;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.49,wetSand(vCoastWorld.xz)*.8);');
  };
  sand.customProgramCacheKey = () => 'mar-del-plata-beach-v2';
  const beachGeometry = new THREE.PlaneGeometry(54, 950, 28, 256);
  const beachPositions = beachGeometry.attributes.position;
  for (let i = 0; i < beachPositions.count; i++) {
    const x = beachPositions.getX(i), z = -beachPositions.getY(i);
    const inland = THREE.MathUtils.smoothstep(x - 187, -207, -167);
    const height = Math.sin(x * .28 + Math.sin(z * .037) * .7) * .025
      + Math.sin(x * .55 - z * .063) * .012 + Math.sin(z * .12) * .015
      + inland * (.075 * Math.sin(z * .042 + x * .19) + .038 * Math.sin(z * .13 - x * .11));
    beachPositions.setZ(i, height);
  }
  beachGeometry.computeVertexNormals(); beachGeometry.rotateX(-Math.PI / 2);
  const beach = new THREE.Mesh(geo(beachGeometry), sand);
  beach.name = 'Playa Bristol / arena fina, ondulaciones y franja húmeda';
  beach.position.set(-187, -.37, 0); beach.receiveShadow = true; root.add(beach);

  const flow = canvas(512, 512, (c, w, h) => {
    const image = c.createImageData(w, h);
    const hash = (x, y) => ((Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ 7193) >>> 0) / 4294967295;
    const noise = (u, v, px, py) => {
      const x = u * px, y = v * py, ix = Math.floor(x), iy = Math.floor(y);
      const fx = (x - ix) ** 2 * (3 - 2 * (x - ix));
      const fy = (y - iy) ** 2 * (3 - 2 * (y - iy));
      const ax = (ix + px) % px, ay = (iy + py) % py;
      const bx = (ix + 1 + px) % px, by = (iy + 1 + py) % py;
      const a = hash(ax, ay), b = hash(bx, ay);
      const c0 = hash(ax, by), d = hash(bx, by);
      return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, fx), THREE.MathUtils.lerp(c0, d, fx), fy);
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const warp = noise(u, v, 7, 9) - .5;
      const n = noise(u + warp * .022, v - warp * .017, 17, 13) * .52
        + noise(u - warp * .008, v + warp * .013, 47, 32) * .32
        + noise(u, v, 93, 71) * .16;
      const value = THREE.MathUtils.clamp(n * 285 - 14, 0, 255);
      const i = (y * w + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
    c.putImageData(image, 0, 0);
  });
  flow.colorSpace = THREE.NoColorSpace; flow.wrapS = flow.wrapT = THREE.RepeatWrapping;
  const clock = { value: 0 };
  const seaMaterial = mat(new THREE.ShaderMaterial({
    name: 'Mar del Plata / oleaje y espuma nocturna',
    uniforms: { uTime: clock, uFlow: { value: flow }, uFog: { value: new THREE.Color(0x203148) } },
    vertexShader: `uniform float uTime; varying vec3 vWorld;
      void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;
        float coastal=1.-smoothstep(0.,180.,-p.x-215.);
        p.y+=coastal*(sin(p.x*.22+p.z*.035-uTime*1.35)*.075+sin(p.x*.09-p.z*.025-uTime*.65)*.10);
        vWorld.y=p.y;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `uniform float uTime; uniform sampler2D uFlow; uniform vec3 uFog;
      varying vec3 vWorld;
      void main(){
        vec2 p=vWorld.xz;float t=uTime;
        vec2 largeUv=p*.0082+vec2(t*.005,-t*.0028);
        vec2 smallUv=p*.030+vec2(-t*.010,t*.007);
        float flowA=texture2D(uFlow,largeUv).r;
        float flowB=texture2D(uFlow,smallUv).r;
        float broad=texture2D(uFlow,p*.0024+vec2(t*.002,-t*.001)).r;
        float flowX=texture2D(uFlow,largeUv+vec2(.014,0.)).r;
        float flowY=texture2D(uFlow,largeUv+vec2(0.,.014)).r;
        vec3 normal=normalize(vec3((flowA-flowX)*1.25,1.,(flowA-flowY)*1.15));
        vec3 view=normalize(cameraPosition-vWorld);
        float fresnel=pow(1.-max(dot(normal,view),0.),3.);
        float nearShore=1.-smoothstep(2.,190.,-p.x-215.);
        float depth=clamp(.16+broad*.40+flowA*.32+flowB*.12+nearShore*.11,0.,1.);
        vec3 water=mix(vec3(.004,.022,.036),vec3(.020,.074,.086),depth);
        water=mix(water,vec3(.065,.11,.13),fresnel*.12);
        vec3 moon=normalize(vec3(-.29,.86,.42));
        float reflection=pow(max(dot(reflect(-moon,normal),view),0.),32.);
        float shimmer=smoothstep(.57,.77,flowA*.57+flowB*.43);
        water+=vec3(.28,.32,.32)*shimmer*(.32+.68*reflection);
        water+=vec3(.07,.11,.12)*smoothstep(.58,.84,flowB)*nearShore*.28;
        // Several waves travel toward shore; their irregular foam is kept on water.
        float foam=0.;
        for(int i=0;i<3;i++){
          float phase=fract(t*.12+float(i)*.3333+(flowA-.5)*.055);
          float front=-229.0+phase*13.8+sin(p.y*.021+t*.15+float(i))*1.1+(flowA-.5)*2.0;
          float lace=exp(-abs(p.x-front)*(.72+flowB*.75));
          foam=max(foam,lace*(.30+.70*smoothstep(.31,.72,flowB))*sin(phase*3.14159));
        }
        float edge=exp(-abs(p.x+215.5)*.9)*(.22+.48*flowB);
        foam=clamp(foam+edge,0.,1.)*smoothstep(-250.,-231.,p.x);
        water=mix(water,vec3(.48,.56,.54),foam*.84);
        float haze=smoothstep(250.,870.,distance(cameraPosition,vWorld));
        gl_FragColor=vec4(mix(water,uFog,haze*.83),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const seaGeometry = new THREE.PlaneGeometry(1100, 1500, 72, 120);
  const seaPositions = seaGeometry.attributes.position;
  for (let i = 0; i < seaPositions.count; i++) {
    const u = (seaPositions.getX(i) + 550) / 1100;
    seaPositions.setX(i, -550 + 1100 * (1 - (1 - u) ** 2.2));
  }
  seaPositions.needsUpdate = true; seaGeometry.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(geo(seaGeometry), seaMaterial);
  sea.name = 'Atlántico nocturno / olas, espuma y reflejos de luna';
  sea.position.set(-765, -.51, 0); sea.castShadow = false; root.add(sea);
  // A translucent wash reaches onto wet sand, with a broken edge instead of a straight line.
  const wash = mat(new THREE.ShaderMaterial({
    name: 'Mar del Plata / espuma que invade la arena',
    uniforms: { uTime: clock, uFlow: { value: flow }, uFog: seaMaterial.uniforms.uFog },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vWorld;
      void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }`,
    fragmentShader: `uniform float uTime;uniform sampler2D uFlow;uniform vec3 uFog;varying vec3 vWorld;
      void main(){
        vec2 p=vWorld.xz;
        float coarse=texture2D(uFlow,p*.009+vec2(uTime*.005,-uTime*.003)).r;
        float fine=texture2D(uFlow,p*.054+vec2(-uTime*.011,uTime*.006)).r;
        float phase=fract(uTime*.105+(coarse-.5)*.035);
        float front=-213.7+phase*3.1+sin(p.y*.037+uTime*.2)*.36+(coarse-.5)*.82;
        float ridge=exp(-abs(p.x-front)*(1.2+fine*.9));
        float flecks=smoothstep(.29,.66,fine);
        float alpha=ridge*(.11+.41*flecks)*(1.-phase*.35);
        vec3 color=mix(vec3(.34,.46,.44),vec3(.70,.75,.70),fine);
        float haze=smoothstep(250.,870.,distance(cameraPosition,vWorld));
        gl_FragColor=vec4(mix(color,uFog,haze*.83),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const runup = new THREE.Mesh(geo(new THREE.PlaneGeometry(5.1, 950).rotateX(-Math.PI / 2)), wash);
  runup.name = 'Espuma de rompiente / lavado sobre arena húmeda';
  runup.position.set(-211.45, -.325, 0); runup.renderOrder = 1; root.add(runup);
  return { update(time, fog) { clock.value = time; if (fog) seaMaterial.uniforms.uFog.value.copy(fog.color); } };
}
