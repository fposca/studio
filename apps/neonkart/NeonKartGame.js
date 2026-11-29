import * as THREE from "three";
import { readGraphics, normalizeGraphics, GRAPHICS_PROFILES, graphicsRatio, KartGraphicsMonitor, nextGraphicsFrame } from "./kartGraphics.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { partitionStaticScenery } from "./KartSceneryChunks.js";
import { renderNearbyActors, updateActorAnimation } from "./KartRenderBudget.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";
import { buildBuenosAires } from "../../src/game/buenosAiresScenery.js";
import { createTrackScenery } from "./TrackScenery.js";
import { createInfernalTrackScenery } from "./InfernalTrackScenery.js";
import { createSpaceTrackScenery } from "./SpaceTrackScenery.js";
import { createCemeteryTrackScenery } from "./CemeteryTrackScenery.js";
import { createGlacierTrackScenery } from "./GlacierTrackScenery.js";
import { createIguazuTrackScenery } from "./IguazuTrackScenery.js";
import { createCaminitoTrackScenery } from "./CaminitoTrackScenery.js";
import { createFloralisTrackScenery } from "./FloralisTrackScenery.js";
import { createSevenLakesTrackScenery } from "./SevenLakesTrackScenery.js";
import { createPuertoMadrynTrackScenery } from "./PuertoMadrynTrackScenery.js";
import { createPuertoMaderoTrackScenery } from "./PuertoMaderoTrackScenery.js";
import { InfernalHazards } from "./InfernalHazards.js";
import { SpaceHazards } from "./SpaceHazards.js";
import { CemeteryHazards } from "./CemeteryHazards.js";
import { GlacierHazards } from "./GlacierHazards.js";
import { IguazuHazards } from "./IguazuHazards.js";
import { SevenLakesHazards } from "./SevenLakesHazards.js";
import { createKartArchitecture } from "./KartArchitecture.js";
import { KartDriverCamera } from "./KartDriverCamera.js";
import { KartCamera } from "./KartCamera.js";
import { KartAudio } from "./KartAudio.js";
import { KartCountdownTrack } from "./KartCountdown.js";
import { KartRoadMines } from "./KartRoadMines.js";
import { KartGreenSplatter } from "./KartGreenSplatter.js";
import { KartWitchSpells } from "./KartWitchSpells.js";
import { KartPolice } from "./KartPolice.js";
import { WitchCurse, newWitchAttack, advanceWitchAttack } from "./kartThreatRules.js";
import { KartFireBombs } from "./KartFireBombs.js";
import { newSaladinoAttack, advanceSaladinoAttack, crowdPoints, wheelchairFlight } from "./kartCrowdRules.js";
import { KartCockpit } from "./KartCockpit.js";
import { createKartAura, updateKartAura } from "./KartAura.js";
import { KartStunEffect } from "./KartStunEffect.js";
import { KartCollisionState, KartRecoil, KartProtection, KartWallHitStreak, kartContactSweep, KART_CONTACT_DISTANCE, rivalContact } from "./kartCollisionRules.js";
import { createRivalDriver, advanceRivalDriver, deflectRivalDriver, deflectRivalFromHazard } from "./kartRivalAI.js";
import { KartItems } from "./KartItems.js";
import { KartCoins } from "./KartCoins.js";
import { KartTrampolines } from "./KartTrampolines.js";
import { TRAMPOLINE_CRUISE_SPEED, TRAMPOLINE_GRAVITY, TRAMPOLINE_VERTICAL_SPEED } from "./kartCoinRules.js";
import { COIN_POINTS } from "./kartCoinRules.js";
import { finalRaceScore, recordRace } from "./kartRaceRecords.js";
import { getKartSkin, skinAcceleration, skinCoinRadius, skinDamage, skinJumpSpeed, skinMaxSpeed, skinRecovery, canChillRival } from "./kartSkins.js";
import { ITEM_TYPES, segmentSphereHit, blastHits } from "./kartItemRules.js";
import { advanceSteering } from "./kartHandling.js";
import { advanceIceTravelHeading, ICE_ACCELERATION, ICE_BRAKE_DECELERATION, ICE_COAST_DRAG } from "./kartIceHandling.js";
import { advanceCheckpoints, canDrive, crossedStart, setActiveTrack, CITY_AVENUE_WIDTH, LAPS_TO_WIN, nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from "./track.js";

const MODEL_URLS = {
  "neonkart-neonboy": new URL("./models/web/neonkart-neonboy.glb", import.meta.url).href,
  "neonkart-enemy-devil": new URL("./models/web/neonkart-enemy-devil.glb", import.meta.url).href,
  "neonkart-enemy-reptil": new URL("./models/web/neonkart-enemy-reptil.glb", import.meta.url).href,
  "neonkart-enemy-zombie": new URL("./models/web/neonkart-enemy-zombie.glb", import.meta.url).href,
  "viejo-caminando": new URL("./models/web/viejo-caminando.glb", import.meta.url).href,
  "viejo-respirando": new URL("./models/web/viejo-respirando.anim.glb", import.meta.url).href,
  "viejo-cae": new URL("./models/web/viejo-cae.anim.glb", import.meta.url).href,
};
const CROWD_URLS = {
  witch: new URL("./models/web/witch.glb", import.meta.url).href,
  witchCast: new URL("./models/web/witch-cast.anim.glb", import.meta.url).href,
  witchFall: new URL("./models/web/witch-fall.anim.glb", import.meta.url).href,
  police: new URL("./models/web/police.glb", import.meta.url).href,
  body: new URL("./models/web/saladino.glb", import.meta.url).href,
  idle: new URL("./models/web/saladino-idle.anim.glb", import.meta.url).href,
  cast: new URL("./models/web/saladino-cast.anim.glb", import.meta.url).href,
  fall: new URL("./models/web/saladino-fall.anim.glb", import.meta.url).href,
  wheelchair: new URL("./models/web/wheelchair.glb", import.meta.url).href,
};
const modelUrl = name => MODEL_URLS[name];
const KARTS = [
  { id: "neonboy", label: "NEONBOY", color: 0x70f2ee, file: "neonkart-neonboy", speed: 0 },
  { id: "devil", label: "DIABLO", color: 0xfa6997, file: "neonkart-enemy-devil", speed: 21 },
  { id: "reptil", label: "REPTIL", color: 0x9bee70, file: "neonkart-enemy-reptil", speed: 19.2 },
  { id: "zombie", label: "ZOMBIE", color: 0xbca6ff, file: "neonkart-enemy-zombie", speed: 17.7 },
];
const PEDESTRIANS = [
  { kind: "witch", progress: .19 }, { kind: "witch", progress: .5 }, { kind: "witch", progress: .84 },
  { x: -22, z: -16, across: 1 }, { x: 22, z: -29, across: -1 },
  { x: -32, z: -123, across: -1 }, { x: 32, z: -123, across: 1 },
  { x: -29, z: 115, across: 1 }, { x: 29, z: 115, across: -1 },
  { kind: "saladino", progress: .115 }, { kind: "saladino", progress: .44 }, { kind: "saladino", progress: .76 },
  { kind: "wheelchair", progress: .065 }, { kind: "wheelchair", progress: .56 }, { kind: "wheelchair", progress: .89 },
];
const clamp = THREE.MathUtils.clamp;
function fallbackKart(color) {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color, metalness: .58, roughness: .3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x121826, metalness: .28, roughness: .75 });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(1.65, .5, 2.7), body);
  shell.position.y = .48; shell.castShadow = true; group.add(shell);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.2, .2, .8), body);
  nose.position.set(0, .4, -1.38); group.add(nose);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(.85, .55, .9), dark);
  seat.position.set(0, .9, .2); group.add(seat);
  const wheelGeo = new THREE.CylinderGeometry(.38, .38, .25, 12);
  for (const x of [-.92, .92]) for (const z of [-.92, .92]) {
    const wheel = new THREE.Mesh(wheelGeo, dark); wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, .38, z); wheel.castShadow = true; group.add(wheel);
  }
  return group;
}

function inPlaceClip(source) {
  const clip = source.clone();
  for (const track of clip.tracks) {
    if (!/(Hips|Root)\.position$/.test(track.name)) continue;
    const y = track.values[1];
    for (let i = 0; i < track.values.length; i += 3) {
      track.values[i] = 0; track.values[i + 1] = y; track.values[i + 2] = 0;
    }
  }
  return clip;
}

function attachModel(holder, source, targetHeight, targetLength, headingOffset = Math.PI, visualScale = 1) {
  const model = cloneSkeleton(source.scene);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  if (size.y < .001) throw new Error("Modelo 3D vacío");
  const scale = Math.min(targetHeight / size.y, targetLength / Math.max(size.x, size.z));
  // Normalize on external groups so animation/root transforms stay untouched.
  const orientation = new THREE.Group(), normalization = new THREE.Group();
  normalization.scale.setScalar(scale);
  normalization.position.set(-(box.min.x + box.max.x) * .5 * scale, -box.min.y * scale, -(box.min.z + box.max.z) * .5 * scale);
  normalization.add(model); orientation.add(normalization); orientation.rotation.y = headingOffset;
  orientation.scale.setScalar(visualScale);
  model.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true; object.receiveShadow = true;
    for (const material of [].concat(object.material || [])) material.side = THREE.FrontSide;
  });
  holder.add(orientation);
  const mixer = source.animations?.length ? new THREE.AnimationMixer(model) : null;
  if (mixer) mixer.clipAction(inPlaceClip(source.animations[0])).play();
  return { model, mixer, height: size.y * scale * visualScale, orientation };
}

function createPedestrianVisual(source, kind = "walk") {
  const holder = new THREE.Group();
  if (source) return { holder, ...attachModel(holder, source, 2.15, 1.7) };
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(.34, 1.15, 5, 8), new THREE.MeshStandardMaterial({ color: kind === "fall" ? 0xf3a2cb : 0xbbbec8, roughness: .85 }));
  coat.position.y = 1.05; coat.castShadow = true; holder.add(coat);
  return { holder, mixer: null };
}

export class NeonKartGame {
  constructor(container, onState, circuit = "city", skinId = "original") {
    setActiveTrack(circuit); this.circuit = circuit;
    this.skin = getKartSkin(skinId); this.initialSkin = this.skin; this.skinVisuals = new Map(); this.skinRequest = 0; this.skinLoading = false; this.lastChill = -Infinity;
    this.container = container; this.onState = onState;
    this.graphics = readGraphics(); this.graphicsMonitor = new KartGraphicsMonitor();
    this.graphicsTier = this.graphics.mode === "auto" ? this.graphicsMonitor.tier : this.graphics.mode;
    this.performance = { tier: this.graphicsTier, fps: 0 }; this.lastFrameAt = 0;
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xa6c8e9, 0x253149, circuit === "infernal" ? .18 : circuit === "floralis" ? .22 : circuit === "puertoMadryn" ? 1.12 : circuit === "puertoMadero" ? .95 : circuit === "sevenLakes" ? .55 : circuit === "iguazu" || circuit === "caminito" ? 1.1 : circuit === "glacier" ? .65 : circuit === "cemetery" ? .7 : circuit === "space" ? .5 : 1));
    this.camera = new THREE.PerspectiveCamera(64, 1, .1, circuit === "glacier" || circuit === "iguazu" || circuit === "caminito" || circuit === "floralis" || circuit === "sevenLakes" || circuit === "puertoMadero" || circuit === "puertoMadryn" ? 850 : 420);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(graphicsRatio(container.clientWidth, container.clientHeight, window.devicePixelRatio, this.graphicsTier, this.graphics.resolution * (this.graphics.mode === "auto" ? this.graphicsMonitor.renderScale : 1)));
    this.renderer.info.autoReset = false;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = circuit === "infernal" ? 1.28 : circuit === "floralis" ? 1.2 : circuit === "puertoMadryn" ? 1.18 : circuit === "puertoMadero" ? 1.18 : circuit === "sevenLakes" ? 1.15 : circuit === "caminito" ? 1.12 : circuit === "iguazu" ? 1.25 : circuit === "glacier" ? 1.08 : circuit === "cemetery" ? 1.13 : circuit === "space" ? 1.55 : 1.5;
    this.fillLight = new THREE.PointLight(0xc1edff, 95, 17, 2);
    this.scene.add(this.fillLight);
    this.renderer.shadowMap.enabled = this.graphics.shadows === "on" || (this.graphics.shadows === "auto" && GRAPHICS_PROFILES[this.graphicsTier].shadows);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);
    this.damageOverlay = document.createElement("div"); this.damageOverlay.className = "nk-damage-vignette";
    this.damageOverlay.setAttribute("aria-hidden", "true"); container.appendChild(this.damageOverlay);
    this.damageRemaining = 0; this.damageIntensity = 0;
    this.city = circuit === "city" ? buildBuenosAires(this.scene, { staticOnly: true, openAvenueEnds: true, avenueWidth: CITY_AVENUE_WIDTH, tier: "high" })
      : { colliders: [], update() {}, dispose() {} };
    this.track = circuit === "puertoMadryn" ? createPuertoMadrynTrackScenery(this.scene, this.renderer) : circuit === "puertoMadero" ? createPuertoMaderoTrackScenery(this.scene, this.renderer) : circuit === "sevenLakes" ? createSevenLakesTrackScenery(this.scene, this.renderer) : circuit === "floralis" ? createFloralisTrackScenery(this.scene, this.renderer) : circuit === "caminito" ? createCaminitoTrackScenery(this.scene) : circuit === "city" ? createTrackScenery(this.scene) : circuit === "space" ? createSpaceTrackScenery(this.scene) : circuit === "cemetery" ? createCemeteryTrackScenery(this.scene) : circuit === "iguazu" ? createIguazuTrackScenery(this.scene) : circuit === "glacier" ? createGlacierTrackScenery(this.scene) : createInfernalTrackScenery(this.scene);
    this.architecture = circuit === "city" ? createKartArchitecture(this.scene, this.city, this.track.buildings) : { dispose() {} };
    this.sceneryChunks = [partitionStaticScenery(this.track.root), partitionStaticScenery(this.architecture.root)];
    if (circuit === "city") { this.scene.fog.near = 110; this.scene.fog.far = 340; }
    else if (circuit === "space") { this.fillLight.color.setHex(0xa4d6ff); this.fillLight.intensity = 105; }
    else if (circuit === "cemetery") { this.fillLight.color.setHex(0xffe7c5); this.fillLight.intensity = 36; }
    else if (circuit === "glacier") { this.fillLight.color.setHex(0xd9f8ff); this.fillLight.intensity = 58; }
    else if (circuit === "iguazu") { this.fillLight.color.setHex(0xcdfbe0); this.fillLight.intensity = 48; }
    else if (circuit === "caminito") { this.fillLight.color.setHex(0xffedc8); this.fillLight.intensity = 34; }
    else if (circuit === "floralis") { this.fillLight.color.setHex(0xc5dcff); this.fillLight.intensity = 52; }
    else if (circuit === "puertoMadryn") { this.fillLight.color.setHex(0xe5f7ff); this.fillLight.intensity = 38; }
    else if (circuit === "puertoMadero") { this.fillLight.color.setHex(0xd8f4ff); this.fillLight.intensity = 45; }
    else if (circuit === "sevenLakes") { this.fillLight.color.setHex(0xfff1d8); this.fillLight.intensity = 38; }
    else { this.fillLight.color.setHex(0xe4d8cb); this.fillLight.intensity = 74; }
    this.scene.updateMatrixWorld(true);
    this.cameraObstacles = [...this.city.colliders, ...this.track.cameraSolids].map(mesh => new THREE.Box3().setFromObject(mesh, true));
    this.cameraRig = new KartCamera(this.camera, this.renderer.domElement, () => this.emit());
    this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.clock = new THREE.Clock();
    this.stick = { x: 0, y: 0 }; this.keys = new Set(); this.touch = { left: false, right: false, brake: false, jump: false, fire: false };
    this.countdownTrack = new KartCountdownTrack();
    this.mode = "menu"; this.muted = false; this.volume = 100; this.audio = null; this.windowFocused = true; this.assetsSettled = false;
    this.time = 0; this.lastUi = 0; this.lastDamage = -9; this.flash = ""; this.flashUntil = 0; this.policeNotice = null; this.policeNoticeUntil = 0; this.policeNoticeSerial = 0;
    this.scoreRewards = []; this.nextScoreRewardId = 0;
    this.karts = KARTS.map((config, index) => {
      const root = new THREE.Group(); root.name = `NeonKart / ${config.label}`;
      const fallback = fallbackKart(config.color); root.add(fallback); this.scene.add(root);
      const kart = { ...config, root, fallback, index, progress: index === 0 ? 0 : 1 - index * .013, lap: 0, mixer: null, loaded: false };
      if (index) {
        kart.driver = createRivalDriver(index, kart.speed); kart.collisions = new KartCollisionState();
        kart.stunEffect = new KartStunEffect(this.scene); kart.stunEffect.root.name = `Dizzy / ${config.label}`;
        kart.warning = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.55, 32),
          new THREE.MeshBasicMaterial({ color: 0xff684b, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }));
        kart.warning.rotation.x = -Math.PI / 2; kart.warning.position.y = .035; kart.warning.visible = false; root.add(kart.warning);
      }
      return kart;
    });
    this.player = this.karts[0];
    this.collisions = new KartCollisionState(); this.protection = new KartProtection(); this.wallHits = new KartWallHitStreak(); this.recoil = new KartRecoil(); this.driverHeight = 2.35;
    this.stunEffect = new KartStunEffect(this.scene);
    this.cockpit = new KartCockpit(this.scene, this.renderer);
    this.driverCamera = new KartDriverCamera(this.renderer.domElement);
    this.underglow = createKartAura(this.scene);
    this.pedestrians = PEDESTRIANS.map((config, index) => {
      const infernalProgress = [.095,.18,.28,.37,.52,.68][index - 3];
      const visual = createPedestrianVisual(null), path = circuit !== "city"
        ? sampleTrack(config.progress ?? infernalProgress) : config.progress !== undefined ? sampleTrack(config.progress) : null;
      const x = path?.position.x ?? config.x, z = path?.position.z ?? config.z;
      visual.holder.position.set(x, 0, z); visual.holder.visible = false; this.scene.add(visual.holder);
      return { ...config, ...visual, x, z, across: config.across ?? 1, kind: config.kind ?? "elder", visuals: {}, index,
        baseX: x, baseZ: z, normalX: path?.tangent.z ?? 1, normalZ: path ? -path.tangent.x : 0,
        mode: "walk", phase: index * 1.42, flyTime: 0, gone: false,
        attack: config.kind === "saladino" ? newSaladinoAttack(index) : config.kind === "witch" ? newWitchAttack(index) : null };
    });
    this.greenSplatter = new KartGreenSplatter(container); this.curse = new WitchCurse(); this.mineHitSerial = 0;
    this.itemPrevious = new THREE.Vector3();
    this.items = new KartItems(this.scene, {
      onReward: reward => this.receiveItem(reward),
      onTargetHit: (ped, type, attackId) => this.hitPedestrian(ped, true, type, `weapon:${attackId}`),
      onMineDrop: (position, heading) => this.mines.drop(position, heading),
      onBlast: (position, radius) => {
        for (const kart of this.karts.slice(1)) {
          const center = kart.root.position.clone(); center.y += .8;
          if (blastHits(center, position, radius + 1.2)) this.hitRivalHazard(kart, "bazooka", position);
        }
      },
      onSound: sound => { if (!this.muted) this.audio?.play(sound); },
    });
    this.items.weaponPower = this.skin.weaponPower;
    this.coins = new KartCoins(this.scene, circuit);
    this.trampolines = new KartTrampolines(this.scene, circuit);
    this.fireBombs = new KartFireBombs(this.scene, this.items.effects, {
      onHit: position => this.hurtFromBomb(position),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 55) this.audio?.play(sound, clamp(1 - distance / 65, .2, 1));
      },
    });
    this.mines = new KartRoadMines(this.scene, this.items.effects, {
      onExplosion: (position, actors) => this.hitByMine(position, actors),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 55) this.audio?.play(sound, clamp(1 - distance / 65, .2, 1));
      },
    });
    const threatSound = (sound, position) => {
      const distance = position.distanceTo(this.player.root.position);
      if (!this.muted && distance < 65) this.audio?.play(sound, clamp(1 - distance / 75, .2, 1));
    };
    this.witchSpells = new KartWitchSpells(this.scene, this.items, { onHit: () => this.hitWitchSpell(), onSound: threatSound });
    this.police = new KartPolice(this.scene, this.items, {
      onPlayerRam: (actor, token) => this.hitPedestrian(actor, true, null, token),
      onEnemyRam: side => {
        if(this.applyDamage("La patrulla te embisti\u00f3", .9, side, "crash")) {
          this.recoil.kick(side, 0, 9); this.flash = ""; this.showPoliceNotice("ram");
        }
      },
      onBullet: () => {
        if(this.applyDamage("Disparo de la patrulla", .65, 0, "policeBullet")) {
          this.flash = ""; this.showPoliceNotice("shot");
        }
      },
      onSpawn: () => this.showPoliceNotice("detected"),
      onEscape: () => this.showPoliceNotice("escaped"),
      onSound: threatSound,
    });
    this.hazards = circuit === "infernal" ? new InfernalHazards(this.scene, this.items.effects, {
      surface: this.track.volcanic,
      onPlayer: (kind, position) => this.hitInfernalHazard(kind, position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 65) this.audio?.play(sound, clamp(1 - distance / 75, .2, 1));
      },
    }) : circuit === "space" ? new SpaceHazards(this.scene, this.items.effects, {
      onPlayer: (kind, position) => this.hitSpaceHazard(kind, position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 65) this.audio?.play(sound, clamp(1 - distance / 75, .2, 1));
      },
    }) : circuit === "cemetery" ? new CemeteryHazards(this.scene, this.items.effects, {
      onPlayer: (kind, position) => this.hitCemeteryHazard(kind, position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 65) this.audio?.play(sound, clamp(1 - distance / 75, .2, 1));
      },
    }) : circuit === "glacier" ? new GlacierHazards(this.scene, this.items.effects, {
      onPlayer: (kind, position) => this.hitGlacierHazard(kind, position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 65) this.audio?.play(sound, clamp(1 - distance / 75, .2, 1));
      },
    }) : circuit === "iguazu" ? new IguazuHazards(this.scene, this.items.effects, {
      onPlayer: (kind, position) => this.hitIguazuHazard(kind, position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 75) this.audio?.play(sound, clamp(1 - distance / 85, .2, 1));
      },
    }) : circuit === "sevenLakes" ? new SevenLakesHazards(this.scene, this.items.effects, {
      onPlayer: (kind, position) => this.hitSevenLakesHazard(kind, position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 75) this.audio?.play(sound, clamp(1 - distance / 85, .2, 1));
      },
    }) : null;
    this.applyGraphics();
    this.modelPromise = this.loadModels().catch(error => { console.error("NeonKart assets", error); this.loadError = true; this.emit(); });
    this.reset();
    this.onKeyDown = event => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
      this.keys.add(event.code);
      if (event.repeat) return;
      if (event.code === "KeyP" || event.code === "Escape") this.togglePause();
      if (this.mode !== "menu" && event.code === "KeyV") this.cameraRig.cycleView();
      if (this.mode !== "menu" && event.code === "KeyC") this.cameraRig.centerLook();
      if (this.mode === "race" && event.code === "KeyQ") this.cycleWeapon();
    };
    this.onKeyUp = event => this.keys.delete(event.code);
    this.onResize = () => {
      const width = Math.max(1, this.container.clientWidth), height = Math.max(1, this.container.clientHeight);
      this.cameraRig.resize(width, height);
      this.renderer.setPixelRatio(graphicsRatio(width, height, window.devicePixelRatio, this.graphicsTier, this.graphics.resolution * (this.graphics.mode === "auto" ? this.graphicsMonitor.renderScale : 1)));
      this.renderer.setSize(width, height); this.driverCamera.resize();
    };
    window.addEventListener("keydown", this.onKeyDown); window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("resize", this.onResize);
    this.onResize(); // Set the projection before the first rendered frame.
    this.onBlur = () => { this.windowFocused = false; if (this.mode === "race" || this.mode === "countdown") this.togglePause(); this.keys.clear(); this.setJoystick(0, 0); for (const key in this.touch) this.touch[key] = false; this.syncAudio(); };
    this.onFocus = () => { this.windowFocused = true; this.audio?.resume(); this.syncAudio(); };
    this.onVisibility = () => { if (document.hidden) this.onBlur(); else this.onFocus(); this.graphicsMonitor.reset(); this.clock.getDelta(); };
    this.onNativePause = () => this.onBlur();
    window.addEventListener("neonkart-pause", this.onNativePause);
    window.addEventListener("blur", this.onBlur); window.addEventListener("focus", this.onFocus);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.loop = this.loop.bind(this); this.frame = requestAnimationFrame(this.loop);
  }

  async setSkin(id) {
    if (this.mode !== "menu") return false;
    const next = getKartSkin(id);
    if (next.id === this.skin.id && !this.skinLoading) return true;
    const request = ++this.skinRequest;
    const previous = this.skin;
    this.skin = next; this.skinLoading = true; this.emit();
    await this.modelPromise;
    if (this.disposed || request !== this.skinRequest) return false;
    try {
      let visual = this.skinVisuals.get(next.id);
      if (!visual) {
        const source = await this.loader.loadAsync(next.model);
        if (this.disposed || request !== this.skinRequest) return false;
        visual = attachModel(this.player.root, source, 2.35, 3.5, next.headingOffset, next.visualScale || 1);
        this.skinVisuals.set(next.id, visual);
      }
      for (const entry of this.skinVisuals.values()) entry.orientation.visible = entry === visual;
      this.player.mixer = visual.mixer; this.driverHeight = visual.height;
      this.player.fallback.visible = false;
      this.items.weaponPower = next.weaponPower;
      await this.renderer.compileAsync(this.scene, this.camera);
      if (this.disposed || request !== this.skinRequest) return false;
      this.skinLoading = false; this.emit();
      return true;
    } catch (error) {
      console.warn("NeonKart: no se pudo cargar la skin", next.id, error);
      this.skin = previous; this.skinLoading = false; this.emit();
      return false;
    }
  }

  setGraphics(settings) {
    const previousMode = this.graphics.mode, previousLimit = this.graphics.frameLimit;
    this.graphics = normalizeGraphics(settings);
    if (previousMode !== this.graphics.mode || previousLimit !== this.graphics.frameLimit) this.graphicsMonitor.reset();
    this.applyGraphics(); this.emit();
  }

  applyGraphics() {
    this.graphicsTier = this.graphics.mode === "auto" ? this.graphicsMonitor.tier : this.graphics.mode;
    const profile = GRAPHICS_PROFILES[this.graphicsTier];
    const shadows = this.graphics.shadows === "on" || (this.graphics.shadows === "auto" && profile.shadows);
    const changed = this.renderer.shadowMap.enabled !== shadows;
    this.renderer.shadowMap.enabled = shadows;
    this.scene.traverse(object => {
      if (object.isLight && object.shadow) {
        if (object.shadow.mapSize.x !== profile.shadowSize) {
          object.shadow.map?.dispose(); object.shadow.map = null;
          object.shadow.mapSize.set(profile.shadowSize, profile.shadowSize);
        }
      }
      if (changed && object.material) for (const material of [].concat(object.material)) material.needsUpdate = true;
    });
    this.camera.far = this.circuit === "sevenLakes" || this.circuit === "puertoMadero" || this.circuit === "puertoMadryn" ? Math.max(profile.far, 1050) : profile.far; this.camera.updateProjectionMatrix();
    this.track.setQuality?.(this.graphicsTier);
    if (this.circuit === "city") { this.scene.fog.near = profile.far * .3; this.scene.fog.far = profile.far * .81; }
    if (this.circuit === "iguazu" || this.circuit === "cemetery" || this.circuit === "caminito" || this.circuit === "floralis") { this.scene.fog.near = profile.far * .6; this.scene.fog.far = profile.far * .98; }
    if (this.circuit === "sevenLakes") { this.scene.fog.near = 450; this.scene.fog.far = 1150; }
    if (this.circuit === "puertoMadryn") { this.scene.fog.near = 530; this.scene.fog.far = 1190; }
    if (this.circuit === "puertoMadero") { this.scene.fog.near = 460; this.scene.fog.far = 940; }
    this.cockpit.displayInterval = this.graphicsMonitor.mobile ? 1 / 12 : 1 / 20;
    this.driverCamera.fps = profile.cameraFps; this.driverCamera.maxSize = profile.cameraSize;
    this.driverCamera.resize(); this.onResize?.();
    this.performance = { ...this.performance, tier: this.graphicsTier };
  }

  async loadModels() {
    const kartLoad = Promise.all(this.karts.map(async kart => {
      try {
        const source = await this.loader.loadAsync(kart === this.player ? this.initialSkin.model : modelUrl(kart.file));
        if (this.disposed) return;
        const visual = attachModel(kart.root, source, 2.35, 3.5,
          kart === this.player ? this.initialSkin.headingOffset : Math.PI,
          kart === this.player ? this.initialSkin.visualScale || 1 : 1);
        const { mixer, height } = visual;
        if (kart === this.player) { this.driverHeight = height; this.skinVisuals.set(this.initialSkin.id, visual); }
        kart.mixer = mixer; kart.fallback.visible = false; kart.loaded = true;
        this.emit();
      } catch (error) { console.warn(`NeonKart: no se pudo cargar ${kart.file}`, error); }
    }));
    const loaded = {};
    const elderLoad = Promise.all(["walk", "idle", "fall"].map(async (key, index) => {
      try { loaded[key] = await this.loader.loadAsync(modelUrl(["viejo-caminando", "viejo-respirando", "viejo-cae"][index])); }
      catch (error) { console.warn(`NeonKart: no se pudo cargar animación ${key}`, error); }
    }));
    const crowdLoad = Promise.all(Object.entries(CROWD_URLS).map(async ([key, url]) => [key, await this.loader.loadAsync(url)]));
    await Promise.all([kartLoad, elderLoad, crowdLoad, this.countdownTrack.load(), this.track.ready ?? Promise.resolve()]);
    if (this.disposed) return;
    const crowd = Object.fromEntries(await crowdLoad);
    for (const ped of this.pedestrians) {
      if (ped.kind === "elder") {
        const old = ped.holder, holder = new THREE.Group(); holder.position.copy(old.position);
        holder.name = "Peat?n / viejo";
        const visual = attachModel(holder, loaded.walk, 2.15, 1.7);
        old.removeFromParent(); old.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
        this.scene.add(holder); ped.holder = holder; ped.mixer = visual.mixer; ped.loaded = true;
        ped.actions = {};
        for (const [mode, source] of Object.entries(loaded)) {
          const action = ped.mixer.clipAction(inPlaceClip(source.animations[0]));
          if (mode === "fall") { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
          ped.actions[mode] = action;
        }
        this.setPedVisual(ped, "walk"); continue;
      }
      const old = ped.holder, holder = new THREE.Group(); holder.position.copy(old.position);
      holder.name = ped.kind === "witch" ? "Bruja" : ped.kind === "saladino" ? "Saladino" : "Peaton veloz / silla de ruedas";
      const humanoid = ped.kind === "saladino" || ped.kind === "witch";
      const visual = attachModel(holder, ped.kind === "witch" ? crowd.witch : ped.kind === "saladino" ? crowd.body : crowd.wheelchair,
        humanoid ? 2.2 : 1.8, humanoid ? 2 : 2.4);
      old.removeFromParent(); old.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      this.scene.add(holder); ped.holder = holder; ped.mixer = visual.mixer; ped.loaded = true;
      if (humanoid) {
        holder.traverse(object => { if (object.isBone && /RightHand$/.test(object.name)) ped.throwHand = object; });
        ped.mixer.stopAllAction();
        ped.actions = {};
        const clips = ped.kind === "witch" ? {walk:crowd.witch, cast:crowd.witchCast, fall:crowd.witchFall}
          : {walk:crowd.body, idle:crowd.idle, cast:crowd.cast, fall:crowd.fall};
        for (const [mode, source] of Object.entries(clips)) {
          const action = ped.mixer.clipAction(inPlaceClip(source.animations[0]));
          if (mode === "cast" || mode === "fall") { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
          if (mode === "fall") action.setDuration(1.35);
          ped.actions[mode] = action;
        }
      }
      this.setPedVisual(ped, "walk");
    }
    attachModel(this.police.root, crowd.police, 2.35, 3.5);
    this.police.actor.loaded = true;
    // Compile and upload the first scene while the menu still says "preparing".
    // Otherwise the first GPU frame can swallow the entire three-second start.
    this.updateCamera(0);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;
    this.renderFrame(0);
    this.assetsSettled = true;
    this.emit();
  }

  setPedVisual(ped, mode) {
    ped.animationElapsed = 0;
    if (!ped.loaded || this.disposed) return;
    const old = ped.actions?.[ped.mode], next = ped.actions?.[mode];
    if (next) { if (old && old !== next) old.fadeOut(.08); next.reset().setEffectiveWeight(1).fadeIn(.08).play(); }
    ped.mode = mode; ped.holder.visible = true;
  }

  reset() {
    this.countdownRemaining = 0; this.goRemaining = 0; this.resumeMode = "race";
    this.collisions.reset(); this.protection.reset(); this.wallHits.reset(); this.stunEffect.reset(); this.recoil.reset(); this.playerMovedThisStep = false; this.pedestrianSweepReady = false;
    this.damageRemaining = 0; this.damageIntensity = 0; this.damageOverlay.style.opacity = "0";
    this.curse.reset(); this.police.reset(); this.witchSpells.reset(); this.mineHitSerial = 0;
    this.speed = 0; this.heading = 0; this.steering = 0; this.accelerating = false; this.braking = false;
    this.audio?.reset(); this.track.reset?.(); this.countdownTrack.stop(); this.fireBombs.reset(); this.mines.reset(); this.hazards?.reset(); this.greenSplatter.reset(); this.cockpit.reset(); this.items.reset(); this.coins.reset(); this.trampolines.reset(); this.fireHeld = false; this.acceleration = 0; this.lastFeedback = -9;
    this.player.root.visible = true; this.driverCamera.elapsed = Infinity;
    this.cameraRig.reset(0); this.keys.clear(); this.setJoystick(0, 0); for (const key in this.touch) this.touch[key] = false; this.jumpY = 0; this.verticalSpeed = 0; this.jumpHeld = false; this.trampolineFlight = false;
    this.health = 3; this.lastChill = -Infinity; this.score = 0; this.lap = 0; this.stage = 0; this.raceCrossings = 0; this.time = 0;
    this.policeNotice = null; this.policeNoticeUntil = 0;
    this.lastDamage = -9; this.flash = ""; this.finish = null; this.raceSummary = null; this.scoreRewards = [];
    if (this.circuit === "city") this.player.root.position.set(-22, 0, 47);
    else {
      const spawn = sampleTrack(1 - 8 / TRACK_LENGTH);
      this.player.root.position.copy(spawn.position); this.player.root.position.y = 0;
      this.heading = sampleTrack(0).heading;
    }
    this.player.root.rotation.y = this.heading; this.iceTravelHeading = this.heading;
    this.karts.slice(1).forEach((kart, index) => {
      kart.touchingPlayer = false; kart.chillUntil = 0; kart.driver = createRivalDriver(kart.index, kart.speed);
      kart.collisions.reset(); kart.stunEffect.reset(); kart.warning.visible = false; kart.mineBlastRemaining = 0; kart.hazardGraceUntil = 0;
      kart.progress = 1 - (1.5 + index * 2.5) / TRACK_LENGTH; kart.lap = 0;
      const { position, heading } = sampleTrack(kart.progress, [-2.6, 2.2, 0][index]);
      kart.root.position.set(position.x, 0, position.z); kart.root.rotation.set(0, heading, 0);
      kart.minePrevious = kart.root.position.clone();
    });
    this.pedestrians.forEach(ped => {
      ped.gone = false; ped.cameraFlight = false; ped.cameraSplat = false; ped.flyTime = 0; ped.phase = ped.index * 1.42;
      if (ped.kind === "saladino") ped.attack = newSaladinoAttack(ped.index);
      if (ped.kind === "witch") ped.attack = newWitchAttack(ped.index);
      ped.holder.visible = ped.kind === "elder" ? Boolean(this.pedSources?.walk) : Boolean(ped.loaded);
      ped.z = ped.baseZ; ped.holder.position.set(ped.baseX, 0, ped.baseZ);
      if (ped.kind !== "elder" || ped.mode !== "walk") this.setPedVisual(ped, "walk");
      ped.holder.rotation.set(0, 0, 0);
    });
    this.emit();
  }

  start() {
    if (!this.assetsSettled || this.skinLoading) return;
    this.reset(); this.mode = "countdown"; this.countdownRemaining = 3;
    this.clock.getDelta(); // Do not count model loading or the menu as race time.
    this.enableAudio(); this.syncAudio();
    this.playCountdownCue(3);
    this.emit();
  }
  returnToMenu() {
    this.mode = "menu";
    this.reset();
    this.clock.getDelta();
    this.syncAudio();
  }
  updateCountdown(dt) {
    if (this.mode !== "countdown") return;
    const before = Math.max(0, Math.ceil(this.countdownRemaining - 1e-8));
    this.countdownRemaining = Math.max(0, this.countdownRemaining - dt);
    const value = Math.max(0, Math.ceil(this.countdownRemaining - 1e-8));
    if (value !== before) {
      this.playCountdownCue(value);
      if (value === 0) { this.countdownRemaining = 0; this.mode = "race"; this.goRemaining = .85; }
      this.emit();
    }
  }
  playCountdownCue(value) {
    if (this.audio) this.countdownTrack.cue(value, this.audio.context, this.audio.master);
  }
  enableAudio() {
    if (this.muted) return;
    try { this.audio ??= new KartAudio(new (window.AudioContext || window.webkitAudioContext)()); this.audio.resume(); }
    catch { this.audio = null; }
  }
  syncAudio() {
    this.countdownTrack.setPaused(this.mode === "pause" || this.mode === "menu" || !this.windowFocused || document.hidden);
    this.audio?.update({ speed: this.speed, throttle: this.accelerating, brake: this.braking,
      steering: this.steering, grounded: this.jumpY <= .01, running: this.mode === "race",
      enabled: this.mode !== "menu" && this.mode !== "pause" && this.windowFocused && !document.hidden,
      muted: this.muted, volume: this.volume / 100, police: this.police.active ? Math.max(0, 1 - this.police.root.position.distanceTo(this.player.root.position) / 85) : 0 });
    this.audio?.updateStorm(this.circuit === "floralis" && (this.mode === "race" || this.mode === "countdown") && this.windowFocused && !document.hidden && !this.muted && this.volume > 0, this.track.weather?.thunderSerial ?? 0);
  }
  togglePause() {
    if (this.mode === "race" || this.mode === "countdown") { this.resumeMode = this.mode; this.mode = "pause"; this.setJoystick(0, 0); this.keys.clear(); for (const key in this.touch) this.touch[key] = false; }
    else if (this.mode === "pause") { this.mode = this.resumeMode; this.clock.getDelta(); this.enableAudio(); }
    this.syncAudio(); this.emit();
  }
  setControl(name, value) { this.touch[name] = value; }
  setJoystick(x, y) { this.stick.x = clamp(Number.isFinite(x) ? x : 0, -1, 1); this.stick.y = clamp(Number.isFinite(y) ? y : 0, -1, 1); }
  setVolume(value) {
    this.volume = Number.isFinite(value) ? clamp(value, 0, 100) : 75;
    this.syncAudio(); this.emit();
  }
  setMuted(value) {
    this.muted = value;
    if (!value) {
      this.enableAudio();
      if (this.mode === "countdown" && this.countdownTrack.cueValue === null && this.audio) {
        const value = Math.max(0, Math.ceil(this.countdownRemaining - 1e-8));
        this.countdownTrack.cue(value, this.audio.context, this.audio.master, value - this.countdownRemaining);
      }
    }
    this.syncAudio(); this.emit();
  }

  receiveItem({ type, health }) {
    this.health = health; this.impactFeedback(.18, "land");
    if (type === "boost") {
      if (!this.collisions.remaining) this.speed = Math.max(this.speed, 32 * this.curse.multiplier);
      this.flash = "TURBO / 6 SEGUNDOS";
      if (!this.muted) this.audio?.play("boost");
    } else if (type === "health") this.flash = "+1 VIDA";
    else this.flash = `${ITEM_TYPES[type].name} / ${type === "mine" ? "3 MINAS / F PARA SOLTAR" : type === "bazooka" ? "EXPLOSIÓN DE ÁREA / 1 COHETE" : ITEM_TYPES[type].charges === 1 ? "1 USO" : "3 DISPAROS"}`;
    this.flashUntil = this.time + 1.8; this.emit();
  }

  collectCoin() {
    this.score += COIN_POINTS;
    const recovered = skinRecovery(this.health, this.coins.count, this.skin);
    if (recovered > this.health) { this.flash = "+5% VIDA / ZOMBIE"; this.flashUntil = this.time + 1.2; }
    this.health = recovered;
    if (!this.muted) this.audio?.play("coin");
    this.emit();
  }

  completeRace() {
    const breakdown = finalRaceScore({
      trackPoints: this.score, seconds: this.time, trackLength: TRACK_LENGTH,
      coins: this.coins.count, totalCoins: this.coins.coins.length, laps: LAPS_TO_WIN,
    });
    let storage = null;
    try { storage = window.localStorage; } catch { /* Storage may be disabled. */ }
    const comparison = recordRace(storage, this.circuit, {
      total: breakdown.total, seconds: this.time,
      coins: this.coins.count, totalCoins: this.coins.coins.length,
    });
    this.raceSummary = { ...breakdown, ...comparison };
  }

  selectWeapon(type) {
    if (this.mode !== "race" || !this.items.inventory.select(type)) return false;
    this.emit(); return true;
  }

  cycleWeapon() {
    if (this.mode !== "race" || !this.items.inventory.cycle()) return false;
    this.emit(); return true;
  }

  fireWeapon() {
    if (this.mode !== "race") return false;
    const fired = this.items.fire(this.player.root.position, this.heading, this.speed);
    if (fired) { this.cameraRig.impact(.12); this.emit(); }
    return fired;
  }

  updateItems(dt) {
    if (this.mode !== "race") return;
    const pressed = this.touch.fire || this.keys.has("KeyF");
    if (pressed && !this.fireHeld) this.fireWeapon();
    this.fireHeld = pressed;
    this.items.updateTarget(this.player.root.position, this.heading, this.speed);
    this.fireBombs.update(dt, this.itemPrevious, this.player.root.position);
    this.witchSpells.update(dt, this.itemPrevious, this.player.root.position);
    this.mines.update(dt, [
      ...(this.police.active ? [{id:this.police.actor,from:this.police.previous,to:this.police.root.position}] : []),
      { id: "player", from: this.itemPrevious, to: this.player.root.position },
      ...this.karts.slice(1).map(kart => ({ id: kart, from: kart.minePrevious, to: kart.root.position })),
    ]);
    this.hazards?.update(dt, [
      {id:"player",from:this.itemPrevious,to:this.player.root.position},
      ...this.karts.slice(1).map(kart=>({id:kart,from:kart.minePrevious,to:kart.root.position})),
    ]);
    this.items.updateProjectiles(dt, [...this.pedestrians, this.police.actor], this.karts.slice(1));
    this.items.updateEffects(dt, this.player.root.position, this.heading, this.speed, this.cameraRig.mode === "cockpit");
  }

  impactFeedback(intensity = 1, kind = "crash", side = 0) {
    if (this.time - this.lastFeedback < .12) return;
    this.lastFeedback = this.time;
    const strength = clamp(intensity, .08, 1) * (kind === "land" ? .55 : kind === "bump" ? .72 : 1);
    this.cameraRig.impact(strength, side);
    // Physical vibration is optional: visual response works on every platform.
    if (this.windowFocused && !document.hidden && typeof navigator.vibrate === "function") {
      try { navigator.vibrate(kind === "crash" ? [Math.round(35 + strength * 55), 25, 25] : Math.round(20 + strength * 40)); } catch { /* Unsupported device policy. */ }
    }
  }

  beginWallStun(impactSpeed, side = 0) {
    if (this.protection.active(this.time) || !this.collisions.start(impactSpeed)) return false;
    this.protection.start(this.time);
    this.speed = 0; this.accelerating = false; this.braking = false;
    this.impactFeedback(impactSpeed / 31, "crash", side);
    if (!this.muted) { this.audio?.play("crash", impactSpeed / 31); this.audio?.play("birds"); }
    this.collisions.chirpIn = .62;
    this.driverCamera.elapsed = Infinity; this.emit();
    return true;
  }

  hurtFromRival(kart, intensity = 1, side = 0) {
    return this.applyDamage(`\u00a1${kart.label} te embisti\u00f3!`, intensity, side, "crash");
  }
  hurtFromBomb(position) {
    const player = this.player.root.position;
    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));
    if (!this.applyDamage("\u00a1Bomba de Saladino!", .85, Math.sign(dx))) return false;
    this.recoil.kick(dx / length, dz / length, 14); this.speed *= .72; return true;
  }
  hitInfernalHazard(kind, position) {
    const labels = {lava: "¡Lava en la pista!", flame: "¡Columna de fuego!", fireball: "¡Bola de fuego!"};
    const player = this.player.root.position;
    const dx=player.x-position.x,dz=player.z-position.z,length=Math.max(.01,Math.hypot(dx,dz));
    if (!this.applyDamage(labels[kind], .9, Math.sign(dx), kind === "fireball" ? null : "infernalImpact")) return false;
    this.recoil.kick(dx/length,dz/length,kind === "lava" ? 5 : 9);
    this.speed *= kind === "lava" ? .58 : .4;
    return true;
  }
  hitSpaceHazard(kind, position) {
    const player = this.player.root.position;
    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));
    const meteor = kind === "meteor";
    const message = meteor ? "¡Impacto de meteorito!" : kind === "plasma" ? "¡Esfera de plasma!" : "¡Pulso de resonancia!";
    if (!this.applyDamage(message, meteor ? 1 : .7, Math.sign(dx), meteor ? null : "spaceImpact")) return false;
    this.recoil.kick(dx / length, dz / length, meteor ? 12 : kind === "plasma" ? 8 : 5);
    this.speed *= meteor ? .35 : kind === "plasma" ? .55 : .72;
    return true;
  }
  hitCemeteryHazard(kind, position) {
    const player = this.player.root.position;
    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));
    const grasp = kind === "grasp";
    if (!this.applyDamage(grasp ? "¡Manos desde la tumba!" : "¡Aparición espectral!", grasp ? .6 : .75, Math.sign(dx), "spaceImpact")) return false;
    this.recoil.kick(dx / length, dz / length, grasp ? 4 : 7);
    this.speed *= grasp ? .65 : .5;
    return true;
  }
  hitGlacierHazard(kind, position) {
    const player = this.player.root.position;
    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));
    const icicle = kind === "icicle";
    if (!this.applyDamage(icicle ? "¡Carámbano desprendido!" : "¡Bola de nieve!", icicle ? .95 : .7, Math.sign(dx), icicle ? "icefallImpact" : "snowballImpact")) return false;
    this.recoil.kick(dx / length, dz / length, icicle ? 11 : 7);
    this.speed *= icicle ? .35 : .58;
    return true;
  }
  hitIguazuHazard(kind, position) {
    const player = this.player.root.position;
    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));
    const log = kind === "log";
    if (!this.applyDamage(log ? "¡Tronco arrastrado por el río!" : "¡Chorro de las cataratas!", log ? .8 : .65, Math.sign(dx), "iguazuImpact")) return false;
    this.recoil.kick(dx / length, dz / length, log ? 8 : 5);
    this.speed *= log ? .52 : .68;
    return true;
  }
  hitSevenLakesHazard(kind, position) {
    const player = this.player.root.position;
    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));
    if (!this.applyDamage("¡Desprendimiento de roca!", .72, Math.sign(dx), "lakesRockHit")) return false;
    this.recoil.kick(dx / length, dz / length, 7);
    this.speed *= .58;
    return true;
  }
  tryChillRival(kart) {
    if (!canChillRival(this.skin, this.time, this.lastChill)) return false;
    this.lastChill = this.time; kart.chillUntil = this.time + this.skin.chillSeconds + kart.collisions.remaining;
    kart.driver.speed = Math.min(kart.driver.speed, kart.speed * this.skin.chillSpeed);
    this.flash = "FRÍO / RIVAL RALENTIZADO"; this.flashUntil = this.time + 1.1;
    this.emit(); return true;
  }

  hitRivalHazard(kart, kind, position) {
    if (kart.collisions.remaining > 0 || this.time < (kart.hazardGraceUntil || 0)) return false;
    const power = (kind === "bazooka" ? 32 : kind === "lava" ? 13 : 19) * (kind === "bazooka" ? this.skin.weaponPower : 1);
    kart.collisions.reset(); kart.collisions.start(power);
    kart.collisions.chirpIn = .85;
    const path = sampleTrack(kart.progress);
    const hazardLane = (position.x - path.position.x) * path.tangent.z -
      (position.z - path.position.z) * path.tangent.x;
    deflectRivalFromHazard(kart.driver, hazardLane);
    Object.assign(kart.driver, { phase: "recover", speed: 0, remaining: 1, cooldown: 3.4 });
    kart.hazardGraceUntil = this.time + (kind === "bazooka" ? 4.2 : 3.6);
    kart.mineBlastRemaining = kind === "bazooka" ? .7 : .55;
    kart.warning.visible = false;
    if (kind === "bazooka") this.tryChillRival(kart);
    return true;
  }
  hitByMine(position, actors) {
    const mineToken = `mine:${++this.mineHitSerial}`;
    for (const actor of actors) {
      if (actor.id === "player") {
        const dx = this.player.root.position.x - position.x, dz = this.player.root.position.z - position.z;
        const length = Math.max(.01, Math.hypot(dx, dz));
        if (this.applyDamage("¡Pisaste una mina!", 1, Math.sign(dx))) {
          this.recoil.kick(dx / length, dz / length, 12); this.speed *= .35;
        }
      } else if (actor.id.kind === "police") {
        this.hitPedestrian(actor.id, true, "mine", mineToken);
      } else {
        const kart = actor.id;
        kart.collisions.reset(); kart.collisions.start(23); kart.collisions.chirpIn = .75;
        Object.assign(kart.driver, { phase: "recover", speed: 0, remaining: 1, cooldown: 4, impactLaneSpeed: 0, impactYaw: .7, wallImpact: 0 });
        kart.mineBlastRemaining = .7; kart.warning.visible = false;
        if (!this.muted && kart.root.position.distanceTo(this.player.root.position) < 35) this.audio?.play("birds", .65);
      }
    }
    this.emit();
  }
  hitWitchSpell() {
    if(this.mode !== "race" || this.protection.active(this.time))return;
    this.curse.hit();this.speed *= this.curse.multiplier;
    this.cameraRig.impact(.23);this.flash = "\u00a1HECHIZO! VELOCIDAD REDUCIDA";this.flashUntil = this.time + 1.5;
    if(!this.muted)this.audio?.play("witchCurse");this.emit();
  }

  applyDamage(message, intensity = 1, side = 0, sound = null) {
    if (this.mode !== "race" || this.protection.active(this.time)) return false;
    if (this.time - this.lastDamage < 1.4) return false;
    this.wallHits.reset();
    this.lastDamage = this.time; this.health = Math.max(0, Math.round((this.health - skinDamage(1, this.skin)) * 100) / 100);
    if (this.health > 0) this.protection.start(this.time);
    this.damageRemaining = .85; this.damageIntensity = clamp(.5 + intensity * .35, .5, .85);
    this.damageOverlay.style.opacity = String(this.damageIntensity);
    this.impactFeedback(intensity, "crash", side);
    this.flash = message; this.flashUntil = this.time + 1.5;
    if (!this.muted && sound) this.audio?.play(sound, intensity);
    if (this.health <= 0) { this.mode = "over"; this.finish = "Sin energía. Volvé a intentarlo."; }
    this.emit();
    return true;
  }

  updatePlayer(dt) {
    if (this.mode !== "race") return;
    this.collisions.update(dt); this.curse.update(dt);
    const stunned = this.collisions.remaining > 0;
    if (stunned && this.collisions.chirpIn <= 0) {
      if (!this.muted) this.audio?.play("birds");
      this.collisions.chirpIn = .62;
    }
    const gasInput = this.stick.y < -.2 || this.keys.has("KeyW") || this.keys.has("ArrowUp");
    const brakeInput = this.touch.brake || this.stick.y > .2 || this.keys.has("KeyS") || this.keys.has("ArrowDown");
    const gas = !stunned && gasInput, brake = !stunned && brakeInput;
    const steer = clamp(this.stick.x + Number(this.touch.right || this.keys.has("KeyD") || this.keys.has("ArrowRight"))
      - Number(this.touch.left || this.keys.has("KeyA") || this.keys.has("ArrowLeft")), -1, 1);
    this.itemPrevious.copy(this.player.root.position); this.playerMovedThisStep = true; this.pedestrianSweepReady = true;
    const boosting = !stunned && this.items.inventory.boostRemaining > 0;
    const icy = this.circuit === "glacier";
    const speedBefore = this.speed;
    this.accelerating = gas || (boosting && !brake); this.braking = brake;
    if (stunned) this.speed = 0;
    else if (brake) this.speed -= (this.speed > 0 ? (icy ? ICE_BRAKE_DECELERATION : 39) : 16) * dt;
    else if (gas || boosting) this.speed += skinAcceleration(boosting ? 36 : icy ? ICE_ACCELERATION : 24, this.skin) * this.curse.multiplier * dt;
    else if (this.trampolineFlight && this.jumpY > .001) this.speed = THREE.MathUtils.damp(this.speed, TRAMPOLINE_CRUISE_SPEED, 2, dt);
    else this.speed = THREE.MathUtils.damp(this.speed, 0, icy ? ICE_COAST_DRAG : 1.45, dt);
    const current = this.player.root.position;
    const trackDistance = nearestTrack(current.x, current.z).distance;
    const maxSpeed = skinMaxSpeed(trackDistance > TRACK_WIDTH * .35 ? (boosting ? 30 : 22) : (boosting ? (icy ? 41 : 44) : (icy ? 29 : 31)), this.skin) * this.curse.multiplier;
    // Return smoothly to normal pace when the six-second turbo expires.
    this.speed = clamp(this.speed, -9 * this.curse.multiplier, Math.max(maxSpeed, speedBefore - (this.curse.remaining > 0 ? 48 : 18) * dt));
    const turn = advanceSteering(this.heading, this.steering, steer, this.speed, dt);
    this.heading = turn.heading; this.steering = turn.steering;
    const travelHeading = icy ? (this.iceTravelHeading = advanceIceTravelHeading(this.iceTravelHeading, this.heading, this.speed, dt)) : this.heading;
    const previousX = current.x, previousZ = current.z;
    const nextX = current.x - Math.sin(travelHeading) * this.speed * dt;
    const nextZ = current.z - Math.cos(travelHeading) * this.speed * dt;
    const clear = canDrive(nextX, nextZ);
    if (clear) {
      current.x = nextX; current.z = nextZ;
      this.wallHits.rearm(TRACK_WIDTH / 2 - 1.35 - .25 - nearestTrack(current.x, current.z).distance);
    } else {
      // A brush along a barrier uses only the perpendicular impact speed.
      const nearest = nearestTrack(nextX, nextZ), center = sampleTrack(nearest.progress).position;
      const length = Math.max(.001, Math.hypot(nextX - center.x, nextZ - center.z));
      const nx = (nextX - center.x) / length, nz = (nextZ - center.z) / length;
      const outward = Math.max(0, (nextX - current.x) * nx + (nextZ - current.z) * nz);
      const impactSpeed = outward / Math.max(dt, .001);
      const wallHit = this.wallHits.hit(impactSpeed, this.time);
      if (wallHit?.stun && this.beginWallStun(impactSpeed, nx)) {
        const x = current.x - nx * .28, z = current.z - nz * .28;
        if (canDrive(x, z)) { current.x = x; current.z = z; }
      } else {
        const slideX = nextX - nx * (outward + .015), slideZ = nextZ - nz * (outward + .015);
        if (canDrive(slideX, slideZ)) { current.x = slideX; current.z = slideZ; }
        const ratio = impactSpeed / Math.max(.001, Math.abs(this.speed));
        this.speed *= ratio > .75 ? 0 : 1 - ratio * ratio;
        if (wallHit && !this.muted) this.audio?.play("crash", impactSpeed / 31);
      }
    }
    // Rival recoil is an external push, not a wall impact or a player stun.
    // Slide along the ribbon and dissipate it without taking control away.
    const recoil = this.recoil.step(dt);
    if (canDrive(current.x + recoil.x, current.z + recoil.z)) {
      current.x += recoil.x; current.z += recoil.z;
    } else {
      if (canDrive(current.x + recoil.x, current.z)) current.x += recoil.x;
      if (canDrive(current.x, current.z + recoil.z)) current.z += recoil.z;
    }
    const jumpPressed = this.touch.jump || this.keys.has("Space");
    const wasAirborne = this.jumpY > .001;
    if (!this.collisions.remaining && jumpPressed && !this.jumpHeld && this.jumpY <= .001) {
      this.verticalSpeed = skinJumpSpeed(7.8, this.skin); if (!this.muted) this.audio?.play("jump");
    }
    this.jumpHeld = jumpPressed;
    if (this.verticalSpeed || this.jumpY > 0) {
      this.jumpY = Math.max(0, this.jumpY + this.verticalSpeed * dt);
      this.verticalSpeed = this.jumpY ? this.verticalSpeed - (this.trampolineFlight ? TRAMPOLINE_GRAVITY : 19) * dt : 0;
    }
    if (wasAirborne && this.jumpY <= .001) {
      this.trampolineFlight = false;
      if (!this.muted) this.audio?.play("land", .65);
      this.impactFeedback(.65, "land");
    }
    const pad = this.trampolines.trigger(this.itemPrevious, current, this.jumpY <= .001 && !this.collisions.remaining);
    if (pad) {
      this.trampolineFlight = true;
      this.verticalSpeed = TRAMPOLINE_VERTICAL_SPEED;
      this.jumpY = .12;
      this.speed = Math.max(this.speed, TRAMPOLINE_CRUISE_SPEED);
      this.flash = "TRAMPOLIN / MONEDAS EN EL AIRE";
      this.flashUntil = this.time + 1.25;
      this.cameraRig.impact(.2);
      if (!this.muted) this.audio?.play("trampoline");
    }
    this.acceleration = clamp((this.speed - speedBefore) / Math.max(dt, .001), -40, 26);
    current.y = this.jumpY;
    this.items.collect(this.itemPrevious, current, this.health, this.driverHeight);
    this.coins.collect(this.itemPrevious, current, () => this.collectCoin(), skinCoinRadius(1, this.skin));
    this.player.root.rotation.y = this.heading;
    if (this.raceCrossings === 0 && this.stage === 0 && crossedStart(current.x, current.z, previousZ)) this.raceCrossings = 1;
    const checkpoint = advanceCheckpoints(this.stage, current.x, current.z, previousZ);
    this.stage = checkpoint.stage;
    if (checkpoint.lap) {
      this.lap++; this.raceCrossings++;
      this.flash = this.lap >= LAPS_TO_WIN ? "¡META!" : `¡Vuelta ${this.lap} completada!`;
      this.flashUntil = this.time + 2.5;
      if (!this.muted) this.audio?.play("lap");
      if (this.lap >= LAPS_TO_WIN) { this.mode = "win"; this.completeRace(); this.finish = `¡Ganaste en ${this.time.toFixed(1)} segundos!`; }
      this.emit();
    }
    // Avoid a stale, paused hit when returning to the same coordinate.
    if (Math.abs(current.x - previousX) + Math.abs(current.z - previousZ) > 0) this.player.root.updateMatrixWorld();
  }

  updateRivals(dt) {
    if (this.mode !== "race") return;
    const player = this.player.root.position, nearest = nearestTrack(player.x, player.z);
    const path = sampleTrack(nearest.progress);
    const playerLane = (player.x - path.position.x) * path.tangent.z - (player.z - path.position.z) * path.tangent.x;
    for (const kart of this.karts.slice(1)) {
      kart.minePrevious.copy(kart.root.position);
      kart.collisions.update(dt);
      kart.mineBlastRemaining = Math.max(0, kart.mineBlastRemaining - dt);
      let gap = nearest.progress - kart.progress; gap = (gap + 1.5) % 1 - .5;
      const distanceBefore = kart.root.position.distanceTo(player);
      advanceRivalDriver(kart.driver, { dt, baseSpeed: kart.speed * (this.circuit === "glacier" ? .9 : 1) * (this.time < kart.chillUntil ? this.skin.chillSpeed : 1), index: kart.index, gap: gap * TRACK_LENGTH,
        distance: distanceBefore, playerLane, playerSpeed: Math.max(0, this.speed),
        wallLane: this.circuit === "infernal" ? undefined : TRACK_WIDTH / 2 - 1.75,
        allowed: this.time > 3 && !kart.touchingPlayer, stunned: kart.collisions.remaining > 0 });
      if (kart.driver.wallImpact > 0) {
        const impact = kart.driver.wallImpact; kart.driver.wallImpact = 0;
        if (kart.collisions.start(Math.max(8, impact))) {
          kart.warning.visible = false;
          if (kart.chillUntil > this.time) kart.chillUntil = this.time + kart.collisions.remaining + this.skin.chillSeconds;
          if (!this.muted) { this.audio?.play("crash", impact / 24); this.audio?.play("birds", .65); }
          kart.collisions.chirpIn = .8;
          this.flash = `${kart.label} / CONTRA EL MURO`; this.flashUntil = this.time + 1.2; this.emit();
        }
      }
      const oldX = kart.root.position.x, oldZ = kart.root.position.z, before = kart.progress;
      if (!kart.collisions.remaining) kart.progress = (kart.progress + kart.driver.speed * dt / TRACK_LENGTH) % 1;
      if (kart.progress < before) kart.lap++;
      const { position, heading } = sampleTrack(kart.progress, kart.driver.lane);
      kart.root.position.set(position.x, kart.collisions.remaining ? .025 : .07 + .025 * Math.sin(this.time * 17 + kart.index), position.z);
      const blastArc = Math.sin(Math.PI * kart.mineBlastRemaining / .7);
      kart.root.position.y += blastArc * 1.15; kart.root.rotation.z = blastArc * .28;
      const vx = dt > 0 ? (position.x - oldX) / dt : -Math.sin(heading) * kart.driver.speed;
      const vz = dt > 0 ? (position.z - oldZ) / dt : -Math.cos(heading) * kart.driver.speed;
      const facing = !kart.collisions.remaining && dt > 0 && Math.hypot(vx, vz) > .1 ? Math.atan2(-vx, -vz) : heading;
      const angle = Math.atan2(Math.sin(facing + kart.driver.impactYaw - kart.root.rotation.y), Math.cos(facing + kart.driver.impactYaw - kart.root.rotation.y));
      kart.root.rotation.y += dt > 0 ? angle * (1 - Math.exp(-dt * 10)) : angle;
      const chilled = this.time < kart.chillUntil;
      kart.warning.visible = chilled || (!kart.collisions.remaining && (kart.driver.phase === "aim" || kart.driver.phase === "ram"));
      kart.warning.material.color.setHex(chilled ? 0x8bfffa : 0xff684b);
      kart.warning.material.opacity = kart.driver.phase === "aim" ? .4 + .2 * Math.sin(this.time * 10) : .85;
      const distance = kart.root.position.distanceTo(player);
      if (distance > 3.4 || this.jumpY >= .85) kart.touchingPlayer = false;
      const hit = this.jumpY < .85 && this.time > 2.5 && kart.driver.phase !== "knockback" && !kart.collisions.remaining ? kartContactSweep(
        this.playerMovedThisStep ? this.itemPrevious : player, player,
        { x: oldX, z: oldZ }, kart.root.position) : null;
      if (hit) {
        if (!kart.touchingPlayer) this.wallHits.reset();
        // Use the entry normal, even when a fast sweep ended beyond the rival.
        const contact = rivalContact({ x: hit.nx * KART_CONTACT_DISTANCE, z: hit.nz * KART_CONTACT_DISTANCE, speed: this.speed, heading: this.heading },
          { x: 0, z: 0, speed: kart.driver.speed, heading, vx, vz });
        const side = -hit.nx * Math.cos(this.heading) + hit.nz * Math.sin(this.heading);
        const playerRam = contact.playerRam;
        const enemyRam = contact.enemyRam && !playerRam;
        if (!kart.touchingPlayer) {
          kart.touchingPlayer = true;
          if (playerRam) {
            const rivalPath = sampleTrack(kart.progress);
            const awayLane = -hit.nx * rivalPath.tangent.z + hit.nz * rivalPath.tangent.x;
            deflectRivalDriver(kart.driver, Math.abs(awayLane) > .15 ? awayLane : (kart.driver.lane || (kart.index % 2 ? 1 : -1)), contact.closingSpeed, this.speed);
            this.tryChillRival(kart);
            // Transfer the player's forward momentum to the rival. NeonBoy
            // keeps the position and speed earned through acceleration.
            const progressBeforePush = kart.progress;
            kart.progress = (nearestTrack(player.x, player.z).progress + (KART_CONTACT_DISTANCE + .55) / TRACK_LENGTH) % 1;
            if (progressBeforePush > .9 && kart.progress < .1) kart.lap++;
            const shifted = sampleTrack(kart.progress, kart.driver.lane).position;
            kart.root.position.x = shifted.x; kart.root.position.z = shifted.z;
            kart.warning.visible = false;
            this.impactFeedback(.25 + contact.closingSpeed / 38, "bump", side);
            if (!this.muted) this.audio?.play("bump", contact.closingSpeed / 24);
          } else if (enemyRam) {
            if (this.hurtFromRival(kart, .5 + contact.closingSpeed / 45, side)) {
              this.recoil.kick(hit.nx, hit.nz, contact.closingSpeed); this.speed *= .55;
            }
            kart.driver.phase = "recover"; kart.driver.remaining = 1.4; kart.driver.cooldown = 4.5 + kart.index;
          } else if (contact.closingSpeed >= 3) {
            this.impactFeedback(.25 + contact.closingSpeed / 38, "bump", side);
            if (!this.muted) this.audio?.play("bump", contact.closingSpeed / 24);
          }
        }
        if (!playerRam) {
          // Incoming attacks and stationary obstruction remain solid.
          const x = position.x + hit.nx * (KART_CONTACT_DISTANCE + .025);
          const z = position.z + hit.nz * (KART_CONTACT_DISTANCE + .025);
          if (canDrive(x, z)) { player.x = x; player.z = z; }
          else {
            if (canDrive(x, player.z)) player.x = x;
            if (canDrive(player.x, z)) player.z = z;
            const separation = Math.hypot(player.x - position.x, player.z - position.z);
            if (separation < KART_CONTACT_DISTANCE) {
              const rivalPath = sampleTrack(kart.progress);
              const awayLane = -hit.nx * rivalPath.tangent.z + hit.nz * rivalPath.tangent.x;
              const laneLimit = this.circuit === "infernal" ? 5.3 : TRACK_WIDTH / 2 - 1.75;
              kart.driver.lane = clamp(kart.driver.lane + awayLane * (KART_CONTACT_DISTANCE - separation + .04), -laneLimit, laneLimit);
              const shifted = sampleTrack(kart.progress, kart.driver.lane).position;
              kart.root.position.x = shifted.x; kart.root.position.z = shifted.z;
            }
          }
        }
      }
      kart.stunEffect.update(kart.root.position, this.time, kart.collisions.remaining);
      if (kart.collisions.remaining && kart.collisions.chirpIn <= 0 && distance < 18) {
        if (!this.muted) this.audio?.play("birds", .45);
        kart.collisions.chirpIn = .8;
      }
      if (kart.lap > LAPS_TO_WIN && this.mode === "race") {
        this.mode = "over"; this.finish = `${kart.label} lleg\u00f3 primero. \u00a1Prob\u00e1 otra vez!`; this.emit();
      }
    }
    this.playerMovedThisStep = false;
  }

  showPoliceNotice(kind) {
    this.policeNotice = { kind, id: ++this.policeNoticeSerial };
    this.policeNoticeUntil = this.time + (kind === "escaped" || kind === "defeated" ? 3 : 2);
    this.emit();
  }

  hitPedestrian(ped, byPlayer, weapon = null, token = null) {
    if (ped.gone || ped.mode === "fall") return;
    if(ped.kind === "police") {
      if(!this.police.hit(token ?? `impact:${this.time}`))return;
      if(weapon === "fire" || weapon === "bazooka")this.items.effects.ignite(ped);
      this.showPoliceNotice("defeated");
    }
    ped.cameraFlight = ped.kind === "witch" && byPlayer && !weapon;ped.cameraSplat = false;
    if(ped.actions?.fall)ped.actions.fall.setDuration(ped.cameraFlight ? .68 : 1.35);
    ped.flyTime = 0; ped.flyStart = ped.holder.position.clone(); ped.flyYaw = ped.holder.rotation.y;
    const power = clamp(Math.abs(this.speed) * .4, 7, 13);
    ped.flyX = -Math.sin(this.heading) * power + ped.across * 1.5; ped.flyZ = -Math.cos(this.heading) * power;
    if (ped.attack) ped.attack.phase = "down";
    this.fireBombs.cancelCharge(ped); this.witchSpells.cancelCharge(ped); this.setPedVisual(ped, "fall"); ped.mode = "fall";
    const impactPosition = ped.flyStart.clone(); impactPosition.y += .95;
    this.items.effects.greenImpact(impactPosition, this.heading, power / 13);
    if (weapon === "fire" || weapon === "bazooka") this.items.effects.ignite(ped);
    if (byPlayer && !weapon && !ped.cameraFlight) this.greenSplatter.splash(power / 13);
    if (!this.muted) {
      if (!weapon) this.audio?.play("pedestrianHit", .55 + power / 29);
      this.audio?.play("scream", ped.kind === "saladino" ? .95 : .8);
    }
    if (byPlayer) {
      if (!weapon) this.wallHits.reset();
      const points = crowdPoints(ped.kind); this.score += points;
      if (!weapon) {
        const impactSpeed = Math.abs(this.speed);
        this.impactFeedback(.4 + impactSpeed / 62, "bump", ped.across);
      }
      // Keep separate keyed rewards so consecutive hits replay the animation.
      // Three slots bound the HUD and preserve each survivor's screen position.
      if (this.scoreRewards.length === 3) this.scoreRewards = this.scoreRewards.slice(1);
      const slot = [0, 1, 2].find(value => !this.scoreRewards.some(reward => reward.slot === value));
      this.scoreRewards = [...this.scoreRewards, { id: ++this.nextScoreRewardId, slot, amount: points,
        label: ped.kind === "police" ? "PATRULLA ELIMINADA" : ped.kind === "witch" ? "BRUJA" : ped.kind === "wheelchair" ? "PEAT\u00d3N VELOZ / X2" : ped.kind === "saladino" ? "SALADINO" : weapon ? "BLANCO ALCANZADO" : "PEAT\u00d3N" }];
      if (!this.muted) this.audio?.play("score");
      this.emit();
    }
  }

  finishScoreReward(id) {
    const rewards = this.scoreRewards.filter(reward => reward.id !== id);
    if (rewards.length === this.scoreRewards.length) return;
    this.scoreRewards = rewards; this.emit();
  }

  updatePedestrians(dt) {
    if (this.mode !== "race") return;
    const player = this.player.root.position, playerFrom = this.pedestrianSweepReady ? this.itemPrevious : player;
    for (const ped of this.pedestrians) {
      if (ped.gone) continue;
      if (ped.mode === "fall") {
        ped.flyTime += dt; const t = ped.flyTime;
        if(ped.cameraFlight)continue;
        const pose = wheelchairFlight(t);
        ped.holder.position.set(ped.flyStart.x + ped.flyX * t, ped.flyStart.y + pose.y, ped.flyStart.z + ped.flyZ * t);
        ped.holder.rotation.set(pose.pitch, ped.flyYaw + pose.yaw, pose.roll);
        if (pose.gone) { ped.holder.visible = false; ped.gone = true; }
        continue;
      }
      const oldX = ped.holder.position.x, oldZ = ped.holder.position.z;
      ped.phase += dt;
      if (ped.kind === "saladino") {
        const distance = Math.hypot(player.x - oldX, player.z - oldZ);
        const event = advanceSaladinoAttack(ped.attack, dt, distance);
        if (event === "windup") this.setPedVisual(ped, "cast");
        if (event === "throw") this.fireBombs.launch(ped, player, this.heading, this.speed);
        if (event === "recover") this.setPedVisual(ped, "walk");
        if (ped.attack.phase === "cast") {
          ped.holder.rotation.y = Math.atan2(oldX - player.x, oldZ - player.z);
          if (!ped.attack.released) this.fireBombs.charge(ped, player);
        }
      }
      if(ped.kind === "witch") {
        const distance = Math.hypot(player.x-oldX,player.z-oldZ),event = advanceWitchAttack(ped.attack,dt,distance);
        if(event === "windup")this.setPedVisual(ped,"cast");
        if(event === "throw")this.witchSpells.launch(ped,player,this.heading,this.speed);
        if(event === "recover")this.setPedVisual(ped,"walk");
        if(ped.attack.phase === "cast") {
          ped.holder.rotation.y = Math.atan2(oldX-player.x,oldZ-player.z);
          if(!ped.attack.released)this.witchSpells.charge(ped,player);
        }
      }
      if (ped.kind === "wheelchair") {
        const wave = ped.phase * 1.8, offset = Math.sin(wave) * 4;
        ped.holder.position.set(ped.baseX + ped.normalX * offset, .02 + .015 * Math.sin(ped.phase * 14), ped.baseZ + ped.normalZ * offset);
        const direction = Math.cos(wave) >= 0 ? 1 : -1;
        ped.holder.rotation.y = Math.atan2(-ped.normalX * direction, -ped.normalZ * direction);
        ped.holder.rotation.z = Math.sin(wave) * .045;
      } else if (ped.attack?.phase !== "cast") {
        const moving = ped.kind === "witch" || Math.sin(ped.phase * .75) > -.48, mode = moving ? "walk" : "idle";
        if (ped.mode !== mode) this.setPedVisual(ped, mode);
        if (ped.kind === "elder") {
          ped.holder.position.x = ped.baseX + Math.sin(ped.phase * .75) * 2.3 * ped.across;
          ped.holder.rotation.y = ped.across > 0 ? -Math.PI / 2 : Math.PI / 2;
        } else if (moving) {
          const offset = Math.sin(ped.phase * .55) * 3.6, direction = Math.cos(ped.phase * .55) >= 0 ? 1 : -1;
          ped.holder.position.set(ped.baseX + ped.normalX * offset, 0, ped.baseZ + ped.normalZ * offset);
          ped.holder.rotation.y = Math.atan2(-ped.normalX * direction, -ped.normalZ * direction);
        }
      }
      // Sweep both moving bodies: a fast chair and a turbo kart cannot swap sides
      // between frames without registering the collision exactly once.
      const from = { x: playerFrom.x - oldX, y: 0, z: playerFrom.z - oldZ };
      const to = { x: player.x - ped.holder.position.x, y: 0, z: player.z - ped.holder.position.z };
      if (this.jumpY < .85 && segmentSphereHit(from, to, { x: 0, y: 0, z: 0 }, ped.kind === "wheelchair" ? 1.85 : 1.65) !== null) this.hitPedestrian(ped, true);
    }
    this.pedestrianSweepReady = false;
  }

  updateWitchCameraFlights() {
    for(const ped of this.pedestrians) {
      if(!ped.cameraFlight || ped.gone || ped.mode !== "fall")continue;
      const u = Math.min(1,ped.flyTime/.68),target = this.camera.position.clone().addScaledVector(this.camera.getWorldDirection(new THREE.Vector3()),.85);
      target.y -= 1;
      ped.holder.position.copy(ped.flyStart).lerp(target,u*u);ped.holder.position.y += Math.sin(u*Math.PI)*1.15;
      ped.holder.rotation.set(u*Math.PI*1.25,ped.flyYaw+u*Math.PI*2,Math.sin(u*Math.PI)*.5);
      if(u>=1 && !ped.cameraSplat) {
        ped.cameraSplat = true;ped.gone = true;ped.holder.visible = false;
        this.greenSplatter.windshieldSplash();this.cameraRig.impact(.9);
        if(!this.muted)this.audio?.play("witchGlass");
      }
    }
  }

  updateCamera(dt) {
    const position = this.player.root.position;
    this.cameraRig.enabled = this.mode === "race" || this.mode === "countdown";
    const interior = this.cameraRig.mode === "cockpit";
    this.blinkOff = this.protection.active(this.time) && Math.floor(this.time * 8) % 2 === 1;
    this.player.root.visible = !interior && !this.blinkOff; this.underglow.visible = !interior; this.cockpit.root.visible = interior;
    const motionDt = this.mode === "race" || this.mode === "countdown" ? dt : 0;
    this.cameraRig.update(motionDt, position, this.heading, this.cameraObstacles, {
      speed: this.speed, acceleration: this.acceleration, steering: this.steering, grounded: this.jumpY <= .01, boost: this.items.inventory.boostRemaining > 0 && !this.collisions.remaining, stunned: this.collisions.remaining > 0,
    });
    this.cockpit.update(motionDt, position, this.heading, { speed: this.speed, steering: this.steering,
      throttle: this.accelerating, brake: this.braking, health: this.health, lap: this.lap + 1, boost: this.items.inventory.boostRemaining });
    updateKartAura(this.underglow, { position, heading: this.heading, time: this.time + 3 - this.countdownRemaining,
      speed: this.speed, boost: this.items.inventory.boostRemaining > 0, stunned: this.collisions.remaining > 0, jump: this.jumpY });
    this.stunEffect.update(position, this.time, this.collisions.remaining);
    for (const kart of this.karts.slice(1)) kart.stunEffect.update(kart.root.position, this.time, kart.collisions.remaining);
    if (this.mode !== "pause") this.damageRemaining = Math.max(0, this.damageRemaining - dt);
    this.damageOverlay.style.opacity = String(this.damageIntensity * Math.pow(this.damageRemaining / .85, 1.4));
    this.updateWitchCameraFlights();
    this.greenSplatter.update(this.mode === "pause" ? 0 : dt);
    // A soft moving key light keeps the driver readable from either side.
    this.fillLight.position.copy(position).lerp(this.camera.position, .5);
    this.fillLight.position.y = position.y + 4.5;
  }

  renderFrame(dt = 0) {
    this.renderer.info.reset();
    const actors = [...this.karts.slice(1).map(kart => kart.root), ...this.pedestrians.map(ped => ped.holder)];
    renderNearbyActors(actors, this.camera.position, this.player.root.position, GRAPHICS_PROFILES[this.graphicsTier].actorDistance, () => {
      this.renderer.render(this.scene, this.camera);
      if (this.graphics.driverCamera) this.driverCamera.render(dt, this.renderer, this.scene, this.player.root, this.cockpit.root, this.underglow, this.fillLight, this.heading, [...this.karts.slice(1).flatMap(kart => [kart.root, kart.stunEffect.root]), ...this.pedestrians.map(ped => ped.holder), this.fireBombs.root, this.witchSpells.root, this.police.bulletRoot, this.items.effects.root, ...this.items.projectiles.map(shot => shot.mesh)], this.collisions.remaining > 0, this.blinkOff);
    });
  }

  emit() {
    if (this.disposed) return;
    const rank = 1 + this.karts.slice(1).filter(kart => kart.lap + kart.progress > this.raceCrossings + nearestTrack(this.player.root.position.x, this.player.root.position.z).progress).length;
    this.onState({
      performance: this.performance, loadError: Boolean(this.loadError),
      countdown: Math.max(0, Math.ceil(this.countdownRemaining - 1e-8)), go: this.goRemaining > 0,
      circuit: this.circuit, skinId: this.skin.id, skinName: this.skin.name, skinAbility: this.skin.ability, trackLength: TRACK_LENGTH, mode: this.mode, health: this.health, score: this.score, scoreRewards: this.scoreRewards,
      coins: this.coins.count, totalCoins: this.coins.coins.length, raceSummary: this.raceSummary,
      lap: Math.min(this.lap + 1, LAPS_TO_WIN), lapsTotal: LAPS_TO_WIN,
      rank, speed: Math.round(Math.abs(this.speed) * 3.6), time: this.time,
      loaded: this.karts.filter(kart => kart.loaded).length, ready: this.assetsSettled && !this.skinLoading,
      flash: this.time < this.flashUntil ? this.flash : "", finish: this.finish,
      crateHint: this.items.targetHint,
      weapon: this.items.inventory.weapon, weapons: this.items.inventory.arsenal, boostRemaining: this.items.inventory.boostRemaining,
      stunRemaining: this.collisions.remaining, stunDuration: this.collisions.duration, protectionRemaining: this.protection.remaining(this.time),
      muted: this.muted, cameraMode: this.cameraRig.mode, slowRemaining: this.curse.remaining, policeHealth: this.police.active ? this.police.state.health : 0,
      policeNotice: this.time < this.policeNoticeUntil ? this.policeNotice : null,
    });
  }

  loop(now = performance.now()) {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    if (document.hidden || !this.windowFocused) { this.clock.getDelta(); this.lastFrameAt = 0; return; }
    const active = this.mode === "race" || this.mode === "countdown";
    const scheduled = nextGraphicsFrame(this.lastFrameAt, now, active ? this.graphics.frameLimit : 12);
    if (scheduled === null) return;
    this.lastFrameAt = scheduled;
    const elapsed = this.clock.getDelta(), dt = Math.min(elapsed, .05);
    // Normal frames use real elapsed time. A shader/upload stall must never
    // skip a displayed number or its beep; extend the held grid in that case.
    if (this.mode === "countdown") this.updateCountdown(Math.min(elapsed, 1));
    else if (this.mode === "race") {
      this.goRemaining = Math.max(0, this.goRemaining - elapsed);
      this.time += dt; this.items.tick(dt); this.coins.update(dt); this.trampolines.update(dt);
      this.updatePlayer(dt);
      if (this.mode === "race") { this.updateRivals(dt); this.updatePedestrians(dt); this.police.update(dt,{player:this.player.root.position,from:this.itemPrevious,speed:this.speed,heading:this.heading}); if(this.mode === "race")this.updateItems(dt); }
      for (const kart of this.karts) updateActorAnimation(kart, dt, this.player.root.position, kart === this.player);
      for (const ped of this.pedestrians) if (!ped.gone) updateActorAnimation(ped, dt, this.player.root.position, ped.mode === "fall" || ped.mode === "cast");
    }
    if (this.mode !== "menu") {
      this.city.update(dt, this.player.root.position);
      this.track.update(this.time + (3 - this.countdownRemaining), this.mode === "race", this.player.root.position, this.countdownRemaining > 0 ? Math.max(0, Math.ceil(this.countdownRemaining - 1e-8)) : null);
      this.updateCamera(dt);
      this.renderFrame(this.mode === "race" || this.mode === "countdown" ? dt : 0);
    }
    this.syncAudio();
    const sample = this.graphicsMonitor.sample(elapsed * 1000, this.graphics, this.mode === "race");
    if (sample) {
      if (sample.tier !== this.graphicsTier) this.applyGraphics();
      else if (sample.renderScale !== this.performance.renderScale) this.onResize();
      const canvas = this.renderer.domElement;
      this.performance = { ...sample, width: canvas.width, height: canvas.height, calls: this.renderer.info.render.calls };
    }
    this.lastUi += dt;
    if (this.lastUi > .12) { this.lastUi = 0; this.emit(); }
  }

  dispose() {
    this.disposed = true; cancelAnimationFrame(this.frame);
    window.removeEventListener("keydown", this.onKeyDown); window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("neonkart-pause", this.onNativePause);
    window.removeEventListener("blur", this.onBlur); window.removeEventListener("focus", this.onFocus);
    document.removeEventListener("visibilitychange", this.onVisibility);
    for (const kart of this.karts.slice(1)) { kart.stunEffect.dispose(); kart.warning.geometry.dispose(); kart.warning.material.dispose(); }
    for (const batch of this.sceneryChunks) batch.dispose();
    this.damageOverlay.remove(); this.greenSplatter.dispose(); this.witchSpells.dispose(); this.police.dispose(); this.mines.dispose(); this.hazards?.dispose();
    this.countdownTrack.stop(); this.fireBombs.dispose(); this.stunEffect.dispose(); this.driverCamera.dispose(); this.items.dispose(); this.coins.dispose(); this.trampolines.dispose(); this.cameraRig.dispose(); this.cockpit.dispose(); this.architecture.dispose(); this.city.dispose(); this.track.dispose();
    this.underglow.geometry.dispose(); this.underglow.material.dispose(); this.underglow.removeFromParent();
    const geometries = new Set(), materials = new Set(), textures = new Set();
    const roots = [this.police.root, ...this.karts.map(k => k.root), ...this.pedestrians.flatMap(p => [p.holder, ...Object.values(p.visuals).map(v => v.holder)])];
    for (const actor of [...this.karts, ...this.pedestrians]) { actor.mixer?.stopAllAction(); if (actor.mixer) actor.mixer.uncacheRoot(actor.mixer.getRoot()); }
    for (const root of roots) root.traverse(object => {
      if (!object.isMesh) return;
      geometries.add(object.geometry);
      for (const material of [].concat(object.material || [])) {
        materials.add(material); for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
    });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    this.audio?.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
