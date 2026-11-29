import * as THREE from 'three';

// Called only for epilogue-store; each visit builds its own store materials.
export function createEpilogueLighting(scene, shop) {
  const ambient = scene.children.find(object => object.isHemisphereLight);
  if (ambient) { ambient.color.setHex(0xf1dac8); ambient.groundColor.setHex(0x554142); ambient.intensity = .8; }
  shop.keyLight.color.setHex(0xffdab2); shop.keyLight.intensity = 1.45;
  shop.materials.floor.roughness = .62; shop.materials.floor.envMapIntensity = .45;
  shop.materials.wood.roughness = .56; shop.materials.chrome.envMapIntensity = .48;
  shop.materials.purpleGlow.color.setHex(0xc39bb4);
  shop.glow.color.setHex(0xffcc8d);
  let lamp = 2.4;
  return {
    update(dt, finale) {
      // The original store has flickering fluorescent lamps. This variant is calm.
      for (const fixture of shop.ceilingFixtures) {
        fixture.material.color.setHex(0xffdfbc);
        if (fixture.light) { fixture.light.color.setHex(0xffd2a5); fixture.light.intensity = 20; }
      }
      lamp = THREE.MathUtils.damp(lamp, finale ? 6 : 2.4, 1.7, dt);
      shop.glow.intensity = lamp; shop.neonArch.material.color.setHex(0xffd5a1);
    },
  };
}
