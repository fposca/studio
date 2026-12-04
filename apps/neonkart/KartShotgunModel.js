import * as THREE from 'three';
import { combatBuilder } from './kartCombatGeometry.js';
import { weaponSurface as surface, weaponReflectionMap as reflectionMap } from './kartWeaponMaterials.js';


function sideProfile(builder, points, width, material, bevel = .003) {
  const shape = new THREE.Shape();
  points.forEach(([z, y], i) => i ? shape.lineTo(-z, y) : shape.moveTo(-z, y)); shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1, curveSegments: 4 });
  geometry.rotateY(Math.PI / 2); geometry.translate(-width / 2, 0, 0);
  builder.part(geometry, material);
}

// Oval cross-sections give the stock continuous ergonomic surfaces and highlights.
function contour(builder, sections, material, power = .75) {
  const points = [], uv = [], indices = [], steps = 24;
  const span = sections.at(-1)[0] - sections[0][0];
  for (const [z, low, high, width] of sections) for (let j = 0; j <= steps; j++) {
    const angle = j / steps * Math.PI * 2, x = Math.cos(angle), y = Math.sin(angle);
    points.push(Math.sign(x) * Math.abs(x) ** power * width / 2, (low + high) / 2 + Math.sign(y) * Math.abs(y) ** power * (high - low) / 2, z);
    uv.push(j / steps, (z - sections[0][0]) / span);
  }
  for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < steps; j++) {
    const a = i * (steps + 1) + j, b = a + steps + 1;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  // Independent cap vertices keep the end faces flat without pinching the sides.
  for (const [section, reverse] of [[0, true], [sections.length - 1, false]]) {
    const [z, low, high] = sections[section], center = points.length / 3;
    points.push(0, (low + high) / 2, z); uv.push(.5, .5);
    for (let j = 0; j <= steps; j++) {
      const offset = (section * (steps + 1) + j) * 3;
      points.push(...points.slice(offset, offset + 3)); uv.push(j / steps, 0);
      if (j) reverse ? indices.push(center, center + j + 1, center + j) : indices.push(center, center + j, center + j + 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals(); builder.part(g, material);
}

export function createShotgunModel(keep) {
  const brushed = surface(keep), stipple = surface(keep, true), envMap = reflectionMap(keep);
  const reflection = { envMap, envMapIntensity: .68 };
  const steel = keep(new THREE.MeshStandardMaterial({ ...reflection, color: 0x69716f, metalness: .82, roughness: .39, roughnessMap: brushed, bumpMap: brushed, bumpScale: .00022 }));
  const blued = keep(new THREE.MeshStandardMaterial({ ...reflection, color: 0x353d40, metalness: .72, roughness: .48, roughnessMap: brushed, bumpMap: brushed, bumpScale: .00016 }));
  const edge = keep(new THREE.MeshStandardMaterial({ ...reflection, color: 0x91958d, metalness: .85, roughness: .34, roughnessMap: brushed }));
  const polymer = keep(new THREE.MeshStandardMaterial({ color: 0x222522, metalness: .02, roughness: .87, map: stipple, roughnessMap: stipple, bumpMap: stipple, bumpScale: .0011 }));
  const rubber = keep(new THREE.MeshStandardMaterial({ color: 0x111513, roughness: .98, bumpMap: stipple, bumpScale: .0009 }));
  const cavity = keep(new THREE.MeshStandardMaterial({ color: 0x080c0c, roughness: .86, metalness: .12 }));
  const red = keep(new THREE.MeshStandardMaterial({ color: 0x8a3025, roughness: .64, bumpMap: brushed, bumpScale: .0002 }));
  const brass = keep(new THREE.MeshStandardMaterial({ ...reflection, color: 0xb09a5b, metalness: .76, roughness: .37, roughnessMap: brushed }));
  const bead = keep(new THREE.MeshStandardMaterial({ color: 0xd86c32, emissive: 0xb64a18, emissiveIntensity: .22, roughness: .5 }));
  const b = combatBuilder(keep);
  // Beveled receiver and sculpted stock replace the oversized rounded boxes.
  sideProfile(b, [[-.305,.024],[-.305,.108],[-.268,.14],[-.035,.14],[.06,.101],[.08,.025],[.035,-.012],[-.245,-.012]], .105, blued);
  contour(b, [[.032,-.028,.074,.069],[.068,-.039,.074,.071],[.115,-.053,.067,.062],[.168,-.066,.067,.065],[.23,-.103,.072,.079],[.29,-.139,.069,.086],[.338,-.15,.047,.092],[.379,-.156,.021,.09],[.388,-.15,.018,.084]], polymer);
  contour(b, [[.165,.03,.065,.057],[.19,.028,.076,.065],[.23,.027,.082,.076],[.285,.024,.077,.08],[.325,.019,.063,.077],[.345,.014,.045,.066]], rubber);
  sideProfile(b, [[-.035,.009],[.044,.012],[.108,-.192],[.023,-.223],[-.006,-.161]], .085, polymer, .007);
  b.box([.096,.023,.093], rubber, [.05,-.211,.078], [-.2,0,0], .008);
  contour(b, [[.383,-.156,.024,.088],[.389,-.166,.028,.102],[.402,-.169,.026,.106],[.415,-.161,.017,.094]], rubber, .6);
  for(let i=0;i<11;i++) b.box([.079,.003,.004], polymer, [0,.012-i*.016,.415], undefined, .001);
  // Curved open guard, trigger, safety and pins are actual geometry.
  const guard = new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.005,-.14),new THREE.Vector3(0,-.072,-.137),new THREE.Vector3(0,-.092,-.06),new THREE.Vector3(0,-.058,-.012)]);
  b.part(new THREE.TubeGeometry(guard,16,.007,6),polymer);
  const trigger = new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.011,-.065),new THREE.Vector3(0,-.046,-.088),new THREE.Vector3(0,-.069,-.07)]);
  b.part(new THREE.TubeGeometry(trigger,10,.0045,6),steel);
  for(const side of [-1,1]) {
    for(const [z,y] of [[-.24,.05],[-.05,.046],[.009,.073]]) {
      b.part(new THREE.CylinderGeometry(.0045,.0045,.003,8),edge,[side*.055,y,z],[0,0,Math.PI/2]);
      b.box([.003,.0012,.005],cavity,[side*.057,y,z],undefined,.0003);
    }
    b.box([.003,.025,.19],steel,[side*.054,.103,-.14],undefined,.003);
    b.box([.003,.0015,.222],edge,[side*.052,.134,-.145],undefined,.0004);
    b.box([.004,.084,.047],rubber,[side*.044,-.137,.039],[-.24,0,0],.006);
  }
  b.tube(.008,.115,cavity,[0,-.012,-.018],[0,0,Math.PI/2]);
  b.tube(.007,.006,red,[-.061,-.012,-.018],[0,0,Math.PI/2]);
  // Barrel, magazine tube, barrel clamp and a recessed hollow bore.
  b.tube(.023,.615,blued,[0,.105,-.601]);
  b.tube(.018,.475,steel,[0,.039,-.532]);
  b.tube(.021,.022,blued,[0,.039,-.777]);
  b.ring(.0235,.0025,steel,[0,.105,-.86]);
  const muzzle = new THREE.LatheGeometry([new THREE.Vector2(.015,-.015),new THREE.Vector2(.015,.015),new THREE.Vector2(.024,.015),new THREE.Vector2(.024,-.015)],32);
  b.part(muzzle,steel,[0,.105,-.918],[Math.PI/2,0,0]);
  b.tube(.0145,.003,cavity,[0,.105,-.909]);
  b.box([.048,.082,.027],blued,[0,.073,-.731],undefined,.007);
  b.tube(.004,.056,edge,[0,.061,-.731],[0,0,Math.PI/2]);
  b.box([.011,.023,.028],blued,[0,.14,-.874]);
  b.box([.003,.008,.012],bead,[0,.155,-.876],undefined,.001);
  // Low sight rail sits against the receiver, with a small rear aperture.
  b.box([.032,.007,.2],blued,[0,.148,-.146],undefined,.001);
  for(let i=0;i<12;i++) b.box([.038,.005,.006],steel,[0,.154,-.053-i*.016],undefined,.001);
  b.box([.03,.019,.025],blued,[0,.158,-.018]);
  b.ring(.008,.0025,blued,[0,.176,-.019]);
  // Recessed port / machined bolt on the right, five red shells in a left saddle.
  b.box([.004,.044,.113],cavity,[.055,.087,-.166],undefined,.008);
  b.box([.005,.004,.104],edge,[.058,.064,-.168],undefined,.001);
  b.box([.017,.085,.211],polymer,[-.065,.058,-.13],undefined,.008);
  for(let i=0;i<5;i++) {
    const z=-.045-i*.041;
    b.tube(.012,.058,red,[-.082,.062,z],[0,0,0]);
    b.tube(.0128,.012,brass,[-.082,.097,z],[0,0,0]);
    b.tube(.004,.002,steel,[-.082,.104,z],[0,0,0]);
    b.ring(.0124,.002,rubber,[-.082,.045,z],[Math.PI/2,0,0]);
  }
  for(const z of [.302,-.727]) {
    b.tube(.004,.018,steel,[-.052,-.025,z],[0,0,Math.PI/2]);
    b.ring(.011,.002,blued,[-.064,-.025,z],[0,Math.PI/2,0]);
  }
  const root = b.finish('NB-12 / blued pump-action shotgun');
  const pump = combatBuilder(keep);
  sideProfile(pump,[[-.638,.064],[-.425,.064],[-.4,.025],[-.42,-.036],[-.64,-.036],[-.658,.016]],.088,polymer,.006);
  for(let i=0;i<11;i++) {
    const z=-.428-i*.018;
    for(const side of [-1,1])pump.box([.004,.058,.004],rubber,[side*.047,.012,z],undefined,.001);
    pump.box([.085,.004,.004],rubber,[0,-.041,z],undefined,.001);
  }
  for(const side of [-1,1])pump.box([.005,.01,.225],steel,[side*.034,.043,-.337],undefined,.001);
  const pumpGroup=pump.finish('Pump / stippled polymer and action bars');root.add(pumpGroup);
  const bolt=combatBuilder(keep);bolt.box([.005,.032,.074],steel,[.058,.086,-.166],undefined,.004);
  bolt.box([.018,.01,.015],blued,[.067,.077,-.105]);const boltGroup=bolt.finish('Moving bolt / ejection port');root.add(boltGroup);
  // Small etched factory markings are a single transparent decal draw call.
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const c=canvas.getContext('2d');c.fillStyle='#a1a49b';c.font='600 42px Arial';c.fillText('NB / 12',12,51);
  c.fillStyle='#727b74';c.font='20px monospace';c.fillText('NEON ARMS   0248',12,92);c.font='14px monospace';c.fillText('PUMP ACTION / NEONKART',12,118);
  const map=keep(new THREE.CanvasTexture(canvas));map.colorSpace=THREE.SRGBColorSpace;
  const label=new THREE.Mesh(keep(new THREE.PlaneGeometry(.105,.026)),keep(new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.8,metalness:.35,polygonOffset:true,polygonOffsetFactor:-1})));
  label.rotation.y=-Math.PI/2;label.position.set(-.057,.117,-.168);root.add(label);
  const shell=combatBuilder(keep);shell.tube(.01,.047,red,[0,0,0],[0,0,0]);shell.tube(.0106,.01,brass,[0,-.027,0],[0,0,0]);shell.tube(.003,.002,steel,[0,-.033,0],[0,0,0]);
  const spent=shell.finish('Ejected hull / red polymer and brass base');spent.visible=false;root.add(spent);
  root.userData.animate = age => {
    const pull=THREE.MathUtils.smoothstep(age,.15,.33)*(1-THREE.MathUtils.smoothstep(age,.38,.61));
    pumpGroup.position.z=pull*.09;boltGroup.position.z=pull*.045;
    const t=age-.26;spent.visible=t>=0&&t<.48;
    spent.position.set(.075+t*.66,.09+t*.63-t*t*2.2,-.14+t*.16);spent.rotation.set(t*15,t*9,t*18);
  };
  root.visible=false;return root;
}
