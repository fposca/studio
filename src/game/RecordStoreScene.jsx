import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { createRecordStoreCharacter } from "./recordStoreCharacter.js";
import { createStoreInvasionVision } from "./storeInvasionVision.js";
import { disposeObjects } from "./disposeGameObjects.js";
import { createGameParticles } from "./gameParticles.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildRecordStore } from "./recordStoreScenery.js";
import { createAlteredRecordStore, ALTERED_STORE_GHOST_SPOT } from "./recordStoreAlteredScene.js";
import { COIN_TABLE_POSITION, JUKEBOX_POSITION } from "./recordStoreJukeboxScenery.js";
import { STORE_LAYOUT, STORE_ALBUM_POSITIONS, STORE_OBSTACLES } from "./recordStoreLayout.js";
import { createRecordStoreVideoProjection } from "./recordStoreVideoProjection.js";
import { createRecordStoreNpcActors } from "./recordStoreNpcActors.js";
import { npcBlocksMovement } from "./recordStoreNpcCollision.js";
import { STORE_NPCS } from "./recordStoreDialogue.js";
import { buildRecordingStudio } from "./recordingStudioScenery.js";
import { createStudioSignalEffects } from "./studioSignalEffects.js";
import { applyStudioAssetTransform, loadStudioAssets } from "./studioAssets.js";
import { STUDIO_LAYOUT } from "./studioLayout.js";
import { ROCK_CLUB_LAYOUT, rockClubFloorHeight } from "./rockClubLayout.js";
import { buildRockClub } from "./rockClubScenery.js";
import { applyRockClubPropTransform, loadRockClubAssets } from "./rockClubAssets.js";
import { createRockClubActors } from "./rockClubActors.js";
import { ROCK_CLUB_STAGE_MARKS } from "./rockClubBand.js";
import { createConcertCamera } from "./rockClubConcertCamera.js";
import { createRockClubConcertProps, findConcertBone } from "./rockClubConcertProps.js";
import { createRockClubConcertPoseController } from "./rockClubConcertPoseController.js";
import { sampleConcertMotion } from "./rockClubConcertMotion.js";
import { ARCADE_LAYOUT } from "./arcadeLayout.js";
import { buildArcade } from "./arcadeScenery.js";
import { createArcadeActors } from "./arcadeActors.js";
import { buildFrequency09Realm, FREQUENCY09_LAYOUT } from "./frequency09Realm.js";
import { createFrequency09Entrance } from "./frequency09Entrance.js";
import { ROOFTOP_LAYOUT } from "./rooftopLayout.js";
import { buildRooftop } from "./rooftopScenery.js";
import { LOST_SHIP_LAYOUT } from "./lostShipLayout.js";
import { buildLostShip } from "./lostShipScenery.js";
import { PARTHENON_LAYOUT } from "./parthenonLayout.js";
import { buildParthenon } from "./parthenonScenery.js";
import { buildMatrixWorld } from "./matrixScenery.js";
import { MATRIX_LAYOUT } from "./matrixLayout.js";
import { buildUnderworld } from "./underworldScenery.js";
import { UNDERWORLD_LAYOUT } from "./underworldLayout.js";
import { buildCathedral } from "./cathedralScenery.js";
import { initialCathedralTier, createAdaptiveGraphicsQuality, graphicsPixelRatio } from "./cathedralQuality.js";
import { CATHEDRAL_LAYOUT, clearCathedralBlockedSpawn } from "./cathedralLayout.js";
import { buildThrone } from "./throneScenery.js";
import { THRONE_LAYOUT, safeThroneSpawn } from "./throneLayout.js";
import { BUENOS_AIRES_LAYOUT, safeBuenosAiresSpawn } from "./buenosAiresLayout.js";
import { buildBuenosAires } from "./buenosAiresScenery.js";
import { createBuenosAiresReflectionMap } from "./buenosAiresReflections.js";
import { canClearMatrixPlatform, matrixPlatformHeight } from "./matrixPlatforms.js";
import { createNeonOrbAbility } from "./neonOrbAbility.js";
import { createStoreInvasionScene } from "./storeInvasionScene.js";
import { INVASION_NPC_PLACEMENTS } from "./recordStoreInvadedLayout.js";
import { createChapter16Cinematics } from "./chapter16Cinematics.js";
import { createEpilogueLighting } from "./chapter16EpilogueLighting.js";
import { createEpiloguePortal } from "./chapter16EpiloguePortal.js";
import { createFirstPersonMotion } from "./firstPersonMotion.js";

const IDLE_URL = new URL("../assets/neonboy-animaciones/neon-inactivo-hd.store.glb", import.meta.url).href;
const WALK_URL = new URL("../assets/neonboy-animaciones/neonboy-new-walk.anim.glb", import.meta.url).href;
const RUN_URL = new URL("../assets/neonboy-animaciones/neonboy-running.anim.glb", import.meta.url).href;
const JUMP_URL = new URL("../assets/neonboy-animaciones/neonboy-new-jump.anim.glb", import.meta.url).href;
const POWER_URL = new URL("../assets/neonboy-animaciones/neonboy-power.anim.glb", import.meta.url).href;
const STEP_URLS = [
  new URL("../assets/neonboy-animaciones/step-1.mp3", import.meta.url).href,
  new URL("../assets/neonboy-animaciones/step-2.mp3", import.meta.url).href
];

const COIN_URL = new URL("../assets/neonboy-animaciones/moneda.optimized.glb", import.meta.url).href;
function inPlaceClip(source, name) {
  if (!source) return null;
  const clip = source.clone();
  clip.name = name;
  const first = Math.min(...clip.tracks.map((track) => track.times[0]));
  for (const track of clip.tracks) {
    track.shift(-first);
    if (/Hips\.position$/.test(track.name)) {
      const y = track.values[1];
      for (let i = 0; i < track.values.length; i += 3) {
        track.values[i] = 0;
        if (name === "jump") track.values[i + 1] = y;
        track.values[i + 2] = 0;
      }
    }
  }
  clip.resetDuration();
  return clip;
}

import { createBuenosAiresEscape } from "./buenosAiresEscapeScene.js";
import { createChapter15Variant } from "./chapter15Variant.js";
import { CHAPTER16_LAYOUT, canMoveChapter16Ground } from "./chapter16Layout.js";
import { buildChapter16 } from "./chapter16Scene.js";

const EPILOGUE_NPCS = [
  ...STORE_NPCS.filter(npc => npc.id === "tito" || npc.id === "roxy"),
  { id: "hugo", name: "Hugo Mendez", role: "Productor", x: 7.6, z: 9.7, yaw: -Math.PI / 2, reach: 2.7, model: new URL("../assets/neonboy-animaciones/estudio-musica/hugo-parado.glb", import.meta.url).href },
  { id: "desconectada", name: "La Desconectada", role: "Viajera", x: 6.4, z: -10.6, yaw: Math.PI / 2, reach: 2.7, model: new URL("../assets/neonboy-animaciones/desconectada-respira.near.glb", import.meta.url).href },
];

export default function RecordStoreScene({ scenario = "store", epilogueFinale = false, chapter15 = false, chapter15Progress = null, onChapter15Vision, onChapter15RuloEscaped, onChapter15RuloMoment, chapter15RuloCue = "idle", chapter15Cinematic = false, chapter15DiaryFocus = null, chapter16Progress = null, chapter16Presentation = null, chapter16AudioPaused = true, onChapter16Event, albums, onSelect, onNearby, onOpenJukebox, onTakeCoins, onNpcInteract, onHugoInteract, onExamine, onViewChange, onJumpChange, onSceneReady, storeAltered = false, storeClueUnlocked = false, storeGhostPending = false, storeEventRef, storeInvaded = false, storeInvasionProgress = null, storeInvasionCrateHeld = false, onStoreInvasionEvent, onStoreInvasionCrateToggle, onUnderworldEvent, underworldProgress, cathedralProgress, cathedralCue, onCathedralEvent, onCathedralFeedback, cathedralPresentationPaused = false, cathedralSequenceSkip = 0, throneProgress, onThroneEvent, cityProgress, onCityEvent, cityFlightApiRef, onCityFlightState, cityDialogueSpeaker = null, cityFeedback = null, playerFallen = false, credits = 0, activeNpc = null, roxyPlaying = false, dancingSkeleton = null, interactionLocked = false, projectionPaused = false, paused = false, firstPerson = false, outsideVideo = null, playbackApiRef, playerSnapshotRef, studioTransformsRef, studioAssetApiRef, studioAnomalyRef, studioChapterSeen = false, clubTransformsRef, clubAssetApiRef, arcadeTransformsRef, arcadeAssetApiRef, arcadeAltered = false, onArcadeEvent, rooftopTransformsRef, rooftopAssetApiRef, lostShipTransformsRef, lostShipAssetApiRef, lostShipProgress = null, lostShipEffectRef, orbApiRef, onOrbHit, onOrbStatus, orbStatus, parthenonProgress, onParthenonEvent, onParthenonOrbHit, onParthenonBossStatus, parthenonBossApiRef, parthenonTransformsRef, onCombatDamage, matrixProgress, onMatrixEvent, onMatrixStatus, onMatrixBossScreen, matrixTransformsRef, matrixAssetApiRef, rooftopPhase = "idle", rooftopPhaseAge = 0, rooftopProgress = null, frequencyPhase = "idle", onConcertStart, concertReady = false, concertActive = false, concertEffectRef, concertTransformsRef, concertMotionRef, concertPoseRef, motionPlaybackOffsetsRef, motionRecordingId = null, concertCameraMode = "auto", concertEditor = null, onPoseGizmoChange }) {
  const isStudio = scenario === "studio" || scenario === "chapter15-studio";
  const isClub = scenario === "rock-club";
  const isArcade = scenario === "arcade";
  const isRealm = scenario === "frequency-09";
  const isRooftop = scenario === "rooftop";
  const isShip = scenario === "lost-ship";
  const isParthenon = scenario === "parthenon";
  const isMatrix = scenario === "matrix";
  const isUnderworld = scenario === "underworld";
  const isCathedral = scenario === "cathedral";
  const isThrone = scenario === "abyss-throne";
  const isBuenosAires = scenario === "buenos-aires-2049";
  const isChapter16 = scenario === "chapter16-heart";
  const isEpilogue = scenario === "epilogue-store";
  const sceneNpcs = isEpilogue ? EPILOGUE_NPCS : STORE_NPCS;
  const isStoreInvasion = scenario === "store" && storeInvaded;
  const isOrbScene = isShip || isParthenon || isMatrix || isUnderworld || isCathedral || isThrone || isBuenosAires || isChapter16 || isStoreInvasion;
  const isInterior = isStudio || isClub || isArcade || isRealm || isRooftop || isShip || isParthenon || isMatrix || isUnderworld || isCathedral || isThrone || isBuenosAires || isChapter16;
  const canvasRef = useRef(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [sceneLoadError, setSceneLoadError] = useState(false);
  const [rendererVersion, setRendererVersion] = useState(0);
  const callbacks = useRef({ epilogueFinale, onSelect, onNearby, onOpenJukebox, onTakeCoins, onNpcInteract, onHugoInteract, onExamine, onViewChange, onJumpChange, credits, activeNpc, roxyPlaying, dancingSkeleton, interactionLocked, projectionPaused, paused, outsideVideo, arcadeAltered, storeClueUnlocked, onArcadeEvent, frequencyPhase, onConcertStart, concertReady, concertActive, concertEffectRef, concertCameraMode, concertEditor, motionRecordingId, onPoseGizmoChange });
  const actions = useRef({});
  const keys = useRef(new Set());
  callbacks.current = { epilogueFinale, chapter16Presentation, chapter16AudioPaused, chapter16Progress, onChapter16Event, chapter15Progress, onChapter15Vision, onChapter15RuloEscaped, onChapter15RuloMoment, chapter15RuloCue, chapter15Cinematic, chapter15DiaryFocus, storeInvasionProgress, storeInvasionCrateHeld, onStoreInvasionEvent, onStoreInvasionCrateToggle, onUnderworldEvent, underworldProgress, cathedralProgress, cathedralCue, onCathedralEvent, onCathedralFeedback, cathedralPresentationPaused, cathedralSequenceSkip, throneProgress, onThroneEvent, cityProgress, onCityEvent, onCityFlightState, cityDialogueSpeaker, cityFeedback, playerFallen, rooftopPhase, rooftopPhaseAge, rooftopProgress, lostShipProgress, onOrbHit, onOrbStatus, parthenonProgress, onParthenonEvent, onParthenonOrbHit, onParthenonBossStatus, onCombatDamage, matrixProgress, onMatrixEvent, onMatrixStatus, onMatrixBossScreen, studioChapterSeen, onSelect, onNearby, onOpenJukebox, onTakeCoins, onNpcInteract, onHugoInteract, onExamine, onViewChange, onJumpChange, credits, activeNpc, roxyPlaying, dancingSkeleton, interactionLocked, projectionPaused, paused, outsideVideo, arcadeAltered, storeClueUnlocked, onArcadeEvent, frequencyPhase, onConcertStart, concertReady, concertActive, concertEffectRef, concertCameraMode, concertEditor, motionRecordingId, onPoseGizmoChange };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    setSceneReady(false); setSceneLoadError(false);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
    catch { setSceneReady(true); setWebglError(true); return undefined; }
    setWebglError(false);
    const onContextLost = (event) => { event.preventDefault(); setWebglError(true); };
    const onContextRestored = () => {
      renderer.resetState();
      renderer.shadowMap.needsUpdate = true;
      setWebglError(false);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isUnderworld || isCathedral || isThrone || isBuenosAires || isChapter16 ? 1 : 1.25));
    renderer.shadowMap.enabled = !(isUnderworld || isCathedral);
    renderer.shadowMap.type = chapter15 || isParthenon || isMatrix || isThrone || isBuenosAires || isChapter16 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    const scene = new THREE.Scene();
    const alteredLighting = !isInterior && storeAltered;
    scene.background = new THREE.Color(isParthenon ? 0x180d19 : isShip ? 0x070c17 : isRooftop ? 0x0d1422 : isClub ? 0x0e0b12 : isArcade ? 0x130d1a : isStudio ? 0x15121b : alteredLighting ? 0x21090f : 0x120d18);
    scene.fog = new THREE.Fog(isParthenon ? 0x351c2a : isShip ? 0x14203a : isRooftop ? 0x1a2432 : isClub ? 0x211319 : isArcade ? 0x241829 : isStudio ? 0x17111e : alteredLighting ? 0x36121a : 0x211824, isRooftop ? 42 : isParthenon ? 14 : isShip ? 12 : isClub ? 18 : 20, isRooftop ? 155 : isParthenon ? 64 : isShip ? 46 : 48);
    scene.add(new THREE.HemisphereLight(alteredLighting ? 0xee7971 : isParthenon ? 0xb889a0 : isShip ? 0x7ba5ce : isRooftop ? 0x9fb5d6 : isParthenon ? 0x9bb7de : 0xd7cfe3, alteredLighting ? 0x3d1018 : isParthenon ? 0x24202c : 0x554234,
      isMatrix ? .35 : isParthenon ? .48 : isShip ? .54 : isRooftop ? 0.58 : isClub ? 0.95 : isArcade || isRealm ? 0.34 : isStudio ? 0.88 : alteredLighting ? 0.66 : 1.04));
    if (isStoreInvasion) {
      scene.background.setHex(0x110c18);
      scene.fog.color.setHex(0x251521);
      const ambient = scene.children.find(object => object.isHemisphereLight);
      ambient.color.setHex(0xaaa0bc); ambient.groundColor.setHex(0x241321); ambient.intensity = .48;
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = isBuenosAires ? null : new RoomEnvironment();
    const cityReflection = isBuenosAires ? createBuenosAiresReflectionMap() : null;
    const environment = cityReflection ? pmrem.fromEquirectangular(cityReflection) : pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = isParthenon ? .16 : isRooftop ? 0.2 : isArcade ? 0.18 : alteredLighting ? 0.16 : 0.3;
    room?.dispose(); cityReflection?.dispose(); pmrem.dispose();
    const shop = isInterior ? null : buildRecordStore(scene, albums, STORE_ALBUM_POSITIONS, STORE_OBSTACLES);
    const epilogueLighting = isEpilogue && shop ? createEpilogueLighting(scene, shop) : null;
    const alteredStore = shop && storeAltered ? createAlteredRecordStore(shop, { invaded: isStoreInvasion }) : null;
    const invasion = isStoreInvasion && shop ? createStoreInvasionScene(shop, { onEvent: (event,value) => callbacks.current.onStoreInvasionEvent?.(event,value), onDamage: (amount) => callbacks.current.onCombatDamage?.(amount) }) : null;
    if (alteredStore) { shop.keyLight.intensity = 0.9; shop.keyLight.color.setHex(0xff5c50); }
    const epiloguePortal = isEpilogue ? createEpiloguePortal(scene, {
      mobile: matchMedia("(pointer:coarse)").matches,
      reducedMotion: matchMedia("(prefers-reduced-motion:reduce)").matches,
      initialProgress: callbacks.current.chapter16Progress || {},
    }) : null;
    const studio = isStudio ? buildRecordingStudio(scene) : null;
    const studioSignalEffects = studio && !chapter15 ? createStudioSignalEffects(scene, studio) : null;
    const club = isClub ? buildRockClub(scene) : null;
    const arcade = isArcade ? buildArcade(scene, callbacks.current.arcadeAltered) : null;
    const realm = isRealm ? buildFrequency09Realm(scene) : null;
    const rooftop = isRooftop ? buildRooftop(scene) : null;
    const ship = isShip ? buildLostShip(scene, { onCombatDamage: () => callbacks.current.onCombatDamage?.() }) : null;
    const temple = isParthenon ? buildParthenon(scene, { onEvent: (event) => callbacks.current.onParthenonEvent?.(event), onDamage: (amount) => callbacks.current.onCombatDamage?.(amount), onStatus: (status) => callbacks.current.onParthenonBossStatus?.(status) }) : null;
    const matrix = isMatrix ? buildMatrixWorld(scene, { onEvent: (event, value) => callbacks.current.onMatrixEvent?.(event, value), onDamage: (amount) => callbacks.current.onCombatDamage?.(amount), onStatus: (status) => callbacks.current.onMatrixStatus?.(status) }) : null;
    const underworld = isUnderworld ? buildUnderworld(scene, { onEvent: (event, value) => callbacks.current.onUnderworldEvent?.(event, value), onDamage: (amount) => callbacks.current.onCombatDamage?.(amount) }) : null;
    const cathedralGraphics = isCathedral ? createAdaptiveGraphicsQuality(initialCathedralTier()) : null;
    const chapter16Graphics = isChapter16 ? createAdaptiveGraphicsQuality(initialCathedralTier()) : null;
    const chapter16Camera = isChapter16 ? createChapter16Cinematics() : null;
    let chapter16WasShot = false, chapter16Returning = false;
    const chapter15Graphics = chapter15 ? createAdaptiveGraphicsQuality(initialCathedralTier()) : null;
    const cityGraphics = isBuenosAires ? createAdaptiveGraphicsQuality(initialCathedralTier()) : null;
    let cityTier = cityGraphics?.tier;
    const cathedral = isCathedral ? buildCathedral(scene, {
      initialProgress: callbacks.current.cathedralProgress, tier: cathedralGraphics.tier,
      onFeedback: event => callbacks.current.onCathedralFeedback?.(event),
    }) : null;
    const throne = isThrone ? buildThrone(scene, {
      initialProgress: callbacks.current.throneProgress,
      onEvent: (event, value) => callbacks.current.onThroneEvent?.(event, value),
      onDamage: (amount) => callbacks.current.onCombatDamage?.(amount),
    }) : null;
    const city = isBuenosAires ? buildBuenosAires(scene, { tier: cityGraphics.tier, onEvent: (event) => callbacks.current.onCityEvent?.(event), onDamage: amount => callbacks.current.onCombatDamage?.(amount) }) : null;
    if (city) { renderer.toneMappingExposure = 1.16; renderer.shadowMap.enabled = cityTier !== "low"; }
    if (matrix) for (const [id, transform] of Object.entries(matrixTransformsRef?.current || {})) matrix.applyTransform(id, transform);
    if (matrix && matrixAssetApiRef) matrixAssetApiRef.current = { apply: matrix.applyTransform, teleport: (x, z) => { player.x=x; player.z=z; player.y=0; player.velocityY=0; player.grounded=true; keys.current.clear(); } };
    if (temple) for (const [id, transform] of Object.entries(parthenonTransformsRef?.current || {})) temple.applyTransform(id, transform);
    if (ship) for (const [id, transform] of Object.entries(lostShipTransformsRef?.current || {})) ship.applyTransform(id, transform);
    if (ship && lostShipAssetApiRef) lostShipAssetApiRef.current = { apply: ship.applyTransform };
    if (rooftop) for (const [id, transform] of Object.entries(rooftopTransformsRef?.current || {})) rooftop.applyTransform(id, transform);
    const frequencyEntrance = arcade ? createFrequency09Entrance(arcade.slots.get("frequency09Cabinet")) : null;
    if (arcade) for (const [id, transform] of Object.entries(arcadeTransformsRef?.current || {})) arcade.applyTransform(id, transform);
    if (arcade && arcadeAssetApiRef) arcadeAssetApiRef.current = { apply: (id, transform) => arcade.applyTransform(id, transform) };
    if (club) for (const [id, transform] of Object.entries(clubTransformsRef?.current || {}))
      applyRockClubPropTransform(club, id, transform);
    if (studio && studioAssetApiRef) studioAssetApiRef.current = { apply: (id, transform) => applyStudioAssetTransform(studio, id, transform) };
    const coinParticles = isInterior ? null : createGameParticles(scene);
    const videoProjection = isInterior ? null : createRecordStoreVideoProjection(canvas.parentElement, shop.jukebox, shop.standbyLabel);
    if (playbackApiRef && videoProjection) playbackApiRef.current = { getSnapshot: videoProjection.getSnapshot };
    const storeFills = storeAltered
      ? [[0, -9, 0xff3748], [-7, -1, 0xff654e], [7, 4, 0xf52d4b], [0, 11, 0xff6b57]]
      : [[0, -9, 0xffe2b9], [-7, -1, 0xcba9e1], [7, 4, 0xffcd9b], [0, 11, 0xffddb1]];
    for (const [x, z, color] of (isInterior ? [] : storeFills)) {
      const light = new THREE.PointLight(color, storeAltered ? 27 : 24, 15, 2);
      light.position.set(x, 4.3, z);
      scene.add(light);
    }
    const camera = new THREE.PerspectiveCamera(63, 1, 0.05, isUnderworld || isThrone || isBuenosAires ? 230 : isRooftop ? 180 : isParthenon ? 120 : 75);
    const layout = isStudio ? STUDIO_LAYOUT : isClub ? ROCK_CLUB_LAYOUT : isArcade ? ARCADE_LAYOUT : isRealm ? FREQUENCY09_LAYOUT : isRooftop ? ROOFTOP_LAYOUT : isShip ? LOST_SHIP_LAYOUT : isParthenon ? PARTHENON_LAYOUT : isMatrix ? MATRIX_LAYOUT : isUnderworld ? UNDERWORLD_LAYOUT : isCathedral ? CATHEDRAL_LAYOUT : isThrone ? THRONE_LAYOUT : isBuenosAires ? BUENOS_AIRES_LAYOUT : isChapter16 ? CHAPTER16_LAYOUT : STORE_LAYOUT;
    const snapshot = playerSnapshotRef?.current;
    const player = { x: snapshot?.x ?? 0, y: 0, z: snapshot?.z ?? layout.spawnZ, yaw: snapshot?.yaw ?? Math.PI, health: 100, grounded: true, speed: 0,
      running: false, attack: null, stun: 0, equipped: "unarmed", combat: 0, velocityY: 0, landing: 0, jumpAge: 0, raiseArmsOnJump: false };
    if (isCathedral) Object.assign(player, clearCathedralBlockedSpawn(player, callbacks.current.cathedralProgress));
    if (isThrone) Object.assign(player, safeThroneSpawn(player, callbacks.current.throneProgress));
    if (isBuenosAires) Object.assign(player, safeBuenosAiresSpawn(player, callbacks.current.cityProgress?.coreComplete));
    const playerLight = new THREE.PointLight(alteredLighting ? 0xff786b : isParthenon ? 0x9db3e0 : isShip ? 0x7db4e8 : isRooftop ? 0xb0c6da : 0xd7bbff, alteredLighting ? 7.5 : isParthenon ? 4.3 : isShip ? 2.5 : isRooftop ? 3 : 11, 5, 2);
    scene.add(playerLight);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stepSounds = STEP_URLS.map((url) => {
      const audio = new Audio(url);
      audio.preload = "auto";
      audio.volume = 0.36;
      return audio;
    });
    let stepTravel = 0.35, nextStep = 0;
    const view = { yaw: snapshot?.viewYaw ?? 0, pitch: isArcade || isRealm ? 0.18 : 0.34, firstPitch: 0, firstPerson: false, distance: 4.5, bobPhase: 0, bobWeight: 0, eyeY: player.y + 1.68 };
    const firstPersonMotion = createFirstPersonMotion(view.yaw, view.firstPitch);
    camera.position.set(player.x + Math.sin(view.yaw) * view.distance, 2.7, Math.min(player.z + 4, isInterior ? layout.cameraFrontZ : 15.1));
    camera.lookAt(player.x, player.y + 1.2, player.z);
    const invasionVision = isStoreInvasion ? createStoreInvasionVision(scene, shop.root) : null;
    let character = null, idleAsset = null, walkAsset = null, jumpAsset = null, alive = true, frame = 0, last = 0, elapsed = 0;
    let lastCityFeedback = null;
    let lastDiaryFocus = null, diaryFocusAge = 3.2;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const chapter16World = isChapter16 ? buildChapter16(scene, loader, () => callbacks.current.chapter16Progress,
      event => callbacks.current.onChapter16Event?.(event), amount => callbacks.current.onCombatDamage?.(amount), disposeObjects) : null;
    const orb = isOrbScene ? createNeonOrbAbility(scene, {
      getTargets: () => ship ? ship.trial.getTargets(callbacks.current.lostShipProgress) : temple ? temple.getTargets(callbacks.current.parthenonProgress) : matrix ? matrix.getTargets(callbacks.current.matrixProgress) : underworld ? underworld.getTargets(callbacks.current.underworldProgress) : cathedral ? cathedral.getTargets() : throne ? throne.getTargets(callbacks.current.throneProgress) : city ? city.getTargets(callbacks.current.cityProgress) : chapter16World ? chapter16World.getTargets(callbacks.current.chapter16Progress) : invasion.getTargets(callbacks.current.storeInvasionProgress),
      getColliders: () => ship ? ship.colliders : temple ? temple.colliders : matrix ? matrix.colliders : underworld ? underworld.colliders : cathedral ? cathedral.colliders : throne ? throne.colliders : city ? city.colliders : chapter16World ? chapter16World.colliders : invasion.colliders,
      getMaxRange: () => chapter16World ? 34 : city ? 27 : invasion ? 33 : temple?.getBossStatus().phase === "active" ? 40 : undefined,
      onHit: (target) => {
        if (ship) { ship.trial.registerImpact(target); callbacks.current.onOrbHit?.(target); }
        else if (temple) { temple.registerImpact(target); callbacks.current.onParthenonOrbHit?.(target); }
        else if (matrix) matrix.registerImpact(target);
        else if (underworld) underworld.registerImpact(target);
        else if (cathedral) cathedral.registerImpact(target);
        else if (throne) throne.registerImpact(target, callbacks.current.throneProgress);
        else if (city) return city.registerImpact(target, callbacks.current.cityProgress);
        else if (chapter16World) chapter16World.registerImpact(target, callbacks.current.chapter16Progress);
        else return invasion.registerImpact(target);
        return target.reflect ? { reflect: true } : null;
      },
      onStatus: (status) => callbacks.current.onOrbStatus?.(status),
    }) : null;
    const flight = city ? createBuenosAiresEscape({ city, camera, player, getCharacter: () => character,
      getProgress: () => callbacks.current.cityProgress, onEvent: event => callbacks.current.onCityEvent?.(event),
      onState: snapshot => callbacks.current.onCityFlightState?.(snapshot), reducedMotion }) : null;
    if (cityFlightApiRef) cityFlightApiRef.current = flight;
    const firstPersonEye = new THREE.Vector3();
    const getFirstPersonEye = () => {
      const sway = Math.sin(view.bobPhase) * 0.012 * view.bobWeight;
      const rise = Math.cos(view.bobPhase * 2) * 0.018 * view.bobWeight;
      return firstPersonEye.set(player.x + Math.cos(view.yaw) * sway, view.eyeY + rise,
        player.z - Math.sin(view.yaw) * sway);
    };
    const heldWalkingYaw = () => {
      const held = keys.current;
      const forward = Number(held.has("KeyW") || held.has("ArrowUp")) - Number(held.has("KeyS") || held.has("ArrowDown"));
      const right = Number(held.has("KeyD") || held.has("ArrowRight")) - Number(held.has("KeyA") || held.has("ArrowLeft"));
      if (!forward && !right) return null;
      return Math.atan2(right * Math.cos(view.yaw) - forward * Math.sin(view.yaw),
        -right * Math.sin(view.yaw) - forward * Math.cos(view.yaw));
    };
    const fireOrb = (pointerEvent = null) => {
      if (flight?.active) return !callbacks.current.paused && flight.pulse();
      if (!orb || !callbacks.current.lostShipProgress?.orbUnlocked || callbacks.current.interactionLocked || callbacks.current.paused || temple?.locksPlayer() || underworld?.transporting) return false;
      let aimedTarget = null;
      if (throne && pointerEvent && !view.firstPerson && document.pointerLockElement !== canvas) {
        const rect = canvas.getBoundingClientRect();
        pointer.set(((pointerEvent.clientX - rect.left) / rect.width) * 2 - 1,
          -((pointerEvent.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(pointer, camera);
        let nearest = Infinity;
        for (const target of throne.getTargets(callbacks.current.throneProgress)) {
          if (target.kind !== "throne-conductor" && target.kind !== "throne-reflector") continue;
          aimSphere.set(target.position, target.radius);
          if (!raycaster.ray.intersectSphere(aimSphere, aimPoint)) continue;
          const distance = raycaster.ray.origin.distanceTo(aimPoint);
          if (distance < nearest) { nearest = distance; aimedTarget = target.position; }
        }
      }
      if (chapter16World && !view.firstPerson) {
        const forwardYaw = heldWalkingYaw() ?? player.yaw;
        const target = chapter16World.getTargets(callbacks.current.chapter16Progress).find(entry => entry.id === "ch16-rulo");
        if (target) {
          const dx = target.position.x - player.x, dz = target.position.z - player.z;
          const delta = Math.atan2(Math.sin(Math.atan2(dx, dz) - forwardYaw), Math.cos(Math.atan2(dx, dz) - forwardYaw));
          if (Math.hypot(dx, dz) < 18 && Math.abs(delta) < .95) aimedTarget = target.position;
        }
      }
      let launchYaw = view.firstPerson ? Math.PI + view.yaw : heldWalkingYaw() ?? player.yaw;
      let pitch = view.firstPerson ? view.firstPitch : 0;
      if (aimedTarget) {
        const dx = aimedTarget.x - player.x, dz = aimedTarget.z - player.z;
        launchYaw = Math.atan2(dx, dz);
        pitch = -Math.atan2(aimedTarget.y - player.y - 1.27, Math.hypot(dx, dz));
      }
      if (!orb.fire(player, launchYaw, pitch, view.firstPerson ? getFirstPersonEye() : null)) return false;
      player.yaw = launchYaw;
      character?.playPower();
      return true;
    };
    if (temple && parthenonBossApiRef) parthenonBossApiRef.current = {
      start: () => temple.startBoss(callbacks.current.parthenonProgress),
      retry: () => { player.x = 0; player.z = -28; player.yaw = Math.PI; keys.current.clear(); temple.resetBoss("active"); },
      reset: () => { player.x = 0; player.z = -28; keys.current.clear(); temple.resetBoss("idle"); },
      apply: temple.applyTransform,
    };
    if (orbApiRef && orb) orbApiRef.current = {
      fire: fireOrb,
      recall: () => orb.recall(),
    };
    let dragging = null, nearKey = null, nearInteraction = null;
    let readyForArrival = false, realmArrivalAge = 0, arrivalCameraFinished = false, chapter16IntroAge = 0;
    const arrivalCamera = new THREE.Vector3(), arrivalLook = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const aimSphere = new THREE.Sphere();
    const aimPoint = new THREE.Vector3();
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width)), height = Math.max(1, Math.round(rect.height));
      if (cathedral) renderer.setPixelRatio(cathedral.quality.pixelRatio(width, height, devicePixelRatio || 1));
      if (cityGraphics) renderer.setPixelRatio(Math.min(1, graphicsPixelRatio(width, height, devicePixelRatio || 1, cityGraphics.tier)));
      if (chapter16Graphics) renderer.setPixelRatio(Math.min(1, graphicsPixelRatio(width, height, devicePixelRatio || 1, chapter16Graphics.tier)));
      if (chapter15Graphics) renderer.setPixelRatio(Math.min(1.25, graphicsPixelRatio(width, height, devicePixelRatio || 1, chapter15Graphics.tier)));
      renderer.setSize(width, height, false);
      videoProjection?.resize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const chapter15Variant = chapter15 ? createChapter15Variant(scene, isStudio ? "studio" : "store", studio || shop, loader, () => alive, chapter15Graphics.tier) : null;
    if (isChapter16) renderer.shadowMap.enabled = chapter16Graphics.tier !== "low";
    if (chapter15) renderer.shadowMap.enabled = chapter15Graphics.tier !== "low";
    if (city) void city.actors.load(loader, () => alive).then(ids => { if (alive) canvas.dataset.cityActors = ids.join(","); });
    if (rooftop) void rooftop.loadDemon(loader, () => alive);
    const shipReady = ship ? ship.loadAssets(loader, lostShipTransformsRef?.current, () => alive).then(loaded => { if (alive) canvas.dataset.shipModels = loaded.join(","); }) : Promise.resolve();
    const templeReady = temple ? temple.loadAssets(loader, () => alive, callbacks.current.parthenonProgress).then(loaded => { if (alive) canvas.dataset.templeModels = loaded.join(","); }) : Promise.resolve();
    const matrixReady = matrix ? matrix.loadAssets(loader, () => alive).then(loaded => { if (alive) canvas.dataset.matrixModels = loaded.join(","); }) : Promise.resolve();
    const underworldReady = underworld ? underworld.loadAssets(loader, () => alive) : Promise.resolve(true);
    const cathedralReady = cathedral ? cathedral.loadAssets(loader, () => alive) : Promise.resolve(true);
    const throneReady = throne ? throne.loadAssets(loader, () => alive) : Promise.resolve(true);
    if (invasion) void invasion.loadAssets(loader, () => alive).then(status => { if (alive) canvas.dataset.invasionModels = JSON.stringify(status); });
    const ghostReady = (alteredStore && storeGhostPending ? alteredStore.loadGhost(loader, () => alive) : null) || realm?.loadGhost(loader, () => alive) || Promise.resolve(false);
    const npcActors = isInterior ? null : createRecordStoreNpcActors(scene, loader, shop.clickable, disposeObjects, { deferLoad: true, npcs: sceneNpcs, placements: isStoreInvasion ? INVASION_NPC_PLACEMENTS : {},
      chapter15: chapter15 && !isStudio, onRuloMoment: moment => callbacks.current.onChapter15RuloMoment?.(moment) });
    const clubActors = club ? createRockClubActors(scene, club, loader, () => clubTransformsRef?.current || {}, () => alive, () => concertTransformsRef?.current || {}) : null;
    const arcadeActors = arcade ? createArcadeActors(arcade, loader, () => alive) : null;
    let concertClipsPromise = null, concertProps = null, poseController = null, concertWasActive = false, concertPerforming = false, savedConcertPlayer = null, motionClock = 0;
    function prepareConcert() {
      if (!clubActors || !character) return Promise.resolve(false);
      if (!concertClipsPromise) concertClipsPromise = clubActors.loadConcertClips(loader, (clip) => character?.setConcertClip(clip))
        .then(() => alive && Boolean(character));
      return concertClipsPromise;
    }
    if (clubActors && clubAssetApiRef) clubAssetApiRef.current = { prepareConcert, getMotionTime: () => motionClock, getPoseBones: (id) => poseController?.available(id) || [], apply: (id, transform) => {
      clubActors.apply(id, transform);
      applyRockClubPropTransform(club, id, transform);
    } };
    const studioReady = studio ? loadStudioAssets(studio, loader, () => studioTransformsRef?.current || {}, () => alive).then((loaded) => {
      if (alive) {
        canvas.dataset.studioModels = loaded.join(",");
        chapter15Variant?.onStudioAssetsLoaded();
        studio.hugoInteraction.enabled = loaded.includes("hugo");
        if (studio.hugoInteraction.enabled) {
          studio.obstacles.push({ id: "hugo", x: -1.5, z: 0.65, hx: 0.37, hz: 0.32, baseHx: 0.37, baseHz: 0.32 });
          applyStudioAssetTransform(studio, "hugo", studioTransformsRef?.current?.hugo);
        }
        canvas.dataset.hugoReady = String(loaded.includes("hugo"));
      }
    }) : Promise.resolve();
    let audienceReadyAt = Infinity;
    let lastPlayerActivity = performance.now();
    const waitForAudienceIdle = () => new Promise((resolve) => {
      const check = () => {
        if (!alive || (!callbacks.current.interactionLocked &&
          performance.now() - Math.max(audienceReadyAt, lastPlayerActivity) > 1200)) resolve();
        else window.setTimeout(check, 250);
      };
      check();
    });
    const clubReady = club ? loadRockClubAssets(club, loader, () => alive).then(async (loaded) => {
      if (!alive) return;
      canvas.dataset.clubModels = loaded.join(",");
      const characters = await clubActors.load();
      if (!alive) return;
      canvas.dataset.clubActors = characters.join(",");
      // Friends are interactive: load them even while NeonBoy keeps walking.
      // Keep the larger ambient crowd on the idle-only queue.
      void clubActors.loadFriends((id) => {
        if (alive) canvas.dataset.clubActors += `,${id}`;
      }).then(() => {
        if (!alive) return;
        audienceReadyAt = performance.now();
        void clubActors.loadAudience((id) => {
          if (alive) {
            canvas.dataset.clubActors += `,${id}`;
            audienceReadyAt = performance.now();
          }
        }, waitForAudienceIdle);
      });
    }).catch(() => { /* Procedural props and NPC markers remain usable. */ }) : Promise.resolve();
    const playerLoads = [loader.loadAsync(IDLE_URL), loader.loadAsync(WALK_URL), loader.loadAsync(JUMP_URL), loader.loadAsync(RUN_URL).catch(() => null)];
    if (isOrbScene) playerLoads.push(loader.loadAsync(POWER_URL).catch(() => null));
    const chapter16Ready = chapter16World ? chapter16World.loadBoss() : Promise.resolve();
    const playerReady = Promise.all(playerLoads).then(([idle, walk, jump, run, power]) => {
      idleAsset = idle;
      walkAsset = walk;
      jumpAsset = jump;

      if (!alive) { disposeObjects([idle.scene, walk.scene, jump.scene, run?.scene, power?.scene].filter(Boolean)); return; }
      const idleClip = inPlaceClip(idle.animations.find((clip) => clip.duration > 0.25), "idle");
      const walkClip = inPlaceClip(walk.animations.find((clip) => clip.duration > 0.25), "walk");
      const jumpClip = inPlaceClip(jump.animations.find((clip) => clip.duration > 0.25), "jump");
      const runClip = inPlaceClip(run?.animations.find((clip) => clip.duration > 0.25), "run");
      const powerClip = inPlaceClip(power?.animations.find((clip) => clip.duration > 0.25), "power");

      if (!idleClip || !walkClip || !jumpClip) return;
      character = createRecordStoreCharacter({ scene: idle.scene, idleClip, walkClip, runClip, jumpClip, powerClip });
      scene.add(character.root);
      invasionVision?.register(character.root, "player");
      chapter16World?.registerActor(character.root);
      chapter15Variant?.visuals.registerActor(character.root, "player");
      disposeObjects([walk.scene, jump.scene, run?.scene, power?.scene].filter(Boolean));
      walkAsset = null;
      jumpAsset = null;

    }).catch(() => { /* The shop remains navigable if a character animation cannot load. */ });
    const coinReady = isInterior ? Promise.resolve() : loader.loadAsync(COIN_URL).then(({ scene: coinModel }) => {
      if (!alive) { disposeObjects([coinModel]); return; }
      const bounds = new THREE.Box3().setFromObject(coinModel);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const scale = 0.27 / Math.max(size.x, size.y, size.z, 0.001);
      coinModel.traverse((object) => {
        if (!object.isMesh) return;
        for (const material of [object.material].flat()) {
          material.color?.set(0xffd17c);
          material.metalness = 0.58;
          material.roughness = 0.31;
          material.emissiveMap = null;
          material.emissive?.set(0x80501a);
          material.emissiveIntensity = 0.25;
          material.needsUpdate = true;
        }
      });
      shop.fallbackCoins.forEach((coin) => { coin.parent?.remove(coin); coin.geometry.dispose(); });
      shop.fallbackCoins[0]?.material.dispose();
      for (const spinner of shop.coinSpinners) {
        const coin = coinModel.clone(true);
        coin.scale.setScalar(scale);
        coin.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
        spinner.add(coin);
      }
    }).catch(() => { /* Gold fallback coins remain on the table. */ });
    Promise.all([playerReady, coinReady, studioReady, clubReady, shop?.ready || Promise.resolve(), ghostReady, shipReady, templeReady, matrixReady, underworldReady, cathedralReady, throneReady, chapter16Ready]).then((ready) => {
      if (!alive) return;
      if (underworld && !ready[9]) { setSceneLoadError(true); return; }
      if (cathedral && !ready[10]) { setSceneLoadError(true); return; }
      if (underworld) canvas.dataset.underworldModels = "citadel,centinelas,alma,barquero,gargola,testigo";
      if (cathedral) canvas.dataset.cathedralCustodian = String(cathedral.modelLoaded);
      if (throne) canvas.dataset.throneSovereign = String(throne.modelLoaded);
      if (alteredStore || realm) canvas.dataset.ghostLoaded = String(ready[5] === true);
      setSceneReady(true);
      onSceneReady?.({ ghostLoaded: ready[5] === true });
      readyForArrival = true;
      if (npcActors) void npcActors.load().then(() => {
        if (alive) canvas.dataset.storeNpcModels = [...npcActors.actors]
          .filter(([, actor]) => Boolean(actor.model)).map(([id]) => id).join(",");
      });
      if (arcadeActors) void arcadeActors.load().then((loaded) => { if (alive) canvas.dataset.arcadeActors = loaded.join(","); });
    });

    const isField = (target) => /INPUT|TEXTAREA|SELECT/.test(target?.tagName);
    const interact = (target) => {
      if (!target || underworld?.transporting) return;
      if (target.kind === "hugo") callbacks.current.onHugoInteract?.();
      if (target.kind === "examine" && target.id === "epilogue-portal") { callbacks.current.onExamine?.(target.id); return; }
      if (target.kind === "examine") {
        if (chapter16World) callbacks.current.onChapter16Event?.(target.id);
        else if (city && target.id.startsWith("ba-") && target.id !== "ba-obelisk" && target.id !== "ba-corrientes") city.actors.react(target.id, player);
        if (club && (target.id === "stage" || target.id === "microphone") && callbacks.current.concertReady) callbacks.current.onConcertStart?.();
        else if (!chapter16World) callbacks.current.onExamine?.(target.id);
      }
      if (target.kind === "album") callbacks.current.onSelect(target.id);
      if (target.kind === "jukebox") callbacks.current.onOpenJukebox();
      if (target.kind === "coins" && callbacks.current.onTakeCoins() > 0) {
        shop.coinGroup.visible = false;
        for (const offset of [-0.26, 0, 0.26]) {
          coinParticles.emit({ type: "coin", x: COIN_TABLE_POSITION.x + offset, y: 1.26, z: COIN_TABLE_POSITION.z }, "neonboy");
        }
      }
      if (target.kind === "club-friends") callbacks.current.onNpcInteract?.("friendsTable");
      if (target.kind === "club-npc") {
        const position = clubActors?.getPosition(target.id);
        if (position && Math.hypot(player.x - position.x, player.z - position.z) <= clubActors.getReach(target.id))
          callbacks.current.onNpcInteract?.(target.id);
      }
      if (target.kind === "npc") {
        const npc = sceneNpcs.find((entry) => entry.id === target.id);
        const position = npc && npcActors?.getPosition(npc.id);
        if (npc && position && Math.hypot(player.x - position.x, player.z - position.z) <= npc.reach) callbacks.current.onNpcInteract(npc.id);
      }
    };
    const toggleView = () => {
      if (flight?.active) return;
      view.firstPerson = !view.firstPerson;
      firstPersonMotion.reset(view.yaw, view.firstPitch);
      view.bobWeight = 0; view.eyeY = player.y + 1.68;
      dragging = null;
      if (!view.firstPerson && document.pointerLockElement === canvas) document.exitPointerLock();
      callbacks.current.onViewChange(view.firstPerson);
    };
    const jump = () => {
      if (flight?.active) return;
      if (!player.grounded || underworld?.transporting) return;
      player.grounded = false;
      player.velocityY = matrix ? 7.8 : 6.4;
      player.jumpAge = 0;
      player.landing = 0;
      callbacks.current.onJumpChange(true);
    };
    actions.current = { toggleView, jump, interact: () => interact(nearInteraction) };
    const onKeyDown = (event) => {
      if (flight?.active) {
        if (callbacks.current.paused || isField(event.target)) return;
        if (["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.code)) { event.preventDefault(); keys.current.add(event.code); }
        if (event.code === "KeyF" && !event.repeat) { event.preventDefault(); flight.pulse(); }
        return;
      }
      if (ship && !event.repeat) ship.audio.start();
      if (callbacks.current.interactionLocked || isField(event.target)) return;
      if (isChapter16 && event.code === "KeyC" && !event.repeat) { event.preventDefault(); callbacks.current.onChapter16Event?.("vision-toggle"); return; }
      if (chapter15 && event.code === "KeyC" && !event.repeat) { event.preventDefault(); callbacks.current.onChapter15Vision?.(); return; }
      if (isStoreInvasion && event.code === "KeyC" && !event.repeat) { event.preventDefault(); callbacks.current.onStoreInvasionEvent?.("vision-toggle"); return; }
      if (isStoreInvasion && callbacks.current.storeInvasionCrateHeld && (event.code === "KeyW" || event.code === "KeyS") && !event.repeat) { event.preventDefault(); callbacks.current.onStoreInvasionEvent?.("crate-step", event.code === "KeyW" ? 1 : -1); return; }
      if (isMatrix && event.code === "KeyC" && !event.repeat) { event.preventDefault(); callbacks.current.onMatrixEvent?.("vision-toggle"); return; }
      if (isUnderworld && event.code === "KeyC" && !event.repeat) { event.preventDefault(); callbacks.current.onUnderworldEvent?.("vision-toggle"); return; }
      if (isCathedral && event.code === "KeyC" && !event.repeat) { event.preventDefault(); callbacks.current.onCathedralEvent?.("vision-toggle"); return; }
      if (isThrone && event.code === "KeyC" && !event.repeat) { event.preventDefault(); callbacks.current.onThroneEvent?.("vision-toggle"); return; }
      if (isBuenosAires && event.code === "KeyC" && !event.repeat) { event.preventDefault(); callbacks.current.onCityEvent?.("vision-toggle"); return; }
      if (event.code === "KeyV" && !event.repeat) { event.preventDefault(); toggleView(); return; }
      if (event.code === "Space" && !event.repeat) { event.preventDefault(); jump(); return; }
      if (event.code === "KeyE" && !event.repeat) { event.preventDefault(); if (isStoreInvasion && callbacks.current.storeInvasionCrateHeld) callbacks.current.onStoreInvasionCrateToggle?.(false); else interact(nearInteraction); return; }
      if (isOrbScene && event.code === "KeyF" && !event.repeat && callbacks.current.lostShipProgress?.orbUnlocked) { event.preventDefault(); fireOrb(); return; }
      if (isOrbScene && event.code === "KeyR" && !event.repeat && callbacks.current.lostShipProgress?.orbUnlocked) { event.preventDefault(); orb?.recall(); return; }
      if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "KeyQ"].includes(event.code)) {
        event.preventDefault();
        keys.current.add(event.code);
      }
    };
    const onKeyUp = (event) => keys.current.delete(event.code);
    const clearInput = () => {
      keys.current.clear(); dragging = null; flight?.clearInput();
      firstPersonMotion.reset(view.yaw, view.firstPitch);
    };
    const onBlur = () => {
      clearInput();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };
    let pointerLocked = false, skipLockMove = false;
    let epilogueRetreatStart = null;
    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === canvas;
      if (pointerLocked && !locked) clearInput();
      if (!pointerLocked && locked) skipLockMove = true;
      pointerLocked = locked;
    };
    document.addEventListener("pointerlockchange", onPointerLockChange);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    const selectAt = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      if (isStudio) {
        if (nearInteraction?.kind !== "hugo" || !studio.hugoPrompt.visible) return false;
        if (!raycaster.intersectObject(studio.hugoPrompt).length) return false;
        interact(nearInteraction);
        return true;
      }
      if (!shop) return false;
      const hit = raycaster.intersectObjects(shop.clickable, false)[0];
      if (hit?.object.userData.albumId) interact({ kind: "album", id: hit.object.userData.albumId });
      else if (hit?.object.userData.shopAction) interact({ kind: hit.object.userData.shopAction, id: hit.object.userData.npcId });
      return Boolean(hit);
    };
    const onPointerDown = (event) => {
      if (flight?.active) { if (event.button === 0 && !callbacks.current.paused) flight.pulse(); return; }
      ship?.audio.start();
      if (poseController?.isGizmoActive() || callbacks.current.interactionLocked) return;
      if (isStoreInvasion) canvas.focus({ preventScroll: true });
      if (!(isStoreInvasion && event.button === 0 && callbacks.current.storeInvasionProgress?.visionActive) && selectAt(event)) return;
      dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, button: event.button, moved: false, distance: 0 };
      if (document.pointerLockElement !== canvas) {
        canvas.setPointerCapture(event.pointerId);
        if (view.firstPerson && event.pointerType === "mouse" && canvas.requestPointerLock)
          Promise.resolve(canvas.requestPointerLock()).catch(() => { /* Drag-to-look remains available. */ });
      }
    };
    const onPointerMove = (event) => {
      if (flight?.active) return;
      if (callbacks.current.interactionLocked) return;
      const locked = document.pointerLockElement === canvas;
      if (!locked && (!dragging || dragging.id !== event.pointerId)) return;
      if (locked && skipLockMove) { skipLockMove = false; return; }
      const deltaX = locked ? event.movementX : event.clientX - dragging.x;
      const deltaY = locked ? event.movementY : event.clientY - dragging.y;
      if (dragging) { dragging.distance += Math.hypot(deltaX, deltaY); if (dragging.distance > 6) dragging.moved = true; }
      if (view.firstPerson) firstPersonMotion.look(deltaX, deltaY);
      else {
        view.yaw -= deltaX * 0.004;
        view.pitch = THREE.MathUtils.clamp(view.pitch + deltaY * 0.003, 0.12, 0.75);
      }
      if (!locked) { dragging.x = event.clientX; dragging.y = event.clientY; }
    };
    const onPointerUp = (event) => {
      if (isOrbScene && dragging?.id === event.pointerId && dragging.button === 0 && !dragging.moved
        && !callbacks.current.interactionLocked && callbacks.current.lostShipProgress?.orbUnlocked)
        fireOrb(event);
      dragging = null;
    };
    const onPointerCancel = () => { dragging = null; };
    const onWheel = (event) => {
      if (flight?.active) return;
      if (callbacks.current.interactionLocked) return;
      event.preventDefault();
      if (!view.firstPerson) view.distance = THREE.MathUtils.clamp(view.distance + event.deltaY * 0.005, 3, 7);
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());

    const obstacles = chapter15Variant?.obstacles || studio?.obstacles || club?.obstacles || arcade?.obstacles || realm?.obstacles || rooftop?.obstacles || ship?.obstacles || temple?.obstacles || matrix?.obstacles || underworld?.obstacles || cathedral?.obstacles || throne?.obstacles || city?.obstacles || chapter16World?.obstacles || invasion?.obstacles || (isEpilogue ? [...STORE_OBSTACLES.filter(obstacle => !obstacle.id?.startsWith("npc-") || obstacle.id === "npc-tito"), { id: "npc-hugo", x: 7.6, z: 9.7, hx: .44, hz: .44 }, { id: "npc-desconectada", x: 6.4, z: -10.6, hx: .44, hz: .44 }] : STORE_OBSTACLES);
    if (rooftop && rooftopAssetApiRef) rooftopAssetApiRef.current = { apply: rooftop.applyTransform, teleport: (x,z) => { player.x=x;player.z=z;player.y=0;player.velocityY=0;player.grounded=true; } };
    const canMove = (x, z) => Math.abs(x) < layout.playerLimitX && z > layout.playerBackZ && z < layout.playerFrontZ &&
      (!underworld || underworld.canStand(x, z, callbacks.current.underworldProgress?.visionActive, 1.08, callbacks.current.underworldProgress) && !underworld.transporting) &&
      (!cathedral || cathedral.canStand(x, z, callbacks.current.cathedralProgress)) &&
      (!throne || throne.canStand(x, z, callbacks.current.throneProgress)) &&
      (!city || city.canStand(x, z, player.x, player.z)) &&
      (!chapter16World || canMoveChapter16Ground(x, z, callbacks.current.chapter16Progress, player)) &&
      !obstacles.some((obstacle) => {
        if (chapter16World) return chapter16World.blocksMovement(obstacle, x, z, player);
        if (!isInterior && obstacle.id?.startsWith("npc-") && !npcActors?.hasModel(obstacle.id.slice(4))) return false;
        if (chapter15 && obstacle.id === "npc-rulo" && callbacks.current.chapter15Progress?.ruloDeparture) return false;
        if (isEpilogue && obstacle.id === "npc-desconectada" && callbacks.current.chapter16Progress?.farewellSeen) return false;
        if (matrix && canClearMatrixPlatform(obstacle, player.y)) return false;
        if (obstacle.radius) {
          const limit = obstacle.radius + 0.46;
          const nextDistance = Math.hypot(x - obstacle.x, z - obstacle.z);
          if (nextDistance >= limit) return false;
          const currentDistance = Math.hypot(player.x - obstacle.x, player.z - obstacle.z);
          // An existing save can place NeonBoy inside the platform: let him walk out.
          return currentDistance >= limit || nextDistance <= currentDistance + 0.0001;
        }
        const nextX = Math.abs(x - obstacle.x), nextZ = Math.abs(z - obstacle.z);
        const limitX = obstacle.hx + 0.46, limitZ = obstacle.hz + 0.46;
        if (nextX >= limitX || nextZ >= limitZ) return false;
        const currentX = Math.abs(player.x - obstacle.x), currentZ = Math.abs(player.z - obstacle.z);
        // A save or a moving prop can leave the player inside a collider; allow an exit.
        return currentX >= limitX || currentZ >= limitZ ||
          (nextX <= currentX + 0.0001 && nextZ <= currentZ + 0.0001);
      }) &&
      (isInterior || !["roxy", "freddy", "jason", ...(isEpilogue ? ["hugo", "desconectada"] : [])].some((id) => {
        if (isEpilogue && id === "desconectada" && callbacks.current.chapter16Progress?.farewellSeen) return false;
        if (!npcActors.hasModel(id)) return false;
        const position = npcActors.getPosition(id);
        return npcBlocksMovement(player, { x, z }, position);
      }));
    const storeCameraTarget = new THREE.Vector3();
    const storeCameraPosition = new THREE.Vector3();
    const lookAt = new THREE.Vector3();
    const desiredCamera = new THREE.Vector3();
    const concertCamera = createConcertCamera(camera, (id, target) => {
      if (id === "band") return target.set(0, 1.55, -15.25);
      if (id === "audience") return target.set(-2.8, 1.1, -3.6);
      if (id === "friends") return target.set(-5.4, 1.15, 1.1);
      if (id.endsWith("-guitar") && concertProps?.getTarget(id.slice(0, -7), target)) return target;
      if (id.startsWith("pose:")) {
        const [, actorId, boneId] = id.split(":");
        const root = actorId === "neonboy" ? character?.root : clubActors?.actors.get(actorId)?.model;
        const bone = findConcertBone(root, boneId);
        if (bone) { bone.getWorldPosition(target); return target; }
      }
      const actorId = id.replace(/-guitar$/, "");
      const root = actorId === "neonboy" ? character?.root : clubActors?.actors.get(actorId)?.root;
      if (actorId === "lujan") {
        const hips = findConcertBone(root, "Hips");
        if (hips) { hips.getWorldPosition(target); target.y += 0.35; return target; }
      }
      if (root) { root.getWorldPosition(target); target.y += 1.15; return target; }
      return target.set(0, 1.55, -15.25);
    }, reducedMotion);
    const cameraRay = new THREE.Raycaster();
    const cameraDirection = new THREE.Vector3();
    const bossMarkerPosition = new THREE.Vector3();
    function animate(now) {
      if (!alive) return;
      const frameSeconds = Math.max(0, (now - (last || now)) / 1000);
      const dt = Math.min(frameSeconds, 0.05);
      last = now;
      if (callbacks.current.interactionLocked || callbacks.current.paused) {
        clearInput();
        if (document.pointerLockElement === canvas) document.exitPointerLock();
      }
      if ((arcade || realm || rooftop || ship) && callbacks.current.paused) {
        ship?.audio.setPaused(true);
        keys.current.clear();
        frame = requestAnimationFrame(animate);
        return;
      }
      elapsed += dt;
      ship?.audio.setPaused(false);
      const held = keys.current;
      if (held.size || dragging) lastPlayerActivity = now;
      if (callbacks.current.interactionLocked) held.clear();
      if (realm && readyForArrival) {
        realmArrivalAge += dt;
        if (held.size || dragging || view.firstPerson || !player.grounded || reducedMotion) arrivalCameraFinished = true;
      }
      const frequencyIntake = arcade && callbacks.current.frequencyPhase === "intake";
      if (club && concertWasActive !== callbacks.current.concertActive) {
        concertWasActive = callbacks.current.concertActive;
        canvas.dataset.concert = concertWasActive ? "live" : "idle";
        if (concertWasActive) {
          concertPerforming = true;
          savedConcertPlayer = { x: player.x, y: player.y, z: player.z, yaw: player.yaw,
            viewYaw: view.yaw, viewPitch: view.pitch, firstPerson: view.firstPerson };
          Object.assign(player, ROCK_CLUB_STAGE_MARKS.neonboy, { speed: 0, grounded: true, velocityY: 0 });
          view.firstPerson = false;
          callbacks.current.onViewChange?.(false);
          clubActors.setConcertActive(true);
          club.atmosphere.setConcertActive(true);
          character?.setConcertActive(true);
          concertCamera.reset();
          motionClock = 0;
          poseController ||= createRockClubConcertPoseController(scene, character, clubActors,
            camera, canvas, (id, bone, angles) => callbacks.current.onPoseGizmoChange?.(id, bone, angles));
          concertProps ||= createRockClubConcertProps(scene, club, clubActors, character, () => concertTransformsRef?.current || {}, () => concertMotionRef?.current || {}, () => motionPlaybackOffsetsRef?.current || {});
          canvas.dataset.concertProps = String(concertProps.start());
          canvas.dataset.concertActors = [...clubActors.actors.values()].filter((actor) => actor.show?.isRunning()).map((actor) => actor.npc.id).join(",");
          held.clear();
        } else {
          concertPerforming = false;
          poseController?.hide();
          concertProps?.stop();
          canvas.dataset.concertProps = "0";
          club.atmosphere.setConcertActive(false);
          clubActors.setConcertActive(false);
          character?.setConcertActive(false);
          if (savedConcertPlayer) {
            Object.assign(player, { x: savedConcertPlayer.x, y: savedConcertPlayer.y,
              z: savedConcertPlayer.z, yaw: savedConcertPlayer.yaw, speed: 0 });
            view.yaw = savedConcertPlayer.viewYaw;
            view.pitch = savedConcertPlayer.viewPitch;
            view.firstPerson = savedConcertPlayer.firstPerson;
            firstPersonMotion.reset(view.yaw, view.firstPitch);
            view.eyeY = player.y + 1.68;
            callbacks.current.onViewChange?.(view.firstPerson);
          }
          savedConcertPlayer = null;
        }
      }
      const movementLocked = flight?.active || callbacks.current.interactionLocked || callbacks.current.paused ||
        chapter15 && callbacks.current.chapter15Progress?.ruloDeparture && !callbacks.current.chapter15Progress?.ruloEscaped ||
        temple?.locksPlayer() || underworld?.transporting;
      if (movementLocked) firstPersonMotion.reset(view.yaw, view.firstPitch);
      const forward = movementLocked ? 0 : Number(held.has("KeyW") || held.has("ArrowUp")) - Number(held.has("KeyS") || held.has("ArrowDown"));
      const right = movementLocked ? 0 : Number(held.has("KeyD") || held.has("ArrowRight")) - Number(held.has("KeyA") || held.has("ArrowLeft"));
      if (!movementLocked && held.has("KeyQ")) {
        if (view.firstPerson) firstPersonMotion.turn(dt * 1.4);
        else view.yaw += dt * 1.8;
      }
      const length = Math.hypot(forward, right) || 1;
      const speed = held.has("ShiftLeft") || held.has("ShiftRight") ? 5 : 2.8;
      const previousX = player.x, previousZ = player.z;
      // Large NPCs can stall one render frame while their GLB is decoded.
      // Catch up a bounded amount of held-key travel in collision-safe slices.
      const movementDt = club && !view.firstPerson && (forward || right) ? Math.min(frameSeconds, 0.24) : dt;
      let dx, dz;
      if (view.firstPerson) {
        const motion = firstPersonMotion.update(movementDt, forward, right, speed);
        view.yaw = motion.yaw; view.firstPitch = motion.pitch;
        dx = motion.dx; dz = motion.dz;
      } else {
        dx = (right * Math.cos(view.yaw) - forward * Math.sin(view.yaw)) / length * speed * movementDt;
        dz = (-right * Math.sin(view.yaw) - forward * Math.cos(view.yaw)) / length * speed * movementDt;
      }
      const slices = club ? Math.max(1, Math.ceil(movementDt / 0.04)) : 1;
      for (let slice = 0; slice < slices; slice += 1) {
        if (canMove(player.x + dx / slices, player.z)) player.x += dx / slices;
        if (canMove(player.x, player.z + dz / slices)) player.z += dz / slices;
      }
      if (club && player.grounded) player.y = rockClubFloorHeight(player.x, player.z);
      if (matrix && player.grounded && player.y > 0.05 &&
          matrixPlatformHeight(player.x, player.z, player.y, player.y, obstacles) < player.y - .05) {
        player.grounded = false;
        player.velocityY = 0;
        callbacks.current.onJumpChange(true);
      }
      const moved = Math.hypot(player.x - previousX, player.z - previousZ);
      player.speed = moved / Math.max(movementDt, 0.001);
      player.running = speed > 4;
      if (playerSnapshotRef && !concertWasActive) playerSnapshotRef.current = { x: player.x, z: player.z, yaw: player.yaw, viewYaw: view.yaw };
      if (city && import.meta.env.DEV) canvas.dataset.cityPlayerZ = player.z.toFixed(2);
      if (player.grounded && player.speed > 0.2) {
        stepTravel += moved;
        const stride = player.running ? 0.84 : 0.98;
        if (stepTravel >= stride) {
          const sound = stepSounds[nextStep++ % stepSounds.length];
          sound.currentTime = 0;
          sound.play().catch(() => { /* Browser audio permission can block footsteps. */ });
          stepTravel %= stride;
        }
      } else stepTravel = 0.35;
      if (view.firstPerson) player.yaw = Math.PI + view.yaw;
      else if (player.speed > 0.1) {
        const nextYaw = Math.atan2(dx, dz);
        player.yaw += Math.atan2(Math.sin(nextYaw - player.yaw), Math.cos(nextYaw - player.yaw)) * Math.min(1, dt * 12);
      }
      if (!player.grounded) {
        player.jumpAge += dt;
        player.velocityY -= 18 * dt;
        const nextY = player.y + player.velocityY * dt;
        const groundY = club ? rockClubFloorHeight(player.x, player.z) :
          matrix && player.velocityY < 0 ? matrixPlatformHeight(player.x, player.z, player.y, nextY, obstacles) : 0;
        player.y = Math.max(groundY, nextY);
        if (player.y === groundY && player.velocityY < 0) {
          player.velocityY = 0;
          player.grounded = true;
          player.landing = 0.17;
          callbacks.current.onJumpChange(false);
        }
      }
      player.landing = Math.max(0, player.landing - dt);
      cathedral?.restoreCamera(camera);
      const bobTarget = view.firstPerson && player.grounded && player.speed > 0.1 && !reducedMotion ? Math.min(1, player.speed / 2.8) : 0;
      view.bobWeight = THREE.MathUtils.damp(view.bobWeight, bobTarget, 10, dt);
      if (bobTarget > 0) view.bobPhase += moved * 2.75;
      view.eyeY = THREE.MathUtils.damp(view.eyeY, player.y + 1.68, player.grounded ? 22 : 35, dt);
      // A short lens push draws attention to NeonBoy's thought, then restores
      // the original framing. It uses the existing loop and never moves through props.
      const diaryFocus = chapter15 && callbacks.current.chapter15DiaryFocus;
      if (diaryFocus && diaryFocus !== lastDiaryFocus) { lastDiaryFocus = diaryFocus; diaryFocusAge = 0; }
      if (!diaryFocus || reducedMotion || held.size || dragging) diaryFocusAge = 3.2;
      else if (!callbacks.current.paused) diaryFocusAge = Math.min(3.2, diaryFocusAge + dt);
      const diaryZoom = diaryFocusAge < 3.2 ? 6 * Math.pow(Math.sin(Math.PI * diaryFocusAge / 3.2), 2) : 0;
      if (chapter15) canvas.dataset.chapter15DiaryCamera = diaryZoom > .02 ? "focus" : "idle";
      const resonanceLens = chapter16World && !view.firstPerson && !reducedMotion ? chapter16World.presentationStatus.resonancePulse * 1.5 : 0;
      const nextFov = flight?.active ? 66 : concertWasActive || frequencyIntake ? camera.fov : (view.firstPerson ? 76 : 63) - diaryZoom + resonanceLens;
      if (camera.fov !== nextFov) {
        camera.fov = Math.abs(camera.fov - nextFov) < .01 ? nextFov : THREE.MathUtils.damp(camera.fov, nextFov, 14, dt);
        camera.updateProjectionMatrix();
      }
      const chapter16Shot = chapter16Camera?.sample(readyForArrival ? dt : 0, callbacks.current.chapter16Presentation,
        chapter16World.bossPosition, player, reducedMotion);
      if (chapter16WasShot && !chapter16Shot) chapter16Returning = true;
      chapter16WasShot = !!chapter16Shot;
      if (chapter16Camera && import.meta.env.DEV) canvas.dataset.chapter16Camera = JSON.stringify({ ...chapter16Camera.status, returning: chapter16Returning, firstPerson: view.firstPerson, actorVisible: character?.root.visible });
      if (flight?.active) { /* Flight camera is applied after the city update. */ }
      else if (studio && studioAnomalyRef?.current?.phase === "active" && !reducedMotion) {
        const age = studioAnomalyRef.current.age;
        storeCameraPosition.set(player.x + 1.9 + Math.sin(age * .7) * .3, player.y + 2.4, player.z + 3.8);
        storeCameraTarget.set(age < 5 ? 0 : 5, 1.6, age < 5 ? -2 : -4.5);
        camera.position.lerp(storeCameraPosition, Math.min(1, dt * 2));
        lookAt.lerp(storeCameraTarget, Math.min(1, dt * 2));
        camera.lookAt(lookAt);
      } else if (rooftop && ["intro","anomaly"].includes(callbacks.current.rooftopPhase) && !reducedMotion) {
        const age = callbacks.current.rooftopPhaseAge;
        const intro = callbacks.current.rooftopPhase === "intro";
        storeCameraPosition.set(intro ? 2.5 + Math.min(4,age*.35) : 2.4, intro ? 4.5 : 3.6, intro ? 7.5 : -1.5);
        storeCameraTarget.set(intro ? 0 : 3, intro ? 5.5 : 16, intro ? -35 : -37);
        camera.position.lerp(storeCameraPosition, Math.min(1,dt*1.5));
        lookAt.lerp(storeCameraTarget,Math.min(1,dt*1.6));
        camera.lookAt(lookAt);
      } else if (concertWasActive) {
        // The director updates after the animated bones and props below.
      } else if (frequencyIntake) {
        frequencyEntrance.update(dt, camera, reducedMotion);
      } else if (alteredStore && storeEventRef?.current?.type && !reducedMotion) {
        const event = storeEventRef.current;
        if (event.type === "invasion") {
          storeCameraPosition.set(event.age < 3.2 ? 2.7 : -3.4, 2.8, event.age < 3.2 ? 5.5 : .2);
          storeCameraTarget.set(event.age < 3.2 ? 7.7 : -5.9, 1.35, event.age < 3.2 ? -6.6 : -11.4);
        } else if (event.type === "intro") {
          storeCameraPosition.set(1.4, 3.2, 1.4);
          storeCameraTarget.set(8.6, 1.15, -7.7);
        } else {
          storeCameraPosition.set(player.x + 1.2, player.y + 2.5, Math.min(14.5, player.z + 3.4));
          storeCameraTarget.set(event.type === "ghost" ? ALTERED_STORE_GHOST_SPOT.x : .2, 1.5, event.type === "ghost" ? ALTERED_STORE_GHOST_SPOT.z : -11.9);
        }
        camera.position.lerp(storeCameraPosition, Math.min(1, dt * 1.8));
        lookAt.lerp(storeCameraTarget, Math.min(1, dt * 2.3));
        camera.lookAt(lookAt);
      } else if (chapter15 && !isStudio && ["talk", "reveal", "speech", "invoke", "walk"].includes(callbacks.current.chapter15RuloCue) && !reducedMotion) {
        const rulo = npcActors?.getPosition("rulo");
        if (rulo) {
          const cue = callbacks.current.chapter15RuloCue;
          if (cue === "invoke") {
            storeCameraPosition.set(-6.2, 2.55, 11.0);
            storeCameraTarget.set(-9.5, 2.65, 8.0);
          } else {
            storeCameraPosition.set(Math.min(9.7, rulo.x + 2.7), 2.5, Math.min(13.7, rulo.z + 4.1));
            storeCameraTarget.set(rulo.x, cue === "walk" ? 1.4 : 1.45, rulo.z);
          }
          camera.position.lerp(storeCameraPosition, Math.min(1, dt * 2.2));
          lookAt.lerp(storeCameraTarget, Math.min(1, dt * 2.8));
          camera.lookAt(lookAt);
        }
      } else if (chapter16Shot) {
        const blend = callbacks.current.chapter16Presentation?.paused ? 0 : 1 - Math.exp(-dt * 2.4);
        camera.position.lerp(chapter16Shot.position, blend); lookAt.lerp(chapter16Shot.target, blend); camera.lookAt(lookAt);
      } else if (isChapter16 && !callbacks.current.chapter16Progress?.introSeen && !reducedMotion) {
        chapter16IntroAge = Math.min(9, chapter16IntroAge + (readyForArrival ? dt : 0));
        const distance = chapter16IntroAge * 3.65;
        storeCameraPosition.set(5.4 * Math.sin(chapter16IntroAge * .4), 4.8 + Math.sin(chapter16IntroAge * .55) * .5, 22 - distance);
        storeCameraTarget.set(0, 2.1, 10 - distance);
        camera.position.lerp(storeCameraPosition, Math.min(1, dt * 2));
        lookAt.lerp(storeCameraTarget, Math.min(1, dt * 2));
        camera.lookAt(lookAt);
      } else if (isEpilogue && callbacks.current.epilogueFinale) {
        const age = elapsed - (epilogueRetreatStart ??= elapsed);
        const retreat = THREE.MathUtils.smoothstep(age, 1.8, 6.4);
        storeCameraPosition.set(JUKEBOX_POSITION.x + 3.1 + retreat * 4.5, 2.35 + retreat * 2.9, JUKEBOX_POSITION.z + 1.8 + retreat * 4.5);
        storeCameraTarget.set(JUKEBOX_POSITION.x + retreat * 3, 1.7, JUKEBOX_POSITION.z - retreat * 1.2);
        camera.position.lerp(storeCameraPosition, Math.min(1, dt * 1.5));
        lookAt.lerp(storeCameraTarget, Math.min(1, dt * 1.5)); camera.lookAt(lookAt);
      } else if (view.firstPerson) {
        if (isEpilogue) epilogueRetreatStart = null;
        const eye = getFirstPersonEye();
        storeCameraTarget.set(eye.x - Math.sin(view.yaw) * 10, eye.y - Math.tan(view.firstPitch) * 10,
          eye.z - Math.cos(view.yaw) * 10);
        if (chapter16Returning) {
          const blend = callbacks.current.chapter16Presentation?.paused ? 0 : 1 - Math.exp(-dt * 3);
          camera.position.lerp(eye, blend); lookAt.lerp(storeCameraTarget, blend);
          if (camera.position.distanceToSquared(eye)<.01 && lookAt.distanceToSquared(storeCameraTarget)<.01) chapter16Returning=false;
        } else { camera.position.copy(eye); lookAt.copy(storeCameraTarget); }
        camera.lookAt(lookAt);
      } else {
        if (chapter16Returning) { storeCameraTarget.set(player.x, player.y + 1.2, player.z); lookAt.lerp(storeCameraTarget, 1 - Math.exp(-dt * 3)); }
        else lookAt.set(player.x, player.y + 1.2, player.z);
        desiredCamera.set(player.x + Math.sin(view.yaw) * view.distance * Math.cos(view.pitch),
          player.y + 1.2 + Math.sin(view.pitch) * view.distance,
          player.z + Math.cos(view.yaw) * view.distance * Math.cos(view.pitch));
        desiredCamera.x = THREE.MathUtils.clamp(desiredCamera.x, isInterior ? -layout.cameraLimitX : -10.35, isInterior ? layout.cameraLimitX : 10.35);
        desiredCamera.z = THREE.MathUtils.clamp(desiredCamera.z, isInterior ? layout.cameraBackZ : -13.2, isInterior ? layout.cameraFrontZ : 15.1);
        if (studio || club || arcade || realm || rooftop || ship || temple || matrix || city || chapter16World) {
          const rayLength = cameraDirection.copy(desiredCamera).sub(lookAt).length();
          cameraRay.set(lookAt, cameraDirection.normalize());
          cameraRay.far = rayLength;
          const hit = cameraRay.intersectObjects(chapter16World ? chapter16World.colliders.filter(mesh => mesh.visible) : matrix ? matrix.colliders.filter(mesh => mesh.visible) : (city || studio || club || arcade || realm || rooftop || ship || temple).colliders, false)[0];
          if (hit) desiredCamera.copy(lookAt).addScaledVector(cameraDirection, Math.max(0.55, hit.distance - 0.28));
        }
        if (realm && readyForArrival && realmArrivalAge < 2.8 && !arrivalCameraFinished) {
          const t = Math.min(1, realmArrivalAge / 2.8), ease = t * t * (3 - 2 * t);
          arrivalCamera.set(2.7, 3.65, 10.6).lerp(desiredCamera, ease);
          arrivalLook.set(0, 1.55, 1).lerp(lookAt, ease);
          camera.position.copy(arrivalCamera); camera.lookAt(arrivalLook);
        } else {
          camera.position.lerp(desiredCamera, Math.min(1, dt * (chapter16Returning ? 3 : 10)));
          if (chapter16Returning && camera.position.distanceToSquared(desiredCamera)<.01 && lookAt.distanceToSquared(storeCameraTarget)<.01) chapter16Returning=false;
          camera.lookAt(lookAt);
        }
      }
      if (realm && callbacks.current.frequencyPhase === "collapse" && !reducedMotion) {
        camera.position.x += Math.sin(elapsed * 27) * .025;
        camera.position.y += Math.sin(elapsed * 19) * .015;
      }
      playerLight.position.set(player.x - 0.8, player.y + 2.65, player.z + 1.45);
      studio?.mixers.forEach((mixer) => mixer.update(dt));
      club?.mixers.forEach((mixer) => mixer.update(dt));
      const chapter16Acting = isChapter16 && callbacks.current.chapter16Presentation?.cue && !callbacks.current.chapter16Presentation?.paused && !callbacks.current.playerFallen;
      const posePaused = (callbacks.current.paused && !chapter16Acting) || (concertWasActive && callbacks.current.concertEditor?.open && callbacks.current.concertEditor?.frozen);
      poseController?.clear();
      character?.update(player, posePaused ? 0 : dt, camera, elapsed);
      if (character) {
        character.root.visible = (!view.firstPerson || ((chapter16Shot || chapter16Returning) && camera.position.distanceToSquared(character.root.position) > 1.1)) && !(frequencyIntake &&
          Math.hypot(camera.position.x - player.x, camera.position.z - player.z) < 1.05);
        character.root.rotation.x = player.grounded ? 0 : -Math.sin(Math.min(1, player.jumpAge / 0.72) * Math.PI) * 0.16;
      }
      let closest = null, distance = Infinity;
      for (const spot of shop?.albumTargets || []) {
        const gap = Math.hypot(player.x - spot.x, player.z - spot.z);
        if (gap < spot.reach && gap < distance) { distance = gap; closest = { kind: "album", id: spot.id }; }
      }
      for (const [kind, position, reach] of (isInterior ? [] : [["jukebox", JUKEBOX_POSITION, 2.8], ["coins", COIN_TABLE_POSITION, 2.45]])) {
        const gap = Math.hypot(player.x - position.x, player.z - position.z);
        if (gap < reach && gap < distance) { distance = gap; closest = { kind }; }
      }
      if (epiloguePortal?.root.visible && !callbacks.current.chapter16Progress?.farewellSeen) {
        const gap = Math.hypot(player.x - 8.65, player.z + 10.7);
        if (gap < 2.7 && gap < distance) { distance = gap; closest = { kind: "examine", id: "epilogue-portal", label: "Portal temporal" }; }
      }
      for (const npc of (isInterior ? [] : sceneNpcs)) {
        const position = npcActors.getPosition(npc.id);
        if (!npcActors.hasModel(npc.id) || !position || isEpilogue && npc.id === "desconectada" && callbacks.current.chapter16Progress?.farewellSeen || chapter15 && npc.id === "rulo" && callbacks.current.chapter15Progress?.ruloDeparture) continue;
        const gap = Math.hypot(player.x - position.x, player.z - position.z);
        if (gap < npc.reach && gap < distance) { distance = gap; closest = { kind: "npc", id: npc.id }; }
      }
      for (const actor of clubActors?.actors.values() || []) {
        if (!actor.interactive) continue;
        const gap = Math.hypot(player.x - actor.root.position.x, player.z - actor.root.position.z);
        if (gap < actor.reach && gap < distance) { distance = gap; closest = { kind: "club-npc", id: actor.npc.id }; }
      }
      alteredStore?.setClueVisible(callbacks.current.storeClueUnlocked);
      for (const spot of callbacks.current.storeClueUnlocked ? alteredStore?.interactions || [] : studio?.interactions || club?.interactions || arcade?.interactions || realm?.interactions || rooftop?.interactions || ship?.interactions || temple?.interactions || matrix?.interactions || underworld?.interactions || cathedral?.interactions || throne?.interactions || city?.interactions || (chapter16World ? chapter16World.getInteractions(callbacks.current.chapter16Progress) : []) || []) {
        const gap = Math.hypot(player.x - spot.x, player.z - spot.z);
        if (gap < spot.reach && (gap < distance || (spot.id === "friendsTable" && closest?.kind === "club-npc") || (arcade && spot.id === "pixel"))) { distance = gap; closest = { kind: spot.id === "friendsTable" ? "club-friends" : "examine", id: spot.id, label: spot.label }; }
      }
      for (const spot of chapter15Variant?.interactions || []) {
        if (spot.id.startsWith("ch15-evidence-") && callbacks.current.chapter15Progress?.evidence?.includes(spot.id.slice("ch15-evidence-".length))) continue;
        if (spot.id === "ch15-tape" && callbacks.current.chapter15Progress?.tapeTaken) continue;
        const gap = Math.hypot(player.x - spot.x, player.z - spot.z);
        if (gap < spot.reach && (gap < distance || (spot.id.startsWith("ch15-evidence-") && gap < 1.35))) {
          distance = gap; closest = { kind: "examine", id: spot.id, label: spot.label };
        }
      }
      for (const spot of invasion?.interactions || []) {
        if (spot.x === 999) continue;
        const gap = Math.hypot(player.x - spot.x, player.z - spot.z);
        if (gap < spot.reach && (gap < distance || (spot.id === "invasion-jukebox" && closest?.kind === "jukebox"))) { distance = gap; closest = { kind: "examine", id: spot.id, label: spot.label }; }
      }
      if (studio?.hugoInteraction?.enabled) {
        const spot = studio.hugoInteraction;
        const gap = Math.hypot(player.x - spot.x, player.z - spot.z);
        if (gap < spot.reach && gap < distance) { distance = gap; closest = { kind: "hugo", id: "hugo" }; }
      }
      if (studio) {
        const showHugoPrompt = closest?.kind === "hugo" && !callbacks.current.interactionLocked;
        studio.hugoPrompt.visible = showHugoPrompt;
        if (canvas.dataset.hugoPrompt !== String(showHugoPrompt)) canvas.dataset.hugoPrompt = String(showHugoPrompt);
      }
      if (concertPerforming && callbacks.current.concertEffectRef?.current?.phase === "outro"
        && callbacks.current.concertEffectRef.current.elapsed > .65) {
        concertPerforming = false;
        clubActors.setConcertActive(false);
        character?.setConcertActive(false);
      }
      clubActors?.update(posePaused ? 0 : dt, player, callbacks.current.activeNpc, closest?.kind === "club-npc" ? closest.id : null);
      arcadeActors?.update(posePaused ? 0 : dt, callbacks.current.activeNpc);
      if (concertWasActive) {
        if (!posePaused) motionClock += dt;
        const animatedBones = {};
        for (const id of ["neonboy", "john-zool", "revenant"]) {
          const track = concertMotionRef?.current?.[id];
          if (!track?.enabled || callbacks.current.motionRecordingId === id) continue;
          const editor = callbacks.current.concertEditor;
          const scrub = editor?.open && editor.frozen && editor.selected === id ? editor.scrub : null;
          const framePose = sampleConcertMotion(track, scrub ?? motionClock - (motionPlaybackOffsetsRef?.current?.[id] || 0));
          if (framePose?.bones) animatedBones[id] = framePose.bones;
        }
        const editor = callbacks.current.concertEditor;
        poseController?.apply(concertPoseRef?.current, animatedBones,
          editor?.open && editor.poseEditing ? { id: editor.poseActor, bone: editor.poseBone, gizmo: editor.gizmo } : null);
        canvas.dataset.concertPose = editor?.open && editor.poseEditing ? editor.poseActor + ":" + editor.poseBone : "off";
        concertProps?.update(callbacks.current.concertEditor, motionClock, callbacks.current.motionRecordingId);
        canvas.dataset.concertCamera = concertCamera.update(posePaused ? 0 : dt, callbacks.current.concertCameraMode, callbacks.current.concertEditor);
        canvas.dataset.concertFrozen = String(posePaused);
        canvas.dataset.concertMotion = callbacks.current.motionRecordingId ? "recording" : "playing";
      }
      if (npcActors) {
        for (const [id, actor] of npcActors.actors) {
          chapter15Variant?.visuals.registerActor(actor.model, "dynamic", id);
        }
        const liveRoxyPlaying = callbacks.current.projectionPaused ? callbacks.current.roxyPlaying :
          callbacks.current.outsideVideo ? (videoProjection.getSnapshot()?.playing ?? callbacks.current.roxyPlaying) : false;
        npcActors.update(chapter15 && callbacks.current.paused && !callbacks.current.chapter15Cinematic ? 0 : dt, player,
          callbacks.current.activeNpc, closest?.kind === "npc" ? closest.id : null, liveRoxyPlaying,
          callbacks.current.dancingSkeleton, callbacks.current.chapter15RuloCue);
        if (chapter15 && !isStudio) {
          const rulo = npcActors.actors.get("rulo");
          canvas.dataset.chapter15RuloClips = Object.keys(rulo?.actions || {}).join(",");
          canvas.dataset.chapter15RuloAction = rulo?.state || "idle";
          canvas.dataset.chapter15RuloPlaying = rulo?.currentAction?.getClip().name || "";
        }
        const roxyActor = npcActors.actors.get("roxy");
        const roxyState = roxyActor?.state || "idle";
        if (canvas.dataset.roxyState !== roxyState) canvas.dataset.roxyState = roxyState;
        const roxyReady = String(Boolean(roxyActor?.model && roxyActor.actions.walk && roxyActor.actions.guitar));
        if (canvas.dataset.roxyReady !== roxyReady) canvas.dataset.roxyReady = roxyReady;
      }
      const nextKey = closest ? closest.kind + (closest.id || "") : null;
      if (nextKey !== nearKey) { nearKey = nextKey; nearInteraction = closest; callbacks.current.onNearby(closest); }
      shop?.bulbs.forEach((bulb, index) => { bulb.scale.setScalar(0.95 + Math.sin(elapsed * 1.8 + index * 0.9) * 0.05); });
      shop?.records.forEach((record) => { record.rotation.z -= dt * 3.49; });
      if (shop) shop.coinGroup.visible = callbacks.current.credits < 10;
      shop?.coinSpinners.forEach((spinner, index) => {
        spinner.rotation.y += dt * (2.8 + index % 3 * 0.25);
        spinner.position.y = spinner.userData.baseY + Math.sin(elapsed * 3.2 + index * 0.58) * 0.025;
      });
      coinParticles?.update(dt);
      shop?.atmosphere.update(elapsed, reducedMotion || chapter15 || isEpilogue, storeAltered, storeEventRef?.current?.type === "ghost");
      alteredStore?.update(callbacks.current.paused ? 0 : dt, elapsed, storeEventRef?.current?.type, storeEventRef?.current?.age || 0, reducedMotion, camera);
      if (club) {
        const effect = callbacks.current.concertEffectRef?.current;
        const anomaly = effect?.phase === "anomaly" ? Math.min(1, effect.elapsed / 1.3, (9 - effect.elapsed) / 1.1) : 0;
        club.atmosphere.setAnomalyIntensity(Math.max(0, anomaly));
        const sign = club.showSign;
        if (sign) {
          const glitch = anomaly && !reducedMotion && Math.sin(effect.elapsed * 19) > .48;
          sign.position.x = glitch ? .035 * Math.sin(effect.elapsed * 71) : 0;
          sign.material.opacity = glitch ? .72 : 1;
        }
        if (anomaly && !reducedMotion && callbacks.current.concertActive) {
          camera.position.x += Math.sin(effect.elapsed * 32) * .025 * anomaly;
          camera.rotation.z += Math.sin(effect.elapsed * 23) * .003 * anomaly;
        }
        club.atmosphere.update(dt, reducedMotion, callbacks.current.paused, camera);
      }
      studioSignalEffects?.update(elapsed, studioAnomalyRef?.current?.phase === "active" ? studioAnomalyRef.current.age : null, callbacks.current.studioChapterSeen, reducedMotion, callbacks.current.paused, Math.hypot(player.x, player.z + 2.1) < 3.4);
      if (chapter15Variant?.update(dt, elapsed, callbacks.current.chapter15Progress, callbacks.current.paused, reducedMotion, Boolean(callbacks.current.outsideVideo), player, npcActors, callbacks.current.chapter15Cinematic) === "rulo-escaped")
        callbacks.current.onChapter15RuloEscaped?.();
      realm?.update(dt, elapsed, callbacks.current.frequencyPhase, reducedMotion, readyForArrival ? realmArrivalAge : 10);
      rooftop?.update(dt, elapsed, callbacks.current.rooftopPhase, callbacks.current.rooftopPhaseAge, callbacks.current.rooftopProgress, reducedMotion, callbacks.current.paused);
      ship?.update(dt, elapsed, callbacks.current.lostShipProgress, callbacks.current.paused, lostShipEffectRef?.current?.until > performance.now() ? lostShipEffectRef.current.type : null, player);
      temple?.update(dt, elapsed, callbacks.current.parthenonProgress, player, callbacks.current.paused, camera, reducedMotion);
      matrix?.update(dt, elapsed, callbacks.current.matrixProgress, player, callbacks.current.paused, camera, reducedMotion);
      underworld?.update(dt, elapsed, callbacks.current.underworldProgress, player, callbacks.current.paused, camera, reducedMotion, frameSeconds);
      if (underworld) {
        const transporting = String(underworld.transporting);
        if (canvas.dataset.underworldTransporting !== transporting) canvas.dataset.underworldTransporting = transporting;
      }
      cathedral?.update(dt, elapsed, callbacks.current.cathedralProgress, player, callbacks.current.paused, camera, reducedMotion, callbacks.current.cathedralCue, {
        suspended: callbacks.current.cathedralPresentationPaused || document.hidden, skip: callbacks.current.cathedralSequenceSkip,
      });
      throne?.update(dt, elapsed, callbacks.current.throneProgress, player, callbacks.current.paused, reducedMotion, callbacks.current.playerFallen);
      if (city) {
        city.actors.setDialogueSpeaking(callbacks.current.cityDialogueSpeaker === "LA DESCONECTADA");
        if (callbacks.current.cityFeedback && callbacks.current.cityFeedback !== lastCityFeedback) {
          lastCityFeedback = callbacks.current.cityFeedback; city.flashTransmitters();
        }
      }
      city?.update(dt, elapsed, callbacks.current.cityProgress, player, callbacks.current.paused, camera, reducedMotion, callbacks.current.playerFallen);
      if (epiloguePortal) {
        epiloguePortal.update(dt, callbacks.current.chapter16Progress || {}, npcActors?.actors.get("desconectada")?.root,
          callbacks.current.paused && !callbacks.current.activeNpc);
        if (import.meta.env.DEV) canvas.dataset.chapter16Portal = JSON.stringify(epiloguePortal.status);
      }
      chapter16World?.update(dt, elapsed, callbacks.current.chapter16Progress, player, callbacks.current.paused, callbacks.current.playerFallen, callbacks.current.chapter16AudioPaused, callbacks.current.chapter16Presentation || {});
      if (chapter16World && import.meta.env.DEV) canvas.dataset.chapter16Visuals = JSON.stringify({ ...chapter16World.visualStatus, player: { x: player.x, z: player.z } });
      if (chapter16World && import.meta.env.DEV) canvas.dataset.chapter16Boss = JSON.stringify({ health: callbacks.current.chapter16Progress?.bossHealth, clipsReady: Boolean(chapter16World.modelLoaded), clips: chapter16World.loadedClips, animation: chapter16World.animation, shieldWindow: chapter16World.shieldWindow });
      flight?.update(dt, held, callbacks.current.paused);
      if (city && import.meta.env.DEV) {
        canvas.dataset.cityFlight = flight?.active ? JSON.stringify({ time: +flight.state.time.toFixed(2), integrity: flight.state.integrity, lateral: flight.state.lateral, vertical: flight.state.vertical, status: flight.state.status,
          sound: flight.audioStats, tunnel: flight.tunnelStats, barriers: flight.state.barriers, bolts: flight.state.bolts, pulses: flight.state.pulses, position: city.flyingVehicles.fuego.position.toArray(), camera: camera.position.toArray(),
          passengers: city.flyingVehicles.fuego.getObjectByName("Pasajeros / interior ocluido")?.children.length || 0 }) : "idle";
        canvas.dataset.cityVigilanteReady = String(city.vigilante.ready);
        canvas.dataset.cityVigilanteAnimation = city.vigilante.animation;
        canvas.dataset.cityVigilantePosition = JSON.stringify({x:city.vigilante.state.x,z:city.vigilante.state.z});
        canvas.dataset.cityEscapeReady = String(city.flyingVehicles.escapeReady);
        canvas.dataset.cityFuegoOperational = String(city.flyingVehicles.fuegoOperational);
      }
      if (throne && canvas.dataset.throneAnimation !== throne.animationState) canvas.dataset.throneAnimation = throne.animationState;
      if (throne && import.meta.env.DEV) canvas.dataset.throneBossZ = throne.bossPosition.z.toFixed(2);
      cathedral?.applyCamera(camera, player, { reducedMotion, firstPerson: view.firstPerson,
        input: dragging || held.size > 0, suspended: callbacks.current.cathedralPresentationPaused || document.hidden });
      if (cathedral) {
        if (canvas.dataset.cathedralAnimation !== cathedral.animationState) canvas.dataset.cathedralAnimation = cathedral.animationState;
        if (cathedral.pointed) canvas.dataset.cathedralPointed = "true";
        if (cathedral.invoked) canvas.dataset.cathedralInvoked = "true";
      }
      invasion?.update(dt, callbacks.current.storeInvasionProgress, player, callbacks.current.paused, reducedMotion, storeEventRef?.current?.age || 0, camera);
      invasionVision?.update(callbacks.current.paused ? 0 : dt, Boolean(callbacks.current.storeInvasionProgress?.visionActive), player, reducedMotion);
      if (matrix) {
        const boss = matrix.actors.get("neon-evil");
        const showBoss = callbacks.current.matrixProgress?.bossStarted && !callbacks.current.matrixProgress?.bossDefeated && boss?.group.visible;
        if (showBoss) {
          camera.updateMatrixWorld();
          boss.group.localToWorld(bossMarkerPosition.set(0, 2.05, 0));
          bossMarkerPosition.project(camera);
          callbacks.current.onMatrixBossScreen?.({
            x: (bossMarkerPosition.x + 1) * 50, y: (1 - bossMarkerPosition.y) * 50,
            visible: bossMarkerPosition.z >= -1 && bossMarkerPosition.z <= 1 &&
              Math.abs(bossMarkerPosition.x) < 1 && Math.abs(bossMarkerPosition.y) < 1,
          });
        } else callbacks.current.onMatrixBossScreen?.({visible:false});
      }
      orb?.update(callbacks.current.paused || flight?.active ? 0 : dt, player, elapsed);
      if (arcade?.update(dt, elapsed, callbacks.current.arcadeAltered, player.z, reducedMotion, callbacks.current.paused, callbacks.current.frequencyPhase === "intake")) callbacks.current.onArcadeEvent?.();
      if (epilogueLighting) epilogueLighting.update(dt, callbacks.current.epilogueFinale);
      if (shop && !chapter15 && !isEpilogue) shop.glow.intensity = 4.4 + Math.sin(elapsed * 2.4) * 0.6;
      videoProjection?.setVideo(callbacks.current.projectionPaused ? null : callbacks.current.outsideVideo);
      videoProjection?.setPaused(callbacks.current.paused);
      if (chapter16Graphics) {
        const sample = chapter16Graphics.frame(now, !document.hidden && !callbacks.current.paused && readyForArrival);
        if (sample && chapter16World.presentationStatus.budget.tier !== (sample.tier === "ultra" ? "high" : sample.tier)) {
          chapter16World.applyQuality(sample.tier); renderer.shadowMap.enabled=sample.tier!=="low"; resize();
        }
      }
      if (cityGraphics) {
        const sample = cityGraphics.frame(now, !document.hidden && !callbacks.current.paused && readyForArrival);
        if (sample && sample.tier !== cityTier) { cityTier = sample.tier; city.applyQuality(cityTier); renderer.shadowMap.enabled = cityTier !== "low"; resize(); }
        if (sample) {
          canvas.dataset.cityQuality = cityTier;
          if (import.meta.env.DEV) canvas.dataset.cityPopulation = JSON.stringify(city.actors.getStats());
        }
      }
      if (chapter15Graphics) {
        const sample = chapter15Graphics.frame(now, !document.hidden && !callbacks.current.paused && readyForArrival);
        if (sample && chapter15Variant.visuals.snapshot.tier !== (sample.tier === "ultra" ? "high" : sample.tier)) {
          chapter15Variant.visuals.applyQuality(sample.tier);
          renderer.shadowMap.enabled = sample.tier !== "low";
          resize();
        }
        if (import.meta.env.DEV) {
          const visualState = JSON.stringify(chapter15Variant.visuals.snapshot);
          if (canvas.dataset.chapter15Visuals !== visualState) canvas.dataset.chapter15Visuals = visualState;
        }
      }
      if (cathedralGraphics) {
        const sample = cathedralGraphics.frame(now, !document.hidden && !callbacks.current.paused && readyForArrival);
        if (sample && cathedral.quality.tier !== (sample.tier === "ultra" ? "high" : sample.tier)) {
          cathedral.setQuality(sample.tier); resize();
        }
        if (sample) canvas.dataset.cathedralQuality = cathedral.quality.tier;
      }
      renderer.render(scene, camera);
      videoProjection?.render(camera);
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      keys.current.clear();
      stepSounds.forEach((sound) => sound.pause());
      actions.current = {};
      if (orbApiRef) orbApiRef.current = null;
      orb?.dispose();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("wheel", onWheel);
      concertProps?.stop();
      poseController?.dispose();
      invasionVision?.dispose();
      flight?.dispose();
      if (cityFlightApiRef) cityFlightApiRef.current = null;
      character?.dispose();
      npcActors?.dispose();
      clubActors?.dispose();
      arcadeActors?.dispose();
      if (clubAssetApiRef) clubAssetApiRef.current = null;
      studioSignalEffects?.dispose();
      chapter15Variant?.dispose();
      studio?.mixers.forEach((mixer) => mixer.stopAllAction());
      club?.mixers.forEach((mixer) => mixer.stopAllAction());
      videoProjection?.dispose();
      if (playbackApiRef) playbackApiRef.current = null;
      if (studioAssetApiRef) studioAssetApiRef.current = null;
      if (arcadeAssetApiRef) arcadeAssetApiRef.current = null;
      if (rooftopAssetApiRef) rooftopAssetApiRef.current = null;
      if (lostShipAssetApiRef) lostShipAssetApiRef.current = null;
      alteredStore?.dispose();
      invasion?.dispose();
      ship?.stopAnimations();
      if (parthenonBossApiRef) parthenonBossApiRef.current = null;
      temple?.stopAnimations();
      temple?.dispose();
      matrix?.dispose();
      underworld?.dispose();
      cathedral?.dispose();
      throne?.dispose();
      city?.dispose();
      chapter16World?.dispose();
      if (matrixAssetApiRef) matrixAssetApiRef.current = null;
      ship?.audio.dispose();
      disposeObjects([scene]);
      if (idleAsset) disposeObjects([idleAsset.scene]);
      if (walkAsset) disposeObjects([walkAsset.scene]);
      if (jumpAsset) disposeObjects([jumpAsset.scene]);

      environment.dispose();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [albums, isStudio, chapter15, isClub, isArcade, isRealm, isRooftop, isShip, isParthenon, isMatrix, isUnderworld, isCathedral, isThrone, isBuenosAires, isChapter16, isEpilogue, isStoreInvasion, storeAltered, rendererVersion]);

  const hold = (code, pressed) => { if (pressed) keys.current.add(code); else keys.current.delete(code); };
  return <div className="record-store-3d" data-scenario={scenario} data-view={firstPerson ? "primera" : "tercera"} data-ready={sceneReady} aria-busy={!sceneReady}>
    <canvas key={`${scenario}-${rendererVersion}`} ref={canvasRef} tabIndex={isStoreInvasion ? -1 : undefined} aria-label={isBuenosAires ? "Capitulo 14, Buenos Aires 2049 3D recorrible" : isThrone ? "Capítulo 13, El Trono del Abismo 3D recorrible" : isCathedral ? "Capítulo 12, Catedral de los Condenados 3D recorrible" : isUnderworld ? "Capítulo 11, Inframundo 3D recorrible" : isMatrix ? "La Realidad Fracturada, Puerta 03 3D recorrible" : isParthenon ? "El Partenón Maldito 3D recorrible" : isShip ? "La Nave Perdida 3D recorrible" : isStudio ? "Neon Recording Studio 3D recorrible" : isClub ? "Club de Rock 1999 3D recorrible" : isArcade ? "Arcade 1999 3D recorrible" : isRealm ? "FREQUENCY 09, dimensión 3D recorrible" : "Disquería 3D recorrible de Neonboy"} />
    {webglError && <div className="record-store-webgl-error" role="alert">
      <div className="record-store-loading-panel">
        <strong>La escena 3D se interrumpi&oacute;</strong>
        <p>Chrome perdi&oacute; la conexi&oacute;n con la placa de video.</p>
        <button type="button" onClick={() => { setSceneReady(false); setWebglError(false); setRendererVersion((version) => version + 1); }}>Recuperar escena</button>
      </div>
    </div>}
    {!sceneReady && !webglError && <div className="record-store-loading" role="status" aria-live="polite">
      <div className="record-store-loading-panel">
        <span className="record-store-loading-label">{isBuenosAires ? "CAPITULO 14 / BUENOS AIRES 2049" : isThrone ? "CAPÍTULO 13 · EL TRONO" : isCathedral ? "CAPÍTULO 12 · CATEDRAL" : isUnderworld ? "CAPÍTULO 11 · INFRAMUNDO" : isParthenon ? "PUERTA 02 · DIMENSIÓN PERDIDA" : isShip ? "PUERTA 01 · DIMENSIÓN PERDIDA" : isRealm ? "F / 09 · TRANSMISIÓN INTERRUMPIDA" : "NEONBOY MUSIC · 199X"}</span>
        {isRealm ? <span className="frequency-loading-signal" aria-hidden="true">09</span> :
          <span className="record-store-loading-vinyl" aria-hidden="true"><i /></span>}
        <strong>{isBuenosAires ? "Cargando la ciudad de los ausentes" : isThrone ? "Abriendo el Trono del Abismo" : isCathedral ? "Abriendo la Catedral de los Condenados" : isUnderworld ? "Abriendo el Puente de las Almas" : isParthenon ? "Abriendo el Partenón Maldito" : isShip ? "Preparando La Nave Perdida" : isClub ? "Preparando el club de rock" : isArcade ? "Preparando Arcade 1999" : isRealm ? "Entrando en FREQUENCY 09" : isRooftop ? "Subiendo a la azotea" : isStudio ? "Preparando el estudio" : "Preparando la disquería"}</strong>
        <small>{isCathedral ? "Preparando sellos, recuerdos y la Primera Voz…" : isUnderworld ? "Cargando la ciudadela infernal original…" : isParthenon ? "Cargando templo, Orbe Neón y mecanismos…" : isShip ? "Cargando la nave y sus registros…" : isRealm ? "Reconstruyendo una señal que no debería existir…" : isClub ? "Cargando escenario, luces y NeonBoy…" : isStudio ? "Cargando sala de control, cabina y NeonBoy…" : "Cargando discos, personajes y escenario…"}</small>
        <span className="record-store-loading-bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      </div>
    </div>}
    {isRealm && sceneReady && <div className={"frequency-arrival" + (paused ? " is-paused" : "")} aria-hidden="true">
      <span>AL OTRO LADO DE LA SEÑAL</span><strong>FREQUENCY <em>09</em></strong>
      <small>UBICACIÓN DESCONOCIDA · 1999 / ?</small>
    </div>}
    {sceneLoadError && <div className="record-store-load-error" role="alert">No se pudo cargar el escenario 3D. Revisá los archivos del escenario y volvé a intentar.</div>}
    {(firstPerson && (!isOrbScene || (orbStatus?.phase === "ready" && lostShipProgress?.orbUnlocked && !interactionLocked && !paused))) && <span className="record-store-crosshair" aria-hidden="true" />}
    <div className="record-store-mobile-move" aria-label="Moverse por la disquería">
      {[["↑", "KeyW"], ["←", "KeyA"], ["↓", "KeyS"], ["→", "KeyD"]].map(([symbol, code]) =>
        <button key={code} type="button" aria-label={`Mover ${symbol}`} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); hold(code, true); }}
          onPointerUp={() => hold(code, false)} onPointerCancel={() => hold(code, false)} onLostPointerCapture={() => hold(code, false)}>{symbol}</button>)}
    </div>
    <div className="record-store-mobile-actions" aria-label="Acciones en la disquería">
      <button type="button" onClick={() => actions.current.toggleView?.()} aria-label="Cambiar vista">{firstPerson ? "3ª persona" : "1ª persona"}</button>
      <button type="button" onClick={() => actions.current.jump?.()} aria-label="Saltar">Saltar</button>
      <button type="button" onClick={() => actions.current.interact?.()} aria-label="Interactuar">E · Usar</button>
    </div>
  </div>;
}
