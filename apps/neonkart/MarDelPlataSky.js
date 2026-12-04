import * as THREE from 'three';

// A photographic panorama provides both the visible sky and coherent material
// reflections. Only one texture is allocated, and it is released with the track.
export function createMarDelPlataSky({ scene, textures, renderer }) {
  let disposed = false;
  scene.background = new THREE.Color(0x102037);
  scene.fog = new THREE.Fog(0x203148, 300, 920);
  let resolve;
  const ready = new Promise(done => { resolve = done; });
  const sky = new THREE.TextureLoader().load(new URL('./assets/mar-del-plata-night-v2.webp', import.meta.url).href, texture => {
    if (!disposed) {
      scene.background = texture; scene.environment = texture; scene.environmentIntensity = .62;
    }
    resolve();
  }, undefined, error => { console.warn('Mar del Plata: cielo panorámico no disponible', error); resolve(); });
  sky.colorSpace = THREE.SRGBColorSpace; sky.mapping = THREE.EquirectangularReflectionMapping;
  sky.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 4);
  textures.add(sky);
  return { ready, dispose() { disposed = true; } };
}
