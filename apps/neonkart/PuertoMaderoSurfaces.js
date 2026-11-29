import * as THREE from 'three';

// Small, seamless maps provide material grain; large-scale variation comes from world coordinates.
export function harborSurfaceMaps(canvas, random) {
  const asphalt = canvas(1024, 1024, (c, w, h) => {
    const pixels = c.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const v = 54 + random() * 36 + (random() > .97 ? 25 : 0);
      pixels.data.set([v * .96, v, v * 1.035, 255], i * 4);
    }
    c.putImageData(pixels, 0, 0);
    for (let i = 0; i < 3200; i++) {
      const x = random() * w, y = random() * h, r = .4 + random() * 1.8;
      c.fillStyle = i % 3 ? '#c6c3b030' : '#101c2880';
      c.beginPath(); c.ellipse(x, y, r * 1.3, r, random() * 6.28, 0, 6.28); c.fill();
    }
  });
  const paving = canvas(1024, 1024, (c, w, h) => {
    c.fillStyle = '#5f6869'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) for (let col = -1; col < 8; col++) {
      const x = col * 128 + (row % 2) * 64, y = row * 64, v = 125 + random() * 28;
      c.fillStyle = `rgb(${v + 10},${v + 9},${v + 4})`; c.fillRect(x + 2, y + 2, 124, 60);
      c.fillStyle = '#f5f5dc32'; c.fillRect(x + 3, y + 3, 122, 1.5);
      c.fillStyle = '#202c2d38'; c.fillRect(x + 3, y + 60, 122, 2);
    }
    for (let i = 0; i < 42000; i++) {
      c.fillStyle = i % 2 ? '#212c2e16' : '#e3e2d519';
      c.fillRect(random() * w, random() * h, .5 + random() * 2.5, .5 + random() * 2);
    }
  });
  const brick = canvas(1024, 1024, (c, w, h) => {
    c.fillStyle = '#766b5b'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 32; row++) for (let col = -1; col < 16; col++) {
      const x = col * 64 + (row % 2) * 32, y = row * 32, v = random();
      c.fillStyle = `rgb(${117 + v * 45},${65 + v * 26},${45 + v * 23})`; c.fillRect(x + 1.5, y + 1.5, 61, 29);
      c.fillStyle = '#efd9aa30'; c.fillRect(x + 3, y + 3, 57, 1);
      c.fillStyle = '#3a231d55'; c.fillRect(x + 2, y + 27, 59, 2);
    }
    for (let i = 0; i < 36000; i++) {
      c.fillStyle = i % 3 ? '#241e191b' : '#e2ae7921'; c.fillRect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 2);
    }
    for (let i = 0; i < 15; i++) {
      const x = random() * w, y = random() * h, r = 50 + random() * 110;
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#30272518'); g.addColorStop(1, '#30272500');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const stone = canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#a8aca6'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 30000; i++) {
      const v = 70 + random() * 130; c.fillStyle = `rgba(${v},${v},${v * .94},.17)`;
      c.fillRect(random() * w, random() * h, 1 + random() * 4, 1 + random() * 3);
    }
  });
  const metal = canvas(512, 256, (c,w,h) => {
    c.fillStyle = '#b0b9b8'; c.fillRect(0,0,w,h);
    for(let i=0;i<1800;i++){ c.strokeStyle = i % 2 ? '#ffffff18' : '#3c4b5314';c.lineWidth=.5;
      const y=random()*h;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke(); }
  });
  return { asphalt, paving, brick, stone, metal };
}

export function harborAsphaltMaterial(map) {
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .035, roughness: .88, side: THREE.DoubleSide });
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vHarborRoad; varying vec2 vHarborRoadUv;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvHarborRoad=(modelMatrix*vec4(transformed,1.)).xyz; vHarborRoadUv=uv;');
    shader.fragmentShader = `varying vec3 vHarborRoad; varying vec2 vHarborRoadUv;
      float roadHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float roadNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(roadHash(i),roadHash(i+vec2(1,0)),f.x),mix(roadHash(i+vec2(0,1)),roadHash(i+1.),f.x),f.y);}
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float mottling=roadNoise(vHarborRoad.xz*.18)*.13+roadNoise(vHarborRoad.xz*.73)*.07;
      float lane=vHarborRoadUv.x*4.5-14.;
      float wear=exp(-pow((abs(lane)-3.4)*.65,2.))*.13;
      float edgeDust=smoothstep(11.7,14.,abs(lane))*.16;
      diffuseColor.rgb*=.86+mottling-wear;
      diffuseColor.rgb+=vec3(.13,.12,.095)*edgeDust;
    `);
  };
  m.customProgramCacheKey = () => 'puerto-madero-asphalt-v2';
  return m;
}

export function createHarborWater(scene, renderer, root, basins) {
  let alive = true;
  const time = { value: 0 }, detail = { value: 1 }, meshes = [], targets = [];
  for (const basin of basins) {
    const target = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    targets.push(target);
    const capturePosition = new THREE.Vector3(basin.x, .6, basin.z);
    const material = new THREE.ShaderMaterial({
      uniforms: { harborTime: time, waterDetail: detail, reflectionMap: { value: target.texture },
        capturePosition: { value: capturePosition }, basinCenter: { value: new THREE.Vector2(basin.x, basin.z) },
        basinExtent: { value: new THREE.Vector2(basin.w / 2, basin.l / 2) } },
      side: THREE.DoubleSide,
      vertexShader: `varying vec3 vHarborWater; uniform float harborTime;
        void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=sin(p.x*.31+p.z*.18+harborTime*.65)*.023+sin(p.z*.57-p.x*.12-harborTime*.49)*.012;
        vHarborWater=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `uniform float harborTime;uniform float waterDetail;uniform samplerCube reflectionMap;
        uniform vec3 capturePosition;uniform vec2 basinCenter;uniform vec2 basinExtent;varying vec3 vHarborWater;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
        float wave(vec2 p,float t){
          vec2 drift=vec2(t*.13,t*.09);
          float broad=noise(p*vec2(.17,.65)+drift)*.07;
          float fine=noise(p*vec2(.42,1.4)-drift*.64)*.025*waterDetail;
          return broad+fine+sin(p.y*1.9+p.x*.12+noise(p*.26)*4.+t*.85)*.009;
        }
        void main(){
          vec2 p=vHarborWater.xz;float t=harborTime;
          float rough=noise(p*.39+vec2(t*.04,-t*.018));
          vec2 slope=vec2(wave(p-vec2(.16,0.),t)-wave(p+vec2(.16,0.),t),wave(p-vec2(0.,.16),t)-wave(p+vec2(0.,.16),t))/.32;
          vec3 normal=normalize(vec3(slope.x,1.,slope.y));
          vec3 view=normalize(cameraPosition-vHarborWater),direction=reflect(-view,normal);
          vec3 boundsMax=vec3(370.,160.,440.),boundsMin=vec3(-370.,-4.,-440.);
          vec3 ray=(mix(boundsMin,boundsMax,step(vec3(0.),direction))-vHarborWater)/direction;
          float distanceToBox=min(min(ray.x,ray.y),ray.z);
          vec3 corrected=vHarborWater+direction*distanceToBox-capturePosition;
          vec3 reflected=textureCube(reflectionMap,corrected,1.1).rgb;
          float fresnel=.12+.67*pow(1.-max(0.,dot(view,normal)),3.8);
          vec2 edge=basinExtent-abs(p-basinCenter);float bank=min(edge.x,edge.y);
          vec3 body=mix(vec3(.035,.095,.105),vec3(.085,.145,.13),rough);
          body*=.72+.28*smoothstep(0.,4.,bank);
          vec3 color=mix(body,reflected*.77,fresnel);
          vec3 sun=normalize(vec3(-.58,1.,.69));
          float sparkle=pow(max(0.,dot(reflect(-sun,normal),view)),420.);
          color+=vec3(1.,.91,.7)*sparkle*.7;
          float ripple=pow(max(0.,sin(bank*7.2-t*1.2+rough*2.)),9.)*(1.-smoothstep(.1,1.7,bank));
          color+=vec3(.12,.16,.13)*ripple*.2;
          gl_FragColor=vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(basin.w, basin.l, 64, 48), material);
    mesh.name = 'Dique / agua animada y reflejos de la arquitectura';mesh.rotation.x=-Math.PI/2;mesh.position.set(basin.x,-.92,basin.z);
    root.add(mesh);meshes.push(mesh);
  }
  // The reflection pass owns its simple materials. Sharing the live materials
  // across cube and main passes can leave shadow samplers bound to color maps.
  const ready = Promise.resolve().then(() => {
    if (!alive || !renderer) return;
    const reflectionScene = new THREE.Scene();
    reflectionScene.background = scene.background;
    reflectionScene.fog = scene.fog;
    const reflectionRoot = root.clone(true), copies = new Map();
    reflectionScene.add(reflectionRoot);
    scene.children.filter(o => o.isLight).forEach(light => reflectionScene.add(light.clone()));
    reflectionRoot.traverse(object => {
      if (!object.material) return;
      if (meshes.some(water => water.geometry === object.geometry)) { object.visible = false; return; }
      const convert = source => {
        if (!copies.has(source)) {
          const copy = source.isMeshStandardMaterial
            ? new THREE.MeshLambertMaterial({ color: source.color, map: source.map, side: source.side,
              transparent: source.transparent, opacity: source.opacity, emissive: source.emissive,
              emissiveMap: source.emissiveMap, alphaTest: source.alphaTest })
            : source.clone();
          copies.set(source, copy);
        }
        return copies.get(source);
      };
      object.material = Array.isArray(object.material) ? object.material.map(convert) : convert(object.material);
      object.castShadow = object.receiveShadow = false;
    });
    const shadowEnabled = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = false;
    try {
      reflectionScene.updateMatrixWorld(true);
      basins.forEach((basin,i) => {
        const camera = new THREE.CubeCamera(.25,900,targets[i]);
        camera.position.set(basin.x,.6,basin.z);camera.update(renderer,reflectionScene);
      });
    } finally {
      renderer.shadowMap.enabled = shadowEnabled;
      copies.forEach(material => material.dispose());
      reflectionRoot.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
      reflectionScene.clear();
    }
  });
  return { ready, update(seconds) { time.value = seconds; }, setQuality(tier) { detail.value = tier === 'low' ? .3 : 1; },
    dispose() { alive = false; targets.forEach(t => t.dispose()); } };
}
