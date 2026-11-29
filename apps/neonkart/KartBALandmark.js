import * as THREE from "three";
import { addBuenosAiresGarden } from "../../src/game/buenosAiresGarden.js";
import { createCityLighting } from "../../src/game/buenosAiresLighting.js";
import { cityGlowTexture, batchCityDetails } from "../../src/game/buenosAiresArt.js";

export function createKartBALandmark(parent) {
  const root = new THREE.Group(); root.name = "NeonKart / BA del Obelisco"; parent.add(root);
  const lighting = createCityLighting(), solids = [];
  addBuenosAiresGarden(root, { colliders: solids, lighting, glowMap: cityGlowTexture() });
  lighting.finalize(root); batchCityDetails(root, solids);
  let lastTime = 0;
  return { root, solids, update(time) { lighting.update(Math.max(0, time - lastTime), false); lastTime = time; } };
}
