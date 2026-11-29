import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';

export function createSevenLakesStart(parent, maps, canvas) {
  const root = new THREE.Group(), start = sampleTrack(0), solids = [], lamps = [];
  root.name = 'Siete Lagos / largada de piedra y madera'; root.position.copy(start.position); root.rotation.y = start.heading; parent.add(root);
  const half = TRACK_WIDTH / 2 + 1.8, span = half * 2, beamY = 6.9;
  const timber = new THREE.MeshStandardMaterial({ map: maps.timber, bumpMap: maps.timber, bumpScale: .055, color: 0x867052, roughness: .83 });
  const stone = new THREE.MeshStandardMaterial({ map: maps.stone, bumpMap: maps.stone, bumpScale: .09, color: 0xc4c2b4, roughness: .94 });
  const stoneDark = new THREE.MeshStandardMaterial({ map: maps.stone, bumpMap: maps.stone, bumpScale: .075, color: 0x9ca194, roughness: .94 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x344445, metalness: .8, roughness: .41 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc6a966, metalness: .72, roughness: .34 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x102b29, roughness: .55, metalness: .25 });
  const paint = new THREE.MeshStandardMaterial({ color: 0xf5efcf, roughness: .9 });
  const led = new THREE.MeshBasicMaterial({ color: 0xffe5a3, toneMapped: false });
  const box = new THREE.BoxGeometry(1, 1, 1), cylinder = new THREE.CylinderGeometry(1, 1, 1, 8), plane = new THREE.PlaneGeometry(1, 1);
  const boltGeo = new THREE.CylinderGeometry(.065, .065, .055, 6);
  function part(material, x, y, z, w, h, d, solid = false) {
    const o = new THREE.Mesh(box, material); o.position.set(x, y, z); o.scale.set(w, h, d); o.castShadow = o.receiveShadow = true; root.add(o);
    if (solid) { solids.push(o); o.userData.gantryKeep = true; } return o;
  }
  function beam(a, b, w, d = w, material = timber) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), o = part(material, 0, 0, 0, w, from.distanceTo(to), d);
    o.position.copy(from).add(to).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); return o;
  }
  function bolt(x, y, z) { const o = new THREE.Mesh(boltGeo, brass); o.position.set(x, y, z); o.rotation.x = Math.PI / 2; root.add(o); }

  for (const side of [-1, 1]) {
    const x = side * half;
    part(stoneDark, x, .16, 0, 3.6, .32, 3.4, true);
    part(stone, x, 1.15, 0, 2.6, 2, 2.7, true);
    for (let row = 0; row < 5; row++) for (const face of [-1, 1]) for (let col = 0; col < 4; col++) {
      const offset = row % 2 ? .12 : -.08;
      part((row + col) % 3 ? stone : stoneDark, x + (col - 1.5) * .66 + offset, .38 + row * .38, face * 1.39, .62, .34, .15);
    }
    part(stone, x, 2.18, 0, 2.96, .24, 3.05);
    for (const z of [-.78, .78]) {
      part(timber, x, 4.9, z, .62, 5.5, .62, true);
      for (const y of [2.45, 4.1, 7.25]) part(steel, x, y, z, .69, .18, .7);
      for (const y of [2.45, 7.25]) for (const xx of [-.19, .19]) bolt(x + xx, y, z + .375);
      beam([x, 5.6, z], [x - side * 2.8, beamY, z], .34);
      beam([x, 3.2, z], [x + side * 1.25, 2.18, z], .25);
    }
    for (const y of [3.2, 4.7, 6.2]) beam([x, y, -.78], [x, y + 1.1, .78], .17, .2, steel);
    const plaqueMap = canvas(384, 512, (c, w, h) => {
      c.fillStyle = '#132e2a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d0b77d'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28);
      c.textAlign = 'center'; c.fillStyle = '#f2e8ca'; c.font = 'bold 34px Arial'; c.fillText('NEONKART', w / 2, 70);
      c.font = '900 150px Arial'; c.fillText('09', w / 2, 242); c.font = 'bold 28px Arial'; c.fillText('PATAGONIA', w / 2, 300);
      c.fillStyle = '#8bbfbd'; c.font = 'bold 22px Arial'; c.fillText('LARGADA / META', w / 2, 443);
    });
    const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueMap, toneMapped: false });
    for (const face of [-1, 1]) {
      part(steel, x, 4.8, face * 1.04, 1.25, 1.85, .13);
      const plaque = new THREE.Mesh(plane, plaqueMat); plaque.position.set(x, 4.8, face * 1.12); plaque.scale.set(1.1, 1.64, 1); if (face < 0) plaque.rotation.y = Math.PI; root.add(plaque);
      for (const xx of [-.48, .48]) for (const y of [4.1, 5.5]) bolt(x + xx, y, face * 1.15);
      part(led, x, 5.83, face * 1.18, .9, .065, .13);
    }
  }

  for (const z of [-.8, .8]) {
    part(timber, 0, beamY, z, span + 1.5, .7, .55, true);
    beam([-half - .75, beamY + .5, z], [0, beamY + 2.2, z], .28, .36);
    beam([0, beamY + 2.2, z], [half + .75, beamY + .5, z], .28, .36);
    for (let i = -3; i <= 3; i++) {
      const x = i * span / 8, top = beamY + 2.2 - Math.abs(x) / (half + .75) * 1.7;
      beam([x, beamY + .15, z], [x, top, z], .16, .2, steel);
      if (i < 3) beam([x, beamY + .15, z], [x + span / 8, top - .15, z], .12, .16, steel);
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = (i - 10.5) * (span + 2) / 22, y = beamY + 2.3 - Math.abs(x) / (half + 1) * 1.7;
    const roof = part(steel, x, y, 0, (span + 2) / 22 + .05, .12, 3.35); roof.rotation.z = x < 0 ? .102 : -.102;
  }

  const sign = canvas(2048, 320, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#163d36'); bg.addColorStop(1, '#0b2427'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#47716a40'; c.lineWidth = 1.5;
    for (let row = 0; row < 12; row++) { c.beginPath(); for (let x = 0; x <= w; x += 8) { const y = 65 + row * 21 + Math.sin(x * .008 + row * .7) * 30; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    c.strokeStyle = '#d8bd7d'; c.lineWidth = 5; c.strokeRect(14, 14, w - 28, h - 28); c.strokeStyle = '#bcd2bf55'; c.lineWidth = 1; c.strokeRect(24, 24, w - 48, h - 48);
    c.textAlign = 'center'; c.fillStyle = '#a8d1c1'; c.font = 'bold 21px Arial'; c.fillText('NEONKART  /  GRAND PRIX DE LA PATAGONIA', w / 2, 62);
    c.fillStyle = '#fff2d2'; c.font = '900 144px Arial'; c.fillText('SIETE LAGOS', w / 2, 210);
    c.fillStyle = '#c3dacc'; c.font = 'bold 28px Arial'; c.fillText('BARILOCHE   ·   LARGADA / META   ·   3 VUELTAS', w / 2, 269);
    c.font = '900 108px Arial'; c.fillStyle = '#dfc286'; c.fillText('09', 146, 191); c.font = 'bold 23px Arial'; c.fillText('CIRCUITO', 146, 236);
    c.strokeStyle = '#e2d3ab'; c.lineWidth = 4; c.beginPath(); c.moveTo(1830, 76); c.lineTo(1965, 76); c.lineTo(1965, 205); c.lineTo(1897, 252); c.lineTo(1830, 205); c.closePath(); c.stroke();
    c.fillStyle = '#e7dfc6'; c.font = 'bold 24px Arial'; c.fillText('RUTA', 1897, 116); c.font = '900 78px Arial'; c.fillText('40', 1897, 201);
  });
  const display = new THREE.MeshBasicMaterial({ map: sign, toneMapped: false });
  part(steel, 0, beamY + .02, 0, span - .5, 2.64, 1.68, true);
  for (const face of [-1, 1]) {
    const panel = new THREE.Mesh(plane, display); panel.position.set(0, beamY + .02, face * 1.12); panel.scale.set(span - .85, 2.42, 1); if (face < 0) panel.rotation.y = Math.PI; root.add(panel);
    for (const y of [beamY - 1.3, beamY + 1.34]) part(timber, 0, y, face * 1.19, span + .15, .16, .18);
    part(led, 0, beamY - 1.2, face * 1.22, span - 1, .028, .04);
    for (let i = 0; i < 15; i++) for (const y of [beamY - 1.3, beamY + 1.34]) bolt((i - 7) * (span - .5) / 14, y, face * 1.3);
  }
  const lightY = beamY - 1.88;
  part(steel, 0, lightY, 0, 4.5, .85, 1.2); part(timber, 0, lightY + .47, 0, 4.8, .15, 1.4);
  const lensGeo = new THREE.SphereGeometry(.26, 16, 10), bezelGeo = new THREE.TorusGeometry(.32, .055, 6, 20);
  for (const face of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.25, material = new THREE.MeshBasicMaterial({ color: 0x182624, toneMapped: false });
    const lens = new THREE.Mesh(lensGeo, material); lens.position.set(x, lightY, face * .65); lens.scale.z = .4; lens.userData.lightIndex = i; lens.userData.gantryKeep = true;
    root.add(lens); lamps.push(lens); const bezel = new THREE.Mesh(bezelGeo, brass); bezel.position.copy(lens.position); root.add(bezel);
    part(steel, x, lightY + .32, face * .83, .82, .09, .6);
  }
  part(dark, 0, .022, .5, TRACK_WIDTH, .02, 2.5);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 28; i++) if ((row + i) % 2 === 0) part(paint, (i - 13.5) * TRACK_WIDTH / 28, .038, -.3 + row * .78, TRACK_WIDTH / 28 - .025, .012, .75);
  for (const z of [-.76, 1.7]) part(paint, 0, .04, z, TRACK_WIDTH, .012, .085);
  for (let row = 0; row < 3; row++) for (const lane of [-7, 0, 7]) {
    const z = 5.5 + row * 5.5; part(paint, lane, .025, z, 3.7, .012, .1);
    for (const edge of [-1, 1]) part(paint, lane + edge * 1.8, .025, z + .65, .1, .012, 1.35);
  }
  const wash = new THREE.PointLight(0xffe1a5, 18, 18, 2); wash.position.set(0, 5.3, 0); root.add(wash);

  // Batch repeated masonry, planks and fasteners, retaining collision meshes.
  const batches = new Map(); root.updateMatrixWorld(true); const inverse = root.matrixWorld.clone().invert();
  root.traverse(o => { if (!o.isMesh || o.userData.gantryKeep) return; const key = o.geometry.uuid + '/' + o.material.uuid; if (!batches.has(key)) batches.set(key, []); batches.get(key).push(o); });
  for (const meshes of batches.values()) {
    if (meshes.length < 3) continue; const batch = new THREE.InstancedMesh(meshes[0].geometry, meshes[0].material, meshes.length); batch.castShadow = batch.receiveShadow = true; batch.name = 'Largada / piezas agrupadas';
    meshes.forEach((o, i) => { batch.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld)); o.removeFromParent(); }); batch.computeBoundingSphere(); root.add(batch);
  }
  // Unused helper geometry is not attached to the scene.
  cylinder.dispose();
  return { root, solids, lamps, update(time, racing, countdown = null) {
    for (const lens of lamps) { const lit = countdown !== null ? lens.userData.lightIndex < 4 - countdown : racing;
      lens.material.color.setHex(lit ? countdown !== null ? 0xff6145 : 0x8affb9 : 0x182624); lens.userData.lit = lit; }
  } };
}
