import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

// Only the school's scene receives this atmosphere. Reuse the city's key light
// and shadow map so daylight does not add another per-frame lighting pass.
export function createSchoolSunset(scene, renderer, city, fillLight) {
  const sunDirection = new THREE.Vector3(-.23, .105, -.968).normalize();
  const sky = new Sky();
  sky.name = 'Escuela Neon / cielo de atardecer';
  sky.scale.setScalar(10000); sky.frustumCulled = false;
  const uniforms = sky.material.uniforms;
  uniforms.turbidity.value = 5;
  uniforms.rayleigh.value = 3;
  uniforms.mieCoefficient.value = .008;
  uniforms.mieDirectionalG.value = .82;
  uniforms.sunPosition.value.copy(sunDirection);
  // Preserve the peach/blue sky gradient under the game's brighter scene exposure.
  sky.material.fragmentShader = sky.material.fragmentShader.replace(
    'vec4( texColor, 1.0 )', 'vec4( texColor * 0.36, 1.0 )');
  if (uniforms.cloudCoverage) {
    uniforms.cloudCoverage.value = .34;
    uniforms.cloudDensity.value = .42;
    uniforms.cloudScale.value = .00028;
    uniforms.cloudElevation.value = .22;
    uniforms.cloudSpeed.value = .000006;
  }

  // Bake soft sky reflections once, without the bright solar disc.
  const generator = new THREE.PMREMGenerator(renderer);
  const environmentScene = new THREE.Scene();
  environmentScene.add(sky);
  if (uniforms.showSunDisc) uniforms.showSunDisc.value = false;
  const environment = generator.fromScene(environmentScene, .06, .1, 20000);
  if (uniforms.showSunDisc) uniforms.showSunDisc.value = true;
  generator.dispose();
  scene.add(sky);
  scene.environment = environment.texture;
  scene.environmentIntensity = .55;
  scene.background = new THREE.Color(0xc6d2da);
  scene.fog = new THREE.Fog(0xdec7b1, 125, 400);
  renderer.toneMappingExposure = 1.03;

  const hemisphere = scene.children.find(object => object.isHemisphereLight);
  if (hemisphere) {
    hemisphere.color.setHex(0xf4dfcc);
    hemisphere.groundColor.setHex(0xa58061);
    hemisphere.intensity = 1.3;
  }
  const sun = city.root.children.find(object => object.isDirectionalLight);
  if (sun) {
    sun.name = 'Escuela Neon / sol de ultima hora';
    sun.color.setHex(0xffc080); sun.intensity = 3.2;
    Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 190 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .055;
  }
  fillLight.color.setHex(0xffe8cd); fillLight.intensity = 22;

  // Keep city signage visible, with indoor windows and street lighting subdued
  // relative to the warm daylight. Materials belong to this scene instance.
  const lamps = [], materials = new Set();
  scene.traverse(object => {
    if ((object.isPointLight || object.isSpotLight) && object !== fillLight) {
      lamps.push({ light: object, daytimeIntensity: object.intensity * .22 });
      object.intensity *= .22;
    }
    if (object.material) for (const mat of [].concat(object.material)) {
      if (materials.has(mat)) continue;
      materials.add(mat);
      if (mat.emissiveMap && mat.emissiveIntensity > .1) mat.emissiveIntensity *= .32;
    }
  });
  const offset = sunDirection.clone().multiplyScalar(105);
  const update = (dt, position) => {
    // The base city moves its night key every frame; maintain the school's sun direction.
    if (sun) {
      sun.position.set(position.x + offset.x, offset.y, position.z + offset.z);
      sun.target.position.set(position.x, 0, position.z);
    }
    for (const { light, daytimeIntensity } of lamps) {
      if (light.intensity > 0) light.intensity = daytimeIntensity;
    }
    if (uniforms.time) uniforms.time.value += Math.max(0, dt);
  };
  update(0, { x: -22, z: 47 });

  return {
    update,
    setQuality(profile) {
      scene.fog.near = profile.far * .38;
      scene.fog.far = profile.far * .96;
    },
    dispose() {
      sky.removeFromParent();
      sky.geometry.dispose(); sky.material.dispose();
      if (scene.environment === environment.texture) scene.environment = null;
      environment.dispose();
    },
  };
}
