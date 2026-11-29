import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { partitionStaticScenery } from './KartSceneryChunks.js';

test('scenery chunks retain every instance, its transform, color and shared resources', () => {
  const root = new THREE.Group(), geometry = new THREE.BoxGeometry(), material = new THREE.MeshStandardMaterial();
  const source = new THREE.InstancedMesh(geometry, material, 256), matrix = new THREE.Matrix4(), color = new THREE.Color();
  source.position.set(7, 4, -8); source.rotation.y = .2; source.receiveShadow = true; source.layers.set(2);
  for (let i = 0; i < 256; i++) { source.setMatrixAt(i, matrix.makeTranslation(i, 0, i % 13)); source.setColorAt(i, color.setRGB(i / 256, .4, .7)); }
  root.add(source); root.updateMatrixWorld(true); const originalWorld = source.matrixWorld.clone();
  const { chunks, dispose } = partitionStaticScenery(root);
  assert.equal(chunks.length, 4); assert.equal(source.parent, null);
  assert.equal(chunks.reduce((n,c) => n+c.count,0), 256);
  const ids = new Set();
  root.updateMatrixWorld(true);
  for (const chunk of chunks) {
    assert.equal(chunk.geometry, geometry); assert.equal(chunk.material, material);
    assert.equal(chunk.layers.mask, source.layers.mask); assert.equal(chunk.receiveShadow, true);
    assert.deepEqual(chunk.matrixWorld.elements, originalWorld.elements); assert.ok(chunk.boundingSphere.radius > 0);
    for (let i=0;i<chunk.count;i++) {
      chunk.getMatrixAt(i,matrix); chunk.getColorAt(i,color); const id = matrix.elements[12]; ids.add(id);
      assert.equal(color.r,id/256); assert.equal(matrix.elements[14],id%13);
    }
  }
  assert.equal(ids.size,256); dispose(); geometry.dispose(); material.dispose();
});

test('custom per-instance shader attributes stay intact and unpartitioned', () => {
  const root = new THREE.Group(), geometry = new THREE.BoxGeometry();
  geometry.setAttribute('curbPhase', new THREE.InstancedBufferAttribute(new Float32Array(256), 1));
  const material = new THREE.MeshBasicMaterial(), mesh = new THREE.InstancedMesh(geometry, material, 256);
  root.add(mesh); const result = partitionStaticScenery(root);
  assert.equal(result.chunks.length,0); assert.equal(mesh.parent,root);
  mesh.dispose(); geometry.dispose(); material.dispose();
});
