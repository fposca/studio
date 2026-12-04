import * as THREE from 'three';
import { paintRallyLedSign } from './RallyLedSign.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { sampleTrack, nearestTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

function canvasMap(width, height, draw) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return map;
}

// Real geometry for the architectural silhouette, merged by material and sector.
export function createRecoletaArchitecture(parent, stoneMap) {
  const root = new THREE.Group(); root.name = 'Recoleta / mausoleos y portico'; parent.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set(), batches = new Map();
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  const limestone = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .055, color: 0xe1ddd0, roughness: .8 }));
  const sandstone = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .09, color: 0xac9a7c, roughness: .9 }));
  const marble = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .025, color: 0x62696b, roughness: .47, metalness: .04 }));
  const slate = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .1, color: 0x686b65, roughness: .9 }));
  const iron = mat(new THREE.MeshStandardMaterial({ color: 0x232826, metalness: .65, roughness: .5 }));
  const bronze = mat(new THREE.MeshStandardMaterial({ color: 0x79633d, metalness: .62, roughness: .55 }));
  const cyan = mat(new THREE.MeshBasicMaterial({ color: 0x82ffc0, toneMapped: false }));
  const glass = mat(new THREE.MeshStandardMaterial({ color: 0x131c1f, roughness: .31, metalness: .25 }));
  const lampGlass = mat(new THREE.MeshBasicMaterial({ color: 0xffdc9b }));
  const gateMap = canvasMap(256, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = '#766b54'; c.lineWidth = 4;
    c.strokeRect(5, 5, w - 10, h - 10); c.strokeRect(15, 16, w - 30, h - 32);
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * 32, 18); c.lineTo(i * 32, h - 18); c.stroke(); }
    for (const y of [100, 248, 400]) { c.beginPath(); c.moveTo(12, y); c.lineTo(w - 12, y); c.stroke(); }
    c.lineWidth = 3;
    for (let y = 56; y < 490; y += 74) for (let x = 48; x < 235; x += 80) {
      c.beginPath(); c.ellipse(x, y, 30, 28, 0, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(x - 16, y); c.quadraticCurveTo(x + 12, y - 22, x + 16, y);
      c.quadraticCurveTo(x - 12, y + 22, x - 16, y); c.stroke();
    }
    c.fillStyle = '#a18d61'; c.fillRect(123, 18, 10, 476);
  });
  textures.add(gateMap);
  const grille = mat(new THREE.MeshStandardMaterial({ map: gateMap, alphaTest: .45, side: THREE.DoubleSide, metalness: .55, roughness: .5 }));
  const box = geo(new THREE.BoxGeometry(1, 1, 1)), plane = geo(new THREE.PlaneGeometry(1, 1));
  const column = geo(new THREE.CylinderGeometry(.88, 1, 1, 24, 1));
  const cp = column.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const a = Math.atan2(cp.getZ(i), cp.getX(i)), f = 1 + Math.cos(a * 12) * .045;
    cp.setXYZ(i, cp.getX(i) * f, cp.getY(i), cp.getZ(i) * f);
  }
  column.computeVertexNormals();
  const drum = geo(new THREE.CylinderGeometry(1, 1, 1, 24));
  const dome = geo(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2));
  const sphere = geo(new THREE.SphereGeometry(1, 10, 8));
  const cone = geo(new THREE.ConeGeometry(1, 1, 12));
  const torus = geo(new THREE.TorusGeometry(1, .12, 6, 20));
  const pedimentShape = new THREE.Shape(); pedimentShape.moveTo(-.5, -.5); pedimentShape.lineTo(.5, -.5); pedimentShape.lineTo(0, .5); pedimentShape.closePath();
  const pediment = geo(new THREE.ExtrudeGeometry(pedimentShape, { depth: 1, bevelEnabled: false })); pediment.translate(0, 0, -.5);
  const robe = geo(new THREE.LatheGeometry([new THREE.Vector2(.48, 0), new THREE.Vector2(.38, .4), new THREE.Vector2(.24, 1), new THREE.Vector2(.38, 1.45), new THREE.Vector2(.3, 1.65)], 12));
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.quadraticCurveTo(.3, 1.15, 1.2, 1.7);
  wingShape.lineTo(1.08, 1.03); wingShape.lineTo(.86, 1.15); wingShape.lineTo(.85, .73); wingShape.lineTo(.63, .84);
  wingShape.lineTo(.6, .44); wingShape.lineTo(.4, .57); wingShape.lineTo(.35, .22); wingShape.closePath();
  const wing = geo(new THREE.ExtrudeGeometry(wingShape, { depth: .16, bevelEnabled: true, bevelSize: .04, bevelThickness: .03, bevelSegments: 1 }));
  const pose = new THREE.Matrix4(), local = new THREE.Object3D(), combined = new THREE.Matrix4();
  function begin(x, z, angle = 0) { pose.makeRotationY(angle); pose.setPosition(x, 0, z); }
  function part(g, m, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
    local.position.set(x, y, z); local.rotation.set(rx, ry, rz); local.scale.set(w, h, d); local.updateMatrix();
    combined.multiplyMatrices(pose, local.matrix);
    const key = g.uuid + m.uuid;
    if (!batches.has(key)) batches.set(key, { geometry: g, material: m, matrices: [] });
    batches.get(key).matrices.push(combined.clone());
  }
  const block = (m, x, y, z, w, h, d) => part(box, m, x, y, z, w, h, d);
  function urn(x, y, z, scale = 1, material = limestone) {
    part(drum, material, x, y + .1 * scale, z, .38 * scale, .2 * scale, .38 * scale);
    part(sphere, material, x, y + .5 * scale, z, .34 * scale, .43 * scale, .34 * scale);
    part(drum, material, x, y + .82 * scale, z, .42 * scale, .12 * scale, .42 * scale);
    part(cone, material, x, y + 1.03 * scale, z, .39 * scale, .3 * scale, .39 * scale);
    part(sphere, material, x, y + 1.23 * scale, z, .12 * scale, .14 * scale, .12 * scale);
  }
  function angel(x, y, z) {
    block(limestone, x, y + .16, z, 1.5, .32, 1.3);
    part(robe, limestone, x, y + .32, z, 1, 1, 1);
    part(sphere, limestone, x, y + 2.25, z, .24, .32, .25);
    part(wing, limestone, x + .23, y + 1.15, z - .12, 1, 1, 1, 0, -.13, -.15);
    part(wing, limestone, x - .23, y + 1.15, z - .12, -1, 1, 1, 0, .13, .15);
    part(column, limestone, x + .37, y + 1.45, z + .22, .12, .75, .12, -.4, 0, .5);
    part(column, limestone, x - .37, y + 1.45, z + .22, .12, .75, .12, -.4, 0, -.5);
  }
  function mausoleum(x, z, angle, index, back = false) {
    begin(x, z, angle);
    const type = index % 5, w = 6.6 + index % 3 * .65, d = 6 + index % 2 * 1.1, h = 5.7 + index % 4 * .75;
    const body = [limestone, limestone, marble, sandstone, slate][type], trim = type === 2 ? marble : body;
    const front = d / 2;
    block(slate, 0, .13, 0, w + .7, .3, d + .8);
    block(body, 0, h / 2 + .28, 0, w, h, d);
    block(trim, 0, .55, 0, w + .35, .38, d + .35);
    block(trim, 0, h - .12, 0, w + .2, .24, d + .2);
    block(trim, 0, h + .33, 0, w + .52, .32, d + .5);
    block(slate, 0, h + .53, 0, w + .65, .12, d + .65);
    const doorW = 2.05 + type * .14, doorH = 3.5 + type % 2 * .5;
    block(glass, 0, doorH / 2 + .32, front + .025, doorW, doorH, .12);
    part(plane, grille, 0, doorH / 2 + .32, front + .1, doorW, doorH, 1);
    for (const side of [-1, 1]) {
      block(trim, side * (doorW / 2 + .17), doorH / 2 + .32, front + .15, .26, doorH + .3, .42);
      const cx = side * (w / 2 - .6);
      part(column, body, cx, h * .48 + .35, front + .25, .28, h * .85, .28);
      block(trim, cx, .75, front + .25, .78, .3, .75);
      block(trim, cx, h - .05, front + .25, .82, .35, .77);
      if (!back) {
        block(trim, side * (w * .29), h * .5, front + .025, .46, h * .55, .12);
        part(torus, bronze, side * (w * .31), h * .67, front + .14, .19, .19, .19);
      }
    }
    block(trim, 0, doorH + .58, front + .19, doorW + .8, .32, .54);
    block(bronze, 0, h - .73, front + .07, w * .43, .32, .08);
    for (let j = 0; j < 9; j++) block(trim, (j - 4) * w / 9.5, h + .12, front + .22, .22, .22, .34);
    if (type === 1) {
      part(drum, limestone, 0, h + 1.16, 0, w * .4, 1.4, d * .4);
      part(drum, trim, 0, h + 1.87, 0, w * .44, .2, d * .44);
      part(dome, slate, 0, h + 1.98, 0, w * .43, 2, d * .43);
      urn(0, h + 4.02, 0, .8);
      block(limestone, 0, h + 1.15, d * .405, .18, .9, .15);
      block(limestone, 0, h + 1.3, d * .405, .65, .16, .15);
    } else if (type === 0 || type === 3) {
      part(pediment, trim, 0, h + 1.22, front - .12, w + .5, 1.4, .65);
      part(pediment, slate, 0, h + 1.22, front + .225, w * .75, .86, .04);
      part(torus, bronze, 0, h + 1.13, front + .27, .23, .23, .2);
      if (index % 4 === 0 && !back) angel(0, h + 2.04, 0);
      else for (const side of [-1, 1]) urn(side * (w / 2 - .35), h + .62, 0, .62, body);
    } else {
      block(trim, 0, h + .83, 0, w * .85, .5, d * .85);
      block(trim, 0, h + 1.18, 0, w * .65, .22, d * .65);
      if (type === 4 && !back) angel(0, h + 1.32, 0);
      else { block(body, 0, h + 2.05, 0, .24, 1.5, .25); block(body, 0, h + 2.3, 0, 1, .23, .25); }
    }
  }
  const count = Math.floor(TRACK_LENGTH / 10.8);
  for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
    if (i < 3 || i > count - 4) continue; // Entrance forecourt stays open.
    const t = i / count, near = sampleTrack(t, side * (TRACK_WIDTH / 2 + 7.7));
    mausoleum(near.position.x, near.position.z, near.heading + side * Math.PI / 2, i * 3 + (side > 0 ? 1 : 0));
    if (i % 2 === 0) {
      const rear = sampleTrack((i + .35) / count, side * (TRACK_WIDTH / 2 + 20));
      mausoleum(rear.position.x, rear.position.z, rear.heading + side * Math.PI / 2, i + 7, true);
    }
  }
  for (let row = 0; row < 10; row++) for (let col = 0; col < 9; col++) {
    const x = -70 + col * 18, z = -94 + row * 19;
    if (nearestTrack(x, z).distance < TRACK_WIDTH / 2 + 16) continue;
    mausoleum(x, z, row % 2 ? Math.PI : 0, row * 9 + col, true);
  }
  const lanterns = [];
  // Slender traditional street lamps between the mausoleums.
  for (let i = 0; i < count; i += 3) for (const side of [-1, 1]) {
    const p = sampleTrack((i + .5) / count, side * (TRACK_WIDTH / 2 + 2.65)); begin(p.position.x, p.position.z, p.heading);
    lanterns.push(new THREE.Vector3(p.position.x, 4, p.position.z));
    part(drum, iron, 0, .22, 0, .28, .44, .28); part(column, iron, 0, 1.95, 0, .075, 3.5, .075);
    block(iron, 0, 3.65, 0, .65, .12, .65); block(lampGlass, 0, 4, 0, .42, .64, .42);
    for (const x of [-.26, .26]) for (const z of [-.26, .26]) block(iron, x, 4, z, .045, .72, .045);
    part(cone, iron, 0, 4.53, 0, .53, .44, .53); part(sphere, bronze, 0, 4.8, 0, .08, .13, .08);
  }

  // Urban blocks remain beyond the perimeter, as in the supplied photographs.
  for (let i = 0; i < 38; i++) {
    const a = i / 38 * Math.PI * 2, radius = 300 + i % 3 * 18;
    begin(20 + Math.cos(a) * radius, Math.sin(a) * radius, -a - Math.PI / 2);
    const h = 20 + i % 7 * 4.5, w = 14 + i % 3 * 3;
    block(i % 3 ? limestone : sandstone, 0, h / 2, 0, w, h, 15);
    block(limestone, 0, h + .2, 0, w + .7, .5, 15.7);
    for (let y = 3; y < h - 2; y += 3.2) for (let x = -w / 2 + 2; x < w / 2; x += 3) {
      block(glass, x, y, 7.54, 1.3, 1.7, .1); block(limestone, x, y - .92, 7.8, 1.7, .13, .6);
    }
  }

  const start = sampleTrack(0); begin(start.position.x, start.position.z, start.heading);
  pose.scale(new THREE.Vector3(1, .72, 1));
  const span = TRACK_WIDTH + 3.2, edge = span / 2, outer = edge + 8.5;
  for (const side of [-1, 1]) {
    for (const x of [edge + .6, edge + 2.2, outer]) {
      block(limestone, side * x, .3, 0, 2, .6, 3);
      part(column, limestone, side * x, 5.2, 0, .61, 9.1, .61);
      part(drum, limestone, side * x, .88, 0, .8, .24, .8);
      block(limestone, side * x, 9.65, 0, 1.75, .42, 1.8);
    }
    block(limestone, side * (outer + 4.5), 5.15, 0, 7, 10.3, 3.5);
    for (let y = 1; y < 10; y += 1.2) block(sandstone, side * (outer + 4.5), y, 1.76, 7, .04, .025);
    part(plane, grille, side * (edge + 5.4), 4.7, .1, 5.4, 8.5, 1);
    urn(side * (outer + 4), 11.62, 0, 1.2);
  }
  const portalWidth = (outer + 8) * 2;
  block(limestone, 0, 10.02, 0, portalWidth, .55, 4.15);
  block(limestone, 0, 10.78, 0, portalWidth - .5, .95, 3.65);
  block(limestone, 0, 11.4, 0, portalWidth + .6, .3, 4.4);
  for (let x = -portalWidth / 2 + 1; x < portalWidth / 2; x += 2.1) {
    block(limestone, x, 11.04, 1.94, .38, .5, .25);
    block(sandstone, x + 1, 10.75, 1.84, .75, .65, .06);
    part(torus, bronze, x + 1, 10.75, 1.9, .18, .18, .16);
  }
  block(limestone, 0, 12.18, 0, 29, 1.35, 3);
  block(limestone, 0, 12.95, 0, 30, .18, 3.3);
  urn(-13.6, 13.08, 0, .9); urn(13.6, 13.08, 0, .9);
  const inscription = canvasMap(1536, 192, (c, w, h) => {
    c.fillStyle = '#e6dfca'; c.fillRect(0,0,w,h); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#746653'; c.font = '76px Georgia, serif'; c.fillText('REQUIESCANT IN PACE', w/2, h/2);
  }); textures.add(inscription);
  const lettering = mat(new THREE.MeshStandardMaterial({map:inscription,roughness:.9}));
  part(plane, lettering, 0, 12.18, 1.52, 25, 1.05, 1);
  const raceSign = canvasMap(1024, 128, (c,w,h) => {
    paintRallyLedSign(c,w,h,{title:'RECOLETA',number:'03',
      subtitle:'SALIDA / META  //  CEMENTERIO',accent:'#b2ead1'});
  }); textures.add(raceSign);
  const sign = mat(new THREE.MeshBasicMaterial({map:raceSign,toneMapped:false}));
  block(iron,0,9.48,0,12.5,1.46,4.08);
  for(const face of [-1,1]) {
    block(bronze,0,10.17,face*2.1,12.3,.08,.09);
    block(cyan,0,8.8,face*2.1,11.7,.035,.06);
  }
  for (const face of [-1,1]) part(plane, sign, 0, 9.48, face*2.12, 12, 1.2, 1, 0, face<0?Math.PI:0);
  block(iron,0,8.48,0,3.9,.6,1);
  const lamps = [];
  for (const face of [-1,1]) for(let i=0;i<3;i++) {
    const m=mat(new THREE.MeshBasicMaterial({color:0x27302c,toneMapped:false}));
    const lamp=new THREE.Mesh(sphere,m); lamp.scale.set(.22,.22,.1);
    lamp.position.set((i-1)*1.1,8.48,face*.53).applyMatrix4(pose);
    lamp.rotation.y=start.heading; lamp.userData.index=i;root.add(lamp);lamps.push(lamp);
  }
  for(let row=0;row<3;row++)for(let i=0;i<24;i++) block((i+row)%2?iron:limestone,
    (i-11.5)*TRACK_WIDTH/24,.035,row*.75-.75,TRACK_WIDTH/24-.025,.02,.72);

  // Merge by material inside spatial cells: ornate trim should not cost one draw
  // per primitive type. Indexed geometry retains the original vertex sharing.
  const cells = new Map(), indexed = new Map();
  for (const batch of batches.values()) {
    let source = batch.geometry;
    if (!source.index) {
      if (!indexed.has(source)) indexed.set(source, mergeVertices(source));
      source = indexed.get(source);
    }
    for (const matrix of batch.matrices) {
      const e=matrix.elements, key=Math.floor(e[12]/64)+','+Math.floor(e[14]/64)+'/'+batch.material.uuid;
      if(!cells.has(key))cells.set(key,{material:batch.material,parts:[]});
      const transformed=source.clone().applyMatrix4(matrix);
      // Reflections need their triangle winding repaired when baked into geometry.
      if(matrix.determinant()<0){const index=transformed.index;for(let i=0;i<index.count;i+=3){const a=index.getX(i);index.setX(i,index.getX(i+2));index.setX(i+2,a);}}
      cells.get(key).parts.push(transformed);
    }
  }
  for(const [key,cell] of cells){
    const merged=mergeGeometries(cell.parts,false);cell.parts.forEach(g=>g.dispose());
    if(!merged)throw new Error('Recoleta: incompatible architectural geometry');
    geo(merged);merged.computeBoundingSphere();
    const mesh=new THREE.Mesh(merged,cell.material);mesh.name='Recoleta / arquitectura / '+key;
    mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  indexed.forEach(g=>g.dispose());
  indexed.clear(); cells.clear(); batches.clear();
  return { root, solids: [], lanterns, update(time, racing, countdown=null) {
    for(const lamp of lamps){const waiting=countdown!==null,lit=waiting?lamp.userData.index<4-countdown:racing;
      lamp.material.color.setHex(lit?(waiting?0xff6354:0x82ffc0):0x27302c);}
  }, dispose(){root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());} };
}
