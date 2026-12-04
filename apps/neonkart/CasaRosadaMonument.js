import * as THREE from 'three';

export function createCasaRosadaMonument({ root, geo, mat, textures, box, pillar, surfaces, mobile = false }) {
  const monument = new THREE.Group(); monument.name = 'Plaza de Mayo / monumento central'; root.add(monument);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d'); c.fillStyle = '#e2e0d6'; c.fillRect(0, 0, 512, 512);
  let seed = 1811;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 18000; i++) {
    c.fillStyle = i % 2 ? '#766e5d12' : '#ffffff26'; c.fillRect(random() * 512, random() * 512, 1 + random() * 3, 1 + random() * 3);
  }
  for (let i = 0; i < 32; i++) {
    const x = random() * 512, y = random() * 512;
    c.strokeStyle = '#82796b13'; c.lineWidth = .4;
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 15, y + 50, x - 20, y + 100, x + 10, y + 155); c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; textures.add(map);
  const marble = mat(new THREE.MeshStandardMaterial({ name: 'Monumento / piedra patinada', map, color: 0xf0eee3, roughness: .86 }));
  marble.userData.tileSize = 3;
  const recess = mat(new THREE.MeshStandardMaterial({ color: 0xc2bcaa, roughness: .94 }));
  const bronze = mat(new THREE.MeshStandardMaterial({ color: 0x685d3f, metalness: .65, roughness: .65 }));
  const iron = mat(new THREE.MeshStandardMaterial({ color: 0x273333, metalness: .62, roughness: .54 }));
  const sphere = geo(new THREE.SphereGeometry(1, mobile ? 10 : 20, mobile ? 6 : 14));
  const cylinder = geo(new THREE.CylinderGeometry(1, 1, 1, mobile ? 8 : 14));
  function object(g, m, x, y, z, sx = 1, sy = 1, sz = 1) {
    const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
    mesh.castShadow = mesh.receiveShadow = true; monument.add(mesh); return mesh;
  }
  function limb(from, to, radius, material = marble) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a);
    const mesh = object(cylinder, material, ...a.clone().add(b).multiplyScalar(.5).toArray(), radius, d.length(), radius);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return mesh;
  }
  const z = -8;
  for (const [y, height, width] of [[.14,.28,14.4],[.42,.28,12.8],[.7,.28,11.4],[1,.32,9.9]]) {
    box(surfaces.stone, 0, y, z, width, height, width);
  }
  box(marble, 0, 1.4, z, 7.4, .5, 7.4);
  box(recess, 0, 1.76, z, 6.5, .22, 6.5);
  box(marble, 0, 3.55, z, 5.8, 3.4, 5.8);
  for (const [y, width, height] of [[5.27,6.1,.26],[5.58,6.8,.36],[5.88,6.4,.22],[6.12,5.3,.25]]) {
    box(marble, 0, y, z, width, height, width);
  }
  const shaft = geo(new THREE.CylinderGeometry(.77, 1.9, 12.6, 4, 8));
  const uv = shaft.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4.2);
  object(shaft, marble, 0, 12.55, z).rotation.y = Math.PI / 4;
  box(marble, 0, 19, z, 1.85, .35, 1.85);
  box(marble, 0, 19.27, z, 2.15, .2, 2.15);
  box(marble, 0, 19.5, z, 1.65, .26, 1.65);

  // Inset inscriptions and a raised laurel relief on each face of the plinth.
  const plaqueCanvas = document.createElement('canvas'); plaqueCanvas.width = 512; plaqueCanvas.height = 256;
  const p = plaqueCanvas.getContext('2d'); p.fillStyle = '#6d6654'; p.fillRect(0, 0, 512, 256);
  p.strokeStyle = '#cfc5a4'; p.lineWidth = 3; p.strokeRect(14, 14, 484, 228);
  p.fillStyle = '#e1d6b8'; p.textAlign = 'center'; p.font = '32px Georgia'; p.fillText('25 DE MAYO', 256, 100);
  p.font = '44px Georgia'; p.fillText('1811', 256, 165);
  const plaqueMap = new THREE.CanvasTexture(plaqueCanvas); plaqueMap.colorSpace = THREE.SRGBColorSpace; textures.add(plaqueMap);
  const plaque = mat(new THREE.MeshStandardMaterial({ map: plaqueMap, roughness: .73, metalness: .28 }));
  const panelGeo = geo(new THREE.PlaneGeometry(3.25, 1.62));
  const reliefGeo = geo(new THREE.SphereGeometry(1, mobile ? 6 : 10, mobile ? 4 : 6));
  for (let side = 0; side < 4; side++) {
    const angle = side * Math.PI / 2, nx = Math.sin(angle), nz = Math.cos(angle);
    box(recess, nx * 2.92, 3.45, z + nz * 2.92, 4.1, 2.65, .08, angle);
    const panel = object(panelGeo, plaque, nx * 2.98, 3.5, z + nz * 2.98); panel.rotation.y = angle;
    for (let i = 0; i < 12; i++) for (const sign of [-1, 1]) {
      const a = -.95 + i / 11 * 1.9;
      const x = sign * (.4 + Math.cos(a) * .64), y = 7.3 + Math.sin(a) * .85;
      const depth = (1.9 - (y - 6.25) / 12.6 * 1.13) * Math.SQRT1_2 + .035;
      const leaf = object(reliefGeo, marble, nx * depth + x * Math.cos(angle), y, z + nz * depth - x * Math.sin(angle), .12, .28, .065);
      leaf.rotation.set(0, angle, sign * .65);
    }
  }

  // A draped allegorical figure gives the landmark a readable human silhouette.
  const statueY = 19.65;
  const profile = [[.63,0],[.69,.12],[.58,.5],[.51,1],[.41,1.55],[.34,1.95],[.48,2.2],[.32,2.5],[.2,2.56]];
  const robe = geo(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)), mobile ? 24 : 40));
  const positions = robe.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), rz = positions.getZ(i), a = Math.atan2(rz,x);
    const fold = 1 + Math.sin(a*11+y*.35)*(.075 + (2.6-y)*.018);
    positions.setXYZ(i,x*fold,y,rz*fold);
  }
  robe.computeVertexNormals(); object(robe,marble,0,statueY,z);
  object(sphere,marble,0,statueY+2.62,z,.14,.25,.15);
  object(sphere,marble,0,statueY+2.98,z+.015,.25,.34,.26);
  object(sphere,marble,0,statueY+2.97,z+.267,.07,.09,.095); // nose, carved in the same stone
  const bonnet = object(sphere,marble,-.015,statueY+3.23,z-.015,.3,.18,.29); bonnet.rotation.z=-.18;
  object(sphere,marble,.15,statueY+3.33,z+.02,.22,.13,.18).rotation.z=-.55;
  limb([-.38,statueY+2.25,z],[-.83,statueY+2.72,z+.05],.13);
  limb([-.83,statueY+2.72,z+.05],[-.94,statueY+3.24,z+.1],.1);
  object(sphere,marble,-.94,statueY+3.24,z+.1,.12,.14,.12);
  limb([-.97,statueY+.25,z+.1],[-.97,statueY+4,z+.1],.045,bronze);
  object(sphere,bronze,-.97,statueY+4.07,z+.1,.08,.14,.08);
  limb([.4,statueY+2.25,z],[.7,statueY+1.78,z+.13],.13);
  limb([.7,statueY+1.78,z+.13],[.62,statueY+1.37,z+.35],.1);
  object(sphere,marble,.62,statueY+1.35,z+.35,.12,.15,.12);
  object(sphere,marble,.65,statueY+.85,z+.39,.42,.64,.14).rotation.z=-.1;
  object(sphere,recess,.65,statueY+.85,z+.515,.33,.52,.045).rotation.z=-.1;
  for (let i=0;i<6;i++) {
    const points = [new THREE.Vector3(-.34,statueY+2.27-i*.08,z+.28),
      new THREE.Vector3(.12,statueY+1.9-i*.1,z+.38),new THREE.Vector3(.38,statueY+1.65-i*.14,z+.25)];
    object(geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),10,.026,5,false)),marble,0,0,0);
  }
  object(sphere,marble,-.27,statueY+.06,z+.45,.2,.12,.36);
  object(sphere,marble,.27,statueY+.06,z+.42,.2,.12,.36);

  // Low perimeter ironwork keeps the monument visually anchored in its plaza.
  for (const side of [-1,1]) for (let i=-5;i<=5;i++) {
    for (const [x,pz] of [[i*1.8,z+side*9],[side*9,z+i*1.8]]) {
      pillar(iron,x,.94,pz,.065,1.8);
      object(sphere,bronze,x,1.9,pz,.095,.15,.095);
    }
  }
  for (const side of [-1,1]) for (const y of [.45,1.6]) {
    box(iron,0,y,z+side*9,18,.08,.085); box(iron,side*9,y,z,.085,.08,18);
  }
  // Batch the repeated carved leaves, finials and body parts after their final poses.
  const batches = new Map();
  for (const mesh of [...monument.children]) {
    if (!mesh.isMesh) continue;
    const key = mesh.geometry.uuid + '/' + mesh.material.uuid;
    if (!batches.has(key)) batches.set(key, {geometry:mesh.geometry,material:mesh.material,matrices:[]});
    mesh.updateMatrix(); batches.get(key).matrices.push(mesh.matrix.clone()); mesh.removeFromParent();
  }
  for (const {geometry,material,matrices} of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix)); mesh.instanceMatrix.needsUpdate=true;
    mesh.castShadow=mesh.receiveShadow=true; mesh.name='Monumento / escultura y relieves'; monument.add(mesh);
  }
  const collider = new THREE.Mesh(geo(new THREE.BoxGeometry(6,19,6)),marble);
  collider.position.set(0,9.5,z); collider.visible=false; monument.add(collider);
  return { root:monument, solids:[collider] };
}
