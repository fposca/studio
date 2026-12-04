import * as THREE from "three";
import { citySurface, cityGlowTexture } from "../../src/game/buenosAiresArt.js";
import { TRACK_EXTENSIONS, CITY_EXTENSION_ROAD_WIDTH } from "./track.js";
import { createNeonBurguerExterior } from "./NeonBurguerExterior.js";
import { NEONBURGUER_LOT } from "./neonBurguerAccess.js";

// Extra blocks belong only to NeonKart. The original city remains untouched.
export function createCityExtensions(parent) {
  const root = new THREE.Group(); root.name = "NeonKart / ampliacion de la avenida"; parent.add(root);
  const solid = [], lampPositions = [], buildings = [];
  const roadWidth = CITY_EXTENSION_ROAD_WIDTH, roadHalf = roadWidth / 2;
  const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1);
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x8d9aaa, ...citySurface("asphalt", roadWidth / 61 * 26, 100 / 158 * 26), roughness: .98, metalness: .12 });
  const paving = new THREE.MeshStandardMaterial({ color: 0xc8c9c8, ...citySurface("paving", 26, 100 / 6), roughness: .94 });
  const facade = new THREE.MeshStandardMaterial({ color: 0x344254, ...citySurface("stone", 3, 6), roughness: .78, metalness: .12 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x172739, metalness: .65, roughness: .42 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x85919f, metalness: .5, roughness: .43 });
  const paint = new THREE.MeshStandardMaterial({ color: 0xc5c7bf, roughness: .8 });
  const warm = new THREE.MeshBasicMaterial({ color: 0xffce8b });
  const glow = cityGlowTexture();
  const pool = new THREE.MeshBasicMaterial({ map: glow, color: 0xf3c08c, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.SpriteMaterial({ map: glow, color: 0xffd9a1, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false });
  const part = (mat, x, y, z, w, h, d, obstacle = false) => {
    const mesh = new THREE.Mesh(box, mat); mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
    mesh.castShadow = h > 1; mesh.receiveShadow = true; root.add(mesh);
    if (obstacle) solid.push(mesh); return mesh;
  };
  function ground(mat, x, z, w, d, y) {
    const mesh = new THREE.Mesh(plane, mat); mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z); mesh.scale.set(w, d, 1); mesh.receiveShadow = true; root.add(mesh);
  }
  function building(x, z, width, depth, height, seed) {
    const body = part(facade, x, height / 2, z, width, height, depth, true);
    body.name = "NeonKart / edificio sector extendido";
    const styles = ['classic', 'modern', 'classic', 'future'];
    buildings.push({body, x, z, hx:width/2, hz:depth/2, height, style:styles[((seed%4)+4)%4], extended:true});
  }

  // A recessed city base supports the outer blocks beyond the avenue slab.
  ground(paving, 0, 0, 620, 620, -.085);

  for (const section of TRACK_EXTENSIONS) {
    const end = Math.sign(section.z);
    ground(paving, 0, section.z, 156, section.depth, -.055);
    ground(asphalt, 0, section.z, roadWidth, section.depth, -.025);
    for (const side of [-1, 1]) {
      if (side === 1 && end === 1) {
        const { entryZ, exitZ, laneHalfWidth: half } = NEONBURGUER_LOT;
        for (const [from, to] of [[79, entryZ - half], [entryZ + half, exitZ - half], [exitZ + half, 179]])
          if (to > from) part(trim, roadHalf + .1, .04, (from + to) / 2, .2, .18, to - from);
      } else part(trim, side * (roadHalf + .1), .04, section.z, .2, .18, section.depth);
      for (let i = 0; i < 3; i++) {
        if (side === 1 && end === 1 && i === 0) continue; // NeonBurguer occupies this parcel.
        const shopExitClearance = side === 1 && end === 1 && i === 1 ? 7 : 0;
        building(side * 56, end * (99 + i * 29 + shopExitClearance), 18, 23, 24 + (i * 11 + (side + 1) * 4) % 22, i + side + end * 9);
        building(side * 76, end * (99 + i * 29 + shopExitClearance), 14, 22, 32 + i * 7, i + 21);
      }
      for (let z = 88; z <= 172; z += 28) {
        const x = side * (roadHalf + 1.3), pz = side === 1 && end === 1 && z === 116 ? 124 : end * z;
        part(dark, x, 3.8, pz, .18, 7.6, .18);
        part(dark, x - side * 1.3, 7.55, pz, 2.8, .14, .15);
        part(warm, x - side * 2.6, 7.48, pz, .7, .08, .38);
        const sprite = new THREE.Sprite(halo); sprite.position.set(x - side * 2.6, 7.35, pz); sprite.scale.set(1.9, 1.9, 1); root.add(sprite);
        ground(pool, x - side * 4, pz, 16, 20, .003);
        lampPositions.push(new THREE.Vector3(x - side * 2.6, 6.8, pz));
      }
    }
    // Crosswalks cover the join with the original avenue and mark the new blocks.
    for (let x = -28; x <= 28; x += 3) ground(paint, x, end * 80, 1.4, 3.2, -.004);
    for (const x of [-36, 36]) building(x, end * 192, 26, 22, 32, 31);
  }
  const neonBurguer = createNeonBurguerExterior(root);
  const lights = [0, 1].map(() => { const light = new THREE.PointLight(0xffc38b, 80, 24, 2); root.add(light); return light; });
  return { root, buildings, solids: [...solid, ...neonBurguer.solids], neonBurguer, update(position) {
    const sorted = lampPositions.map(p => ({ p, distance: p.distanceToSquared(position) })).sort((a, b) => a.distance - b.distance);
    lights.forEach((light, i) => { light.position.copy(sorted[i].p); light.intensity = sorted[i].distance < 900 ? 80 : 0; });
  } };
}
