import { createShotgunModel } from './KartShotgunModel.js';
import { createFlamethrowerModel } from './KartFlamethrowerModel.js';
import * as THREE from 'three';
import { combatBuilder } from './kartCombatGeometry.js';

// Merged mechanical details share existing metal and grip textures in both views.
export function personalWeaponModels(keep, { steel, frame, dark, silver, brass, grip }) {
  const models = { shotgun: createShotgunModel(keep), flamethrower: createFlamethrowerModel(keep) };
  for (const type of ['rocketLauncher']) {
    const b = combatBuilder(keep), color = 0xa4ef77;
    const paint = keep(new THREE.MeshStandardMaterial({ color, metalness: .42, roughness: .42, bumpMap: frame.bumpMap, bumpScale: .0005 }));
    const light = keep(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .9, metalness: .3, roughness: .28 }));
    b.box([.12, .22, .14], grip, [0, -.14, .04], [-.22, 0, 0], .018);
    b.box([.13, .045, .16], dark, [0, -.26, .07]);
    b.box([.024, .018, .19], silver, [0, -.13, -.11]);
    b.box([.024, .12, .018], frame, [0, -.073, -.2]);
    b.box([.02, .07, .018], brass, [0, -.07, -.07], [.3, 0, 0]);
    {
      b.tube(.145, .96, paint, [0, .16, -.27]);
      // Recessed rear exhaust, protective grille and fasteners are visible in first person.
      b.tube(.143, .012, dark, [0, .16, .216]);
      b.ring(.12, .012, silver, [0, .16, .226]);
      b.tube(.092, .006, frame, [0, .16, .225]);
      for (const dy of [-.06, -.03, 0, .03, .06]) b.box([.17, .008, .009], dark, [0, .16 + dy, .232], undefined, .001);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.tube(.008, .008, brass, [Math.cos(a) * .132, .16 + Math.sin(a) * .132, .23]); }
      for (const z of [-.72, -.39, .12, .21]) b.ring(.15, .024, dark, [0, .16, z]);
      b.tube(.18, .1, steel, [0, .16, -.79]);
      b.tube(.144, .006, dark, [0, .16, -.844]);
      b.ring(.158, .015, silver, [0, .16, -.849]);
      b.tube(.09, .01, frame, [0, .16, -.852]);
      b.box([.18, .14, .26], grip, [0, -.03, .16], undefined, .02);
      b.box([.1, .075, .24], frame, [0, .335, -.2]);
      b.tube(.027, .22, dark, [0, .39, -.22]);
      b.tube(.023, .008, light, [0, .39, -.105]);
      b.box([.08, .16, .07], grip, [0, -.085, -.45], [.12, 0, 0]);
      for (let i = 0; i < 5; i++) b.box([.018, .06, .014], brass, [.144, .16, -.44 + i * .034], [0, .15, .2]);
    }
    for (const side of [-1, 1]) for (const z of [-.24, -.04]) {
      b.tube(.011, .012, silver, [side * .102, .085, z], [0, 0, Math.PI / 2]);
    }
    models[type] = b.finish(`Personal weapon / ${type}`); models[type].visible = false;
  }
  return models;
}
