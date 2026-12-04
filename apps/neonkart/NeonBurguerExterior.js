import * as THREE from 'three';

import { citySurface, cityGlowTexture } from '../../src/game/buenosAiresArt.js';
import { createBrandCanvas, createMenuBoardCanvas } from './NeonBurguerArt.js';
import { exteriorBrickMaps, exteriorWindowMap, exteriorSurfaceGeometry } from './NeonBurguerExteriorArt.js';
import { NEONBURGUER_LOT } from './neonBurguerAccess.js';
import { createNeonBurguerLogoMaterial } from './NeonBurguerLogo.js';
export { NEONBURGUER_LOT } from './neonBurguerAccess.js';

function canvasTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; return texture;
}
function brandTexture(title, subtitle = '') { return canvasTexture(createBrandCanvas(title, subtitle)); }

export function createNeonBurguerExterior(parent) {
  const root = new THREE.Group(); root.name = 'NeonKart / NeonBurguer exterior'; parent.add(root);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const blocks = [];
  const windowMap = exteriorWindowMap();
  const mats = {
    wall: new THREE.MeshStandardMaterial({ color: 0x505d65, ...citySurface("stone"), bumpScale: .022, roughness: .8, metalness: .12 }),
    brick: new THREE.MeshStandardMaterial({ ...exteriorBrickMaps(), roughness: .89 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0b1322, roughness: .55, metalness: .35 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x71808b, roughness: .35, metalness: .72 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xc6c4b5, ...citySurface("paving"), bumpScale: .025, roughness: .88 }),
    lane: new THREE.MeshStandardMaterial({ color: 0xa3afb8, ...citySurface("asphalt"), bumpScale: .027, roughness: .9 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xffffff, map: windowMap, emissiveMap: windowMap, emissive: 0xffffff, emissiveIntensity: .38, roughness: .2, metalness: .18 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffbd1f, emissive: 0xff9b00, emissiveIntensity: 1.25, roughness: .27, metalness: .38 }),
    pink: new THREE.MeshBasicMaterial({ color: 0xff64bb, toneMapped: false }),
    green: new THREE.MeshBasicMaterial({ color: 0x46ef73, toneMapped: false }),
    amber: new THREE.MeshBasicMaterial({ color: 0xffd87a, toneMapped: false }),
    paint: new THREE.MeshBasicMaterial({ color: 0xd8dfdb }),
  };
  mats.logo = createNeonBurguerLogoMaterial();
  mats.wood = new THREE.MeshStandardMaterial({color: 0x80583d, roughness: .66});
  mats.leaf = new THREE.MeshStandardMaterial({color: 0x48664d, roughness: .92});
  for (const kind of ['wall', 'brick', 'stone', 'lane']) mats[kind].userData.worldMap = true;
  function block(mat, x, y, z, w, h, d, shadow = false) {
    const mesh = new THREE.Mesh(mat.userData.worldMap ? exteriorSurfaceGeometry(w, h, d, mat === mats.lane ? .25 : .5) : cube, mat);
    mesh.position.set(x, y, z); if (!mat.userData.worldMap) mesh.scale.set(w, h, d);
    mesh.castShadow = shadow; mesh.receiveShadow = true; root.add(mesh); blocks.push(mesh);
    return mesh;
  }
  function panel(texture, x, y, z, w, h, side = -1) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.DoubleSide }));
    mesh.position.set(x, y, z); mesh.rotation.y = side * Math.PI / 2; root.add(mesh);
    return mesh;
  }

  function logoPanel(x, y, z, w, h, side = -1) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.logo);
    mesh.name = 'NeonBurguer / golden arches logo';
    mesh.position.set(x, y, z);
    mesh.rotation.y = side * Math.PI / 2;
    root.add(mesh);
    return mesh;
  }

  // Two flush approaches join the racing ribbon; columns stay off the driving surface.
  block(mats.stone, 62.5, -.015, 99, 37, .035, 40);
  for (const z of [NEONBURGUER_LOT.entryZ, NEONBURGUER_LOT.exitZ]) {
    block(mats.lane, 54.5, .012, z, 53, .04, NEONBURGUER_LOT.laneHalfWidth * 2);
    block(mats.amber, 45.7, .045, z, 1.15, .025, .11);
    block(mats.amber, 49.3, .045, z, 1.15, .025, .11);
  }
  block(mats.lane, 77, .014, 99, 14, .042, 44.4);
  for (const x of [69.6, 84.25]) block(mats.stone, x, .12, 99, .22, .22, 25.5);


  // Low, broad building, recessed glass shopfront and illuminated canopy.
  const shell = block(mats.brick, 58.4, 4.05, 99, 20.8, 8.1, 23.5, true);
  shell.name = 'NeonBurguer / building collision';
  block(mats.black, 58.4, 8.25, 99, 22.2, .45, 24.9, true);
  block(mats.steel, 58.4, 8.52, 99, 22.5, .11, 25.2);
  block(mats.wall, 58.4, 1.16, 99, 21.2, 2.3, 23.9);
  for (const z of [88.2, 109.8]) block(mats.stone, 47.83, 4.05, z, .45, 8.1, .55);
  for (let z = 89.7; z <= 108.5; z += 3.15) {
    if (z > 97.5 && z < 101.5) continue;
    block(mats.black, 47.81, 2.32, z, .15, 3.55, 2.75);
    block(mats.glass, 47.72, 2.32, z, .07, 3.23, 2.45);
    block(mats.steel, 47.65, 2.32, z, .09, .065, 2.45);
    block(mats.steel, 47.64, .72, z, .13, .1, 2.55);
    block(mats.steel, 47.64, 3.92, z, .13, .11, 2.55);
  }
  block(mats.black, 47.7, 2.06, 99, .2, 3.7, 3.6);
  block(mats.glass, 47.58, 2.06, 99, .06, 3.28, 3.05);
  block(mats.steel, 47.54, 2.06, 99, .12, 3.35, .09);
  block(mats.gold, 47.46, 1.92, 97.8, .12, .58, .12);
  block(mats.stone, 46.85, .14, 99, 1.45, .24, 4.25);
  block(mats.black, 46.8, 4.37, 99, 3.6, .32, 24.3, true);
  block(mats.gold, 45.09, 4.22, 99, .12, .12, 23.9);
  for (const z of [88, 110]) block(mats.pink, 47.78, 5.2, z, .07, 1.1, .07);

  // The original golden-arches artwork sits on a dark fascia, at its native ratio.
  block(mats.black, 47.85, 6.18, 99, .13, 3.8, 11.6);
  block(mats.gold, 47.72, 8.06, 99, .035, .04, 11.55);
  block(mats.gold, 47.72, 4.3, 99, .035, .04, 11.55);
  logoPanel(47.73, 6.2, 99, 10.8, 3.68);
  for (const z of [93.24, 104.76]) {
    block(mats.gold, 47.72, 6.18, z, .035, 2.55, .055);
    block(mats.green, 47.72, 4.99, z, .037, .045, 1.1);
  }

  // Twin roof arches read as the shop landmark from both race directions.
  for (const center of [95.65, 102.35]) {
    const points = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      points.push(new THREE.Vector3(48.05, 8.65 + 4.65 * Math.sin(Math.PI * t), center - 3.15 + 6.3 * t));
    }
    const arch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, .37, 7, false), mats.gold);
    arch.castShadow = true; root.add(arch);
  }
  block(mats.black, 48.15, 8.6, 99, .5, 1.7, .65);

  // Drive-through window and menu are on the back side of the parcel.
  block(mats.black, 68.87, 2.55, 103.3, .19, 3.22, 5.45);
  block(mats.glass, 69.02, 2.55, 103.3, .07, 2.8, 5.1);
  block(mats.steel, 69.1, 2.55, 103.3, .11, .09, 5.1);
  block(mats.gold, 69.16, 4.34, 103.3, .1, .16, 5.7);
  const drive = brandTexture('AUTO NEON', 'MEJORAS SIN BAJAR DEL AUTO');
  panel(drive, 69.15, 3.22, 92.5, 7.4, 1.85, 1);
  block(mats.black, 69.03, 3.22, 92.5, .16, 2, 7.7);

  // Service-side canopy, order station and fascia make the rear lane readable.
  block(mats.black, 76.5, 5.2, 103.3, 15.4, .32, 8.2, true);
  block(mats.gold, 84.17, 5.02, 103.3, .1, .1, 8);
  block(mats.steel, 69.11, 2.55, 100.7, .11, 3.15, .12);
  block(mats.steel, 69.11, 2.55, 105.9, .11, 3.15, .12);
  block(mats.green, 69.1, 7.64, 99, .09, .095, 22.9);
  for (const z of [88.3, 109.7]) block(mats.steel, 69.04, 4.05, z, .18, 8.1, .5);
  block(mats.black, 84.45, 1.93, 90.5, .38, 3.86, .38, true);
  block(mats.gold, 84.45, 3.88, 90.5, .65, .15, 4.3);
  block(mats.black, 84.42, 2.7, 90.5, .24, 2.15, 4.3);
  const order = brandTexture('PEDIDOS', 'AUTO NEON');
  panel(order, 84.26, 2.7, 90.5, 4.05, 1.6);
  for (const z of [99.3, 107.3]) {
    block(mats.steel, 84.45, 2.55, z, .23, 5.1, .23, true);
    block(mats.green, 84.45, 1.05, z, .25, .8, .25);
  }

  // The pylon stands beside the entrance, never in the vehicle lane.
  block(mats.black, 46.7, 3.35, 74.8, .35, 6.7, .35, true);
  block(mats.gold, 46.7, 6.68, 74.8, 2.3, .17, 2.3);
  block(mats.black, 46.7, 5.08, 74.8, .38, 2.7, 3.8);
  logoPanel(46.46, 5.1, 74.8, 2.85, .97);

  // A few roof vents and fascia fins provide detail without loading more assets.
  for (const z of [91.5, 97.5, 103.5, 109.5]) {
    block(mats.black, 64.3, 9.05, z, 3.2, 1.05, 1.65);
    block(mats.steel, 64.3, 9.65, z, 3.5, .13, 1.9);
  }
  for (let z = 88.5; z <= 109.5; z += 2.1)
    block(mats.gold, 47.63, 8.07, z, .06, .06, 1.07);

  // Ribbed cladding, masonry reveals, window sills and roof equipment.
  for (const z of [87.18, 110.82]) {
    block(mats.wall, 58.6, 4.7, z, 20.3, 6.2, .1);
    for (let x = 49; x < 68; x += .48) block(mats.wood, x, 4.7, z, .15, 5.8, .16);
    for (const x of [49.2, 66.8]) {
      block(mats.black, x, 6.5, z, .4, .65, .22);
      block(mats.amber, x, 6.21, z, .3, .06, .27);
    }
  }
  for (const z of [89.7, 92.85, 96, 102.3, 105.45, 108.6]) {
    block(mats.black, 47.55, 2.32, z - 1.29, .16, 3.5, .09);
    block(mats.black, 47.55, 2.32, z + 1.29, .16, 3.5, .09);
    block(mats.stone, 47.42, .64, z, .5, .16, 2.72);
    block(mats.amber, 47.4, 3.98, z, .13, .05, 2.65);
  }
  for (let z = 87.7; z < 110.4; z += .42) block(mats.wood, 46.9, 4.18, z, 3.1, .075, .11);
  for (const z of [90.5, 107.5]) {
    block(mats.wall, 45.7, .38, z, 1.1, .7, 2.1);
    block(mats.black, 45.7, .76, z, 1.15, .1, 2.15);
    block(mats.leaf, 45.7, .98, z, .88, .4, 1.85);
  }
  for (const z of [91.5, 97.5, 103.5, 109.5]) for (let x = 62.9; x < 65.8; x += .25)
    block(mats.steel, x, 9.06, z - .84, .055, .68, .05);

  // Product screens at pedestrian eye height and at the vehicle order station.
  for (let i = 0; i < 3; i++) {
    const menu = canvasTexture(createMenuBoardCanvas(i));
    block(mats.black, 47.38, 2.32, 91.2 + i * 3.1, .23, 1.85, 2.8);
    panel(menu, 47.24, 2.32, 91.2 + i * 3.1, 2.65, 1.66);
    block(mats.black, 84.4, 2.85, 88.4 + i * 2.7, .28, 1.75, 2.6);
    panel(menu, 84.23, 2.85, 88.4 + i * 2.7, 2.5, 1.56);
  }
  panel(brandTexture('PEDIDO LISTO', 'E ENTRAR / B COMPRA RAPIDA'), 69.18, 4.42, 103.3, 5.4, 1.15, 1);

  // A generous covered entrance. All columns sit outside the drivable corridor.
  block(mats.black, 50.7, 5.35, NEONBURGUER_LOT.entryZ, 11, .4, 10.8, true);
  block(mats.steel, 50.7, 5.6, NEONBURGUER_LOT.entryZ, 11.2, .1, 11);
  for (const z of [NEONBURGUER_LOT.entryZ - 5.4, NEONBURGUER_LOT.entryZ + 5.4]) {
    block(mats.steel, 45.5, 2.6, z, .25, 5.2, .25, true);
    block(mats.gold, 45.5, 4.3, z, .28, .8, .28);
    block(mats.gold, 50.7, 5.12, z, 10.7, .085, .075);
  }
  panel(brandTexture('AUTO NEON', 'ENTRADA CON TU AUTO'), 45.12, 5.55, NEONBURGUER_LOT.entryZ, 9.4, 1.6);
  for (const x of [48, 52, 55]) block(mats.amber, x, 5.12, NEONBURGUER_LOT.entryZ, .2, .05, 8.8);

  // Paint arrows and embedded LED studs lead around the building to the stop box.
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-.45, -1.6); arrowShape.lineTo(.45, -1.6); arrowShape.lineTo(.45, .15);
  arrowShape.lineTo(1.1, .15); arrowShape.lineTo(0, 1.55); arrowShape.lineTo(-1.1, .15); arrowShape.lineTo(-.45, .15); arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const arrow = (x, z, heading) => {
    const group = new THREE.Group(), mesh = new THREE.Mesh(arrowGeo, mats.paint);
    mesh.rotation.x = -Math.PI / 2; group.position.set(x, .059, z); group.rotation.y = heading; group.add(mesh); root.add(group);
  };
  for (const x of [37, 44, 54, 65]) { arrow(x, NEONBURGUER_LOT.entryZ, -Math.PI / 2); arrow(x, NEONBURGUER_LOT.exitZ, Math.PI / 2); }
  for (const z of [88.5, 95, 110]) arrow(75, z, Math.PI);
  for (let x = 35; x < 70; x += 3) for (const z of [NEONBURGUER_LOT.entryZ - 4.55, NEONBURGUER_LOT.entryZ + 4.55, NEONBURGUER_LOT.exitZ - 4.55, NEONBURGUER_LOT.exitZ + 4.55]) {
    block(mats.paint, x, .05, z, 1.7, .015, .12);
    if (x > 44) block(mats.amber, x, .064, z, .25, .025, .13);
  }
  for (const x of [71.05, 82.95]) {
    block(mats.gold, x, .058, 103.3, .14, .022, 6.6);
    for (let z = 88; z < 111; z += 2.5) block(mats.green, x, .057, z, .12, .02, .28);
  }
  for (const z of [100, 106.6]) block(mats.paint, 75.5, .06, z, 8.9, .02, .25);
  const stop = panel(brandTexture('PARADA', 'E LOCAL / B RAPIDO'), 75.5, .073, 103.3, 5.5, 2.1);
  stop.rotation.set(-Math.PI / 2, 0, 0); stop.rotateZ(Math.PI);
  // A separate, open exit gate faces the driver returning from the window.
  const exitZ = NEONBURGUER_LOT.exitZ;
  block(mats.black, 48.2, 5.15, exitZ, .75, .34, 10.8, true);
  block(mats.green, 47.79, 4.96, exitZ, .08, .08, 10.4);
  for (const z of [exitZ-5.4, exitZ+5.4]) {
    block(mats.steel, 48.2, 2.5, z, .25, 5, .25, true);
    block(mats.green, 48.2, 1.15, z, .27, .9, .27);
  }
  panel(brandTexture('SALIDA', '9 DE JULIO / SEGUI LAS FLECHAS'), 48.63, 5.45, exitZ, 9.5, 1.65, 1);
  panel(brandTexture('AUTO NEON', 'SALIDA DE VEHICULOS'), 47.78, 5.45, exitZ, 9.5, 1.65);
  panel(brandTexture('SALIDA  >', 'DOBLA A LA DERECHA'), 84.3, 3.1, exitZ, 6.8, 1.6);
  for (const z of [exitZ-3.5,exitZ+3.5]) block(mats.black, 84.45, 1.5, z, .16, 3, .16);
  for (let x=37; x<71; x+=2) for(const z of [exitZ-4.55,exitZ+4.55])
    block(mats.green,x,.062,z,.48,.023,.12);


  const poolMaterial = new THREE.MeshBasicMaterial({map:cityGlowTexture(),color:0xffd394,transparent:true,opacity:.2,depthWrite:false,blending:THREE.AdditiveBlending});
  for (const [x, z, w, d] of [[46.1,99,3.5,21],[50.7,NEONBURGUER_LOT.entryZ,10,9],[77,103.3,13,7]]) {
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w,d),poolMaterial);
    pool.rotation.x=-Math.PI/2;pool.position.set(x,.077,z);root.add(pool);
  }

  // Repeated trim, glazing frames and lane marks share geometry and draw calls.
  const batches = new Map();
  for (const piece of blocks) {
    if (piece === shell || piece.geometry !== cube) continue;
    piece.updateMatrix();
    if (!batches.has(piece.material)) batches.set(piece.material, []);
    batches.get(piece.material).push(piece);
  }
  for (const [material, pieces] of batches) {
    const instances = new THREE.InstancedMesh(cube, material, pieces.length);
    instances.name = `NeonBurguer / ${material.name || 'detail'}`;
    pieces.forEach((piece, index) => { instances.setMatrixAt(index, piece.matrix); piece.removeFromParent(); });
    instances.instanceMatrix.needsUpdate = true; instances.receiveShadow = true; instances.castShadow = pieces.some(piece => piece.castShadow);
    instances.computeBoundingSphere(); root.add(instances);
  }
  root.userData.neonBurguerEntrance = new THREE.Vector3(46.7, 0, 99);
  root.userData.neonBurguerDriveThrough = new THREE.Vector3(75, 0, 103.3);
  return { root, solids: [shell] };
}
