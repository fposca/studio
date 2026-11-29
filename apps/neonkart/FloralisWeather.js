import * as THREE from 'three';

// The storm uses two particle draws. Motion stays on the GPU, also on low quality.
export function floralisStormSky(canvas) {
  return canvas(1024, 512, (c, w, h) => {
    const pixels = c.createImageData(w, h);
    const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
    const noise = (x, y, z) => {
      const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
      let fx = x - ix, fy = y - iy, fz = z - iz;
      fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); fz *= fz * (3 - 2 * fz);
      let n = 0;
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let d = 0; d < 2; d++)
        n += hash(ix + a, iy + b, iz + d) * (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (d ? fz : 1 - fz);
      return n;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = x / w * Math.PI * 2, b = y / h * Math.PI;
      const dx = Math.cos(a) * Math.sin(b), dy = Math.cos(b), dz = Math.sin(a) * Math.sin(b);
      let cloud = 0, scale = 2.7, weight = .56;
      for (let octave = 0; octave < 5; octave++) {
        cloud += noise(dx * scale + 8, dy * scale + 12, dz * scale + 4) * weight;
        scale *= 2.08; weight *= .48;
      }
      const horizon = Math.exp(-Math.abs(dy) * 7), tone = Math.max(0, cloud - .28) * 64;
      const i = (y * w + x) * 4;
      pixels.data[i] = 5 + tone * .68 + horizon * 8;
      pixels.data[i + 1] = 10 + tone * .82 + horizon * 11;
      pixels.data[i + 2] = 20 + tone + horizon * 18;
      pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
  });
}

export function floralisWetRoughness(canvas) {
  return canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#bcbcbc'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = i * 173.31 % w, y = i * 237.73 % h, radius = 25 + i % 9 * 6;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, radius);
        g.addColorStop(0, '#252525c0'); g.addColorStop(1, '#25252500');
        c.fillStyle = g; c.fillRect(x + ox - radius, y + oy - radius, radius * 2, radius * 2);
      }
    }
  }, false);
}

export function createFloralisWeather(scene, { geo, mat, lights }) {
  const root = new THREE.Group(); root.name = 'Floralis / lluvia y tormenta'; scene.add(root);
  const uniforms = { stormTime: { value: 0 }, center: { value: new THREE.Vector3() }, flash: { value: 0 } };
  let seed = 815;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const positions = [], seeds = [];
  for (let i = 0; i < 4600; i++) {
    const x = rand() * 100, y = rand() * 27, z = rand() * 100, speed = 19 + rand() * 9;
    for (const tip of [0, 1]) { positions.push(x, y, z); seeds.push(speed, tip); }
  }
  const rainGeometry = geo(new THREE.BufferGeometry());
  rainGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  rainGeometry.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 2));
  const rainMaterial = mat(new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 seed; uniform float stormTime; uniform vec3 center; varying float opacity;
      void main(){
        vec3 p=position;
        p.x=mod(p.x+stormTime*2.1-center.x+50.,100.)+center.x-50.;
        p.z=mod(p.z+stormTime*.65-center.z+50.,100.)+center.z-50.;
        p.y=mod(p.y-stormTime*seed.x,27.)+.2;
        p+=vec3(-.16,.95+seed.x*.018,-.045)*seed.y;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        opacity=(.2+seed.y*.2)*smoothstep(1.2,5.,-mv.z)*(1.-smoothstep(30.,65.,-mv.z));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `uniform float flash; varying float opacity;
      void main(){gl_FragColor=vec4(vec3(.43,.59,.77)+flash*.16,opacity);
        #include <colorspace_fragment>
      }`,
  }));
  const rain = new THREE.LineSegments(rainGeometry, rainMaterial); rain.frustumCulled = false; root.add(rain);
  const splashGeometry = geo(new THREE.BufferGeometry()), splashPositions = [];
  for (let i = 0; i < 700; i++) splashPositions.push(rand() * 76, rand() * 10, rand() * 76);
  splashGeometry.setAttribute('position', new THREE.Float32BufferAttribute(splashPositions, 3));
  const splashMaterial = mat(new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `uniform float stormTime; uniform vec3 center; varying float age; varying float fade;
      void main(){age=fract(stormTime*1.9+position.y);vec3 p=vec3(mod(position.x-center.x+38.,76.)+center.x-38.,.065,mod(position.z-center.z+38.,76.)+center.z-38.);
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((45.+age*95.)/max(1.,-mv.z),1.,17.);
        fade=(1.-age)*smoothstep(1.,4.,-mv.z)*(1.-smoothstep(22.,44.,-mv.z));}`,
    fragmentShader: `varying float age; varying float fade;uniform float flash;
      void main(){vec2 p=(gl_PointCoord-.5)*2.;p.y*=2.2;float r=length(p);
        float ring=smoothstep(.42,.64,r)*(1.-smoothstep(.7,1.,r));
        gl_FragColor=vec4(vec3(.35,.54,.64)+flash*.1,ring*fade*.24);
        #include <colorspace_fragment>
      }`,
  }));
  const splashes = new THREE.Points(splashGeometry, splashMaterial); splashes.frustumCulled = false; root.add(splashes);

  // One unshadowed light for the flash; no extra shadow map or render pass.
  const lightning = new THREE.DirectionalLight(0xc4d8ff, 0); lightning.position.set(-90, 100, -130);
  scene.add(lightning); lights.push(lightning);
  const boltPositions = [];
  let last = new THREE.Vector3(-25, 155, -180);
  for (let i = 1; i <= 18; i++) {
    const next = new THREE.Vector3(-25 + (rand() - .5) * 16, 155 - i * 6, -180 + (rand() - .5) * 7);
    boltPositions.push(...last.toArray(), ...next.toArray());
    if (i % 4 === 0) boltPositions.push(...next.toArray(), next.x + 11, next.y - 7, next.z + 2);
    last = next;
  }
  const boltGeometry = geo(new THREE.BufferGeometry()); boltGeometry.setAttribute('position', new THREE.Float32BufferAttribute(boltPositions, 3));
  const boltMaterial = mat(new THREE.LineBasicMaterial({ color: 0xd5e8ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  const bolt = new THREE.LineSegments(boltGeometry, boltMaterial); bolt.frustumCulled = false; root.add(bolt);
  const nightFog = new THREE.Color(0x101e32), flashFog = new THREE.Color(0x536680);
  let lastTime = 0, nextStrike = 7, strikeAt = -100, thunderAt = Infinity, thunderSerial = 0;

  return {
    root,
    get thunderSerial() { return thunderSerial; },
    setQuality(tier) {
      rainGeometry.setDrawRange(0, ({ low: 1500, medium: 2500, high: 3700, ultra: 4600 }[tier] || 2500) * 2);
      splashGeometry.setDrawRange(0, tier === 'low' ? 180 : tier === 'medium' ? 350 : 700);
    },
    reset() { lastTime = 0; nextStrike = 7; strikeAt = -100; thunderAt = Infinity; thunderSerial = 0; },
    update(time, position) {
      if (time < lastTime) this.reset();
      lastTime = time; uniforms.stormTime.value = time;
      if (position) uniforms.center.value.copy(position);
      if (time >= nextStrike) {
        strikeAt = time; thunderAt = time + .85 + rand() * .6; nextStrike = time + 12 + rand() * 13;
        bolt.position.set(position?.x || 0, 0, position?.z || 0); bolt.rotation.y = rand() * Math.PI * 2;
      }
      const age = time - strikeAt, flash = age < .65 ? Math.exp(-age * 9) : 0;
      uniforms.flash.value = flash; lightning.intensity = flash * 2.5; boltMaterial.opacity = flash * .85;
      scene.backgroundIntensity = 1 + flash * 2.2;
      scene.fog.color.copy(nightFog).lerp(flashFog, flash * .7);
      if (time >= thunderAt) { thunderSerial++; thunderAt = Infinity; }
    },
    // Geometries and materials belong to the scenery resource registry.
    dispose() { root.removeFromParent(); },
  };
}
