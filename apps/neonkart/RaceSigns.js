import * as THREE from "three";
import { CITY_AVENUE_WIDTH } from "./track.js";
import { citySignTexture, batchCityDetails } from "../../src/game/buenosAiresArt.js";
import { createCityLighting, cityLightPath } from "../../src/game/buenosAiresLighting.js";

// Reuse the original 9 de Julio display artwork/shaders, with separate meshes,
// resources and animation time owned by NeonKart. No changes to Universe scenes.
export function createRaceSigns(parent) {
  const root = new THREE.Group(); root.name = "NeonKart / senaletica holografica"; parent.add(root);
  const lighting = createCityLighting();
  const metal = new THREE.MeshStandardMaterial({ color: 0x344a5a, metalness: .78, roughness: .36 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x9baeb9, metalness: .82, roughness: .3 });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x96f4fa, toneMapped: false });
  const gold = new THREE.MeshBasicMaterial({ color: 0xffd4a0, toneMapped: false });
  const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1);
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute("position", new THREE.Float32BufferAttribute([-.16, -.5, 0, .16, -.5, 0, .5, .5, .16, -.5, .5, .16], 3));
  beamGeo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  beamGeo.setIndex([0, 1, 2, 0, 2, 3]); beamGeo.computeVertexNormals();
  const roadside = CITY_AVENUE_WIDTH / 2 + 3;
  const signs = [
    [-roadside, -47, "RECTA NORTE", 0], [0, -170, "CURVA NORTE", 0],
    [roadside, 55, "RECTA SUR", Math.PI], [0, 164, "CURVA SUR", Math.PI],
  ];
  signs.forEach(([x, z, title, yaw], index) => {
    const group = new THREE.Group(); group.name = `Circuito / ${title}`;
    group.position.set(x, 0, z); group.rotation.y = yaw; root.add(group);
    const curved = title.startsWith("CURVA"), accent = curved ? "#ffd4a0" : "#8cecf7";
    const light = curved ? gold : cyan;
    const part = (material, x, y, z, w, h, d) => {
      const mesh = new THREE.Mesh(box, material); mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
      mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh;
    };
    for (const side of [-1, 1]) {
      part(metal, side * 2.5, .12, 0, .72, .24, .82);
      part(trim, side * 2.5, .28, 0, .49, .08, .6);
      part(metal, side * 2.5, 1.32, 0, .24, 2.05, .3);
      for (const face of [-1, 1]) part(light, side * 2.5, 1.46, face * .156, .035, 1.55, .025);
      for (let y = .5; y < 2.1; y += .44) part(trim, side * 2.5, y, 0, .29, .055, .35);
    }
    part(metal, 0, 2.48, 0, 5.6, .22, .72);
    part(trim, 0, 2.37, 0, 5.15, .05, .62);
    part(light, 0, 2.6, 0, 3.4, .035, .36);
    for (const x of [-2.6, 2.6]) part(trim, x, 2.52, 0, .13, .25, .79);
    const map = citySignTexture(title, accent, "sign", 2); map.anisotropy = 4;
    const material = lighting.screenMaterial(map, { accent, phase: index * .73 });
    for (const face of [-1, 1]) {
      const screen = new THREE.Mesh(plane, material);
      screen.name = `Holograma de carrera / ${title}`; screen.userData.cityKeep = true;
      screen.scale.set(8, 2, 1); screen.position.set(0, 3.85, face * .34);
      screen.rotation.y = face < 0 ? Math.PI : 0; group.add(screen);
      const beam = new THREE.Mesh(beamGeo, lighting.projectionMaterial(curved));
      beam.position.set(0, 3.18, face * .11); beam.scale.set(7.7, 1.14, face); group.add(beam);
      const normal = new THREE.Vector3(0, 0, face);
      for (const side of [-1, 1]) {
        const at = (u, v) => [u * side, v, face * .4];
        lighting.strip(group, cityLightPath([at(.95, 4.97), at(3.72, 4.97), at(4.12, 4.64), at(4.12, 4.08)]),
          { radius: .025, style: curved ? "amber" : "ice", phase: index, segments: 8, halo: true, ribbonNormal: normal });
        lighting.strip(group, cityLightPath([at(4.12, 3.65), at(4.12, 3.05), at(3.83, 2.76), at(1.8, 2.76)]),
          { radius: .02, style: curved ? "amber" : "ice", phase: index + .4, segments: 8, halo: true, ribbonNormal: normal });
      }
    }
  });
  lighting.finalize(root); batchCityDetails(root);
  let lastTime = 0;
  return { root, update(time) { lighting.update(Math.max(0, time - lastTime), false); lastTime = time; } };
}
