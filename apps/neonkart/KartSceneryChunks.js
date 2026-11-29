import * as THREE from 'three';

// City-wide batches save draw calls but also submit every window/curb to both
// cameras. Spatial batches retain the same geometry, colors and materials while
// allowing Three's frustum culling to reject whole off-screen neighborhoods.
export function partitionStaticScenery(root, cellSize = 64) {
  const sources = [], chunks = [], matrix = new THREE.Matrix4(), color = new THREE.Color();
  root?.traverse(mesh => {
    if (mesh.isInstancedMesh && mesh.count >= 128 && !mesh.userData.sceneryManaged && !mesh.morphTexture &&
      !Object.values(mesh.geometry.attributes).some(a => a.isInstancedBufferAttribute)) sources.push(mesh);
  });
  for (const source of sources) {
    const cells = new Map();
    for (let i = 0; i < source.count; i++) {
      source.getMatrixAt(i, matrix);
      const key = `${Math.floor(matrix.elements[12] / cellSize)},${Math.floor(matrix.elements[14] / cellSize)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(i);
    }
    if (cells.size < 2) continue;
    for (const [key, indices] of cells) {
      const chunk = new THREE.InstancedMesh(source.geometry, source.material, indices.length);
      chunk.name = `${source.name} / sector ${key}`;
      chunk.position.copy(source.position); chunk.quaternion.copy(source.quaternion); chunk.scale.copy(source.scale);
      chunk.matrix.copy(source.matrix); chunk.matrixAutoUpdate = source.matrixAutoUpdate;
      chunk.visible = source.visible; chunk.layers.mask = source.layers.mask;
      chunk.castShadow = source.castShadow; chunk.receiveShadow = source.receiveShadow; chunk.renderOrder = source.renderOrder;
      indices.forEach((original, i) => {
        source.getMatrixAt(original, matrix); chunk.setMatrixAt(i, matrix);
        if (source.instanceColor) { source.getColorAt(original, color); chunk.setColorAt(i, color); }
      });
      chunk.instanceMatrix.needsUpdate = true;
      if (chunk.instanceColor) chunk.instanceColor.needsUpdate = true;
      chunk.computeBoundingSphere(); chunk.boundingSphere.radius += 3; // Wind and surface animation margin.
      source.parent.add(chunk); chunks.push(chunk);
    }
    source.removeFromParent(); source.dispose(); // Shared geometry/material stay owned by the scenery.
  }
  return { chunks, dispose() { for (const mesh of chunks) mesh.dispose(); } };
}
