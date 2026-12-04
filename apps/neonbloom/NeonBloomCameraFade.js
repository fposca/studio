import * as THREE from 'three';

// SkeletonUtils shares materials with the loaded model. Isolate only the hero's
// materials so fading never changes another actor or a later character preview.
export function createHeroCameraFade(model, height, resources) {
  const materials = new Map();
  const isolate = source => {
    if (!materials.has(source)) {
      const material = source.clone(); resources.add(material);
      materials.set(source, { material, opacity: source.opacity, transparent: source.transparent,
        depthWrite: source.depthWrite, side: source.side, forceSinglePass: source.forceSinglePass });
    }
    return materials.get(source).material;
  };
  model.traverse(node => {
    if (!node.isMesh) return;
    node.material = Array.isArray(node.material) ? node.material.map(isolate) : isolate(node.material);
  });
  let opacity = 1, faded = false;
  return {
    get opacity() { return opacity; },
    update(distance, fov, firstPerson, dt) {
      // Use the clipped camera distance and current FOV, not the desired wheel
      // zoom. Larger heroes fade earlier when they cover the same screen area.
      const screenHeight = height / (2 * Math.max(.05, distance) * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
      const coverage = THREE.MathUtils.smoothstep(screenHeight, .46, .74);
      const proximity = 1 - THREE.MathUtils.smoothstep(distance, .7, 1.65);
      const target = firstPerson ? 1 : 1 - .78 * Math.max(coverage, proximity);
      opacity = firstPerson ? 1 : THREE.MathUtils.damp(opacity, target, 14, Math.max(0, dt));
      if (Math.abs(opacity - target) < .002) opacity = target;
      const nextFaded = opacity < .999;
      for (const original of materials.values()) {
        const material = original.material;
        material.opacity = original.opacity * opacity;
        if (nextFaded !== faded) {
          material.transparent = nextFaded || original.transparent;
          material.depthWrite = nextFaded ? false : original.depthWrite;
          // Avoid drawing both sides of the hood over each other when faded.
          material.side = nextFaded ? THREE.FrontSide : original.side;
          material.forceSinglePass = nextFaded || original.forceSinglePass;
          material.needsUpdate = true;
        }
      }
      faded = nextFaded;
    },
    dispose() {
      for (const { material } of materials.values()) {
        resources.delete(material);
        material.dispose();
      }
      materials.clear();
    },
  };
}
