import * as THREE from 'three';
import { citySurface } from '../../src/game/buenosAiresArt.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

export function createMarDelPlataRoad({ root, geo, mat, canvas, rand }) {
  const repeat = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const asphaltSurface = citySurface('asphalt');
  const asphalt = asphaltSurface.map;
  const paving = repeat(canvas(1024, 1024, (c, w, h) => {
    c.fillStyle = '#535e64'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) for (let col = -1; col < 8; col++) {
      const x = col * 128 + (row % 2) * 64, y = row * 64, v = 148 + rand() * 26;
      c.fillStyle = `rgb(${v + 5},${v + 6},${v + 4})`; c.fillRect(x + 2, y + 2, 124, 60);
      c.fillStyle = '#e3e7dc60'; c.fillRect(x + 3, y + 3, 122, 2);
      c.fillStyle = '#2f41454a'; c.fillRect(x + 3, y + 58, 122, 3);
    }
    for (let i = 0; i < 29000; i++) { c.fillStyle = i % 2 ? '#ffffff13' : '#1a323923'; c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2); }
  }));
  const stone = repeat(canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#bfbdb2'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 13000; i++) { const v = 110 + rand() * 110; c.fillStyle = `rgba(${v},${v},${v - 9},.2)`; c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3); }
  }));
  const metal = repeat(canvas(256, 256, (c, w, h) => {
    c.fillStyle = '#9ba8ac'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) { c.fillStyle = i % 2 ? '#ffffff14' : '#243f4919'; c.fillRect(0, rand() * h, w, .5 + rand()); }
  }));
  const paint = repeat(canvas(256, 256, (c, w, h) => {
    c.fillStyle = '#dddcc9'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) { c.fillStyle = i % 8 ? '#969e962c' : '#293c4760'; c.fillRect(rand() * w, rand() * h, .5 + rand() * 2, .5 + rand() * 2); }
  }));
  const road = mat(new THREE.MeshStandardMaterial({ ...asphaltSurface, color: 0x99a2ad, bumpScale: .045, roughness: .94, metalness: .08 }));
  road.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vMdRoad; varying vec2 vMdUv;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMdRoad=(modelMatrix*vec4(transformed,1.)).xyz;vMdUv=uv;');
    shader.fragmentShader = `varying vec3 vMdRoad; varying vec2 vMdUv;
      float mdHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float mdNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mdHash(i),mdHash(i+vec2(1.,0.)),f.x),mix(mdHash(i+vec2(0.,1.)),mdHash(i+1.),f.x),f.y);}
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float lane=vMdUv.x*3.-14.;
      float wheel=abs(abs(mod(abs(lane),7.)-3.5)-.91);
      float mdWear=1.-smoothstep(.18,.72,wheel);
      float mdWet=smoothstep(.49,.77,mdNoise(vMdRoad.xz*.17+mdNoise(vMdRoad.xz*.04)*3.));
      mdWet*=.25+.75*smoothstep(9.,13.8,abs(lane));
      float mdMottle=mdNoise(vMdRoad.xz*.12)*.22+mdNoise(vMdRoad.xz*.49)*.09;
      diffuseColor.rgb*=.83+mdMottle-mdWear*.14-mdWet*.2;
      float salt=smoothstep(10.8,14.,abs(lane))*mdNoise(vMdRoad.xz*.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.185,.17),salt*.23);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+.18-mdWear*.035-mdWet*.15,.34,.9);
    `);
  };
  road.customProgramCacheKey = () => 'mar-del-plata-asphalt-v3';
  const pavingMat = mat(new THREE.MeshStandardMaterial({ map: paving, bumpMap: paving, bumpScale: .033, roughness: .88 }));
  const stoneMat = mat(new THREE.MeshStandardMaterial({ map: stone, color: 0xc6c7bd, bumpMap: stone, bumpScale: .025, roughness: .89 }));
  const paintMask = canvas(512, 512, (c, w, h) => {
    c.fillStyle='#ffffff'; c.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++) { const size=rand()<.08?3+rand()*6:.5+rand()*2; c.fillStyle=i%3?'#252525':'#888888'; c.fillRect(rand()*w,rand()*h,size,size*.65); }
  }); paintMask.colorSpace=THREE.NoColorSpace; repeat(paintMask);
  const white = mat(new THREE.MeshStandardMaterial({ map: paint, alphaMap: paintMask, alphaTest: .42, color: 0xf0e7cc, bumpMap: paint, bumpScale: .009, roughness: .75 }));
  const yellow = mat(new THREE.MeshStandardMaterial({ map: paint, alphaMap: paintMask, alphaTest: .42, color: 0xe6b954, bumpMap: paint, bumpScale: .009, roughness: .73 }));
  const iron = mat(new THREE.MeshStandardMaterial({ color: 0x52636b, metalness: .64, roughness: .6 }));
  const dark = mat(new THREE.MeshStandardMaterial({ color: 0x16242d, roughness: .93 }));
  function ribbon(offset, width, height, material, name, tile = 4) {
    const vertices = [], uv = [], index = [], segments = 540;
    for (let i = 0; i <= segments; i++) {
      const p = sampleTrack(i / segments);
      for (const sign of [-1, 1]) { const lane = offset + sign * width / 2;
        vertices.push(p.position.x + p.tangent.z * lane, height, p.position.z - p.tangent.x * lane);
        uv.push(sign < 0 ? 0 : width / tile, i / segments * TRACK_LENGTH / tile);
      }
      if (i < segments) { const a = i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, material); mesh.name = name; mesh.receiveShadow = true; root.add(mesh);
  }
  ribbon(0, TRACK_WIDTH + 10.7, -.12, stoneMat, 'Base de la rambla');
  ribbon(0, TRACK_WIDTH, .02, road, 'Asfalto de 9 de Julio / humedad, árido y rodadas', 3);
  for (const side of [-1, 1]) {
    ribbon(side * (TRACK_WIDTH / 2 + 2.9), 5, .12, pavingMat, 'Vereda / baldosas con juntas', 3);
    ribbon(side * (TRACK_WIDTH / 2 - .55), .13, .047, white, 'Línea blanca desgastada');
    ribbon(side * .15, .105, .048, yellow, 'Doble línea central');
  }
  const box = geo(new THREE.BoxGeometry(1, 1, 1)), flat = geo(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const dummy = new THREE.Object3D(), batches = new Map();
  function instance(g, m, p, y, sx, sy, sz, heading = 0) {
    const key = g.uuid + m.uuid; if (!batches.has(key)) batches.set(key, { g, m, transforms: [] });
    dummy.position.set(p.x, y, p.z); dummy.rotation.set(0, heading, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    batches.get(key).transforms.push(dummy.matrix.clone());
  }
  const count = Math.ceil(TRACK_LENGTH / 2.2);
  for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
    const p = sampleTrack(i / count, side * (TRACK_WIDTH / 2 + .22));
    instance(box, stoneMat, p.position, .03, .44, .26, 2.13, p.heading);
  }
  for (let i = 0; i < TRACK_LENGTH / 9; i++) for (const side of [-1, 1]) {
    const p = sampleTrack(i * 9 / TRACK_LENGTH, side * 7);
    instance(flat, white, p.position, .052, .12, 1, 3.1, p.heading);
  }
  const arrow = new THREE.Shape(); arrow.moveTo(-.2, -1.9); arrow.lineTo(.2, -1.9); arrow.lineTo(.2, .3); arrow.lineTo(.8, .3); arrow.lineTo(0, 1.5); arrow.lineTo(-.8, .3); arrow.lineTo(-.2, .3); arrow.closePath();
  const arrowGeo = geo(new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2));
  for (const t of [.06, .18, .35, .52, .68, .84]) for (const lane of [-4, 4]) {
    const p = sampleTrack(t, lane); instance(arrowGeo, white, p.position, .054, 1, 1, 1, p.heading);
  }
  for (let row = 0; row < 5; row++) for (const lane of [-4, 4]) {
    const t = 1 - (8 + row * 7) / TRACK_LENGTH, p = sampleTrack(t, lane);
    instance(flat, white, p.position, .056, 3, 1, .12, p.heading);
    for (const edge of [-1.45, 1.45]) { const q = sampleTrack(t - 1.3 / TRACK_LENGTH, lane + edge); instance(flat, white, q.position, .056, .11, 1, 2.6, q.heading); }
  }
  // Crossing markings and drains stay flat and never obstruct a kart.
  for (const t of [.15, .6]) for (let lane = -12; lane <= 12; lane += 1.5) {
    const p = sampleTrack(t, lane); instance(flat, white, p.position, .053, .65, 1, 3.4, p.heading);
  }
  for (let i = 0; i < 48; i++) for (const side of [-1, 1]) {
    const t = i / 48, lane = side * (TRACK_WIDTH / 2 - .65), p = sampleTrack(t, lane);
    instance(box, iron, p.position, .046, .9, .025, 1.55, p.heading);
    instance(box, dark, p.position, .065, .72, .015, 1.37, p.heading);
    for (let j = -4; j <= 4; j++) { const q = sampleTrack(t + j * .145 / TRACK_LENGTH, lane); instance(box, iron, q.position, .078, .66, .014, .038, q.heading); }
  }
  // Irregular resurfacing patches, sealant and inlaid cat's-eyes give scale
  // at pedestrian eye height. The marking planes remain above every repair.
  const patchMaterial=mat(new THREE.MeshStandardMaterial({...asphaltSurface,color:0x7a8591,bumpScale:.045,roughness:.81,metalness:.06}));
  const patchVertices=[],patchUv=[],patchIndices=[],sealVertices=[];
  for(let i=0;i<38;i++) {
    const t=(.024+i*.618034)%1,lane=(rand()-.5)*23,p=sampleTrack(t,lane),length=1.4+rand()*3.5,width=.7+rand()*1.1;
    const first=patchVertices.length/3,edge=[];
    patchVertices.push(p.position.x,.033,p.position.z);patchUv.push(p.position.x/3,p.position.z/3);
    for(let j=0;j<12;j++) {
      const a=j/12*Math.PI*2,irregular=.82+rand()*.18,x=Math.sin(a)*width*irregular,z=Math.cos(a)*length*irregular;
      const q=new THREE.Vector3(p.position.x+x*Math.cos(p.heading)+z*Math.sin(p.heading),.033,p.position.z-x*Math.sin(p.heading)+z*Math.cos(p.heading));
      edge.push(q);patchVertices.push(q.x,q.y,q.z);patchUv.push(q.x/3,q.z/3);
      patchIndices.push(first,first+1+j,first+1+(j+1)%12);
    }
    for(let j=0;j<12;j++){const a=edge[j],b=edge[(j+1)%12];sealVertices.push(a.x,.036,a.z,b.x,.036,b.z);}
  }
  const patchGeometry=geo(new THREE.BufferGeometry());patchGeometry.setAttribute('position',new THREE.Float32BufferAttribute(patchVertices,3));patchGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(patchUv,2));patchGeometry.setIndex(patchIndices);patchGeometry.computeVertexNormals();
  const patchMesh=new THREE.Mesh(patchGeometry,patchMaterial);patchMesh.name='Reparaciones irregulares de asfalto';patchMesh.receiveShadow=true;root.add(patchMesh);
  const sealGeometry=geo(new THREE.BufferGeometry());sealGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sealVertices,3));root.add(new THREE.LineSegments(sealGeometry,mat(new THREE.LineBasicMaterial({color:0x19242a}))));
  const amber=mat(new THREE.MeshStandardMaterial({color:0xffc86a,emissive:0xe69728,emissiveIntensity:.32,roughness:.26,metalness:.12}));
  for(let i=0;i<TRACK_LENGTH/18;i++) for(const lane of [-.4,.4]) {const p=sampleTrack(i*18/TRACK_LENGTH,lane);instance(box,iron,p.position,.04,.13,.035,.2,p.heading);instance(box,amber,p.position,.062,.085,.014,.12,p.heading);}
  const lidMap = canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#566368'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1e3039'; c.lineWidth = 7;
    for (let r = 40; r < 249; r += 22) { c.beginPath(); c.arc(256, 256, r, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#abb2aa'; c.textAlign = 'center'; c.font = 'bold 38px Arial'; c.fillText('MGP', 256, 270);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.fillStyle = '#1a2c34'; c.beginPath(); c.arc(256 + Math.cos(a) * 220, 256 + Math.sin(a) * 220, 7, 0, 6.28); c.fill(); }
  });
  const lid = mat(new THREE.MeshStandardMaterial({ map: lidMap, bumpMap: lidMap, bumpScale: .02, metalness: .56, roughness: .7 }));
  const lidGeo = geo(new THREE.CircleGeometry(.66, 32).rotateX(-Math.PI / 2));
  for (let i = 0; i < 13; i++) { const p = sampleTrack(.032 + i * .073, i % 2 ? -9 : 9); instance(lidGeo, lid, p.position, .055, 1, 1, 1, p.heading); }
  const rubber = mat(new THREE.MeshBasicMaterial({ color: 0x17232a, transparent: true, opacity: .27, depthWrite: false }));
  for (const t of [.16, .29, .44, .67, .81, .93]) for (const lane of [3.3, 4.75]) for (let j = 0; j < 32; j++) {
    const p = sampleTrack(t + j * .55 / TRACK_LENGTH, lane + Math.sin(j * .08) * .45);
    instance(flat, rubber, p.position, .058, .22, 1, .58, p.heading);
  }
  const seams = [];
  for (let i = 0; i < 72; i++) {
    const t = (i * .618034) % 1, lane = (rand() - .5) * 24;
    let p = sampleTrack(t, lane).position;
    for (let j = 0; j < 7; j++) { const q = sampleTrack(t + (j + 1) * .43 / TRACK_LENGTH, lane + Math.sin(j * 1.2 + i) * .38).position; seams.push(p.x, .051, p.z, q.x, .051, q.z); p = q; }
  }
  const crackGeo = geo(new THREE.BufferGeometry()); crackGeo.setAttribute('position', new THREE.Float32BufferAttribute(seams, 3));
  root.add(new THREE.LineSegments(crackGeo, mat(new THREE.LineBasicMaterial({ color: 0x1b262c, transparent: true, opacity: .6 }))));
  const poolMap = canvas(256, 256, (c, w, h) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#ffe1a65c'); g.addColorStop(.35, '#ffc47a2b'); g.addColorStop(1, '#ffb16800'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const pool = mat(new THREE.MeshBasicMaterial({ map: poolMap, transparent: true, opacity: .24, depthWrite: false, toneMapped: false }));
  for (let i = 0; i < 24; i++) { const p = sampleTrack(i / 24, -TRACK_WIDTH / 2 + 2); instance(flat, pool, p.position, .028, 14, 1, 19, p.heading); }
  for (const { g, m, transforms } of batches.values()) {
    const mesh = new THREE.InstancedMesh(g, m, transforms.length); mesh.name = 'Costanera / marcas, drenajes y cordones';
    transforms.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = true; mesh.computeBoundingSphere(); root.add(mesh);
  }
  return { maps: { asphalt, paving, stone, metal, paint } };
}
