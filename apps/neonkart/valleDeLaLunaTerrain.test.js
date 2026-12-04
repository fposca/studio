import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { setActiveTrack, sampleTrack, nearestTrack, TRACK_WIDTH } from './track.js';
import { desertDune, desertMesa, desertRoadRibbon, createValleRelief } from './ValleDeLaLunaTerrain.js';

test('desert dunes and cliffs leave a clear racing surface at either detail level', () => {
  setActiveTrack('valleDeLaLuna');
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const shapes = [];
  try {
    for (const t of [.05, .28, .55, .79]) {
      const near = sampleTrack(t, 24).position, far = sampleTrack(t, 65).position;
      for (const detail of [22, 44]) {
        shapes.push(new THREE.Mesh(desertDune(near.x, near.z, 58, 50, 14, .6, detail), material));
        const mesa = desertMesa(far.x, far.z, 46, 55, 4, detail * 2, detail);
        if (mesa) shapes.push(new THREE.Mesh(mesa, material));
      }
    }
    const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
    for (let i = 0; i < 160; i++) for (const lane of [-9, 0, 9]) {
      const position = sampleTrack(i / 160, lane).position;
      ray.ray.origin.set(position.x, 100, position.z);
      for (const hit of ray.intersectObjects(shapes, false)) {
        assert.ok(hit.point.y < 0, `Scenery blocks the road at ${i / 160}, lane ${lane}: ${hit.point.y}`);
      }
    }
  } finally {
    shapes.forEach(mesh => mesh.geometry.dispose()); material.dispose(); setActiveTrack('city');
  }
});

test('the gravel ribbon stays closed, faces up and follows the full circuit', () => {
  setActiveTrack('valleDeLaLuna');
  const ribbon = desertRoadRibbon(0, TRACK_WIDTH, .02);
  try {
    const positions = ribbon.attributes.position, normals = ribbon.attributes.normal;
    for (let i = 0; i < positions.count; i++) {
      assert.ok(Number.isFinite(positions.getY(i)));
      assert.ok(normals.getY(i) > .9);
      assert.ok(nearestTrack(positions.getX(i), positions.getZ(i)).distance <= TRACK_WIDTH / 2 + .15);
    }
    for (let i = 0; i < 13; i++) {
      const first = new THREE.Vector3().fromBufferAttribute(positions, i);
      const last = new THREE.Vector3().fromBufferAttribute(positions, positions.count - 13 + i);
      assert.ok(first.distanceTo(last) < .001);
    }
  } finally { ribbon.dispose(); setActiveTrack('city'); }
});

test('low graphics reduce terrain geometry while keeping every formation visible', () => {
  setActiveTrack('valleDeLaLuna');
  const root = new THREE.Group(), owned = new Set(), material = new THREE.MeshBasicMaterial();
  let seed = 18429;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const relief = createValleRelief({ root, geo: g => (owned.add(g), g), materials: { sand: material, sandstone: material, chalk: material, rock: material }, rand, instance() {} });
  const count = () => root.children.reduce((n, mesh) => n + (mesh.geometry.index?.count || mesh.geometry.attributes.position.count) / 3 * (mesh.isInstancedMesh ? mesh.count : 1), 0);
  try {
    relief.update(sampleTrack(.03).position); relief.setQuality('ultra');
    const high = count(), objects = root.children.length;
    relief.setQuality('low');
    assert.ok(count() < high * .6);
    assert.equal(root.children.length, objects);
    assert.ok(root.children.every(mesh => mesh.visible));
    relief.setQuality('ultra');
    assert.equal(count(), high);
  } finally { root.traverse(mesh => { if (mesh.isInstancedMesh) mesh.dispose(); }); owned.forEach(g => g.dispose()); material.dispose(); setActiveTrack('city'); }
});
