import { personalWeaponModels } from './KartPersonalWeaponModels.js';
import { FOOT_WEAPONS } from './kartFootWeapons.js';
import * as THREE from 'three';
import { createAbyssWeapon } from './KartPremiumModels.js';
import { combatBuilder, combatSurface, combatSoftTexture } from './kartCombatGeometry.js';

// One model serves the animated character's hand and the close first-person view.
export class KartHandWeapon {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'Neonboy / NB-09 sidearm';
    this.resources = new Set(); const keep = r => { this.resources.add(r); return r; };
    const grain = combatSurface('metal', keep), rubber = combatSurface('grip', keep);
    const metal = (color, roughness = .34, metalness = .65) => keep(new THREE.MeshStandardMaterial({
      color, metalness, roughness, bumpMap: grain, bumpScale: .00045, roughnessMap: grain,
      emissive: color, emissiveIntensity: .035,
    }));
    const steel = metal(0x738999), frame = metal(0x283947, .48, .42), dark = metal(0x111c25, .6, .3);
    const silver = metal(0xbacbd0, .3, .76), brass = metal(0xbe924c, .4, .7);
    const grip = keep(new THREE.MeshStandardMaterial({ color: 0x1c252c, roughness: .85, metalness: .06, bumpMap: rubber, bumpScale: .0018 }));
    this.glow = keep(new THREE.MeshStandardMaterial({ color: 0x8dfff1, emissive: 0x42d8c8, emissiveIntensity: .85, roughness: .3, metalness: .25 }));
    this.personal = personalWeaponModels(keep, { steel, frame, dark, silver, brass, grip });
    this.root.add(...Object.values(this.personal));
    this.standard = new THREE.Group(); this.root.add(this.standard);
    const b = combatBuilder(keep);
    b.box([.138, .068, .35], frame, [0, -.012, -.095], undefined, .015);
    b.box([.105, .23, .135], grip, [0, -.154, .047], [-.24, 0, 0], .023);
    b.box([.123, .035, .155], dark, [0, -.275, .074], [-.24, 0, 0]);
    b.box([.085, .008, .11], silver, [0, -.295, .078]);
    for (const side of [-1, 1]) {
      b.box([.012, .168, .105], grip, [side * .054, -.15, .052], [-.24, 0, 0], .01);
      for (const y of [-.09, -.217]) {
        b.tube(.012, .008, silver, [side * .064, y, .057], [0, 0, Math.PI / 2]);
        b.box([.009, .003, .016], dark, [side * .069, y, .057]);
      }
      b.box([.012, .015, .07], silver, [side * .073, -.006, -.035]);
      b.box([.012, .011, .065], this.glow, [side * .073, -.034, -.164]);
    }
    // Open trigger guard with an actual curved trigger and under-barrel mounting rail.
    const guard = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -.023, -.2), new THREE.Vector3(0, -.115, -.185), new THREE.Vector3(0, -.126, -.065), new THREE.Vector3(0, -.047, -.018)]);
    b.part(new THREE.TubeGeometry(guard, 18, .012, 6, false), frame);
    const trigger = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -.036, -.092), new THREE.Vector3(0, -.067, -.11), new THREE.Vector3(0, -.097, -.096)]);
    b.part(new THREE.TubeGeometry(trigger, 10, .008, 6, false), silver);
    for (let i = 0; i < 5; i++) b.box([.11, .015, .016], dark, [0, -.053, -.21 - i * .022]);
    b.tube(.033, .36, dark, [0, .07, -.205]);
    b.tube(.031, .035, silver, [0, .07, -.392]);
    b.tube(.022, .002, dark, [0, .07, -.411]);
    b.ring(.025, .004, steel, [0, .07, -.413]);
    this.standard.add(b.finish('Receiver / textured grip, trigger, mounting rail'));
    const s = combatBuilder(keep);
    s.box([.132, .105, .45], steel, [0, .075, -.145], undefined, .019);
    s.box([.094, .022, .41], dark, [0, .135, -.144]);
    s.box([.035, .008, .36], frame, [0, .15, -.14]);
    s.box([.092, .066, .008], dark, [0, .071, .083], undefined, .009);
    s.box([.063, .043, .008], frame, [0, .071, .089], undefined, .007);
    s.tube(.006, .003, brass, [0, .075, .095]);
    for (const side of [-1, 1]) {
      s.tube(.005, .003, silver, [side * .025, .054, .095]);
      s.box([.013, .003, .003], silver, [side * .021, .088, .095], undefined, .001);
    }
    // Ejection port, rear serrations, recessed panels and fibre-optic sights.
    s.box([.007, .037, .085], dark, [.068, .09, -.055]);
    s.box([.008, .009, .064], silver, [.073, .073, -.055]);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) s.box([.009, .068, .007], dark, [side * .068, .074, .048 - i * .013], [.1, 0, 0]);
      s.box([.008, .038, .156], frame, [side * .068, .071, -.218], undefined, .005);
      s.box([.009, .008, .112], this.glow, [side * .074, .075, -.224], undefined, .002);
      for (let i = 0; i < 3; i++) s.box([.009, .019, .004], silver, [side * .075, .058, -.174 - i * .016], [0, 0, side * .18], .001);
      s.box([.018, .024, .029], dark, [side * .038, .158, .025]);
      s.box([.007, .007, .008], this.glow, [side * .038, .163, .046], undefined, .002);
    }
    s.box([.023, .03, .03], dark, [0, .16, -.327]);
    s.box([.01, .012, .032], this.glow, [0, .17, -.327], undefined, .003);
    this.slide = s.finish('Machined slide / three-dot sights'); this.standard.add(this.slide);
    const smg = combatBuilder(keep);
    smg.tube(.037, .31, dark, [0, .07, -.48]);
    smg.tube(.044, .08, steel, [0, .07, -.63]);
    smg.tube(.029, .003, dark, [0, .07, -.672]);
    for (const side of [-1, 1]) {
      smg.box([.018, .095, .18], frame, [side * .065, .043, -.41]);
      for (let i = 0; i < 5; i++) smg.box([.021, .045, .014], dark, [side * .07, .047, -.35 - i * .03]);
    }
    smg.box([.082, .17, .07], grip, [0, -.11, -.38], [.16, 0, 0], .015);
    this.smg = smg.finish('Burst barrel / ventilated handguard'); this.standard.add(this.smg);
    const a = combatBuilder(keep);
    a.tube(.095, .66, steel, [0, .1, -.265]);
    a.tube(.075, .006, dark, [0, .1, -.601]);
    for (const z of [-.57, -.13, .04]) a.ring(.097, .013, dark, [0, .1, z]);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      a.box([.025, .018, .27], frame, [Math.cos(angle) * .099, .1 + Math.sin(angle) * .099, -.36], [0, 0, angle]);
    }
    for (const side of [-1, 1]) {
      a.box([.027, .048, .2], dark, [side * .112, .1, -.22]);
      a.box([.03, .016, .16], this.glow, [side * .127, .103, -.22]);
      a.tube(.028, .23, brass, [side * .075, -.01, -.25]);
    }
    this.attachment = a.finish('Heavy attachment / heat shield and energy cells'); this.standard.add(this.attachment);
    this.abyss = { water: createAbyssWeapon('water', keep), harpoon: createAbyssWeapon('harpoon', keep) };
    this.root.add(this.abyss.water, this.abyss.harpoon);
    const flashMat = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { tint: { value: new THREE.Color(0xffd58b) } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv; uniform vec3 tint; void main(){vec2 p=vUv*2.-1.;float r=length(p);float a=atan(p.y,p.x);float rays=pow(abs(cos(a*3.)),10.);float core=exp(-r*r*22.);float halo=pow(max(0.,1.-r),2.)*(.14+rays*.86);float alpha=core+halo;if(alpha<.01)discard;gl_FragColor=vec4(mix(tint,vec3(1.),core),alpha);}',
    }));
    this.flash = new THREE.Group(); this.root.add(this.flash);
    const flashGeo = keep(new THREE.PlaneGeometry(.28, .28));
    const flare = new THREE.Mesh(flashGeo, flashMat); this.flash.add(flare);
    this.flashMaterial = flashMat;
    const coreMat = keep(new THREE.MeshBasicMaterial({ color: 0xfff4cb, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const core = new THREE.Mesh(keep(new THREE.SphereGeometry(.045, 10, 6)), coreMat); core.scale.set(.7, .7, 2.7); this.flash.add(core);
    const smokeMap = combatSoftTexture(keep);
    this.smoke = Array.from({ length: 3 }, () => {
      const material = keep(new THREE.SpriteMaterial({ map: smokeMap, color: 0x9faeb6, transparent: true, opacity: 0, depthWrite: false }));
      const sprite = new THREE.Sprite(material); this.root.add(sprite); return sprite;
    });
    this.casing = new THREE.Mesh(keep(new THREE.CylinderGeometry(.008, .008, .03, 8)), brass); this.root.add(this.casing);
    this.time = 0; this.recoil = 0; this.shotAge = 10; this.muzzleZ = -.43; this.setType('pistol'); this.update(0);
  }
  setType(type) {
    if (this.type === type) return;
    this.personal[this.type]?.userData.animate?.(10);
    const abyss = Boolean(this.abyss[type]); this.standard.visible = !abyss && !this.personal[type];
    for (const [id, model] of Object.entries(this.personal)) model.visible = id === type;
    for (const [id, model] of Object.entries(this.abyss)) model.visible = id === type;
    this.type = type; this.root.userData.personalWeapon = Boolean(this.personal[type]); this.attachment.visible = ['bazooka', 'fire', 'snow'].includes(type);
    this.attachment.scale.setScalar(type === 'bazooka' ? 1.35 : 1);
    this.smg.visible = type === 'shrapnel';
    this.muzzleZ = type === 'harpoon' ? -1.18 : type === 'water' ? -.8 : type === 'bazooka' ? -.84 : this.attachment.visible ? -.63 : type === 'shrapnel' ? -.69 : -.43;
    if (this.personal[type]) this.muzzleZ = type === 'shotgun' ? -.934 : type === 'flamethrower' ? -.913 : -.86;
    this.muzzleY = this.personal[type] ? (type === 'rocketLauncher' ? .16 : type === 'shotgun' ? .105 : .12) : abyss || this.attachment.visible ? .11 : .07;
    this.flashMaterial.uniforms.tint.value.setHex(abyss || type === 'snow' ? 0x8bffff : 0xffbd62);
    const accent = type === 'fire' ? 0xff8b45 : type === 'bazooka' ? 0xffca66 : 0x69eddf;
    this.glow.color.setHex(accent); this.glow.emissive.setHex(accent);
  }
  shoot() { this.recoil = FOOT_WEAPONS[this.type]?.recoil || 1; this.shotAge = 0; this.flash.rotation.z = this.time * 17; }
  update(dt) {
    this.time += dt; this.shotAge += dt;
    this.recoil *= Math.exp(-dt * 17); if (this.recoil < .001) this.recoil = 0;
    this.slide.position.z = this.recoil * .048;
    for (const model of Object.values(this.abyss)) { model.position.z = this.recoil * .045; model.userData.energy.color.setHex(0x68f6ec).multiplyScalar(.88 + Math.sin(this.time * 2.7) * .12); }
    this.flash.visible = this.type !== 'flamethrower' && this.shotAge < .065;
    for (const model of Object.values(this.personal)) model.position.z = this.recoil * .035;
    this.personal[this.type]?.userData.animate?.(this.shotAge, this.time);
    this.flash.position.set(0, this.muzzleY, this.muzzleZ - .035);
    this.flash.scale.setScalar(.8 + this.recoil * .5);
    const ballistic = ['pistol', 'shrapnel', 'shotgun'].includes(this.type);
    for (let i = 0; i < this.smoke.length; i++) {
      const p = this.smoke[i], age = this.shotAge - i * .04;
      p.visible = ballistic && age > 0 && age < .5;
      p.position.set(Math.sin(age * 9 + i) * age * .035, this.muzzleY + age * .14, this.muzzleZ - age * .04);
      p.scale.setScalar(.065 + Math.max(0, age) * .2); p.material.opacity = Math.max(0, .2 * (1 - age / .5));
    }
    this.casing.scale.setScalar(this.type === 'shotgun' ? 1.8 : 1);
    this.casing.visible = ballistic && this.type !== 'shotgun' && this.shotAge < .42;
    const age = this.shotAge;
    this.casing.position.set(.085 + age * .85, .09 + age * .65 - age * age * 2.6, -.08 + age * .18);
    this.casing.rotation.set(age * 22, age * 12, age * 18);
  }
  reset() { this.recoil = 0; this.shotAge = 10; this.update(0); }
  dispose() { this.root.removeFromParent(); this.resources.forEach(r => r.dispose()); this.resources.clear(); }
}
