import * as THREE from 'three';

// Small shared atlases keep the forest detailed without thousands of leaf meshes.
export function patagoniaTextures(canvas, random) {
  const timber = canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#a08b6b'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const x = random() * w, y = random() * h;
      c.strokeStyle = i % 3 ? `rgba(49,34,22,${.025 + random() * .14})` : '#e4d6b52b';
      c.lineWidth = .4 + random() * 1.4; c.beginPath(); c.moveTo(x, y);
      c.bezierCurveTo(x + 2, y + 35, x - 4, y + 75, x + 1, y + 140); c.stroke();
    }
    for (let i = 0; i < 12; i++) {
      c.save(); c.translate(random() * w, random() * h); c.scale(.7, 2.2);
      for (let r = 2; r < 15; r += 2) { c.strokeStyle = '#3c291c35'; c.beginPath(); c.ellipse(0, 0, r, r * .65, .15, 0, Math.PI * 2); c.stroke(); } c.restore();
    }
  });
  const stone = canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#868c85'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = 50 + random() * 125; c.fillStyle = `rgba(${v},${v + 5},${v + 3},.24)`;
      c.fillRect(random() * w, random() * h, 1 + random() * 8, 1 + random() * 3);
    }
    for (let j = 0; j < 85; j++) {
      let x = random() * w, y = random() * h; c.strokeStyle = j % 3 ? '#242a2844' : '#e1e5ce55'; c.lineWidth = .4 + random() * 1.7;
      c.beginPath(); c.moveTo(x, y);
      for (let i = 0; i < 9; i++) { x += 8 + random() * 15; y += (random() - .45) * 12; c.lineTo(x, y); } c.stroke();
    }
  });
  const needles = canvas(512, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#544332'; c.fillRect(w * .489, h * .12, w * .022, h * .87);
    // Overlapping irregular sprays, with needles visible against the sky.
    for (let tier = 27; tier >= 0; tier--) {
      const f = tier / 28, y = 45 + f * 790, spread = 8 + f * 205;
      for (const side of [-1, 1]) {
        const endX = w / 2 + side * spread * (.7 + random() * .3), endY = y + 32 + random() * 38;
        c.strokeStyle = '#39432a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(w / 2, y - 16); c.lineTo(endX, endY); c.stroke();
        for (let j = 0; j < 180; j++) {
          const u = random(), x = w / 2 + (endX - w / 2) * u + (random() - .5) * 27;
          const yy = y + (endY - y) * u + (random() - .5) * (22 + f * 43);
          const shade = random(); c.strokeStyle = shade < .25 ? '#173c30' : shade < .7 ? '#2b5940' : '#588154';
          c.lineWidth = .8 + random() * 2; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + side * (4 + random() * 10), yy - 7 - random() * 12); c.stroke();
        }
      }
    }
  });
  const leaves = canvas(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const a = random() * Math.PI * 2, r = Math.sqrt(random()) * (.78 + Math.sin(a * 5) * .1);
      const x = w * (.5 + Math.cos(a) * r * .48), y = h * (.5 + Math.sin(a) * r * .48);
      c.fillStyle = ['#23472a', '#365d31', '#4b743d', '#729152', '#8caa68'][Math.floor(random() * 5)];
      c.beginPath(); c.ellipse(x, y, 2 + random() * 4, 1 + random() * 3, random() * Math.PI, 0, Math.PI * 2); c.fill();
    }
  });
  for (const t of [needles, leaves]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; }
  return { timber, stone, needles, leaves };
}

export function crossedFoliageGeometry() {
  const p = [], uv = [], indices = [];
  for (let side = 0; side < 3; side++) {
    const angle = side * Math.PI / 3, x = Math.cos(angle) * .5, z = Math.sin(angle) * .5, a = p.length / 3;
    p.push(-x, 0, -z, x, 0, z, -x, 1, -z, x, 1, z); uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

export function patagoniaWater(color, time, reflection) {
  return new THREE.ShaderMaterial({
    uniforms: { lakeTime: time, lakeColor: { value: new THREE.Color(color) }, reflectionMap: { value: reflection } },
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vWorld;
      void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader: `uniform float lakeTime;uniform vec3 lakeColor;uniform samplerCube reflectionMap;varying vec2 vUv;varying vec3 vWorld;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float shore=length((vUv-.5)*2.);
        vec2 p=vWorld.xz;
        vec2 drift=p*.47+vec2(lakeTime*.045,-lakeTime*.033);
        float n=noise(drift),dx=noise(drift+vec2(.08,0.))-n,dz=noise(drift+vec2(0.,.08))-n;
        float fine=sin(p.x*2.7+p.y*1.8+lakeTime*.7)*sin(p.y*2.9-p.x*1.1-lakeTime*.6);
        vec3 normal=normalize(vec3(dx*.075+fine*.0015,1.,dz*.075+fine*.001));
        vec3 view=normalize(cameraPosition-vWorld), reflected=reflect(-view,normal);
        vec3 environment=textureCube(reflectionMap,reflected,1.5).rgb;
        float fresnel=.09+.48*pow(1.-max(0.,dot(view,normal)),3.5);
        float shallows=smoothstep(.65,1.,shore);
        float bed=noise(p*2.8)*.5+noise(p*7.)*.28+noise(p*.31)*.22;
        vec3 water=mix(lakeColor*.8,vec3(.11,.32,.25)*(bed*.42+.8),shallows);
        vec3 base=mix(water,environment*.78,fresnel);
        float sun=pow(max(0.,dot(reflect(-normalize(vec3(-.7,1.,.6)),normal),view)),210.);
        float foam=smoothstep(.965,1.,shore)*(.5+.5*sin(shore*160.-lakeTime*1.4+noise(p*.2)*5.));
        base+=sun*.16+vec3(.12,.18,.17)*foam*.4;
        gl_FragColor=vec4(base,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
