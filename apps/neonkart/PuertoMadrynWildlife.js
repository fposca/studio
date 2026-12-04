import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { madrynBeachHeight } from './PuertoMadrynRoad.js';
import { madrynShoreX } from './PuertoMadrynSurfaces.js';

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

// Smooth cross sections replace the old stack of low-resolution spheres.
// All animals share their geometry and maps; only small articulation groups move.
function loft(profile, rings, segments, vertical = false) {
  const positions = [], uv = [], indices = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings * (profile.length - 1), k = Math.min(profile.length - 2, Math.floor(t)), f = t - k;
    const section = [0, 1, 2, 3].map(axis => {
      const a = profile[Math.max(0, k - 1)][axis], b = profile[k][axis];
      const c = profile[k + 1][axis], d = profile[Math.min(profile.length - 1, k + 2)][axis];
      return .5 * ((2 * b) + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
    });
    const [along, center, width, height] = section;
    for (let j = 0; j <= segments; j++) {
      const a = j / segments * TAU, x = Math.sin(a) * Math.max(.002, width), radial = Math.cos(a) * Math.max(.002, height);
      positions.push(...(vertical ? [x, along, center + radial] : [x, center + radial, along]));
      uv.push(j / segments, vertical ? (along - profile[0][0]) / (profile.at(-1)[0] - profile[0][0]) : i / rings);
      if (i < rings && j < segments) {
        const p = i * (segments + 1) + j, q = p + segments + 1;
        if (vertical) indices.push(p, p + 1, q, p + 1, q + 1, q);
        else indices.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  for (let i = 0; i <= rings; i++) {
    const a = i * (segments + 1), b = a + segments;
    const v = new THREE.Vector3().fromBufferAttribute(normals, a).add(new THREE.Vector3().fromBufferAttribute(normals, b)).normalize();
    normals.setXYZ(a, v.x, v.y, v.z); normals.setXYZ(b, v.x, v.y, v.z);
  }
  return geometry;
}

function colorGeometry(geometry, color) {
  const values = [], p = geometry.attributes.position, base = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    base.set(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i)) : color);
    values.push(base.r, base.g, base.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(values, 3));
  return geometry;
}

function ellipsoid(color, position, scale, segments = 12) {
  const g = new THREE.SphereGeometry(1, segments, Math.max(6, segments / 2));
  g.scale(...scale); g.translate(...position); return colorGeometry(g, color);
}

function merged(parts) {
  const flat = parts.map(g => g.index ? g.toNonIndexed() : g);
  const result = mergeGeometries(flat, false);
  new Set([...parts, ...flat]).forEach(g => g.dispose());
  return result;
}

function blade(shape, thickness, horizontal = true) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: thickness * .45,
    bevelSize: thickness * .5, bevelSegments: 2, steps: 1, curveSegments: 8 });
  geometry.translate(0, 0, -thickness / 2);
  if (horizontal) geometry.rotateX(Math.PI / 2);
  return geometry;
}

function skinMap(canvas, random) {
  return canvas(512, 512, (c, w, h) => {
    const image = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cloud = Math.sin(x * .039 + Math.sin(y * .019)) * 9 + Math.sin(y * .051 + x * .013) * 6;
      const v = 199 + cloud * 1.65 + (random() - .5) * 31, i = (y * w + x) * 4;
      image.data.set([v, v + 3, v + 5, 255], i);
    }
    c.putImageData(image, 0, 0);
    for (let i = 0; i < 65; i++) {
      const x = random() * w, y = random() * h;
      c.strokeStyle = '#f5eee353'; c.lineWidth = .5 + random(); c.beginPath();c.moveTo(x, y);
      c.bezierCurveTo(x + 2, y + 7, x - 3, y + 12, x + 1, y + 18 + random() * 22); c.stroke();
    }
  });
}

function penguinMap(canvas, head) {
  return canvas(512, head ? 256 : 512, (c, w, h) => {
    const image = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = x / w * TAU, front = Math.cos(a), angle = Math.abs(Math.atan2(Math.sin(a), front));
      const height = (1 - y / h) * (head ? .72 : 1.48);
      let white;
      if (head) {
        const crescent = .12 + .39 * Math.sin(angle * .87);
        white = smooth(.52, .75, angle) * (1 - smooth(2.65, 2.9, angle)) * (1 - smooth(.034, .061, Math.abs(height - crescent)));
        white = Math.max(white, (1 - smooth(.08, .16, height)) * smooth(.1, .3, front));
      } else {
        const belly = smooth(.05, .13, front) * smooth(.10, .26, height);
        const upperBand = 1 - smooth(.065, .083, Math.abs(height - (1.17 + (1 - front) * .09)));
        const lowerBand = 1 - smooth(.052, .074, Math.abs(height - (.84 + (1 - front) * .22)));
        white = belly * (1 - Math.max(upperBand, lowerBand));
      }
      const grain = (noise(x, y) - .5) * 13 + Math.sin(x * 2.5 + y * .3) * 2;
      const rgb = [24 + white * 209, 30 + white * 202, 35 + white * 188];
      if (!head && height < .8 && white > .8 && noise(Math.floor(x / 12), Math.floor(y / 12)) > .978) {
        const spot = 1 - smooth(1, 2.1, Math.hypot(x % 12 - 6, y % 12 - 6));
        rgb.forEach((_, i) => rgb[i] *= 1 - spot * .65);
      }
      image.data.set([...rgb.map(v => clamp(v + grain, 0, 255)), 255], (y * w + x) * 4);
    }
    c.putImageData(image, 0, 0);
  });
}

export function createMadrynWildlife({ root, geo, mat, canvas, rand }) {
  const wildlife = new THREE.Group(); wildlife.name = 'Fauna de Puerto Madryn'; root.add(wildlife);
  const skin = skinMap(canvas, rand);
  const whaleMaterial = mat(new THREE.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: .045, vertexColors: true,
    roughness: .64, roughnessMap: skin, metalness: 0, envMapIntensity: .65 }));
  const details = mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .76, metalness: 0 }));
  const eyeMaterial = mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: 0 }));
  const feathers = canvas(256, 256, (c, w, h) => {
    c.fillStyle = '#a4a4a4'; c.fillRect(0, 0, w, h);
    for (let row = -1; row < 43; row++) for (let col = -1; col < 43; col++) {
      const x = col * 6 + row % 2 * 3, y = row * 6;
      c.strokeStyle = '#696969'; c.lineWidth = .75; c.beginPath(); c.moveTo(x, y);c.quadraticCurveTo(x + 3, y + 9, x + 6, y);c.stroke();
      c.strokeStyle = '#d4d4d4'; c.beginPath(); c.moveTo(x + 1, y);c.quadraticCurveTo(x + 3, y + 6, x + 5, y);c.stroke();
    }
  });
  const torsoMaterial = mat(new THREE.MeshStandardMaterial({ map: penguinMap(canvas, false), bumpMap: feathers, bumpScale: .012, roughness: .74 }));
  const headMaterial = mat(new THREE.MeshStandardMaterial({ map: penguinMap(canvas, true), bumpMap: feathers, bumpScale: .008, roughness: .63 }));
  const finMaterial = mat(new THREE.MeshStandardMaterial({ vertexColors: true, bumpMap: feathers, bumpScale: .008, roughness: .72 }));
  const add = (parent, geometry, material, name) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };

  const whaleTorso = colorGeometry(loft([
    [-11.2,.28,.03,.03],[-10.7,.3,1.05,1.24],[-9.4,.36,2.3,2.18],[-7.4,.24,3.06,2.65],
    [-4.5,.06,3.46,2.98],[-1.5,0,3.45,3.04],[1.6,-.05,2.91,2.59],[4.3,-.14,2.05,1.78],
    [6.6,-.12,1.15,1.01],[8.5,-.02,.64,.52],[9.7,0,.79,.21],
  ], 64, 36), (x, y, z) => {
    const pale = smooth(-.8, -2.4, y) * (1 - smooth(1.3, 4.1, Math.abs(z + 6.3))) * (1 - smooth(1.4, 2.4, Math.abs(x)));
    return new THREE.Color(0x354047).lerp(new THREE.Color(0xb0afa2), pale * .7);
  });
  const jaw = colorGeometry(loft([
    [-11.12,-.22,.01,.02],[-10.55,-.50,1.22,.55],[-9.3,-.97,2.26,.72],
    [-7.4,-1.35,2.9,.8],[-5.2,-1.45,2.99,.72],[-3.65,-1.22,1.65,.28],[-3.2,-1.1,.03,.03],
  ],36,28), (x,y,z) => new THREE.Color(0x39434a).lerp(new THREE.Color(0x92978e), smooth(-1.6,-2.4,y)*.55));
  const whaleBody = geo(merged([whaleTorso,jaw]));
  const whaleMarks = [], whaleEyes = [];
  for (const side of [-1, 1]) {
    const mouth = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,-.20,-11.12),new THREE.Vector3(side*1.23,-.50,-10.55),
      new THREE.Vector3(side*2.28,-.96,-9.3),new THREE.Vector3(side*2.93,-1.30,-7.4),new THREE.Vector3(side*3.08,-1.42,-5.25),
    ]);
    whaleMarks.push(colorGeometry(new THREE.TubeGeometry(mouth, 30, .030, 5, false), 0x111a1f));
    whaleEyes.push(ellipsoid(0x111417,[side*3.29,-.15,-6.3],[.15,.14,.18],14));
    whaleEyes.push(ellipsoid(0x879592,[side*3.41,-.10,-6.35],[.025,.035,.04],8));
    whaleMarks.push(ellipsoid(0x131b1e,[side*.22,3.02,-4.4],[.12,.035,.38],12));
  }
  for (const [cx,cy,cz,sx,sy,sz] of [[0,2.48,-9.2,.9,.25,.63],[0,2.88,-7.4,.52,.18,.6],[-2.83,1.15,-7.7,.26,.45,.7],[2.83,1.15,-7.7,.26,.45,.7],[-1.5,-1.52,-9.5,.43,.19,.52],[1.5,-1.52,-9.5,.43,.19,.52]]) {
    for (let j = 0; j < 24; j++) {
      const g = new THREE.IcosahedronGeometry(.7 + rand() * .5, 0);
      g.scale(sx * (.08 + rand() * .12), sy * .45, sz * (.08 + rand() * .12));
      g.translate(cx + (rand() - .5) * sx * 1.3, cy + (rand() - .5) * sy * .3, cz + (rand() - .5) * sz * 1.3);
      whaleMarks.push(colorGeometry(g, new THREE.Color(0xa39c89).multiplyScalar(.76 + rand() * .30)));
    }
  }
  const whaleDetails = geo(merged(whaleMarks)), whaleEyeGeo = geo(merged(whaleEyes));
  const paddle = new THREE.Shape();paddle.moveTo(0,-.6);paddle.bezierCurveTo(1.1,-.75,3.2,-.2,4.45,1.0);
  paddle.bezierCurveTo(5.3,1.85,4.85,2.65,3.9,2.55);paddle.bezierCurveTo(2.5,2.45,1.15,1.35,0,.55);paddle.closePath();
  const whaleFin = geo(colorGeometry(blade(paddle,.22), (x,y) => y < -.04 ? 0x6d7474 : 0x29343b));
  const fluke = new THREE.Shape();fluke.moveTo(0,-.65);fluke.bezierCurveTo(1.1,-.65,3.8,-1.15,6.0,.85);
  fluke.bezierCurveTo(5.9,1.7,3.35,2.5,1.2,1.95);fluke.quadraticCurveTo(.4,1.7,0,.95);
  fluke.quadraticCurveTo(-.4,1.7,-1.2,1.95);fluke.bezierCurveTo(-3.35,2.5,-5.9,1.7,-6.0,.85);
  fluke.bezierCurveTo(-3.8,-1.15,-1.1,-.65,0,-.65);fluke.closePath();
  const whaleTail = geo(colorGeometry(blade(fluke,.20), (x,y) => y < -.03 ? 0x626d71 : 0x29343a));

  const torsoGeo = geo(loft([[.075,0,.003,.003],[.16,0,.26,.24],[.34,0,.36,.32],[.67,.025,.45,.39],[1.02,.04,.40,.34],[1.26,.06,.29,.26],[1.48,.08,.20,.19],[1.64,.10,.15,.14]], 32, 24, true));
  const headGeo = geo(loft([[0,0,.17,.17],[.18,.02,.23,.23],[.39,.05,.30,.27],[.56,.025,.26,.24],[.68,-.005,.14,.14],[.72,-.01,.003,.003]], 22, 24, true));
  const face = [];
  face.push(colorGeometry(loft([[.22,.37,.12,.09],[.37,.36,.11,.075],[.57,.31,.055,.045],[.66,.295,.003,.003]], 12, 12), 0x30302a));
  for (const side of [-1,1]) {
    face.push(ellipsoid(0xae847b,[side*.277,.427,.163],[.018,.038,.052],12));
    face.push(ellipsoid(0x111719,[side*.293,.43,.176],[.022,.029,.035],12));
    face.push(ellipsoid(0xf4eedc,[side*.312,.442,.189],[.009,.011,.014],8));
    face.push(ellipsoid(0x111416,[side*.078,.36,.39],[.013,.009,.024],8));
  }
  const faceGeo = geo(merged(face));
  const wing = new THREE.Shape();wing.moveTo(0,.08);wing.bezierCurveTo(.19,.03,.28,-.20,.26,-.49);
  wing.bezierCurveTo(.24,-.77,.13,-.92,.08,-.83);wing.bezierCurveTo(-.01,-.64,-.03,-.17,0,.08);wing.closePath();
  const wingGeo = geo(colorGeometry(blade(wing,.045,false), (x,y,z) => z > .018 && x < .025 ? 0xa7aaa1 : 0x263037));
  const foot = new THREE.Shape();foot.moveTo(-.08,-.13);foot.lineTo(-.17,.27);foot.quadraticCurveTo(-.13,.33,-.08,.28);
  foot.lineTo(-.02,.25);foot.quadraticCurveTo(.015,.38,.07,.32);foot.lineTo(.10,.25);foot.quadraticCurveTo(.22,.30,.20,.22);foot.lineTo(.10,-.13);foot.closePath();
  const footParts = [colorGeometry(blade(foot,.035), 0x8d8078),
    ellipsoid(0x575e5d,[0,.08,-.025],[.065,.09,.075],10)];
  for(const x of [-.125,.035,.16])footParts.push(ellipsoid(0x383936,[x,.035,x===.035?.33:.27],[.025,.019,.065],8));
  const footGeo = geo(merged(footParts));
  const shadowMap = canvas(64,64,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);g.addColorStop(0,'#18262c75');g.addColorStop(1,'#18262c00');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const shadowMaterial = mat(new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  const shadowGeo = geo(new THREE.PlaneGeometry(1.3,1.1).rotateX(-Math.PI/2));
  const penguins=[];
  for(let i=0;i<12;i++){
    const pivot=new THREE.Group();pivot.name='Pingüino de Magallanes / plumaje y movimiento';wildlife.add(pivot);
    const x=229+rand()*13,z=-58+rand()*48; pivot.position.set(Math.min(x,madrynShoreX(z)-6),0,z);
    const heading = i % 3 === 0 ? -.65 : rand()*TAU; pivot.rotation.y=heading;
    const scale=.89+rand()*.2;pivot.scale.setScalar(scale);
    const body=new THREE.Group();pivot.add(body);
    add(body,torsoGeo,torsoMaterial,'Pecho / doble banda');
    const head=new THREE.Group();head.position.set(0,1.36,.10);body.add(head);
    add(head,headGeo,headMaterial,'Cabeza / franja blanca');add(head,faceGeo,eyeMaterial,'Pico, ojos y piel facial');
    const wings=[],feet=[];
    for(const side of [-1,1]){
      const w=add(body,wingGeo,finMaterial,'Aleta');w.position.set(side*.36,1.23,.01);w.scale.x=side;wings.push(w);
      const f=add(pivot,footGeo,details,'Pata palmeada');f.position.set(side*.21,.04,.14);f.scale.set(.84,1,.9);feet.push(f);
    }
    const shadow=add(pivot,shadowGeo,shadowMaterial,'Sombra de contacto');shadow.position.y=.008;
    penguins.push({pivot,body,head,wings,feet,base:pivot.position.clone(),heading,scale,index:i});
  }

  const sprayMap=canvas(64,64,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'#ffffffc0');g.addColorStop(.25,'#f1ffff85');g.addColorStop(1,'#e6fcff00');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const wakeMap=canvas(256,256,(c,w,h)=>{
    const image=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=(x-w/2)/(w/2),dy=(y-h/2)/(h/2),a=Math.atan2(dy,dx),r=Math.hypot(dx,dy);
      const edge=.62+Math.sin(a*9)*.026+Math.sin(a*17)*.015;
      const ring=Math.exp(-Math.pow((r-edge)/.075,2))*.8+Math.exp(-Math.pow((r-.4)/.14,2))*.16;
      const lace=.2+noise(x*.41,y*.41)*.8;
      image.data.set([224,245,242,Math.floor(clamp(ring*lace,0,1)*220)],(y*w+x)*4);
    }
    c.putImageData(image,0,0);
  });
  const wakeGeo=geo(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const whales=[];
  for(const [index,x,z,scale] of [[0,274,-98,1.48],[1,324,-218,1.04],[2,283,107,1.1]]){
    const pivot=new THREE.Group();pivot.name='Ballena franca austral / anatomía y salto';pivot.position.set(x,-4.5,z);pivot.scale.setScalar(scale);pivot.rotation.y=-.28+index*.5;wildlife.add(pivot);
    const body=new THREE.Group();pivot.add(body);
    add(body,whaleBody,whaleMaterial,'Cuerpo continuo / piel húmeda');
    add(body,whaleDetails,details,'Mandíbula, espiráculos y callosidades');add(body,whaleEyeGeo,eyeMaterial,'Ojos');
    const fins=[];
    for(const side of [-1,1]){const f=add(body,whaleFin,whaleMaterial,'Aleta pectoral');f.position.set(side*2.9,-1.45,-3.8);f.scale.x=side;fins.push(f);}
    const tail=add(body,whaleTail,whaleMaterial,'Cola / aleta caudal');tail.position.z=9.45;
    const effects=new THREE.Group();effects.name='Espuma del salto / partículas';effects.position.set(x,-.64,z);wildlife.add(effects);
    const wakeMaterial=mat(new THREE.MeshBasicMaterial({map:wakeMap,transparent:true,depthWrite:false,opacity:.7,toneMapped:false}));
    const wake=add(effects,wakeGeo,wakeMaterial,'Estela circular');
    const sprayGeometry=geo(new THREE.BufferGeometry());sprayGeometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(60*3),3));
    sprayGeometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const sprayMaterial=mat(new THREE.PointsMaterial({map:sprayMap,color:0xe7f7f8,size:.65,transparent:true,opacity:.65,depthWrite:false,sizeAttenuation:true}));
    const spray=new THREE.Points(sprayGeometry,sprayMaterial);spray.frustumCulled=false;effects.add(spray);
    const blowGeometry=geo(new THREE.BufferGeometry());blowGeometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(30*3),3));
    blowGeometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const blowMaterial=mat(new THREE.PointsMaterial({map:sprayMap,color:0xf5ffff,size:.95,transparent:true,opacity:.45,depthWrite:false,sizeAttenuation:true}));
    const blow=new THREE.Points(blowGeometry,blowMaterial);blow.frustumCulled=false;body.add(blow);
    whales.push({pivot,body,fins,tail,effects,wake,spray,blow,index,scale,baseX:x,baseZ:z});
  }

  let tier='high',lastTick=-1;
  function update(time){
    const tick=Math.floor(time*(tier==='low'?15:30));if(tick===lastTick)return;lastTick=tick;
    for(const p of penguins){
      if(!p.pivot.visible)continue;
      const t=time+p.index*1.57,walk=Math.max(0,Math.sin(t*.31)-.25)/.75,step=t*5.1;
      // Small, bounded steps remain on the beach, outside the road and surf.
      p.pivot.position.x=p.base.x+Math.sin(p.heading)*Math.sin(t*.31)*.75;
      p.pivot.position.z=p.base.z+Math.cos(p.heading)*Math.sin(t*.31)*.75;
      p.pivot.position.y=madrynBeachHeight(p.pivot.position.x,p.pivot.position.z);
      p.body.rotation.z=Math.sin(step)*.065*walk;p.body.rotation.x=.025+walk*.07;
      p.body.position.y=Math.abs(Math.sin(step))*.038*walk;
      p.head.rotation.y=Math.sin(t*.69)*.20;p.head.rotation.x=Math.sin(t*.83)*.07;
      p.wings.forEach((w,i)=>{const side=i?1:-1;w.rotation.z=side*(.08+walk*.12+Math.sin(t*1.7+i)*.045);w.rotation.x=Math.sin(step+i*Math.PI)*.09*walk;});
      p.feet.forEach((f,i)=>{const stepPhase=step+i*Math.PI;f.position.y=.04+Math.max(0,Math.sin(stepPhase))*.08*walk;f.position.z=.14+Math.cos(stepPhase)*.085*walk;f.rotation.x=Math.cos(stepPhase)*.15*walk;});
    }
    for(const w of whales){
      if(!w.pivot.visible)continue;
      const phase=(time*.055+w.index*.31)%1;
      const leap=phase<.38?Math.sin(phase/.38*Math.PI):0;
      const roll=phase<.38?Math.sin(phase/.38*Math.PI)*.27:0;
      w.pivot.position.y=-4.6+leap*11.2;
      w.body.rotation.x=.025+leap*.42;w.body.rotation.z=roll+Math.sin(time*.5+w.index)*.035;
      w.fins.forEach((f,i)=>{f.rotation.z=(i?1:-1)*(.08+leap*.16);f.rotation.x=Math.sin(time*.8+i)*.1;});
      w.tail.rotation.x=Math.sin(time*1.1+w.index)*.14;
      const impact=smooth(.23,.34,phase)*(1-smooth(.39,.56,phase));
      const launch=phase<.14?Math.sin(phase/.14*Math.PI)*.65:0, foamPower=Math.max(launch,impact);
      const wakeSize=16+leap*5+foamPower*17;
      w.wake.scale.set(wakeSize*w.scale,1,wakeSize*w.scale);w.wake.material.opacity=.40+leap*.20+foamPower*.32;
      w.effects.position.z=w.baseZ+(leap?2:0);
      const positions=w.spray.geometry.attributes.position;
      for(let j=0;j<positions.count;j++){
        const a=j/positions.count*TAU+time*.11,seed=noise(j,w.index),age=(time*.6+seed)%1;
        const r=(3+age*8)*(foamPower+.18*leap)*w.scale;
        positions.setXYZ(j,Math.cos(a)*r,Math.sin(age*Math.PI)*(1.8+seed*3)*foamPower,Math.sin(a)*r);
      }
      positions.needsUpdate=true;w.spray.visible=tier!=='low'&&(foamPower>.03||leap>.5);w.spray.material.opacity=.2+foamPower*.5;
      const breath=smooth(.56,.59,phase)*(1-smooth(.63,.70,phase));
      w.blow.visible=breath>0&&tier!=='low';
      if(w.blow.visible){const p=w.blow.geometry.attributes.position;for(let j=0;j<p.count;j++){
        const age=(time*.7+j*.137)%1,side=j%2?1:-1;
        p.setXYZ(j,side*(.18+age*1.5)+(noise(j,1)-.5)*age*.7,3.05+age*4.5,-4.4+age*.8+(noise(j,2)-.5)*age);
      }p.needsUpdate=true;w.blow.material.opacity=breath*.46;}
    }
  }
  update(0);
  return {root:wildlife,whales,penguins,update,setQuality(value){tier=value;lastTick=-1;
    for(const w of whales){w.pivot.visible=value!=='low'||w.index===0;w.effects.visible=w.pivot.visible;}
    for(let i=0;i<penguins.length;i++)penguins[i].pivot.visible=value!=='low'||i<5;
  }};
}
