from pathlib import Path
p=Path('apps/neonkart/PuertoMaderoSurfaces.js')
s=p.read_text(encoding='utf-8')
start=s.index('  const ready = Promise.resolve().then(() => {')
end=s.index('  return { ready,', start)
s=s[:start]+'''  // The reflection pass owns its simple materials. Sharing the live materials
  // across cube and main passes can leave shadow samplers bound to color maps.
  const ready = Promise.resolve().then(() => {
    if (!alive || !renderer) return;
    const reflectionScene = new THREE.Scene();
    reflectionScene.background = scene.background;
    reflectionScene.fog = scene.fog;
    const reflectionRoot = root.clone(true), copies = new Map();
    reflectionScene.add(reflectionRoot);
    scene.children.filter(o => o.isLight).forEach(light => reflectionScene.add(light.clone()));
    reflectionRoot.traverse(object => {
      if (!object.material) return;
      if (meshes.some(water => water.geometry === object.geometry)) { object.visible = false; return; }
      const convert = source => {
        if (!copies.has(source)) {
          const copy = source.isMeshStandardMaterial
            ? new THREE.MeshLambertMaterial({ color: source.color, map: source.map, side: source.side,
              transparent: source.transparent, opacity: source.opacity, emissive: source.emissive,
              emissiveMap: source.emissiveMap, alphaTest: source.alphaTest })
            : source.clone();
          copies.set(source, copy);
        }
        return copies.get(source);
      };
      object.material = Array.isArray(object.material) ? object.material.map(convert) : convert(object.material);
      object.castShadow = object.receiveShadow = false;
    });
    const shadowEnabled = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = false;
    try {
      reflectionScene.updateMatrixWorld(true);
      basins.forEach((basin,i) => {
        const camera = new THREE.CubeCamera(.25,900,targets[i]);
        camera.position.set(basin.x,.6,basin.z);camera.update(renderer,reflectionScene);
      });
    } finally {
      renderer.shadowMap.enabled = shadowEnabled;
      copies.forEach(material => material.dispose());
      reflectionRoot.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
      reflectionScene.clear();
    }
  });
''' +s[end:]
p.write_text(s,encoding='utf-8')
