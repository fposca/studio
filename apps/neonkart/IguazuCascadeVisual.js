import * as THREE from 'three';
import { IGUAZU_SURGE } from './iguazuSurgeRules.js';

function curtainGeometry(source, depth) {
  const positions = [], uvs = [], indices = [], columns = 20, rows = 26;
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= columns; x++) {
    const u = x / columns, v = y / rows;
    positions.push(source * (1 - v) ** 2 + (u - .5) * (3.3 + v * 5.5),
      .16 + (1 - v) * 9.8,
      depth + Math.sin(v * Math.PI) * 1.1 + Math.sin(u * 35 + v * 8) * .14);
    uvs.push(u, v);
    if (x < columns && y < rows) {
      const a = y * (columns + 1) + x;
      indices.push(a, a + columns + 1, a + 1, a + 1, a + columns + 1, a + columns + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

const vertex = `varying vec2 vUv;
  #include <fog_pars_vertex>
  void main(){vUv=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;

// Shared textures and GPU particles keep four torrents affordable on phones.
export function createIguazuCascadeVisuals() {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const geo = value => (geometries.add(value), value), mat = value => (materials.add(value), value);
  const clock = { value: 0 }, pending = [];
  function texture(url, color = false) {
    let map;
    if (typeof document !== 'undefined') {
      pending.push(new Promise(resolve => {
        map = new THREE.TextureLoader().load(url.href, resolve, undefined, resolve);
      }));
    } else {
      map = new THREE.DataTexture(new Uint8Array([150, 175, 170, 255]), 1, 1);
      map.needsUpdate = true;
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
    if (color) map.colorSpace = THREE.SRGBColorSpace;
    textures.add(map); return map;
  }
  const flow = texture(new URL('./assets/iguazu-water-flow-v2.webp', import.meta.url));
  const stone = texture(new URL('./assets/iguazu-wet-basalt-v2.webp', import.meta.url), true);
  const rock = mat(new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: .22,
    color: 0xa0ad96, roughness: .57, metalness: .05 }));
  const moss = mat(new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: .12,
    color: 0x567c39, roughness: .93 }));
  const basalt = geo(new THREE.SphereGeometry(1, 16, 12));
  const points = basalt.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    const warp = 1 + Math.sin(x * 8 + z * 4) * .12 + Math.cos(y * 11 - z * 6) * .08;
    points.setXYZ(i, x * warp, y * warp, z * warp);
  }
  basalt.computeVertexNormals();
  const signBacking = mat(new THREE.MeshStandardMaterial({ color: 0x192924, metalness: .6, roughness: .4 }));
  const signFace = mat(new THREE.MeshBasicMaterial({ color: 0xffca56, toneMapped: false }));
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 384;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#15231f'; ctx.fillRect(0, 0, 768, 384);
    ctx.strokeStyle = '#ffd376'; ctx.lineWidth = 12; ctx.strokeRect(9, 9, 750, 366);
    ctx.fillStyle = '#ffd376'; ctx.textAlign = 'center';
    ctx.font = '900 36px sans-serif'; ctx.fillText('PELIGRO / CATARATAS', 384, 68);
    ctx.font = '900 88px sans-serif'; ctx.fillText('CRECIDA', 384, 173);
    ctx.fillStyle = '#e5fff5'; ctx.font = '700 35px sans-serif'; ctx.fillText('ESQUIVÁ EL AGUA', 384, 248);
    ctx.fillStyle = '#ffd376';
    for (let i = 0; i < 18; i++) ctx.fillRect(28 + i * 42, 302, 23, 38);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    textures.add(map); signFace.map = map; signFace.color.set(0xffffff);
  }
  const particleGeometry = geo(new THREE.BufferGeometry());
  const seeds = [], types = [], origins = [];
  for (let i = 0; i < 192; i++) {
    seeds.push((i * .618034) % 1, (i * .414214) % 1, (i * .754878) % 1);
    types.push(i % 4 === 0 ? 1 : 0); origins.push(0, 0, 0);
  }
  particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(origins, 3));
  particleGeometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 3));
  particleGeometry.setAttribute('aMist', new THREE.Float32BufferAttribute(types, 1));
  particleGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 12);

  function create(parent, { side, sourceOffset }) {
    const source = side * sourceOffset;
    const strength = { value: 0 }, warning = { value: 0 }, progress = { value: 0 };
    const uniforms = () => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: clock, uFlow: { value: flow }, uStrength: strength, uWarning: warning, uProgress: progress });
    const shader = (fragmentShader, vertexShader = vertex) => mat(new THREE.ShaderMaterial({
      uniforms: uniforms(), vertexShader, fragmentShader, transparent: true, depthWrite: false,
      side: THREE.DoubleSide, fog: true,
    }));
    const water = shader(`uniform float uTime; uniform float uStrength; uniform sampler2D uFlow; varying vec2 vUv; varying vec2 vFlow;
      #include <fog_pars_fragment>
      void main(){
        vec2 q=vec2(vFlow.x*1.8,vFlow.y*.85-uTime*.75);
        float coarse=texture2D(uFlow,q).r;
        float fine=texture2D(uFlow,q*vec2(3.1,1.7)+vec2(.31,-uTime*.24)).r;
        float streams=clamp(coarse*coarse*.68+fine*fine*.32,0.,1.);
        float edgeWidth=.025+fine*.055;
        float edge=smoothstep(0.,edgeWidth,vUv.x)*smoothstep(0.,edgeWidth,1.-vUv.x);
        float filaments=smoothstep(.06,.35,coarse+fine*.18);
        float fade=1.-smoothstep(.92,1.,vUv.y);
        vec3 tint=mix(vec3(.08,.19,.16),vec3(.85,.95,.91),smoothstep(.04,.82,streams));
        gl_FragColor=vec4(tint,edge*fade*(.15+filaments*.28+streams*.4)*uStrength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`, `uniform float uTime; varying vec2 vUv; varying vec2 vFlow;
      #include <fog_pars_vertex>
      void main(){vUv=uv;vFlow=uv+position.z*vec2(.031,.071);vec3 p=position;
        p.z+=sin(uv.x*52.+uv.y*18.-uTime*11.)*.21*uv.y;
        p.x+=sin(uv.y*23.-uTime*9.+uv.x*37.)*.17*uv.y;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`);
    const sheets = [-.75, .7].map(depth => {
      const mesh = new THREE.Mesh(geo(curtainGeometry(source, depth)), water);
      mesh.name = 'Crecida / cortina de agua turbulenta'; parent.add(mesh); return mesh;
    });
    const pool = new THREE.Mesh(geo(new THREE.PlaneGeometry(IGUAZU_SURGE.radius * 2, IGUAZU_SURGE.radius * 2)), shader(`
      uniform float uTime; uniform float uStrength; uniform float uWarning; uniform float uProgress;
      uniform sampler2D uFlow; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){vec2 p=(vUv-.5)*2.;float r=length(p); if(r>1.)discard;
        float noise=texture2D(uFlow,vUv*2.4+vec2(uTime*.07,-uTime*.09)).r;
        float wave=sin(r*43.-uTime*11.+noise*3.)*.5+.5;
        float foam=smoothstep(.24,.8,noise+wave*.2)*(1.-smoothstep(.48,.99,r+(noise-.5)*.18));
        float ring=smoothstep(.91,.94,r)*(1.-smoothstep(.98,1.,r));
        float angle=atan(p.y,p.x)/6.283185+.5;
        float dash=step(.26,fract(angle*24.));
        float hatch=step(.73,fract((p.x+p.y)*5.))*(1.-smoothstep(.86,.92,r))*.2;
        float alarm=uWarning*(ring*dash+hatch);
        float fill=ring*step(angle,uProgress)*uWarning;
        vec3 water=mix(vec3(.05,.17,.14),vec3(.86,.98,.93),foam*uStrength);
        vec3 color=mix(water,vec3(1.,.59,.09),clamp(alarm+fill,0.,1.));
        float alpha=(1.-smoothstep(.82,1.,r))*(.13+foam*uStrength*.76)+alarm*.85+fill*.3;
        gl_FragColor=vec4(color,clamp(alpha,0.,.93));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`));
    pool.name = 'Crecida / huella de impacto y aviso ambar'; pool.rotation.x = -Math.PI / 2;
    pool.position.y = .045; parent.add(pool);
    const particles = new THREE.Points(particleGeometry, shader(`varying float vAlpha; varying float vMist;
      #include <fog_pars_fragment>
      void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;
        float edge=exp(-r*mix(2.,4.,vMist))*(1.-smoothstep(.6,1.,r));
        gl_FragColor=vec4(.83,.96,.94,edge*vAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`, `uniform float uTime;uniform float uStrength;attribute vec3 aSeed;attribute float aMist;
      varying float vAlpha;varying float vMist;
      #include <fog_pars_vertex>
      void main(){float age=fract(aSeed.z+uTime*mix(.74,.28,aMist));float angle=aSeed.x*6.283185;
        float radius=mix(.4+age*(2.+aSeed.y*2.2),.6+age*3.7,aMist);
        vec3 p=vec3(cos(angle)*radius,.2+sin(age*3.14159)*(1.2+aSeed.y*2.4),sin(angle)*radius);
        p.y=mix(p.y,.3+age*4.3,aMist);vMist=aMist;
        vAlpha=sin(age*3.14159)*uStrength*mix(.74,.28,aMist);
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
        float size=mix(.09+aSeed.y*.11,1.7+age*2.6,aMist);
        gl_PointSize=clamp(size*640./max(1.,-mvPosition.z),1.,105.);
        #include <fog_vertex>
      }`));
    particles.name = 'Crecida / gotas y bruma'; parent.add(particles);
    // The rock is rooted beyond the guardrail; only water crosses the road.
    const rocks = [
      [source + side * 3, 3.7, 0, 3.1, 5.9, 4.5],
      [source + side * 1.3, 8.6, 0, 2.7, 1.5, 3.4],
      [source + side * 3.2, .4, -3.2, 4, 2.8, 3],
      [source + side * 4, 2.3, 3, 3, 3.8, 2.7],
    ];
    for (const [x, y, z, sx, sy, sz] of rocks) {
      const mesh = new THREE.Mesh(basalt, rock); mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
      mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    }
    const crown = new THREE.Mesh(basalt, moss); crown.position.set(source + side * 2.5, 9.6, .3);
    crown.scale.set(2.5, .45, 3.2); parent.add(crown);
    const sign = new THREE.Mesh(geo(new THREE.BoxGeometry(4.3, 2.2, .18)), signBacking);
    sign.position.set(source + side * 1.2, 3.2, -9); parent.add(sign);
    const face = new THREE.Mesh(geo(new THREE.PlaneGeometry(4.1, 2.05)), signFace);
    face.position.z = -.101; face.rotation.y = Math.PI; sign.add(face);
    for (const x of [-1.55, 1.55]) {
      const post = new THREE.Mesh(geo(new THREE.CylinderGeometry(.07, .09, 3.6, 6)), signBacking);
      post.position.set(sign.position.x + x, 1.2, sign.position.z); parent.add(post);
    }
    const visual = { sheets, pool, particles, strength, warning, progress,
      update(state, time) {
        strength.value = state.strength;
        warning.value = state.phase === 'warning' ? .7 + Math.sin(time * 16) * .3 : 0;
        progress.value = state.warningProgress;
        for (const mesh of sheets) mesh.visible = state.strength > 0;
        particles.visible = state.strength > 0;
      } };
    return visual;
  }
  return { create, ready: Promise.all(pending), update(time) { clock.value = time; },
    setQuality(tier) { particleGeometry.setDrawRange(0, tier === 'low' ? 64 : tier === 'medium' ? 128 : 192); },
    dispose() {
      for (const value of geometries) value.dispose();
      for (const value of materials) value.dispose();
      for (const value of textures) value.dispose();
    },
  };
}
