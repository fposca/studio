import * as THREE from 'three';

// Keep the original artwork in src/assets; this copy is sized for the game.
export const NEONBURGUER_LOGO_URL = new URL('./assets/neonburguer-logo.webp', import.meta.url).href;
export const NEONBURGUER_LOGO_RATIO = 1200 / 409;

export function createNeonBurguerLogoMaterial(resources) {
  const texture = new THREE.TextureLoader().load(NEONBURGUER_LOGO_URL);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  resources?.add(texture);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: .04,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  resources?.add(material);
  return material;
}
