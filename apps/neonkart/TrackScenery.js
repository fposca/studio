import * as THREE from "three";
import { sampleTrack, TRACK_LENGTH } from "./track.js";
import { createStartGantry } from "./StartGantry.js";
import { createCityExtensions } from "./CityExtensions.js";
import { createRaceSigns } from "./RaceSigns.js";
import { createTrackCurbs } from "./TrackCurbs.js";
import { createKartBALandmark } from "./KartBALandmark.js";
import { createJacarandas } from "./Jacarandas.js";

export function createTrackScenery(scene, { tutorial = false } = {}) {
  const root = new THREE.Group(); root.name = "NeonKart / circuito 9 de Julio"; scene.add(root);
  const cyan = new THREE.MeshStandardMaterial({ color: 0x5fe8ef, emissive: 0x0bc0d9, emissiveIntensity: 1.1, metalness: .55, roughness: .25 });
  const pink = new THREE.MeshStandardMaterial({ color: 0xfa6ac5, emissive: 0xb6207e, emissiveIntensity: .9, metalness: .55, roughness: .25 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111b2b, metalness: .78, roughness: .3 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const part = (material, x, y, z, w, h, d) => {
    const mesh = new THREE.Mesh(box, material);
    mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
    mesh.castShadow = h > .5; mesh.receiveShadow = true; root.add(mesh); return mesh;
  };

  const extensions = createCityExtensions(root);
  const arrowMaterials = [0x6ce6ed, 0xffb974].map(color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .65, depthWrite: false }));
  const stripes = Math.ceil(TRACK_LENGTH / 4.2), arrows = Math.ceil(TRACK_LENGTH / 12);
  // Painted race line, curb accents and flowing turn arrows follow the
  // original asphalt; no replacement ground is placed over the city texture.
  for (let i = 0; i < stripes; i++) {
    const { position, heading } = sampleTrack(i / stripes);
    const stripe = part(i % 6 === 0 ? pink : cyan, position.x, .026, position.z, .13, .025, 1.15);
    stripe.rotation.y = heading;
  }
  for (let i = 0; i < arrows; i++) {
    const { position, heading } = sampleTrack((i + .5) / arrows);
    const arrow = new THREE.Group(); arrow.position.set(position.x, .035, position.z); arrow.rotation.y = heading; root.add(arrow);
    const arrowMat = arrowMaterials[i % 2];
    for (const side of [-1, 1]) {
      const bit = new THREE.Mesh(box, arrowMat); bit.position.set(side * .42, 0, .08);
      bit.scale.set(.11, .018, 1.0); bit.rotation.y = side * .55; arrow.add(bit);
    }
  }
  const gantry = createStartGantry(root, { tutorial });

  const curbs = createTrackCurbs(root);
  const landmark = createKartBALandmark(root);
  const signs = createRaceSigns(root);
  const jacarandas = createJacarandas(root);
  // Hundreds of shared rail and paint pieces render in a handful of draws.
  root.updateMatrixWorld(true);
  const batches = new Map();
  root.traverse(mesh => {
    if (!mesh.isMesh || mesh.geometry !== box) return;
    if (!batches.has(mesh.material)) batches.set(mesh.material, []);
    batches.get(mesh.material).push(mesh);
  });
  for (const [material, pieces] of batches) {
    const instances = new THREE.InstancedMesh(box, material, pieces.length);
    pieces.forEach((piece, i) => { instances.setMatrixAt(i, piece.matrixWorld); piece.removeFromParent(); });
    instances.instanceMatrix.needsUpdate = true; instances.receiveShadow = true; root.add(instances);
  }
  return {
    root, jacarandas, buildings: extensions.buildings, cameraSolids: [...gantry.solids, ...extensions.solids, ...landmark.solids, ...jacarandas.solids],
    update(time, racing, position, countdown = null) { gantry.update(time, racing, countdown); signs.update(time); curbs.update(time); landmark.update(time); jacarandas.update(time); if (position) extensions.update(position); },
    dispose() {
      const geometries = new Set(), materials = new Set(), textures = new Set();
      root.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) for (const material of [].concat(object.material)) {
          materials.add(material);
          for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
        }
      });
      textures.forEach(texture => texture.dispose());
      materials.forEach(material => material.dispose());
      geometries.forEach(geometry => geometry.dispose());
      root.removeFromParent();
    },
  };
}
