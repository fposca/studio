import { FOOT_WEAPONS, footWeaponDamage, weaponFlight } from './kartFootWeapons.js';
import { neonBurguerBeacon } from './neonBurguerBeacon.js';
import { canRaceOnCircuit } from './kartIceAccess.js';
import { rivalKartsForCircuit } from './kartRivalRoster.js';
import { KartSignaturePower } from './KartSignaturePower.js';
import { signatureFor, canUseSignature, signatureMotion, signatureDrive } from './kartSignatureRules.js';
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
import { createUnderwaterTrackScenery } from "./UnderwaterTrackScenery.js";
import { UnderwaterHazards } from "./UnderwaterHazards.js";
import { createCemeteryTrackScenery } from "./CemeteryTrackScenery.js";
import { createGlacierTrackScenery } from "./GlacierTrackScenery.js";
import { createIguazuTrackScenery } from "./IguazuTrackScenery.js";
import { createCaminitoTrackScenery } from "./CaminitoTrackScenery.js";
import { createFloralisTrackScenery } from "./FloralisTrackScenery.js";
import { createSevenLakesTrackScenery } from "./SevenLakesTrackScenery.js";
import { createPuertoMadrynTrackScenery } from "./PuertoMadrynTrackScenery.js";
import { createValleDeLaLunaTrackScenery } from "./ValleDeLaLunaTrackScenery.js";
import { createMarDelPlataTrackScenery } from "./MarDelPlataTrackScenery.js";
import { createPuertoMaderoTrackScenery } from "./PuertoMaderoTrackScenery.js";
import { InfernalHazards } from "./InfernalHazards.js";
import { SpaceHazards } from "./SpaceHazards.js";
import { CemeteryHazards } from "./CemeteryHazards.js";
import { GlacierHazards } from "./GlacierHazards.js";
import { IguazuHazards } from "./IguazuHazards.js";
import { SevenLakesHazards } from "./SevenLakesHazards.js";
import { CasaRosadaTires } from "./CasaRosadaTires.js";
import { CasaRosadaBirds, URBAN_BIRD_CIRCUITS } from "./CasaRosadaBirds.js";
import { createKartArchitecture } from "./KartArchitecture.js";
import { KartDriverCamera } from "./KartDriverCamera.js";
import { KartOnFoot } from "./KartOnFoot.js";
import { KartFootMission } from "./KartFootMission.js";
import { KartCombatChallenge } from "./kartCombatChallenge.js";
import { KartCollectibles, COLLECTIBLES } from "./KartCollectibles.js";
import { KartCamera } from "./KartCamera.js";
import { KartAudio } from "./KartAudio.js";
import { KartCountdownTrack } from "./KartCountdown.js";
import { KartRoadMines } from "./KartRoadMines.js";
import { KartGreenSplatter } from "./KartGreenSplatter.js";
import { KartWitchSpells } from "./KartWitchSpells.js";
import { KartPolice } from "./KartPolice.js";
import { KartReinforcements } from "./KartReinforcements.js";
import { REINFORCEMENT_NAMES } from "./kartReinforcementRules.js";
import { KartFbi } from "./KartFbi.js";
import { KartWerewolf } from "./KartWerewolf.js";
import { KartWhiteShark } from "./KartWhiteShark.js";
import { WHITE_SHARK } from "./kartWhiteSharkRules.js";
import { WEREWOLF } from "./kartWerewolfRules.js";
import { KartVendeajo } from "./KartVendeajo.js";
import { KartAgitators } from "./KartAgitators.js";
import { WitchCurse, newWitchAttack, advanceWitchAttack } from "./kartThreatRules.js";
import { KartFireBombs } from "./KartFireBombs.js";
import { KartThrownStones } from "./KartThrownStones.js";
import { isStreetEnemy, thrownAttackType, streetEnemyFlight } from "./kartStreetEnemies.js";
import { ZOMBIE_ATTACK } from "./kartCemeteryEnemies.js";
import { KartSpecialAttacks } from "./KartSpecialAttacks.js";
import { SPECIAL_ENEMIES, isSpecialEnemy, newSpecialAttack, advanceSpecialAttack } from "./kartSpecialEnemies.js";
import { KartSnowBombs } from "./KartSnowBombs.js";
import { KartSnowGlass } from "./KartSnowGlass.js";
import { beginSnowmanWindshield, updateSnowmanWindshield, restoreSnowmanWindshield, SNOWMAN_FLIGHT_SECONDS } from "./snowmanWindshield.js";
import { SALADINO_CAST_SECONDS, newSaladinoAttack, advanceSaladinoAttack, crowdPoints, wheelchairFlight } from "./kartCrowdRules.js";
import { KartCockpit } from "./KartCockpit.js";
import { IceCreamCockpit } from "./IceCreamCockpit.js";
import { ZombieCockpit } from "./ZombieCockpit.js";
import { createKartAura, updateKartAura } from "./KartAura.js";
import { KartShieldVisual } from "./KartShieldVisual.js";
import { KartStunEffect } from "./KartStunEffect.js";
import { KartCollisionState, KartRecoil, KartProtection, KartWallHitStreak, kartContactSweep, KART_CONTACT_DISTANCE, rivalContact } from "./kartCollisionRules.js";
import { createRivalDriver, advanceRivalDriver, deflectRivalDriver, deflectRivalFromHazard } from "./kartRivalAI.js";
import { KartItems } from "./KartItems.js";
import { KartCoins } from "./KartCoins.js";
import { KartTrampolines } from "./KartTrampolines.js";
import { TRAMPOLINE_CRUISE_SPEED, TRAMPOLINE_GRAVITY, TRAMPOLINE_VERTICAL_SPEED } from "./kartCoinRules.js";
import { COIN_POINTS } from "./kartCoinRules.js";
import { ELDER_WOMAN_FLIGHT_SECONDS, ELDER_WOMAN_WALK_RATE, elderWomanWalk, elderWomanFlight } from "./kartElderWoman.js";
import { circuitCrowd, getCircuitProfile } from "./kartDifficulty.js";
import { KartProgression, isCircuitUnlocked } from "./kartProgression.js";
import { finalRaceScore, recordRace } from "./kartRaceRecords.js";
import { getKartSkin, skinAcceleration, skinCoinRadius, skinDamage, skinJumpSpeed, skinMaxSpeed, skinRecovery, canChillRival } from "./kartSkins.js";
import { ITEM_TYPES, segmentSphereHit, blastHits } from "./kartItemRules.js";
import { advanceSteering } from "./kartHandling.js";
import { advanceUnderwaterSpeed, advanceUnderwaterHeading, UNDERWATER_SPEED_SCALE, UNDERWATER_JUMP_SPEED, UNDERWATER_GRAVITY } from "./kartUnderwaterHandling.js";
import { advanceIceTravelHeading, advanceSnowTravelHeading, ICE_ACCELERATION, ICE_BRAKE_DECELERATION, ICE_COAST_DRAG, SNOW_ACCELERATION, SNOW_BRAKE_DECELERATION, SNOW_COAST_DRAG } from "./kartIceHandling.js";
import { advanceCheckpoints, canDrive, crossedStart, setActiveTrack, CITY_AVENUE_WIDTH, LAPS_TO_WIN, nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from "./track.js";

const MODEL_URLS = {
  "neonkart-neonboy": new URL("./models/web/neonkart-neonboy.glb", import.meta.url).href,
  "neonkart-enemy-devil": new URL("./models/web/neonkart-enemy-devil.glb", import.meta.url).href,
  "neonkart-enemy-reptil": new URL("./models/web/neonkart-enemy-reptil.glb", import.meta.url).href,
  "neonkart-enemy-zombie": new URL("./models/web/neonkart-enemy-zombie.glb", import.meta.url).href,
  "ice-kart-lobo": new URL("./models/web/ice-kart-lobo.glb", import.meta.url).href,
  "ice-kart-pinguino": new URL("./models/web/ice-kart-pinguino.glb", import.meta.url).href,
  "ice-kart-zombie": new URL("./models/web/ice-kart-zombie.glb", import.meta.url).href,
  "viejo-caminando": new URL("./models/web/viejo-caminando.glb", import.meta.url).href,
  "viejo-respirando": new URL("./models/web/viejo-respirando.anim.glb", import.meta.url).href,
  "viejo-cae": new URL("./models/web/viejo-cae.anim.glb", import.meta.url).href,
};
const CROWD_URLS = {
  zombie: new URL("./models/web/zombie-caminando.glb", import.meta.url).href,
  zombieCast: new URL("./models/web/zombie-tira-piedra.anim.glb", import.meta.url).href,
  demon: new URL("./models/web/demonio-camina.glb", import.meta.url).href,
  demonCast: new URL("./models/web/demonio-hechizo.anim.glb", import.meta.url).href,
  spaceReptile: new URL("./models/web/reptil-camina.glb", import.meta.url).href,
  spaceReptileCast: new URL("./models/web/reptil-lanza.anim.glb", import.meta.url).href,
  elderWoman: new URL("./models/web/vieja-camina.glb", import.meta.url).href,
  elderWomanFall: new URL("./models/web/vieja-vuela.anim.glb", import.meta.url).href,
  witch: new URL("./models/web/witch.glb", import.meta.url).href,
  witchCast: new URL("./models/web/witch-cast.anim.glb", import.meta.url).href,
  witchFall: new URL("./models/web/witch-fall.anim.glb", import.meta.url).href,
  saladino: new URL("./models/web/saladino.glb", import.meta.url).href,
  saladinoCast: new URL("./models/web/saladino-cast.anim.glb", import.meta.url).href,
  saladinoFall: new URL("./models/web/saladino-fall.anim.glb", import.meta.url).href,
  cleaner: new URL("./models/web/limpiavidrio-camina.glb", import.meta.url).href,
  cleanerCast: new URL("./models/web/limpiavidrio-poder.anim.glb", import.meta.url).href,
  linyera: new URL("./models/web/linyera-camina.glb", import.meta.url).href,
  linyeraCast: new URL("./models/web/linyera-poder.anim.glb", import.meta.url).href,
  police: new URL("./models/web/police.glb", import.meta.url).href,
  wheelchair: new URL("./models/web/wheelchair.glb", import.meta.url).href,
};
const ICE_POLICE_URL = new URL("./models/web/policia-hielo.glb", import.meta.url).href;
const SNOW_URLS = {
  walk: new URL("./models/web/nieve-camina.glb", import.meta.url).href,
  cast: new URL("./models/web/nieve-lanza.anim.glb", import.meta.url).href,
};
const modelUrl = name => MODEL_URLS[name];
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

import { KartVehiclePerks } from "./KartVehiclePerks.js";
import { KartCoinPerks, KartOrbCharge } from "./kartCoinPerks.js";
import { motorFactor, wheelFactor } from "./NeonBurguerCatalog.js";
import { KartTutorial } from "./kartTutorial.js";
import { KartTutorialDirector } from "./KartTutorialDirector.js";
import { shopEntranceState } from "./neonBurguerAccess.js";
import { NeonBurguerDiscovery } from "./neonBurguerDiscovery.js";
import { createSchoolSunset } from "./SchoolSunset.js";
import { createCasaRosadaTrackScenery } from './CasaRosadaTrackScenery.js';
import { casaRosadaBudget } from './casaRosadaPerformance.js';

export class NeonKartGame {
  constructor(container, onState, circuit = "city", skinId = "original", progression = new KartProgression(), coinPerks = new KartCoinPerks()) {
    this.progression = progression;
    this.coinPerks = coinPerks; this.collectibles = new KartCollectibles(); this.orb = new KartOrbCharge(); this.maxHealth = coinPerks.state.maxHealth;
    if (!isCircuitUnlocked(circuit, progression.state, progression.development)) circuit = "city";
    this.combat = new KartCombatChallenge(circuit);
    this.difficulty = getCircuitProfile(circuit); this.tutorial = circuit === "tutorial" ? new KartTutorial() : null; this.tutorialCelebratedSerial = 0; this.lapsToWin = circuit === "tutorial" ? 1 : LAPS_TO_WIN;
    setActiveTrack(circuit); this.circuit = circuit;
    this.skin = getKartSkin(skinId); this.initialSkin = this.skin; this.skinVisuals = new Map(); this.skinRequest = 0; this.skinLoading = false; this.lastChill = -Infinity;
    this.container = container; this.onState = onState;
    this.graphics = readGraphics(); this.graphicsMonitor = new KartGraphicsMonitor();
    this.graphicsTier = this.graphics.mode === "auto" ? this.graphicsMonitor.tier : this.graphics.mode;
    this.performance = { tier: this.graphicsTier, fps: 0 }; this.lastFrameAt = 0;
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xa6c8e9, 0x253149, circuit === "infernal" ? .18 : circuit === "underwater" ? .8 : circuit === "floralis" ? .22 : circuit === "casaRosada" ? .42 : circuit === "valleDeLaLuna" ? 1.3 : circuit === "marDelPlata" ? .42 : circuit === "puertoMadryn" ? 1.12 : circuit === "puertoMadero" ? .46 : circuit === "sevenLakes" ? .7 : circuit === "iguazu" || circuit === "caminito" ? 1.1 : circuit === "glacier" ? .65 : circuit === "cemetery" ? .18 : circuit === "space" ? .5 : 1));
    this.camera = new THREE.PerspectiveCamera(64, 1, .1, circuit === "casaRosada" || circuit === "glacier" || circuit === "iguazu" || circuit === "caminito" || circuit === "floralis" || circuit === "sevenLakes" || circuit === "puertoMadero" || circuit === "puertoMadryn" || circuit === "marDelPlata" || circuit === "valleDeLaLuna" ? 850 : 420);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(graphicsRatio(container.clientWidth, container.clientHeight, window.devicePixelRatio, this.graphicsTier, this.graphics.resolution * (this.graphics.mode === "auto" ? this.graphicsMonitor.renderScale : 1)));
    this.renderer.info.autoReset = false;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = circuit === "casaRosada" ? 1.3 : circuit === "infernal" ? 1.28 : circuit === "underwater" ? 1.32 : circuit === "floralis" ? 1.2 : circuit === "valleDeLaLuna" ? 1.12 : circuit === "marDelPlata" ? 1.18 : circuit === "puertoMadryn" ? 1.18 : circuit === "puertoMadero" ? 1.32 : circuit === "sevenLakes" ? 1.08 : circuit === "caminito" ? 1.12 : circuit === "iguazu" ? 1.25 : circuit === "glacier" ? 1.08 : circuit === "cemetery" ? 1.13 : circuit === "space" ? 1.55 : 1.5;
    this.fillLight = new THREE.PointLight(0xc1edff, 95, 17, 2);
    this.scene.add(this.fillLight);
    this.renderer.shadowMap.enabled = this.graphics.shadows === "on" || (this.graphics.shadows === "auto" && GRAPHICS_PROFILES[this.graphicsTier].shadows);
    // Use the supported type before precompilation; the legacy PCFSoft fallback
    // changes sampler types on the first render and can hide precompiled scenery.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);
    this.damageOverlay = document.createElement("div"); this.damageOverlay.className = "nk-damage-vignette";
    this.damageOverlay.setAttribute("aria-hidden", "true"); container.appendChild(this.damageOverlay);
    this.damageRemaining = 0; this.damageIntensity = 0;
    this.city = (circuit === "city" || circuit === "tutorial") ? buildBuenosAires(this.scene, { staticOnly: true, openAvenueEnds: true, avenueWidth: CITY_AVENUE_WIDTH, tier: "high" })
      : { colliders: [], update() {}, dispose() {} };
    this.track = circuit === "casaRosada" ? createCasaRosadaTrackScenery(this.scene, { mobile: this.graphicsMonitor.mobile }) : circuit === "underwater" ? createUnderwaterTrackScenery(this.scene, this.renderer) : circuit === "valleDeLaLuna" ? createValleDeLaLunaTrackScenery(this.scene, this.renderer) : circuit === "marDelPlata" ? createMarDelPlataTrackScenery(this.scene, this.renderer) : circuit === "puertoMadryn" ? createPuertoMadrynTrackScenery(this.scene, this.renderer) : circuit === "puertoMadero" ? createPuertoMaderoTrackScenery(this.scene, this.renderer) : circuit === "sevenLakes" ? createSevenLakesTrackScenery(this.scene, this.renderer) : circuit === "floralis" ? createFloralisTrackScenery(this.scene, this.renderer) : circuit === "caminito" ? createCaminitoTrackScenery(this.scene) : circuit === "city" || circuit === "tutorial" ? createTrackScenery(this.scene, { tutorial: circuit === "tutorial" }) : circuit === "space" ? createSpaceTrackScenery(this.scene) : circuit === "cemetery" ? createCemeteryTrackScenery(this.scene) : circuit === "iguazu" ? createIguazuTrackScenery(this.scene) : circuit === "glacier" ? createGlacierTrackScenery(this.scene) : createInfernalTrackScenery(this.scene);
    this.architecture = (circuit === "city" || circuit === "tutorial") ? createKartArchitecture(this.scene, this.city, this.track.buildings) : { dispose() {} };
    this.sceneryChunks = [partitionStaticScenery(this.track.root), partitionStaticScenery(this.architecture.root)];
    if (circuit === "city" || circuit === "tutorial") { this.scene.fog.near = 110; this.scene.fog.far = 340; }
    else if (circuit === "casaRosada") { this.fillLight.color.setHex(0xffd6a0); this.fillLight.intensity = 65; }
    else if (circuit === "underwater") { this.fillLight.color.setHex(0x78e8e3); this.fillLight.intensity = 52; }
    else if (circuit === "space") { this.fillLight.color.setHex(0xa4d6ff); this.fillLight.intensity = 105; }
    else if (circuit === "cemetery") { this.fillLight.color.setHex(0xc5dcff); this.fillLight.intensity = 30; }
    else if (circuit === "glacier") { this.fillLight.color.setHex(0xd9f8ff); this.fillLight.intensity = 58; }
    else if (circuit === "iguazu") { this.fillLight.color.setHex(0xcdfbe0); this.fillLight.intensity = 48; }
    else if (circuit === "caminito") { this.fillLight.color.setHex(0xffedc8); this.fillLight.intensity = 34; }
    else if (circuit === "floralis") { this.fillLight.color.setHex(0xc5dcff); this.fillLight.intensity = 52; }
    else if (circuit === "valleDeLaLuna") { this.fillLight.color.setHex(0xffe3b0); this.fillLight.intensity = 40; }
    else if (circuit === "marDelPlata") { this.fillLight.color.setHex(0x9dc9e7); this.fillLight.intensity = 37; }
    else if (circuit === "puertoMadryn") { this.fillLight.color.setHex(0xe5f7ff); this.fillLight.intensity = 38; }
    else if (circuit === "puertoMadero") { this.fillLight.color.setHex(0xc4ddff); this.fillLight.intensity = 60; }
    else if (circuit === "sevenLakes") { this.fillLight.color.setHex(0xd9ecff); this.fillLight.intensity = 30; }
    else { this.fillLight.color.setHex(0xe4d8cb); this.fillLight.intensity = 74; }
    this.schoolAtmosphere = circuit === "tutorial" ? createSchoolSunset(this.scene, this.renderer, this.city, this.fillLight) : null;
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
    const raceKarts = rivalKartsForCircuit(circuit);
    this.karts = (this.tutorial ? raceKarts.slice(0, 1) : raceKarts).map((config, index) => {
      const root = new THREE.Group(); root.name = `NeonKart / ${config.label}`;
      const fallback = fallbackKart(config.color); root.add(fallback); this.scene.add(root);
      const kart = { ...config, root, fallback, index, progress: index === 0 ? 0 : 1 - index * .013, lap: 0, mixer: null, loaded: false };
      if (index) {
        kart.driver = createRivalDriver(index, kart.speed * this.difficulty.rivalSpeed); kart.collisions = new KartCollisionState();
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
    this.setCockpitSkin(this.skin.id);
    this.driverCamera = new KartDriverCamera(this.renderer.domElement);
    this.underglow = createKartAura(this.scene);
    this.shieldVisual = new KartShieldVisual(this.scene);
    this.pedestrians = circuitCrowd(circuit).map((config, index) => {
      const visual = createPedestrianVisual(null), path = sampleTrack(config.progress);
      const x = path?.position.x ?? config.x, z = path?.position.z ?? config.z;
      visual.holder.position.set(x, 0, z); visual.holder.visible = false; this.scene.add(visual.holder);
      return { ...config, ...visual, x, z, across: config.across ?? 1, kind: config.kind ?? "elder", visuals: {}, index,
        baseX: x, baseZ: z, normalX: path?.tangent.z ?? 1, normalZ: path ? -path.tangent.x : 0,
        mode: "walk", phase: index * 1.42, flyTime: 0, gone: false,
        attack: isSpecialEnemy(config.kind) ? newSpecialAttack(config.kind, index) : thrownAttackType(config.kind) ? newSaladinoAttack(index) : config.kind === "witch" ? newWitchAttack(index) : null };
    });
    this.greenSplatter = new KartGreenSplatter(container); this.snowGlass = new KartSnowGlass(container); this.freezeRemaining = 0; this.curse = new WitchCurse(); this.mineHitSerial = 0;
    this.itemPrevious = new THREE.Vector3();
    this.vendeajo = this.difficulty.vendeajo && KartVendeajo.supports(circuit) ? new KartVendeajo(this.scene, {
      onSpawn: () => {
        this.flash = "¡VENDE AJO EN LA PISTA!";
        this.flashUntil = this.time + 1.8; this.emit();
      },
      onHit: (health, kind, position) => {
        this.items.burst(position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xffae61, 20, 4);
        this.impactFeedback(.7, "crash");
        if (!this.muted) { this.audio?.play("vendeajoHit", .85); if (kind === "ram") this.audio?.playVoice("barrier"); }
        if (health > 0) { this.flash = `CAMIONETA / ${health} GOLPES RESTANTES`; this.flashUntil = this.time + 1.5; }
        this.emit();
      },
      onDestroy: position => {
        const blast = position.clone(); blast.y += 1.2;
        this.items.effects.impact(blast, "fire"); this.items.burst(blast, 0xff963a, 52, 7);
        this.score += 500; this.flash = "¡CAMIONETA DESTRUIDA! +500"; this.flashUntil = this.time + 2.5;
        if (!this.muted) this.audio?.play("bazookaImpact", .9); this.emit();
      },
    }) : null;
    this.agitators = KartAgitators.supports(circuit) ? new KartAgitators(this.scene, {
      onSpawn: () => {
        this.flash = "TUMULTO CORTANDO LA CALLE";
        this.flashUntil = this.time + 2; this.emit();
      },
      onHit: (health, kind, position) => {
        this.items.burst(position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0x6feaff, 24, 4);
        this.impactFeedback(.7, "crash");
        if (!this.muted) { this.audio?.play("vendeajoHit", .85); if (kind === "ram") this.audio?.playVoice("barrier"); }
        if (health > 0) { this.flash = "BARRERA DEL TUMULTO / " + health + " IMPACTOS RESTANTES"; this.flashUntil = this.time + 1.6; }
        this.emit();
      },
      onDestroy: position => {
        const blast = position.clone(); blast.y += 1.2;
        this.items.effects.impact(blast, "fire");
        this.items.burst(blast, 0xffaa44, 74, 9);
        this.score += 500;
        this.flash = "BARRERA DESTRUIDA +500 PUNTOS";
        this.flashUntil = this.time + 2.7;
        if (!this.muted) this.audio?.play("bazookaImpact", .95);
        this.emit();
      },
    }) : null;
    this.items = new KartItems(this.scene, {
      circuit,
      onReward: reward => this.receiveItem(reward),
      onTargetHit: (ped, type, attackId, impact) => ped.kind === "vendeajo"
        ? this.vendeajo.hit(type, "weapon:" + attackId, this.time)
        : ped.kind === "agitators"
          ? this.agitators.hit(type, "weapon:" + attackId, this.time)
          : this.hitPedestrian(ped, true, type, "weapon:" + attackId, impact),
      onMineDrop: (position, heading) => this.mines.drop(position, heading),
      onBlast: (position, radius, attackId, type = "bazooka") => {
        if (this.vendeajo?.state.phase === "active" && blastHits(this.vendeajo.root.position.clone().add(new THREE.Vector3(0,1,0)), position, radius + 2))
          this.vendeajo.hit(type, `weapon:${attackId}`, this.time);
        if (this.agitators?.state.phase === "active" && blastHits(this.agitators.root.position.clone().add(new THREE.Vector3(0,1.4,0)), position, radius + 4))
          this.agitators.hit(type, "weapon:" + attackId, this.time);
        for (const kart of this.karts.slice(1)) {
          const center = kart.root.position.clone(); center.y += .8;
          if (blastHits(center, position, radius + 1.2)) this.hitRivalHazard(kart, type, position);
        }
      },
      onSound: sound => { if (!this.muted) this.audio?.play(sound); },
    });
    this.items.weaponPower = this.skin.weaponPower;
    this.vehiclePerks = new KartVehiclePerks(this.scene, this.items.effects, {
      onTargetHit: (actor, type, id) => this.items.onTargetHit(actor, type, id),
      onRivalHit: (kart, type, position) => this.hitRivalHazard(kart, type, position),
      onSound: sound => { if (!this.muted) this.audio?.play(sound); },
      isClear: (x, z) => canDrive(x, z, .05),
    });
    this.signature = new KartSignaturePower(this.scene, {
      effects: this.items.effects,
      onTargetHit: (actor, type, id) => this.items.onTargetHit(actor, type, id),
      onRivalHit: (kart, type, position) => this.hitRivalHazard(kart, type, position),
      onSound: sound => { if (!this.muted) this.audio?.play(sound); },
      isClear: (x, z) => canDrive(x, z, .05),
    });
    this.coins = new KartCoins(this.scene, circuit);
    this.trampolines = new KartTrampolines(this.scene, circuit);
    this.snowBombs = new KartSnowBombs(this.scene, this.items.effects, {
      onHit: position => this.freezeFromSnowball(position),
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
    this.fireBombs = new KartFireBombs(this.scene, this.items.effects, {
      onHit: () => this.applyDamage("¡Bomba de fuego!", .9), onSound: threatSound,
    });
    this.thrownStones = new KartThrownStones(this.scene, {
      onHit: () => this.applyDamage("¡Impacto de piedra!", .7), onSound: threatSound,
    });
    this.specialAttacks = this.difficulty.special ? new KartSpecialAttacks(this.scene, this.items.effects, {
      onHit: (kind, position) => kind === "lava" ? this.hitInfernalHazard("lava", position) : this.applyDamage("¡Sustancia verde del reptil!", .85),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position), onSound: threatSound,
    }) : null;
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
    }, this.difficulty.policeVariant === "ice" ? { name: "Policía de hielo / patrulla de persecución", roofHeight: 1.15, beaconZ: 1, beaconSpacing: .43, beaconMountHeight: .55 } : {});
    this.reinforcements = new KartReinforcements(this.scene, this.items, this.loader, {
      onPlayerRam: (actor, token) => this.hitPedestrian(actor, true, null, token),
      onEnemyRam: (kind, side) => {
        if (this.applyDamage(kind === "armyTank" ? "El tanque te embistió" : "El FBI te embistió", kind === "armyTank" ? 1.15 : .95, side, "crash"))
          this.recoil.kick(side, 0, kind === "armyTank" ? 12 : 10);
      },
      onBullet: kind => this.applyDamage(kind === "armyTank" ? "Impacto del tanque" : "Disparo del vehículo del FBI", kind === "armyTank" ? 1.05 : .8, 0, "policeBullet"),
      onIncoming: () => this.emit(), onSpawn: () => this.emit(),
      onHit: (kind, health) => {
        if (health > 0) {
          this.flash = `${REINFORCEMENT_NAMES[kind]} / IMPACTO CONFIRMADO / ${health} ${health === 1 ? "GOLPE RESTANTE" : "GOLPES RESTANTES"}`;
          this.flashUntil = this.time + 1.8;
        }
        this.emit();
      },
      onDefeat: kind => {
        const points = kind === "armyTank" ? 1000 : 700;
        this.score += points; this.flash = `${REINFORCEMENT_NAMES[kind]} NEUTRALIZADO +${points}`; this.flashUntil = this.time + 2;
        if (this.combat.active) this.awardCollectible(kind);
        if (!this.muted) this.audio?.play("score"); this.emit();
      },
      onEscape: kind => { this.flash = `EVADISTE AL ${REINFORCEMENT_NAMES[kind]}`; this.flashUntil = this.time + 2; this.emit(); },
      onSound: threatSound,
    });
    this.fbi = new KartFbi(this.scene, this.items, {
      onSpawn: () => { threatSound("policeThreat", this.player.root.position); this.emit(); },
      onRam: (actor, token) => this.hitPedestrian(actor, true, null, token),
      onBullet: () => { if (this.applyDamage("Disparo del FBI", .75, 0, "policeBullet")) this.flash = ""; },
      onHit: () => this.emit(),
      onDefeat: () => {
        this.score += 600; this.flash = "FBI NEUTRALIZADO +600"; this.flashUntil = this.time + 2;
        if (!this.muted) { this.audio?.play("painScream", .65); this.audio?.play("score"); }
        this.emit();
      },
      onEscape: () => { this.flash = "EVADISTE AL FBI"; this.flashUntil = this.time + 2; this.emit(); },
      onSound: threatSound,
    });
    this.werewolf = circuit === "cemetery" ? new KartWerewolf(this.scene, this.items, {
      onSpawn: () => { this.flash = "HOMBRE LOBO / TE ESTÁ CAZANDO"; this.flashUntil = this.time + 2.6; this.emit(); },
      onRam: (actor, token) => this.hitPedestrian(actor, true, null, token),
      onKick: (nx, nz) => {
        if (this.applyDamage("¡Patada del hombre lobo!", 1.15, Math.sign(nx), "pedestrianHit")) {
          this.recoil.kick(nx, nz, 14); this.speed *= .55;
        }
      },
      onHit: () => { this.flash = `HOMBRE LOBO / ${this.werewolf.state.health} GOLPES RESTANTES`; this.flashUntil = this.time + 1.6; this.emit(); },
      onDefeat: () => {
        this.score += WEREWOLF.reward; this.flash = `HOMBRE LOBO NEUTRALIZADO +${WEREWOLF.reward}`; this.flashUntil = this.time + 2.4;
        if (!this.muted) this.audio?.play("score"); this.emit();
      },
      onEscape: () => { this.flash = "EVADISTE AL HOMBRE LOBO"; this.flashUntil = this.time + 2; this.emit(); },
      onSound: threatSound,
    }) : null;
    this.hazards = circuit === "casaRosada" ? new CasaRosadaTires(this.scene, {
      onPlayer: (kind, position) => this.hitCasaRosadaHazard(position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: threatSound,
    }) : circuit === "infernal" ? new InfernalHazards(this.scene, this.items.effects, {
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
    }) : circuit === "underwater" ? new UnderwaterHazards(this.scene, this.items.effects, {
      onPlayer: (kind, position) => this.hitUnderwaterHazard(kind, position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: (sound, position) => {
        const distance = position.distanceTo(this.player.root.position);
        if (!this.muted && distance < 75) this.audio?.play(sound, clamp(1 - distance / 85, .2, 1));
      },
    }) : null;
    this.shark = circuit === "underwater" ? new KartWhiteShark(this.scene, this.items.effects, {
      onSpawn: () => { this.flash = "TIBUR\u00d3N BLANCO / " + WHITE_SHARK.health + " PUNTOS DE VIDA"; this.flashUntil = this.time + 3; this.emit(); },
      onAttack: position => this.hitUnderwaterHazard("shark", position),
      onRam: () => { this.speed *= .7; this.impactFeedback(.85, "crash"); },
      onHit: health => { this.flash = `TIBUR\u00d3N BLANCO / ${health}/${WHITE_SHARK.health}`; this.flashUntil = this.time + 1.7; this.emit(); },
      onDefeat: reward => { this.score += reward; this.flash = `TIBUR\u00d3N DERROTADO / +${reward}`; this.flashUntil = this.time + 3; this.emit(); },
      onSound: (sound, position) => { if (!this.muted && position.distanceTo(this.player.root.position) < 75) this.audio?.play(sound, .8); },
    }) : null;
    this.birds = URBAN_BIRD_CIRCUITS.includes(circuit) ? new CasaRosadaBirds(this.scene, {
      onPlayer: (kind, position) => this.hitBird(position),
      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),
      onSound: threatSound,
      onWarning: () => {
        this.flash = "PALOMA EN PICADA / ESQUIVÁ LA MARCA";
        this.flashUntil = this.time + 1.6; this.emit();
      },
      onDefeat: position => {
        this.score += 100; this.items.burst(position, 0xbacbd2, 14, 3);
        this.flash = "PALOMA DERRIBADA / +100"; this.flashUntil = this.time + 1.5;
        if (!this.muted) this.audio?.play("score", .6); this.emit();
      },
    }) : null;
    this.onFoot = new KartOnFoot(this, attachModel, inPlaceClip);
    this.footMission = new KartFootMission(this);
    this.tutorialDirector = this.tutorial ? new KartTutorialDirector(this) : null;
    this.items.footShotClear = (x, y, z) => this.onFoot.shotClear(x, y, z);
    this.items.onRivalHit = (kart, type, position) => this.hitRivalHazard(kart, type, position);
    this.applyGraphics();
    this.modelPromise = this.loadModels().catch(error => { console.error("NeonKart assets", error); this.loadError = true; this.emit(); });
    this.reset();
    this.onKeyDown = event => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
      if (this.tutorial?.held && this.mode === "race" && !["KeyP", "Escape"].includes(event.code)) return;
      this.keys.add(event.code);
      if (event.repeat) return;
      if (event.code === "KeyP" || event.code === "Escape") this.togglePause();
      if (this.mode !== "menu" && event.code === "KeyV") this.cycleCamera();
      if (this.mode !== "menu" && event.code === "KeyC") this.centerCamera();
      if (this.mode === "race" && event.code === "KeyQ") this.cycleWeapon();
      if (event.code === "KeyR") this.fireSideFlames();
      if (event.code === "KeyE" && !this.enterShopFromRace("interior")) void this.onFoot.toggle();
      if (event.code === "KeyB" && this.mode === "race") this.enterShopFromRace("quick");
      if (event.code === "KeyG") this.footMission.interact();
      if (event.code === "KeyK") this.onFoot.attackWith("kick");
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

  setCockpitSkin(id) {
    const kind = id === "zombie" ? "zombie" : id === "icecream" ? "icecream" : "original";
    if (this.cockpitKind === kind) return;
    const previous = this.cockpit;
    const Cabin = kind === "zombie" ? ZombieCockpit : kind === "icecream" ? IceCreamCockpit : KartCockpit;
    this.cockpit = new Cabin(this.scene, this.renderer);
    this.cockpit.displayInterval = previous?.displayInterval || (this.graphicsMonitor.mobile ? 1 / 12 : 1 / 20);
    this.cockpitKind = kind;
    previous?.dispose();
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
      this.setCockpitSkin(next.id);
      await this.cockpit.ready;
      await this.onFoot.load(next.id).catch(() => {});
      if (this.disposed || request !== this.skinRequest) return false;
      await this.renderer.compileAsync(this.scene, this.camera);
      if (this.disposed || request !== this.skinRequest) return false;
      this.skinLoading = false; this.emit();
      return true;
    } catch (error) {
      console.warn("NeonKart: no se pudo cargar la skin", next.id, error);
      this.skin = previous; this.setCockpitSkin(previous.id); this.skinLoading = false; this.emit();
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
    const casaBudget = this.circuit === "casaRosada" ? casaRosadaBudget(this.graphicsTier, this.graphicsMonitor.mobile) : null;
    this.camera.far = casaBudget ? casaBudget.far : this.circuit === "sevenLakes" || this.circuit === "puertoMadero" || this.circuit === "puertoMadryn" || this.circuit === "marDelPlata" || this.circuit === "valleDeLaLuna" ? Math.max(profile.far, 1050) : profile.far; this.camera.updateProjectionMatrix();
    this.track.setQuality?.(this.graphicsTier);
    this.hazards?.setQuality?.(this.graphicsTier);
    this.schoolAtmosphere?.setQuality(profile);
    if (casaBudget && this.graphicsMonitor.mobile) { this.scene.fog.near = Math.min(250, casaBudget.far * .65); this.scene.fog.far = casaBudget.far * .95; }
    if (this.circuit === "city") { this.scene.fog.near = profile.far * .3; this.scene.fog.far = profile.far * .81; }
    if (this.circuit === "iguazu" || this.circuit === "caminito" || this.circuit === "floralis") { this.scene.fog.near = profile.far * .6; this.scene.fog.far = profile.far * .98; }
    if (this.circuit === "sevenLakes") { this.scene.fog.near = 170; this.scene.fog.far = 980; }
    if (this.circuit === "marDelPlata") { this.scene.fog.near = 300; this.scene.fog.far = 920; }
    if (this.circuit === "puertoMadryn") { this.scene.fog.near = 530; this.scene.fog.far = 1190; }
    if (this.circuit === "puertoMadero") { this.scene.fog.near = 400; this.scene.fog.far = 940; }
    this.cockpit.displayInterval = this.graphicsMonitor.mobile ? 1 / 12 : 1 / 20;
    this.driverCamera.fps = Math.min(profile.cameraFps, casaBudget?.cameraFps ?? Infinity);
    this.driverCamera.maxSize = Math.min(profile.cameraSize, casaBudget?.cameraSize ?? Infinity);
    this.driverCamera.resize(); this.onResize?.();
    this.performance = { ...this.performance, tier: this.graphicsTier };
  }

  async loadModels() {
    const kartLoad = Promise.all(this.karts.map(async kart => {
      try {
        const source = await this.loader.loadAsync(kart === this.player ? this.initialSkin.model : modelUrl(kart.file));
        if (this.disposed) return;
        const visual = attachModel(kart.root, source, 2.35, 3.5,
          kart === this.player ? this.initialSkin.headingOffset : (kart.headingOffset ?? Math.PI),
          kart === this.player ? this.initialSkin.visualScale || 1 : 1);
        const { mixer, height } = visual;
        if (kart === this.player) { this.driverHeight = height; this.skinVisuals.set(this.initialSkin.id, visual); }
        kart.mixer = mixer; kart.fallback.visible = false; kart.loaded = true;
        this.emit();
      } catch (error) { console.warn(`NeonKart: no se pudo cargar ${kart.file}`, error); }
    }));
    const loaded = {};
    const elderLoad = Promise.all((this.pedestrians.some(ped => ped.kind === "elder") ? ["walk", "idle", "fall"] : []).map(async (key, index) => {
      try { loaded[key] = await this.loader.loadAsync(modelUrl(["viejo-caminando", "viejo-respirando", "viejo-cae"][index])); }
      catch (error) { console.warn(`NeonKart: no se pudo cargar animación ${key}`, error); }
    }));
    const crowdKinds = new Set([...(this.difficulty.police ? ["police"] : []), ...this.pedestrians.map(ped => ped.kind)]);
    const crowdLoad = Promise.all(Object.entries(CROWD_URLS).filter(([key]) => crowdKinds.has(key.replace(/Cast$|Fall$/, ""))).map(async ([key, url]) => [key, await this.loader.loadAsync(key === "police" && this.difficulty.policeVariant === "ice" ? ICE_POLICE_URL : url)]));
    const snowLoad = this.pedestrians.some(ped => ped.kind === "snowman")
      ? Promise.all(Object.entries(SNOW_URLS).map(async ([key, url]) => [key, await this.loader.loadAsync(url)])) : Promise.resolve([]);
    const ghostLoad = this.circuit === "cemetery" ? this.loader.loadAsync(CemeteryHazards.modelUrl) : null;
    const werewolfLoad = this.werewolf ? Promise.all([KartWerewolf.walkUrl, KartWerewolf.kickUrl].map(url => this.loader.loadAsync(url))) : null;
    await Promise.all([this.onFoot.load(this.initialSkin.id).catch(() => {}), kartLoad, elderLoad, crowdLoad, snowLoad, ghostLoad, werewolfLoad, this.cockpit.ready ?? Promise.resolve(), this.countdownTrack.load(), this.track.ready ?? Promise.resolve(), this.hazards?.ready ?? Promise.resolve()]);
    if (this.disposed) return;
    const crowd = Object.fromEntries(await crowdLoad), snow = Object.fromEntries(await snowLoad);
    if (ghostLoad) this.hazards.attachGhost(await ghostLoad, attachModel);
    if (werewolfLoad) {
      const [walk, kick] = await werewolfLoad;
      this.werewolf.attach(attachModel(this.werewolf.root, walk, WEREWOLF.height, WEREWOLF.length), inPlaceClip(walk.animations[0]), inPlaceClip(kick.animations[0]));
    }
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
      holder.name = ({zombie:"Zombie del cementerio", demon:"Demonio", spaceReptile:"Reptil espacial", elderWoman:"Vieja", witch:"Bruja", snowman:"Muñeco de nieve", cleaner:"Hombre mortero", linyera:"Androide lanzarrocas", saladino:"Saladino"})[ped.kind] ?? "Peaton veloz / silla de ruedas";
      const humanoid = ped.kind !== "wheelchair";
      const visual = attachModel(holder, ped.kind === "snowman" ? snow.walk : crowd[ped.kind],
        ped.kind === "elderWoman" ? 2.05 : humanoid ? 2.2 : 1.8, ped.kind === "elderWoman" ? 1.8 : humanoid ? 2 : 2.4, Math.PI, ped.kind === "snowman" ? 2.1 : SPECIAL_ENEMIES[ped.kind]?.scale ?? (isStreetEnemy(ped.kind) || ped.kind === "zombie" ? 1.15 : 1));
      old.removeFromParent(); old.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      this.scene.add(holder); ped.holder = holder; ped.mixer = visual.mixer; ped.loaded = true;
      if (humanoid) {
        holder.traverse(object => { if (object.isBone && /RightHand$/.test(object.name)) ped.throwHand = object; });
        ped.mixer.stopAllAction();
        ped.actions = {};
        const clips = ped.kind === "snowman" ? {walk:snow.walk, cast:snow.cast}
          : {walk:crowd[ped.kind], cast:crowd[`${ped.kind}Cast`], fall:crowd[`${ped.kind}Fall`]};
        for (const [mode, source] of Object.entries(clips)) {
          if (!source) continue;
          const action = ped.mixer.clipAction(inPlaceClip(source.animations[0]));
          if (mode === "cast" || mode === "fall") { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
          if (mode === "fall") action.setDuration(ped.kind === "elderWoman" ? ELDER_WOMAN_FLIGHT_SECONDS : 1.35);
          if (mode === "walk" && ped.kind === "elderWoman") action.setEffectiveTimeScale(ELDER_WOMAN_WALK_RATE);
          if (mode === "cast" && isStreetEnemy(ped.kind)) action.setDuration(SALADINO_CAST_SECONDS);
          if (mode === "cast" && ped.kind === "zombie") action.setDuration(ZOMBIE_ATTACK.seconds);
          if (mode === "cast" && isSpecialEnemy(ped.kind)) action.setDuration(SPECIAL_ENEMIES[ped.kind].seconds);
          ped.actions[mode] = action;
        }
      }
      this.setPedVisual(ped, "walk");
    }
    if (this.difficulty.police) {
      const visual = attachModel(this.police.root, crowd.police, 2.35, 3.5);
      this.police.model = visual.orientation;
      this.police.actor.loaded = true;
    }
    // Compile and upload the first scene while the menu still says "preparing".
    // Otherwise the first GPU frame can swallow the entire three-second start.
    this.updateCamera(0);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;
    this.renderFrame(0);
    this.assetsSettled = true;
    this.emit();
  }

  ensureVendeajoLoaded() {
    if (!this.vendeajo || this.vendeajo.loaded || this.vendeajoLoad) return;
    this.vendeajoLoad = this.loader.loadAsync(KartVendeajo.modelUrl).then(source => {
      if (this.disposed) return;
      this.vendeajo.attach(source);
      if (this.mode === "race" && this.lap >= 1 && this.lap < LAPS_TO_WIN) this.vendeajo.spawn(this.player.root.position);
    }).catch(error => console.warn("NeonKart: no se pudo cargar la camioneta", error));
  }

  ensureAgitatorsLoaded() {
    if (!this.agitators || this.agitators.loaded || this.agitatorsLoad) return;
    this.agitatorsLoad = Promise.all(KartAgitators.modelUrls.map(url => this.loader.loadAsync(url))).then(sources => {
      if (this.disposed) return;
      this.agitators.attach(sources);
      if (this.mode === "race") this.agitators.spawn();
    }).catch(error => console.warn("NeonKart: no se pudo cargar el tumulto", error));
  }

  ensureFbiLoaded() {
    if (!this.difficulty.fbi || this.fbi.actor.loaded || this.fbiLoad) return;
    this.fbiLoad = Promise.all([KartFbi.walkUrl, KartFbi.fireUrl].map(url => this.loader.loadAsync(url))).then(([walk, fire]) => {
      if (this.disposed) return;
      this.fbi.attach(attachModel(this.fbi.root, walk, 2.45, 2.2), inPlaceClip(walk.animations[0]), inPlaceClip(fire.animations[0]));
    }).catch(error => console.warn("NeonKart: no se pudo cargar el FBI", error));
  }

  setPedVisual(ped, mode) {
    ped.animationElapsed = 0;
    if (!ped.loaded || this.disposed) return;
    const old = ped.actions?.[ped.mode], next = ped.actions?.[mode];
    if (next) {
      const fade = (ped.kind === "elderWoman" && mode === "fall") || ((isSpecialEnemy(ped.kind) || ped.kind === "zombie") && mode === "cast") ? 0 : .08;
      if (old && old !== next) old.fadeOut(fade);
      next.reset().setEffectiveWeight(1).fadeIn(fade).play();
      if (fade === 0) ped.mixer.update(0);
    }
    else if (mode === "fall" && ped.mixer) ped.mixer.timeScale = 0;
    if (mode !== "fall" && ped.mixer) ped.mixer.timeScale = 1;
    ped.mode = mode; ped.holder.visible = true;
  }

  reset() {
    this.countdownRemaining = 0; this.goRemaining = 0; this.resumeMode = "race"; this.tutorial?.reset(); this.tutorialCelebratedSerial = 0; this.tutorialDirector?.reset();
    this.onFoot?.reset(); this.footMission?.reset(); this.combat.reset(); this.objectiveMode = "race"; this.shopDiscovery = new NeonBurguerDiscovery(); this.shopVisits = 0; this.shopSource = null; this.shopDriveThrough = false; this.shopQuickService = false;
    this.collisions.reset(); this.protection.reset(); this.wallHits.reset(); this.freezeRemaining = 0; this.snowGlass.reset(); this.stunEffect.reset(); this.recoil.reset(); this.playerMovedThisStep = false; this.pedestrianSweepReady = false;
    this.damageRemaining = 0; this.damageIntensity = 0; this.damageOverlay.style.opacity = "0";
    this.curse.reset(); this.werewolf?.reset(); this.shark?.reset(); this.police.reset(); this.reinforcements.reset(); this.fbi.reset(); this.vendeajo?.reset(); this.agitators?.reset(); this.witchSpells.reset(); this.mineHitSerial = 0;
    this.speed = 0; this.heading = 0; this.steering = 0; this.accelerating = false; this.braking = false;
    this.audio?.reset(); this.track.reset?.(); this.countdownTrack.stop(); this.snowBombs.reset(); this.fireBombs.reset(); this.thrownStones.reset(); this.mines.reset(); this.hazards?.reset(); this.birds?.reset(); this.specialAttacks?.reset(); this.greenSplatter.reset(); this.cockpit.reset(); this.items.reset(); this.vehiclePerks.reset(this.coinPerks.state.sideFlameUnlocked); this.coins.reset(); this.trampolines.reset(); this.orb.reset(); this.signature.reset(); this.acceleration = 0; this.lastFeedback = -9;
    this.player.root.visible = true; this.driverCamera.elapsed = Infinity;
    this.cameraRig.reset(0); this.keys.clear(); this.setJoystick(0, 0); for (const key in this.touch) this.touch[key] = false; this.jumpY = 0; this.verticalSpeed = 0; this.jumpHeld = false; this.trampolineFlight = false;
    this.shieldCharges = this.coinPerks.vehicle(this.skin.id).shields; this.shieldVisual.reset();
    this.maxHealth = this.coinPerks.state.maxHealth; this.health = this.maxHealth; this.lastChill = -Infinity; this.score = 0; this.lap = 0; this.stage = 0; this.raceCrossings = 0; this.time = 0;
    this.policeNotice = null; this.policeNoticeUntil = 0;
    this.lastDamage = -9; this.flash = ""; this.finish = null; this.raceSummary = null; this.progressionResult = null; this.scoreRewards = [];
    if (this.circuit === "city" || this.circuit === "tutorial") this.player.root.position.set(-22, 0, 47);
    else {
      const spawn = sampleTrack(1 - 8 / TRACK_LENGTH);
      this.player.root.position.copy(spawn.position); this.player.root.position.y = 0;
      this.heading = sampleTrack(0).heading;
    }
    this.player.root.rotation.set(0, this.heading, 0); this.iceTravelHeading = this.heading;
    this.karts.slice(1).forEach((kart, index) => {
      kart.touchingPlayer = false; kart.chillUntil = 0; kart.driver = createRivalDriver(kart.index, kart.speed * this.difficulty.rivalSpeed * (this.circuit === "underwater" ? UNDERWATER_SPEED_SCALE : 1));
      kart.collisions.reset(); kart.stunEffect.reset(); kart.warning.visible = false; kart.mineBlastRemaining = 0; kart.hazardGraceUntil = 0;
      kart.progress = 1 - (1.5 + index * 2.5) / TRACK_LENGTH; kart.lap = 0;
      const { position, heading } = sampleTrack(kart.progress, [-2.6, 2.2, 0][index]);
      kart.root.position.set(position.x, 0, position.z); kart.root.rotation.set(0, heading, 0);
      kart.minePrevious = kart.root.position.clone();
    });
    this.pedestrians.forEach(ped => {
      restoreSnowmanWindshield(ped);
      ped.gone = false; ped.cameraFlight = false; ped.cameraSplat = false; ped.flyTime = 0; ped.phase = ped.index * 1.42;
      if (thrownAttackType(ped.kind)) ped.attack = newSaladinoAttack(ped.index);
      if (isSpecialEnemy(ped.kind)) ped.attack = newSpecialAttack(ped.kind, ped.index);
      if (ped.kind === "witch") ped.attack = newWitchAttack(ped.index);
      ped.holder.visible = Boolean(ped.loaded);
      ped.z = ped.baseZ; ped.holder.position.set(ped.baseX, 0, ped.baseZ);
      if (ped.kind !== "elder" || ped.mode !== "walk") this.setPedVisual(ped, "walk");
      ped.holder.rotation.set(0, 0, 0);
    });
    this.emit();
  }

  start() {
    if (!this.assetsSettled || this.skinLoading || !canRaceOnCircuit(this.circuit, this.coinPerks.vehicle(this.skin.id)) || !this.progression.begin(this.circuit)) return;
    this.mode = "countdown"; this.reset(); this.countdownRemaining = 3;
    const loadout = this.tutorial ? {} : this.coinPerks.takeLoadout(this.skin.id);
    for (const [type, amount] of Object.entries(loadout)) if (amount > 0) this.items.inventory.stock[type] = amount;
    if (loadout.shrapnel > 0) this.items.inventory.selectedType = 'shrapnel';
    if (loadout.bazooka > 0) this.items.inventory.selectedType = 'bazooka';
    if (loadout.water > 0) this.items.inventory.selectedType = 'water';
    if (loadout.harpoon > 0) this.items.inventory.selectedType = 'harpoon';
    this.ensureVendeajoLoaded();
    this.ensureAgitatorsLoaded();
    this.clock.getDelta(); // Do not count model loading or the menu as race time.
    this.enableAudio(); this.syncAudio();
    this.playCountdownCue(3);
    this.emit();
  }
  openShop() {
    if (this.mode !== 'menu') return this.enterShopFromRace();
    this.shopSource = 'menu'; this.shopDriveThrough = false; this.shopQuickService = false; this.mode = 'shop'; this.keys.clear(); this.syncAudio(); this.emit(); return true;
  }
  shopEntrance() {
    const point = this.player.root.position;
    return shopEntranceState({ circuit: this.circuit, mode: this.mode, visits: this.shopVisits,
      x: point.x, z: point.z, speed: this.speed, onFoot: this.onFoot.active, jumpY: this.jumpY });
  }
  enterShopFromRace(service = 'interior') {
    if (this.tutorial && (this.tutorial.held || !['shop', 'finish'].includes(this.tutorial.current.id))) return false;
    if ((service !== 'interior' && service !== 'quick') || this.shopEntrance() !== 'ready') return false;
    this.shopQuickService = service === 'quick';
    this.shopDriveThrough = this.shopQuickService && !this.onFoot.active;
    this.speed = 0; this.acceleration = 0; this.recoil.reset(); this.orb.cancel();
    this.onFoot.releaseInput();
    this.shopSource = 'race'; this.shopVisits = 1; this.mode = 'shop'; this.keys.clear(); this.setJoystick(0, 0);
    for (const key in this.touch) this.touch[key] = false;
    this.syncAudio(); this.emit(); return true;
  }
  closeShop() {
    if (this.mode !== 'shop') return;
    const racing = this.shopSource === 'race'; this.mode = racing ? 'race' : 'menu'; this.shopSource = null; this.shopDriveThrough = false; this.shopQuickService = false;
    this.keys.clear(); this.setJoystick(0, 0);
    for (const key in this.touch) this.touch[key] = false;
    if (racing && this.tutorial) this.tutorialDirector.returnFromShop();
    if (racing && !this.tutorial) {
      // A fixed stop costs eight race seconds. Advance rivals in bounded steps.
      for (let i = 0; i < 160 && this.mode === 'race'; i++) { this.time += .05; this.updateRivals(.05); }
    }
    this.clock.getDelta(); this.syncAudio(); this.emit();
  }
  buyShop(itemId) {
    if (this.mode !== 'shop') return { ok: false, reason: 'Entrá al local para comprar.' };
    const raceAmmo = this.shopSource === 'race' && !this.tutorial ? this.items.inventory.stock : null;
    const result = this.coinPerks.purchase(itemId, this.skin.id, { raceAmmo });
    if (result.ok && result.item.kind === 'footWeapon') this.onFoot.personalSelected = result.item.weapon;
    if (result.ok && result.item.kind === "shield") this.shieldCharges = this.coinPerks.vehicle(this.skin.id).shields;
    if (result.ok && result.delivery) {
      const { weapon, amount } = result.delivery;
      this.items.inventory.stock[weapon] = (this.items.inventory.stock[weapon] || 0) + amount;
      this.items.inventory.selectedType = weapon;
    }
    this.emit(); return result;
  }
  equipShopWheel(id) {
    if (this.mode !== 'shop') return false;
    const ok = this.coinPerks.equipWheel(id, this.skin.id); this.emit(); return ok;
  }
  returnToMenu() {
    this.progression.finish(false);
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
      if (value === 0) { this.countdownRemaining = 0; this.mode = "race"; this.goRemaining = .85; this.agitators?.spawn(); }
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
      steering: this.steering, grounded: this.jumpY <= .01, running: this.mode === "race" && !this.tutorial?.held, onFoot: this.onFoot.active,
      enabled: this.mode !== "menu" && this.mode !== "pause" && this.mode !== "shop" && this.windowFocused && !document.hidden,
      policePursuit: this.police.active, fbiPursuit: this.fbi.active || this.reinforcements.vehicles.fbiCar.active,
      muted: this.muted, volume: this.volume / 100, police: Math.max(this.reinforcements.sirenLevel(this.player.root.position), this.police.active ? Math.max(0, 1 - this.police.root.position.distanceTo(this.player.root.position) / 85) : 0) });
    this.vendeajo?.updateAudio(this.player.root.position, this.mode === "race" && this.windowFocused && !document.hidden, this.muted, this.volume / 100);
    this.agitators?.updateAudio(this.player.root.position, this.mode === "race" && this.windowFocused && !document.hidden, this.muted, this.volume / 100);
    this.audio?.updateStorm(this.circuit === "floralis" && (this.mode === "race" || this.mode === "countdown") && this.windowFocused && !document.hidden && !this.muted && this.volume > 0, this.track.weather?.thunderSerial ?? 0);
  }
  cycleCamera() {
    if (this.tutorial?.held && this.mode === "race") return;
    if (this.onFoot.active) this.onFoot.cycleView(); else this.cameraRig.cycleView();
    this.tutorial?.event("camera"); this.emit();
  }
  centerCamera() { if (this.onFoot.active) this.onFoot.centerLook(); else this.cameraRig.centerLook(); }

  togglePause() {
    this.onFoot.releaseInput();
    if (this.mode === "race" || this.mode === "countdown") { this.resumeMode = this.mode; this.mode = "pause"; this.orb.cancel(); this.setJoystick(0, 0); this.keys.clear(); for (const key in this.touch) this.touch[key] = false; }
    else if (this.mode === "pause") { this.mode = this.resumeMode; this.clock.getDelta(); this.enableAudio(); }
    this.syncAudio(); this.emit();
  }
  setControl(name, value) { if (value && this.tutorial?.held && this.mode === "race") return; if (name === "kick" && value) this.onFoot.attackWith("kick"); else this.touch[name] = value; }
  cancelFireControl() { this.touch.fire = false; this.orb.cancel(); }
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
    this.tutorial?.crate();
    this.health = health; this.impactFeedback(.18, "land");
    if (type === "boost") {
      if (!this.onFoot.active && !this.collisions.remaining) this.speed = Math.max(this.speed, 32 * this.curse.multiplier);
      this.flash = "TURBO / 6 SEGUNDOS";
      if (!this.muted) this.audio?.play("boost");
    } else if (type === "health") this.flash = "+1 VIDA";
    else this.flash = `${ITEM_TYPES[type].name} / ${type === "mine" ? "3 MINAS / F PARA SOLTAR" : type === "bazooka" ? "EXPLOSIÓN DE ÁREA / 1 COHETE" : ITEM_TYPES[type].charges === 1 ? "1 USO" : "3 DISPAROS"}`;
    this.flashUntil = this.time + 1.8; this.emit();
  }

  collectCoin() {
    this.score += COIN_POINTS;
    if (this.tutorial) { this.tutorial.event("coin"); if (!this.muted) this.audio?.play("coin"); this.emit(); return; }
    const recovered = skinRecovery(this.health, this.coins.count, this.skin, this.maxHealth);
    if (recovered > this.health) { this.flash = "+5% VIDA / ZOMBIE"; this.flashUntil = this.time + 1.2; }
    this.health = recovered;
    const perk = this.coinPerks.collect(); this.maxHealth = perk.maxHealth;
    if (perk.addedHearts || perk.unlockedOrb || perk.unlockedLed || perk.unlockedSideFlame) {
      this.health = Math.min(this.maxHealth, this.health + perk.addedHearts);
      this.flash = perk.unlockedSideFlame ? "LANZALLAMAS DOBLE / R / 3 USOS POR CARRERA" : perk.unlockedLed ? "HALO LED DESBLOQUEADO / 1000 MONEDAS" : perk.unlockedOrb ? `${signatureFor(this.skin.id).name} DESBLOQUEADO / MANTENÉ F` : `+1 VIDA / ${this.maxHealth} CORAZONES`;
      this.flashUntil = this.time + 3;
      if (!this.muted) this.audio?.play("coinMilestone");
    }
    if (!this.muted) this.audio?.play("coin");
    this.emit();
  }

  completeFootMission() {
    if (this.tutorial) { this.tutorial.event("mission"); this.emit(); return; }
    if (this.mode !== "race" || this.tutorial || !this.combat.start()) return;
    this.objectiveMode = "survival";
    this.progression.switchToChallenge();
    this.police.reset(); this.reinforcements.reset(); this.fbi.reset();
    // Re-arm the cemetery hunt even if the wolf was beaten during the race.
    if (this.circuit === "cemetery" && this.werewolf) {
      this.werewolf.reset();
      this.werewolf.state.cooldown = 2;
    }
    // Targets hit during the race must remain available for the optional challenge.
    for (const ped of this.pedestrians) {
      if (!ped.gone && ped.mode !== "fall") continue;
      restoreSnowmanWindshield(ped);
      ped.gone = false; ped.cameraFlight = false; ped.flyTime = 0;
      if (thrownAttackType(ped.kind)) ped.attack = newSaladinoAttack(ped.index);
      if (isSpecialEnemy(ped.kind)) ped.attack = newSpecialAttack(ped.kind, ped.index);
      if (ped.kind === "witch") ped.attack = newWitchAttack(ped.index);
      ped.holder.position.set(ped.baseX, 0, ped.baseZ);
      ped.holder.rotation.set(0, 0, 0);
      this.setPedVisual(ped, "walk");
    }
    this.flash = "DESAFIO ACTIVADO / " + this.combat.status.objective;
    this.flashUntil = this.time + 3;
    if (!this.muted) this.audio?.play("score");
    this.emit();
  }

  awardCollectible(id) {
    const reward = this.collectibles.award(id);
    if (!reward.added) return;
    const item = COLLECTIBLES.find(entry => entry.id === id);
    this.flash = `OBJETO CONSEGUIDO / ${item.name}${reward.posterUnlocked ? " / POSTER DESBLOQUEADO" : ""}`;
    this.flashUntil = this.time + 3.5;
    if (!this.muted) this.audio?.play("coinMilestone");
    this.emit();
  }

  recordCombatKill(ped, weapon, byPlayer) {
    if (byPlayer && weapon && this.onFoot.active && ped.kind !== "police" && !this.muted) this.audio?.playVoice("footKill");
    if (!byPlayer || !this.combat.active || ped.kind === "police") return;
    const outcome = this.combat.record(ped.kind, weapon, this.onFoot.active);
    if (outcome.completed) this.awardCollectible(this.circuit);
    else if (outcome.counted) {
      this.flash = this.combat.status.objective;
      this.flashUntil = this.time + 1.6;
    }
    if (outcome.police) this.spawnChallengePolice();
  }

  spawnChallengePolice() {
    if (this.circuit === "space" || this.circuit === "infernal" || this.circuit === "underwater" || this.police.active) return;
    const deploy = () => {
      if (this.disposed || this.mode !== "race" || !this.combat.active || this.police.active) return;
      this.police.state.phase = "chase";
      this.police.spawn(this.player.root.position, Math.abs(this.speed));
    };
    if (this.police.actor.loaded) { deploy(); return; }
    this.challengePoliceLoad ??= this.loader.loadAsync(this.difficulty.policeVariant === "ice" ? ICE_POLICE_URL : CROWD_URLS.police)
      .then(source => {
        if (this.disposed) return;
        this.police.model = attachModel(this.police.root, source, 2.35, 3.5).orientation;
        this.police.actor.loaded = true;
        deploy();
      }).catch(error => console.warn("NeonKart: no se pudo cargar la patrulla del desafio", error));
  }

  completeRace() {
    if (this.raceSummary) return;
    const breakdown = finalRaceScore({
      trackPoints: this.score, seconds: this.time, trackLength: TRACK_LENGTH,
      coins: this.coins.count, totalCoins: this.coins.coins.length, laps: this.lapsToWin,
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
    if (this.mode === "race" && this.onFoot.active) return this.onFoot.select(type);
    if (this.mode !== "race" || !this.items.inventory.select(type)) return false;
    this.emit(); return true;
  }

  cycleWeapon() {
    if (this.mode === "race" && this.onFoot.active) return this.onFoot.cycle();
    if (this.mode !== "race" || !this.items.inventory.cycle()) return false;
    this.emit(); return true;
  }

  fireWeapon() {
    if (this.tutorial?.held) return false;
    if (this.mode !== "race") return false;
    if (this.onFoot.active) return this.onFoot.attackWith("shot");
    const fired = this.items.fire(this.player.root.position, this.heading, this.speed);
    if (fired) { this.tutorial?.shot(); this.cameraRig.impact(.12); this.emit(); }
    return fired;
  }

  fireSideFlames() {
    if (this.mode !== "race" || this.onFoot.active) return false;
    if (!this.vehiclePerks.fire(this.coinPerks.state.sideFlameUnlocked, true)) return false;
    this.cameraRig.impact(.16);
    this.flash = `FUEGO LATERAL / ${this.vehiclePerks.state.ammo} DE 3 CARGAS`;
    this.flashUntil = this.time + 1.4; this.emit(); return true;
  }

  updateVehiclePerks(dt, targets = [], rivals = []) {
    const vehicle = this.onFoot.active ? this.onFoot.parked : this.player.root;
    this.vehiclePerks.update(dt, { position: vehicle.position,
      heading: this.onFoot.active ? vehicle.rotation.y : this.heading,
      perks: this.coinPerks.state, inVehicle: !this.onFoot.active && this.mode === "race",
      scale: this.skin.visualScale || 1, cosmetics: this.coinPerks.vehicle(this.skin.id).cosmetics }, targets, rivals);
  }

  updateItems(dt) {
    if (this.mode !== "race") return;
    const config = signatureFor(this.skin.id);
    const targets = [...this.pedestrians, ...(this.birds?.actors || []), this.police.actor, this.fbi.actor, ...(this.werewolf ? [this.werewolf.actor] : []), ...(this.shark?.active ? [this.shark.actor] : []), ...(this.circuit === "underwater" ? this.hazards.fish.map(fish => fish.actor) : []), ...this.reinforcements.actors, ...(this.vendeajo?.state.phase === "active" ? [this.vendeajo.actor] : []), ...(this.agitators?.state.phase === "active" ? [this.agitators.actor] : [])];
    const rivals = this.karts.slice(1), pressed = this.touch.fire || this.keys.has("KeyF");
    const available = canUseSignature(this.skin.id, this.coinPerks.state.orbUnlocked, this.onFoot.active);
    if (!available && this.orb.pending) this.orb.cancel();
    const action = this.orb.update(dt, pressed, available);
    if (action.started && !this.muted) this.audio?.play("orbCharge");
    if (action.weapon) this.fireWeapon();
    if (action.orb) {
      if (config.id === 'orb') {
        if (this.onFoot.active) this.onFoot.faceCamera();
        this.items.fireOrb(this.player.root.position, this.heading, this.speed, this.onFoot.active ? this.onFoot.aim() : null);
      } else {
        const count = this.signature.activate(this.skin.id, this.time, this.player.root.position, this.heading, targets, rivals);
        if (config.id === 'swarm' && count === 0) this.orb.remaining = 0;
        this.flash = config.id === 'swarm' ? count ? `${config.name} / ${count} OBJETIVOS` : 'ENJAMBRE / SIN OBJETIVOS A 30 M' : config.name;
        this.flashUntil = this.time + 1.8;
      }
      this.cameraRig.impact(.22); this.emit();
    }
    this.signature.update(dt, { now: this.time, position: this.player.root.position, heading: this.heading,
      scale: this.skin.visualScale || 1, inVehicle: !this.onFoot.active, config, charge: this.orb.state.charge }, targets, rivals);
    this.items.orbVisual.update(dt, this.player.root.position, this.heading, available && config.id === 'orb', config.id === 'orb' ? this.orb.state : { remaining: 0, charge: 0 }, this.cameraRig.mode === "cockpit");
    this.items.updateTarget(this.player.root.position, this.heading, this.speed);
    this.snowBombs.update(dt, this.itemPrevious, this.player.root.position);
    this.fireBombs.update(dt, this.itemPrevious, this.player.root.position);
    this.thrownStones.update(dt, this.itemPrevious, this.player.root.position);
    this.witchSpells.update(dt, this.itemPrevious, this.player.root.position);
    this.specialAttacks?.update(dt, this.itemPrevious, this.player.root.position,
      this.karts.slice(1).map(kart => ({ id: kart, from: kart.minePrevious, to: kart.root.position })));
    this.mines.update(dt, [
      ...(this.police.active ? [{id:this.police.actor,from:this.police.previous,to:this.police.root.position,radius:1.5}] : []),
      ...(this.fbi.active ? [{id:this.fbi.actor,from:this.fbi.previous,to:this.fbi.root.position,radius:1.1}] : []),
      ...(this.werewolf?.active ? [{id:this.werewolf.actor,from:this.werewolf.previous,to:this.werewolf.root.position,radius:1.25}] : []),
      ...(this.shark?.active ? [{id:this.shark.actor,from:this.shark.minePrevious,to:this.shark.minePosition,radius:2.5}] : []),
      ...this.reinforcements.activeVehicles.map(vehicle => ({id:vehicle.actor,from:vehicle.previous,to:vehicle.root.position,radius:vehicle.actor.kind === "armyTank" ? 2.1 : 1.7})),
      { id: "player", from: this.itemPrevious, to: this.player.root.position, radius: this.onFoot.active ? .38 : 1.1 },
      ...this.karts.slice(1).map(kart => ({ id: kart, from: kart.minePrevious, to: kart.root.position, radius: 1.3 })),
    ]);
    const hazardActors = [
      {id:"player",from:this.itemPrevious,to:this.player.root.position},
      ...this.karts.slice(1).map(kart=>({id:kart,from:kart.minePrevious,to:kart.root.position})),
    ];
    this.hazards?.update(dt, hazardActors);
    this.birds?.update(dt, hazardActors, this.time);
    this.updateVehiclePerks(dt, targets, this.karts.slice(1));
    this.items.updateProjectiles(dt, targets, this.karts.slice(1));
    this.items.updateEffects(dt, this.player.root.position, this.heading, this.speed, this.cameraRig.mode === "cockpit", this.onFoot.active);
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
  freezeFromSnowball(position) {
    if (this.mode !== "race" || this.protection.active(this.time)) return false;
    if (this.absorbShieldHit(.58, Math.sign(this.player.root.position.x - position.x))) return false;
    this.wallHits.reset(); this.freezeRemaining = 2.6; this.protection.start(this.time);
    this.speed = 0; this.acceleration = 0; this.accelerating = this.braking = false;
    this.snowGlass.freeze(this.freezeRemaining);
    this.impactFeedback(.58, "crash", Math.sign(this.player.root.position.x - position.x));
    this.flash = "¡CONGELADO!"; this.flashUntil = this.time + 1.4;
    if (!this.muted) this.audio?.play("snowFreeze");
    this.emit(); return true;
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
    if (!this.applyDamage(log ? "¡Tronco arrastrado por el río!" : "¡Crecida! Esquivá la cortina de agua", log ? .8 : 1.05, Math.sign(dx), "iguazuImpact")) return false;
    this.recoil.kick(dx / length, dz / length, log ? 8 : 10);
    this.speed *= log ? .52 : .34;
    return true;
  }
  hitBird(position) {
    const player = this.player.root.position;
    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));
    if (!this.applyDamage("¡Picotazo! Esquivá la próxima picada", .45, Math.sign(dx), "birdHit")) return false;
    this.recoil.kick(dx / length, dz / length, 3.5);
    this.speed *= .88;
    return true;
  }
  hitCasaRosadaHazard(position) {
    const player = this.player.root.position;
    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));
    if (!this.applyDamage("\u00a1Neum\u00e1tico rodante!", .6, Math.sign(dx), "tireHit")) return false;
    this.recoil.kick(dx / length, dz / length, 6);
    this.speed *= .7;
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
  hitUnderwaterHazard(kind, position) {
    const player = this.player.root.position;
    const dx = player.x-position.x, dz = player.z-position.z, length = Math.max(.01, Math.hypot(dx,dz));
    const fish = kind === 'fish', shark = kind === 'shark';
    const label = shark ? '\u00a1Embestida del tibur\u00f3n blanco!' : fish ? '\u00a1Pez carnivoro!' : '\u00a1Planta del fondo!';
    if (!this.applyDamage(label, shark ? .9 : fish ? .55 : .75, Math.sign(dx), 'iguazuImpact')) return false;
    this.recoil.kick(dx/length,dz/length,shark ? 9 : fish ? 6 : 5);
    this.speed *= shark ? .55 : fish ? .7 : .58;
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
    const power = (kind === "orb" ? 48 : kind === "rocketLauncher" ? 40 : kind === "shotgun" ? 27 : kind === "flamethrower" ? 23 : kind === "bazooka" ? 32 : kind === "mine" ? 23 : kind === "lava" ? 13 : 19) * (kind === "bazooka" || kind === "orb" ? this.skin.weaponPower : 1);
    kart.collisions.reset(); kart.collisions.start(power);
    kart.collisions.chirpIn = .85;
    const path = sampleTrack(kart.progress);
    const hazardLane = (position.x - path.position.x) * path.tangent.z -
      (position.z - path.position.z) * path.tangent.x;
    deflectRivalFromHazard(kart.driver, hazardLane);
    Object.assign(kart.driver, { phase: "recover", speed: 0, remaining: kind === "orb" ? 2 : 1, cooldown: 3.4 });
    kart.hazardGraceUntil = this.time + (kind === "orb" ? 5 : kind === "bazooka" ? 4.2 : 3.6);
    kart.mineBlastRemaining = kind === "orb" ? 1.1 : kind === "bazooka" ? .7 : .55;
    kart.warning.visible = false;
    if (kind === "bazooka" || kind === "orb") this.tryChillRival(kart);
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
      } else if (actor.id.kind === "whiteShark" || actor.id.kind === "werewolf" || actor.id.kind === "police" || actor.id.kind === "fbi" || actor.id.kind === "fbiCar" || actor.id.kind === "armyTank") {
        this.hitPedestrian(actor.id, true, "mine", mineToken);
      } else {
        const kart = actor.id;
        if (this.hitRivalHazard(kart, "mine", position)) {
          // Keep the lateral blast impulse while stunned, so the hit is visible.
          kart.driver.phase = "knockback"; kart.driver.remaining = 0;
          kart.mineBlastRemaining = .7; kart.collisions.chirpIn = .75;
          if (!this.muted && kart.root.position.distanceTo(this.player.root.position) < 35) this.audio?.play("birds", .65);
        }
      }
    }
    this.emit();
  }
  hitWitchSpell() {
    if(this.mode !== "race" || this.protection.active(this.time))return;
    if(this.absorbShieldHit(.5))return;
    this.curse.hit();this.speed *= this.curse.multiplier;
    this.cameraRig.impact(.23);this.flash = "\u00a1HECHIZO! VELOCIDAD REDUCIDA";this.flashUntil = this.time + 1.5;
    if(!this.muted)this.audio?.play("witchCurse");this.emit();
  }

  absorbShieldHit(intensity = 1, side = 0) {
    if (!this.shieldCharges) return false;
    const remaining = this.coinPerks.useShieldCharge(this.skin.id);
    if (remaining === null) return false;
    this.shieldCharges = remaining;
    this.lastDamage = this.time;
    this.protection.start(this.time);
    this.shieldVisual.impact();
    this.impactFeedback(intensity * .55, "bump", side);
    if (!this.muted) this.audio?.play("orbCharge", .7);
    this.flash = remaining ? "ESCUDO: ATAQUE BLOQUEADO / " + remaining + " CARGAS" : "ESCUDO: ATAQUE BLOQUEADO / AGOTADO";
    this.flashUntil = this.time + 1.5;
    this.emit();
    return true;
  }

  applyDamage(message, intensity = 1, side = 0, sound = null) {
    if (this.mode !== "race" || this.protection.active(this.time)) return false;
    if (this.time - this.lastDamage < 1.4) return false;
    if (this.absorbShieldHit(intensity, side)) return false;
    this.wallHits.reset();
    this.lastDamage = this.time; this.health = Math.max(0, Math.round((this.health - skinDamage(this.difficulty.damage, this.skin)) * 100) / 100);
    if (this.health > 0) this.protection.start(this.time);
    this.damageRemaining = .85; this.damageIntensity = clamp(.5 + intensity * .35, .5, .85);
    this.damageOverlay.style.opacity = String(this.damageIntensity);
    this.impactFeedback(intensity, "crash", side);
    this.flash = message; this.flashUntil = this.time + 1.5;
    if (!this.muted && sound) {
      this.audio?.play(sound, intensity);
      if (sound === "crash") this.audio?.playVoice("hurt");
    }
    if (this.health <= 0) { this.mode = "over"; this.finish = this.objectiveMode === "survival" ? `DESAFIO TERMINADO / ${this.combat.kills} BAJAS` : "Sin energía. Volvé a intentarlo."; }
    this.emit();
    return true;
  }

  updatePlayer(dt) {
    if (this.mode !== "race") return;
    this.collisions.update(dt); this.curse.update(dt); this.freezeRemaining = Math.max(0, this.freezeRemaining - dt);
    const stunned = this.collisions.remaining > 0 || this.freezeRemaining > 0;
    if (this.collisions.remaining > 0 && this.collisions.chirpIn <= 0) {
      if (!this.muted) this.audio?.play("birds");
      this.collisions.chirpIn = .62;
    }
    if (this.onFoot.active) { this.onFoot.update(dt, stunned); return; }
    const gasInput = this.stick.y < -.2 || this.keys.has("KeyW") || this.keys.has("ArrowUp");
    const brakeInput = this.touch.brake || this.stick.y > .2 || this.keys.has("KeyS") || this.keys.has("ArrowDown");
    const gas = !stunned && gasInput, brake = !stunned && brakeInput;
    const steer = stunned ? 0 : clamp(this.stick.x + Number(this.touch.right || this.keys.has("KeyD") || this.keys.has("ArrowRight"))
      - Number(this.touch.left || this.keys.has("KeyA") || this.keys.has("ArrowLeft")), -1, 1);
    this.itemPrevious.copy(this.player.root.position); this.playerMovedThisStep = true; this.pedestrianSweepReady = true;
    const nitro = !stunned && this.skin.id === 'fast' && this.time < this.signature.nitroUntil;
    const drive = signatureDrive(nitro, this.items.inventory.boostRemaining > 0);
    const boosting = !stunned && drive.automatic;
    const crateBoost = boosting && !nitro;
    const shopVehicle = this.coinPerks.vehicle(this.skin.id);
    const shopPower = motorFactor(shopVehicle.motor) * wheelFactor(shopVehicle.wheel, this.circuit);
    const icy = this.circuit === "glacier", snowy = this.circuit === "sevenLakes", submerged = this.circuit === "underwater";
    const speedBefore = this.speed;
    this.accelerating = gas || (boosting && !brake); this.braking = brake;
    if (stunned) this.speed = 0;
    else if (submerged && !this.trampolineFlight) this.speed = advanceUnderwaterSpeed(this.speed, {
      throttle: gas || boosting, brake, acceleration: skinAcceleration(crateBoost ? 29 : 17, this.skin) * drive.acceleration * this.curse.multiplier * shopPower,
    }, dt);
    else if (brake) this.speed -= (this.speed > 0 ? (icy ? ICE_BRAKE_DECELERATION : snowy ? SNOW_BRAKE_DECELERATION : 39) : 16) * dt;
    else if (gas || boosting) this.speed += skinAcceleration(crateBoost ? 36 : icy ? ICE_ACCELERATION : snowy ? SNOW_ACCELERATION : 24, this.skin) * drive.acceleration * this.curse.multiplier * shopPower * dt;
    else if (this.trampolineFlight && this.jumpY > .001) this.speed = THREE.MathUtils.damp(this.speed, TRAMPOLINE_CRUISE_SPEED, 2, dt);
    else this.speed = THREE.MathUtils.damp(this.speed, 0, icy ? ICE_COAST_DRAG : snowy ? SNOW_COAST_DRAG : 1.45, dt);
    const current = this.player.root.position;
    const trackDistance = nearestTrack(current.x, current.z).distance;
    const maxSpeed = skinMaxSpeed(trackDistance > TRACK_WIDTH * .35 ? (crateBoost ? 30 : 22) : (crateBoost ? (icy ? 41 : snowy ? 42 : 44) : (icy ? 29 : snowy ? 30 : 31)), this.skin) * drive.speed * this.curse.multiplier * shopPower * (submerged && !this.trampolineFlight ? UNDERWATER_SPEED_SCALE : 1);
    // Return smoothly to normal pace when the six-second turbo expires.
    this.speed = clamp(this.speed, -9 * this.curse.multiplier, Math.max(maxSpeed, speedBefore - (this.curse.remaining > 0 ? 48 : 18) * dt));
    const turn = advanceSteering(this.heading, this.steering, steer, this.speed, submerged ? dt * .78 : dt);
    this.heading = turn.heading; this.steering = turn.steering;
    const travelHeading = submerged ? (this.iceTravelHeading = advanceUnderwaterHeading(this.iceTravelHeading, this.heading, this.speed, dt)) : icy || snowy ? (this.iceTravelHeading = (snowy ? advanceSnowTravelHeading : advanceIceTravelHeading)(this.iceTravelHeading, this.heading, this.speed, dt * (shopVehicle.wheel === 'winter' ? 1.4 : 1) * (shopVehicle.chains ? 1.18 : 1))) : this.heading;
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
      this.verticalSpeed = skinJumpSpeed(submerged ? UNDERWATER_JUMP_SPEED : 7.8, this.skin) * (shopVehicle.wheel === 'jump' ? 1.18 : 1); if (!this.muted) this.audio?.play("jump");
    }
    this.jumpHeld = jumpPressed;
    if (this.verticalSpeed || this.jumpY > 0) {
      this.jumpY = Math.max(0, this.jumpY + this.verticalSpeed * dt);
      this.verticalSpeed = this.jumpY ? this.verticalSpeed - (this.trampolineFlight ? TRAMPOLINE_GRAVITY : submerged ? UNDERWATER_GRAVITY : 19) * dt : 0;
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
    current.y = this.jumpY + (submerged ? .065 + Math.sin(this.time * 1.8) * .025 : 0);
    if (submerged) {
      this.player.root.rotation.x = Math.sin(this.time * 1.8) * .012 - this.acceleration * .001;
      this.player.root.rotation.z = -this.steering * .045 + Math.sin(this.time * 1.3) * .009;
    }
    const roadblock = this.vendeajo?.blockPlayer(this.itemPrevious, current, this.speed, this.time);
    if (roadblock) {
      current.x = roadblock.x; current.z = roadblock.z;
      this.speed = roadblock.speed;
      this.recoil.kick(-this.vendeajo.tangent.x, -this.vendeajo.tangent.z, 7);
      if (!this.muted && roadblock.hit) this.audio?.play("crash", .7);
    }
    const crowdBlock = this.agitators?.blockPlayer(this.itemPrevious, current, this.speed, this.time);
    if (crowdBlock) {
      current.x = crowdBlock.x; current.z = crowdBlock.z;
      this.speed = crowdBlock.speed;
      this.recoil.kick(-this.agitators.tangent.x, -this.agitators.tangent.z, 7);
      if (!this.muted && crowdBlock.hit) this.audio?.play("crash", .7);
    }
    this.items.collect(this.itemPrevious, current, this.health, this.driverHeight, this.maxHealth, this.tutorial && !this.tutorial.done.crate ? "shrapnel" : null);
    this.coins.collect(this.itemPrevious, current, () => this.collectCoin(), skinCoinRadius(1, this.skin));
    this.player.root.rotation.y = this.heading;
    if (this.raceCrossings === 0 && this.stage === 0 && crossedStart(current.x, current.z, previousZ)) this.raceCrossings = 1;
    const checkpoint = advanceCheckpoints(this.stage, current.x, current.z, previousZ);
    this.stage = checkpoint.stage;
    if (checkpoint.lap && (!this.tutorial || this.tutorial.canFinish)) {
      this.lap++; this.raceCrossings++;
      this.flash = this.lap >= this.lapsToWin ? "¡META!" : `¡Vuelta ${this.lap} completada!`;
      this.flashUntil = this.time + 2.5;
      if (!this.muted) this.audio?.play("lap");
      if (this.lap === 1) this.vendeajo?.spawn(this.player.root.position);
      if (this.lap >= this.lapsToWin && this.objectiveMode !== "survival") { this.tutorial?.event("finish"); this.mode = "win"; this.completeRace(); this.finish = `¡Ganaste en ${this.time.toFixed(1)} segundos!`; }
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
      const motion = signatureMotion(kart, this.time);
      advanceRivalDriver(kart.driver, { dt: dt * motion, baseSpeed: kart.speed * this.difficulty.rivalSpeed * (this.circuit === "underwater" ? UNDERWATER_SPEED_SCALE : 1) * (this.time < kart.chillUntil ? this.skin.chillSpeed : 1), index: kart.index, gap: gap * TRACK_LENGTH,
        distance: distanceBefore, playerLane, playerSpeed: Math.max(0, this.speed),
        wallLane: this.circuit === "infernal" ? undefined : TRACK_WIDTH / 2 - 1.75,
        allowed: kart.index <= this.difficulty.rammers && this.time > 6 && !kart.touchingPlayer, stunned: kart.collisions.remaining > 0 || motion === 0 });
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
      if (!kart.collisions.remaining) kart.progress = (kart.progress + kart.driver.speed * dt * motion / TRACK_LENGTH) % 1;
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
          { x: 0, z: 0, speed: kart.driver.speed * motion, heading, vx, vz });
        const side = -hit.nx * Math.cos(this.heading) + hit.nz * Math.sin(this.heading);
        const playerRam = !this.onFoot.active && contact.playerRam;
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
            if (!this.muted) { this.audio?.play("bump", contact.closingSpeed / 24); this.audio?.playVoice("rivalHit"); }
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
      if (kart.lap > LAPS_TO_WIN && this.mode === "race" && this.objectiveMode !== "survival") {
        this.mode = "over"; this.finish = `${kart.label} lleg\u00f3 primero. \u00a1Prob\u00e1 otra vez!`; this.emit();
      }
    }
    this.playerMovedThisStep = false;
  }

  updatePursuits(dt) {
    if (this.mode !== "race") return;
    const context = { powerTime: this.time, player: this.player.root.position, from: this.itemPrevious, speed: this.onFoot.active ? 0 : this.speed, heading: this.heading };
    if (this.difficulty.police || (this.combat.active && !this.difficulty.special)) this.police.update(dt, { ...context, allowSpawn: (this.combat.active ? this.combat.policeTriggered : this.lap >= this.difficulty.policeLap) && !this.reinforcements.blocksPolice });
    if (this.mode === "race" && (this.difficulty.reinforcements || (this.combat.active && !this.difficulty.special))) this.reinforcements.update(dt, context);
    if (this.mode === "race" && this.difficulty.fbi && !this.combat.active) this.fbi.update(dt, { ...context, camera: this.camera });
    if (this.mode === "race") this.werewolf?.update(dt, { ...context, camera: this.camera });
    if (this.mode === "race") this.shark?.update(dt, { ...context, onFoot: this.onFoot.active, camera: this.camera });
  }

  showPoliceNotice(kind) {
    this.policeNotice = { kind, id: ++this.policeNoticeSerial };
    this.policeNoticeUntil = this.time + (kind === "escaped" || kind === "defeated" ? 3 : 2);
    this.emit();
  }

  hitPedestrian(ped, byPlayer, weapon = null, token = null, impact = null) {
    if (this.onFoot.active && byPlayer && !weapon) return;
    if (ped.gone || ped.mode === "fall") return;
    if (ped.kind === "attackingBird") { if (byPlayer) this.birds?.hit(ped); return; }
    if (ped.kind === "whiteShark") { if (byPlayer) this.shark?.hit(weapon || "ram", token ?? `shark-hit:${this.time}`); return; }
    if (ped.kind === "hostileFish") {
      if (byPlayer && this.hazards?.hitFish(ped, weapon || "ram", token ?? ("fish-hit:" + this.time))) {
        if (ped.gone) this.score += 150;
        this.flash = ped.gone ? "PEZ CARNIVORO DERROTADO / +150" : "PEZ CARNIVORO HERIDO / 1 GOLPE MAS";
        this.flashUntil = this.time + 1.5; this.emit();
      }
      return;
    }
    if (ped.kind === "werewolf") {
      if (byPlayer && this.werewolf?.hit(token ?? ("wolf-impact:" + this.time), footWeaponDamage(weapon))) {
        if (!weapon) {
          this.speed *= .7; this.impactFeedback(.8, "bump", 0);
          if (!this.muted) { this.audio?.play("pedestrianHit", .9); this.audio?.playVoice("runOver"); }
        }
        if (this.werewolf.state.phase === "down") this.recordCombatKill(ped, weapon, byPlayer);
      }
      return;
    }
    if (ped.kind === "fbiCar" || ped.kind === "armyTank") {
      if (this.reinforcements.hit(ped.kind, token ?? `vehicle-impact:${this.time}`, weapon) && byPlayer && !weapon) {
        this.speed *= .65; this.impactFeedback(.8, "bump", 0);
        if (!this.muted) this.audio?.playVoice("rivalHit");
      }
      return;
    }
    if (ped.kind === "fbi") {
      if (this.fbi.hit(weapon, token ?? `fbi-impact:${this.time}`) && byPlayer) {
        if (!weapon) {
          this.speed *= .7; this.impactFeedback(.6, "bump", 0);
          if (!this.muted) { this.audio?.play("pedestrianHit", .7); this.audio?.playVoice("runOver"); }
        } else if (this.fbi.state.phase === "down" && this.onFoot.active && !this.muted) this.audio?.playVoice("footKill");
      }
      return;
    }
    if (this.difficulty.fbi && !this.combat.active && this.fbi.recordRam(ped, byPlayer, weapon)) this.ensureFbiLoaded();
    if(ped.kind === "police") {
      if(!this.police.hit(token ?? `impact:${this.time}`))return;
      if(weapon === "fire" || weapon === "bazooka")this.items.effects.ignite(ped);
      this.showPoliceNotice("defeated");
      if (this.difficulty.reinforcements || this.combat.active) this.reinforcements.defeated("police");
    }
    ped.cameraFlight = (ped.kind === "witch" || ped.kind === "snowman") && byPlayer && !weapon;ped.cameraSplat = false;
    if(ped.actions?.fall)ped.actions.fall.setDuration(ped.kind === "elderWoman" ? ELDER_WOMAN_FLIGHT_SECONDS : ped.cameraFlight ? (ped.kind === "snowman" ? SNOWMAN_FLIGHT_SECONDS : .68) : 1.35);
    ped.flyTime = 0; ped.flyStart = ped.holder.position.clone(); ped.flyYaw = ped.holder.rotation.y;
    const powerful = FOOT_WEAPONS[weapon]; ped.flightWeapon = powerful ? weapon : null;
    const power = powerful?.impulse || clamp(Math.abs(this.speed) * .4, 7, 13);
    const direction = impact?.direction;
    ped.flyX = (direction?.x ?? -Math.sin(this.heading)) * power + (ped.across || 0) * 1.5;
    ped.flyZ = (direction?.z ?? -Math.cos(this.heading)) * power;
    if (ped.attack) ped.attack.phase = "down";
    this.specialAttacks?.cancel(ped); this.snowBombs.cancelCharge(ped); this.fireBombs.cancelCharge(ped); this.thrownStones.cancelCharge(ped); this.witchSpells.cancelCharge(ped); this.setPedVisual(ped, "fall"); ped.mode = "fall";
    if (ped.kind === "snowman" && ped.cameraFlight) beginSnowmanWindshield(ped);
    const impactPosition = ped.flyStart.clone(); impactPosition.y += .95;
    if (ped.kind === "snowman") this.items.effects.impact(impactPosition, "snow");
    else this.items.effects.greenImpact(impactPosition, this.heading, power / 13);
    if (["fire", "bazooka", "flamethrower", "rocketLauncher"].includes(weapon)) this.items.effects.ignite(ped);
    if (byPlayer && !weapon && !ped.cameraFlight && ped.kind !== "snowman") this.greenSplatter.splash(power / 13);
    if (!this.muted) {
      if (!weapon) this.audio?.play("pedestrianHit", .55 + power / 29);
      if (ped.kind !== "snowman") this.audio?.play(powerful ? (ped.kind === "elderWoman" ? "weaponCryFemale" : "weaponCry") : ped.kind === "elderWoman" ? "femaleScream" : isStreetEnemy(ped.kind) ? "painScream" : "scream", .8);
    }
    if (byPlayer) {
      this.recordCombatKill(ped, weapon, byPlayer);
      if (!weapon) {
        this.wallHits.reset();
        if (!this.muted) this.audio?.playVoice(ped.kind === "police" ? "rivalHit" : "runOver");
      }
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
        label: ped.kind === "zombie" ? "ZOMBIE" : ped.kind === "demon" ? "DEMONIO" : ped.kind === "spaceReptile" ? "REPTIL ESPACIAL" : ped.kind === "elderWoman" ? "VIEJA" : ped.kind === "cleaner" ? "HOMBRE MORTERO" : ped.kind === "linyera" ? "ANDROIDE LANZARROCAS" : ped.kind === "police" ? "PATRULLA ELIMINADA" : ped.kind === "witch" ? "BRUJA" : ped.kind === "wheelchair" ? "PEAT\u00d3N VELOZ / X2" : ped.kind === "snowman" ? "MUÑECO DE NIEVE" : weapon ? "BLANCO ALCANZADO" : "PEAT\u00d3N" }];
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
        const pose = weaponFlight(ped.flightWeapon, t) || (ped.kind === "elderWoman" ? elderWomanFlight(t) : isStreetEnemy(ped.kind) ? streetEnemyFlight(t) : wheelchairFlight(t)), travel = pose.travel ?? t;
        ped.holder.position.set(ped.flyStart.x + ped.flyX * travel, ped.flyStart.y + pose.y, ped.flyStart.z + ped.flyZ * travel);
        ped.holder.rotation.set(pose.pitch, ped.flyYaw + pose.yaw, pose.roll);
        if (pose.gone) { ped.holder.visible = false; ped.gone = true; }
        continue;
      }
      const oldX = ped.holder.position.x, oldZ = ped.holder.position.z;
      const aiDt = dt * signatureMotion(ped, this.time);
      if (aiDt > 0) {
      ped.phase += aiDt;
      if (isSpecialEnemy(ped.kind)) {
        const wasCasting = ped.attack.phase === "cast";
        const event = advanceSpecialAttack(ped.attack, ped.kind, aiDt, Math.hypot(player.x-oldX, player.z-oldZ), ped.loaded);
        if (event === "windup") { this.setPedVisual(ped, "cast"); this.specialAttacks.windup(ped, player, this.heading, this.speed); }
        if (ped.attack.phase === "cast") ped.holder.rotation.y = Math.atan2(oldX-player.x, oldZ-player.z);
        // Advance the skeleton before sampling the hand at the release marker.
        if (wasCasting && ped.mixer) { ped.mixer.update(aiDt); ped.animationElapsed = 0; }
        if (event === "release") this.specialAttacks.release(ped, player, this.heading, this.speed);
        if (ped.attack.phase === "cast" && !ped.attack.released) this.specialAttacks.charge(ped, player);
        if (event === "recover") this.setPedVisual(ped, "walk");
      }
      const attackType = thrownAttackType(ped.kind);
      if (attackType) {
        const projectiles = attackType === "snow" ? this.snowBombs : attackType === "stone" ? this.thrownStones : this.fireBombs;
        const distance = Math.hypot(player.x - oldX, player.z - oldZ);
        const wasCasting = ped.attack.phase === "cast";
        const event = advanceSaladinoAttack(ped.attack, aiDt, distance, ped.loaded, ped.kind === "zombie" ? ZOMBIE_ATTACK : null);
        if (event === "windup") this.setPedVisual(ped, "cast");
        if (ped.kind === "zombie") {
          if (ped.attack.phase === "cast") ped.holder.rotation.y = Math.atan2(oldX-player.x, oldZ-player.z);
          // Sample the throw hand after advancing the animation to the release frame.
          if (wasCasting && ped.mixer) { ped.mixer.update(aiDt); ped.animationElapsed = 0; }
        }
        if (event === "throw") projectiles.launch(ped, player, this.heading, this.speed);
        if (event === "recover") { ped.attack.cooldown = this.difficulty.throwCooldown; this.setPedVisual(ped, "walk"); }
        if (ped.attack.phase === "cast") {
          ped.holder.rotation.y = Math.atan2(oldX - player.x, oldZ - player.z);
          if (!ped.attack.released) projectiles.charge(ped, player);
        }
      }
      if(ped.kind === "witch") {
        const distance = Math.hypot(player.x-oldX,player.z-oldZ),event = advanceWitchAttack(ped.attack,aiDt,distance);
        if(event === "windup")this.setPedVisual(ped,"cast");
        if(event === "throw")this.witchSpells.launch(ped,player,this.heading,this.speed);
        if(event === "recover")this.setPedVisual(ped,"walk");
        if(ped.attack.phase === "cast") {
          ped.holder.rotation.y = Math.atan2(oldX-player.x,oldZ-player.z);
          if(!ped.attack.released)this.witchSpells.charge(ped,player);
        }
      }
      if (ped.kind === "elderWoman") {
        const { offset, direction } = elderWomanWalk(ped.phase);
        ped.holder.position.set(ped.baseX + ped.normalX * offset, 0, ped.baseZ + ped.normalZ * offset);
        ped.holder.rotation.y = Math.atan2(-ped.normalX * direction, -ped.normalZ * direction);
        if (ped.mode !== "walk") this.setPedVisual(ped, "walk");
      } else if (ped.kind === "wheelchair") {
        const wave = ped.phase * 1.8, offset = Math.sin(wave) * 4;
        ped.holder.position.set(ped.baseX + ped.normalX * offset, .02 + .015 * Math.sin(ped.phase * 14), ped.baseZ + ped.normalZ * offset);
        const direction = Math.cos(wave) >= 0 ? 1 : -1;
        ped.holder.rotation.y = Math.atan2(-ped.normalX * direction, -ped.normalZ * direction);
        ped.holder.rotation.z = Math.sin(wave) * .045;
      } else if (ped.attack?.phase !== "cast") {
        const moving = ped.kind !== "elder" || Math.sin(ped.phase * .75) > -.48, mode = moving ? "walk" : "idle";
        if (ped.mode !== mode) this.setPedVisual(ped, mode);
        if (ped.kind === "elder") {
          const offset = Math.sin(ped.phase * .75) * 2.3 * ped.across;
          ped.holder.position.set(ped.baseX + ped.normalX * offset, 0, ped.baseZ + ped.normalZ * offset);
          ped.holder.rotation.y = Math.atan2(-ped.normalX * ped.across, -ped.normalZ * ped.across);
        } else if (moving) {
          const offset = Math.sin(ped.phase * .55) * 3.6, direction = Math.cos(ped.phase * .55) >= 0 ? 1 : -1;
          ped.holder.position.set(ped.baseX + ped.normalX * offset, 0, ped.baseZ + ped.normalZ * offset);
          ped.holder.rotation.y = Math.atan2(-ped.normalX * direction, -ped.normalZ * direction);
        }
      }
      }
      // Sweep both moving bodies: a fast chair and a turbo kart cannot swap sides
      // between frames without registering the collision exactly once.
      const from = { x: playerFrom.x - oldX, y: 0, z: playerFrom.z - oldZ };
      const to = { x: player.x - ped.holder.position.x, y: 0, z: player.z - ped.holder.position.z };
      if (!this.onFoot.active && this.jumpY < .85 && segmentSphereHit(from, to, { x: 0, y: 0, z: 0 }, ped.kind === "wheelchair" ? 1.85 : 1.65) !== null) this.hitPedestrian(ped, true);
    }
    this.pedestrianSweepReady = false;
  }

  updateWitchCameraFlights() {
    for(const ped of this.pedestrians) {
      if(!ped.cameraFlight || ped.gone || ped.mode !== "fall")continue;
      if (ped.kind === "snowman") {
        if (updateSnowmanWindshield(ped, this.camera) === "impact") {
          this.snowGlass.impact();
          if (!this.muted) this.audio?.play("snowGlass");
          this.cameraRig.impact(.9);
        }
        continue;
      }
      const u = Math.min(1,ped.flyTime/.68),target = this.camera.position.clone().addScaledVector(this.camera.getWorldDirection(new THREE.Vector3()),.85);
      target.y -= 1;
      ped.holder.position.copy(ped.flyStart).lerp(target,u*u);ped.holder.position.y += Math.sin(u*Math.PI)*1.15;
      ped.holder.rotation.set(u*Math.PI*1.25,ped.flyYaw+u*Math.PI*2,Math.sin(u*Math.PI)*.5);
      if(u>=1 && !ped.cameraSplat) {
        ped.cameraSplat = true;ped.gone = true;ped.holder.visible = false;
        this.greenSplatter.windshieldSplash();
        if (!this.muted) this.audio?.play("witchGlass");
        this.cameraRig.impact(.9);
      }
    }
  }

  updateCamera(dt) {
    if (this.tutorialDirector?.updateCamera(dt)) return;
    const position = this.player.root.position;
    const boostRemaining = Math.max(this.items.inventory.boostRemaining,
      this.skin.id === 'fast' && !this.onFoot.active ? this.signature.activeRemaining('fast', this.time) : 0);
    this.cameraRig.enabled = !this.onFoot.active && (this.mode === "race" || this.mode === "countdown");
    const interior = this.cameraRig.mode === "cockpit";
    this.blinkOff = this.protection.active(this.time) && Math.floor(this.time * 8) % 2 === 1;
    this.player.root.visible = !interior && !this.blinkOff; this.underglow.visible = !interior; this.cockpit.root.visible = interior;
    this.shieldVisual.update(dt, position, this.time, this.shieldCharges > 0 && !this.onFoot.active && !interior && !this.blinkOff && (this.mode === "race" || this.mode === "countdown"));
    const motionDt = this.mode === "race" || this.mode === "countdown" ? dt : 0;
    if (!this.onFoot.active) this.cameraRig.update(motionDt, position, this.heading, this.cameraObstacles, {
      seat: this.cockpit.seat, speed: this.speed, acceleration: this.acceleration, steering: this.steering, grounded: this.jumpY <= .01, boost: boostRemaining > 0 && !this.collisions.remaining, stunned: this.collisions.remaining > 0,
    });
    if (!this.onFoot.active) this.cockpit.update(motionDt, position, this.heading, { speed: this.speed, steering: this.steering,
      throttle: this.accelerating, brake: this.braking, health: this.health, maxHealth: this.maxHealth, lap: this.lap + 1, boost: boostRemaining });
    updateKartAura(this.underglow, { position, heading: this.heading, time: this.time + 3 - this.countdownRemaining,
      speed: this.speed, boost: boostRemaining > 0, stunned: this.collisions.remaining > 0, jump: this.jumpY });
    if (this.onFoot.active) { this.onFoot.updateCamera(motionDt); this.cockpit.root.visible = false; this.underglow.visible = false; }
    this.items.orbVisual.frameCharge(this.camera, this.onFoot.active ? this.onFoot.view === "first" : interior, signatureFor(this.skin.id).id === 'orb' ? this.orb.state.charge : 0, this.onFoot.active);
    this.stunEffect.update(position, this.time, this.collisions.remaining);
    for (const kart of this.karts.slice(1)) kart.stunEffect.update(kart.root.position, this.time, kart.collisions.remaining);
    if (this.mode !== "pause") this.damageRemaining = Math.max(0, this.damageRemaining - dt);
    this.damageOverlay.style.opacity = String(this.damageIntensity * Math.pow(this.damageRemaining / .85, 1.4));
    this.updateWitchCameraFlights();
    this.greenSplatter.update(this.mode === "pause" ? 0 : dt);
    this.snowGlass.update(this.mode === "pause" ? 0 : dt);
    // A soft moving key light keeps the driver readable from either side.
    this.fillLight.position.copy(position).lerp(this.camera.position, .5);
    this.fillLight.position.y = position.y + 4.5;
  }

  renderFrame(dt = 0) {
    this.renderer.info.reset();
    this.cockpit.setMirrorTexture?.(this.driverCamera.target.texture, this.graphics.driverCamera && this.driverCamera.frames > 0);
    const actors = [...this.karts.slice(1).map(kart => kart.root), ...this.pedestrians.map(ped => ped.holder), ...(this.agitators ? [this.agitators.root] : []), this.fbi.root, ...(this.werewolf ? [this.werewolf.root] : []), ...(this.shark ? [this.shark.root] : []), ...this.reinforcements.activeVehicles.map(vehicle => vehicle.root)];
    renderNearbyActors(actors, this.camera.position, this.player.root.position, GRAPHICS_PROFILES[this.graphicsTier].actorDistance, () => {
      this.renderer.render(this.scene, this.camera);
      if (this.graphics.driverCamera && !this.onFoot.active && !this.tutorial?.held) this.driverCamera.render(dt, this.renderer, this.scene, this.player.root, this.cockpit.root, this.underglow, this.fillLight, this.heading, [...this.karts.slice(1).flatMap(kart => [kart.root, kart.stunEffect.root]), ...this.pedestrians.map(ped => ped.holder), ...(this.vendeajo ? [this.vendeajo.root] : []), ...(this.agitators ? [this.agitators.root] : []), this.snowBombs.root, this.fireBombs.root, this.thrownStones.root, this.witchSpells.root, ...(this.specialAttacks ? [this.specialAttacks.root] : []), this.police.bulletRoot, this.fbi.root, this.fbi.effects, ...(this.werewolf ? [this.werewolf.root] : []), ...(this.shark ? [this.shark.root] : []), ...this.reinforcements.roots, this.items.effects.root, this.vehiclePerks.root, this.signature.root, this.items.orbVisual.charge, ...this.items.projectiles.map(shot => shot.mesh)], this.collisions.remaining > 0, this.blinkOff);
    });
  }

  emit() {
    if (this.disposed) return;
    if (this.tutorial && this.tutorial.completionSerial !== this.tutorialCelebratedSerial) {
      this.tutorialCelebratedSerial = this.tutorial.completionSerial;
      if (this.tutorial.completionSerial > 0 && !this.muted && (this.mode === "race" || this.mode === "win"))
        this.audio?.play("tutorialSuccess");
    }
    if (this.mode === "win" || this.mode === "over") {
      const result = this.progression.finish(this.mode === "win");
      if (result) this.progressionResult = result;
    }
    const flashKey = `${this.flashUntil}:${this.flash}`;
    if (this.noticePresentation?.key !== flashKey) this.noticePresentation = { key: flashKey, duration: Math.max(.1, this.flashUntil - this.time) };
    const racePosition = this.onFoot.active ? this.onFoot.parked.position : this.player.root.position;
    const rank = 1 + this.karts.slice(1).filter(kart => kart.lap + kart.progress > this.raceCrossings + nearestTrack(racePosition.x, racePosition.z).progress).length;
    this.onState({
      performance: this.performance, loadError: Boolean(this.loadError),
      countdown: Math.max(0, Math.ceil(this.countdownRemaining - 1e-8)), go: this.goRemaining > 0,
      circuit: this.circuit, skinId: this.skin.id, shop: { ...this.coinPerks.shopState(this.skin.id), raceAmmo: this.mode === 'shop' && this.shopSource === 'race' && !this.tutorial ? { ...this.items.inventory.stock } : null }, shopSource: this.shopSource, shopVisits: this.shopVisits, shopHint: this.shopEntrance(), shopDiscovery: this.shopDiscovery.state ? { ...this.shopDiscovery.state, beacon: neonBurguerBeacon(this.camera, this.player.root.position, this.container.clientWidth, this.container.clientHeight) } : null, shopDriveThrough: Boolean(this.shopDriveThrough), shopQuickService: Boolean(this.shopQuickService), skinName: this.skin.name, skinAbility: this.skin.ability, trackLength: TRACK_LENGTH, mode: this.mode, health: this.health, maxHealth: this.maxHealth, shieldCharges: this.shieldCharges, coinPerks: this.coinPerks.state, orb: this.orb.state, signature: { ...signatureFor(this.skin.id), available: canUseSignature(this.skin.id, this.coinPerks.state.orbUnlocked, this.onFoot.active), active: this.signature.activeRemaining(this.skin.id, this.time) }, sideFlame: this.vehiclePerks.state, score: this.score, scoreRewards: this.scoreRewards,
      coins: this.coins.count, totalCoins: this.coins.coins.length, collectibles: this.collectibles.state, combat: this.combat.status, objectiveMode: this.objectiveMode, footMission: this.footMission.status, raceSummary: this.raceSummary, progression: { ...this.progression.state }, progressionResult: this.progressionResult,
      lap: Math.min(this.lap + 1, this.lapsToWin), lapsTotal: this.lapsToWin,
      rivalsTotal: this.karts.length, tutorial: this.tutorial?.state || null,
      rank, speed: Math.round(Math.abs(this.speed) * 3.6), time: this.time,
      loaded: this.karts.filter(kart => kart.loaded).length, ready: this.assetsSettled && !this.skinLoading,
      flash: this.time < this.flashUntil ? this.flash : "", finish: this.finish,
      flashKey, flashDuration: this.noticePresentation.duration, flashRemaining: Math.max(0, this.flashUntil - this.time),
      crateHint: this.items.targetHint,
      onFoot: this.onFoot.active, footReady: this.onFoot.ready, kartDistance: this.onFoot.active ? Math.ceil(this.onFoot.distance) : 0, canEnterKart: this.onFoot.active && this.onFoot.distance <= 3.8 && this.jumpY < .05,
      weapon: this.onFoot.active ? this.onFoot.weapon : this.items.inventory.weapon, weapons: this.onFoot.active ? this.onFoot.arsenal : this.items.inventory.arsenal, boostRemaining: this.items.inventory.boostRemaining,
      stunRemaining: this.collisions.remaining, stunDuration: this.collisions.duration, protectionRemaining: this.protection.remaining(this.time),
      muted: this.muted, cameraMode: this.onFoot.active ? `foot-${this.onFoot.view}` : this.cameraRig.mode, slowRemaining: this.curse.remaining, policeHealth: this.police.active ? this.police.state.health : 0,
      policeVariant: this.difficulty.policeVariant,
      policeNotice: this.time < this.policeNoticeUntil ? this.policeNotice : null,
      fbiHealth: this.fbi.active ? this.fbi.state.health : 0,
      werewolfHealth: this.werewolf?.active ? this.werewolf.state.health : 0, werewolfPhase: this.werewolf?.state.phase ?? "idle",
      reinforcement: this.reinforcements.status,
      vendeajoHealth: this.vendeajo?.state.phase === "active" ? this.vendeajo.state.health : 0,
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
    this.tutorialDirector?.sync();
    if (this.mode === "countdown") this.updateCountdown(Math.min(elapsed, 1));
    else if (this.mode === "race" && !this.tutorial?.held) {
      this.goRemaining = Math.max(0, this.goRemaining - elapsed);
      this.time += dt; this.items.tick(dt); this.coins.update(dt); this.trampolines.update(dt);
      this.vendeajo?.update(dt * signatureMotion(this.vendeajo.actor, this.time), this.player.root.position, {active:true,muted:this.muted,volume:this.volume/100});
      this.agitators?.update(dt, this.player.root.position);
      this.updatePlayer(dt);
      this.tutorialDirector?.observe(dt, elapsed);
      if (this.mode === "race") this.footMission.update(dt);
      if (this.mode === "race") { this.updateRivals(dt); this.updatePedestrians(dt); this.updatePursuits(dt); if(this.mode === "race")this.updateItems(dt); }
      for (const kart of this.karts) updateActorAnimation(kart, dt * signatureMotion(kart, this.time), this.player.root.position, kart === this.player);
      for (const ped of this.pedestrians) if (!ped.gone && !((isSpecialEnemy(ped.kind) || ped.kind === "zombie") && ped.mode === "cast")) updateActorAnimation(ped, dt * signatureMotion(ped, this.time), this.player.root.position, ped.mode === "fall" || ped.mode === "cast");
    }
    // The sign and its relay follow wall time, like the CSS light, even at low FPS.
    const shopBeaconPulse = this.shopDiscovery.update(elapsed, { circuit: this.circuit, mode: this.mode,
      x: this.player.root.position.x, z: this.player.root.position.z, lap: this.lap,
      visits: this.shopVisits, entrance: this.shopEntrance(), tutorial: this.tutorial });
    if (shopBeaconPulse && !this.muted) this.audio?.play("shopBeacon", .8);
    if (this.mode === "countdown") this.updateVehiclePerks(dt);
    if (this.mode !== "menu" && this.mode !== "shop") {
      this.city.update(dt, this.player.root.position);
      this.track.update(this.time + (3 - this.countdownRemaining), this.mode === "race", this.player.root.position, this.countdownRemaining > 0 ? Math.max(0, Math.ceil(this.countdownRemaining - 1e-8)) : null, this.circuit === "underwater" ? { speed: this.speed, heading: this.heading, onFoot: this.onFoot.active } : undefined);
      this.schoolAtmosphere?.update(this.mode === "pause" ? 0 : dt, this.player.root.position);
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
    this.progression.finish(false);
    this.disposed = true; cancelAnimationFrame(this.frame);
    window.removeEventListener("keydown", this.onKeyDown); window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("neonkart-pause", this.onNativePause);
    window.removeEventListener("blur", this.onBlur); window.removeEventListener("focus", this.onFocus);
    document.removeEventListener("visibilitychange", this.onVisibility);
    for (const kart of this.karts.slice(1)) { kart.stunEffect.dispose(); kart.warning.geometry.dispose(); kart.warning.material.dispose(); }
    for (const batch of this.sceneryChunks) batch.dispose();
    this.schoolAtmosphere?.dispose(); this.tutorialDirector?.dispose(); this.onFoot.dispose(); this.footMission.dispose();
    this.damageOverlay.remove(); this.greenSplatter.dispose(); this.snowGlass.dispose(); this.vendeajo?.dispose(); this.agitators?.dispose(); this.witchSpells.dispose(); this.police.dispose(); this.reinforcements.dispose(); this.fbi.dispose(); this.werewolf?.dispose(); this.shark?.dispose(); this.mines.dispose(); this.hazards?.dispose(); this.birds?.dispose(); this.specialAttacks?.dispose();
    this.countdownTrack.stop(); this.snowBombs.dispose(); this.fireBombs.dispose(); this.thrownStones.dispose(); this.stunEffect.dispose(); this.driverCamera.dispose(); this.signature.dispose(); this.vehiclePerks.dispose(); this.items.dispose(); this.coins.dispose(); this.trampolines.dispose(); this.cameraRig.dispose(); this.cockpit.dispose(); this.architecture.dispose(); this.city.dispose(); this.track.dispose();
    this.shieldVisual.dispose();
    this.underglow.geometry.dispose(); this.underglow.material.dispose(); this.underglow.removeFromParent();
    const geometries = new Set(), materials = new Set(), textures = new Set();
    const roots = [this.police.root, this.fbi.root, ...(this.werewolf ? [this.werewolf.root] : []), ...this.karts.map(k => k.root), ...this.pedestrians.flatMap(p => [p.holder, ...Object.values(p.visuals).map(v => v.holder)])];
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
