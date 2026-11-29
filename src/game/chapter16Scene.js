import * as THREE from "three";
import { createStoreInvasionVision } from "./storeInvasionVision.js";
import { createChapter16Palette, chapter16DeckGeometry, buildChapter16Memory, createChapter16Visuals, detailChapter16Pad } from "./chapter16Visuals.js";
import { createChapter16Obstacles, chapter16BlocksMovement, chapter16ObstacleActive } from "./chapter16Collision.js";
import { columnSteelCylinder } from "./chapter16Detail.js";
import { createChapter16RuloPowers } from "./chapter16RuloPowers.js";
import { createChapter16BossNavigation } from "./chapter16BossNavigation.js";
import { createChapter16CombatAudio } from "./chapter16CombatAudio.js";
import { createChapter16Presentation } from "./chapter16Presentation.js";
import { initialCathedralTier } from "./cathedralQuality.js";
import { CHAPTER16_PATTERN } from "./chapter16Quest.js";

const BASE = new URL("../assets/neonboy-animaciones/metalero.store.glb", import.meta.url).href;
const CLIPS = Object.freeze({
  talk: "rulo-habla", speech: "rulo-discurso", walk: "rulo-camina", invoke: "rulo-invoca",
  attack: "rulo-ataque", special: "rulo-ataque-2", hurt: "rulo-dano", shield: "rulo-escudo", defeat: "rulo-derrota",
});

function material(color, emissive = 0, intensity = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness: .39, metalness: .58, emissive, emissiveIntensity: intensity });
}

function inPlaceClip(source, preserveVertical = false) {
  const clip = source?.clone();
  if (!clip) return null;
  for (const track of clip.tracks) {
    if (!/Hips\.position$/.test(track.name)) continue;
    const y = track.values[1];
    for (let i = 0; i < track.values.length; i += 3) {
      track.values[i] = 0; if (!preserveVertical) track.values[i + 1] = y; track.values[i + 2] = 0;
    }
  }
  clip.resetDuration();
  return clip;
}

export function buildChapter16(scene, loader, getProgress, onEvent, onDamage, disposeLoaded) {
  const root = new THREE.Group(); root.name = "Capítulo 16 / Corazón de la Anomalía"; scene.add(root);
  scene.background = new THREE.Color(0x090511);
  scene.fog = new THREE.FogExp2(0x13091e, .025);
  scene.environmentIntensity = .16;
  const amethyst = material(0x1b1329, 0x321053, .18);
  const obsidian = material(0x171623, 0x170a2d, .12);
  const edge = new THREE.MeshBasicMaterial({ color: 0x9a4dff, transparent: true, opacity: .76 });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x55dbf8, transparent: true, opacity: .85 });
  const rose = new THREE.MeshBasicMaterial({ color: 0xff59c8, transparent: true, opacity: .78, side: THREE.DoubleSide });
  const hidden = new THREE.MeshBasicMaterial({ color: 0x58f8d6, transparent: true, opacity: .12, depthWrite: false });
  const animated = [];
  const palette = createChapter16Palette();
  const add = (geometry, mat, x, y, z, parent = root) => { const mesh = new THREE.Mesh(geometry, mat); mesh.position.set(x, y, z); parent.add(mesh); return mesh; };

  // A continuous safe floor avoids invisible falls; side projections are intentionally false paths.
  add(chapter16DeckGeometry(4.2, 15.5), palette.dark, 0, -.32, 14.1);
  add(chapter16DeckGeometry(12.8, 22), palette.dark, 0, -.32, -4.7);
  const arenaGeometry = new THREE.CylinderGeometry(12.2, 12.2, .7, 64);
  const arenaPosition = arenaGeometry.attributes.position, arenaUv = arenaGeometry.attributes.uv;
  for (let i = 0; i < arenaUv.count; i++) arenaUv.setXY(i, arenaPosition.getX(i) / 4, arenaPosition.getZ(i) / 4);
  add(arenaGeometry, palette.floor, 0, -.4, -25);
  for (let z = 19; z > -13; z -= 3.4) {
    const t = add(new THREE.BoxGeometry(z > 7 ? 3.65 : 11.7, .018, .035), edge.clone(), 0, -.035, z); animated.push({ object: t, phase: z * .14, kind: "floor" });
  }
  const rim = add(new THREE.TorusGeometry(11.8, .075, 5, 80), edge, 0, .05, -25);
  rim.rotation.x = Math.PI / 2;
  for (const x of [-5.2, 5.2]) {
    const projection = palette.floor.clone(); projection.transparent = true; projection.opacity = .18; projection.depthWrite = false; projection.color.setHex(0x536684);
    const fake = add(chapter16DeckGeometry(3.4, 11), projection, x, -.35, 13.5);
    fake.userData.falsePath = true;
    animated.push({ object: fake, phase: x, kind: "false" });
  }
  const truePath = add(new THREE.BoxGeometry(3.6, .028, 12.5), hidden, 0, -.02, 13.5);
  truePath.material = hidden.clone();

  // Recollections: isolated light representations, never the complete previous levels.
  const memory = [
    [-7.6, 15.5, "vinyl"], [7.7, 12.1, "console"], [-8, 7, "column"],
    [8, 3, "panel"], [-8.6, -3, "lava"], [8.4, -7, "sign"],
  ];
  for (const [x, z, kind] of memory) {
    const island = new THREE.Group(); island.position.set(x, .45, z); root.add(island);
    buildChapter16Memory(island, kind, palette);
    animated.push({ object: island, phase: x, kind: "island" });
  }
  const obstacles = createChapter16Obstacles();
  // Separate low-poly raycast shapes keep detailed art out of camera/orb collision queries.
  const colliders = [], collisionMaterial = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  for (const o of obstacles) {
    if (o.orbTarget) continue; // Target hit volumes own these impacts, not an occluding wall.
    const geometry = o.radius ? new THREE.CylinderGeometry(o.radius, o.radius, o.height, 16)
      : new THREE.BoxGeometry(o.hx * 2, o.height, o.hz * 2);
    const proxy = add(geometry, collisionMaterial, o.x, o.bottom + o.height / 2, o.z);
    proxy.name = `chapter16-collision:${o.id}`; proxy.userData.invasionVisionPreserve = true;
    proxy.visible = chapter16ObstacleActive(o, getProgress()); o.proxy = proxy; colliders.push(proxy);
  }
  for (const [x,z] of memory) {
    const island = animated.find(entry => entry.kind === "island" && entry.object.position.x === x && entry.object.position.z === z).object;
    const bounds = new THREE.Box3().setFromObject(island), size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
    const proxy = add(new THREE.BoxGeometry(size.x, size.y, size.z), collisionMaterial, center.x, center.y, center.z);
    proxy.userData.invasionVisionPreserve = true; colliders.push(proxy);
    obstacles.push({ id:`memory:${x}`,x:center.x,z:center.z,hx:size.x/2,hz:size.z/2,proxy });
    island.userData.collisionProxy = proxy; island.userData.collisionOffset = center.y - island.position.y;
  }
  const fragments = [];
  const shardGeometry = new THREE.TetrahedronGeometry(1, 0);
  for (let i = 0; i < 25; i++) {
    const angle = i * 2.39996, distance = 16 + (i % 4) * 4;
    const shard = add(shardGeometry, i % 3 ? amethyst : obsidian, Math.cos(angle) * distance, 3 + i % 5 * 1.9, -14 + Math.sin(angle) * distance);
    shard.scale.set(.3 + (i % 3) * .25, 1.1 + (i % 4) * .34, .35);
    shard.userData.originalScale = shard.scale.clone();
    fragments.push(shard);
  }
  const coreGroup = new THREE.Group(); coreGroup.position.set(0, 4.1, -36); root.add(coreGroup);
  const core = add(new THREE.IcosahedronGeometry(2.3, 2), material(0x261238, 0xb748d6, .62), 0, 0, 0, coreGroup);
  const coreRing = add(new THREE.TorusGeometry(3.7, .06, 8, 80), cyan, 0, 0, 0, coreGroup);
  coreRing.rotation.y = .3;
  for (const x of [-8.4, 8.4]) {
    const column = add(columnSteelCylinder(.33, .42, 5.4), palette.columnSteel, x, 2.7, -28);
    const halo = add(new THREE.TorusGeometry(.55, .06, 6, 24), cyan, x, 3.8, -28); halo.rotation.x = Math.PI / 2;
    column.castShadow = false;
  }
  const pathBeacon = add(new THREE.OctahedronGeometry(.46), cyan, 0, 1.5, 7.8);
  const tape = new THREE.Group(); tape.position.set(0, 1.08, 1.6); root.add(tape);
  add(new THREE.BoxGeometry(.58, .36, .12), amethyst, 0, 0, 0, tape);
  for (const x of [-.15, .15]) add(new THREE.TorusGeometry(.09, .025, 6, 12), cyan, x, 0, .075, tape);
  const chamber = add(new THREE.CylinderGeometry(1.35, 1.65, .8, 48), palette.dark, 0, .28, -5.5);
  const chamberRing = add(new THREE.TorusGeometry(1, .06, 6, 32), rose.clone(), 0, .75, -5.5); chamberRing.rotation.x = Math.PI / 2;
  function createPadRow(spacing, z) {
    return CHAPTER16_PATTERN.map((id, i) => {
      const group = new THREE.Group(); group.name = `chapter16-resonance-pad:${id}`;
      group.position.set((i - 1) * spacing, .1, z); root.add(group);
      const art = detailChapter16Pad(group, id, palette);
      return { group, update: art.update };
    });
  }
  const pads = createPadRow(3.7, -10);
  const finalPads = createPadRow(5, -19.6);
  const resonator = new THREE.Group(); resonator.position.set(0, 1.45, -19.4); root.add(resonator);
  add(new THREE.TorusGeometry(.92, .13, 8, 32), cyan, 0, 0, 0, resonator);
  add(new THREE.IcosahedronGeometry(.33, 1), rose, 0, 0, 0, resonator);
  const bossRoot = new THREE.Group(); bossRoot.position.set(0, 0, -26); root.add(bossRoot);
  const bossObstacle = obstacles.find(o => o.id === "rulo");
  const bossNavigation = createChapter16BossNavigation();
  const marker = add(new THREE.CapsuleGeometry(.42, 1.1, 4, 8), material(0x2e1d33, 0x7924a0, .2), 0, .96, 0, bossRoot);
  const powers = createChapter16RuloPowers(root, matchMedia("(pointer:coarse)").matches, resonator);
  const { wave, beam, shield, waveLink, anomalyPulse } = powers;
  const purpleLight = new THREE.PointLight(0xc54bfa, 12, 17, 2); purpleLight.position.set(0, 4.6, -33); root.add(purpleLight);
  const cyanLight = new THREE.PointLight(0x74dbf7, 6, 15, 2); cyanLight.position.set(0, 3, -6); root.add(cyanLight);

  const reducedMotion = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let qualityTier = initialCathedralTier();
  const presentation = createChapter16Presentation(root, { rim, bossRoot, palette, tier: qualityTier, reducedMotion });
  const visuals = createChapter16Visuals(scene, root, { palette, core, coreGroup, coreRing, chamber, tape, fragments });
  presentation.registerMemories([...animated.filter(item => item.kind === "island").map(item => item.object), ...fragments,
    root.getObjectByName("chapter16-fractured-memory")]);
  // Register after geometry/material construction. Actor roots are added as their GLBs load.
  const codeVision = createStoreInvasionVision(scene, root);
  visuals.applyQuality(qualityTier); powers.applyQuality(qualityTier);
  let visualTime = 0;
  let alive = true, mixer = null, modelLoaded = false, current = "", actionAge = 0, combatClock = 0, attackClock = 0, attackType = 0, waveAge = 0, waveRadius = 0, lastDamage = -10, shieldWindow = 0;
  const attackDirection = new THREE.Vector2(0, 1);
  const linkFrom = new THREE.Vector3(), linkDelta = new THREE.Vector3(), linkAxis = new THREE.Vector3(0, 1, 0);
  const actions = {};
  async function loadBoss() {
    const asset = await loader.loadAsync(BASE);
    if (!alive) { disposeLoaded([asset.scene]); return false; }
    const bounds = new THREE.Box3().setFromObject(asset.scene), size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
    const scale = 1.87 / Math.max(size.y, .001);
    asset.scene.scale.setScalar(scale);
    asset.scene.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    asset.scene.traverse(object => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; } });
    bossRoot.add(asset.scene); presentation.registerBoss(asset.scene); codeVision.register(asset.scene, "dynamic"); marker.visible = false; modelLoaded = true;
    mixer = new THREE.AnimationMixer(asset.scene);
    const idle = inPlaceClip(asset.animations[0]);
    if (idle) actions.idle = mixer.clipAction(idle);
    for (const [mode, name] of Object.entries(CLIPS)) {
      try {
        const clipAsset = await loader.loadAsync(new URL(`../assets/neonboy-animaciones/capitulo15/${name}.anim.glb`, import.meta.url).href);
        if (alive) {
          // Keep the real fall from the defeat GLB; only horizontal root motion is removed.
          const clip = inPlaceClip(clipAsset.animations[0], mode === "defeat");
          if (clip) {
            clip.name = `rulo-cap16-${mode}`;
            const action = mixer.clipAction(clip);
            if (["attack", "special", "hurt", "invoke", "defeat"].includes(mode)) { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
            actions[mode] = action;
          }
        }
        disposeLoaded([clipAsset.scene]);
      } catch { /* The boss remains playable with its original idle pose. */ }
      if (!alive) return false;
    }
    play("idle"); mixer.update(.16);
    return true;
  }
  function play(mode) {
    if (current === mode || !mixer) return;
    const next = actions[mode] || actions.idle;
    if (!next) return;
    const old = actions[current];
    old?.fadeOut(.16);
    next.reset().fadeIn(.16).play();
    current = mode; actionAge = 0;
  }
  function getInteractions(p) {
    const list = [];
    if (!p.pathSeen) list.push({ id: "ch16-path", label: "Leer la ruta de frecuencia", x: 0, z: 8.1, reach: 3 });
    if (p.pathCrossed && !p.tapeTaken) list.push({ id: "ch16-tape", label: "Recuperar cinta original", x: 0, z: 1.6, reach: 2.5 });
    if (p.tapeTaken && !p.chamberReached) list.push({ id: "ch16-device", label: "Insertar cinta", x: 0, z: -5.5, reach: 2.8 });
    if (p.chamberReached && !p.patternKnown) CHAPTER16_PATTERN.forEach((id, i) => list.push({ id: `ch16-pattern-${id}`, label: `Resonador ${id}`, x: (i - 1) * 3.7, z: -10, reach: 2.2 }));
    if (p.anomalyAwake && !p.finalReady) CHAPTER16_PATTERN.forEach((id, i) => list.push({ id: `ch16-final-${id}`, label: `Pulso ${id}`, x: (i - 1) * 5, z: -19.6, reach: 2.7 }));
    return list;
  }
  function getTargets(p) {
    if (!p.bossIntroduced || p.defeated) return [];
    if (p.anomalyAwake) return p.finalReady ? [{ id: "ch16-core", position: new THREE.Vector3(0, 4.1, -36), radius: 3.3 }] : [];
    if (p.bossHealth <= 6 && !p.shieldBroken) return [{ id: "ch16-resonator", position: new THREE.Vector3(0, 1.45, -19.4), radius: .94 }];
    return [{ id: "ch16-rulo", position: new THREE.Vector3(bossRoot.position.x, 1.35, bossRoot.position.z), radius: .58, capsuleHalfHeight: .65 }];
  }
  function registerImpact(target, p) {
    if (target.id === "ch16-rulo") { onEvent("orb-rulo"); play("hurt"); powers.impact(); presentation.impact(); combatAudio.play("hit"); }
    if (target.id === "ch16-resonator") {
      powers.impact(); presentation.impact();
      if (p.visionActive && shieldWindow > 0) { onEvent("shield-break"); play("hurt"); shieldWindow = 0; combatAudio.play("shield"); }
      else { onEvent("shield-miss"); combatAudio.play("blocked", { volume: .65 }); }
    }
    if (target.id === "ch16-core") { combatAudio.play("core"); onEvent("core-hit"); }
  }
  const combatAudio = createChapter16CombatAudio();
  let lastAnomalyCycle = -1;
  const attackSound = kind => combatAudio.play(kind, { volume: .85 });
  const damagePlayer = () => { combatAudio.play("hurt", { volume: .65 }); onDamage(1); };
  let closureReported = false;
  function update(dt, elapsed, p, player, paused, fallen, audioPaused = paused, cinema = {}) {
    combatAudio.setPaused(audioPaused || fallen);
    if (paused || p.defeated || !p.bossIntroduced) combatAudio.stopAttacks();
    const dialogueAnimation = cinema.cue === "encounter" ? "speech" : cinema.cue === "shield" ? "shield" : cinema.cue === "anomaly" ? "invoke" : null;
    if (paused && !cinema.paused && dialogueAnimation && !p.defeated) play(dialogueAnimation);
    if (!paused && (current === "speech" || current === "talk")) play("idle");
    if (!paused && !fallen) { combatClock += dt; actionAge += dt; }
    // Dialogue pauses gameplay timers, not the real acting clips. User pause freezes both.
    if (!fallen && !cinema.paused && (!paused || p.defeated || dialogueAnimation)) mixer?.update(dt);
    const visualDt = fallen || reducedMotion || cinema.paused || paused && !p.defeated ? 0 : dt;
    visualTime += visualDt;
    const effectDt = fallen || cinema.paused ? 0 : dt;
    presentation.update(effectDt, p, player, powers.status, cinema.contained);
    if (!p.completed) closureReported = false;
    if (!closureReported && cinema.cue === "containment" && presentation.status.closureAge >= 6.6) {
      closureReported = true; onEvent("visual-contained");
    }
    visuals.update(effectDt, p, presentation.state);
    codeVision.update(visualDt, p.visionActive, player, reducedMotion);
    elapsed = visualTime;
    for (const obstacle of obstacles) if (obstacle.proxy) obstacle.proxy.visible = chapter16ObstacleActive(obstacle, p);
    truePath.visible = p.visionActive;
    truePath.material.opacity = p.visionActive ? .055 : 0;
    pathBeacon.visible = p.visionActive && !p.pathCrossed;
    tape.visible = !p.tapeTaken;
    chamberRing.material.opacity = p.patternKnown ? .8 : .42 + .23 * Math.sin(elapsed * 2);
    const cue = Math.floor(elapsed % 3.6 / 1.2);
    for (const [index, pad] of pads.entries()) {
      pad.group.visible = p.chamberReached && !p.patternKnown;
      if (pad.group.visible) pad.update(elapsed, index === cue, index < (p.patternInput?.length || 0));
    }
    for (const [index, pad] of finalPads.entries()) {
      pad.group.visible = p.anomalyAwake && !p.finalReady;
      if (pad.group.visible) pad.update(elapsed, index === cue, index < (p.finalInput?.length || 0));
    }
    resonator.visible = chapter16ObstacleActive(obstacles.find(o => o.phase === "shield"), p);
    shield.visible = resonator.visible;
    shield.position.set(bossRoot.position.x, 1.55, bossRoot.position.z);
    powers.update(elapsed, p, bossRoot.position, shieldWindow);
    resonator.scale.setScalar(shieldWindow > 0 && p.visionActive ? 1.22 + .08 * Math.sin(elapsed * 10) : 1);
    waveLink.visible = resonator.visible && shieldWindow > 0 && p.visionActive;
    if (waveLink.visible) {
      linkFrom.set(bossRoot.position.x, 1.45, bossRoot.position.z);
      linkDelta.subVectors(resonator.position, linkFrom);
      waveLink.position.copy(linkFrom).addScaledVector(linkDelta, .5);
      waveLink.scale.y = linkDelta.length();
      waveLink.quaternion.setFromUnitVectors(linkAxis, linkDelta.normalize());
    }
    marker.visible = !mixer && p.bossIntroduced && !p.defeated;
    bossRoot.visible = p.bossIntroduced;
    bossObstacle.x = bossRoot.position.x; bossObstacle.z = bossRoot.position.z;
    const coreStep = reducedMotion ? 0 : effectDt;
    core.rotation.y += coreStep * presentation.state.orbitSpeed;
    coreRing.rotation.z += coreStep * presentation.state.orbitSpeed;
    coreGroup.scale.setScalar(p.defeated ? Math.max(.008, .88 * (1 - presentation.state.closure) ** 1.6) : p.anomalyAwake ? 1.16 + .02 * Math.sin(elapsed * 4) : 1);
    coreGroup.visible = presentation.state.closure < 1;
    purpleLight.intensity = p.defeated ? 3 * (1 - presentation.state.closure) : p.anomalyAwake ? 10 : 7;
    purpleLight.color.setHex(p.defeated || p.finalReady ? 0x75eedd : p.anomalyAwake ? 0xe35c83 : 0xa45ee1);
    fragments.forEach((shard, i) => {
      shard.rotation.y += visualDt * (.09 + i % 3 * .04) * (p.anomalyAwake ? 2 : 1);
      shard.scale.copy(shard.userData.originalScale).multiplyScalar(p.defeated ? Math.max(.001, 1 - presentation.state.closure) : 1);
    });
    animated.forEach(({ object, phase, kind }) => {
      if (kind === "island") {
        object.position.y = .45 + Math.sin(elapsed * .7 + phase) * .12;
        object.userData.collisionProxy.position.y = object.position.y + object.userData.collisionOffset;
      }
      if (kind === "floor") object.material.opacity = .46 + .25 * Math.sin(elapsed * 2 + phase);
      if (kind === "false") object.material.opacity = p.visionActive ? .045 : .12 + .08 * Math.sin(elapsed * 3 + phase);
    });
    if (!p.pathCrossed && p.pathSeen && player.z < 3.8) onEvent("path-cross");
    if (p.arenaUnlocked && !p.bossIntroduced && player.z < -18) onEvent("boss-intro");
    if (!p.bossIntroduced || p.defeated || paused || fallen) { powers.hideAttacks(); if (p.defeated) play("defeat"); return; }
    if (p.anomalyAwake) {
      powers.hideAttacks(); anomalyPulse.visible = !p.finalReady;
      play("invoke");
      const cycle = Math.floor(combatClock / 3.4);
      if (!p.finalReady && cycle !== lastAnomalyCycle) { lastAnomalyCycle = cycle; attackSound("anomaly"); }
      const radius = .7 + (combatClock % 3.4) / 3.4 * 11;
      powers.setAnomalyRadius(radius);
      if (anomalyPulse.visible && Math.abs(Math.hypot(player.x, player.z + 25) - radius) < .55 && combatClock - lastDamage > 2.4) { lastDamage = combatClock; damagePlayer(); }
      return;
    }
    anomalyPulse.visible = false;
    if (current === "hurt" && actionAge > .55) play(p.bossHealth <= 6 && !p.shieldBroken ? "shield" : "walk");
    if (current === "attack" && actionAge > .86 || current === "special" && actionAge > 1.05) play(p.bossHealth <= 6 && !p.shieldBroken ? "shield" : "walk");
    if ((p.bossHealth > 6 || p.shieldBroken) && (current === "walk" || current === "idle")) {
      const walking = current === "walk";
      const pursuing = bossNavigation.advance(bossRoot.position, player, dt, walking);
      if (pursuing && !walking) play("walk");
      else if (!pursuing && walking) play("idle");
    }
    bossObstacle.x = bossRoot.position.x; bossObstacle.z = bossRoot.position.z;
    const gap = Math.hypot(player.x - bossRoot.position.x, player.z - bossRoot.position.z);
    bossRoot.rotation.y = Math.atan2(player.x - bossRoot.position.x, player.z - bossRoot.position.z);
    attackClock -= dt; shieldWindow = Math.max(0, shieldWindow - dt);
    if (attackClock <= 0 && current !== "hurt") {
      attackType = 1 - attackType;
      play(attackType ? "attack" : "special");
      attackClock = 3.2 + (attackType ? .3 : .8);
      waveAge = 0; waveRadius = 0;
      attackSound("charge"); presentation.attack();
      if (p.bossHealth <= 6 && !p.shieldBroken) shieldWindow = attackType === 0 ? 2.6 : 0;
      attackDirection.set(player.x - bossRoot.position.x, player.z - bossRoot.position.z).normalize();
    }
    const previousWaveAge = waveAge;
    waveAge += dt;
    const releaseAge = attackType === 0 ? .72 : 1.05;
    if (previousWaveAge <= releaseAge && waveAge > releaseAge) { attackSound(attackType === 0 ? "wave" : "beam"); presentation.attack(); }
    powers.setCharge(waveAge, attackType === 0, bossRoot.position);
    wave.visible = attackType === 0 && waveAge > .72 && waveAge < 2.05;
    if (wave.visible) {
      waveRadius = 1 + (waveAge - .72) * 7;
      wave.position.set(bossRoot.position.x, .1, bossRoot.position.z);
      powers.setWaveRadius(waveRadius);
      if (Math.abs(gap - waveRadius) < .65 && combatClock - lastDamage > 1.6) { lastDamage = combatClock; damagePlayer(); }
    }
    beam.visible = attackType === 1 && waveAge > .2 && waveAge < 1.9;

    if (beam.visible) {
      const dx = attackDirection.x, dz = attackDirection.y;
      beam.position.set(bossRoot.position.x, 1.2, bossRoot.position.z);
      powers.setBeamAge(waveAge);
      beam.rotation.y = Math.atan2(dx, dz);
      const px = player.x - bossRoot.position.x, pz = player.z - bossRoot.position.z;
      const forward = px * dx + pz * dz, lateral = Math.abs(px * dz - pz * dx);
      if (waveAge > 1.05 && waveAge < 1.55 && forward > 0 && forward < 10 && lateral < .65 && combatClock - lastDamage > 1.6) { lastDamage = combatClock; damagePlayer(); }
    }
  }
  return { root, obstacles, colliders,
    blocksMovement(obstacle, x, z, player) {
      if (obstacle === bossObstacle) { obstacle.x = bossRoot.position.x; obstacle.z = bossRoot.position.z; }
      return chapter16BlocksMovement(obstacle, x, z, player, getProgress());
    }, getInteractions, getTargets, registerImpact, update, loadBoss,
    applyQuality(tier) { qualityTier = tier; visuals.applyQuality(tier); presentation.applyQuality(tier); powers.applyQuality(tier); },
    get bossPosition() { return bossRoot.position; },
    get presentationStatus() { return presentation.status; },
    get shieldWindow() { return shieldWindow; }, get modelLoaded() { return modelLoaded; }, get loadedClips() { return Object.keys(actions); }, get animation() { return current; },
    registerActor(object) { codeVision.register(object, "player"); },
    get visualStatus() { return { matrix: true, active: Boolean(getProgress()?.visionActive), particles: visuals.particleCount, solidProps: obstacles.filter(o => chapter16ObstacleActive(o, getProgress())).length, detailedDecks: true, detailedPads: pads.length + finalPads.length, universe: visuals.universeStatus, surfaces: visuals.surfaceStatus, detailedFragments: fragments.length, presentation: presentation.status, powers: powers.status, audio: combatAudio.stats, bossPosition: { x: bossRoot.position.x, z: bossRoot.position.z }, profile: visuals.mobile ? "mobile" : "desktop", time: visualTime }; },
    dispose() { alive = false; combatAudio.dispose(); mixer?.stopAllAction(); codeVision.dispose(); presentation.dispose(); visuals.dispose(); },
  };
}
