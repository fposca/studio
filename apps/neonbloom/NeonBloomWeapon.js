import * as THREE from 'three';
import { combatSoftTexture } from '../neonkart/kartCombatGeometry.js';
import { weaponSurface, weaponReflectionMap } from '../neonkart/kartWeaponMaterials.js';
import { createBloomChromeReflections } from './NeonBloomWeaponFinishes.js';
import { createBloomPistolModel } from './NeonBloomPistolModel.js';
import { createBloomShotgunModel } from './NeonBloomShotgunModel.js';
import { createFlamethrowerModel } from '../neonkart/KartFlamethrowerModel.js';
import { createBloomLauncherModel } from './NeonBloomLauncherModel.js';
import { createBloomChainsawModel } from './NeonBloomChainsawModel.js';
import { createBloomMachineGunModel } from './NeonBloomMachineGunModel.js';
import { createBloomPlasmaModel } from './NeonBloomPlasmaModel.js';
import { createBloomGrenadeModel } from './NeonBloomGrenadeModel.js';

export const BLOOM_WEAPON_STYLE = {
  pistol: { muzzle: [0, .096, -.37], pose: [.28, -.3, -.66], recoil: .7, color: 0x65f4eb },
  shotgun: { muzzle: [0, .105, -.95], pose: [.34, -.36, -.99], recoil: 1.25, color: 0xffbb63 },
  rocketLauncher: { muzzle: [0, .16, -1.045], pose: [.39, -.37, -.96], recoil: 1.65, color: 0xff668f },
  grenade: { muzzle: [0, .005, 0], pose: [.3, -.31, -.67], recoil: .35, color: 0xffbf75 },
  flamethrower: { muzzle: [0, .12, -.913], pose: [.38, -.34, -.72], recoil: .12, color: 0xff823d },
  chainsaw: { muzzle: [.084, .065, -1.55], pose: [.43, -.43, -.84], recoil: .13, color: 0xffc579 },
  machineGun: { muzzle: [0, .13, -1.075], pose: [.35, -.36, -1.02], recoil: .6, color: 0xffdf8d },
  laser: { muzzle: [0, .13, -.93], pose: [.37, -.55, -1.03], recoil: 1.6, color: 0x72ff9d },
};

// NeonBloom owns these models; static mechanical parts are merged by material.
export class NeonBloomWeapon {
  constructor() {
    this.resources = new Set();
    const keep = r => { this.resources.add(r); return r; };
    this.root = new THREE.Group(); this.root.name = 'NeonBloom / weapon';
    this.body = new THREE.Group(); this.root.add(this.body);
    const grain = weaponSurface(keep), gripMap = weaponSurface(keep, true), envMap = weaponReflectionMap(keep);
    const metal = (color, roughness = .36, metalness = .75) => keep(new THREE.MeshStandardMaterial({
      color, roughness, metalness, envMap, envMapIntensity: .95, roughnessMap: grain, bumpMap: grain, bumpScale: .0003,
    }));
    const m = this.materials = {
      chromeEnvMap: createBloomChromeReflections(keep),
      steel: metal(0x74858c), edge: metal(0xbccacf, .27), dark: metal(0x1b2730, .48),
      paint: metal(0x465962, .43, .45), brass: metal(0xbd9853, .32), rose: metal(0x953952, .4, .4),
      black: keep(new THREE.MeshStandardMaterial({ color: 0x070d12, roughness: .93 })),
      grip: keep(new THREE.MeshStandardMaterial({ color: 0x151e24, roughness: .83, bumpMap: gripMap, bumpScale: .0012 })),
      cyan: keep(new THREE.MeshStandardMaterial({ color: 0x6ef7ec, emissive: 0x33d9d0, emissiveIntensity: 1.5, roughness: .3 })),
      amber: keep(new THREE.MeshStandardMaterial({ color: 0xffc76b, emissive: 0xf18f2a, emissiveIntensity: .8, roughness: .4 })),
    };
    const label = (parent, title, detail, pos, size = [.17, .043], side = -1) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#bdcbd0'; ctx.font = 'bold 49px Arial'; ctx.fillText(title, 12, 57);
      ctx.fillStyle = '#6ef2df'; ctx.font = '21px monospace'; ctx.fillText(detail, 14, 100);
      const map = keep(new THREE.CanvasTexture(c)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      const mat = keep(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -1 }));
      const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(...size)), mat);
      mesh.rotation.y = side * Math.PI / 2; mesh.position.fromArray(pos); parent.add(mesh);
    };
    const pistol=createBloomPistolModel(keep,m);
    this.slide=pistol.userData.slide;

    const shotgun=createBloomShotgunModel(keep,m);

    const rocket=createBloomLauncherModel(keep,m);

    const grenade=createBloomGrenadeModel(keep,m);

    // Reuse the machined, vented model and instrument atlas from NeonKart.
    const flame=createFlamethrowerModel(keep);
    flame.name='PYRO / industrial twin-reservoir flamethrower';
    const animateFlame=flame.userData.animate;
    const nozzleJet=flame.getObjectByName('Jet / animated flame at nozzle');
    flame.userData.animate=(age,clock=age)=>{
      animateFlame(age<.16?.18:10,clock);
      // The world-space stream owns the main flame; keep the blue pilot on the model.
      nozzleJet.visible=false;
    };
    label(flame,'PYRO / 06','NEONBLOOM // THERMAL',[-.066,.095,-.14],[.15,.032]);

    const chainsaw=createBloomChainsawModel(keep,m);

    const machineGun=createBloomMachineGunModel(keep,m);

    const laser=createBloomPlasmaModel(keep,m);

    this.models = { pistol, shotgun, rocketLauncher: rocket, grenade, flamethrower:flame, chainsaw, machineGun, laser }; this.body.add(...Object.values(this.models));

    const soft = combatSoftTexture(keep);
    this.flashMaterial = keep(new THREE.SpriteMaterial({ map: soft, color: 0xffc16b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.flash = new THREE.Sprite(this.flashMaterial); this.body.add(this.flash);
    this.smoke = Array.from({ length: 3 }, () => {
      const sprite = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: soft, color: 0x96a6b1, transparent: true, opacity: 0, depthWrite: false })));
      this.body.add(sprite); return sprite;
    });
    this.casing = new THREE.Mesh(keep(new THREE.CylinderGeometry(.009, .009, .033, 10)), m.brass); this.body.add(this.casing);
    this.time = 0; this.shotAge = 10; this.recoil = 0; this.swap = 0; this.setType('pistol');
    this.update(0);
  }
  setType(type) {
    if (!this.models[type] || type === this.type) return;
    this.models[this.type]?.userData.animate?.(10);
    this.type = type; this.style = BLOOM_WEAPON_STYLE[type];
    for (const [id, model] of Object.entries(this.models)) model.visible = id === type;
    this.shotAge = 10; this.recoil = 0; this.swap = .18;
    this.root.name = 'NeonBloom / ' + this.models[type].name;
  }
  setUpgrades(upgrades={}) {
    this.models.shotgun.userData.setReinforced(!!upgrades.shotgunPower);
    this.root.name='NeonBloom / '+this.models[this.type].name;
  }
  shoot() { this.shotAge = 0; this.recoil = this.style.recoil; }
  poseFirstPerson(walk, speed) {
    this.root.position.fromArray(this.style.pose);
    this.root.position.y += Math.sin(walk * 2.8) * Math.min(.018, speed * .003);
    this.root.position.x += Math.cos(walk * 1.4) * Math.min(.012, speed * .002);
    if(this.type==='pistol')this.root.rotation.set(.015,.18,-.018);
    else if(this.type==='shotgun')this.root.rotation.set(.015,.18,-.02);
    else if(this.type==='rocketLauncher')this.root.rotation.set(.035,.26,-.035);
    else if(this.type==='chainsaw')this.root.rotation.set(.22,.62,-.1);
    else if(this.type==='machineGun')this.root.rotation.set(.02,.22,-.025);
    else if(this.type==='laser')this.root.rotation.set(.015,.16,-.015);
    else if(this.type==='grenade')this.root.rotation.set(.06,-.32,-.13);
    else this.root.rotation.set(-.045,.14,-.025);
    this.root.scale.setScalar(this.type==='pistol'?1.18:this.type==='shotgun'?1.12:this.type==='chainsaw'?1.06:this.type==='rocketLauncher'?1.04:this.type==='machineGun'?1.08:this.type==='laser'?1.05:1.2);
  }
  update(dt) {
    this.time += dt; this.shotAge += dt; this.swap = Math.max(0, this.swap - dt);
    this.recoil *= Math.exp(-dt * 15);
    this.body.position.set(0, -this.swap * .6, this.recoil * .065);
    this.body.rotation.x = this.recoil * .085;
    this.models[this.type].userData.animate?.(this.shotAge, this.time);
    const muzzle = this.style.muzzle;
    this.flash.position.fromArray(muzzle); this.flash.visible = !['chainsaw','flamethrower','laser','grenade'].includes(this.type) && this.shotAge < .055;
    this.flash.scale.setScalar((this.type === 'pistol' ? .22 : .44) * (1 + this.recoil * .3));
    this.flashMaterial.rotation = this.time * 19;
    this.casing.visible = this.type === 'pistol' && this.shotAge >= .025 && this.shotAge < .4;
    const a = this.shotAge;
    this.casing.position.set(.04 + a * .85, .105 + a * .7 - a * a * 2.8, -.145 + a * .2);
    this.casing.rotation.set(a * 20, a * 11, a * 16);
    for (let i = 0; i < this.smoke.length; i++) {
      const s = this.smoke[i], age = a - i * .045;
      s.visible = !['chainsaw','flamethrower','laser','grenade'].includes(this.type) && age > 0 && age < .5; s.position.fromArray(muzzle);
      s.position.y += age * .17; s.position.z -= age * .12;
      s.scale.setScalar(.06 + Math.max(0, age) * .22); s.material.opacity = Math.max(0, .25 * (1 - age / .5));
    }
  }
  reset() { this.shotAge = 10; this.recoil = 0; this.swap = 0; this.update(0); }
  dispose() { this.root.removeFromParent(); for (const resource of this.resources) resource.dispose(); this.resources.clear(); }
}
