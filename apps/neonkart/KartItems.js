import { FOOT_WEAPONS, footVolley } from './kartFootWeapons.js';
import { createHarpoonProjectile } from './KartPremiumModels.js';
import * as THREE from "three";
import { ORB_CONFIG } from "./kartCoinPerks.js";
import { KartOrbVisual } from "./KartOrbVisual.js";
import { KartWeaponEffects } from "./KartWeaponEffects.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sampleTrack, canDrive } from "./track.js";
import { CRATE_RESPAWN_SECONDS, CRATE_HEIGHT, ITEM_TYPES, KartItemInventory, crateStations, crateHitTime, segmentSphereHit, segmentBarrierHit, blastHits } from "./kartItemRules.js";

function crateTexture() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d"), gradient = c.createLinearGradient(0, 0, 256, 256);
  gradient.addColorStop(0, "#1a344d"); gradient.addColorStop(1, "#0c1226");
  c.fillStyle = gradient; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = "#43637e"; c.lineWidth = 2;
  for (let i = 24; i < 256; i += 24) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke(); }
  c.strokeStyle = "#68f3e9"; c.lineWidth = 5; c.strokeRect(15, 15, 226, 226);
  c.fillStyle = "#0b172b"; c.fillRect(51, 40, 154, 163);
  c.textAlign = "center"; c.shadowColor = "#6eeafa"; c.shadowBlur = 15;
  c.font = "bold 150px sans-serif"; c.fillStyle = "#efffff"; c.fillText("?", 128, 177); c.shadowBlur = 0;
  c.font = "bold 12px sans-serif"; c.fillStyle = "#96d4e4"; c.fillText("NEONKART / SUPPLY", 128, 226);
  for (const x of [24, 215]) for (const y of [24, 215]) { c.fillStyle = "#ffb9f5"; c.fillRect(x, y, 17, 17); }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}

export class KartItems {
  constructor(scene, { onReward, onTargetHit, onSound, onMineDrop, onBlast, circuit = 'city' }) {
    this.scene = scene; this.onReward = onReward; this.onTargetHit = onTargetHit; this.onSound = onSound; this.weaponPower = 1;
    this.onMineDrop = onMineDrop; this.onBlast = onBlast;
    this.inventory = new KartItemInventory(); this.clock = 0;
    this.root = new THREE.Group(); this.root.name = "NeonKart / supplies and weapons"; scene.add(this.root);
    this.geometries = new Set(); this.materials = new Set(); this.textures = new Set();
    const geo = g => { this.geometries.add(g); return g; };
    const mat = m => { this.materials.add(m); return m; };
    const texture = crateTexture(); this.textures.add(texture);
    const hullMaterial = mat(new THREE.MeshStandardMaterial({ color: 0x354564, roughness: .3, metalness: .7 }));
    const faceMaterial = mat(new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    const trimMaterial = mat(new THREE.MeshBasicMaterial({ color: 0x72eee9, toneMapped: false }));
    const haloMaterial = mat(new THREE.MeshBasicMaterial({ color: 0xba87ff, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending }));
    const floorMaterial = mat(new THREE.MeshBasicMaterial({ color: 0x6eeadd, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide }));
    const hull = geo(new RoundedBoxGeometry(1.5, 1.5, 1.5, 2, .11));
    const faces = [];
    for (let side = 0; side < 4; side++) {
      const plane = new THREE.PlaneGeometry(1.22, 1.22); plane.translate(0, 0, .756); plane.rotateY(side * Math.PI / 2); faces.push(plane);
    }
    for (const sign of [-1, 1]) {
      const plane = new THREE.PlaneGeometry(1.22, 1.22);
      plane.rotateX(-sign * Math.PI / 2); plane.translate(0, sign * .756, 0); faces.push(plane);
    }
    const faceGeometry = geo(mergeGeometries(faces)); faces.forEach(g => g.dispose());
    const rails = [];
    for (const axis of [0, 1, 2]) for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const dimensions = [.036, .036, .036]; dimensions[axis] = 1.34;
      const p = [0, 0, 0]; p[(axis + 1) % 3] = a * .69; p[(axis + 2) % 3] = b * .69;
      const rail = new THREE.BoxGeometry(...dimensions); rail.translate(...p); rails.push(rail);
    }
    const railGeometry = geo(mergeGeometries(rails)); rails.forEach(g => g.dispose());
    const haloGeometry = geo(new THREE.TorusGeometry(1.04, .025, 6, 32));
    const floorGeometry = geo(new THREE.RingGeometry(1.14, 1.22, 32));
    this.crates = [];
    for (const { station, progress, lane, reward } of crateStations(circuit)) {
      const { position } = sampleTrack(progress, lane);
      const body = new THREE.Group();
      body.add(new THREE.Mesh(hull, hullMaterial), new THREE.Mesh(faceGeometry, faceMaterial), new THREE.Mesh(railGeometry, trimMaterial));
      const halo = new THREE.Mesh(haloGeometry, haloMaterial); halo.rotation.x = Math.PI / 2; halo.position.y = -.76; body.add(halo);
      const marker = new THREE.Mesh(floorGeometry, floorMaterial); marker.rotation.x = -Math.PI / 2; marker.position.set(position.x, .055, position.z);
      this.root.add(body, marker);
      this.crates.push({ x: position.x, y: CRATE_HEIGHT, previousY: CRATE_HEIGHT, z: position.z, phase: station + lane * .2, reward, body, marker, cooldown: 0 });
    }
    // One reusable guide highlights the lined-up supply in either camera.
    const guideCanvas = document.createElement("canvas"); guideCanvas.width = guideCanvas.height = 256;
    const guide = guideCanvas.getContext("2d");
    guide.strokeStyle = "#d9fff1"; guide.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      guide.beginPath(); guide.arc(128, 128, 109, i * Math.PI / 2 + .12, (i + 1) * Math.PI / 2 - .12); guide.stroke();
    }
    guide.lineWidth = 9; guide.lineCap = "round"; guide.lineJoin = "round";
    for (const y of [82, 114]) { guide.beginPath(); guide.moveTo(94, y + 22); guide.lineTo(128, y); guide.lineTo(162, y + 22); guide.stroke(); }
    guide.fillStyle = "#fff9c7"; guide.font = "bold 24px sans-serif"; guide.textAlign = "center"; guide.fillText("PAS\u00c1", 128, 183);
    const guideTexture = new THREE.CanvasTexture(guideCanvas); guideTexture.colorSpace = THREE.SRGBColorSpace; this.textures.add(guideTexture);
    this.aimMarker = new THREE.Mesh(geo(new THREE.PlaneGeometry(3.4, 3.4)), mat(new THREE.MeshBasicMaterial({ map: guideTexture, transparent: true, depthWrite: false, toneMapped: false })));
    this.aimMarker.rotation.x = -Math.PI / 2; this.aimMarker.name = "Caja / zona de recoleccion";
    const frameBox = new THREE.BoxGeometry(1.65, 1.65, 1.65);
    this.focusFrame = new THREE.LineSegments(geo(new THREE.EdgesGeometry(frameBox)), mat(new THREE.LineBasicMaterial({ color: 0xffdc65, toneMapped: false })));
    frameBox.dispose(); this.focusFrame.name = "Caja / objetivo alineado";
    this.root.add(this.aimMarker, this.focusFrame);
    this.rewardMaterials = {};
    for (const [type, config] of Object.entries(ITEM_TYPES)) {
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
      const c = canvas.getContext("2d");
      c.fillStyle = "#0b1a2be8"; c.beginPath(); c.roundRect(7, 7, 242, 242, 28); c.fill();
      c.strokeStyle = config.color; c.lineWidth = 5; c.stroke();
      c.save(); c.translate(128, 108); c.fillStyle = config.color;
      c.shadowColor = config.color; c.shadowBlur = 15; c.beginPath();
      if (type === "health") {
        c.moveTo(0, 56); c.bezierCurveTo(-100, 0, -48, -78, 0, -33); c.bezierCurveTo(48, -78, 100, 0, 0, 56);
      } else if (type === "water" || type === "fire") {
        c.moveTo(0, -65); c.bezierCurveTo(20, -20, 58, 6, 42, 39); c.bezierCurveTo(19, 78, -57, 59, -47, 13);
        c.bezierCurveTo(-40, -14, -12, -25, 0, -65);
      } else if (type === "mine") {
        c.ellipse(0, 17, 60, 29, 0, 0, Math.PI * 2);
        c.rect(-42, -10, 84, 25); c.rect(-8, -50, 16, 30); c.rect(-8, -12, 16, 12);
      } else if (type === "bazooka") {
        c.moveTo(0, -65); c.lineTo(-23, -27); c.lineTo(-23, 48); c.lineTo(-44, 66);
        c.lineTo(44, 66); c.lineTo(23, 48); c.lineTo(23, -27); c.closePath();
      } else if (type === "boost") {
        c.moveTo(14, -66); c.lineTo(-43, 12); c.lineTo(-4, 12); c.lineTo(-17, 68); c.lineTo(48, -16); c.lineTo(10, -16);
      } else {
        for (let i = -1; i <= 1; i++) { c.moveTo(i * 32 - 10, 45); c.lineTo(i * 32 - 10, -32); c.lineTo(i * 32, -50); c.lineTo(i * 32 + 10, -32); c.lineTo(i * 32 + 10, 45); c.closePath(); }
      }
      c.fill(); c.restore();
      c.textAlign = "center"; c.fillStyle = "#f1ffff"; c.font = "bold 22px sans-serif";
      c.fillText(type === "health" ? "+1 VIDA" : config.name, 128, 207);
      c.font = "bold 14px sans-serif"; c.fillStyle = config.color;
      c.fillText(type === "boost" ? "6 SEGUNDOS" : config.charges ? `${config.charges} ${type === "mine" ? "MINAS" : config.charges === 1 ? "USO" : "DISPAROS"}` : "ENERGIA", 128, 232);
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; this.textures.add(texture);
      this.rewardMaterials[type] = mat(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
    }
    this.popups = [];
    this.blastEffects = [];
    this.projectiles = [];
    this.projectileGeometry = geo(new THREE.IcosahedronGeometry(1, 1));
    this.projectileMaterials = {};
    this.premiumResources = [];
    this.harpoonTemplate = createHarpoonProjectile(r => { this.premiumResources.push(r); return r; });
    for (const type of ["shrapnel", "pistol"]) this.projectileMaterials[type] = mat(new THREE.MeshBasicMaterial({ color: ITEM_TYPES[type].hex, toneMapped: false }));
    this.whiteMaterial = mat(new THREE.MeshBasicMaterial({ color: 0xeaffff, toneMapped: false }));
    this.rocketBody = geo(new THREE.CylinderGeometry(.18, .25, 1.25, 12));
    this.rocketNose = geo(new THREE.ConeGeometry(.25, .52, 12));
    this.rocketFin = geo(new THREE.BoxGeometry(.1, .43, .38));
    this.rocketMetal = mat(new THREE.MeshStandardMaterial({ color: 0x262c38, metalness: .82, roughness: .27 }));
    this.rocketAccent = mat(new THREE.MeshBasicMaterial({ color: 0xffbd65, toneMapped: false }));
    this.rocketHot = mat(new THREE.MeshBasicMaterial({ color: 0xff5e29, toneMapped: false }));
    this.blastRing = geo(new THREE.RingGeometry(.94, 1.08, 48));
    this.blastCore = geo(new THREE.SphereGeometry(1, 16, 10));
    this.blastRingBase = mat(new THREE.MeshBasicMaterial({ color: 0xffa34f, transparent: true, opacity: .72,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    this.blastCoreBase = mat(new THREE.MeshBasicMaterial({ color: 0xffd58b, transparent: true, opacity: .55,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));

    // Fixed particle pool: fragments, sparks, water spray and boost exhaust.
    this.particleMesh = new THREE.InstancedMesh(geo(new THREE.IcosahedronGeometry(1, 0)), mat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })), 260);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.particleMesh.frustumCulled = false;
    this.particleMesh.count = 0; this.root.add(this.particleMesh); this.particles = [];
    this.dummy = new THREE.Object3D(); this.color = new THREE.Color();
    this.previous = new THREE.Vector3(); this.next = new THREE.Vector3(); this.target = new THREE.Vector3();
    this.exhaust = new THREE.Group(); this.root.add(this.exhaust);
    for (const side of [-1, 1]) {
      const flame = new THREE.Mesh(geo(new THREE.ConeGeometry(.24, 1.7, 12)), mat(new THREE.MeshBasicMaterial({ color: 0x6affec, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      flame.rotation.x = Math.PI / 2; flame.position.set(side * .52, .5, 1.9); this.exhaust.add(flame);
    }
    this.effects = new KartWeaponEffects(this.root);
    this.orbVisual = new KartOrbVisual(this.root);
    this.reset();
  }

  reset() {
    this.inventory.reset(); this.orbVisual.reset(); this.clock = 0; this.emission = 0; this.effects.reset();
    this.targetHint = null; this.aimMarker.visible = this.focusFrame.visible = false;
    for (const box of this.crates) {
      box.cooldown = 0; box.y = box.previousY = CRATE_HEIGHT; box.body.visible = true; box.marker.visible = true;
      box.body.position.set(box.x, box.y, box.z); box.body.scale.setScalar(1); box.body.rotation.set(0, 0, 0);
    }
    for (const popup of this.popups) { popup.sprite.removeFromParent(); popup.sprite.material.dispose(); }
    this.popups.length = 0;
    for (const blast of this.blastEffects) {
      blast.ring.removeFromParent(); blast.core.removeFromParent();
      blast.ring.material.dispose(); blast.core.material.dispose();
    }
    this.blastEffects.length = 0;
    for (const shot of this.projectiles) shot.mesh.removeFromParent();
    this.projectiles.length = 0; this.particles.length = 0; this.particleMesh.count = 0; this.exhaust.visible = false;
  }

  tick(dt) {
    this.inventory.update(dt); this.clock += dt;
    for (const box of this.crates) {
      box.cooldown = Math.max(0, box.cooldown - dt);
      box.body.visible = box.cooldown === 0; box.marker.visible = box.cooldown === 0;
      box.previousY = box.y;
      box.y = CRATE_HEIGHT + Math.sin(this.clock * 2 + box.phase) * .04;
      box.body.position.y = box.y; box.body.rotation.y = this.clock * .55 + box.phase;
      const pulse = 1 + Math.sin(this.clock * 3 + box.phase) * .06; box.marker.scale.setScalar(pulse);
    }
  }

  updateTarget(position, heading, speed) {
    const fx = -Math.sin(heading), fz = -Math.cos(heading);
    let target = null, nearest = 32;
    for (const box of this.crates) {
      if (box.cooldown > 0) continue;
      const dx = box.x - position.x, dz = box.z - position.z;
      const ahead = dx * fx + dz * fz, side = dx * fz - dz * fx;
      if (ahead >= -.8 && ahead < nearest && Math.abs(side) < 1.65) { target = box; nearest = ahead; }
    }
    this.aimMarker.visible = this.focusFrame.visible = Boolean(target);
    if (!target) { this.targetHint = null; return; }
    const pickupDistance = Math.max(3.2, Math.abs(speed) * .35);
    const ready = nearest <= pickupDistance;
    this.targetHint = { distance: Math.max(0, Math.round(nearest)), ready };
    this.aimMarker.position.set(target.x, .075, target.z);
    this.aimMarker.rotation.z = -heading;
    this.aimMarker.material.color.setHex(ready ? 0xffdc65 : 0x70eee2);
    this.aimMarker.material.opacity = ready ? .94 : .65;
    this.focusFrame.position.copy(target.body.position); this.focusFrame.rotation.copy(target.body.rotation);
    this.focusFrame.material.color.setHex(ready ? 0xffdc65 : 0x70eee2);
    this.focusFrame.scale.setScalar(1 + Math.sin(this.clock * (ready ? 9 : 3)) * .035);
  }

  collect(previous, current, health, driverHeight, maxHealth = 3, trainingReward = null) {
    let target = null, firstTime = Infinity;
    for (const box of this.crates) {
      const time = crateHitTime(previous, current, box, driverHeight);
      if (time !== null && time < firstTime) { target = box; firstTime = time; }
    }
    if (!target) return null;
    target.cooldown = CRATE_RESPAWN_SECONDS; target.body.visible = false; target.marker.visible = false;
    this.aimMarker.visible = this.focusFrame.visible = false; this.targetHint = null;
    const reward = this.inventory.award(trainingReward || target.reward || this.inventory.draw(), health, maxHealth);
    this.burst(target.body.position, ITEM_TYPES[reward.type].hex, 44, 6.5);
    const sprite = new THREE.Sprite(this.rewardMaterials[reward.type].clone());
    sprite.position.copy(target.body.position); sprite.position.y += 1.45; sprite.scale.set(2, 2, 1); this.root.add(sprite);
    this.popups.push({ sprite, life: 1.3 });
    this.onSound("pickup"); this.onReward(reward); return reward;
  }

  fire(position, heading, speed, aim = null) {
    if (!aim?.pistol && !aim?.personalWeapon && this.inventory.weapon?.type === "mine") {
      if (this.inventory.cooldown > 0 || !this.onMineDrop?.(position, heading)) return false;
      this.inventory.fire(); return true;
    }
    const personal = FOOT_WEAPONS[aim?.personalWeapon];
    const type = personal ? (this.inventory.cooldown > 0 ? null : personal.projectile) : aim?.pistol ? (this.inventory.cooldown > 0 ? null : "pistol") : this.inventory.fire(); if (!type) return false;
    if (personal || type === "pistol") this.inventory.cooldown = personal?.cooldown || .4;
    const config = personal || ITEM_TYPES[type];
    const attackId = this.nextAttackId = (this.nextAttackId ?? 0) + 1;
    const volley = personal ? footVolley(aim.personalWeapon) : (type === "shrapnel" ? [-.1, -.05, 0, .05, .1] : [0]).map(yaw => ({ yaw, pitch: 0, delay: 0 }));
    const hits = new Set();
    for (const { yaw: angle, pitch, delay } of volley) {
      const direction = aim ? aim.direction.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle) : new THREE.Vector3(-Math.sin(heading + angle), 0, -Math.cos(heading + angle));
      if (pitch) direction.applyAxisAngle(new THREE.Vector3().crossVectors(direction, THREE.Object3D.DEFAULT_UP).normalize(), pitch);
      const start = aim ? aim.origin.clone() : position.clone().addScaledVector(direction, 1.9); if (!aim) start.y += .95;
      const mesh = type === "harpoon" ? this.harpoonTemplate.clone() : type === "pistol" || type === "shrapnel" || type === "bazooka" || type === "harpoon" ? new THREE.Group() : this.effects.createProjectile(type, direction);
      mesh.position.copy(start);
      if (type === "bazooka") {
        const body = new THREE.Mesh(this.rocketBody, this.rocketMetal); body.rotation.x = -Math.PI / 2;
        const nose = new THREE.Mesh(this.rocketNose, this.rocketAccent); nose.rotation.x = -Math.PI / 2; nose.position.z = -.87;
        const engine = new THREE.Mesh(this.rocketNose, this.rocketHot); engine.rotation.x = Math.PI / 2; engine.position.z = .8; engine.scale.setScalar(.6);
        mesh.add(body, nose, engine);
        for (const side of [-1, 1]) {
          const fin = new THREE.Mesh(this.rocketFin, this.rocketAccent); fin.position.set(side * .25, 0, .48); mesh.add(fin);
        }
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), direction);
      }
      if (type === "harpoon") {
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), direction);
      }
      if (type === "shrapnel" || type === "pistol") {
        mesh.add(new THREE.Mesh(this.projectileGeometry, this.projectileMaterials[type]));
        const hot = new THREE.Mesh(this.projectileGeometry, this.whiteMaterial); hot.scale.setScalar(.46); mesh.add(hot);
        mesh.scale.setScalar(.12);
      }
      this.root.add(mesh);
      mesh.visible = delay === 0;
      this.projectiles.push({ type, weaponType: aim?.personalWeapon || type, config, hits: personal ? hits : null, delay, attackId, mesh, direction, start, onFoot: Boolean(aim), travelled: 0, speed: config.speed + Math.max(0, speed) * .3, radius: config.radius * (personal ? 1 : this.weaponPower) });
      if (type === "shrapnel") this.burst(start, config.hex, 3, 2);
    }
    this.onSound(personal ? aim.personalWeapon : type === "harpoon" ? "shrapnel" : type); return true;
  }

  fireOrb(position, heading, speed, aim = null) {
    const direction = aim ? aim.direction.clone() : new THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading));
    const start = aim ? aim.origin.clone() : position.clone().addScaledVector(direction, 1.9); if (!aim) start.y += 1.2;
    const mesh = this.orbVisual.create(); mesh.position.copy(start); mesh.scale.setScalar(.85); this.root.add(mesh);
    const attackId = this.nextAttackId = (this.nextAttackId ?? 0) + 1;
    this.projectiles.push({ type: "orb", attackId, mesh, direction, start, onFoot: Boolean(aim), travelled: 0,
      speed: ORB_CONFIG.speed + Math.max(0, speed) * .3, radius: ORB_CONFIG.radius * this.weaponPower });
    this.onSound("orb"); return true;
  }

  updateProjectiles(dt, pedestrians, rivals = []) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const shot = this.projectiles[i], config = shot.config || (shot.type === "orb" ? ORB_CONFIG : ITEM_TYPES[shot.type]);
      let step = dt;
      if (shot.delay > 0) { step = Math.max(0, dt - shot.delay); shot.delay = Math.max(0, shot.delay - dt); if (!step) continue; shot.mesh.visible = true; }
      const hitType = shot.weaponType || shot.type;
      this.previous.copy(shot.mesh.position);
      const distance = Math.min(shot.speed * step, config.range - shot.travelled);
      this.next.copy(this.previous).addScaledVector(shot.direction, distance);
      // Sample the entire segment so even fast pellets stop at track barriers.
      let wallT = 1, blocked = false;
      for (let part = 1, parts = Math.max(1, Math.ceil(distance / .4)); part <= parts; part++) {
        const t = part / parts;
        if (!(shot.onFoot && this.footShotClear ? this.footShotClear(THREE.MathUtils.lerp(this.previous.x, this.next.x, t), THREE.MathUtils.lerp(this.previous.y, this.next.y, t), THREE.MathUtils.lerp(this.previous.z, this.next.z, t)) : canDrive(THREE.MathUtils.lerp(this.previous.x, this.next.x, t), THREE.MathUtils.lerp(this.previous.z, this.next.z, t), .05))) { wallT = t; blocked = true; break; }
      }
      let target = null, directRival = null, hitT = wallT;
      for (const ped of pedestrians) {
        if (ped.gone || ped.mode === "fall" || shot.hits?.has(ped)) continue;
        this.target.copy(ped.holder.position); this.target.y += ped.hitHeight ?? 1;
        const t = ped.kind === "agitators" ? segmentBarrierHit(this.previous, this.next, ped.holder.position, ped.tangent, ped.halfWidth) : segmentSphereHit(this.previous, this.next, this.target, shot.radius + (ped.hitRadius ?? .65));
        if (t !== null && t <= hitT) { target = ped; directRival = null; hitT = t; }
      }
      if (config.blastRadius || shot.onFoot) for (const rival of rivals) {
        if (shot.hits?.has(rival)) continue;
        this.target.copy(rival.root.position); this.target.y += .8;
        const t = segmentSphereHit(this.previous, this.next, this.target, shot.radius + 1.4);
        if (t !== null && t <= hitT) { target = null; directRival = rival; hitT = t; }
      }
      shot.mesh.position.copy(this.previous).lerp(this.next, hitT);
      shot.travelled += distance;
      if (shot.type === "fire") shot.mesh.scale.setScalar(1 + shot.travelled * .025);
      if (shot.type === "orb") {
        this.orbVisual.animate(shot.mesh, dt);
        const trailCount = Math.min(6, Math.max(1, Math.ceil(distance * .8)));
        for (let tail = 0; tail < trailCount; tail++) {
          this.target.copy(this.previous).lerp(shot.mesh.position, (tail + .5) / trailCount);
          this.particle(this.target, tail % 2 ? 0xa78cff : 0x8bffff, .28 + tail * .025, .055 + tail * .009, .5);
        }
      } else if (shot.type === "bazooka") {
        this.effects.trail({ ...shot, type: "fire" }, this.previous, dt);
      } else if (shot.type === "harpoon") {
        const trails = Math.min(5, Math.max(1, Math.ceil(distance * 1.1)));
        for (let t = 0; t < trails; t++) {
          this.target.copy(this.previous).lerp(shot.mesh.position, (t + .5) / trails);
          this.particle(this.target, t % 2 ? 0xc5fcff : config.hex, .25, .035 + t * .006, .2);
        }
      } else if (shot.type !== "shrapnel" && shot.type !== "pistol") this.effects.trail(shot, this.previous, dt);
      if (target || directRival || blocked || shot.travelled >= config.range) {
        if (config.blastRadius) {
          if (shot.type !== "orb") this.effects.impact(shot.mesh.position, "fire");
          const blastRadius = config.blastRadius * (FOOT_WEAPONS[hitType] ? 1 : this.weaponPower);
          this.blast(shot.mesh.position, blastRadius, shot.type === "orb");
          this.burst(shot.mesh.position, config.hex, 64, 9);
          for (const ped of pedestrians) {
            if (ped.gone || ped.mode === "fall") continue;
            this.target.copy(ped.holder.position); this.target.y += 1;
            if (ped === target || blastHits(this.target, shot.mesh.position, blastRadius + (ped.kind === "agitators" ? 4 : ped.kind === "vendeajo" ? 2 : 0))) this.onTargetHit(ped, hitType, shot.attackId, { direction: this.target.clone().sub(shot.mesh.position).setY(0).normalize() });
          }
          this.onBlast?.(shot.mesh.position.clone(), blastRadius, shot.attackId, hitType);
          this.onSound(shot.type === "orb" ? "orbImpact" : "bazookaImpact");
        } else {
          if (shot.type === "shrapnel" || shot.type === "pistol" || shot.type === "harpoon") this.burst(shot.mesh.position, config.hex, 8, 5);
          else this.effects.impact(shot.mesh.position, shot.type);
          if (target) { shot.hits?.add(target); this.onTargetHit(target, hitType, shot.attackId, { direction: shot.direction }); }
          if (directRival) { shot.hits?.add(directRival); this.onRivalHit?.(directRival, hitType, shot.mesh.position); }
          if (target || blocked) this.onSound((shot.type === "shrapnel" || shot.type === "pistol" || shot.type === "harpoon") ? "weaponHit" : shot.type === "fire" ? "fireHit" : "waterHit");
        }
        shot.mesh.removeFromParent(); this.projectiles.splice(i, 1);
      } else if (shot.type === "shrapnel" || shot.type === "pistol") {
        this.particle(shot.mesh.position, config.hex, .3, .055, 0);
      }
    }
  }

  blast(position, radius, orb = false) {
    const ring = new THREE.Mesh(this.blastRing, this.blastRingBase.clone());
    ring.rotation.x = -Math.PI / 2; ring.position.set(position.x, .1, position.z);
    const core = new THREE.Mesh(this.blastCore, this.blastCoreBase.clone());
    core.position.copy(position);
    if (orb) { ring.material.color.setHex(0x95eaff); core.material.color.setHex(0xa089ff); }
    this.root.add(ring, core);
    this.blastEffects.push({ ring, core, radius, orb, life: orb ? .8 : .5, duration: orb ? .8 : .5 });
  }

  particle(position, color, life, size, spread) {
    if (this.particles.length >= 260) return;
    this.particles.push({ position: position.clone(), velocity: new THREE.Vector3((Math.random() - .5) * spread, Math.random() * spread, (Math.random() - .5) * spread), life, duration: life, size, color });
  }
  burst(position, color, count, spread) { for (let i = 0; i < count; i++) this.particle(position, color, .4 + Math.random() * .4, .06 + Math.random() * .12, spread); }

  updateEffects(dt, position, heading, speed, cockpit, onFoot = false) {
    this.effects.update(dt);
    for (let i = this.blastEffects.length - 1; i >= 0; i--) {
      const blast = this.blastEffects[i]; blast.life -= dt;
      const progress = Math.min(1, 1 - blast.life / blast.duration);
      blast.ring.scale.setScalar(.65 + progress * blast.radius);
      blast.ring.material.opacity = .72 * (1 - progress);
      blast.core.scale.setScalar(.45 + progress * (blast.orb ? 5 : 2.5));
      blast.core.material.opacity = .55 * (1 - progress) * (1 - progress);
      if (blast.life <= 0) {
        blast.ring.removeFromParent(); blast.core.removeFromParent();
        blast.ring.material.dispose(); blast.core.material.dispose();
        this.blastEffects.splice(i, 1);
      }
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const popup = this.popups[i]; popup.life -= dt;
      popup.sprite.position.y += dt * .9; popup.sprite.material.opacity = Math.min(1, popup.life / .3);
      if (popup.life <= 0) { popup.sprite.removeFromParent(); popup.sprite.material.dispose(); this.popups.splice(i, 1); }
    }
    const boosted = !onFoot && this.inventory.boostRemaining > 0 && speed > 1;
    this.exhaust.visible = boosted && !cockpit;
    this.exhaust.position.copy(position); this.exhaust.rotation.y = heading;
    this.exhaust.scale.z = 1 + Math.sin(this.clock * 39) * .16;
    this.emission += dt;
    if (boosted && this.emission >= .035) {
      this.emission = 0;
      for (const side of [-1, 1]) {
        this.target.set(side * .52, .5, 1.9).applyAxisAngle(THREE.Object3D.DEFAULT_UP, heading).add(position);
        this.particle(this.target, 0x73ffec, .45, .17, 1.2);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i]; particle.life -= dt;
      if (particle.life <= 0) { this.particles.splice(i, 1); continue; }
      particle.position.addScaledVector(particle.velocity, dt); particle.velocity.y -= dt * 3;
    }
    this.particleMesh.count = this.particles.length;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]; this.dummy.position.copy(p.position); this.dummy.scale.setScalar(p.size * p.life / p.duration);
      this.dummy.updateMatrix(); this.particleMesh.setMatrixAt(i, this.dummy.matrix);
      this.particleMesh.setColorAt(i, this.color.setHex(p.color));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.reset(); this.premiumResources.forEach(r => r.dispose()); this.orbVisual.dispose(); this.effects.dispose(); this.particleMesh.dispose(); this.geometries.forEach(g => g.dispose());
    this.materials.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose()); this.root.removeFromParent();
  }
}
