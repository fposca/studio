import * as THREE from 'three';
import { nearestTrack, TRACK_WIDTH } from './track.js';

export function createMarDelPlataArchitecture({ root, geo, mat, canvas, maps, rand }) {
  const details = new THREE.Group(); details.name = 'Mar del Plata / carpinterías y balcones'; root.add(details);
  const repeat = texture => { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; return texture; };
  const brickMap = repeat(canvas(1024, 512, (c, w, h) => {
    c.fillStyle = '#75665b'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) for (let col = -1; col < 13; col++) {
      const x = col * 85 + row % 2 * 42.5, y = row * 32, v = rand() * 27;
      c.fillStyle = `rgb(${122 + v},${58 + v * .55},${43 + v * .43})`; c.fillRect(x + 2, y + 2, 81, 28);
      c.fillStyle = '#ffce9525'; c.fillRect(x + 3, y + 3, 79, 2);
      c.fillStyle = '#311f1b40'; c.fillRect(x + 3, y + 27, 79, 3);
    }
    for (let i = 0; i < 17000; i++) { c.fillStyle = i % 2 ? '#fedbb124' : '#291d2025'; c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 2); }
  }));
  const stoneMap = repeat(canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#686b67'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) {
      const x = col * 128 + row % 2 * 64, y = row * 64, v = 155 + rand() * 34;
      c.fillStyle = `rgb(${v + 10},${v + 5},${v - 5})`; c.fillRect(x + 1.5, y + 1.5, 125, 61);
      c.fillStyle = '#f3ead23a'; c.fillRect(x + 3, y + 3, 123, 2);
    }
    for (let i = 0; i < 20000; i++) { c.fillStyle = i % 2 ? '#ffffff19' : '#2a3a3d23'; c.fillRect(rand() * w, rand() * h, 1 + rand() * 4, 1 + rand() * 2); }
  }));
  const slateMap = repeat(canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#182632'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) for (let col = -1; col < 8; col++) {
      const x = col * 64 + row % 2 * 32, y = row * 32, v = 47 + rand() * 17;
      c.fillStyle = `rgb(${v * .83},${v},${v * 1.2})`; c.fillRect(x + 1, y + 1, 62, 30);
      c.fillStyle = '#9ab3be24'; c.fillRect(x + 1, y + 1, 62, 2);
    }
  }));
  const clayMap = repeat(canvas(512,512,(c,w,h)=>{
    c.fillStyle='#965435';c.fillRect(0,0,w,h);
    for(let row=0;row<16;row++)for(let col=0;col<16;col++){
      const x=col*32,y=row*32,v=rand()*22;
      const g=c.createLinearGradient(x,0,x+32,0);g.addColorStop(0,`rgb(${122+v},${65+v},${38+v*.6})`);g.addColorStop(.45,`rgb(${192+v},${117+v},${71+v})`);g.addColorStop(1,'#854a32');
      c.fillStyle=g;c.fillRect(x,y+1,32,30);c.fillStyle='#e1ae7440';c.fillRect(x+4,y+1,23,2);
    }
  }));
  const glassMap = canvas(128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#b5cad6'); g.addColorStop(.35, '#7a9daf'); g.addColorStop(.38, '#526e80'); g.addColorStop(1, '#283b4d'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#eee8cf39'; c.fillRect(6, 0, 17, h); c.fillRect(w - 22, 0, 15, h);
    c.fillStyle = '#0717254f'; c.fillRect(0, h * .65, w, h * .35);
  });
  const brick = mat(new THREE.MeshStandardMaterial({ map: brickMap, bumpMap: brickMap, bumpScale: .025, roughness: .87 }));
  const stone = mat(new THREE.MeshStandardMaterial({ map: maps.stone, color: 0xe0d2b6, bumpMap: maps.stone, bumpScale: .035, roughness: .84 }));
  const limestone = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .07, roughness: .92 }));
  const slate = mat(new THREE.MeshStandardMaterial({ map: slateMap, bumpMap: slateMap, bumpScale: .035, color: 0xa6b4c2, roughness: .71 }));
  const terracotta = mat(new THREE.MeshStandardMaterial({ map: clayMap, bumpMap: clayMap, bumpScale: .035, color: 0xe6c9a5, roughness: .85 }));
  const dark = mat(new THREE.MeshStandardMaterial({ color: 0x15212b, roughness: .8 }));
  const metal = mat(new THREE.MeshStandardMaterial({ color: 0x34434b, metalness: .66, roughness: .43 }));
  const frame = mat(new THREE.MeshStandardMaterial({ color: 0xd8d6c8, metalness: .15, roughness: .55 }));
  const copper = mat(new THREE.MeshStandardMaterial({ color: 0x607a76, metalness: .52, roughness: .62 }));
  const gold = mat(new THREE.MeshStandardMaterial({ color: 0xdbb974, metalness: .5, roughness: .38 }));
  const lamp = mat(new THREE.MeshBasicMaterial({ color: 0xffce82, toneMapped: false }));
  const glass = [0x98aebc, 0xedb36c, 0xe6cc94, 0xabc7d8, 0x5d7a90].map((color, i) => mat(new THREE.MeshStandardMaterial({
    map: glassMap, emissiveMap: glassMap, color, metalness: .12, roughness: .28,
    emissive: i === 1 ? 0xf3a34b : i === 2 ? 0xe0ba72 : i === 3 ? 0x7492ad : 0x111c27,
    emissiveIntensity: i === 1 ? .7 : i === 2 ? .42 : .13,
  })));
  const plaster = [0xa9b8bd, 0xcbbda5, 0x7c939f, 0xb9b8aa].map(color => mat(new THREE.MeshStandardMaterial({ color, map: maps.stone, roughness: .83 })));
  const box = geo(new THREE.BoxGeometry(1, 1, 1)), cylinder = geo(new THREE.CylinderGeometry(1, 1, 1, 16));
  const cone = geo(new THREE.ConeGeometry(1, 1, 24)), sphere = geo(new THREE.SphereGeometry(1, 12, 8));
  const batches = new Map(), object = new THREE.Object3D();
  function builder(x, z, angle = 0) {
    const base = new THREE.Matrix4().makeRotationY(angle); base.setPosition(x, 0, z);
    function add(g, m, px, py, pz, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, fine = false) {
      const key = `${g.uuid}/${m.uuid}/${fine}`; if (!batches.has(key)) batches.set(key, { g, m, fine, matrices: [] });
      object.position.set(px, py, pz); object.rotation.set(rx, ry, rz); object.scale.set(sx, sy, sz); object.updateMatrix();
      batches.get(key).matrices.push(base.clone().multiply(object.matrix));
    }
    return { add, box: (m, px, py, pz, w, h, d, fine = false) => add(box, m, px, py, pz, w, h, d, 0, 0, 0, fine),
      cylinder: (m, px, py, pz, radius, h) => add(cylinder, m, px, py, pz, radius, h, radius) };
  }
  // Give masonry its real meter scale, rather than stretching one facade image.
  function masonry(b, material, x, y, z, w, h, d, tile = 3) {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i);
      const v = Math.abs(n.getY(i)) > .5 ? p.getZ(i) : p.getY(i);
      uv.setXY(i, u / tile, v / tile);
    }
    b.add(geo(g), material, x, y, z);
  }
  function masonryCylinder(b,material,x,y,z,radius,height){
    const g=new THREE.CylinderGeometry(radius,radius,height,24),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.PI*radius*2/5,uv.getY(i)*height/5);
    b.add(geo(g),material,x,y,z);
  }
  function mansard(b, material, x, y, z, w, d, h, inset = 3) {
    const points = [[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],
      [-w/2+inset,h,-d/2+inset],[w/2-inset,h,-d/2+inset],[w/2-inset,h,d/2-inset],[-w/2+inset,h,d/2-inset]];
    const triangles = [0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,7,3,7,0,0,7,4,4,7,5,5,7,6];
    const positions = [], uv = [];
    for (const i of triangles) { const p = points[i]; positions.push(...p); uv.push((p[0] + p[2]) / 3, (p[1] + p[2]) / 3); }
    const g = geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); b.add(g, material, x, y, z);
  }
  function window(b, x, y, z, w = 2.25, h = 3.5, index = 0) {
    b.box(dark, x, y, z, w + .35, h + .35, .18);
    b.box(glass[index % glass.length], x, y, z - .13, w, h, .055);
    for (const side of [-1, 1]) b.box(frame, x + side * (w / 2 + .075), y, z - .27, .15, h + .46, .25, true);
    b.box(stone, x, y + h / 2 + .17, z - .26, w + .62, .21, .39);
    b.box(stone, x, y - h / 2 - .17, z - .38, w + .65, .24, .65);
    b.box(frame, x, y, z - .22, .075, h, .075, true);
    b.box(frame, x, y + h * .12, z - .22, w, .07, .075, true);
  }
  // A real arch opening: dark recessed interiors sit behind the masonry ring.
  const arch = new THREE.Shape(); arch.moveTo(-3.55, 0); arch.lineTo(3.55, 0); arch.lineTo(3.55, 7); arch.lineTo(-3.55, 7); arch.closePath();
  const opening = new THREE.Path(); opening.moveTo(-2.65, 0); opening.lineTo(-2.65, 3.75); opening.absarc(0, 3.75, 2.65, Math.PI, 0, true); opening.lineTo(2.65, 0); opening.closePath(); arch.holes.push(opening);
  const archGeo = geo(new THREE.ExtrudeGeometry(arch, { depth: .8, bevelEnabled: true, bevelSegments: 1, bevelThickness: .04, bevelSize: .04, curveSegments: 18 }));
  const archTrim = geo(new THREE.TorusGeometry(2.67, .14, 6, 22, Math.PI));
  const casino = builder(-84, -12, Math.PI / 2);
  masonry(casino, brick, 0, 17.5, 0, 122, 21, 25, 3);
  masonry(casino, limestone, 0, 3.4, 4, 122, 6.8, 17, 5);
  casino.box(stone, 0, .08, -15.8, 125, .18, 10);
  const plaza=mat(new THREE.MeshStandardMaterial({map:maps.paving,bumpMap:maps.paving,bumpScale:.025,color:0xb9beb8,roughness:.87}));
  masonry(casino,plaza,0,-.12,-26,127,.2,28,3);
  for(const z of [-18,-24,-32,-38])casino.box(dark,0,.012,z,126,.025,.15);
  const timber=mat(new THREE.MeshStandardMaterial({color:0x755942,roughness:.82}));
  for(const x of [-48,-24,0,24,48]){
    for(const dx of [-1.35,1.35]){casino.box(metal,x+dx,.36,-31,.14,.72,.8,true);casino.box(metal,x+dx,1.02,-30.62,.1,1,.1,true);}
    for(let slat=0;slat<4;slat++){casino.box(timber,x,.72,-31.4+slat*.21,3.4,.08,.17,true);casino.box(timber,x,.93+slat*.17,-30.6,3.4,.13,.08,true);}
  }
  for (let x = -56; x <= 56; x += 7) {
    casino.add(archGeo, stone, x, .25, -14.8);
    casino.add(archTrim, stone, x, 4, -14.94);
    casino.box(dark, x, 3.15, -4.7, 5.8, 6, .1);
    window(casino, x, 2.95, -4.85, 3.8, 4.8, 1 + Math.round((x + 56) / 7) % 2);
    for (const side of [-1, 1]) { casino.box(stone, x + side * 3.1, .5, -15, .9, .55, 1.05); casino.box(stone, x + side * 3.1, 3.65, -14.95, .45, .34, 1.05); }
    casino.box(lamp, x, 5.8, -8.3, .5, .12, .7);
  }
  for (const y of [7.5, 14.4, 20.5, 27.4]) {
    casino.box(stone, 0, y, -12.9, 123, .34, .7);
    casino.box(stone, 0, y + .3, -13, 124, .17, 1);
  }
  for (let row = 0; row < 3; row++) for (let col = 0; col < 19; col++) {
    const x = -57 + col * 6.3;
    window(casino, x, 10.9 + row * 6.25, -12.66, 2.5, 3.8, (col * 7 + row * 3) % 5);
    if (row === 0 && col % 4 === 0) {
      casino.box(stone, x, 8.7, -13.6, 4.2, .3, 2.2);
      casino.box(metal, x, 9.8, -14.5, 4.15, .065, .065, true);
      for (let j = -3; j <= 3; j++) casino.box(metal, x + j * .58, 9.3, -14.5, .045, 1.05, .045, true);
    }
  }
  for (const x of [-61, -42, -21, 21, 42, 61]) casino.box(stone, x, 17.8, -12.9, .6, 20.4, .55);
  casino.box(stone, 0, 28.3, 0, 125, .6, 28);
  mansard(casino, slate, 0, 28.6, 0, 124, 28, 6, 4.2);
  for (let x = -52; x <= 52; x += 8) {
    casino.box(slate, x, 31.9, -11.8, 3.5, 3.4, 3.8);
    window(casino, x, 32, -13.75, 1.5, 2.15, Math.round(x + 52) % 5);
    mansard(casino, slate, x, 33.7, -11.8, 4.1, 4.1, 1.3, 1.6);
  }
  for (const x of [-53, 0, 53]) {
    const top = x === 0 ? 36 : 34;
    masonry(casino, brick, x, (28 + top) / 2, 0, x === 0 ? 18 : 15, top - 28, 27, 3);
    casino.box(stone, x, top, 0, x === 0 ? 19 : 16, .6, 28);
    mansard(casino, slate, x, top + .3, 0, x === 0 ? 19 : 16, 28, 5, 3.4);
    for (const side of [-1, 1]) { masonry(casino, brick, x + side * 5, top + 5.5, 5, 1.6, 4.5, 1.8, 3); casino.box(stone, x + side * 5, top + 7.8, 5, 2.1, .35, 2.3); }
    window(casino, x, top - 2.8, -13.6, 2.6, 3.3, 2);
  }
  for (const x of [-60, 60]) { casino.cylinder(copper, x, 30, -13.4, .15, 3); casino.add(sphere, gold, x, 31.8, -13.4, .28, .28, .28); }
  function sign(b, text, x, y, z, w, h) {
    const texture = canvas(1024, 128, (c, cw, ch) => { c.fillStyle = '#172b32'; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#ae9462'; c.lineWidth = 5; c.strokeRect(6, 6, cw - 12, ch - 12); c.textAlign = 'center'; c.fillStyle = '#efdcaf'; c.font = 'bold 71px Georgia'; c.fillText(text, cw / 2, 89); });
    b.add(geo(new THREE.PlaneGeometry(w, h)), mat(new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })), x, y, z, 1, 1, 1, 0, Math.PI);
  }
  for(const [z,angle] of [[49,Math.PI],[-73,0]]){
    const side=builder(-84,z,angle);
    for(let row=0;row<3;row++)for(const x of [-8,0,8])window(side,x,10.9+row*6.25,-.12,2.5,3.8,(row+Math.round(x+8))%5);
    for(const y of [7.5,14.4,20.5,27.4])side.box(stone,0,y,-.35,26,.34,.7);
    for(const x of [-12.1,12.1])side.box(stone,x,17.6,-.2,.55,20,.55);
    window(side,0,3.4,-.2,4,5.8,2);
  }
  sign(casino, 'CASINO CENTRAL', 0, 7.4, -15.06, 23, 1.55);
  // Sandstone walls and terracotta roofs give the Torreón its own silhouette.
  const torreon = builder(-56, -266, Math.PI + .12);
  masonry(torreon, limestone, 0, 1.2, 0, 43, 2.4, 33, 6);
  masonry(torreon, limestone, 0, 8, 3, 27, 12, 19, 5);
  mansard(torreon, terracotta, 0, 14, 3, 29, 21, 5.4, 6.5);
  for (let x = -10.5; x <= 10.5; x += 7) {
    torreon.add(archGeo, limestone, x, 2.4, -10.7, .86, 1, 1);
    window(torreon, x, 5.2, -7.1, 3.6, 4.2, 1);
  }
  masonryCylinder(torreon, limestone, -15.4, 12.4, -3, 4.7, 24.8);
  torreon.add(cone, terracotta, -15.4, 29.3, -3, 5.8, 9, 5.8);
  torreon.add(sphere, copper, -15.4, 34.1, -3, .27, .27, .27);
  masonryCylinder(torreon, limestone, 15.1, 15.2, 4, 3.9, 30.4);
  torreon.cylinder(stone, 15.1, 30.5, 4, 4.3, .7);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; torreon.box(limestone, 15.1 + Math.cos(a) * 3.7, 31.5, 4 + Math.sin(a) * 3.7, 1.1, 1.65, 1.1); }
  for (const [x, z, levels] of [[-15.4, -7.7, 3], [15.1, .05, 4]]) for (let i = 0; i < levels; i++) window(torreon, x, 8 + i * 5.2, z, 1.25, 2.6, i % 2 + 1);
  for (let x = -20; x <= 20; x += 2.7) { torreon.box(stone, x, 3.6, -16, .8, 2.1, .8); torreon.box(stone, x, 4.7, -16, 1.2, .22, 1.15); }
  torreon.box(stone, 0, 4.3, -16, 42, .18, .38); torreon.box(stone, 0, 2.9, -16, 42, .28, .45);
  for (let i = 0; i < 7; i++) torreon.box(stone, 0, .17 + i * .32, -21 + i * .65, 9, .34, 5.5 - i * .6);
  sign(torreon, 'TORREÓN DEL MONJE', 0, 11.2, -11.1, 17, 1.25);
  // Apartment blocks have projecting slabs, balconies, window reveals and
  // rooftop silhouettes. Only their fine railing/mullion layer is optional.
  const positions = [];
  for (let i = 0; i < 14; i++) positions.push([194 + (i % 3) * 8, -253 + i * 39, 6 + i % 6, i]);
  for (let i = 0; i < 9; i++) positions.push([248 + i % 2 * 17, -248 + i * 57, 10 + i % 6, i + 14]);
  positions.push([-62, 107, 7, 24], [-52, -142, 6, 25], [15, -125, 8, 26], [51, 104, 7, 27]);
  for (const [x, z, floors, id] of positions) {
    const w = 17 + id % 3 * 3, d = 14 + id % 2 * 3, h = 4.4 + floors * 3.3;
    if (nearestTrack(x, z).distance < TRACK_WIDTH / 2 + Math.hypot(w, d) / 2 + 6) continue;
    const b = builder(x, z, Math.PI / 2), facade = plaster[id % plaster.length];
    b.box(facade, 0, h / 2, 0, w, h, d);
    b.box(dark, 0, 2.1, -d / 2 - .12, w - 1, 4.1, .15);
    for (const col of [-1, 0, 1]) window(b, col * w * .3, 2.1, -d / 2 - .22, w * .24, 3.4, id + col + 6);
    b.box(facade, 0, 4.3, -d / 2 - .6, w + .5, .24, 1.7);
    b.box(lamp, 0, 4.13, -d / 2 - 1.2, w * .8, .04, .08, true);
    for (let floor = 0; floor < floors; floor++) {
      const y = 6.2 + floor * 3.3;
      b.box(facade, 0, y - 1.55, -d / 2 - .35, w + .35, .16, 1);
      for (const col of [-1, 0, 1]) {
        const wx = col * w * .31;
        window(b, wx, y, -d / 2 - .14, 2.6, 2.35, (id * 3 + floor * 7 + col + 21) % 5);
        if ((id + floor + col) % 3 !== 0) {
          b.box(facade, wx, y - 1.25, -d / 2 - .95, 3.9, .16, 1.65);
          b.box(metal, wx, y - .2, -d / 2 - 1.65, 3.8, .06, .06, true);
          b.box(metal, wx, y - .75, -d / 2 - 1.65, 3.8, .035, .035, true);
          for (const dx of [-1.8, 0, 1.8]) b.box(metal, wx + dx, y - .72, -d / 2 - 1.65, .05, 1.05, .05, true);
        }
      }
    }
    for (const side of [-1, 1]) b.box(facade, side * (w / 2 - .4), h / 2, -d / 2 - .3, .5, h, .6);
    b.box(stone, 0, h + .2, 0, w + 1, .4, d + 1);
    b.box(plaster[(id + 2) % plaster.length], w * .15, h + 2, 1.5, 6, 3.5, 5);
    b.cylinder(metal, -w * .26, h + 2.2, 1.8, 1.4, 3.7);
    b.box(metal, w * .15, h + 5.4, 1.5, .09, 4.2, .09, true);
    b.box(metal, w * .15, h + 6.1, 1.5, 2.4, .06, .06, true);
    if (id === 24) sign(b, 'HOTEL ATLÁNTICO', 0, 4.4, -d / 2 - 1.7, 15, 1.2);
  }
  for (const { g, m, fine, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(g, m, matrices.length); mesh.name = fine ? 'Carpintería y herrería costera' : 'Mar del Plata / arquitectura';
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = !fine && !m.isMeshBasicMaterial; mesh.receiveShadow = true; mesh.computeBoundingSphere();
    (fine ? details : root).add(mesh);
  }
  return { stone, setQuality(tier) { details.visible = tier !== 'low'; } };
}
