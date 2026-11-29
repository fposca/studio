import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { receiveCombatDamage } from "./combatHeartsLogic.js";
import { ArrowLeft, Backpack, BookOpen, ChevronLeft, Coins, Disc3, Film, Headphones, MapPinned, Minimize2, Music2, Pin, Play, Volume2, VolumeX } from "lucide-react";
import GameToolbar from "./GameToolbar.jsx";
import InteractionPrompt from "./InteractionPrompt.jsx";
import NeonUniverseMap from "./NeonUniverseMap.jsx";
import UniverseInventory from "./UniverseInventory.jsx";
import BuenosAiresEscapeHud from "./BuenosAiresEscapeHud.jsx";
import { canStartEscape } from "./buenosAiresEscapeLogic.js";
import BuenosAiresFuegoPanel from "./BuenosAiresFuegoPanel.jsx";
import { countFuegoComponents, countFuegoInstalled } from "./buenosAiresFuegoQuest.js";
import { FUEGO_KEY_CITIZEN, FUEGO_CLUES } from "./buenosAiresFuegoLayout.js";
import { getUniverseInventory, getUniverseInventoryAction, newlyObtainedInventoryItems } from "./universeInventory.js";
import RecordStoreJukebox from "./RecordStoreJukebox.jsx";
import RecordStoreAlbumPlayer from "./RecordStoreAlbumPlayer.jsx";
import RecordStoreConversation from "./RecordStoreConversation.jsx";
import RockClubConcertAudio from "./RockClubConcertAudio.jsx";
import RockClubConcertEditor, { CLOSED_CONCERT_EDITOR } from "./RockClubConcertEditor.jsx";
import { loadConcertTransforms } from "./rockClubConcertSettings.js";
import { loadConcertMotion, saveConcertMotion, insertConcertMotionFrame, sampleConcertMotion } from "./rockClubConcertMotion.js";
import { loadConcertPose, saveConcertPose } from "./rockClubConcertPose.js";
import { CONCERT_SHOTS } from "./rockClubConcertCamera.js";
import { getStoreVoiceUrl } from "./recordStoreVoices.js";
import { STORE_NPCS, loadStoreProgress, saveStoreProgress, meetStoreNpc, getStoreDialogueNode, chooseStoreDialogue } from "./recordStoreDialogue.js";
import { ROCKOLA_VIDEOS } from "./recordStoreVideos.js";
import { BAND_LOGO, DISCOGRAPHY_ALBUMS, DISCOGRAPHY_GROUPS } from "./discographyCatalog.js";
import { STUDIO_EXAMINE } from "./studioLayout.js";
import { ROCK_CLUB_EXAMINE, ROCK_CLUB_FRIENDS_TABLE } from "./rockClubLayout.js";
import { ARCADE_PROPS, ARCADE_ASSETS, defaultArcadeTransform, loadArcadeTransforms, saveArcadeTransforms } from "./arcadeLayout.js";
import RecordingStudioDevPanel from "./RecordingStudioDevPanel.jsx";
import ArcadeOrbitDuel from "./ArcadeOrbitDuel.jsx";
import ArcadeMiniGame from "./ArcadeMiniGame.jsx";
import RooftopPuzzle from "./RooftopPuzzle.jsx";
import RooftopAtmosphere from "./RooftopAtmosphere.jsx";
import LostShipPanel from "./LostShipPanel.jsx";
import NeonOrbHud from "./NeonOrbHud.jsx";
import ParthenonPanel from "./ParthenonPanel.jsx";
import MatrixPanel from "./MatrixPanel.jsx";
import MatrixBossHud from "./MatrixBossHud.jsx";
import StoreInvasionPanel from "./StoreInvasionPanel.jsx";
import Chapter10Sequence from "./Chapter10Sequence.jsx";
import { normalizeChapter10Progress, advanceChapter10, chapter10FragmentsReady, chapter10Objective } from "./chapter10Quest.js";
import { UNDERWORLD_MAX_HEALTH, normalizeUnderworldProgress, advanceUnderworld, underworldObjective } from "./underworldQuest.js";
import { normalizeCathedralProgress, advanceCathedral, cathedralObjective, CATHEDRAL_TONES } from "./cathedralQuest.js";
import { CATHEDRAL_LAYOUT } from "./cathedralLayout.js";
import { normalizeThroneProgress, advanceThrone, throneObjective, THRONE_CONDUCTORS, THRONE_MAX_HEALTH } from "./throneQuest.js";
import { THRONE_LAYOUT } from "./throneLayout.js";
import { normalizeBuenosAiresProgress, advanceBuenosAires, buenosAiresObjective } from "./buenosAiresQuest.js";
import { normalizeChapter15Progress, advanceChapter15, chapter15DiaryTask, CHAPTER15_EVIDENCE } from "./chapter15Quest.js";
import { CHAPTER15_DIALOGUES } from "./chapter15Dialogues.js";
import { CHAPTER16_DIALOGUES, chapter16VoiceUrl } from "./chapter16Dialogues.js";
import { createChapter16Music } from "./chapter16Music.js";
import { advanceChapter16, normalizeChapter16Progress } from "./chapter16Quest.js";
import { Chapter16Hud, Chapter16Dialogue, Chapter16Notice, Chapter16Ending, Chapter16Diary } from "./Chapter16Ui.jsx";
import { CHAPTER16_EPILOGUE_DIALOGUES, chapter16EpilogueSongUrl } from "./chapter16Epilogue.js";
import { EpilogueHud, EpilogueDialogue, EpilogueFinale, Chapter16FinalCredits } from "./Chapter16Epilogue.jsx";
import { createChapter15Audio, CHAPTER15_AUDIO_MUTE_KEY } from "./chapter15Audio.js";
import { Chapter15Mission, Chapter15Dialogue, Chapter15Console, Chapter15Diary, Chapter15Actions, Chapter15DiaryGuide, Chapter15Notice } from "./Chapter15Ui.jsx";
import { BUENOS_AIRES_SYNCHRONIZATION_DIALOGUE, cityDialogueLines } from "./buenosAiresDialogues.js";
import { VIGILANTE_CHECKPOINT, VIGILANTE_MAX_HEALTH, vigilanteShielded } from "./buenosAiresVigilanteCombat.js";
import { BUENOS_AIRES_LAYOUT } from "./buenosAiresLayout.js";
import { THRONE_DIALOGUES, THRONE_CONVERSATION_NPC, getThroneVoiceUrl } from "./throneDialogues.js";
import { CATHEDRAL_RECALLS } from "./cathedralPresentation.js";
import { CATHEDRAL_DIALOGUES, CATHEDRAL_CONVERSATION_NPC, getCathedralVoiceUrl } from "./cathedralDialogues.js";
import { UNDERWORLD_DIALOGUES, UNDERWORLD_SEQUENCES, UNDERWORLD_CONVERSATION_NPCS, chooseUnderworldRandom, underworldConversationFor, underworldSubtitleDuration } from "./underworldDialogues.js";
import { normalizeStoreInvasionProgress, advanceStoreInvasion, storeInvasionObjective } from "./storeInvasionQuest.js";
import {normalizeMatrixProgress,advanceMatrixProgress,matrixObjective,matrixSafeCheckpoint,matrixSafePlayerSnapshot,MATRIX_INITIAL,MATRIX_HEALTH} from "./matrixQuest.js";
import {MATRIX_LAYOUT,MATRIX_ASSETS,defaultMatrixTransform,loadMatrixTransforms,saveMatrixTransforms} from "./matrixLayout.js";
import { PARTHENON_INITIAL, normalizeParthenonProgress, advanceParthenonProgress, parthenonObjective, medusaQuestObjective } from "./parthenonQuest.js";
import { HOPLITE_CONFIG } from "./parthenonCombatConfig.js";
import { PARTHENON_ASSETS, defaultParthenonTransform, loadParthenonTransforms, saveParthenonTransforms } from "./parthenonLayout.js";
import { INITIAL_LOST_SHIP_PROGRESS, normalizeLostShipProgress, advanceLostShipProgress, lostShipObjective } from "./lostShipQuest.js";
import { LOST_SHIP_ASSETS, defaultLostShipTransform, loadLostShipTransforms, saveLostShipTransforms } from "./lostShipLayout.js";
import { INITIAL_ROOFTOP_PROGRESS, normalizeRooftopProgress, advanceRooftopProgress, rooftopObjective } from "./rooftopQuest.js";
import { ROOFTOP_ASSETS, defaultRooftopTransform, loadRooftopTransforms, saveRooftopTransforms } from "./rooftopLayout.js";
import { ARCADE_NPCS, getArcadeDialogueNode, chooseArcadeDialogue } from "./arcadeDialogue.js";
import { INITIAL_ARCADE_PROGRESS, normalizeArcadeProgress, meetArcadeNpc, finishOrbitDuel, finishArcadeMiniGame, canActivateFrequency09, completeFrequency09, revisitStoreAfterVision } from "./arcadeProgress.js";
import { advanceStoreInvestigation, storeInvestigationObjective } from "./recordStoreReturn.js";
import StudioWorkbench from "./StudioWorkbench.jsx";
import StudioSignalAnalyzer from "./StudioSignalAnalyzer.jsx";
import { advanceImpossibleRecording, impossibleRecordingObjective } from "./studioImpossibleRecording.js";
import { HUGO_NPC, loadStudioProgress, saveStudioProgress, missionReady, getStudioDialogueNode, chooseStudioDialogue } from "./studioDialogue.js";
import { loadStudioAssetTransforms } from "./studioAssets.js";
import { loadMasterTapeProgress, saveMasterTapeProgress, advanceMasterTape } from "./masterTapeQuest.js";
import { advanceClubShowQuest, clubShowObjective, loadClubShowQuest, saveClubShowQuest } from "./clubShowQuest.js";
import { ROCK_CLUB_NPCS, ROCK_CLUB_DIALOGUE_NPCS, getRockClubDialogueNode, chooseRockClubDialogue } from "./rockClubDialogue.js";
import { ROCK_CLUB_FRIENDS, loadFriendsProgress, saveFriendsProgress, advanceFriendsProgress } from "./rockClubFriends.js";
import { advanceRikyProgress, loadRikyProgress, saveRikyProgress } from "./rockClubRiky.js";
import { defaultRockClubActorTransform, loadRockClubActorTransforms, saveRockClubActorTransforms } from "./rockClubActors.js";
import { ROCK_CLUB_BAND } from "./rockClubBand.js";
import { ROCK_CLUB_AUDIENCE } from "./rockClubAudience.js";
import { ROCK_CLUB_PROP_ASSETS } from "./rockClubAssets.js";
import { MasterTapeHud, NeonSessionsArchive } from "./MasterTapeUi.jsx";
import UniverseMissionCard from "./UniverseMissionCard.jsx";
import "./masterTapeUi.css";
import "./recordingStudio.css";
import "./rockClub.css";
import "./arcade.css";
import "./frequency09.css";
import "./rooftop.css";
import "./lostShip.css";
import "./parthenon.css";
import "./underworld.css";
import "./cathedral.css";
import "./throne.css";
import "./buenosAires.css";
import "./chapter15.css";
import "./discographyStore.css";
import "./storeInvasion.css";
import "./gameHud.css";

const LazyRecordStoreScene = lazy(() => import("./RecordStoreScene.jsx"));
function RecordStoreScene(props) {
  return <Suspense fallback={<div className="record-store-3d record-store-loading" role="status">Preparando el escenario...</div>}>
    <LazyRecordStoreScene {...props} />
  </Suspense>;
}

export { DISCOGRAPHY_ALBUMS } from "./discographyCatalog.js";

const ARCADE_GAME_CABINETS = { "cabinet-left-1": "pixel", "cabinet-left-2": "orbit", "fight-cabinet": "brawl", "cabinet-left-3": "jungle" };

const ANOMALY_SOUND_URL = new URL("../assets/neonboy-animaciones/club-de-rock/sonido-anomalia.mp3", import.meta.url).href;

const CLUB_DEV_ASSETS = [
  ...ROCK_CLUB_NPCS.map(({ id, name }) => ({ id, label: name })),
  ...ROCK_CLUB_BAND.map(({ id, name, role }) => ({ id, label: `${name} ? ${role}` })),
  ...ROCK_CLUB_AUDIENCE.map(({ id, name }) => ({ id, label: name })),
  ...ROCK_CLUB_PROP_ASSETS,
];

function ClubShowHud({ quest, masterTape, scene, rikyProgress, expanded, onToggle }) {
  const objective = clubShowObjective(quest, masterTape, rikyProgress);
  if (!objective) return null;
  return <UniverseMissionCard className={"club-show-hud club-show-hud--" + scene}
    title={quest.anomalySeen ? "La señal desconocida" : quest.soundcheckStarted ? "Prueba de sonido" : "La credencial del show"}
    kind={quest.anomalySeen ? "signal" : quest.soundcheckStarted ? "sound" : "show"} expanded={expanded} onToggle={onToggle}
    objective={objective}
    details={[
      quest.credentialGranted && "Credencial del Club de Rock",
      quest.soundcheckStarted && `Equipo · ${quest.inspected.length}/3 revisado`,
      scene === "club" && rikyProgress?.rikyFrequencyClueKnown && "Pista · Comparar las señales de las grabaciones y las pantallas.",
    ]} />;
}

export default function DiscographyStore({ onClose, standalone = false, initialSession, gameApiRef, onAutosave, paused = false, onPause }) {
  const [selectedId, setSelectedId] = useState(initialSession?.selectedId ?? DISCOGRAPHY_ALBUMS[0].id);
  const [activeGroup, setActiveGroup] = useState(initialSession?.activeGroup ?? "instrumental");
  const [trackIndex, setTrackIndex] = useState(0);
  const [listening, setListening] = useState(false);
  const [listenerPlayback, setListenerPlayback] = useState("stopped");
  const [listenerPlayRequest, setListenerPlayRequest] = useState(0);
  const [nearby, setNearby] = useState(null);
  const [credits, setCredits] = useState(initialSession?.credits ?? 0);
  const [jukeboxOpen, setJukeboxOpen] = useState(false);
  const [activeVideoIndex, setActiveVideoIndex] = useState(null);
  const [jukeboxPlaying, setJukeboxPlaying] = useState(false);
  const [outsideVideo, setOutsideVideo] = useState(null);
  const [firstPerson, setFirstPerson] = useState(false);
  const [jumping, setJumping] = useState(false);
  const [sidebarTab, setSidebarTab] = useState("listen");
  const [listenerMinimized, setListenerMinimized] = useState(true);
  const [listenerPinned, setListenerPinned] = useState(false);
  const [storyProgress, setStoryProgress] = useState(() => initialSession?.storyProgress ?? loadStoreProgress());
  const [conversation, setConversation] = useState(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryNotice, setInventoryNotice] = useState(null);
  const [activeScene, setActiveScene] = useState(initialSession?.scene ?? "store");
  const [studioMessage, setStudioMessage] = useState(null);
  const [clubMessage, setClubMessage] = useState(null);
  const [arcadeMessage, setArcadeMessage] = useState(null);
  const [frequencyPhase, setFrequencyPhase] = useState("idle");
  const [frequencyClues, setFrequencyClues] = useState([]);
  const [frequencyMessage, setFrequencyMessage] = useState("");
  const frequencyPhaseRef = useRef("idle");
  const frequencyReplayRef = useRef(false);
  const frequencyPlayerRef = useRef(null);
  const frequencySoundRef = useRef(null);
  const frequencyHumRef = useRef(null);
  const frequencyClockRef = useRef({ phase: "idle", remaining: 0, started: 0 });
  const [arcadeProgress, setArcadeProgress] = useState(() => normalizeArcadeProgress(initialSession?.arcadeProgress || INITIAL_ARCADE_PROGRESS));
  const [storeSceneReady, setStoreSceneReady] = useState(false);
  const [storeGhostLoaded, setStoreGhostLoaded] = useState(false);
  const [storeEvent, setStoreEvent] = useState(null);
  const [storeEventLine, setStoreEventLine] = useState(0);
  const [storeMessage, setStoreMessage] = useState(null);
  const storeEventRef = useRef({ type: null, age: 0 });
  const storeHumRef = useRef(null);
  const arcadeProgressRef = useRef(arcadeProgress);
  arcadeProgressRef.current = arcadeProgress;
  const [arcadeGameId, setArcadeGameId] = useState(null);
  const gameOpen = Boolean(arcadeGameId);
  const [clubNotice, setClubNotice] = useState(null);
  const [concertPhase, setConcertPhase] = useState("idle");
  const [concertRun, setConcertRun] = useState(0);
  const [concertError, setConcertError] = useState(false);
  const [concertTransforms, setConcertTransforms] = useState(loadConcertTransforms);
  const [concertMotion, setConcertMotion] = useState(loadConcertMotion);
  const [concertPose, setConcertPose] = useState(loadConcertPose);
  const concertPoseRef = useRef(concertPose);
  concertPoseRef.current = concertPose;
  const concertMotionRef = useRef(concertMotion);
  concertMotionRef.current = concertMotion;
  const motionPlaybackOffsetsRef = useRef({});
  const [motionRecording, setMotionRecording] = useState(null);
  const [motionCursor, setMotionCursor] = useState(0);
  const [concertCameraMode, setConcertCameraMode] = useState("auto");
  const [concertEditor, setConcertEditor] = useState(CLOSED_CONCERT_EDITOR);
  const concertTransformsRef = useRef(concertTransforms);
  concertTransformsRef.current = concertTransforms;
  const [studioWorkbench, setStudioWorkbench] = useState(null);
  const [studioExpandedMission, setStudioExpandedMission] = useState(null);
  const [studioAnalyzerOpen, setStudioAnalyzerOpen] = useState(false);
  const [studioAnomalyPhase, setStudioAnomalyPhase] = useState("idle");
  const [studioAnomalyStep, setStudioAnomalyStep] = useState(0);
  const studioAnomalyRef = useRef({ phase: "idle", age: 0 });
  const [studioAlbumId, setStudioAlbumId] = useState(null);
  const [studioProgress, setStudioProgress] = useState(() => initialSession?.studioProgress ?? loadStudioProgress());
  const [masterTape, setMasterTape] = useState(() => initialSession?.masterTape ?? loadMasterTapeProgress());
  const [clubQuest, setClubQuest] = useState(() => initialSession?.clubQuest ?? loadClubShowQuest());
  const clubQuestRef = useRef(clubQuest);
  clubQuestRef.current = clubQuest;
  const [rikyProgress, setRikyProgress] = useState(() => initialSession?.rikyProgress ?? loadRikyProgress());
  const [friendsProgress, setFriendsProgress] = useState(() => initialSession?.friendsProgress ?? loadFriendsProgress());
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [studioTransforms, setStudioTransforms] = useState(() => loadStudioAssetTransforms());
  const [clubTransforms, setClubTransforms] = useState(() => loadRockClubActorTransforms());
  const [arcadeTransforms, setArcadeTransforms] = useState(loadArcadeTransforms);
  const [rooftopTransforms, setRooftopTransforms] = useState(loadRooftopTransforms);
  const [lostShipTransforms, setLostShipTransforms] = useState(loadLostShipTransforms);
  const [rooftopProgress, setRooftopProgress] = useState(() => normalizeRooftopProgress(initialSession?.rooftopProgress || INITIAL_ROOFTOP_PROGRESS, initialSession?.studioProgress?.rooftopClueKnown));
  const [rooftopPuzzle, setRooftopPuzzle] = useState(null);
  const [lostShipProgress, setLostShipProgress] = useState(() => normalizeLostShipProgress(initialSession?.lostShipProgress || INITIAL_LOST_SHIP_PROGRESS, initialSession?.rooftopProgress?.missionCompleted));
  const [lostShipPanel, setLostShipPanel] = useState(null);
  const [orbStatus, setOrbStatus] = useState({ phase: "ready", cooldown: 0 });
  const orbApiRef = useRef(null);
  const [lostShipMessage, setLostShipMessage] = useState(null);
  const [lostShipTransition, setLostShipTransition] = useState(false);
  const lostShipEffectRef = useRef(null);
  const lostShipProgressRef = useRef(lostShipProgress);
  lostShipProgressRef.current = lostShipProgress;
  const [parthenonProgress, setParthenonProgress] = useState(() => normalizeParthenonProgress(initialSession?.parthenonProgress, initialSession?.lostShipProgress?.orbReceiverActivated));
  const parthenonProgressRef = useRef(parthenonProgress);
  parthenonProgressRef.current = parthenonProgress;
  const [parthenonPanel, setParthenonPanel] = useState(null);
  const [matrixProgress,setMatrixProgress]=useState(()=>normalizeMatrixProgress(initialSession?.matrixProgress,initialSession?.parthenonProgress?.frequencyFragment02Analyzed));
  const matrixProgressRef=useRef(matrixProgress);matrixProgressRef.current=matrixProgress;
  const [storeInvasionProgress,setStoreInvasionProgress]=useState(()=>normalizeStoreInvasionProgress(initialSession?.storeInvasionProgress,Boolean(initialSession?.matrixProgress?.archiveRead&&(initialSession?.matrixProgress?.returnedHome||initialSession?.scene==="store"))));
  const storeInvasionProgressRef=useRef(storeInvasionProgress);storeInvasionProgressRef.current=storeInvasionProgress;
  const [chapter10Progress,setChapter10Progress]=useState(()=>normalizeChapter10Progress(initialSession?.chapter10Progress,Boolean(initialSession?.storeInvasionProgress?.bossDefeated)));
  const chapter10ProgressRef=useRef(chapter10Progress);chapter10ProgressRef.current=chapter10Progress;
  const [underworldProgress,setUnderworldProgress]=useState(()=>normalizeUnderworldProgress(initialSession?.underworldProgress,Boolean(initialSession?.chapter10Progress?.chapterCompleted)));
  const underworldProgressRef=useRef(underworldProgress);underworldProgressRef.current=underworldProgress;
  const [underworldMessage,setUnderworldMessage]=useState(null);
  const [underworldResetOpen,setUnderworldResetOpen]=useState(false);
  const [cathedralResetOpen,setCathedralResetOpen]=useState(false);
  const [cathedralResetKey,setCathedralResetKey]=useState(0);
  const [cathedralProgress,setCathedralProgress]=useState(()=>normalizeCathedralProgress(initialSession?.cathedralProgress,Boolean(initialSession?.underworldProgress?.completed)));
  const cathedralProgressRef=useRef(cathedralProgress);cathedralProgressRef.current=cathedralProgress;
  const [cathedralMessage,setCathedralMessage]=useState(null);
  const [cathedralDialogue,setCathedralDialogue]=useState(null);
  const [cathedralFinalOpen,setCathedralFinalOpen]=useState(false);
  const [cathedralDiaryOpen,setCathedralDiaryOpen]=useState(false);
  const [cathedralTransition,setCathedralTransition]=useState(false);
  const [cathedralFeedback,setCathedralFeedback]=useState(null);
  const [cathedralCinema,setCathedralCinema]=useState(null);
  const [cathedralReveal,setCathedralReveal]=useState(false);
  const [cathedralSequenceSkip,setCathedralSequenceSkip]=useState(0);
  const [throneProgress,setThroneProgress]=useState(()=>normalizeThroneProgress(initialSession?.throneProgress,Boolean(initialSession?.cathedralProgress?.completed)));
  const throneProgressRef=useRef(throneProgress);throneProgressRef.current=throneProgress;
  const [throneMessage,setThroneMessage]=useState(null);
  const [throneDialogue,setThroneDialogue]=useState(null);
  const [throneDiaryOpen,setThroneDiaryOpen]=useState(false);
  const [throneFinalOpen,setThroneFinalOpen]=useState(false);
  const [throneReady,setThroneReady]=useState(false);
  const [throneResetKey,setThroneResetKey]=useState(0);
  const [cityProgress,setCityProgress]=useState(()=>normalizeBuenosAiresProgress(initialSession?.cityProgress,Boolean(initialSession?.throneProgress?.completed)));
  const cityProgressRef=useRef(cityProgress);cityProgressRef.current=cityProgress;
  const [chapter15Progress,setChapter15Progress]=useState(()=>normalizeChapter15Progress(initialSession?.chapter15Progress,Boolean(initialSession?.cityProgress?.completed)));
  const [chapter16Progress,setChapter16Progress]=useState(()=>normalizeChapter16Progress(initialSession?.chapter16Progress,Boolean(initialSession?.chapter15Progress?.completed)));
  const chapter16ProgressRef=useRef(chapter16Progress);chapter16ProgressRef.current=chapter16Progress;
  const chapter16PlayerRef=useRef(initialSession?.positions?.["chapter16-heart"] ?? null);
  const [chapter16Panel,setChapter16Panel]=useState(()=>initialSession?.scene==="chapter16-heart" && !initialSession?.chapter16Progress?.introSeen ? {kind:"intro",index:0} : null);
  const [chapter16Notice,setChapter16Notice]=useState(null);
  const [chapter16DiaryOpen,setChapter16DiaryOpen]=useState(false);
  const [chapter16EndingOpen,setChapter16EndingOpen]=useState(false);
  const [chapter16Closing,setChapter16Closing]=useState(false);
  const [chapter16CameraSkip,setChapter16CameraSkip]=useState(0);
  const epiloguePlayerRef=useRef(initialSession?.positions?.["epilogue-store"] ?? null);
  const [epiloguePanel,setEpiloguePanel]=useState(()=>initialSession?.scene==="epilogue-store" && !initialSession?.chapter16Progress?.epilogueSeen ? {kind:"arrival",index:0} : null);
  const [epilogueFinale,setEpilogueFinale]=useState(false);
  const [epilogueCreditsOpen,setEpilogueCreditsOpen]=useState(false);
  const chapter16MusicRef=useRef(null);
  const chapter15ProgressRef=useRef(chapter15Progress);chapter15ProgressRef.current=chapter15Progress;
  const [chapter15Panel,setChapter15Panel]=useState(()=>initialSession?.scene==="chapter15-studio"&&!initialSession?.chapter15Progress?.arrived?{kind:"arrival",index:0}:null);
  const [chapter15Notice,setChapter15Notice]=useState(null);
  const [chapter15ReadyScene, setChapter15ReadyScene] = useState(null);
  const [chapter15Guide, setChapter15Guide] = useState(null);
  const diaryTask = chapter15DiaryTask(chapter15Progress);
  const [chapter15RevealReady,setChapter15RevealReady]=useState(false);
  const [chapter15InvokeReady,setChapter15InvokeReady]=useState(false);

  const chapter15AudioRef=useRef(null);
  const [chapter15AudioMuted,setChapter15AudioMuted]=useState(() => {
    try { return localStorage.getItem(CHAPTER15_AUDIO_MUTE_KEY) === "true"; } catch { return false; }
  });
  useEffect(() => {
    if (!activeScene.startsWith("chapter15-")) return undefined;
    const audio=createChapter15Audio({ ambient: true });
    chapter15AudioRef.current=audio;
    return () => { audio.dispose(); if (chapter15AudioRef.current === audio) chapter15AudioRef.current=null; };
  }, [activeScene]);
  useEffect(() => {
    const audio = chapter15AudioRef.current;
    if (!audio) return;
    audio.update({ progress: chapter15Progress, paused: paused || mapOpen || inventoryOpen,
      muted: chapter15AudioMuted, dialogue: Boolean(CHAPTER15_DIALOGUES[chapter15Panel?.kind]) || chapter15Panel?.kind === "diary",
      playingMedia: jukeboxOpen || activeVideoIndex !== null });
    // Entry already follows Play/Continue. Gesture listeners also handle browsers
    // that require a fresh touch before resuming Web Audio.
    if (navigator.userActivation?.hasBeenActive) audio.unlock();
  }, [activeScene, chapter15Progress, paused, mapOpen, inventoryOpen, chapter15AudioMuted, chapter15Panel, jukeboxOpen, activeVideoIndex]);
  function toggleChapter15Audio() {
    const muted = !chapter15AudioMuted;
    setChapter15AudioMuted(muted);
    try { localStorage.setItem(CHAPTER15_AUDIO_MUTE_KEY, String(muted)); } catch { /* Session preference still works. */ }
    chapter15AudioRef.current?.update({ muted });
    if (!muted) chapter15AudioRef.current?.unlock();
  }
  function playChapter15Resonance() {
    const audio=chapter15AudioRef.current;
    audio?.unlock(); audio?.play();
  }

  const [cityIntro,setCityIntro]=useState(()=>initialSession?.scene==="buenos-aires-2049" && !initialSession?.cityProgress?.introSeen ? -1 : null);
  const [cityNotice,setCityNotice]=useState(null);
  const [cityFuegoPanel,setCityFuegoPanel]=useState(null);
  const [cityFlight,setCityFlight]=useState(null);
  const cityFlightApiRef=useRef(null);
  const [cityDialogue,setCityDialogue]=useState(null);
  const [citySequenceLine,setCitySequenceLine]=useState(null);
  const [cityFeedback,setCityFeedback]=useState(null);
  const [cityVehicleLine,setCityVehicleLine]=useState(null);
  const [cityDiaryOpen,setCityDiaryOpen]=useState(false);
  const [cityInterference,setCityInterference]=useState(false);
  const [cityCombatHint,setCityCombatHint]=useState(null);
  const [underworldDialogue,setUnderworldDialogue]=useState(null);
  const underworldDialogueRef=useRef(null);
  const [underworldSceneReady,setUnderworldSceneReady]=useState(false);
  const underworldAmbientAgeRef=useRef(0);
  const underworldAmbientPositionRef=useRef(null);
  const underworldAmbientNextRef=useRef(100+Math.random()*60);
  const underworldAmbientLastRef=useRef(null);
  const underworldSentinelEncounterRef=useRef(0);
  const underworldLine=underworldDialogue ? UNDERWORLD_DIALOGUES[UNDERWORLD_SEQUENCES[underworldDialogue.key].ids[underworldDialogue.index]] : null;
  const cathedralLine=cathedralDialogue ? CATHEDRAL_DIALOGUES[cathedralDialogue.type][cathedralDialogue.index] : null;
  const throneLine=throneDialogue ? THRONE_DIALOGUES[throneDialogue.type]?.[throneDialogue.index] : null;
  const [chapter10Sequence,setChapter10Sequence]=useState(null);
  const [chapter10PuzzleError,setChapter10PuzzleError]=useState(false);
  const [invasionPanel,setInvasionPanel]=useState(null);
  const [invasionCrateHeld,setInvasionCrateHeld]=useState(false);
  const [invasionNotice,setInvasionNotice]=useState(null);
  const [matrixPanel,setMatrixPanel]=useState(null);
  const [matrixMessage,setMatrixMessage]=useState(null);
  const [matrixCinematic,setMatrixCinematic]=useState(null);
  const [matrixBossStatus,setMatrixBossStatus]=useState({phase:"idle",health:MATRIX_HEALTH.boss,maxHealth:MATRIX_HEALTH.boss,nodes:[false,false,false]});
  const matrixBossHudRef=useRef(null);
  const [matrixTransforms,setMatrixTransforms]=useState(loadMatrixTransforms);
  const matrixTransformsRef=useRef(matrixTransforms);matrixTransformsRef.current=matrixTransforms;
  const matrixAssetApiRef=useRef(null);
  const matrixPlayerRef=useRef(matrixSafePlayerSnapshot(initialSession?.positions?.matrix??null,matrixProgress,matrixTransforms["checkpoint-security"]?.position));
  const [parthenonTransforms, setParthenonTransforms] = useState(loadParthenonTransforms);
  const parthenonTransformsRef = useRef(parthenonTransforms);
  parthenonTransformsRef.current = parthenonTransforms;
  const [parthenonMessage, setParthenonMessage] = useState(null);
  const [parthenonBossStatus, setParthenonBossStatus] = useState({ phase: "idle", health: 6, maxHealth: 6, petrification: 0, phaseNumber: 1 });
  const parthenonBossApiRef = useRef(null);
  const [combatHearts, setCombatHearts] = useState(initialSession?.combatHearts ?? 3);
  useEffect(() => {
    if (activeScene !== "chapter16-heart") return undefined;
    const music = createChapter16Music(); chapter16MusicRef.current = music; music.unlock();
    return () => { music.dispose(); if (chapter16MusicRef.current === music) chapter16MusicRef.current = null; };
  }, [activeScene]);
  useEffect(() => {
    if (activeScene !== "chapter16-heart") return;
    chapter16MusicRef.current?.setStage(chapter16Progress.defeated ? "contained" : chapter16Progress.anomalyAwake ? "resolution" : chapter16Progress.bossIntroduced ? "combat" : "exploration",
      paused || mapOpen || inventoryOpen || Boolean(chapter16Panel) || combatHearts === 0);
  }, [activeScene, chapter16Progress.defeated, chapter16Progress.anomalyAwake, chapter16Progress.bossIntroduced, paused, mapOpen, inventoryOpen, chapter16Panel, combatHearts]);

  const combatHeartsRef = useRef(combatHearts);
  combatHeartsRef.current = combatHearts;
  const [damageTick, setDamageTick] = useState(0);
  const [combatRetryKey, setCombatRetryKey] = useState(0);
  useEffect(()=>{
    if(activeScene!=="matrix")return;
    const safe=matrixSafePlayerSnapshot(matrixPlayerRef.current,matrixProgressRef.current,matrixTransformsRef.current["checkpoint-security"]?.position);
    if(safe===matrixPlayerRef.current)return;
    matrixPlayerRef.current=safe;
    setMatrixMessage("CHECKPOINT / SEGURIDAD");
    setCombatRetryKey(key=>key+1);
  },[activeScene,matrixProgress.eliteDefeated]);
  const combatInvulnerableUntil = useRef(0);
  const parthenonPlayerRef = useRef(initialSession?.positions?.parthenon ?? null);
  const [devCombatSettings, setDevCombatSettings] = useState(() => ({...HOPLITE_CONFIG}));
  const [rooftopMessage, setRooftopMessage] = useState(null);
  const [rooftopPhase, setRooftopPhase] = useState(() => initialSession?.scene === "rooftop" ? !initialSession?.rooftopProgress?.introSeen ? "intro" : initialSession?.rooftopProgress?.frequencyDecoded && !initialSession?.rooftopProgress?.safeReached ? "danger" : initialSession?.rooftopProgress?.safeReached && !initialSession?.rooftopProgress?.anomalySeen ? "anomaly" : "idle" : "idle");
  const [rooftopPhaseAge, setRooftopPhaseAge] = useState(0);
  const rooftopProgressRef = useRef(rooftopProgress);
  rooftopProgressRef.current = rooftopProgress;
  const [encounterMessage, setEncounterMessage] = useState(null);
  const [dancingSkeleton, setDancingSkeleton] = useState(null);
  const [mapUnlocks] = useState(() => initialSession?.mapUnlocks ?? []);
  const creditsRef = useRef(initialSession?.credits ?? 0);
  const gameSnapshotRef = useRef(null);
  const openMapRef = useRef(null);
  const jukeboxPlayerRef = useRef(null);
  const scenePlayerRef = useRef(null);
  const playbackRef = useRef({ seconds: 0, playing: true });
  const storeRef = useRef(null);
  const closeRef = useRef(null);
  const mapReturnFocusRef = useRef(null);
  const inventoryReturnFocusRef = useRef(null);
  const inventorySeenRef = useRef(null);
  const pendingInventoryNoticesRef = useRef([]);
  const storePlayerRef = useRef(initialSession?.positions?.store ?? null);
  const studioPlayerRef = useRef(initialSession?.positions?.studio ?? null);
  const clubPlayerRef = useRef(initialSession?.positions?.club ?? null);
  const arcadePlayerRef = useRef(initialSession?.positions?.arcade ?? null);
  const rooftopPlayerRef = useRef(initialSession?.positions?.rooftop ?? null);
  const lostShipPlayerRef = useRef(initialSession?.positions?.["lost-ship"] ?? null);
  const underworldPlayerRef = useRef(initialSession?.positions?.underworld ?? null);
  const cathedralPlayerRef = useRef(initialSession?.positions?.cathedral ?? null);
  const thronePlayerRef = useRef(initialSession?.positions?.["abyss-throne"] ?? null);
  const cityPlayerRef = useRef(initialSession?.positions?.["buenos-aires-2049"] ?? null);
  const chapter15StudioPlayerRef = useRef(initialSession?.positions?.["chapter15-studio"] ?? null);
  const chapter15StorePlayerRef = useRef(initialSession?.positions?.["chapter15-store"] ?? null);
  const lostShipTransformsRef = useRef(lostShipTransforms);
  lostShipTransformsRef.current = lostShipTransforms;
  const lostShipAssetApiRef = useRef(null);
  const studioTransformsRef = useRef(studioTransforms);
  studioTransformsRef.current = studioTransforms;
  const studioAssetApiRef = useRef(null);
  const arcadeTransformsRef = useRef(arcadeTransforms);
  arcadeTransformsRef.current = arcadeTransforms;
  const arcadeAssetApiRef = useRef(null);
  const rooftopTransformsRef = useRef(rooftopTransforms);
  rooftopTransformsRef.current = rooftopTransforms;
  const rooftopAssetApiRef = useRef(null);
  const clubTransformsRef = useRef(clubTransforms);
  clubTransformsRef.current = clubTransforms;
  const clubAssetApiRef = useRef(null);
  const jasonAttemptsRef = useRef(0);
  const encounterTimerRef = useRef(null);
  const danceTimerRef = useRef(null);
  const specialAudioRef = useRef(null);
  const concertTokenRef = useRef(0);
  const concertIntroTimerRef = useRef(null);
  const concertEndingRef = useRef(false);
  const concertEffectRef = useRef({ phase: "idle", elapsed: 0 });
  const anomalyAudioRef = useRef(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const album = DISCOGRAPHY_ALBUMS.find((entry) => entry.id === selectedId) || DISCOGRAPHY_ALBUMS[0];
  const tracks = album.tracks;
  const visibleAlbums = DISCOGRAPHY_ALBUMS.filter((entry) => entry.group === activeGroup);
  const nearbyAlbum = nearby?.kind === "album" ? DISCOGRAPHY_ALBUMS.find((entry) => entry.id === nearby.id) : null;
  const currentTrack = listening ? tracks[trackIndex] : null;
  const listenerStatus = !currentTrack ? "STANDBY" : ({ playing: "ON AIR", paused: "PAUSA", stopped: "STOP", ready: "LISTO", native: "VIDEO" })[listenerPlayback] || "CARGANDO";
  const roxyPlaying = jukeboxOpen ? jukeboxPlaying : Boolean(outsideVideo?.playing);
  const inventoryItems = useMemo(() => getUniverseInventory({ masterTape, clubQuest, storyProgress, credits, rooftopProgress, lostShipProgress, parthenonProgress, matrixProgress, cityProgress, chapter15Progress, chapter16Progress }),
    [masterTape, clubQuest, storyProgress, credits, rooftopProgress, lostShipProgress, parthenonProgress, matrixProgress, cityProgress, chapter15Progress, chapter16Progress]);
  const storeInvaded = Boolean(matrixProgress.archiveRead && (matrixProgress.returnedHome || activeScene === "store"));
  const storeAltered = arcadeProgress.recordStoreFutureVisionSeen || storeInvaded;
  const dialogueContext = { masterTape, clubQuest, credits,
    currentSong: currentTrack?.name || (outsideVideo?.playing ? outsideVideo.title : null),
    currentAlbum: currentTrack ? album.name : null, recordStoreAltered: storeAltered,
    storeInvestigation: arcadeProgress, storeInvaded, storeInvasionProgress };
  const friendsContext = {
    signalKnown: masterTape.phase === "complete" && rikyProgress.signalKnown,
    recitalCompleted: clubQuest.recitalCompleted === true,
    anomalySeen: clubQuest.anomalySeen === true,
    rikyNearby: Math.hypot((clubTransforms.riky?.position?.[0] ?? 99) - ROCK_CLUB_FRIENDS_TABLE.x,
      (clubTransforms.riky?.position?.[2] ?? 99) - ROCK_CLUB_FRIENDS_TABLE.z) < 4,
  };
  const conversationNpc = conversation && (conversation.npc === "hugo" ? HUGO_NPC :
    ROCK_CLUB_DIALOGUE_NPCS.find((entry) => entry.id === conversation.npc) || ARCADE_NPCS.find((entry) => entry.id === conversation.npc) || STORE_NPCS.find((entry) => entry.id === conversation.npc));
  const conversationNode = conversation && (conversation.npc === "hugo"
    ? getStudioDialogueNode(conversation.nodeId, studioProgress, masterTape, clubQuest, { ghostSeen: arcadeProgress.recordStoreGhostSeen })
    : ROCK_CLUB_DIALOGUE_NPCS.some((entry) => entry.id === conversation.npc)
      ? getRockClubDialogueNode(conversation.npc, conversation.nodeId, clubQuest, storyProgress, rikyProgress, masterTape, friendsProgress, friendsContext)
      : ARCADE_NPCS.some((entry) => entry.id === conversation.npc)
        ? getArcadeDialogueNode(conversation.npc, conversation.nodeId, arcadeProgress, clubQuest.anomalySeen)
        : getStoreDialogueNode(conversation.npc, conversation.nodeId, storyProgress, dialogueContext));
  const unlockedScenarios = [...new Set([
    ...mapUnlocks.filter((id) => (id !== "rock-club" || clubQuest.credentialGranted) && (id !== "abyss-throne" || cathedralProgress.completed) && (id !== "buenos-aires-2049" || throneProgress.completed)),
    ...(masterTape.phase === "new" ? [] : ["recording-studio"]),
    ...(clubQuest.credentialGranted ? ["rock-club"] : []),
    ...(clubQuest.anomalySeen ? ["arcade-1999"] : []),
    ...(studioProgress.rooftopClueKnown ? ["neonboy-rooftop"] : []),
    ...(lostShipProgress.linkActivated ? ["lost-ship"] : []),
    ...(lostShipProgress.orbReceiverActivated ? ["parthenon"] : []),
    ...(parthenonProgress.frequencyFragment02Analyzed ? ["matrix"] : []),
    ...(chapter10Progress.chapterCompleted ? ["underworld"] : []),
    ...(underworldProgress.completed ? ["cathedral"] : []),
    ...(cathedralProgress.completed ? ["abyss-throne"] : []),
    ...(throneProgress.completed ? ["buenos-aires-2049"] : []),
     ...(cityProgress.completed ? ["chapter15-studio"] : []),
     ...(chapter15Progress.tapeTaken ? ["chapter15-store"] : []),
     ...(chapter15Progress.chapter16Unlocked ? ["chapter16-heart"] : []),
  ])];
  const clubNoticePanel = clubNotice && <div className="club-unlock-notice" role="status">
    <strong>{clubNotice}</strong><button type="button" onClick={() => setClubNotice(null)} aria-label="Cerrar aviso del club">×</button>
  </div>;
  const studioMissionStep = !studioProgress.studioComputerUnlocked ? "Hablá con Hugo sobre la computadora" :
    !studioProgress.computerExplored ? "Explorá una sesión en la PC" :
      !studioProgress.consoleExplored ? "Examiná un canal de la consola" :
        !studioProgress.missionComplete ? "Volvé a hablar con Hugo" : "Misión completada";

  const studioChapterObjective = impossibleRecordingObjective(arcadeProgress.recordStoreGhostSeen, studioProgress);

  function advanceStudioChapter(event) {
    setStudioProgress((progress) => advanceImpossibleRecording(progress, event, arcadeProgressRef.current.recordStoreGhostSeen));
  }

  function commitRooftop(event, payload) {
    const previous = rooftopProgressRef.current;
    const next = advanceRooftopProgress(previous, event, payload);
    rooftopProgressRef.current = next;
    setRooftopProgress(next);
    if (event === "switch" && !next.powerRestored && next.switches.length === 0 && previous.switches.length > 0) setRooftopMessage("El diagrama se reinició. Seguí el orden Luna, Rayo, Antena.");
    if (event === "decode" && next.frequencyDecoded && !previous.frequencyDecoded) {
      setRooftopPuzzle(null);
      setRooftopMessage("SEÑAL IDENTIFICADA · ORIGEN DESCONOCIDO · PATRÓN 09");
      setRooftopPhaseAge(0);
      setRooftopPhase("danger");
    }
    if (event === "collect" && next.transmissionCollected) {
      setRooftopPuzzle(null);
      setRooftopMessage("MISIÓN COMPLETADA · LA TRANSMISIÓN DEL ABISMO · Hugo tiene que ver esto.");
    }
    return next;
  }
  useEffect(() => {
    if (!lostShipTransition) return undefined;
    const timer = window.setTimeout(() => setLostShipTransition(false), 1350);
    return () => window.clearTimeout(timer);
  }, [lostShipTransition]);

  function commitLostShip(event, payload) {
    const before = lostShipProgressRef.current;
    const next = advanceLostShipProgress(before, event, payload);
    lostShipProgressRef.current = next;
    setLostShipProgress(next);
    if (event === "access-open" && next.accessGranted && !before.accessGranted) setLostShipMessage("ACCESO CONCEDIDO · El pasillo central quedó abierto.");
    if (event === "circuit-restore" && next.powerRestored && !before.powerRestored) { lostShipEffectRef.current = { type: "reactor", until: performance.now() + 2600 }; setLostShipMessage("ENERGÍA PRINCIPAL RESTABLECIDA · La pantalla reprodujo un grito distorsionado y se cortó."); }
    if (event === "navigation-restore" && next.navigationRestored && !before.navigationRestored) { lostShipEffectRef.current = { type: "bridge", until: performance.now() + 2600 }; setLostShipMessage("REGISTRO 01 RECUPERADO · Un templo antiguo cruzó las pantallas durante un segundo."); }
    if (event === "archive-open" && next.archiveRecovered && !before.archiveRecovered) setLostShipMessage("PUERTA 01 COMPLETADA - Orbe Neon desbloqueado. El Viajero detectó una cámara de resonancia junto al puente.");
    return next;
  }
  useEffect(() => {
    if (activeScene === "lost-ship" && lostShipProgress.orbUnlocked && !lostShipProgress.orbAnnouncementSeen && !lostShipPanel)
      setLostShipPanel("orb");
  }, [activeScene, lostShipProgress.orbUnlocked, lostShipProgress.orbAnnouncementSeen, lostShipPanel]);
  function onOrbHit(target) {
    if (target.kind === "orb-node") {
      const before = lostShipProgressRef.current;
      const next = commitLostShip("orb-node-hit", target.index);
      if (!before.orbNodes[target.index])
        setLostShipMessage(next.orbDoorOpen ? "TRES NODOS ACTIVOS - La compuerta de la cámara de resonancia se abrió." : "NODO " + (target.index + 1) + " ACTIVO - " + next.orbNodes.filter(Boolean).length + "/3");
    } else if (target.kind === "orb-enemy") {
      const next = commitLostShip("orb-enemy-hit");
      setLostShipMessage(next.orbEnemyDefeated ? "ECO DE FRECUENCIA DISUELTO - El receptor de PUERTA 02 espera una carga." : "ECO IMPACTADO - Resistencia restante: " + next.orbEnemyHealth + "/3");
    } else if (target.kind === "orb-receiver") {
      const before = lostShipProgressRef.current;
      const next = commitLostShip("orb-receiver-hit");
      if (!before.orbReceiverActivated && next.orbReceiverActivated)
        setLostShipMessage("PUERTA 02 - ENLACE ESTABILIZADO. La coordenada quedó registrada en el diario.");
    }
  }
  function commitParthenon(event, payload) {
    const before = parthenonProgressRef.current;
    const next = advanceParthenonProgress(before, event, payload, lostShipProgressRef.current.orbReceiverActivated);
    parthenonProgressRef.current = next;
    setParthenonProgress(next);
    return next;
  }
  function onParthenonEvent(event) {
    const before = parthenonProgressRef.current;
    const next = ["wake", "medusa-seen", "cursed-hoplite-wake", "medusa-start", "medusa-defeat"].includes(event) ? commitParthenon(event) : before;
    if (event === "cursed-hoplite-wake" && !before.cursedHopliteAwake) setParthenonMessage("NEONBOY: Bueno... otra estatua que se mueve. ¡Pará, flaco! ¡Ni siquiera estoy armado! Tengo la pelotita. Algo es algo.");
    if (event === "medusa-start") setParthenonMessage(null);
    if (event === "medusa-phase-2") setParthenonMessage("MEDUSA / FASE 2: se mueve entre los altares y lanza descargas por el suelo.");
    if (event === "medusa-phase-3") setParthenonMessage("MEDUSA / FASE 3: esperá a que termine su mirada y lanzá el Orbe cuando abra la defensa. Podés usar los reflectores para alcanzarla.");
    if (event === "medusa-rejected") setParthenonMessage("El Orbe rebota en su defensa. Esperá a que termine la mirada para atacar.");
    if (event === "medusa-defeat" && !before.medusaBossDefeated) setParthenonMessage("NEONBOY: Bueno... ¡esa sí que fue complicada! Espero que no haya otra hermana esperándome afuera. ¿Qué es eso en el altar?");
    if (event === "wake" && !before.hopliteAwake && next.hopliteAwake)
      setParthenonMessage("NEONBOY: ¿En serio? ¿Ahora las estatuas también me quieren matar? USÁ EL ORBE NEÓN PARA DEFENDERTE.");
    if (event === "medusa-seen" && !before.medusaFirstEncounterSeen && next.medusaFirstEncounterSeen)
      setParthenonMessage("NEONBOY: Estas estatuas son demasiado realistas... No me gusta nada esto.");
  }
  function onParthenonOrbHit(target) {
    const before = parthenonProgressRef.current;
    if (target.kind === "parthenon-destructible") { commitParthenon("urn-hit"); setParthenonMessage("La vasija se quebró bajo la descarga del Orbe."); }
    if (target.kind === "parthenon-enemy") {
      const next = commitParthenon("hoplite-hit");
      setParthenonMessage(next.hopliteHealth === 0 ? "ESTATUA DERROTADA. NEONBOY: Bueno... parece que la pelotita funciona." : "ESTATUA IMPACTADA · resistencia " + next.hopliteHealth + "/" + HOPLITE_CONFIG.health);
    }
    if (target.kind === "parthenon-cursed-hoplite") {
      const next = commitParthenon("cursed-hoplite-hit");
      setParthenonMessage(next.cursedHopliteHealth === 0 ? "NEONBOY: Definitivamente Grecia no era un destino turístico tranquilo." : "HOPLITA MALDITO - resistencia " + next.cursedHopliteHealth + "/4");
    }
    if (target.kind === "parthenon-guardian") {
      const next = commitParthenon("guardian-hit", target.id);
      setParthenonMessage(next.guardianPuzzleCompleted ? "LOS TRES GUARDIANES RESPONDEN · La puerta de piedra se abre." : next.guardianSequence.length === 0 && before.guardianSequence.length > 0 ? "El orden no coincide. El mecanismo se reinició." : "Guardianes: " + next.guardianSequence.length + "/3");
    }
    if (target.kind === "parthenon-mirror" && !target.reflect) {
      const next = commitParthenon("mirror-hit", target.index);
      setParthenonMessage(next.mirrors.every(Boolean) ? "DOS REFLECTORES CARGADOS · Buscá el ángulo para dirigir el Orbe." : "REFLECTOR " + (target.index + 1) + " CARGADO");
    }
    if (target.kind === "parthenon-reflection") {
      const next = commitParthenon("reflection-hit");
      if (next.reflectionPuzzleCompleted) setParthenonMessage("RECEPTOR ACTIVADO · El santuario interior se abre.");
    }
    if (target.kind === "parthenon-seal") {
      const next = commitParthenon("seal-hit", target.id);
      setParthenonMessage(next.templeSealsCompleted ? "TRES SELLOS ACTIVOS · La inscripción del altar despierta." : next.sealSequence.length === 0 && before.sealSequence.length > 0 ? "Los sellos se apagaron. Revisá las tres pistas." : "Sellos: " + next.sealSequence.length + "/3");
    }
  }
  function positionMatrixBossHud({x,y,visible}){
    const node=matrixBossHudRef.current;
    if(!node)return;
    node.style.visibility=visible?'visible':'hidden';
    if(!visible)return;
    const viewportHeight=storeRef.current?.clientHeight||window.innerHeight;
    node.style.left=x+'%';
    node.style.top=Math.min(viewportHeight-55,Math.max(178,y*viewportHeight/100))+'px';
    node.style.transform=x>72?'translate(calc(-100% - 72px), -50%)':'translate(72px, -50%)';
  }
  function commitMatrix(event,value){
    const before=matrixProgressRef.current;
    const next=advanceMatrixProgress(before,event,value,parthenonProgressRef.current.frequencyFragment02Analyzed);
    matrixProgressRef.current=next;setMatrixProgress(next);
    if(event==="bridge-node")setMatrixMessage(next.bridgeOpen?"PUENTE RECONSTRUIDO / El Archivo se abre.":next.bridgeSequence.length?"NODO "+next.bridgeSequence.length+"/3 ACTIVADO":"La secuencia se reinició. Buscá ORIGEN, ECO, ENLACE.");
    if(event==="memory-select")setMatrixMessage(next.memoryOpen?"MEMORIA RECONSTRUIDA / Avanzá al Taller.":next.memorySequence.length?"RECUERDO "+next.memorySequence.length+"/3 REGISTRADO":"Orden incorrecto. Volvé al recital.");
    if(event==="block-move")setMatrixMessage(next.blocksOpen?"LAS PLACAS RESPONDEN / El taller se abre.":"Bloque reubicado. Revisá las placas.");
    if(event==="heavy-hit")setMatrixMessage(next.heavyDefeated?"ROBOT PESADO DERROTADO / El Núcleo se abre.":before.containerOnPlate&&before.coolant.every(Boolean)?"SOBRECARGA / Impacto doble · resistencia "+next.heavyHealth+"/"+MATRIX_HEALTH.heavy:"IMPACTO DEL ORBE / Resistencia "+next.heavyHealth+"/"+MATRIX_HEALTH.heavy+". Los refrigerantes duplican el daño.");
    if(event==="boss-start"&&!before.bossStarted&&next.bossStarted)setMatrixCinematic("intro");
    if((event==="boss-hit"||event==="boss-node")&&next.bossDefeated&&!before.bossDefeated)setMatrixCinematic("defeat");
    if(event==="boss-hit")setMatrixMessage(next.bossDefeated?"NEON EVIL DERROTADO / Consultá el Archivo Central.":"NEON EVIL · resistencia "+next.bossHealth+"/"+MATRIX_HEALTH.boss);
    if(event==="boss-node")setMatrixMessage(next.bossDefeated?"NEON EVIL DERROTADO / Consultá el Archivo Central.":"NÚCLEOS "+next.bossNodes.filter(Boolean).length+"/3 · Neon Evil "+next.bossHealth+"/"+MATRIX_HEALTH.boss);
    if(event==="enemy-defeat")setMatrixMessage("HOSTIL NEUTRALIZADO / "+(value?.startsWith("drone-")?"CENTINELA 09":value));
    if(event==="drone-alarm"&&!before.droneAlarm)setMatrixMessage("ALARMA DE CENTINELA 09 / Seguridad detectó tu presencia.");
    if(event==="archive-read")setMatrixMessage("NUEVA MISIÓN / Investigá la corrupción que alcanzó Buenos Aires.");
    return next;
  }
  function commitInvasion(event,value){
    if(event==="feedback"){setInvasionNotice(value);return storeInvasionProgressRef.current;}
    const before=storeInvasionProgressRef.current;
    const next=advanceStoreInvasion(before,event,value,Boolean(matrixProgressRef.current.archiveRead));
    storeInvasionProgressRef.current=next;setStoreInvasionProgress(next);
    if(event==="juke-hit"&&next.jukeboxOff&&!before.jukeboxOff)setInvasionNotice("FOCO 01 DESACTIVADO / La rockola vuelve a sonar sin interferencia.");
    if(event==="archive-node")setInvasionNotice(next.archiveOff?"FOCO 02 DESACTIVADO / NEONBOY: ¡Otra vez vos! Esta vez tengo con qué defenderme.":next.conductors.length?"CONDUCTOR "+next.conductors.length+"/3 RESTAURADO":"Secuencia incorrecta. Segú la flecha del panel.");
    if(event==="ghost-hit")setInvasionNotice(next.ghostDefeated?"NEONBOY: ¡La pelotita sigue funcionando! El fantasma se disipó.":"APARICIÓN / Resistencia "+next.ghostHealth+"/3");
    if(event==="emitter-hit")setInvasionNotice(next.transmissionOff?"FOCO 03 DESACTIVADO / NÚCLEO PRINCIPAL DETECTADO":next.emitters.length?"EMISOR "+next.emitters.length+"/3 RESTAURADO":"El orden se interrumpió. Revisá la inscripción.");
    if(event==="generator-hit")setInvasionNotice(next.generators.every(Boolean)?"ESCUDO ROTO / Atacá a la entidad durante el pulso fucsia.":"ESCUDO "+(value+1)+" DESACTIVADO / Falta un generador.");
    if(event==="boss-hit")setInvasionNotice(next.bossDefeated?"ENTIDAD CORRUPTA DERROTADA / Consultá el núcleo.":!next.generators.every(Boolean)?"ESCUDO ACTIVO / Desactivá los dos generadores.":next.bossHealth===before.bossHealth?"SIN DAÑO / Dispará durante el pulso fucsia.":"ENTIDAD / Resistencia "+next.bossHealth+"/5");
    if(event==="core-read"){
      setInvasionNotice("SEÑAL LOCAL DESACTIVADA / FRECUENCIA DESCONOCIDA DETECTADA");
      if(!chapter10ProgressRef.current.signalDetected){commitChapter10("core-examine");setInvasionPanel(null);setChapter10Sequence("core");}
    }
    return next;
  }
  function commitChapter10(event,value){
    const before=chapter10ProgressRef.current;
    const ready=chapter10FragmentsReady(lostShipProgressRef.current,parthenonProgressRef.current,matrixProgressRef.current);
    const next=advanceChapter10(before,event,value,Boolean(storeInvasionProgressRef.current.bossDefeated),ready);
    chapter10ProgressRef.current=next;setChapter10Progress(next);
    return next;
  }
  function clearUnderworldDialogue(){
    underworldDialogueRef.current=null;
    setUnderworldDialogue(null);
  }
  function startUnderworldSequence(key){
    const sequence=UNDERWORLD_SEQUENCES[key];
    if(!sequence||activeScene!=="underworld"||paused||mapOpen||inventoryOpen||combatHeartsRef.current===0)return false;
    const current=underworldDialogueRef.current;
    if(current&&(current.mode==="conversation"||current.priority>=sequence.priority))return false;
    const next={key,index:0,mode:sequence.mode,priority:sequence.priority,status:"subtitle"};
    underworldDialogueRef.current=next;
    setUnderworldDialogue(next);
    setUnderworldMessage(null);
    return true;
  }
  function advanceUnderworldDialogue(skip=false){
    const current=underworldDialogueRef.current;
    if(!current)return;
    const sequence=UNDERWORLD_SEQUENCES[current.key];
    if(skip||current.index>=sequence.ids.length-1){
      clearUnderworldDialogue();
      if(sequence.completionEvent)commitUnderworld(sequence.completionEvent);
      return;
    }
    const next={...current,index:current.index+1};
    underworldDialogueRef.current=next;
    setUnderworldDialogue(next);
  }
  function commitUnderworld(event,value){
    const before=underworldProgressRef.current;
    const next=advanceUnderworld(before,event,value,Boolean(chapter10ProgressRef.current.chapterCompleted));
    underworldProgressRef.current=next;setUnderworldProgress(next);
    if(event==="flame-activate"&&before.flames.length===5&&next.flames.length===6)startUnderworldSequence("flames-awaken");
    if(event==="bridge-trial-complete"&&!before.bridgeTrialComplete&&next.bridgeTrialComplete)startUnderworldSequence("bridge-trial-end");
    if(event==="ring-activate"&&!before.mechanismSolved&&next.mechanismSolved)startUnderworldSequence("ambush-start");
    if(event==="ferry-start"&&!before.ferryStarted&&next.ferryStarted)startUnderworldSequence("ferry-ride");
    if(event==="ferry-complete"&&!before.ferryCompleted&&next.ferryCompleted)setUnderworldMessage("TRAVESÍA COMPLETADA / La plataforma ritual aguarda. Leé la inscripción y activá los tres anillos.");
    if(event==="testigo-hit"&&next.testigoHealth<before.testigoHealth){
      if(before.testigoHealth>UNDERWORLD_MAX_HEALTH.testigo/2&&next.testigoHealth<=UNDERWORLD_MAX_HEALTH.testigo/2&&next.testigoHealth>0)startUnderworldSequence("testigo-half");
      if(!before.shieldActive&&next.shieldActive)startUnderworldSequence("testigo-shield");
      if(next.testigoHealth===0)startUnderworldSequence("testigo-defeat");
    }
    return next;
  }
  function handleUnderworldEvent(event,value){
    if(event==="sentinel-detected"){
      const key=underworldSentinelEncounterRef.current>=2?"sentinel-extra":"sentinel-"+value;
      const started=startUnderworldSequence(key);
      if(started)underworldSentinelEncounterRef.current++;
      return started;
    }
    if(event==="testigo-encounter")return startUnderworldSequence("testigo-intro");
    if(event==="symbol-rebirth"){
      const before=underworldProgressRef.current;
      const next=commitUnderworld(event,value);
      if(next.memorySymbols.length!==before.memorySymbols.length)setUnderworldMessage("SÍMBOLO RECUPERADO / "+next.memorySymbols.length+"/3 recuerdos. Renacimiento.");
      return next;
    }
    if(event==="witness-rune-hit"){
      const before=underworldProgressRef.current;
      const next=commitUnderworld(event,value);
      if(before.shieldActive&&!next.shieldActive)setUnderworldMessage("ESCUDO FRACTURADO / El Testigo vuelve a ser vulnerable.");
      return next;
    }
    return commitUnderworld(event,value);
  }
  function examineUnderworld(id){
    if(id==="cathedral-door"){
      if(underworldProgressRef.current.completed) enterScenario("cathedral");
      else setUnderworldMessage("La puerta roja sigue sellada. Complet\u00e1 las pruebas del puente.");
      return;
    }
    if(id!=="alma"&&id!=="barquero"&&underworldDialogueRef.current?.mode==="auto")advanceUnderworldDialogue(true);
    if(id==="alma"||id==="barquero"){
      const key=underworldConversationFor(id,underworldProgressRef.current);
      startUnderworldSequence(key);
      return;
    }
    if(id.startsWith("flame-")){
      const before=underworldProgressRef.current;
      const next=commitUnderworld("flame-activate",Number(id.slice(6)));
      if(next.flames.length!==before.flames.length)
        setUnderworldMessage(next.flames.length===6?"LAS SEIS LLAMAS RESPONDEN / EL PUENTE HA DESPERTADO":
          "Llama activada \u00b7 "+next.flames.length+"/6. Las marcas del puente reaccionan.");
      return;
    }
    if(id==="rebirth-seal"){
      setUnderworldMessage("RENACIMIENTO / Apunt\u00e1 al sello naranja y lanz\u00e1 el Orbe Ne\u00f3n con F o clic izquierdo.");
      return;
    }
    if(id==="memory-inscription"){
      commitUnderworld("memory-clue");
      setUnderworldMessage("INSCRIPCI\u00d3N / La Memoria emerge de la piedra. Volv\u00e9 a interactuar con el libro para recogerla.");
      return;
    }
    if(id==="memory-symbol"||id==="oblivion-symbol"){
      const symbol=id==="memory-symbol"?"memory":"oblivion";
      const next=commitUnderworld("symbol-"+symbol);
      setUnderworldMessage("S\u00cdMBOLO RECUPERADO / "+next.memorySymbols.length+"/3 recuerdos. "+(symbol==="memory"?"Memoria":"Olvido")+".");
      return;
    }
    if(id==="ferry"){
      commitUnderworld("ferry-start");
      return;
    }
    if(id==="ritual-inscription"){
      setUnderworldMessage("INSCRIPCI\u00d3N / Todo ser recuerda su origen, pierde su nombre y finalmente vuelve a comenzar.");
      return;
    }
    if(id.startsWith("ring-")){
      const before=underworldProgressRef.current;
      const next=commitUnderworld("ring-activate",id.slice(5));
      setUnderworldMessage(next.mechanismSolved?"MECANISMO ALINEADO / Un puente de energ\u00eda aparece. La Anomal\u00eda ha despertado.":
        next.ringSequence.length===0?"PULSO ROJO / Los anillos se apagan. La secuencia se reinicia; intent\u00e1 de nuevo.":
        "El anillo responde \u00b7 "+next.ringSequence.length+"/3.");
      return;
    }
    if(id==="arrival"){commitUnderworld("arrival");setUnderworldMessage("La inscripci\u00f3n responde: seis llamas custodian el camino. Encendelas antes de cruzar.");return;}
    if(id==="bridge"){setUnderworldMessage("El camino verdadero se distingue con la Visi\u00f3n de Frecuencia. Seg\u00ed las marcas seguras.");return;}
    if(id==="altar"){
      const next=commitUnderworld("altar");
      setUnderworldMessage(next.completed?"CAP\u00cdTULO 11 COMPLETADO / EL PUENTE DE LAS ALMAS. Siguiente destino: la Catedral de los Condenados.":
        !next.mechanismSolved?"El altar todav\u00eda exige completar las pruebas del Barquero y las Tres Almas.":
        next.ambushHealth.some((remaining)=>remaining>0)?"Las g\u00e1rgolas de la emboscada todav\u00eda custodian el paso.":
        next.enemies.some((remaining)=>remaining>0)?"El altar exige silenciar a los dos centinelas.":
        next.gargolaHealth>0?"La G\u00e1rgola infernal a\u00fan custodia el acceso.":
        next.shieldActive?"El escudo del Testigo responde a tres runas que solo revela la Visi\u00f3n de Frecuencia.":
        !next.testigoDefeatLineSeen?"Escuch\u00e1 al Testigo de las Cenizas.":"El umbral todav\u00eda no responde.");
    }
  }
  function handleCathedralFeedback(event) {
    if(event.type==="memory") setCathedralFeedback({...CATHEDRAL_RECALLS[event.index], stamp:Date.now()});
    if(event.type==="cinema-start") setCathedralCinema(event.kind);
    if(event.type==="cinema-end") setCathedralCinema(null);
    if(event.type==="final-ready"){setCathedralCinema(null);setCathedralReveal(false);setCathedralFinalOpen(true);}
  }
  function skipCathedralSequence(){setCathedralSequenceSkip(value=>value+1);}
  useEffect(()=>{
    if(!cathedralFeedback||paused)return undefined;
    const timer=window.setTimeout(()=>setCathedralFeedback(null),6500);
    return ()=>window.clearTimeout(timer);
  },[cathedralFeedback,paused]);
  useEffect(()=>{
    if(activeScene!=="cathedral"){setCathedralFeedback(null);setCathedralCinema(null);setCathedralReveal(false);}
  },[activeScene]);
  function commitThrone(event, value) {
    const before = throneProgressRef.current;
    const next = advanceThrone(before, event, value, Boolean(cathedralProgressRef.current.completed));
    if (next === before) return next;
    throneProgressRef.current = next;
    setThroneProgress(next);
    if (event === "boss-hit") {
      if (!before.shieldActive && next.shieldActive) {
        setThroneDialogue({ type: "shield", index: 0 });
      } else if (before.bossHealth > 4 && next.bossHealth <= 4 && !next.shieldActive) {
        setThroneDialogue({ type: "fracture", index: 0 });
      } else if (!before.bossDefeated && next.bossDefeated) {
        setThroneDialogue({ type: "defeat", index: 0 });
      }
    }
    return next;
  }
  function handleThroneEvent(event, value) {
    if (event === "encounter") {
      if (!throneProgressRef.current.bossIntro && !throneDialogue) setThroneDialogue({ type: "encounter", index: 0 });
      return;
    }
    if (event === "shield-start" || event === "fracture-start") return;
    if (event === "conductor-miss") {
      const p = throneProgressRef.current;
      setThroneMessage(p.coreInspected.length < 3
        ? "Ese conductor ya fue registrado. Buscá los que faltan y tocalos con el Orbe o examiná con E."
        : !p.visionActive ? "Activá la Visión de Frecuencia con C para ver la conexión."
        : p.reflectorIndex < 0 ? "Acercate al reflector central y orientalo con E."
        : "Ese cristal no está conectado por el haz dorado. Orientá el reflector con E.");
      return;
    }
    const before = throneProgressRef.current;
    const next = commitThrone(event, value);
    if (event === "inspect-core") {
      setThroneMessage(next.coreInspected.length === 3
        ? "Los tres conductores están registrados. Activá la Visión con C, orientá el reflector con E y lanzá al cristal iluminado."
        : value.toUpperCase() + ": conductor registrado (" + next.coreInspected.length + "/3). Buscá los restantes.");
    }
    if (event === "reflector-hit") {
      setThroneMessage(next.conductors.length > before.conductors.length
        ? next.throneOpen ? "NÚCLEO FRACTURADO ESTABILIZADO. El acceso al Trono Negro se abrió."
          : "Conexión " + next.conductors.length + "/3 estabilizada. Orientá el reflector hacia la siguiente frecuencia."
        : "La energía se dispersó. Los cristales deben conectarse en orden: ORIGEN, ECO, ENLACE. Orientá el reflector con E.");
    }
    if (event === "shield-node" && next.shieldNodes.length > before.shieldNodes.length)
      setThroneMessage(next.shieldActive ? "Foco dimensional destruido: " + next.shieldNodes.length + "/3." : "ESCUDO FRACTURADO. El Soberano vuelve a ser vulnerable.");
  }
  function commitChapter16(event, sceneOverride = null) {
    const next = advanceChapter16(chapter16ProgressRef.current, event, chapter15ProgressRef.current.completed);
    chapter16ProgressRef.current = next; setChapter16Progress(next);
    if (gameSnapshotRef.current) onAutosave?.({ ...gameSnapshotRef.current(), chapter16Progress: next, scene: sceneOverride || activeScene });
    return next;
  }
  function handleChapter16Event(event) {
    if (event === "visual-contained") { finishChapter16Closure(); return; }
    const before = chapter16ProgressRef.current;
    if (event === "ch16-path") {
      if (!before.visionActive) { setChapter16Notice("Activá Visión de Frecuencia con C: las rutas falsas se desvanecen."); return; }
      commitChapter16("path-see"); setChapter16Notice("CAMINO VERDADERO REVELADO / Seguí el puente central de energía."); return;
    }
    if (event === "ch16-tape") { commitChapter16("tape-take"); setChapter16Notice("CINTA ORIGINAL RECUPERADA / Guardada en el inventario."); return; }
    if (event === "ch16-device") { commitChapter16("chamber-enter"); setChapter16Notice("CINTA INSERTADA / Reproducí las tres formas de la secuencia."); return; }
    if (event.startsWith("ch16-pattern-")) event = "pattern:" + event.slice(13);
    if (event.startsWith("ch16-final-")) event = "final:" + event.slice(11);
    if (event === "shield-miss") { setChapter16Notice(before.visionActive ? "El resonador oscila fuera de fase. Esperá la onda luminosa y volvé a lanzar." : "Activá Visión de Frecuencia para ver la ventana del resonador."); return; }
    const next = commitChapter16(event);
    if (event === "boss-intro" && !before.bossIntroduced) setChapter16Panel({kind:"encounter",index:0});
    if (event === "orb-rulo" && before.bossHealth > 6 && next.bossHealth === 6) setChapter16Panel({kind:"shield",index:0});
    if (event === "orb-rulo" && !before.anomalyAwake && next.anomalyAwake) setChapter16Panel({kind:"anomaly",index:0});
    if (event === "shield-break" && !before.shieldBroken && next.shieldBroken) setChapter16Notice("ESCUDO FRACTURADO / Rulo vuelve a ser vulnerable.");
    if (event.startsWith("pattern:")) setChapter16Notice(next.patternKnown ? "PATRÓN ORIGINAL RECUPERADO / RESONANCIA DE NEONBOY IDENTIFICADA" : next.patternInput.length ? `PULSO ${next.patternInput.length}/3 / Continuá con la siguiente forma.` : "Patron incorrecto. Observá las formas e intenta de nuevo.");
    if (event.startsWith("final:")) setChapter16Notice(next.finalReady ? "INTERFERENCIA ESTABLE / Apunta al núcleo y lanza el Orbe Neon." : next.finalInput.length ? `MELODÍA FINAL ${next.finalInput.length}/3` : "La secuencia se reinició. Podés reintentar sin repetir el combate.");
    if (event === "core-hit" && !before.defeated && next.defeated) setChapter16Panel({kind:"defeat",index:0});
  }
  function advanceEpilogueDialogue() {
    if (!epiloguePanel) return;
    const lines = CHAPTER16_EPILOGUE_DIALOGUES[epiloguePanel.kind];
    if (epiloguePanel.index < lines.length - 1) { setEpiloguePanel({...epiloguePanel,index:epiloguePanel.index+1}); return; }
    const kind = epiloguePanel.kind; setEpiloguePanel(null);
    if (kind === "arrival") commitChapter16("epilogue-enter");
    if (["tito","roxy","hugo"].includes(kind)) commitChapter16("epilogue-talk:"+kind);
    if (kind === "farewell") { commitChapter16("epilogue-farewell"); setChapter16Notice("CONEXIÓN ESTABLE / La Desconectada regresó a 2049."); }
    if (kind === "song") { commitChapter16("epilogue-song"); setEpilogueFinale(true); }
  }
  function interactEpilogue(target) {
    if (epiloguePanel || epilogueFinale || epilogueCreditsOpen) return;
    if (target === "epilogue-portal" || target === "desconectada") { if (chapter16ProgressRef.current.epilogueTalked.length === 3 && !chapter16ProgressRef.current.farewellSeen) setEpiloguePanel({kind:"farewell",index:0}); else if (!chapter16ProgressRef.current.farewellSeen) setChapter16Notice("La Desconectada espera a que termines de hablar con los demás."); return; }
    if (target === "jukebox") {
      if (!chapter16ProgressRef.current.farewellSeen) { setChapter16Notice("Primero hablá con los demás y despedite de la Desconectada."); return; }
      setEpiloguePanel({kind:"song",index:0}); return;
    }
    if (["tito","roxy","hugo"].includes(target)) setEpiloguePanel({kind:target,index:0});
  }
  useEffect(() => {
    if (!epilogueFinale || activeScene !== "epilogue-store") return undefined;
    const audio = chapter16EpilogueSongUrl ? new Audio(chapter16EpilogueSongUrl) : null;
    if (audio) { audio.volume = .58; void audio.play().catch(() => {}); }
    const timer = window.setTimeout(() => { setEpilogueFinale(false); setEpilogueCreditsOpen(true); }, 7200);
    return () => { window.clearTimeout(timer); audio?.pause(); };
  }, [epilogueFinale, activeScene]);
  function finishChapter16Closure() { setChapter16Closing(false); setChapter16EndingOpen(true); }
  function advanceChapter16Dialogue() {
    if (!chapter16Panel) return;
    const lines = CHAPTER16_DIALOGUES[chapter16Panel.kind];
    if (chapter16Panel.index < lines.length - 1) { setChapter16Panel({...chapter16Panel,index:chapter16Panel.index+1}); return; }
    const kind = chapter16Panel.kind; setChapter16Panel(null);
    if (kind === "intro") commitChapter16("intro-seen");
    if (kind === "defeat") { commitChapter16("complete"); setChapter16Closing(true); }
  }
  useEffect(() => {
    const line = CHAPTER16_DIALOGUES[chapter16Panel?.kind]?.[chapter16Panel?.index];
    const url = line && chapter16VoiceUrl(line.audioId);
    if (!url || activeScene !== "chapter16-heart") return undefined;
    const audio = new Audio(url); audio.volume = .8; void audio.play().catch(() => {});
    return () => audio.pause();
  }, [chapter16Panel?.kind, chapter16Panel?.index, activeScene]);
  useEffect(() => { if (!chapter16Notice) return undefined; const timer=window.setTimeout(()=>setChapter16Notice(null),4200); return ()=>window.clearTimeout(timer); },[chapter16Notice]);
  function commitChapter15(event, sceneOverride = null) {
    const before = chapter15ProgressRef.current;
    const next = advanceChapter15(before, event, cityProgressRef.current.completed);
    chapter15ProgressRef.current = next;
    setChapter15Progress(next);
    if (gameSnapshotRef.current)
      onAutosave?.({ ...gameSnapshotRef.current(), cityProgress: cityProgressRef.current, chapter15Progress: next, scene: sceneOverride || activeScene });
    return next;
  }
  useEffect(() => { setChapter15ReadyScene(null); setChapter15Guide(null); }, [activeScene]);
  useEffect(() => {
    if (activeScene !== "chapter15-store" || chapter15ReadyScene !== activeScene || !diaryTask ||
        chapter15Panel || paused || mapOpen || inventoryOpen || chapter15Progress.diaryHintsSeen.includes(diaryTask.id)) return;
    const timer = window.setTimeout(() => {
      setChapter15Notice(null);
      setChapter15Guide(diaryTask);
      commitChapter15("diary-hint:" + diaryTask.id);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [activeScene, chapter15ReadyScene, diaryTask?.id, chapter15Progress.diaryHintsSeen, chapter15Panel, paused, mapOpen, inventoryOpen]);
  function openChapter15Diary() {
    const task = chapter15DiaryTask(chapter15ProgressRef.current);
    if (task) commitChapter15("diary-hint:" + task.id);
    setChapter15Guide(null); setChapter15Notice(null);
    setChapter15Panel({ kind: "diary" });
  }
  function chapter15SceneReady(inStudio) {
    setChapter15ReadyScene(inStudio ? "chapter15-studio" : "chapter15-store");
    // Includes saves made before this conversation existed. Persist on showing,
    // so closing it, re-entering, or reloading never repeats the arrival.
    const progress = chapter15ProgressRef.current;
    if (inStudio || !progress.storeEntered) return;
    if (progress.storeArrivalSeen) {
      if (progress.ruloEscaped && !progress.completed) setChapter15Panel({ kind: "ruloFinal", index: 0 });
      else if (progress.portalInvoking && !progress.ruloDeparture) {
        setChapter15InvokeReady(false);
        setChapter15Panel({ kind: "ruloFarewell", index: 0 });
      }
      else if (progress.revelationStarted && !progress.revelationFinished) {
        setChapter15RevealReady(false);
        setChapter15Panel({ kind: "ruloReveal", index: 0 });
      }
      return;
    }
    commitChapter15("store-arrival-seen", "chapter15-store");
    setChapter15Notice(null);
    setChapter15Panel({ kind: "storeArrival", index: 0 });
  }
  function advanceChapter15Dialogue() {
    if (!chapter15Panel || !CHAPTER15_DIALOGUES[chapter15Panel.kind]) return;
    if (chapter15Panel.kind === "ruloReveal" && chapter15Panel.index === 0 && !chapter15RevealReady) return;
    if (chapter15Panel.kind === "ruloFarewell" && chapter15Panel.index === 0 && !chapter15InvokeReady) return;
    const lines = CHAPTER15_DIALOGUES[chapter15Panel.kind];
    if (chapter15Panel.index < lines.length - 1) {
      setChapter15Panel({ ...chapter15Panel, index: chapter15Panel.index + 1 }); return;
    }
    if (chapter15Panel.kind === "hugo") commitChapter15("hugo-talk");
    if (["tito", "roxy", "rulo"].includes(chapter15Panel.kind)) commitChapter15("talk:" + chapter15Panel.kind);
    if (chapter15Panel.kind === "compare") { commitChapter15("compare"); setChapter15Panel({ kind: "diary" }); return; }
    if (chapter15Panel.kind === "titoClear") commitChapter15("tito-clear");
    if (chapter15Panel.kind === "roxyClear") commitChapter15("roxy-clear");
    if (chapter15Panel.kind === "tapeProof") { commitChapter15("tape-proof"); setChapter15Panel({ kind: "diary" }); return; }
    if (chapter15Panel.kind === "ruloConfront") {
      commitChapter15("confront-start"); commitChapter15("reveal-start");
      setChapter15RevealReady(false);
      setChapter15Panel({ kind: "ruloReveal", index: 0 }); return;
    }
    if (chapter15Panel.kind === "ruloReveal") {
      commitChapter15("reveal-finish");
      setChapter15Panel({ kind: "ruloReactions", index: 0 }); return;
    }
    if (chapter15Panel.kind === "ruloReactions") { setChapter15Notice("La rockola responde a la señal. Acercate y examiná su cristal."); }
    if (chapter15Panel.kind === "ruloFarewell") { commitChapter15("rulo-depart"); setChapter15Panel(null); return; }
    if (chapter15Panel.kind === "ruloFinal") { commitChapter15("chapter-complete"); setChapter15Panel({ kind: "ending" }); return; }
    setChapter15Panel(null);
  }
  function examineChapter15(id) {
    const progress = chapter15ProgressRef.current;
    if (id === "console") {
      if (!progress.hugoConsulted) { setChapter15Notice("Primero habl\u00e1 con Hugo sobre el registro de 2049."); return; }
      commitChapter15("console-examine"); setChapter15Panel({ kind: "console" }); return;
    }
    if (id === "ch15-note") {
      if (!progress.consoleExamined) { setChapter15Notice("Primero examin\u00e1 la consola para entender la nota."); return; }
      commitChapter15("note-read");
      setChapter15Notice("NOTA DE HUGO / Primero apag\u00e1 el ruido, despu\u00e9s recuper\u00e1 el pulso y finalmente abr\u00ed el canal oculto."); return;
    }
    if (id === "ch15-channel") {
      if (!progress.noteRead) { setChapter15Notice("Busc\u00e1 la nota t\u00e9cnica de Hugo junto a la consola."); return; }
      if (!progress.visionActive) { setChapter15Notice("El canal parece vac\u00edo. Activ\u00e1 Visi\u00f3n de Frecuencia con C."); return; }
      commitChapter15("channel-see"); setChapter15Notice("CANAL DESCONOCIDO / Marca temporal imposible. La se\u00f1al tambi\u00e9n apunta a la disquer\u00eda de 1999."); return;
    }
    if (id === "ch15-tape") {
      if (!progress.channelIsolated) { setChapter15Notice("La cinta est\u00e1 contaminada. Aisl\u00e1 el cuarto canal antes de recuperarla."); return; }
      commitChapter15("tape-take"); setChapter15Notice("CINTA ALTERADA recuperada. La siguiente pista lleva a la tienda de Tito."); return;
    }
    if (id === "ch15-clock") { playChapter15Resonance(); setChapter15Notice("Las agujas avanzan hacia atr\u00e1s. Ninguno de los relojes anteriores hac\u00eda esto."); return; }
    if (id.startsWith("ch15-evidence-")) {
      const suspect = id.slice("ch15-evidence-".length);
      if (!progress.tapeTaken) { setChapter15Notice("Necesit\u00e1s primero la cinta alterada del estudio."); return; }
      if (CHAPTER15_EVIDENCE[suspect]) {
        commitChapter15("evidence:" + suspect);
        setChapter15Notice(CHAPTER15_EVIDENCE[suspect].name.toUpperCase() + " / " + CHAPTER15_EVIDENCE[suspect].clue + " Habl\u00e1 con " + suspect.toUpperCase() + ".");
      }
    }
  }
  function talkChapter15Npc(id) {
    if (!["tito", "roxy", "rulo"].includes(id)) { setChapter15Notice("Esta persona no tiene una pista sobre la cinta alterada."); return; }
    if (!chapter15ProgressRef.current.evidence.includes(id)) {
      setChapter15Notice("Antes de preguntarle, busc\u00e1 una evidencia cerca de " + id.toUpperCase() + "."); return;
    }
    const progress = chapter15ProgressRef.current;
    if (id === "rulo" && progress.ruloEscaped) { setChapter15Notice("Rulo ya cruzó la última puerta."); return; }
    let kind = id;
    if (progress.compared) {
      if (id === "tito") kind = "titoClear";
      if (id === "roxy") kind = "roxyClear";
      if (id === "rulo") {
        if (!progress.tapeProofSeen) { setChapter15Panel({ kind: "diary" }); return; }
        kind = progress.revelationStarted && !progress.revelationFinished ? "ruloReveal" :
          progress.revelationFinished ? "ruloReactions" : "ruloConfront";
      }
    }
    setChapter15Notice(null); setChapter15Panel({ kind, index: 0 });
  }
  function handleChapter15Mix(event) {
    const before = chapter15ProgressRef.current;
    const next = commitChapter15(event);
    if (next.channelIsolated && !before.channelIsolated) {
      playChapter15Resonance();
      setChapter15Notice("ARCHIVO NO IDENTIFICADO / FECHA ORIGINAL: INCOMPATIBLE / REFERENCIA: DISQUER\u00cdA - 1999.");
    } else if (next.mixSequence.length === 0 && before.mixSequence.length > 0)
      setChapter15Notice("La mezcla se desaline\u00f3. Revis\u00e1 la nota y empez\u00e1 por SILENCIO.");
  }
  function compareChapter15Evidence() {
    if (chapter15ProgressRef.current.evidence.length !== 3 || chapter15ProgressRef.current.talked.length !== 3) return;
    setChapter15Panel({ kind: "compare", index: 0 });
  }
  function inspectChapter15TapeProof() {
    const p = chapter15ProgressRef.current;
    if (!p.titoCleared || !p.roxyCleared || p.tapeProofSeen) return;
    setChapter15Panel({ kind: "tapeProof", index: 0 });
  }
  function chapter15RuloMoment(moment) {
    if (moment === "reveal-done") setChapter15RevealReady(true);
    if (moment === "invoke-gesture" || moment === "invoke-done") {
      if (!chapter15ProgressRef.current.portalOpen) {
        commitChapter15("portal-open", "chapter15-store");
        playChapter15Resonance();
      }
      if (moment === "invoke-done") setChapter15InvokeReady(true);
    }
  }
  function skipChapter15Cinematic() {
    if (chapter15Panel?.kind === "ruloReveal") setChapter15RevealReady(true);
    if (chapter15Panel?.kind === "ruloFarewell") {
      if (!chapter15ProgressRef.current.portalOpen) commitChapter15("portal-open", "chapter15-store");
      setChapter15InvokeReady(true);
    }
  }
  function chapter15RuloEscaped() {
    if (chapter15ProgressRef.current.ruloEscaped) return;
    commitChapter15("rulo-escaped", "chapter15-store");
    setChapter15Panel({ kind: "ruloFinal", index: 0 });
  }
  function interactChapter15Jukebox() {
    playChapter15Resonance();
    const p = chapter15ProgressRef.current;
    if (p.completed) { enterScenario("chapter16-heart"); return; }
    if (p.revelationFinished && !p.ruloDeparture) {
      if (!p.portalInvoking) commitChapter15("portal-invoke");
      setChapter15InvokeReady(false);
      setChapter15Notice(null);
      setChapter15Panel({ kind: "ruloFarewell", index: 0 });
      return;
    }
    setChapter15Notice(p.portalOpen ? "La última puerta sigue abierta." : "La rockola emite una resonancia que la cinta alterada parece reconocer.");
  }
  function commitCity(event) {
    const next = advanceBuenosAires(cityProgressRef.current, event, Boolean(throneProgressRef.current.completed));
    cityProgressRef.current = next; setCityProgress(next);
    // Item transfers and puzzle inputs must survive an immediate reload, before the
    // shared debounce has elapsed. Reuse the same global save and snapshot.
    if (event.startsWith("fuego-") && gameSnapshotRef.current)
      onAutosave?.({ ...gameSnapshotRef.current(), cityProgress: next });
    return next;
  }
  function handleCityEvent(event) {
    if (event === "fuego-ignition-ready") {
      if (cityFlightApiRef.current?.active || cityProgressRef.current.fuegoFlightUnlocked) return;
      if (!cityProgressRef.current.escapeBriefed) setCityDialogue({ kind: "fuego-ignition", index: 0 });
      return;
    }
    if (event === "fuego-key-discover") {
      const p = commitCity(event);
      if (p.fuegoKeyDiscovered) setCityNotice("CHIP CIAN DETECTADO / Esa transe\u00fante tiene una llave junto al bolsillo. Acercate y pedile que te la entregue con E.");
      return;
    }
    const dialogues = { "vigilante-intro-dialogue": "vigilante-intro", "vigilante-phase-dialogue": "vigilante-phase",
      "vigilante-defeat-dialogue": "vigilante-defeat", "escape-dialogue": "escape" };
    if (dialogues[event]) {
      if (combatHeartsRef.current > 0) { setCityNotice(null); setCitySequenceLine(null); setCityDialogue({ kind: dialogues[event], index: 0 }); }
      return;
    }
    if (event.startsWith("vigilante-interference:")) { setCityInterference(event.endsWith(":on")); return; }
    if (event === "vigilante-blocked") { setCityCombatHint("ESCUDO ACTIVO / Revelá los tres nodos con C y alcanzalos con el Orbe."); return; }
    if (event === "vigilante-load-error") { setCityNotice("No se pudo cargar el Vigilante. Tu progreso está guardado; recargá para volver a intentar."); return; }
    if (event === "core-reflector-misdirected" || event === "traffic-reflector-misdirected") {
      setCityNotice(event.startsWith("core")
        ? "El Orbe rebot\u00f3 hacia las letras BA porque entr\u00f3 de costado. Parate en el aro cian, en el extremo de la l\u00ednea que llega al reflector, y lanz\u00e1 de frente para alcanzar ENLACE."
        : "El Orbe rebot\u00f3 de costado. Parate en el aro cian y lanz\u00e1 de frente al reflector para llegar a RUTA.");
      return;
    }
    if (event === "vigilante-encounter" && !cityProgressRef.current.vigilanteEncountered) {
      combatHeartsRef.current = 3; setCombatHearts(3); combatInvulnerableUntil.current = performance.now() + 1800;
    }
    if (event === "synchronization-start") { setCitySequenceLine(0); return; }
    if (event.startsWith("synchronization-line:")) {
      setCitySequenceLine(Math.min(3, Number(event.split(":")[1]) || 0)); return;
    }
    const before = cityProgressRef.current;
    const next = commitCity(event);
    if (event === "fuego-flight-complete" && next.completed) {
      const first = !chapter15ProgressRef.current.arrived;
      commitChapter15("arrive", "chapter15-studio");
      chapter15StudioPlayerRef.current = null;
      setChapter15Panel(first ? { kind: "arrival", index: 0 } : null);
      setChapter15Notice(null); setNearby(null); setFirstPerson(false);
      setActiveScene("chapter15-studio");
      return;
    }
    if (event === "synchronization-seen" && !before.synchronizationSeen) {
      setCitySequenceLine(null);
      setCityNotice("La Red identific\u00f3 a NeonBoy como USUARIO NO REGISTRADO. Una unidad de contenci\u00f3n se acerca. Volv\u00e9 a la explanada entre el Obelisco y las letras BA.");
      return;
    }
    if (event === "obelisk-explored" && !before.obeliskExplored)
      setCityNotice("Reconoc\u00e9s el Obelisco, pero algo cambi\u00f3 en Buenos Aires.");
    if (event === "yellow-car-seen" && !before.yellowCarSeen)
      setCityVehicleLine("\u00bfY ese auto amarillo? \u00a1Parece una nave espacial con patente!");
    if (event === "signal-found" && !before.signalFound)
      setCityNotice("La visi\u00f3n de frecuencia revela hilos violetas que salen de los tel\u00e9fonos y convergen en el Obelisco. La Red est\u00e1 en todas partes.");
    if (event.startsWith("advert-inspect:") && next.advertInspected.length > before.advertInspected.length)
      setCityNotice("MARCA OCULTA: " + event.slice(15).toUpperCase() + ". " +
        (next.advertInspected.length === 3 ? "Ya viste las tres. Activ\u00e1 las pantallas en el orden de la inscripci\u00f3n." : "Examin\u00e1 los otros anuncios con Visi\u00f3n de Frecuencia."));
    if (event.startsWith("advert-activate:") && !before.advertisingComplete) {
      const expected = ["mirar", "desear", "consumir"][before.advertSequence.length];
      if (event.slice(16) !== expected) { setCityFeedback({ stage: "advert" }); setCityNotice("SECUENCIA RECHAZADA. Los anuncios se distorsionan; volv\u00e9 a empezar. No perdiste energ\u00eda."); }
      else if (next.advertisingComplete) setCityNotice("TRANSMISOR PUBLICITARIO DESCONECTADO. Por primera vez en mi vida, apagar publicidades fue una misi\u00f3n heroica.");
      else setCityNotice("Anuncio conectado: " + next.advertSequence.length + "/3.");
    }
    if (event === "traffic-align") setCityNotice(next.trafficReflectorAligned ? "Reflector orientado hacia RUTA. Apunt\u00e1 el Orbe al reflector desde el sur." : "Reflector reorientado.");
    if (event.startsWith("traffic-hit:") && !before.trafficComplete) {
      const id = event.split(":")[1], expected = ["senal", "ruta", "control"][before.trafficSequence.length];
      if (id !== expected || id === "ruta" && Number(event.split(":")[2]) < 1) {
        setCityFeedback({ stage: "traffic" }); setCityNotice("SECUENCIA RECHAZADA. La se\u00f1al define una ruta y la ruta alcanza el control. RUTA exige un rebote con el reflector orientado."); }
      else if (next.trafficComplete)
        setCityNotice("CONTROL DE TR\u00c1NSITO LIBERADO. Buen\u00edsimo. Ahora los sem\u00e1foros funcionan... Creo.");
      else setCityNotice("Nodo de tr\u00e1nsito conectado: " + next.trafficSequence.length + "/3. Recuper\u00e1 el Orbe con R.");
    }
    if (event === "core-align") setCityNotice(next.coreReflectorAligned ? "Reflector del Obelisco alineado. Lanz\u00e1 el Orbe desde el sur para rebotar hacia ENLACE." : "Reflector del Obelisco reorientado.");
    if (event.startsWith("core-hit:") && !before.coreComplete) {
      const id = event.split(":")[1], expected = ["origen", "enlace", "nucleo"][before.coreSequence.length];
      if (id !== expected || id === "enlace" && Number(event.split(":")[2]) < 1) {
        setCityFeedback({ stage: "core" }); setCityNotice("SECUENCIA RECHAZADA. La se\u00f1al nace, se conecta y concentra su poder. ENLACE requiere el reflector."); }
      else if (next.coreComplete)
        setCityNotice("TRANSMISOR CENTRAL DESCONECTADO. La barrera pierde fuerza y deja expuesto el n\u00facleo. La Anomal\u00eda est\u00e1 reaccionando.");
      else setCityNotice("Emisor del Obelisco desactivado: " + next.coreSequence.length + "/3.");
    }
  }
  useEffect(() => {
    if (!cityVehicleLine) return undefined;
    const timer = window.setTimeout(() => setCityVehicleLine(null), 5000);
    return () => window.clearTimeout(timer);
  }, [cityVehicleLine]);
  useEffect(() => {
    if (!cityCombatHint) return undefined;
    const timer = window.setTimeout(() => setCityCombatHint(null), 3000);
    return () => window.clearTimeout(timer);
  }, [cityCombatHint]);
  function finishCityIntro() { setCityIntro(null); commitCity("intro-seen"); }
  useEffect(() => {
    if (activeScene !== "buenos-aires-2049" || cityIntro === null || paused || mapOpen || inventoryOpen) return undefined;
    const timer = window.setTimeout(() => {
      if (cityIntro >= 2) finishCityIntro();
      else setCityIntro(cityIntro + 1);
    }, cityIntro === -1 ? 2300 : 3600);
    return () => window.clearTimeout(timer);
  }, [activeScene, cityIntro, paused, mapOpen, inventoryOpen]);
  function beginCityDialogue(id) {
    const progress = cityProgressRef.current;
    if (id === FUEGO_KEY_CITIZEN && progress.fuegoStarted && !progress.fuegoKeyTaken) {
      if (!progress.fuegoKeyDiscovered) setCityNotice("La Desconectada perdi\u00f3 la llave cerca de la confiter\u00eda. Activ\u00e1 la Visi\u00f3n de Frecuencia con C para buscar su chip.");
      else setCityDialogue({ kind: "fuego-key", id, index: 0 });
      return;
    }
    if (id === "ba-disconnected") {
      if (progress.vigilanteDefeated && !progress.fuegoPowered) {
        setCityNotice(progress.fuegoStarted
          ? "LA DESCONECTADA / La llave est\u00e1 cerca de la confiter\u00eda; la celda, en la estaci\u00f3n de carga de esa vereda; y el m\u00f3dulo, en la terminal al este del Obelisco. Los archivos de Corrientes guardan su clave."
          : "El Renault Fuego est\u00e1 bajando frente al Obelisco. Acercate y revisemos qu\u00e9 necesita para despegar.");
        return;
      }
      if (progress.escapeUnlocked) {
        if (!progress.escapeBriefed) setCityNotice("Los propulsores se est\u00e1n estabilizando. Esper\u00e1 junto al Fuego.");
        else setCityNotice("El Renault Fuego nos espera frente al Obelisco. Acercate al vehículo para preparar la fuga.");
        return;
      }
      if (!progress.signalFound) { setCityNotice("Una mujer apartada de las pantallas te observa, pero a\u00fan no conf\u00eda en vos. Investig\u00e1 la se\u00f1al primero."); return; }
      if (progress.disconnectedMet) {
        setCityNotice(progress.synchronizationSeen
          ? "La Desconectada te pide quedarte cerca. Un Vigilante se aproxima por la explanada del Obelisco."
          : "La Desconectada: rastre\u00e1 los tres transmisores. Empez\u00e1 por las pantallas de Corrientes.");
        return;
      }
      setCityDialogue({ kind: "disconnected", id, index: 0 });
      return;
    }
    if (progress.citizens.includes(id)) { setCityNotice("Solo repite la misma respuesta autom\u00e1tica. Busc\u00e1 a otra persona."); return; }
    if (progress.citizens.length >= 3) { setCityNotice("Todos repiten mensajes de la Red. La visi\u00f3n de frecuencia podr\u00eda mostrar algo m\u00e1s."); return; }
    setCityDialogue({ kind: "citizen", id, variant: progress.citizens.length, index: 0 });
  }
  function startCityFlight() {
    if (paused || mapOpen || inventoryOpen || !canStartEscape(cityProgressRef.current)) return;
    setCityNotice(null); setCityFuegoPanel(null); setCityVehicleLine(null); setCityDiaryOpen(false);
    if (!cityFlightApiRef.current?.start()) setCityNotice("El Fuego y la Desconectada se est\u00e1n preparando. Esper\u00e1 un momento y volv\u00e9 a iniciar el sistema junto al auto.");
  }
  function exitCityFlight() { cityFlightApiRef.current?.cancel(); onPause?.(false); }
  function advanceCityDialogue() {
    if (!cityDialogue) return;
    const lines = cityDialogueLines(cityDialogue);
    if (cityDialogue.index < lines.length - 1) { setCityDialogue({ ...cityDialogue, index: cityDialogue.index + 1 }); return; }
    if (cityDialogue.kind === "fuego-flight-briefing") { setCityDialogue(null); startCityFlight(); return; }
    if (cityDialogue.kind === "disconnected") commitCity("disconnected-met");
    else if (cityDialogue.kind === "vigilante-intro") commitCity("vigilante-start");
    else if (cityDialogue.kind === "vigilante-phase") commitCity("vigilante-phase-seen");
    else if (cityDialogue.kind === "vigilante-defeat") commitCity("vigilante-defeated");
    else if (cityDialogue.kind === "escape" || cityDialogue.kind === "fuego-ignition") commitCity("escape-briefed");
    else if (cityDialogue.kind === "fuego-key") commitCity("fuego-key-take");
    else if (cityDialogue.kind === "fuego-record") { commitCity("fuego-record-shown"); setCityFuegoPanel("vehicle"); }
    else if (cityDialogue.kind.startsWith("fuego-")) { /* Items are collected by explicit terminal actions. */ }
    else commitCity("citizen:" + cityDialogue.id);
    setCityDialogue(null);
  }
  useEffect(() => {
    if (!cityDialogue || activeScene !== "buenos-aires-2049" || paused || mapOpen || inventoryOpen || combatHearts === 0) return undefined;
    const onKey = event => {
      if ((event.code === "KeyE" || event.code === "Enter") && !event.repeat) {
        event.preventDefault(); advanceCityDialogue();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cityDialogue, activeScene, paused, mapOpen, inventoryOpen, combatHearts]);
  function performCityFuegoAction(event) {
    const before = cityProgressRef.current;
    if ((event.startsWith("fuego-install:") || event === "fuego-power-on") && nearby?.id !== "ba-escape-fuego") return;
    if (event === "fuego-power-on") {
      if (cityDialogue || !canStartEscape(before)) return;
      setCityFuegoPanel(null); setCityDialogue({kind:"fuego-flight-briefing",index:0}); return;
    }
    const next = commitCity(event);
    if (event === "fuego-power-take" && next.fuegoPowerCellTaken && !before.fuegoPowerCellTaken) {
      setCityFuegoPanel(null); setCityDialogue({ kind: "fuego-power", index: 0 });
    } else if (event === "fuego-navigation-take" && next.fuegoNavigationModuleTaken && !before.fuegoNavigationModuleTaken) {
      setCityFuegoPanel(null); setCityDialogue({ kind: "fuego-navigation", index: 0 });
    } else if (event.startsWith("fuego-install:") && next.fuegoNavigationModuleInstalled && !next.fuegoRecordShown) {
      setCityFuegoPanel(null); setCityDialogue({ kind: "fuego-record", index: 0 });
    } else if (event === "fuego-power-on" && next.fuegoPowered) setCityFuegoPanel(null);
  }
  // A reload during the hidden recording resumes it until its final line is read.
  useEffect(() => {
    if (activeScene === "buenos-aires-2049" && cityProgress.fuegoNavigationModuleInstalled && !cityProgress.fuegoRecordShown &&
        !cityDialogue && !cityNotice && !cityFuegoPanel && !paused && !mapOpen && !inventoryOpen)
      setCityDialogue({ kind: "fuego-record", index: 0 });
  }, [activeScene, cityProgress.fuegoNavigationModuleInstalled, cityProgress.fuegoRecordShown, cityDialogue, cityNotice, cityFuegoPanel, paused, mapOpen, inventoryOpen]);
  function examineCity(id) {
    if (combatHeartsRef.current === 0 || cityFlightApiRef.current?.active) return;
    if (id === "ba-escape-fuego" && cityProgressRef.current.vigilanteDefeated) {
      if (!cityProgressRef.current.fuegoStarted) {
        commitCity("fuego-start"); setCityDialogue({ kind: "fuego-intro", index: 0 });
      } else if (canStartEscape(cityProgressRef.current)) { setCityDialogue({kind:"fuego-flight-briefing",index:0}); }
      else setCityFuegoPanel("vehicle");
      return;
    }
    if (cityProgressRef.current.fuegoStarted && id.startsWith("ba-fuego-")) {
      if (id === "ba-fuego-power") { commitCity("fuego-power-examine"); setCityFuegoPanel("power"); }
      if (id === "ba-fuego-navigation") setCityFuegoPanel("navigation");
      const clue = FUEGO_CLUES.find(item => id === "ba-fuego-clue-" + item.id);
      if (clue) { commitCity("fuego-navigation-clue:" + clue.id); setCityNotice(clue.symbol + " / " + clue.text + " Anotado en el diario."); }
      return;
    }
    if (cityProgressRef.current.vigilanteStarted && !cityProgressRef.current.vigilanteDefeated) return;
    if (id === "ba-disconnected" || /^ba-(man|woman|executive|elder)-\d$/.test(id)) { beginCityDialogue(id); return; }
    if (id === "ba-obelisk") { handleCityEvent("obelisk-explored"); return; }
    if (id === "ba-corrientes") { setCityNotice("Corrientes sigue encendida: teatros, bares y carteles de una ciudad que no dej\u00f3 de moverse."); return; }
    const p = cityProgressRef.current;
    if (id === "ba-advert-clue") {
      setCityNotice("Inscripci\u00f3n digital: Primero capturamos tus ojos. Despu\u00e9s despertamos el deseo. Finalmente decid\u00eds consumir.");
      return;
    }
    if (id.startsWith("ba-advert-")) {
      const symbol = id.slice(10);
      if (!p.disconnectedMet) { setCityNotice("Primero habl\u00e1 con la Desconectada."); return; }
      if (!p.visionActive) { setCityNotice("Activ\u00e1 Visi\u00f3n de Frecuencia con C para revelar la marca oculta."); return; }
      if (p.advertisingComplete) { setCityNotice("Este transmisor ya est\u00e1 desconectado."); return; }
      if (!p.advertInspected.includes(symbol)) { handleCityEvent("advert-inspect:" + symbol); return; }
      if (p.advertInspected.length < 3) { setCityNotice("Examin\u00e1 las tres pantallas antes de activarlas."); return; }
      handleCityEvent("advert-activate:" + symbol); return;
    }
    if (id === "ba-traffic-clue") {
      setCityNotice("Gabinete de tr\u00e1nsito: La se\u00f1al define una ruta. La ruta alcanza el control. Activ\u00e1 Visi\u00f3n de Frecuencia; lanz\u00e1 el Orbe a SE\u00d1AL, rebot\u00e1 hacia RUTA y termin\u00e1 en CONTROL.");
      return;
    }
    if (id === "ba-core-clue") {
      setCityNotice("Campo del Obelisco: La se\u00f1al nace, se conecta y finalmente concentra su poder. Busc\u00e1 ORIGEN, ENLACE y N\u00daCLEO con Visi\u00f3n de Frecuencia.");
      return;
    }
    if (id === "ba-traffic-reflector" || id === "ba-core-reflector") {
      const stage = id === "ba-traffic-reflector" ? "traffic" : "core";
      if (!p.visionActive) { setCityNotice("Activ\u00e1 Visi\u00f3n de Frecuencia para orientar el reflector."); return; }
      if (stage === "traffic" && !p.advertisingComplete || stage === "core" && !p.trafficComplete) {
        setCityNotice("Primero resolv\u00e9 el transmisor anterior."); return;
      }
      handleCityEvent(stage + "-align"); return;
    }
  }
  function advanceThroneDialogue(skip = false) {
    if (!throneDialogue) return;
    const { type, index } = throneDialogue;
    const lines = THRONE_DIALOGUES[type];
    if (!skip && index < lines.length - 1) { setThroneDialogue({ type, index: index + 1 }); return; }
    setThroneDialogue(null);
    if (type === "encounter") commitThrone("boss-intro");
    if (type === "defeat") setThroneMessage("El Soberano cayó. Investigá el núcleo suspendido detrás del trono.");
    if (type === "future") { commitThrone("complete"); setThroneFinalOpen(true); }
  }
  function examineThrone(id) {
    const p = throneProgressRef.current;
    if (id === "throne-return") { enterScenario("cathedral"); return; }
    if (id === "throne-inscription") {
      commitThrone("inscription");
      setThroneMessage("Sin memoria no existe elección. Sin voluntad no existe libertad. Y sin libertad no existe destino. La Visión de Frecuencia revela las marcas ocultas.");
      return;
    }
    if (id.startsWith("throne-vow-")) {
      const vow = id.slice("throne-vow-".length);
      if (!p.inscriptionRead) { setThroneMessage("Primero leé la inscripción central."); return; }
      if (!p.visionActive) { setThroneMessage("Las marcas de las estatuas solo se leen con la Visión de Frecuencia."); return; }
      const next = commitThrone("vow", vow);
      setThroneMessage(next.hallOpen ? "Los tres juramentos iluminan la piedra. La Cámara del Núcleo está abierta."
        : next.vows.length > p.vows.length ? vow.toUpperCase() + " responde. " + next.vows.length + "/3."
        : "Secuencia incorrecta. Las estatuas se apagan; podés volver a intentarlo.");
      return;
    }
    if (id === "throne-hall-gate") { setThroneMessage(p.hallOpen ? "La Cámara del Núcleo está abierta." : "La puerta espera los tres juramentos en el orden correcto."); return; }
    if (id.startsWith("throne-core-") && id !== "throne-core-inscription") {
      const conductor = id.slice("throne-core-".length);
      const next = commitThrone("inspect-core", conductor);
      setThroneMessage(next.coreInspected.includes(conductor) ? conductor.toUpperCase() + ": conductor localizado. Las conexiones ocultas aparecen con la Visión de Frecuencia." : "Todavía no podés examinarlo.");
      return;
    }
    if (id === "throne-core-inscription") { setThroneMessage("Lo que nace deja un eco. Y aquello que responde establece el enlace."); return; }
    if (id === "throne-reflector") {
      const next = commitThrone("reflector-rotate");
      setThroneMessage("Reflector orientado hacia " + ["ORIGEN", "ECO", "ENLACE"][next.reflectorIndex] + ". Con la Visión activa, lanzá el Orbe al cristal unido por el haz dorado.");
      return;
    }
    if (id === "throne-arena-gate") { setThroneMessage(p.throneOpen ? "La barrera cayó. El Trono Negro aguarda." : "Los tres conductores aún no están sincronizados."); return; }
    if (id === "throne-soberano") {
      if (!p.bossIntro && !p.bossDefeated) setThroneDialogue({ type: "encounter", index: 0 });
      return;
    }
    if (id === "throne-transmission") {
      if (!p.bossDefeated) return;
      commitThrone("transmission");
      if (p.completed) setThroneFinalOpen(true);
      else setThroneDialogue({ type: "future", index: 0 });
    }
  }
  function restartThroneForTesting() {
    if (!import.meta.env.DEV || activeScene !== "abyss-throne") return;
    const fresh = advanceThrone(null, "enter", null, true);
    throneProgressRef.current = fresh; setThroneProgress(fresh);
    cityProgressRef.current = normalizeBuenosAiresProgress(null, false); setCityProgress(cityProgressRef.current); setCitySequenceLine(null); setCityFeedback(null); cityPlayerRef.current = null;
    thronePlayerRef.current = { x: 0, z: THRONE_LAYOUT.spawnZ, yaw: Math.PI, viewYaw: 0 };
    combatHeartsRef.current = 3; setCombatHearts(3);
    combatInvulnerableUntil.current = performance.now() + 1800;
    setThroneDialogue({ type: "arrival", index: 0 }); setThroneMessage(null); setThroneFinalOpen(false);
    setThroneResetKey(key => key + 1);
  }
  function commitCathedral(event,value){
    const before=cathedralProgressRef.current;
    const next=advanceCathedral(before,event,value,Boolean(underworldProgressRef.current.completed));
    cathedralProgressRef.current=next;setCathedralProgress(next);
    return next;
  }
  function startCathedralDialogue(type) {
    setCathedralMessage(null);
    setCathedralFinalOpen(false);
    setCathedralDialogue({type,index:0});
  }
  function advanceCathedralDialogue(skip=false){
    if(!cathedralDialogue)return;
    const {type,index}=cathedralDialogue;
    const lines=CATHEDRAL_DIALOGUES[type];
    if(skip){setCathedralDialogue(null);skipCathedralSequence();return;}
    if(index<lines.length-1){setCathedralDialogue({type,index:index+1});return;}
    setCathedralDialogue(null);
    if(type==="first")commitCathedral("custodian-first");
    if(type==="anomaly")commitCathedral("custodian-anomaly");
    if(type==="hint")commitCathedral("custodian-hint");
    if(type==="altar"){commitCathedral("recording");setCathedralReveal(true);}
    if(type==="farewell"){commitCathedral("complete");setCathedralFinalOpen(true);}
  }
  function cathedralPuzzleNotice(heading,title,line,color="#ef718f",kind="error",hint=null) {
    setCathedralFeedback({heading,title,line,color,kind,hint,stamp:Date.now()});
  }
  function examineCathedral(id){
    const p=cathedralProgressRef.current;
    if(id==="cathedral-return"){enterScenario("underworld");return;}
    if(id==="cathedral-inscription"){
      commitCathedral("inscription");
      setCathedralMessage("La piedra dice: \u00abSolo quien recuerda comprende el paso del tiempo y enfrenta la verdad.\u00bb");
      return;
    }
    if(id.startsWith("cathedral-seal-")){
      const seal=id.slice("cathedral-seal-".length);
      if(p.archiveOpen){setCathedralMessage("Los tres sellos ya abrieron el Archivo de los Condenados.");return;}
      if(!p.inscriptionRead){setCathedralMessage("La Catedral espera que leas la inscripci\u00f3n de la Nave de los Ecos.");return;}
      const expected=["memoria","tiempo","verdad"][p.seals.length];
      const next=commitCathedral("seal",seal);
      if(seal!==expected){
        cathedralPuzzleNotice("LA CATEDRAL RECHAZA LA SECUENCIA","SELLOS DESALINEADOS","No... as\u00ed no era.","#ef718f","error",
          "El eco del Custodio: Recordar no es suficiente. El tiempo ordena, y la verdad revela.");
      } else if(next.archiveOpen) {
        cathedralPuzzleNotice("NAVE DE LOS ECOS","ARCHIVO DESBLOQUEADO","Los tres sellos responden. La puerta del Archivo se abre.","#a9dcd2","success");
      } else {
        cathedralPuzzleNotice("NAVE DE LOS ECOS","SELLO ACTIVADO",seal.toUpperCase()+" responde. "+next.seals.length+"/3.","#cbb6e8","success");
      }
      return;
    }
    if(id==="cathedral-archive-door"){
      setCathedralMessage(p.archiveOpen?"El Archivo de los Condenados est\u00e1 abierto. La se\u00f1al conduce hacia los atriles.":
        "La reja est\u00e1 sellada. Tres mecanismos esperan una secuencia.");
      return;
    }
    if(id.startsWith("cathedral-memory-")){
      const memory=id.slice("cathedral-memory-".length);
      if(p.memories.includes(memory))return;
      if(!p.visionActive){setCathedralMessage("El registro est\u00e1 incompleto. Activ\u00e1 la Visi\u00f3n de Frecuencia para revelar sus marcas.");return;}
      if(p.altarOpen)return;
      const expected=["nave","partenon","fracturada"][p.memories.length];
      commitCathedral("memory",memory);
      if(memory!==expected) cathedralPuzzleNotice("LA MEMORIA HA SIDO ALTERADA","SECUENCIA CORRUPTA",
        "Algo ac\u00e1 est\u00e1 mal... la se\u00f1al est\u00e1 deformando el recuerdo.","#ef718f","error",
        "El eco del Custodio: Algunos recuerdos fueron heridos por la se\u00f1al.");
      // Successful pickups use non-blocking subtitles; scene effects observe the accepted saved state.
      return;
    }
    if(id==="cathedral-custodian"){
      startCathedralDialogue(!p.custodianMet?"first":!p.anomalyHeard?"anomaly":
        p.altarOpen&&!p.altarHintHeard?"hint":p.recordingHeard&&!p.completed?"farewell":
        !p.altarOpen?"archiveHint":"repeat");
      return;
    }
    if(id==="cathedral-altar-door"){
      setCathedralMessage(p.altarOpen?"La puerta del altar est\u00e1 abierta. La transmisi\u00f3n original aguarda al fondo.":
        "Las marcas del Archivo a\u00fan no forman una secuencia completa.");
      return;
    }
    if(id==="cathedral-abyss"){
      if (p.completed) { setCathedralFinalOpen(false); enterScenario("abyss-throne"); }
      else setCathedralMessage("El portal permanece sellado. Termin? la transmisi?n del Altar de la Primera Voz.");
      return;
    }
    if(id.startsWith("cathedral-tone-")){
      const tone=id.slice("cathedral-tone-".length);
      if(!p.altarTuning){setCathedralMessage("Primero examin\u00e1 el Altar de la Primera Voz.");return;}
      if(p.altarActivated){setCathedralMessage("Los tres resonadores ya estabilizaron la transmisi\u00f3n.");return;}
      if(!p.visionActive){setCathedralMessage("Las marcas del resonador est\u00e1n ocultas. Activ\u00e1 la Visi\u00f3n de Frecuencia.");return;}
      if(p.altarSequence.includes(tone))return;
      const expected=CATHEDRAL_TONES[p.altarSequence.length];
      const next=commitCathedral("altar-node",tone);
      if(tone!==expected){
        cathedralPuzzleNotice("SE\u00d1AL INESTABLE","SINTON\u00cdA INTERRUMPIDA","No... la frecuencia todav\u00eda no est\u00e1 alineada.");
      } else if(next.altarActivated) {
        startCathedralDialogue("altar");
      } else {
        cathedralPuzzleNotice("ALTAR DE LA PRIMERA VOZ","RESONADOR ALINEADO",tone.toUpperCase()+" responde. "+next.altarSequence.length+"/3.","#9ce7d4","success");
      }
      return;
    }
    if(id==="cathedral-altar"){
      if(!p.altarOpen){setCathedralMessage("El n\u00facleo no responde. Reconstru\u00ed los tres recuerdos del Archivo.");return;}
      if(p.completed){setCathedralFinalOpen(true);return;}
      if(p.recordingHeard){startCathedralDialogue("farewell");return;}
      if(p.altarActivated){startCathedralDialogue("altar");return;}
      if(!p.altarTuning){
        commitCathedral("altar");
        setCathedralMessage("Tres resonadores rodean el altar. Us\u00e1 la Visi\u00f3n de Frecuencia para leer sus marcas y sintonizarlos.");
        return;
      }
      setCathedralMessage("La transmisi\u00f3n necesita alinear los tres resonadores. El Custodio conoce una pista.");
    }
  }
  useEffect(()=>{
    if(!cathedralTransition)return undefined;
    const timer=window.setTimeout(()=>setCathedralTransition(false),520);
    return ()=>window.clearTimeout(timer);
  },[cathedralTransition]);
  useEffect(()=>{
    if(activeScene!=="underworld"||combatHearts===0){
      clearUnderworldDialogue();
      underworldAmbientAgeRef.current=0;
      underworldAmbientPositionRef.current=null;
      underworldAmbientNextRef.current=100+Math.random()*60;
      underworldAmbientLastRef.current=null;
      underworldSentinelEncounterRef.current=0;
      if(combatHearts===0)setUnderworldMessage(null);
      if(activeScene!=="underworld")setUnderworldSceneReady(false);
    }
  },[activeScene,combatHearts]);
  useEffect(()=>{
    if(activeScene!=="underworld"||!underworldSceneReady||underworldProgress.introSeen||underworldDialogue||underworldMessage||paused||combatHearts===0)return;
    const timer=window.setTimeout(()=>startUnderworldSequence("intro"),850);
    return ()=>window.clearTimeout(timer);
  },[activeScene,underworldSceneReady,underworldProgress.introSeen,underworldDialogue,underworldMessage,paused,combatHearts]);
  useEffect(()=>{
    if(activeScene!=="underworld"||!underworldSceneReady||underworldProgress.testigoHealth!==0||underworldProgress.testigoDefeatLineSeen||underworldDialogue||paused||combatHearts===0)return;
    const timer=window.setTimeout(()=>startUnderworldSequence("testigo-defeat"),180);
    return ()=>window.clearTimeout(timer);
  },[activeScene,underworldSceneReady,underworldProgress.testigoHealth,underworldProgress.testigoDefeatLineSeen,underworldDialogue,paused,combatHearts]);
  useEffect(()=>{
    if(activeScene!=="underworld"||!underworldDialogue||underworldDialogue.mode!=="auto"||paused||combatHearts===0)return;
    const line=UNDERWORLD_DIALOGUES[UNDERWORLD_SEQUENCES[underworldDialogue.key].ids[underworldDialogue.index]];
    const timer=window.setTimeout(()=>advanceUnderworldDialogue(),underworldSubtitleDuration(line.text));
    return ()=>window.clearTimeout(timer);
  },[activeScene,underworldDialogue,paused,combatHearts]);
  useEffect(()=>{
    if(activeScene!=="underworld"||!underworldSceneReady)return;
    const timer=window.setInterval(()=>{
      const progress=underworldProgressRef.current;
      const position=underworldPlayerRef.current;
      const previous=underworldAmbientPositionRef.current;
      underworldAmbientPositionRef.current=position ? {x:position.x,z:position.z} : null;
      if(paused||mapOpen||inventoryOpen||combatHearts===0||underworldDialogueRef.current||underworldMessage||!progress.introSeen||!position)return;
      if(!previous||Math.hypot(position.x-previous.x,position.z-previous.z)<.08)return;
      if(progress.bridgeCrossed&&(progress.enemies.some((remaining)=>remaining>0)||progress.gargolaHealth>0||progress.testigoHealth>0))return;
      underworldAmbientAgeRef.current+=1;
      if(underworldAmbientAgeRef.current<underworldAmbientNextRef.current)return;
      const id=chooseUnderworldRandom(underworldAmbientLastRef.current);
      if(startUnderworldSequence(id)){
        underworldAmbientLastRef.current=id;
        underworldAmbientAgeRef.current=0;
        underworldAmbientNextRef.current=100+Math.random()*60;
      }
    },1000);
    return ()=>window.clearInterval(timer);
  },[activeScene,underworldSceneReady,paused,mapOpen,inventoryOpen,combatHearts,underworldMessage]);
  function finishChapter10Sequence(){
    if(chapter10Sequence==="core")commitChapter10("signal-detect");
    if(chapter10Sequence==="hugo")commitChapter10("hugo-consult");
    if(chapter10Sequence==="finale"){commitChapter10("complete");setChapter10Sequence("complete");return;}
    setChapter10Sequence(null);
  }
  function playChapter10Signal(){
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass)return;
    const context=new AudioContextClass();
    const start=context.currentTime;
    [220,330,666].forEach((frequency,index)=>{
      const oscillator=context.createOscillator();
      const gain=context.createGain();
      oscillator.type="sine";
      oscillator.frequency.value=frequency;
      gain.gain.setValueAtTime(0,start+index*.18);
      gain.gain.linearRampToValueAtTime(.028,start+index*.18+.04);
      gain.gain.exponentialRampToValueAtTime(.001,start+index*.18+.42);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start+index*.18);
      oscillator.stop(start+index*.18+.44);
    });
    window.setTimeout(()=>context.close().catch(()=>{}),1300);
  }
  function selectChapter10Channel(channel){
    const before=chapter10ProgressRef.current;
    const next=commitChapter10("channel",channel);
    setChapter10PuzzleError(!next.signalReconstructed&&next.channelInput.length===0&&before.channelInput.length<3);
    if(next.signalReconstructed&&!before.signalReconstructed){playChapter10Signal();setStudioWorkbench(null);setChapter10Sequence("finale");}
  }
  useEffect(()=>{
    if(activeScene!=="store"||!storeInvaded)return;
    if(!storeInvasionProgressRef.current.started)commitInvasion("enter");
    if(storeSceneReady&&!storeInvasionProgressRef.current.introSeen&&!storeEvent&&!paused&&!mapOpen&&!conversation&&!jukeboxOpen&&!invasionPanel)beginStoreEvent("invasion");
  },[activeScene,storeInvaded,storeSceneReady,storeInvasionProgress.introSeen,storeEvent,paused,mapOpen,conversation,jukeboxOpen,invasionPanel]);
  useEffect(()=>{if(!invasionNotice)return;const timer=window.setTimeout(()=>setInvasionNotice(null),4300);return()=>window.clearTimeout(timer);},[invasionNotice]);
  useEffect(()=>{if(!matrixCinematic)return;const timer=window.setTimeout(()=>setMatrixCinematic(null),matrixCinematic==="intro"?4500:3200);return()=>window.clearTimeout(timer);},[matrixCinematic]);
  function examineMatrix(id){
    const p=matrixProgressRef.current;
    if(id==="nex9")commitMatrix("nex-meet");
    if(id==="sentinel")commitMatrix("sentinel-meet");
    if(id==="memoryFragment"&&(!p.memoryOpen||p.memoryFragment))return;
    if(id==="module"&&(!p.blocksOpen||p.moduleTaken))return;
    if(id==="evidence"&&(!p.heavyDefeated||p.evidenceFound))return;
    if(id==="exitPortal"&&!p.archiveRead)return;
    setMatrixPanel(id);
  }
  function changeMatrixTransforms(next){setMatrixTransforms(next);matrixTransformsRef.current=next;for(const [id,transform] of Object.entries(next))matrixAssetApiRef.current?.apply(id,transform);}
  function onCombatDamage(amount = 1) {
    if (paused) return;
    const damage = receiveCombatDamage(combatHeartsRef.current, combatInvulnerableUntil.current, performance.now(), amount);
    if (!damage) return;
    combatInvulnerableUntil.current = damage.invulnerableUntil;
    const health = damage.hearts;
    combatHeartsRef.current = health;
    setCombatHearts(health);
    setDamageTick(tick => tick + 1);
    if (health === 0 && activeScene === "underworld") { clearUnderworldDialogue(); setUnderworldMessage(null); }
    if (health === 0 && activeScene === "abyss-throne") { setThroneDialogue(null); setThroneMessage(null); }
    if (health === 0 && activeScene === "buenos-aires-2049") {
      setCityDialogue(null); setCityNotice(null); setCitySequenceLine(null); setCityCombatHint(null); setCityInterference(false);
    }
    if (health === 0 && document.pointerLockElement) document.exitPointerLock();
  }
  function replayInvasionBoss() {
    if(!storeInvasionProgressRef.current.bossDefeated)return;
    commitInvasion("boss-replay");
    combatHeartsRef.current=3;setCombatHearts(3);
    combatInvulnerableUntil.current=performance.now()+1800;
    storePlayerRef.current={x:0,z:-5.5,yaw:Math.PI,viewYaw:0};
    setInvasionPanel(null);setInvasionCrateHeld(false);
    setCombatRetryKey(key=>key+1);
    setInvasionNotice("COMBATE REINICIADO / Los tres focos y las pistas se conservan.");
  }
  function retryCombat() {
    combatHeartsRef.current = 3; setCombatHearts(3);
    combatInvulnerableUntil.current = performance.now() + 1800;
    if(activeScene==="store" && storeInvaded){
      commitInvasion("retry");
      storePlayerRef.current={x:0,z:storeInvasionProgressRef.current.transmissionOff?-5.5:-2,yaw:Math.PI,viewYaw:0};
      setInvasionPanel(null);setInvasionCrateHeld(false);setCombatRetryKey(key=>key+1);return;
    }
    if(activeScene==="chapter16-heart"){
      commitChapter16(chapter16ProgressRef.current.anomalyAwake ? "retry-final" : "retry");
      chapter16PlayerRef.current={x:0,z:-17.1,yaw:Math.PI,viewYaw:0};
      setChapter16Panel(null);setChapter16DiaryOpen(false);setChapter16Notice("CHECKPOINT / ARENA FINAL. La cinta y el patrón se conservaron.");
      setCombatRetryKey(key=>key+1);return;
    }
    if(activeScene==="buenos-aires-2049"){
      commitCity("vigilante-retry"); cityPlayerRef.current={...VIGILANTE_CHECKPOINT};
      setCityDialogue(null);setCityNotice(null);setCityInterference(false);setCityCombatHint(null);
      setCitySequenceLine(null);setNearby(null);setCombatRetryKey(key=>key+1);return;
    }
    if(activeScene==="abyss-throne"){
      commitThrone("retry");
      thronePlayerRef.current={x:0,z:-54,yaw:Math.PI,viewYaw:0};
      setThroneDialogue(null);setThroneMessage("CHECKPOINT / TRONO NEGRO. Los acertijos se conservan.");
      setThroneResetKey(key=>key+1);return;
    }
    if(activeScene==="underworld"){
      underworldPlayerRef.current={x:0,z:underworldProgressRef.current.ferryCompleted?-33:10.5,yaw:Math.PI,viewYaw:0};
      clearUnderworldDialogue();
      setUnderworldMessage(underworldProgressRef.current.ferryCompleted ? "CHECKPOINT / PLATAFORMA RITUAL" : "CHECKPOINT / PUENTE DE LAS ALMAS");
      setCombatRetryKey(key=>key+1);return;
    }
    if(activeScene==="matrix"){
      const progress=commitMatrix('retry');
      const checkpoint=matrixSafeCheckpoint(progress);
      if(checkpoint!==matrixProgressRef.current.checkpoint){
        const repaired={...matrixProgressRef.current,checkpoint};
        matrixProgressRef.current=repaired;setMatrixProgress(repaired);
      }
      const position=matrixTransformsRef.current["checkpoint-"+checkpoint]?.position||[0,0,20];
      matrixPlayerRef.current={x:position[0],z:position[2],yaw:Math.PI,viewYaw:0};
      setMatrixMessage("CHECKPOINT / "+checkpoint.toUpperCase());
      setCombatRetryKey(key=>key+1);return;
    }
    if (activeScene === "parthenon") {
      const p = parthenonProgressRef.current;
      if (p.medusaEncounterSeen && !p.medusaBossDefeated && parthenonBossApiRef.current) {
        parthenonBossApiRef.current.retry();
        setParthenonMessage("CHECKPOINT / SANTUARIO DE MEDUSA");
        return;
      }
      commitParthenon("retry");
      parthenonPlayerRef.current = {x:0,z:5,yaw:Math.PI,viewYaw:0};
      setParthenonMessage("CHECKPOINT / PATIO DE LOS GUARDIANES");
    } else {
      commitLostShip("orb-enemy-reset");
      lostShipPlayerRef.current = {x:12,z:-16,yaw:Math.PI,viewYaw:0};
      setLostShipMessage("CHECKPOINT / CÁMARA DE RESONANCIA");
    }
    setCombatRetryKey(key => key + 1);
  }
  function restartUnderworldLevel() {
    if (activeScene !== "underworld" && activeScene !== "cathedral" && activeScene !== "abyss-throne") return;
    setUnderworldResetOpen(false);
    setCathedralResetOpen(false);
    const freshProgress = normalizeUnderworldProgress(null, true);
    underworldProgressRef.current = freshProgress;
    setUnderworldProgress(freshProgress);
    const freshCathedralProgress = normalizeCathedralProgress(null, false);
    cathedralProgressRef.current = freshCathedralProgress;
    setCathedralProgress(freshCathedralProgress);
    cathedralPlayerRef.current = null;
    throneProgressRef.current = normalizeThroneProgress(null, false);
    setThroneProgress(throneProgressRef.current);
    thronePlayerRef.current = null;
    cityProgressRef.current = normalizeBuenosAiresProgress(null, false); setCityProgress(cityProgressRef.current); setCitySequenceLine(null); setCityFeedback(null); cityPlayerRef.current = null;
    setCathedralDialogue(null);
    setCathedralMessage(null);
    setCathedralFinalOpen(false);
    setCathedralDiaryOpen(false);
    setCathedralTransition(false);
    setCathedralFeedback(null);
    setCathedralCinema(null);
    setCathedralReveal(false);
    underworldPlayerRef.current = { x: 0, z: 10.5, yaw: Math.PI, viewYaw: 0 };
    combatHeartsRef.current = 3;
    setCombatHearts(3);
    combatInvulnerableUntil.current = performance.now() + 1800;
    clearUnderworldDialogue();
    setUnderworldSceneReady(false);
    setUnderworldMessage(null);
    underworldAmbientAgeRef.current = 0;
    underworldAmbientPositionRef.current = null;
    underworldAmbientNextRef.current = 100 + Math.random() * 60;
    underworldAmbientLastRef.current = null;
    underworldSentinelEncounterRef.current = 0;
    setMapOpen(false);
    setInventoryOpen(false);
    setOrbStatus({ phase: "ready", cooldown: 0 });
    setNearby(null);
    setFirstPerson(false);
    setJumping(false);
    setDamageTick(0);
    if (document.pointerLockElement) document.exitPointerLock();
    onPause?.(false);
    setCombatRetryKey((key) => key + 1);
    setActiveScene("underworld");
  }
  function restartCathedralLevel() {
    if (activeScene !== "cathedral" || !underworldProgressRef.current.completed) return;
    setCathedralResetOpen(false);
    throneProgressRef.current = normalizeThroneProgress(null, false);
    setThroneProgress(throneProgressRef.current);
    thronePlayerRef.current = null;
    cityProgressRef.current = normalizeBuenosAiresProgress(null, false); setCityProgress(cityProgressRef.current); setCitySequenceLine(null); setCityFeedback(null); cityPlayerRef.current = null;
    const freshProgress = advanceCathedral(null, "enter", null, true);
    cathedralProgressRef.current = freshProgress;
    setCathedralProgress(freshProgress);
    cathedralPlayerRef.current = { x: 0, z: CATHEDRAL_LAYOUT.spawnZ, yaw: Math.PI, viewYaw: 0 };
    setCathedralDialogue(null);
    setCathedralMessage(null);
    setCathedralFinalOpen(false);
    setCathedralDiaryOpen(false);
    setCathedralTransition(false);
    setCathedralFeedback(null);
    setCathedralCinema(null);
    setCathedralReveal(false);
    setCathedralSequenceSkip(0);
    setMapOpen(false);
    setInventoryOpen(false);
    setOrbStatus({ phase: "ready", cooldown: 0 });
    setNearby(null);
    setFirstPerson(false);
    setJumping(false);
    setDamageTick(0);
    combatHeartsRef.current = 3;
    setCombatHearts(3);
    combatInvulnerableUntil.current = performance.now() + 1800;
    if (document.pointerLockElement) document.exitPointerLock();
    onPause?.(false);
    setCathedralResetKey((key) => key + 1);
  }
  function restartMatrixForTesting() {
    if (!import.meta.env.DEV || activeScene !== "matrix") return;
    const freshProgress = advanceMatrixProgress(MATRIX_INITIAL, "enter", true);
    matrixProgressRef.current = freshProgress;
    setMatrixProgress(freshProgress);
    matrixPlayerRef.current = { x: 0, z: MATRIX_LAYOUT.spawnZ, yaw: Math.PI, viewYaw: 0 };
    combatHeartsRef.current = 3;
    setCombatHearts(3);
    combatInvulnerableUntil.current = performance.now() + 1800;
    setMatrixPanel(null);
    setMatrixCinematic(null);
    setMatrixBossStatus({ phase: "idle", health: MATRIX_HEALTH.boss, maxHealth: MATRIX_HEALTH.boss, nodes: [false, false, false] });
    setMatrixMessage("PUERTA 03 REINICIADA / Empezá desde la Ciudad Incompleta.");
    setOrbStatus({ phase: "ready", cooldown: 0 });
    setNearby(null);
    setFirstPerson(false);
    setJumping(false);
    setDamageTick(0);
    setCombatRetryKey(key => key + 1);
  }
  function examineParthenon(id) {
    const p = parthenonProgressRef.current;
    if (id === "guardianInscription") commitParthenon("guardian-clue");
    if (id === "courtRecord") commitParthenon("seal-clue", "court");
    if (id === "reflectorRecord") commitParthenon("seal-clue", "reflector");
    if (id === "sanctuaryRecord") commitParthenon("seal-clue", "sanctuary");
    if (id === "frequencyFragment02") {
      if (!p.frequencyFragment02Collected) { commitParthenon("fragment-collect"); setParthenonMessage("NEONBOY: Esto tiene el mismo símbolo que las otras puertas. Mejor llevarlo a la nave. FRAGMENTO DE FRECUENCIA 02 OBTENIDO."); }
      return;
    }
    if (id === "sanctuaryAltar" && p.altarRead && p.cursedHopliteHealth === 0 && !p.medusaBossDefeated) {
      if (parthenonBossApiRef.current?.start()) { setParthenonPanel(null); return; }
    }
    if (id === "sanctuaryAltar" && p.templeSealsCompleted && p.medusaFirstEncounterSeen) commitParthenon("altar-read");
    setParthenonPanel(id);
  }
  function changeParthenonTransforms(next) {
    parthenonTransformsRef.current = next;
    setParthenonTransforms(next);
    for (const [id, transform] of Object.entries(next)) parthenonBossApiRef.current?.apply(id, transform);
  }
  function closeLostShipPanel() {
    if (lostShipPanel === "orb") commitLostShip("orb-acknowledge");
    setLostShipPanel(null);
  }
  function examineLostShip(id) {
    const progress = lostShipProgressRef.current;
    if (id === "returnPortal") { setLostShipPanel("return"); return; }
    if (id === "arrivalLog") { commitLostShip("access-log"); setLostShipPanel("journal"); return; }
    if (id === "arrivalConsole" || id === "accessPanel") { setLostShipPanel("access"); return; }
    if (!progress.accessGranted) { setLostShipMessage("La compuerta de llegada sigue cerrada. Buscá el registro y descifrá el acceso."); return; }
    if (id === "corridorSign") {
      commitLostShip("locker-clue", "sign");
      if (!progress.eventsSeen.includes("corridor")) {
        commitLostShip("event", "corridor");
        lostShipEffectRef.current = { type: "corridor", until: performance.now() + 2400 };
        setLostShipMessage("La luz del pasillo se apagó. Un golpe sonó detrás de una compuerta, pero no hay nadie.");
      }
      setLostShipPanel("journal"); return;
    }
    if (id === "corridorWindow") {
      if (!progress.eventsSeen.includes("window")) {
        commitLostShip("event", "window");
        lostShipEffectRef.current = { type: "window", until: performance.now() + 2500 };
        setLostShipMessage("Una silueta imposible se recorta contra el vacío. Al mirar otra vez, desapareció.");
      } else setLostShipMessage("Solo se ven las nubes violetas del vacío dimensional.");
      return;
    }
    if (id === "corridorMonitor") { commitLostShip("locker-clue", "monitor"); setLostShipPanel("journal"); return; }
    if (id === "reactor") { commitLostShip("reactor-examine"); setLostShipPanel("circuit"); return; }
    if (id === "circuit") { setLostShipPanel("circuit"); return; }
    if (id === "reactorLog") { commitLostShip("navigation-clue", "reactor"); setLostShipPanel("journal"); return; }
    if (id === "moduleCrate") {
      if (!progress.moduleTaken) {
        commitLostShip("module-take");
        setLostShipMessage("MÓDULO ENERGÉTICO OBTENIDO · Examiná el reactor y usalo desde el inventario.");
      } else setLostShipMessage("El contenedor de mantenimiento está vacío.");
      return;
    }
    if (id === "storageLog") {
      commitLostShip("locker-clue", "log");
      commitLostShip("navigation-clue", "storage");
      setLostShipPanel("journal"); return;
    }
    if (id === "locker") { setLostShipPanel("locker"); return; }
    if (id === "lifeSupport") { setLostShipPanel("life"); return; }
    if (id === "bridgeDoor") {
      if (!progress.powerRestored) setLostShipMessage("La puerta del puente necesita energía principal. Restaurá el reactor primero.");
      else if (!progress.lifeStable) setLostShipMessage("La energía ya funciona. Falta equilibrar los reguladores en D / Soporte vital y pulsar Estabilizar soporte vital.");
      else if (!progress.lockerOpened) setLostShipMessage("Falta la tarjeta del armario de seguridad.");
      else if (!progress.bridgeCardUsed) setLostShipMessage("Acercate a la puerta y usá la tarjeta desde el inventario.");
      else setLostShipMessage("La puerta del puente ya está abierta.");
      return;
    }
    if (!progress.bridgeCardUsed) { setLostShipMessage("El puente de mando sigue cerrado."); return; }
    if (id === "navigation") { commitLostShip("navigation-clue", "bridge"); setLostShipPanel(parthenonProgressRef.current.frequencyFragment02Collected ? "fragment02" : "navigation"); return; }
    if (id === "traveler") { setLostShipPanel("traveler"); return; }
    if (id === "memory") {
      if (!progress.navigationRestored) setLostShipMessage("La cápsula de memoria no responde. Restaurá la navegación primero.");
      else if (!progress.memoryTaken) { commitLostShip("memory-take"); setLostShipMessage("FRAGMENTO DE MEMORIA obtenido. Usalo en el archivo desde el inventario."); }
      else setLostShipMessage("Ya recuperaste el fragmento de memoria.");
      return;
    }
    if (id === "orbReceiver") {
      if (!progress.orbDoorOpen) setLostShipMessage("Reactivá los tres nodos con el Orbe Neon.");
      else if (!progress.orbEnemyDefeated) setLostShipMessage("El eco de frecuencia interfiere con el receptor.");
      else if (!progress.orbReceiverActivated) setLostShipMessage("Lanzale el Orbe Neon al cristal para estabilizar PUERTA 02.");
      else setLostShipPanel("door02");
      return;
    }
    if (id === "archive") { setLostShipPanel("archive"); return; }
  }
  function changeLostShipTransforms(next) {
    lostShipTransformsRef.current = next;
    setLostShipTransforms(next);
    for (const [id, transform] of Object.entries(next)) lostShipAssetApiRef.current?.apply(id, transform);
  }
  function examineRooftop(id) {
    if (rooftopPhase === "danger" && id !== "safeZone") return;
    if (id === "stairDoor") { openMap(); return; }
    if (id === "safeZone") {
      if (rooftopPhase === "danger") {
        commitRooftop("safe");
        setRooftopPhaseAge(0);
        setRooftopPhase("anomaly");
      } else setRooftopMessage("La franja verde marca un lugar protegido de la antena.");
      return;
    }
    if (id === "powerPanel") { commitRooftop("explore"); commitRooftop("panel"); setRooftopPuzzle("power"); return; }
    if (id === "mainAntenna") { if (lostShipProgressRef.current.signalDecoded) { setLostShipPanel("link"); return; } setRooftopPuzzle("antenna"); return; }
    if (id === "receiver") { setRooftopPuzzle("receiver"); return; }
    setRooftopMessage(id === "waterTank" ? "El tanque de agua retumba con cada trueno." : "Equipo de mantenimiento de finales de los 90.");
  }
  function changeRooftopTransforms(next) {
    rooftopTransformsRef.current = next;
    setRooftopTransforms(next);
    for (const [id, transform] of Object.entries(next)) rooftopAssetApiRef.current?.apply(id, transform);
  }
  useEffect(() => {
    if (activeScene !== "rooftop" || paused || mapOpen || inventoryOpen) return undefined;
    let age = 0;
    const timer = window.setInterval(() => {
      const pos = rooftopPlayerRef.current;
      const progress = rooftopProgressRef.current;
      if (rooftopPhase === "idle") {
        if (progress.introSeen && !progress.explored && pos && Math.hypot(pos.x, pos.z - 8.1) > 3.5) commitRooftop("explore");
        return;
      }
      age += .1;
      setRooftopPhaseAge(age);
      if (rooftopPhase === "intro" && age >= 7) { commitRooftop("intro"); setRooftopPhase("idle"); }
      if (rooftopPhase === "danger") {
        const safe = rooftopTransformsRef.current.safeZone?.position || [-7.4, 0, .1];
        if (pos && Math.hypot(pos.x - safe[0], pos.z - safe[2]) < 1.7) {
          commitRooftop("safe");
          setRooftopPhase("anomaly");
        } else if (age >= 12) {
          rooftopAssetApiRef.current?.teleport(safe[0], safe[2]);
          commitRooftop("safe");
          setRooftopMessage("La descarga te obligó a retroceder a una zona protegida.");
          setRooftopPhase("anomaly");
        }
      }
      if (rooftopPhase === "anomaly" && age >= 11) {
        commitRooftop("anomaly");
        setRooftopPhase("idle");
        setRooftopMessage("El receptor volvió a encenderse. Investigá la transmisión.");
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [activeScene, rooftopPhase, paused, mapOpen, inventoryOpen]);

  gameSnapshotRef.current = () => ({
    scene: activeScene === "frequency" ? "arcade" : activeScene, credits: creditsRef.current, selectedId, activeGroup,
    storyProgress, studioProgress, masterTape, clubQuest, rikyProgress, friendsProgress, arcadeProgress, rooftopProgress, lostShipProgress, parthenonProgress, matrixProgress, storeInvasionProgress, chapter10Progress, underworldProgress, cathedralProgress, throneProgress, cityProgress, chapter15Progress, chapter16Progress, combatHearts, mapUnlocks: unlockedScenarios,
    positions: { "epilogue-store": epiloguePlayerRef.current, "buenos-aires-2049": cityPlayerRef.current, "chapter15-studio": chapter15StudioPlayerRef.current, "chapter15-store": chapter15StorePlayerRef.current, "chapter16-heart": chapter16PlayerRef.current, store: storePlayerRef.current, studio: studioPlayerRef.current, club: clubPlayerRef.current, arcade: arcadePlayerRef.current, rooftop: rooftopPlayerRef.current, "lost-ship": lostShipPlayerRef.current, parthenon: parthenonPlayerRef.current, matrix: matrixPlayerRef.current, underworld: underworldPlayerRef.current, cathedral: cathedralPlayerRef.current, "abyss-throne": thronePlayerRef.current },
  });
  function advanceStoreStep(event) {
    const next = advanceStoreInvestigation(arcadeProgressRef.current, event);
    if (next !== arcadeProgressRef.current) {
      arcadeProgressRef.current = next;
      setArcadeProgress(next);
    }
  }
  function beginStoreEvent(type) {
    if (storeEventRef.current.type || pausedRef.current || mapOpen) return;
    storeEventRef.current = { type, age: 0 };
    setStoreEventLine(0);
    setStoreEvent(type);
  }
  openMapRef.current = openMap;
  useEffect(() => {
    if (!gameApiRef) return undefined;
    gameApiRef.current = {
      getSnapshot: () => gameSnapshotRef.current?.(),
      openMap: () => openMapRef.current?.(),
    };
    return () => { gameApiRef.current = null; };
  }, [gameApiRef]);
  useEffect(() => {
    if (!onAutosave) return undefined;
    const timer = window.setTimeout(() => onAutosave(gameSnapshotRef.current?.()), 700);
    return () => window.clearTimeout(timer);
  }, [onAutosave, activeScene, credits, selectedId, activeGroup, storyProgress, studioProgress, masterTape, clubQuest, rikyProgress, friendsProgress, arcadeProgress, rooftopProgress, lostShipProgress, parthenonProgress, matrixProgress, storeInvasionProgress, chapter10Progress, underworldProgress, cathedralProgress, throneProgress, cityProgress, chapter15Progress, chapter16Progress, combatHearts, mapUnlocks]);
  useEffect(() => () => onAutosave?.(gameSnapshotRef.current?.()), [onAutosave]);
  useEffect(() => {
    if (!onAutosave) return undefined;
    const timer = window.setInterval(() => onAutosave(gameSnapshotRef.current?.()), 7000);
    return () => window.clearInterval(timer);
  }, [onAutosave]);

  useEffect(() => {
    if (paused || frequencyPhase === "idle" || frequencyPhase === "explore") return undefined;
    const next = {
      intake: [5400, () => { setActiveScene("frequency"); setFrequencyPhase("explore"); setFrequencyMessage("¿Dónde estoy...? Esto no parece parte del Arcade."); }],
      vision: [4400, () => { setFrequencyPhase("presence"); setFrequencyMessage(""); }],
      presence: [4300, () => setFrequencyPhase("collapse")],
      collapse: [3800, () => finishFrequency09()],
    }[frequencyPhase];
    if (!next) return undefined;
    const clock = frequencyClockRef.current;
    if (clock.phase !== frequencyPhase) {
      clock.phase = frequencyPhase;
      clock.remaining = next[0];
    }
    clock.started = performance.now();
    const timer = window.setTimeout(next[1], clock.remaining);
    return () => {
      window.clearTimeout(timer);
      clock.remaining = Math.max(0, clock.remaining - (performance.now() - clock.started));
    };
  }, [frequencyPhase, paused]);
  useEffect(() => {
    if (frequencyPhase === "presence" && !paused && frequencySoundRef.current) {
      frequencySoundRef.current.currentTime = 0;
      frequencySoundRef.current.play().catch(() => {});
    }
  }, [frequencyPhase, paused]);
  useEffect(() => {
    const sound = frequencySoundRef.current;
    if (sound) { if (paused) sound.pause(); else if (frequencyPhase === "intake") sound.play().catch(() => {}); }
    const hum = frequencyHumRef.current?.context;
    if (hum) { if (paused) hum.suspend().catch(() => {}); else hum.resume().catch(() => {}); }
  }, [paused]);
  useEffect(() => () => stopFrequencyAudio(), []);
  useEffect(() => {
    if (activeScene !== "store" || !storeAltered || arcadeProgress.recordStoreRevisitedAfterVision) return;
    const next = revisitStoreAfterVision(arcadeProgressRef.current);
    arcadeProgressRef.current = next;
    setArcadeProgress(next);
  }, [activeScene, storeAltered, arcadeProgress.recordStoreRevisitedAfterVision]);
  useEffect(() => {
    if (activeScene !== "store" || !storeAltered || storeInvaded || !storeSceneReady || paused || mapOpen ||
      inventoryOpen || conversation || jukeboxOpen || archiveOpen || sessionsOpen || storeEvent || storeMessage) return;
    if (!arcadeProgress.recordStoreAlteredIntroSeen) beginStoreEvent("intro");
    else if (arcadeProgress.recordStoreTitoInterviewed && !arcadeProgress.recordStoreJukeboxAnomalySeen &&
      nearby?.kind === "jukebox") beginStoreEvent("jukebox");
    else if (storeGhostLoaded && arcadeProgress.recordStoreAlteredIntroSeen &&
      arcadeProgress.recordStoreTitoInterviewed && arcadeProgress.recordStoreJukeboxAnomalySeen &&
      arcadeProgress.recordStoreStrangeRecordSeen && arcadeProgress.recordStoreReverseClueKnown &&
      !arcadeProgress.recordStoreGhostSeen)
      beginStoreEvent("ghost");
  }, [activeScene, storeAltered, storeInvaded, storeSceneReady, paused, mapOpen, inventoryOpen, conversation,
    jukeboxOpen, archiveOpen, sessionsOpen, storeEvent, storeMessage, nearby, arcadeProgress, storeGhostLoaded]);
  useEffect(() => {
    if (!storeEvent || activeScene !== "store") return undefined;
    if (storeEventRef.current.type !== storeEvent) storeEventRef.current = { type: storeEvent, age: 0 };
    let frame;
    let last = performance.now();
    const duration = { intro: 5.1, jukebox: 3.5, ghost: 4.5, invasion: 6.3 }[storeEvent];
    const tick = (now) => {
      if (!pausedRef.current && !mapOpen) {
        storeEventRef.current.age += Math.min(1, Math.max(0, (now - last) / 1000));
        const line = storeEvent === "invasion" ? Math.min(2, Math.floor(storeEventRef.current.age / 2.1)) : storeEvent === "intro" ? Math.min(2, Math.floor(storeEventRef.current.age / 1.65)) :
          storeEvent === "ghost" ? (storeEventRef.current.age >= 3.75 ? 2 : Number(storeEventRef.current.age >= 1.7)) : 0;
        setStoreEventLine((previous) => previous === line ? previous : line);
      }
      last = now;
      if (storeEventRef.current.age >= duration) {
        if (storeEvent === "invasion") commitInvasion("intro"); else advanceStoreStep(storeEvent);
        storeEventRef.current = { type: null, age: 0 };
        setStoreEvent(null);
        if (storeEvent === "ghost") setStoreMessage({
          title: "LA PISTA PARA HUGO",
          lines: ["Había algo ahí. Y no parecía de este mundo.",
            "Una frecuencia extraña, grabaciones imposibles y un mensaje para reproducir algo al revés...",
            "Creo que Hugo puede ayudarme con esto."],
        });
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [storeEvent, activeScene, mapOpen]);
  useEffect(() => {
    if (activeScene === "store") return;
    storeEventRef.current = { type: null, age: 0 };
    setStoreEvent(null);
    setStoreSceneReady(false);
    setStoreGhostLoaded(false);
    setStoreMessage(null);
    setInvasionPanel(null);setInvasionCrateHeld(false);setInvasionNotice(null);
  }, [activeScene]);
  useEffect(() => {
    if (activeScene !== "store" || !storeAltered || paused) return undefined;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return undefined;
    const context = new AudioContext();
    const hum = context.createOscillator(), gain = context.createGain();
    hum.type = "sine"; hum.frequency.value = 86;
    gain.gain.value = .0025;
    hum.connect(gain).connect(context.destination);
    hum.start();
    context.resume().catch(() => {});
    storeHumRef.current = context;
    return () => {
      hum.stop();
      context.close().catch(() => {});
      if (storeHumRef.current === context) storeHumRef.current = null;
    };
  }, [activeScene, storeAltered, paused]);
  useEffect(() => {
    const context = storeHumRef.current;
    if (!storeEvent || !context || context.state === "closed") return undefined;
    const source = context.createOscillator(), gain = context.createGain();
    source.type = storeEvent === "jukebox" ? "sawtooth" : "triangle";
    source.frequency.setValueAtTime(storeEvent === "invasion" ? 55 : storeEvent === "ghost" ? 68 : storeEvent === "jukebox" ? 390 : 115, context.currentTime);
    if (storeEvent === "jukebox") source.frequency.exponentialRampToValueAtTime(78, context.currentTime + .65);
    gain.gain.setValueAtTime(.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.018, context.currentTime + .04);
    gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .75);
    source.connect(gain).connect(context.destination);
    source.start();
    source.stop(context.currentTime + .78);
    let staticNoise = null;
    let staticFilter = null;
    let staticGain = null;
    if (storeEvent === "ghost" || storeEvent === "invasion") {
      const length = Math.floor(context.sampleRate * .42);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let index = 0; index < length; index++) samples[index] = Math.random() * 2 - 1;
      staticNoise = context.createBufferSource();
      staticFilter = context.createBiquadFilter();
      staticGain = context.createGain();
      staticNoise.buffer = buffer;
      staticFilter.type = "bandpass";
      staticFilter.frequency.value = 480;
      staticFilter.Q.value = .55;
      staticGain.gain.setValueAtTime(.0001, context.currentTime);
      staticGain.gain.linearRampToValueAtTime(.014, context.currentTime + .04);
      staticGain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .42);
      staticNoise.connect(staticFilter).connect(staticGain).connect(context.destination);
      staticNoise.start();
      staticNoise.stop(context.currentTime + .42);
    }
    return () => {
      try { source.stop(); } catch { /* Already stopped. */ }
      try { staticNoise?.stop(); } catch { /* Already stopped. */ }
      source.disconnect(); gain.disconnect();
      staticNoise?.disconnect(); staticFilter?.disconnect(); staticGain?.disconnect();
    };
  }, [storeEvent]);
  useEffect(() => { if (!standalone) closeRef.current?.focus(); }, [standalone]);
  useEffect(() => {

    const onKeyDown = (event) => {
      if (activeScene === "chapter16-heart" && (event.code === "KeyJ" || event.code === "Escape" && chapter16DiaryOpen) && !event.repeat && !paused && !mapOpen && !inventoryOpen && !chapter16Panel) {
        event.preventDefault(); event.stopImmediatePropagation();
        setChapter16DiaryOpen(open => event.code === "KeyJ" ? !open : false);
        return;
      }
      if (activeScene.startsWith("chapter15-") && event.code === "KeyJ" && !event.repeat &&
          !paused && !mapOpen && !inventoryOpen && (!chapter15Panel || chapter15Panel.kind === "diary") &&
          !/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || "") && !event.target?.isContentEditable) {
        event.preventDefault(); event.stopImmediatePropagation();
        if (chapter15Panel) setChapter15Panel(null); else openChapter15Diary();
        return;
      }
      if (activeScene.startsWith("chapter15-") && chapter15Panel && event.code === "KeyE" && !event.repeat) {
        if (CHAPTER15_DIALOGUES[chapter15Panel.kind]) { event.preventDefault(); event.stopImmediatePropagation(); advanceChapter15Dialogue(); }
        return;
      }
      if (activeScene.startsWith("chapter15-") && chapter15Panel && event.code === "Escape") {
        event.preventDefault(); event.stopImmediatePropagation();
        if ((chapter15Panel.kind === "ruloReveal" && !chapter15RevealReady) ||
            (chapter15Panel.kind === "ruloFarewell" && !chapter15InvokeReady)) skipChapter15Cinematic();
        else if (chapter15Panel.kind !== "ruloFinal") setChapter15Panel(null);
        return;
      }
      if (combatHearts === 0 && (activeScene === "lost-ship" || activeScene === "parthenon" || activeScene === "matrix" || activeScene === "underworld" || activeScene === "abyss-throne" || activeScene === "buenos-aires-2049" || (activeScene === "store" && storeInvaded))) return;
      if (activeScene === "frequency" && event.key === "Escape" && !paused) {
        event.preventDefault(); event.stopImmediatePropagation(); onPause?.(true); return;
      }
      if (gameOpen && !paused && event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); closeArcadeGame(); return; }
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || "") || event.target?.isContentEditable;
      if (event.code === "KeyR" && activeScene === "club" && concertPhase !== "idle" && !paused && !event.repeat && !typing) {
        event.preventDefault();
        event.stopImmediatePropagation();
        stopConcert();
        return;
      }
      if (event.code === "KeyI" && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey && !typing &&
        (inventoryOpen || (frequencyPhase === "idle" && !paused && !gameOpen && !mapOpen && !conversation && !jukeboxOpen && !archiveOpen && !sessionsOpen && !studioWorkbench && !studioAnalyzerOpen && studioAnomalyPhase === "idle" && !studioMessage && !clubMessage && !arcadeMessage && !parthenonPanel && !invasionPanel))) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (inventoryOpen) closeInventory(); else openInventory();
        return;
      }
      if (event.code === "KeyM" && frequencyPhase === "idle" && !gameOpen && !paused && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || "") && !event.target?.isContentEditable && (mapOpen || (!inventoryOpen && !jukeboxOpen && !conversation && !archiveOpen && !sessionsOpen && !studioWorkbench && !studioAnalyzerOpen && studioAnomalyPhase === "idle" && !parthenonPanel && !invasionPanel))) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (mapOpen) closeMap(); else openMap();
        return;
      }
      if (event.code === "KeyE" && activeScene === "underworld" && underworldDialogue?.mode === "conversation" && !event.repeat && !typing) {
        event.preventDefault(); event.stopImmediatePropagation(); advanceUnderworldDialogue(); return;
      }
      if (event.code === "KeyE" && activeScene === "cathedral" && cathedralDialogue && !event.repeat && !typing) {
        event.preventDefault(); event.stopImmediatePropagation(); advanceCathedralDialogue(); return;
      }
      if (event.key === "Escape") {
        if(chapter10Sequence)return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (paused) onPause?.(false);
        else if (mapOpen) closeMap();
        else if (inventoryOpen) closeInventory();
        else if (archiveOpen) setArchiveOpen(false);
        else if (sessionsOpen) setSessionsOpen(false);
        else if (studioAnalyzerOpen) { setStudioAnalyzerOpen(false); setStudioWorkbench("computer"); }
        else if (studioWorkbench) setStudioWorkbench(null);
        else if (clubMessage) setClubMessage(null);
        else if (arcadeMessage) setArcadeMessage(null);
        else if (rooftopPuzzle) setRooftopPuzzle(null);
        else if (lostShipPanel) closeLostShipPanel();
        else if (parthenonPanel) setParthenonPanel(null);
        else if (matrixPanel) setMatrixPanel(null);
        else if (cathedralDialogue) advanceCathedralDialogue(true);
        else if (cathedralFinalOpen) setCathedralFinalOpen(false);
        else if (cathedralMessage) setCathedralMessage(null);
        else if (underworldDialogue) advanceUnderworldDialogue(true);
        else if (underworldMessage) setUnderworldMessage(null);
        else if (invasionPanel) setInvasionPanel(null);
        else if (studioMessage) setStudioMessage(null);
        else if (conversation) closeConversation();
        else if (jukeboxOpen) closeJukebox();
        else if (onPause) onPause(true);
        else if (activeScene.startsWith("chapter15-") || activeScene === "studio" || activeScene === "club" || activeScene === "arcade" || activeScene === "rooftop" || activeScene === "lost-ship" || activeScene === "parthenon" || activeScene === "matrix" || activeScene === "underworld") openMap();
        else onClose?.();
      }
      if (event.key === "Tab" && !paused) {
        const focusRoot = gameOpen ? storeRef.current?.querySelector(".orbit-duel-cabinet") : inventoryOpen ? storeRef.current?.querySelector(".universe-inventory") : mapOpen ? storeRef.current?.querySelector(".universe-map") : jukeboxOpen ? storeRef.current?.querySelector(".record-jukebox") : sessionsOpen ? storeRef.current?.querySelector(".neon-sessions-archive") : archiveOpen ? storeRef.current?.querySelector(".record-store-archive") : chapter10Sequence ? storeRef.current?.querySelector(".chapter10-panel, .chapter10-complete") : invasionPanel ? storeRef.current?.querySelector(".store-invasion-panel") : conversation ? storeRef.current?.querySelector(".record-store-conversation") : studioAnalyzerOpen ? storeRef.current?.querySelector(".studio-signal-analyzer") : studioWorkbench ? storeRef.current?.querySelector(".studio-workbench") : storeRef.current;
        const focusable = [...(focusRoot?.querySelectorAll("button:not(:disabled), a[href]") || [])]
          .filter((element) => element.getClientRects().length);
        const index = focusable.indexOf(document.activeElement);
        if (!focusable.length) return;
        if (event.shiftKey && index <= 0) { event.preventDefault(); focusable[focusable.length - 1].focus(); }
        else if (!event.shiftKey && index === focusable.length - 1) { event.preventDefault(); focusable[0].focus(); }
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose, standalone, jukeboxOpen, activeVideoIndex, conversation, archiveOpen, sessionsOpen, studioWorkbench, studioAnalyzerOpen, studioAnomalyPhase, clubMessage, arcadeMessage, studioMessage, mapOpen, inventoryOpen, activeScene, paused, onPause, concertPhase, gameOpen, frequencyPhase, rooftopPuzzle, lostShipPanel, parthenonPanel, invasionPanel, chapter10Sequence, chapter15Panel, chapter16Panel, chapter16DiaryOpen, storeInvaded, combatHearts, underworldDialogue, underworldMessage, cathedralDialogue, cathedralFinalOpen, cathedralMessage]);
  useEffect(() => {
    if (studioAnomalyPhase !== "active" || activeScene !== "studio") return;
    let frame = 0;
    let last = performance.now();
    let reported = -1;
    let ended = false;
    let audioContext = null;
    let hum = null;
    let gain = null;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioContext = new AudioContext();
        hum = audioContext.createOscillator();
        gain = audioContext.createGain();
        hum.type = "sawtooth";
        hum.frequency.value = 54;
        gain.gain.value = 0;
        hum.connect(gain).connect(audioContext.destination);
        hum.start();
      }
    } catch { audioContext = null; }
    const tick = (now) => {
      const delta = Math.min(.1, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) {
        const age = Math.min(12, studioAnomalyRef.current.age + delta);
        studioAnomalyRef.current = { phase: "active", age };
        const step = age < 2.6 ? 0 : age < 5.1 ? 1 : age < 7.8 ? 2 : age < 10.2 ? 3 : 4;
        if (step !== reported) { reported = step; setStudioAnomalyStep(step); }
        if (gain && audioContext) {
          gain.gain.setTargetAtTime(age > 2 && age < 10 ? .008 + .006 * Math.sin(age * 8) ** 2 : 0, audioContext.currentTime, .06);
        }
        if (age >= 12 && !ended) {
          ended = true;
          studioAnomalyRef.current = { phase: "idle", age: 0 };
          advanceStudioChapter("anomaly");
          setStudioAnomalyPhase("idle");
          setConversation({ npc: "hugo", nodeId: "chapter6:after", lastChoice: "" });
          return;
        }
      } else if (gain && audioContext) gain.gain.setTargetAtTime(0, audioContext.currentTime, .03);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      try { hum?.stop(); } catch { /* Already ended. */ }
      hum?.disconnect(); gain?.disconnect();
      audioContext?.close().catch(() => {});
      if (!ended) studioAnomalyRef.current = { phase: "idle", age: 0 };
    };
  }, [studioAnomalyPhase, activeScene]);
  useEffect(() => { saveStoreProgress(storyProgress); }, [storyProgress]);
  useEffect(() => { saveStudioProgress(studioProgress); }, [studioProgress]);
  useEffect(() => { saveMasterTapeProgress(masterTape); }, [masterTape]);
  useEffect(() => { saveClubShowQuest(clubQuest); }, [clubQuest]);
  useEffect(() => { saveRikyProgress(rikyProgress); }, [rikyProgress]);
  useEffect(() => { saveFriendsProgress(friendsProgress); }, [friendsProgress]);
  useEffect(() => () => {
    clearTimeout(concertIntroTimerRef.current);
    clearTimeout(encounterTimerRef.current);
    clearTimeout(danceTimerRef.current);
    specialAudioRef.current?.pause();
  }, []);
  useEffect(() => { if ((paused || jukeboxOpen || conversation || archiveOpen || sessionsOpen || studioWorkbench || studioAnalyzerOpen || studioAnomalyPhase === "active" || mapOpen || inventoryOpen) && document.pointerLockElement) document.exitPointerLock(); }, [paused, jukeboxOpen, conversation, archiveOpen, sessionsOpen, studioWorkbench, studioAnalyzerOpen, studioAnomalyPhase, mapOpen, inventoryOpen]);
  useEffect(() => {
    const nextIds = new Set(inventoryItems.map((item) => item.id));
    if (inventorySeenRef.current) pendingInventoryNoticesRef.current.push(
      ...newlyObtainedInventoryItems(inventorySeenRef.current, inventoryItems).map((item) => item.name));
    inventorySeenRef.current = nextIds;
  }, [inventoryItems]);
  useEffect(() => {
    if (inventoryNotice || !pendingInventoryNoticesRef.current.length || paused || mapOpen || inventoryOpen || conversation ||
      jukeboxOpen || archiveOpen || sessionsOpen || studioWorkbench) return;
    setInventoryNotice(pendingInventoryNoticesRef.current.shift());
  }, [inventoryItems, inventoryNotice, paused, mapOpen, inventoryOpen, conversation, jukeboxOpen, archiveOpen, sessionsOpen, studioWorkbench]);
  useEffect(() => {
    if (!inventoryNotice) return undefined;
    const timer = window.setTimeout(() => setInventoryNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [inventoryNotice]);

  useEffect(() => {
    if (concertPhase !== "live") return undefined;
    const timer = window.setInterval(() => {
      const now = clubAssetApiRef.current?.getMotionTime?.() || 0;
      setMotionCursor(now);
      if (motionRecording) {
        const track = concertMotionRef.current[motionRecording.id];
        if (now - motionRecording.start >= (track?.duration || 8)) stopMotionRecording();
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [concertPhase, motionRecording]);

  useEffect(() => {
    if (concertPhase !== "outro" && concertPhase !== "anomaly") return undefined;
    const token = concertTokenRef.current;
    const phase = concertPhase;
    const duration = phase === "outro" ? 2.7 : 9;
    concertEffectRef.current = { phase, elapsed: 0 };
    let frame;
    let previous = performance.now();
    const tick = (now) => {
      if (token !== concertTokenRef.current) return;
      if (!pausedRef.current) concertEffectRef.current.elapsed += Math.min((now - previous) / 1000, .1);
      previous = now;
      if (concertEffectRef.current.elapsed >= duration) {
        if (phase === "outro") {
          setConcertPhase("anomaly");
        } else {
          const firstAnomaly = !clubQuestRef.current.anomalySeen;
          if (firstAnomaly) setClubQuest((progress) => {
            if (progress.anomalySeen) return progress;
            const completed = advanceClubShowQuest(progress, "completeRecital", masterTape);
            return advanceClubShowQuest(completed, "seeAnomaly", masterTape);
          });
          setConcertPhase("idle");
          setClubNotice(firstAnomaly
            ? "Algo interrumpió el final del show. Hablá con Riky."
            : "La señal volvió a interrumpir el final del show.");
          concertEndingRef.current = false;
          concertEffectRef.current = { phase: "idle", elapsed: 0 };
        }
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [concertPhase, masterTape]);

  useEffect(() => {
    if (concertPhase !== "anomaly") return undefined;
    const audio = new Audio(ANOMALY_SOUND_URL);
    audio.preload = "auto";
    audio.volume = .8;
    anomalyAudioRef.current = audio;
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (anomalyAudioRef.current === audio) anomalyAudioRef.current = null;
    };
  }, [concertPhase]);

  useEffect(() => {
    const audio = anomalyAudioRef.current;
    if (!audio) return;
    if (paused) audio.pause();
    else if (!audio.ended) audio.play().catch(() => {});
  }, [concertPhase, paused]);

  function setRecordedMotion(updater) {
    const next = updater(concertMotionRef.current);
    concertMotionRef.current = next;
    setConcertMotion(next);
    return next;
  }
  function changeConcertPoseVector(id, boneId, values) {
    if (!Array.isArray(values) || values.length !== 3 || values.some((value) => !Number.isFinite(value)) ||
      motionRecording && motionRecording.id !== id) return;
    const previous = concertPoseRef.current;
    const joint = values.map((value) => Math.max(-180, Math.min(180, value)));
    const next = { ...previous, [id]: { ...previous[id], [boneId]: joint } };
    concertPoseRef.current = next;
    setConcertPose(next);
    if (motionRecording?.id === id) {
      const time = Math.max(0, (clubAssetApiRef.current?.getMotionTime?.() || 0) - motionRecording.start);
      setRecordedMotion((tracks) => ({ ...tracks, [id]: insertConcertMotionFrame(
        tracks[id], time, concertTransformsRef.current[id], next[id]) }));
    } else if (concertMotionRef.current[id]?.enabled) {
      setRecordedMotion((tracks) => ({ ...tracks, [id]: { ...tracks[id], enabled: false } }));
    }
  }
  function changeConcertPose(id, boneId, axis, degrees) {
    const joint = [...(concertPoseRef.current[id]?.[boneId] || [0, 0, 0])];
    joint[axis] = degrees;
    changeConcertPoseVector(id, boneId, joint);
  }
  function resetConcertPose(id, boneId = null) {
    if (motionRecording) return;
    const joints = { ...concertPoseRef.current[id] };
    if (boneId) delete joints[boneId];
    const next = { ...concertPoseRef.current, [id]: boneId ? joints : {} };
    concertPoseRef.current = next;
    setConcertPose(next);
    if (concertMotionRef.current[id]?.enabled)
      setRecordedMotion((tracks) => ({ ...tracks, [id]: { ...tracks[id], enabled: false } }));
  }
  function changeConcertTransforms(next) {
    const id = concertEditor.selected;
    concertTransformsRef.current = next;
    setConcertTransforms(next);
    if (motionRecording?.id === id) {
      const time = Math.max(0, (clubAssetApiRef.current?.getMotionTime?.() || 0) - motionRecording.start);
      setRecordedMotion((previous) => ({ ...previous, [id]: insertConcertMotionFrame(previous[id], time, next[id], concertPoseRef.current[id]) }));
    } else if (concertMotionRef.current[id]?.enabled) {
      setRecordedMotion((previous) => ({ ...previous, [id]: { ...previous[id], enabled: false } }));
    }
  }
  function startMotionRecording() {
    const id = concertEditor.selected;
    if (id === "lujan") return;
    const start = clubAssetApiRef.current?.getMotionTime?.() || 0;
    const duration = concertMotionRef.current[id]?.duration || 8;
    setRecordedMotion((previous) => ({ ...previous,
      [id]: insertConcertMotionFrame({ duration, keyframes: [], enabled: true }, 0, concertTransformsRef.current[id], concertPoseRef.current[id]),
    }));
    setConcertEditor((previous) => ({ ...previous, poseActor: id, frozen: false, scrub: 0 }));
    setMotionRecording({ id, start });
  }
  function stopMotionRecording() {
    if (!motionRecording) return;
    motionPlaybackOffsetsRef.current[motionRecording.id] = clubAssetApiRef.current?.getMotionTime?.() || 0;
    setMotionRecording(null);
    saveConcertMotion(concertMotionRef.current);
  }
  function changeMotionDuration(id, duration) {
    if (!Number.isFinite(duration) || motionRecording) return;
    const safe = Math.max(2, Math.min(30, duration));
    setRecordedMotion((previous) => ({ ...previous, [id]: { duration: safe,
      enabled: previous[id]?.enabled ?? false,
      keyframes: (previous[id]?.keyframes || []).filter((frame) => frame.time <= safe),
    } }));
  }
  function captureMotionFrame() {
    const id = concertEditor.selected;
    if (id === "lujan") return;
    const track = concertMotionRef.current[id] || { duration: 8, keyframes: [] };
    const time = motionRecording?.id === id
      ? (clubAssetApiRef.current?.getMotionTime?.() || 0) - motionRecording.start : concertEditor.scrub || 0;
    setRecordedMotion((previous) => ({ ...previous,
      [id]: insertConcertMotionFrame(track, time, concertTransformsRef.current[id], concertPoseRef.current[id]),
    }));
  }
  function toggleMotionPlayback() {
    const id = concertEditor.selected;
    const track = concertMotionRef.current[id];
    if (!track?.keyframes?.length || motionRecording) return;
    motionPlaybackOffsetsRef.current[id] = clubAssetApiRef.current?.getMotionTime?.() || 0;
    setRecordedMotion((previous) => ({ ...previous, [id]: { ...track, enabled: !track.enabled } }));
  }
  function loadMotionFrame() {
    const id = concertEditor.selected;
    const track = concertMotionRef.current[id];
    const frame = sampleConcertMotion(track, concertEditor.scrub || 0);
    if (!frame) return;
    changeConcertTransforms({ ...concertTransformsRef.current,
      [id]: { ...concertTransformsRef.current[id], position: frame.position,
        rotation: frame.rotation, scale: frame.scale } });
    if (frame.bones && Object.keys(frame.bones).length) {
      const next = { ...concertPoseRef.current, [id]: frame.bones };
      concertPoseRef.current = next;
      setConcertPose(next);
    }
  }

  function deleteMotionFrame() {
    const id = concertEditor.selected;
    const track = concertMotionRef.current[id];
    if (!track?.keyframes?.length || motionRecording) return;
    const cursor = concertEditor.scrub || 0;
    const nearest = track.keyframes.reduce((best, frame) =>
      Math.abs(frame.time - cursor) < Math.abs(best.time - cursor) ? frame : best);
    setRecordedMotion((previous) => ({
      ...previous, [id]: {
        ...previous[id],
        keyframes: previous[id].keyframes.filter((frame) => frame.time !== nearest.time),
      },
    }));
  }

  function stopConcert() {
    if (concertPhase === "idle") return;
    if (motionRecording) saveConcertMotion(concertMotionRef.current);
    concertTokenRef.current += 1;
    concertEndingRef.current = false;
    concertEffectRef.current = { phase: "idle", elapsed: 0 };
    window.clearTimeout(concertIntroTimerRef.current);
    setConcertPhase("idle");
    setConcertEditor(CLOSED_CONCERT_EDITOR);
    setMotionRecording(null);
    setConcertError(false);
  }

  function beginConcertEnding() {
    if (concertEndingRef.current || (concertPhase !== "live" && concertPhase !== "waiting-audio")) return;
    concertEndingRef.current = true;
    if (motionRecording) saveConcertMotion(concertMotionRef.current);
    setMotionRecording(null);
    setConcertEditor(CLOSED_CONCERT_EDITOR);
    setConcertCameraMode("wide");
    setConcertPhase("outro");
  }

  function startConcert() {
    if (activeScene !== "club" || !clubQuest.clubShowReady || concertPhase !== "idle" || paused || mapOpen || conversation) return;
    const token = ++concertTokenRef.current;
    concertEndingRef.current = false;
    setClubMessage(null);
    setConcertError(false);
    setConcertCameraMode("auto");
    setConcertEditor(CLOSED_CONCERT_EDITOR);
    setMotionRecording(null);
    motionPlaybackOffsetsRef.current = {};
    setConcertPhase("intro");
    Promise.resolve(clubAssetApiRef.current?.prepareConcert?.()).then((ready) => {
      if (token !== concertTokenRef.current) return;
      if (!ready) { setConcertPhase("idle"); setClubNotice("No se pudieron preparar las animaciones del escenario."); return; }
      concertIntroTimerRef.current = window.setTimeout(() => {
        if (token !== concertTokenRef.current) return;
        setConcertRun((run) => run + 1);
        setConcertPhase("waiting-audio");
      }, 1100);
    }).catch(() => {
      if (token === concertTokenRef.current) { setConcertPhase("idle"); setClubNotice("No se pudo preparar el recital."); }
    });
  }

  function openMap() {
    if (cityFlightApiRef.current?.active) return;
    if (chapter10Sequence || inventoryOpen || studioAnalyzerOpen || lostShipPanel || parthenonPanel || combatHearts === 0 || studioAnomalyPhase === "active" || frequencyPhaseRef.current !== "idle") return;
    if (gameOpen) setArcadeGameId(null);
    if (concertPhase !== "idle") stopConcert();
    mapReturnFocusRef.current = document.activeElement;
    if (document.pointerLockElement) document.exitPointerLock();
    setMapOpen(true);
  }

  function closeMap() {
    setMapOpen(false);
    requestAnimationFrame(() => mapReturnFocusRef.current?.focus?.());
  }

  function openInventory() {
    if (cityFlightApiRef.current?.active) return;
    if (gameOpen || paused || mapOpen || parthenonPanel || combatHearts === 0 || conversation || jukeboxOpen || archiveOpen || sessionsOpen || studioWorkbench || lostShipPanel || studioMessage || clubMessage || arcadeMessage) return;
    inventoryReturnFocusRef.current = document.activeElement;
    if (document.pointerLockElement) document.exitPointerLock();
    setInventoryOpen(true);
  }

  function closeInventory(restoreFocus = true) {
    setInventoryOpen(false);
    if (restoreFocus) requestAnimationFrame(() => inventoryReturnFocusRef.current?.focus?.());
  }

  function useInventoryAction(actionId) {
    const context = { scene: activeScene, nearby, masterTape, clubQuest, lostShipProgress, cityProgress };
    if (!inventoryItems.some((item) => getUniverseInventoryAction(item, context)?.id === actionId)) return;
    closeInventory(false);
    if (actionId.startsWith("fuego-install:")) { setCityFuegoPanel("vehicle"); performCityFuegoAction(actionId); return; }
    if (actionId === "give-tape") setConversation({ npc: "hugo", nodeId: "master:hugo-tape", lastChoice: "" });
    if (actionId === "give-master") setConversation({ npc: "tito", nodeId: "master:tito-return", lastChoice: "" });
    if (actionId === "present-credential") {
      setClubQuest((progress) => advanceClubShowQuest(progress, "charlyAuthorizes", masterTape));
      setConversation({ npc: "charly", nodeId: "credential", lastChoice: "" });
    }
    if (actionId === "ship-module-use") { commitLostShip("module-use"); setLostShipMessage("El módulo encajó. Ajustá la distribución desde el panel del reactor."); }
    if (actionId === "ship-card-use") { commitLostShip("card-use"); setLostShipMessage("La tarjeta abrió el puente de mando."); }
    if (actionId === "ship-memory-use") { commitLostShip("memory-use"); setLostShipPanel("archive"); }
    if (actionId === "open-jukebox") openJukebox();
    if (actionId === "open-archive") setArchiveOpen(true);
    if (actionId === "open-sessions") setSessionsOpen(true);
  }

  function playCathedralDoorTone() {
    try {
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if(!AudioContextClass)return;
      const context=new AudioContextClass();
      const oscillator=context.createOscillator();
      const gain=context.createGain();
      oscillator.type="sine";
      oscillator.frequency.setValueAtTime(92,context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(48,context.currentTime+.62);
      gain.gain.setValueAtTime(.0001,context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.065,context.currentTime+.05);
      gain.gain.exponentialRampToValueAtTime(.0001,context.currentTime+.68);
      oscillator.connect(gain);gain.connect(context.destination);
      oscillator.onended=()=>{void context.close();};
      oscillator.start();oscillator.stop(context.currentTime+.7);
    } catch { /* The transition remains playable when audio is unavailable. */ }
  }
  function enterScenario(destination) {
    if (frequencyPhaseRef.current !== "idle") return;
    if (concertPhase !== "idle") stopConcert();
    setStudioAnalyzerOpen(false);
    setStudioAnomalyPhase("idle");
    studioAnomalyRef.current = { phase: "idle", age: 0 };
    setSessionsOpen(false);
    setClubMessage(null);
    setArcadeMessage(null);
    setArcadeGameId(null);
    setRooftopPuzzle(null);
    setLostShipPanel(null);
    clearUnderworldDialogue();
    setUnderworldMessage(null);
    setLostShipMessage(null);
    setParthenonPanel(null); setParthenonMessage(null);setMatrixPanel(null);setMatrixMessage(null);setMatrixCinematic(null); setParthenonBossStatus({ phase: "idle", health: 6, maxHealth: 6, petrification: 0, phaseNumber: 1 });
    combatHeartsRef.current = 3; setCombatHearts(3);
    if (activeScene === "rooftop") setRooftopPhase("idle");
    setThroneMessage(null);setThroneDialogue(null);setThroneFinalOpen(false);setCityNotice(null);setCityDialogue(null);
    setConversation(null);
    if (destination === "epilogue-store") {
      if (!chapter16ProgressRef.current.completed) { closeMap(); return; }
      const first = !chapter16ProgressRef.current.epilogueSeen;
      epiloguePlayerRef.current ||= {x:0,z:11.1,yaw:Math.PI,viewYaw:0};
      commitChapter16("complete", "epilogue-store");
      setEpiloguePanel(first ? {kind:"arrival",index:0} : null); setEpilogueFinale(false); setEpilogueCreditsOpen(false);
      setChapter16Notice(null); setNearby(null); setFirstPerson(false); setJumping(false);
      setActiveScene("epilogue-store");
    } else if (destination === "chapter16-heart") {
      if (!chapter15ProgressRef.current.completed) { closeMap(); return; }
      const first = !chapter16ProgressRef.current.started;
      commitChapter16("start", "chapter16-heart");
      chapter16PlayerRef.current = first ? {x:0,z:18.2,yaw:Math.PI,viewYaw:0} : chapter16PlayerRef.current;
      setChapter16Panel(first || !chapter16ProgressRef.current.introSeen ? {kind:"intro",index:0} : null);
      setChapter16Notice(null); setChapter16DiaryOpen(false); setNearby(null); setFirstPerson(false); setJumping(false);
      setActiveScene("chapter16-heart");
    } else if (destination === "chapter15-studio" || destination === "chapter15-store") {
      if (!cityProgressRef.current.completed || (destination === "chapter15-store" && !chapter15ProgressRef.current.tapeTaken)) { closeMap(); return; }
      const first = destination === "chapter15-studio" && !chapter15ProgressRef.current.arrived;
      commitChapter15(destination === "chapter15-studio" ? "arrive" : "store-enter", destination);
      setNearby(null); setFirstPerson(false); setJumping(false); setChapter15Notice(null);
      setChapter15Panel(first ? { kind: "arrival", index: 0 } : null);
      setActiveScene(destination);
    } else if (destination === "recording-studio") {
      const snapshot = scenePlayerRef.current?.getSnapshot?.();
      if (snapshot) {
        playbackRef.current = snapshot;
        const video = activeVideoIndex === null ? null : ROCKOLA_VIDEOS[activeVideoIndex];
        setOutsideVideo(video ? { ...video, ...snapshot } : null);
      }
      setListening(false);
      setListenerPlayback("stopped");
      setNearby(null);
      setFirstPerson(false);
      setJumping(false);
      setStudioMessage(null);
      setStudioWorkbench(null);
      setStudioAlbumId(null);
      setActiveScene("studio");
    } else if (destination === "rock-club") {
      setNearby(null);
      setFirstPerson(false);
      setJumping(false);
      setActiveScene("club");
    } else if (destination === "arcade-1999") {
      setNearby(null);
      setFirstPerson(false);
      setJumping(false);
      setClubNotice(null);
      setActiveScene("arcade");
    } else if (destination === "neonboy-rooftop") {
      setNearby(null); setFirstPerson(false); setJumping(false);
      const p = rooftopProgressRef.current;
      setRooftopPhase(!p.introSeen ? "intro" : p.frequencyDecoded && !p.safeReached ? "danger" : p.safeReached && !p.anomalySeen ? "anomaly" : "idle");
      setRooftopPhaseAge(0);
      setActiveScene("rooftop");
    } else if (destination === "lost-ship") {
      if (!lostShipProgressRef.current.linkActivated) { closeMap(); return; }
      setNearby(null); setFirstPerson(false); setJumping(false);
      if (!lostShipProgressRef.current.arrivalSeen) { commitLostShip("arrive"); setLostShipPanel("arrival"); setLostShipTransition(true); }
      setActiveScene("lost-ship");
    } else if (destination === "parthenon") {
      if (!lostShipProgressRef.current.orbReceiverActivated) { closeMap(); return; }
      commitParthenon("enter");
      setNearby(null); setFirstPerson(false); setJumping(false);
      setLostShipTransition(true);
      setActiveScene("parthenon");
    } else if(destination==="matrix"){
      if(!parthenonProgressRef.current.frequencyFragment02Analyzed){closeMap();return;}
      commitMatrix("enter");setNearby(null);setFirstPerson(false);setJumping(false);setActiveScene("matrix");
    } else if (destination === "buenos-aires-2049") {
      if (!throneProgressRef.current.completed) { closeMap(); return; }
      const firstEntry = !cityProgressRef.current.introSeen;
      commitCity("enter");
      setNearby(null); setFirstPerson(false); setJumping(false);
      setCityIntro(firstEntry ? -1 : null); setCityNotice(null); setCityDialogue(null); setCityVehicleLine(null);
      setActiveScene("buenos-aires-2049");
    } else if (destination === "abyss-throne") {
      if (!cathedralProgressRef.current.completed) { closeMap(); return; }
      const firstEntry=!throneProgressRef.current.entered;
      commitThrone("enter");
      setNearby(null);setFirstPerson(false);setJumping(false);setThroneReady(false);
      setThroneDialogue(firstEntry?{type:"arrival",index:0}:null);
      setActiveScene("abyss-throne");
    } else if (destination === "cathedral") {
      if (!underworldProgressRef.current.completed) { closeMap(); return; }
      const firstEntry=!cathedralProgressRef.current.entered;
      playCathedralDoorTone();
      commitCathedral("enter");
      setNearby(null); setFirstPerson(false); setJumping(false);
      setCathedralMessage(firstEntry?"Tras la puerta roja, los ecos de la Catedral murmuran sobre memoria, tiempo y verdad.":null);
      setCathedralDialogue(null);setCathedralFinalOpen(false);setCathedralTransition(true);
      setActiveScene("cathedral");
    } else if (destination === "underworld") {
      if (activeScene === "cathedral") underworldPlayerRef.current={x:0,z:-47.9,yaw:0,viewYaw:0};
      if (!chapter10ProgressRef.current.chapterCompleted) { closeMap(); return; }
      setNearby(null); setFirstPerson(false); setJumping(false);
      combatHeartsRef.current=3;setCombatHearts(3);
      setUnderworldSceneReady(false); setUnderworldMessage(null); setActiveScene("underworld");
    } else if (destination === "discography") {
      if(matrixProgressRef.current.archiveRead)commitMatrix("return-home");
      if (arcadeProgressRef.current.recordStoreFutureVisionSeen &&
          !arcadeProgressRef.current.recordStoreAlteredIntroSeen) storePlayerRef.current = null;
      setStoreSceneReady(false);
      if (arcadeProgressRef.current.recordStoreFutureVisionSeen) {
        const next = revisitStoreAfterVision(arcadeProgressRef.current);
        arcadeProgressRef.current = next;
        setArcadeProgress(next);
      }
      setNearby(null);
      setFirstPerson(false);
      setJumping(false);
      setActiveScene("store");
    }
    closeMap();
  }

  function changeStudioTransforms(next) {
    studioTransformsRef.current = next;
    setStudioTransforms(next);
    for (const [id, transform] of Object.entries(next)) studioAssetApiRef.current?.apply(id, transform);
  }

  function examineStudio(id) {
    if (id.startsWith("hugo-album:")) {
      setStudioAlbumId(id.slice("hugo-album:".length));
      setStudioMessage(null);
      setStudioWorkbench("album");
      return;
    }
    if (id === "computer") {
      if (lostShipProgressRef.current.hugoBriefed && !lostShipProgressRef.current.signalDecoded) { setStudioWorkbench(null); setLostShipPanel("signal"); return; }
      if (arcadeProgressRef.current.recordStoreGhostSeen && studioProgress.impossibleRecordingStarted) advanceStudioChapter("computer");
      setStudioAlbumId(null);
      setStudioMessage(null);
      setStudioWorkbench("computer");
      return;
    }
    if (id === "console") { setStudioMessage(null); if(chapter10ProgressRef.current.signalReconstructed&&!chapter10ProgressRef.current.chapterCompleted){setChapter10Sequence("finale");return;} setStudioWorkbench("console"); return; }
    if (id === "monitors" && studioProgress.studioAnomalySeen) {
      setStudioMessage({ id, text: "Prefiero que esos parlantes se queden apagados un rato." });
      return;
    }
    const item = STUDIO_EXAMINE.find((entry) => entry.id === id);
    if (item) setStudioMessage({ id, text: item.text });
  }

  function changeArcadeTransforms(next) {
    arcadeTransformsRef.current = next;
    setArcadeTransforms(next);
    for (const [id, transform] of Object.entries(next)) arcadeAssetApiRef.current?.apply(id, transform);
  }

  function stopFrequencyAudio() {
    frequencySoundRef.current?.pause();
    frequencySoundRef.current = null;
    const hum = frequencyHumRef.current;
    frequencyHumRef.current = null;
    if (hum) {
      try { hum.oscillator.stop(); } catch {}
      hum.context.close().catch(() => {});
    }
  }

  function startFrequency09(replay = false) {
    if (frequencyPhaseRef.current !== "idle") return;
    if (replay) {
      if (!import.meta.env.DEV || !clubQuestRef.current.anomalySeen || !arcadeProgressRef.current.frequency09EventSeen) return;
    } else if (!canActivateFrequency09(clubQuestRef.current, arcadeProgressRef.current)) return;
    frequencyReplayRef.current = replay;
    frequencyPhaseRef.current = "intake";
    frequencyClockRef.current = { phase: "idle", remaining: 0, started: 0 };
    frequencyPlayerRef.current = null;
    setFrequencyPhase("intake");
    setFrequencyClues([]);
    setFrequencyMessage("");
    setArcadeMessage(null);
    setNearby(null);
    if (document.pointerLockElement) document.exitPointerLock();
    const sound = new Audio(ANOMALY_SOUND_URL);
    sound.volume = .38;
    frequencySoundRef.current = sound;
    sound.play().catch(() => {});
    try {
      const context = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = context.createOscillator();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      oscillator.type = "sawtooth";
      oscillator.frequency.value = 55;
      filter.type = "lowpass";
      filter.frequency.value = 170;
      gain.gain.value = .012;
      oscillator.connect(filter); filter.connect(gain); gain.connect(context.destination);
      oscillator.start();
      frequencyHumRef.current = { context, oscillator };
    } catch { /* The visual sequence still works if Web Audio is unavailable. */ }
  }

  function finishFrequency09() {
    if (frequencyPhaseRef.current === "idle") return;
    frequencyPhaseRef.current = "idle";
    stopFrequencyAudio();
    const replay = frequencyReplayRef.current;
    frequencyReplayRef.current = false;
    if (!replay) {
      const next = completeFrequency09(arcadeProgressRef.current);
      arcadeProgressRef.current = next;
      setArcadeProgress(next);
    }
    setFrequencyPhase("idle");
    setFrequencyMessage("");
    setNearby(null);
    setFirstPerson(false);
    setActiveScene("arcade");
    setArcadeMessage({ id: "frequency09Cabinet", label: "FREQUENCY 09",
      text: replay ? "La señal volvió a cerrarse. Ya conozco lo que hay del otro lado." :
        "Eso fue real... Vi la tienda. Algo está por pasar. Tengo que volver." });
    requestAnimationFrame(() => storeRef.current?.focus());
  }

  function examineFrequency(id) {
    if (frequencyPhase !== "explore") return;
    if (id === "future-store") {
      if (frequencyClues.length < 2) {
        setFrequencyMessage("La señal está incompleta. Revisá las dos pantallas antes de avanzar.");
        return;
      }
      setFrequencyMessage("");
      setFrequencyPhase("vision");
      frequencyPhaseRef.current = "vision";
      return;
    }
    if (id === "signal-club" || id === "signal-time") {
      setFrequencyClues((current) => current.includes(id) ? current : [...current, id]);
      setFrequencyMessage(id === "signal-club"
        ? "Es el mismo pulso que escuché al terminar Burn Lies."
        : "La imagen marca una fecha que todavía no llegó.");
    }
  }

  function examineArcade(id) {
    if (ARCADE_NPCS.some((entry) => entry.id === id)) {
      if (!conversation && !gameOpen) { setArcadeMessage(null); setConversation({ npc: id, nodeId: "greeting", lastChoice: "" }); }
      return;
    }
    if (ARCADE_GAME_CABINETS[id]) {
      setArcadeMessage(null);
      setArcadeGameId(ARCADE_GAME_CABINETS[id]);
      if (document.pointerLockElement) document.exitPointerLock();
      return;
    }
    if (id === "exit") { openMap(); return; }
    const item = ARCADE_PROPS.find((entry) => entry.id === id);
    if (!item) return;
    if (id === "frequency09Cabinet") {
      if (arcadeProgressRef.current.frequency09EventSeen) {
        setArcadeMessage({ id, label: item.label, text: "La pantalla sigue emitiendo interferencia. Ya vi lo que había del otro lado." });
      } else if (!canActivateFrequency09(clubQuestRef.current, arcadeProgressRef.current)) {
        setArcadeMessage({ id, label: item.label, text: "Mejor no tocar esto todavía. Primero tengo que entender qué está pasando." });
      } else startFrequency09();
      return;
    }
    setArcadeMessage({ id, label: item.label, text: item.text });
  }

  function closeArcadeGame() {
    setArcadeGameId(null);
    requestAnimationFrame(() => storeRef.current?.focus());
  }

  function finishNewArcadeGame(id, result) {
    const next = finishArcadeMiniGame(arcadeProgressRef.current, id, result);
    arcadeProgressRef.current = next;
    setArcadeProgress(next);
    return next;
  }

  function finishArcadeOrbit(score, allowSignal = false) {
    const result = finishOrbitDuel(arcadeProgressRef.current, score, clubQuestRef.current.anomalySeen && allowSignal);
    arcadeProgressRef.current = result.progress;
    setArcadeProgress(result.progress);
    return result;
  }

  function onArcadePulse() {
    if (!arcadeMessage) setArcadeMessage({ id: "interference", label: "Interferencia", text: "Una máquina al fondo se encendió sola... y volvió a apagarse." });
  }

  function changeClubTransforms(next) {
    clubTransformsRef.current = next;
    setClubTransforms(next);
    for (const [id, transform] of Object.entries(next)) clubAssetApiRef.current?.apply(id, transform);
  }

  function examineClub(id) {
    const item = ROCK_CLUB_EXAMINE.find((entry) => entry.id === id);
    if (!item) return;
    if (id === "mixer" && clubQuest.anomalySeen && rikyProgress.postShowSeen) {
      setClubMessage({ ...item, text: masterTape.phase === "complete"
        ? "Qué raro... durante la prueba de sonido todo funcionaba perfectamente. Hay algo en esta señal que me recuerda a la grabación que revisamos con Hugo. Esto parece una secuencia digital... ¿Dónde más podría encontrar algo así en 1999?"
        : "Qué raro... durante la prueba de sonido todo funcionaba perfectamente. Esto parece una secuencia digital... ¿Dónde más podría encontrar algo así en 1999?" });
      setClubQuest((progress) => advanceClubShowQuest(progress, "inspectAnomaly", masterTape));
      return;
    }
    setClubMessage(id === "backstage" ? {
      ...item, text: clubQuest.backstageAuthorized
        ? "Charly me autorizó a pasar."
        : "Todavía no tengo permiso para entrar.",
    } : item);
    if (["mixer", "amplifier", "microphone"].includes(id))
      setClubQuest((progress) => advanceClubShowQuest(progress, "inspect:" + id, masterTape));
  }

  function openClubConversation(npcId) {
    if (conversation || mapOpen || paused || !ROCK_CLUB_DIALOGUE_NPCS.some((entry) => entry.id === npcId)) return;
    setClubMessage(null);
    setConversation({ npc: npcId, nodeId: "greeting", lastChoice: "" });
  }

  function openStudioConversation() {
    if (conversation || studioWorkbench || mapOpen || chapter10Sequence) return;
    if(chapter10ProgressRef.current.signalDetected&&!chapter10ProgressRef.current.hugoConsulted){setStudioMessage(null);setChapter10Sequence("hugo");return;}
    if (rooftopProgressRef.current.missionCompleted && !lostShipProgressRef.current.hugoBriefed) { setLostShipPanel("hugo"); return; }
    if (lostShipProgressRef.current.signalDecoded && !lostShipProgressRef.current.linkActivated) { setLostShipPanel("hugo-after"); return; }
    setStudioMessage(null);
    const chapterNode = arcadeProgressRef.current.recordStoreGhostSeen && !studioProgress.impossibleRecordingStarted ? "chapter6:intro" :
      arcadeProgressRef.current.recordStoreGhostSeen && studioProgress.reversedSignalDecoded && !studioProgress.studioAnomalySeen ? "chapter6:reaction" :
        arcadeProgressRef.current.recordStoreGhostSeen && studioProgress.studioAnomalySeen && !studioProgress.rooftopClueKnown ? "chapter6:after" : null;
    setConversation({ npc: "hugo", nodeId: chapterNode || (missionReady(studioProgress) ? "mission-complete" : "greeting"), lastChoice: "" });
  }

  function exploreStudioEquipment(kind, channelId) {
    if (kind === "console") {
      const questChannel = channelId === "rhythm" || channelId === "lead" ? "guitar" : channelId;
      setMasterTape((progress) => advanceMasterTape(progress, "inspect:" + questChannel));
    }
    setStudioProgress((progress) => {
      if (kind === "computer" && progress.studioComputerUnlocked && !progress.computerExplored)
        return { ...progress, computerExplored: true };
      if (kind === "console" && progress.computerExplored && !progress.consoleExplored)
        return { ...progress, consoleExplored: true };
      return progress;
    });
  }

  function openConversation(npcId) {
    if (conversation || jukeboxOpen || archiveOpen || sessionsOpen || !STORE_NPCS.some((entry) => entry.id === npcId)) return;
    if (npcId === "jason") {
      jasonAttemptsRef.current += 1;
      const responds = jasonAttemptsRef.current >= 4;
      if (responds) {
        jasonAttemptsRef.current = 0;
        specialAudioRef.current?.pause();
        const url = getStoreVoiceUrl("jason", { id: "sound" });
        if (url) {
          const voice = new Audio(url);
          specialAudioRef.current = voice;
          voice.play().catch(() => {});
        }
      }
      setEncounterMessage(responds ? "Belfegor no habla. Por fin deja escapar su sonido inquietante." : `Belfegor te ignora. Insistí un poco más (${jasonAttemptsRef.current}/4).`);
      clearTimeout(encounterTimerRef.current);
      encounterTimerRef.current = setTimeout(() => setEncounterMessage(null), 3300);
      return;
    }
    setEncounterMessage(null);
    setConversation({ npc: npcId, nodeId: "greeting", lastChoice: "" });
  }

  function onNpcVoiceEnded(npcId) {
    if (!npcId.startsWith("skeleton-")) return;
    setDancingSkeleton(npcId);
    clearTimeout(danceTimerRef.current);
    danceTimerRef.current = setTimeout(() => setDancingSkeleton(null), 6500);
  }

  function closeConversation() {
    if (conversation?.npc === "hugo") {
      setStudioProgress((progress) => ({ ...progress, hugoMet: true, greetingCount: progress.greetingCount + 1 }));
    } else if (ARCADE_NPCS.some((entry) => entry.id === conversation?.npc)) {
      setArcadeProgress((progress) => meetArcadeNpc(progress, conversation.npc));
    } else if (conversation?.npc === "riky") {
      setRikyProgress((progress) => advanceRikyProgress(progress, "meet", masterTape, clubQuest));
    } else if (conversation?.npc === "charly") {
      setClubQuest((progress) => advanceClubShowQuest(progress, "meetCharly", masterTape));
    } else if (conversation?.npc === "friendsTable" || ROCK_CLUB_FRIENDS.some((entry) => entry.id === conversation?.npc)) {
      setFriendsProgress((progress) => advanceFriendsProgress(progress, "meet:" + conversation.npc));
    } else if (conversation && STORE_NPCS.some((entry) => entry.id === conversation.npc)) {
      setStoryProgress((progress) => meetStoreNpc(progress, conversation.npc));
    }
    setConversation(null);
  }

  function chooseConversationOption(optionId, label) {
    if (!conversation) return;
    if (ARCADE_NPCS.some((entry) => entry.id === conversation.npc)) {
      const result = chooseArcadeDialogue(conversation.npc, conversation.nodeId, optionId);
      if (result.nodeId === "close") { closeConversation(); return; }
      if (conversation.nodeId === "greeting" && result.nodeId === "menu") setArcadeProgress((progress) => meetArcadeNpc(progress, conversation.npc));
      setConversation({ ...conversation, nodeId: result.nodeId, lastChoice: "" });
      return;
    }
    if (ROCK_CLUB_DIALOGUE_NPCS.some((entry) => entry.id === conversation.npc)) {
      const result = chooseRockClubDialogue(conversation.npc, conversation.nodeId, optionId, clubQuest, storyProgress, rikyProgress, masterTape, friendsProgress, friendsContext);
      if (conversation.nodeId === "greeting" && (conversation.npc === "friendsTable" || ROCK_CLUB_FRIENDS.some((entry) => entry.id === conversation.npc)))
        setFriendsProgress((progress) => advanceFriendsProgress(progress, "meet:" + conversation.npc));
      if (result.friendsEvent) setFriendsProgress((progress) => advanceFriendsProgress(progress, result.friendsEvent));
      if (result.rikyEvent) {
        setRikyProgress((progress) => advanceRikyProgress(progress, result.rikyEvent, masterTape, clubQuest));
        if (result.rikyEvent === "clue" && !rikyProgress.rikyFrequencyClueKnown)
          setClubNotice("NUEVA PISTA DESCUBIERTA · Riky sugirió comparar las señales de las grabaciones y las pantallas.");
      }
      if (result.clubEvent) {
        setClubQuest((progress) => advanceClubShowQuest(progress, result.clubEvent, masterTape));
        if (result.clubEvent === "completeSoundcheck" && !clubQuest.clubShowReady)
          setClubNotice("PRUEBA DE SONIDO COMPLETADA · El escenario está listo para NeonBoy.");
      }
      if (result.nodeId === "close") { closeConversation(); return; }
      setConversation({ ...conversation, nodeId: result.nodeId, lastChoice: result.nodeId === "no-credential" ? label : "" });
      return;
    }
    if (conversation.npc === "hugo") {
      const result = chooseStudioDialogue(conversation.nodeId, optionId, studioProgress, masterTape, clubQuest, { ghostSeen: arcadeProgressRef.current.recordStoreGhostSeen });
      if (result.questEvent) setMasterTape((progress) => advanceMasterTape(progress, result.questEvent));
      if (result.clubEvent) setClubQuest((progress) => advanceClubShowQuest(progress, result.clubEvent, masterTape));
      if (result.changed) setStudioProgress(result.progress);
      if (result.chapterEvent === "talk" || result.chapterEvent === "rooftop") advanceStudioChapter(result.chapterEvent);
      if (result.chapterEvent === "anomaly") {
        closeConversation();
        if (arcadeProgressRef.current.recordStoreGhostSeen && studioProgress.reversedSignalDecoded && !studioProgress.studioAnomalySeen && studioAnomalyRef.current.phase !== "active") {
          studioAnomalyRef.current = { phase: "active", age: 0 };
          setStudioAnomalyStep(0);
          setStudioAnomalyPhase("active");
        }
        return;
      }
      if (result.nodeId === "close") { closeConversation(); return; }
      setConversation({ ...conversation, nodeId: result.nodeId, lastChoice: result.nodeId.startsWith("master:") ? label : "" });
      return;
    }
    const result = chooseStoreDialogue(conversation.npc, conversation.nodeId, optionId, storyProgress, dialogueContext);
    if (result.questEvent) setMasterTape((progress) => advanceMasterTape(progress, result.questEvent));
    if (result.clubEvent) {
      setClubQuest((progress) => advanceClubShowQuest(progress, result.clubEvent, masterTape));
      if (result.clubEvent === "titoGrantsCredential" && !clubQuest.credentialGranted)
        setClubNotice("NUEVO ESCENARIO · Club de Rock 1999 desbloqueado. Credencial guardada en el inventario.");
    }
    if (result.changed) setStoryProgress(result.progress);
    if (conversation.npc === "tito" && result.nodeId === "altered:tito:intro") advanceStoreStep("tito");
    if (conversation.npc === "tito" && result.nodeId === "invasion:tito:intro") commitInvasion("tito");
    if (result.nodeId === "close") { closeConversation(); return; }
    if (result.nodeId === "archive" && result.progress.archiveUnlocked) { closeConversation(); setArchiveOpen(true); return; }
    setConversation({ ...conversation, nodeId: result.nodeId, lastChoice: label });
  }
  function examineStore(id) {
    if(storeInvaded&&id?.startsWith("invasion-")){
      const p=storeInvasionProgressRef.current;
      if(id.startsWith("invasion-clue-")){
        if(!p.visionActive){setInvasionNotice("Activá C para leer el glifo oculto del cartel.");return;}
        const index=Number(id.slice(-1));
        const next=commitInvasion("juke-clue",index);
        const found=next.jukeboxClues.filter(Boolean).length;
        const glyph=["I / ONDA","II / SURCO","III / SILENCIO"][index];
        setInvasionNotice(next.jukeboxOff
          ? `PISTA ${index+1} · ${glyph} · El foco de la rockola ya está desactivado.`
          : next.jukeboxArmed
            ? `PISTAS 3/3 REGISTRADAS · ${glyph} · Dispará al núcleo fucsia de la rockola.`
            : found===3
              ? `PISTAS 3/3 REGISTRADAS · ${glyph} · Volvé a la señal de la rockola e ingresá ONDA → SURCO → SILENCIO.`
              : `PISTA ${index+1} REGISTRADA · ${glyph} · ${found}/3 carteles investigados. Buscá los otros con C activa.`);
        return;
      }
      if(id==="invasion-jukebox"){setInvasionPanel("jukebox");return;}
      if(id==="invasion-crate"){
        if(p.archiveOff){setInvasionNotice("El archivo ya está restaurado.");return;}
        setInvasionCrateHeld(value=>!value);setInvasionNotice(invasionCrateHeld?"Caja soltada.":"Caja sujeta / W y S la mueven por el riel. E la suelta.");return;
      }
      if(id==="invasion-archive-panel"){
        if(!p.visionActive){setInvasionNotice("La pared parece vacía. Activá C.");return;}
        commitInvasion("archive-inspect");setInvasionPanel("archive");return;
      }
      if(id==="invasion-inscription"){commitInvasion("emitter-clue");setInvasionPanel("inscription");return;}
      if(id==="invasion-reflector"){setInvasionPanel("reflector");return;}
      if(id==="invasion-core"&&p.bossDefeated){setInvasionPanel("core");return;}
      return;
    }
    if (id !== "strange-record" || !arcadeProgressRef.current.recordStoreJukeboxAnomalySeen) return;
    if (!arcadeProgressRef.current.recordStoreStrangeRecordSeen) {
      advanceStoreStep("record");
      setStoreMessage({ title: "UN OBJETO IMPOSIBLE", lines: [
        "Esta portada no estaba antes.", "Es el mismo símbolo de la máquina del Arcade.", "¿Cómo llegó hasta acá?",
      ] });
    } else if (!arcadeProgressRef.current.recordStoreReverseClueKnown) {
      advanceStoreStep("clue");
      setStoreMessage({ title: "INSCRIPCIÓN EN LA FUNDA", lines: [
        "09 — REPRODUCIR AL REVÉS",
        "Una frecuencia, grabaciones y equipos de estudio... esto está conectado.",
      ] });
    } else setStoreMessage({ title: "DISCO EXTRAÑO", lines: ["09 — REPRODUCIR AL REVÉS", "Tengo que hablar con Hugo."] });
  }

  function takeCoins() {
    const added = Math.max(0, 10 - creditsRef.current);
    creditsRef.current = 10;
    setCredits(10);
    return added;
  }

  function spendCoin() {
    if (creditsRef.current < 1) return false;
    creditsRef.current -= 1;
    setCredits(creditsRef.current);
    return true;
  }

  function openJukebox() {
    const snapshot = scenePlayerRef.current?.getSnapshot?.();
    if (snapshot) playbackRef.current = snapshot;
    setOutsideVideo(null);
    setListening(false);
    setListenerPlayback("stopped");
    setJukeboxPlaying(activeVideoIndex !== null && playbackRef.current.playing !== false);
    setJukeboxOpen(true);
  }

  function closeJukebox() {
    const snapshot = jukeboxPlayerRef.current?.getSnapshot?.();
    if (snapshot) playbackRef.current = snapshot;
    const video = activeVideoIndex === null ? null : ROCKOLA_VIDEOS[activeVideoIndex];
    setOutsideVideo(video ? { ...video, ...playbackRef.current } : null);
    setJukeboxPlaying(false);
    setJukeboxOpen(false);
  }

  function selectJukeboxVideo(index) {
    playbackRef.current = { seconds: 0, playing: true };
    setActiveVideoIndex(index);
    setJukeboxPlaying(true);
  }
  function chooseAlbum(id) {
    const next = DISCOGRAPHY_ALBUMS.find((entry) => entry.id === id);
    if (!next) return;
    setSelectedId(id);
    setSidebarTab("listen");
    setListenerMinimized(false);
    setListenerPinned(true);
    setActiveGroup(next.group);
    setTrackIndex(0);
    setListening(false);
    setListenerPlayback("stopped");
    setOutsideVideo(null);
  }

  function listenToAlbumFromScene(id) {
    const selected = DISCOGRAPHY_ALBUMS.find((entry) => entry.id === id);
    chooseAlbum(id);
    if (selected?.tracks.length) {
      setListening(true);
      setListenerPlayback("loading");
      setListenerPlayRequest((value) => value + 1);
    }
  }

  function chooseGroup(id) {
    if (DISCOGRAPHY_GROUPS.some((group) => group.id === id)) setActiveGroup(id);
  }

  const inventoryButton = <button type="button" onClick={openInventory} aria-keyshortcuts="I"><Backpack size={17} /> INVENTARIO</button>;
  const inventoryPanel = inventoryOpen && <UniverseInventory items={inventoryItems} onClose={closeInventory}
    resolveAction={(item) => getUniverseInventoryAction(item, { scene: activeScene, nearby, masterTape, clubQuest, lostShipProgress, cityProgress })}
    onAction={useInventoryAction} />;
  const inventoryToast = inventoryNotice && <div className="universe-inventory-notice" role="status" aria-live="polite">
    <small>OBJETO OBTENIDO</small><strong>{inventoryNotice}</strong>
  </div>;

  if (activeScene === "frequency") return <div ref={storeRef}
    className="neon-record-store neon-recording-studio neon-frequency-realm" tabIndex={-1}
    role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"}
    aria-label="Interior de FREQUENCY 09">
    <RecordStoreScene scenario="frequency-09" albums={DISCOGRAPHY_ALBUMS}
      onNearby={setNearby} onExamine={examineFrequency} onViewChange={setFirstPerson}
      onJumpChange={setJumping} firstPerson={firstPerson} frequencyPhase={frequencyPhase}
      interactionLocked={paused || frequencyPhase !== "explore"} paused={paused}
      playerSnapshotRef={frequencyPlayerRef} />
    <header className="studio-header"><div><span>SEÑAL INESTABLE / 09</span>
      <h2>FREQUENCY 09</h2><p>Un lugar que no debería existir.</p></div><GameToolbar onPause={onPause} /></header>
    <div className="studio-control-hint">WASD: caminar &nbsp;|&nbsp; Arrastrar: mirar &nbsp;|&nbsp; E: examinar &nbsp;|&nbsp; Esc: pausa</div>
    {frequencyPhase === "explore" && <UniverseMissionCard className="frequency-objective"
      title="Señal fragmentada" objective="Examiná las pantallas y seguí hasta el fondo."
      details={[`${frequencyClues.length}/2 ecos encontrados`]} />}
    {nearby?.kind === "examine" && frequencyPhase === "explore" && !paused &&
      <InteractionPrompt className="studio-examine-cue">[E] EXAMINAR {nearby.label.toUpperCase()}</InteractionPrompt>}
    {frequencyMessage && frequencyPhase === "explore" && <div className="frequency-thought" role="status">
      <span>NEONBOY</span><p>{frequencyMessage}</p>
      <button type="button" onClick={() => setFrequencyMessage("")} aria-label="Cerrar mensaje">&times;</button></div>}
    {["vision", "presence", "collapse"].includes(frequencyPhase) && <div className={"frequency-distortion frequency-distortion--" + frequencyPhase + (paused ? " is-paused" : "")} aria-hidden="true" />}
    {["vision", "presence", "collapse"].includes(frequencyPhase) && <div className={"frequency-sequence frequency-sequence--" + frequencyPhase + (paused ? " is-paused" : "")} role="status" aria-live="polite">
      <strong>{frequencyPhase === "vision" ? "ESTO TODAVÍA NO SUCEDIÓ" :
        frequencyPhase === "presence" ? "TU MÚSICA ABRIÓ LA PUERTA" : "LA SEÑAL SE DERRUMBA"}</strong>
      <span>{frequencyPhase === "vision" ? "La Tienda de los Discos... destruida." :
        frequencyPhase === "presence" ? "Hay algo observando desde el fondo." : "NeonBoy vuelve al Arcade."}</span>
    </div>}
    <footer className="studio-footer"><span>FREQUENCY 09</span><span>DIMENSIÓN INTERIOR</span><span>1999 / ?</span></footer>
  </div>;

  const underworldResetDialog = underworldResetOpen && <div className="underworld-reset-backdrop"><section className="underworld-reset-card" role="dialog" aria-modal="true" aria-labelledby="underworld-reset-title"><small>CAPÍTULO 11 · PUENTE DE LAS ALMAS</small><h2 id="underworld-reset-title">¿Reiniciar el nivel?</h2><p>Volverás al inicio del puente. Se borrarán las pistas, pruebas y combates del capítulo 11. Los capítulos 12 y 13 también se reiniciarán porque dependen del puente; los capítulos anteriores conservarán su progreso.</p><div className="underworld-reset-actions"><button type="button" onClick={() => setUnderworldResetOpen(false)}>Cancelar</button><button type="button" onClick={restartUnderworldLevel}>Sí, reiniciar</button></div></section></div>;
  const cathedralResetDialog = cathedralResetOpen && <div className="underworld-reset-backdrop"><section className="underworld-reset-card" role="dialog" aria-modal="true" aria-labelledby="cathedral-reset-title"><small>CAPÍTULO 12 · CATEDRAL DE LOS CONDENADOS</small><h2 id="cathedral-reset-title">¿Reiniciar el capítulo 12?</h2><p>Volverás a la entrada de la Catedral. Se borrarán los sellos, recuerdos y la sintonización del altar de este capítulo. El capítulo 13 también se reiniciará porque depende de la Catedral. El capítulo 11 y los anteriores conservarán su progreso.</p><div className="underworld-reset-actions"><button type="button" autoFocus onClick={() => setCathedralResetOpen(false)}>Cancelar</button><button type="button" onClick={restartCathedralLevel}>Sí, reiniciar cap. 12</button></div></section></div>;
  if (activeScene === "chapter16-heart") {
    const locked = paused || mapOpen || inventoryOpen || Boolean(chapter16Panel) || chapter16DiaryOpen || chapter16Closing || chapter16EndingOpen || combatHearts===0;
    return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-chapter16" data-frequency-vision={chapter16Progress.visionActive ? "active" : "inactive"} role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Capítulo 16, La Última Frecuencia">
      <RecordStoreScene key={"chapter16-"+combatRetryKey} scenario="chapter16-heart" chapter16AudioPaused={paused || mapOpen || inventoryOpen || chapter16DiaryOpen || chapter16EndingOpen} albums={DISCOGRAPHY_ALBUMS}
        chapter16Presentation={{ cue: chapter16Closing ? "containment" : chapter16Panel?.kind, skip: chapter16CameraSkip, contained: chapter16EndingOpen, paused: paused || mapOpen || inventoryOpen || chapter16DiaryOpen }}
        chapter16Progress={chapter16Progress} onChapter16Event={handleChapter16Event} onCombatDamage={onCombatDamage}
        onNearby={setNearby} onExamine={handleChapter16Event} onViewChange={setFirstPerson} onJumpChange={setJumping}
        playerSnapshotRef={chapter16PlayerRef} lostShipProgress={lostShipProgress} orbApiRef={orbApiRef} onOrbStatus={setOrbStatus} orbStatus={orbStatus}
        playerFallen={combatHearts===0} interactionLocked={locked} paused={locked} firstPerson={firstPerson} />
      <Chapter16Hud onPause={onPause} progress={chapter16Progress} hearts={combatHearts} locked={locked} onInventory={openInventory} onDiary={()=>setChapter16DiaryOpen(true)} onMap={openMap} onVision={()=>handleChapter16Event("vision-toggle")} onEpilogue={()=>enterScenario("epilogue-store")} />
      <NeonOrbHud progress={lostShipProgress} status={orbStatus} label="ÚLTIMA FRECUENCIA" locked={locked} onFire={()=>orbApiRef.current?.fire()} onRecall={()=>orbApiRef.current?.recall()} />
      {nearby?.kind==="examine" && !locked && <button type="button" className="chapter15-cue" onClick={()=>handleChapter16Event(nearby.id)}>E &middot; {nearby.label || "Examinar"}</button>}
      {chapter16Notice && !chapter16Panel && <Chapter16Notice message={chapter16Notice} onClose={()=>setChapter16Notice(null)} />}
      {chapter16Closing && <div className="ch16-closing-overlay"><div className="ch16-containment" aria-live="polite"><span>TRANSMISIÓN INTERRUMPIDA</span><span>ANOMALÍA CONTENIDA</span><span>DIMENSIONES ESTABILIZADAS</span></div><button type="button" onClick={finishChapter16Closure}>Omitir cierre</button></div>}
      {chapter16Panel && chapter16Panel.kind !== "intro" && <button type="button" className="ch16-camera-skip" onClick={()=>setChapter16CameraSkip(value=>value+1)}>Omitir cámara</button>}
      {chapter16Panel && <Chapter16Dialogue panel={chapter16Panel} onNext={advanceChapter16Dialogue} />}
      {chapter16DiaryOpen && <Chapter16Diary progress={chapter16Progress} onClose={()=>setChapter16DiaryOpen(false)} />}
      {combatHearts===0 && <div className="parthenon-fallen"><section className="parthenon-fallen-card" role="dialog" aria-modal="true" aria-label="Has caído"><h2>LA SEÑAL TE ALCANZÓ</h2><p>El Camino de los Recuerdos y la cinta se conservan.</p><div className="parthenon-fallen-actions"><button onClick={retryCombat}>Reintentar desde la arena</button></div></section></div>}
      {chapter16EndingOpen && <Chapter16Ending onContinue={()=>{setChapter16EndingOpen(false);enterScenario("epilogue-store")}} onExplore={()=>setChapter16EndingOpen(false)} />}
      {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
      {inventoryPanel}{inventoryToast}<footer className="studio-footer"><span>CORAZÓN DE LA ANOMALÍA</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}</span><span>{chapter16Progress.completed ? "TRANSMISIÓN INTERRUMPIDA" : "FRECUENCIA PROHIBIDA"}</span></footer>
    </div>;
  }
  if (activeScene === "epilogue-store") {
    const locked = paused || inventoryOpen || Boolean(epiloguePanel) || chapter16DiaryOpen || epilogueFinale || epilogueCreditsOpen;
    return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-chapter16-epilogue" role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Epílogo, disquería de Tito en 1999">
      <RecordStoreScene scenario="epilogue-store" albums={DISCOGRAPHY_ALBUMS} chapter16Progress={chapter16Progress} epilogueFinale={epilogueFinale}
        playerSnapshotRef={epiloguePlayerRef} onNearby={setNearby} onNpcInteract={interactEpilogue} onOpenJukebox={()=>interactEpilogue("jukebox")}
        onExamine={interactEpilogue} onSelect={()=>{}} onTakeCoins={()=>0} onViewChange={setFirstPerson} onJumpChange={setJumping}
        interactionLocked={locked} paused={locked} firstPerson={firstPerson} activeNpc={epiloguePanel?.kind || null} credits={10} />
      <EpilogueHud progress={chapter16Progress} nearby={nearby} locked={locked} onInventory={openInventory} onDiary={()=>setChapter16DiaryOpen(true)} onPause={onPause}
        onInteract={()=>interactEpilogue(nearby?.kind === "npc" ? nearby.id : nearby?.kind === "jukebox" ? "jukebox" : nearby?.id)} onCredits={()=>setEpilogueCreditsOpen(true)} />
      {chapter16Notice && !epiloguePanel && <Chapter16Notice message={chapter16Notice} onClose={()=>setChapter16Notice(null)} />}
      {epiloguePanel && <EpilogueDialogue panel={epiloguePanel} onNext={advanceEpilogueDialogue} />}
      {chapter16DiaryOpen && <Chapter16Diary progress={chapter16Progress} onClose={()=>setChapter16DiaryOpen(false)} />}
      {epilogueFinale && <EpilogueFinale stage="ending" onCredits={()=>{setEpilogueFinale(false);setEpilogueCreditsOpen(true)}} onSkip={()=>{setEpilogueFinale(false);onClose?.()}} />}
      {epilogueCreditsOpen && <Chapter16FinalCredits onMenu={()=>{setEpilogueCreditsOpen(false);onClose?.()}} onClose={()=>setEpilogueCreditsOpen(false)} />}
      {inventoryPanel}{inventoryToast}<footer className="studio-footer"><span>DISQUERÍA DE TITO · 1999</span><span>LÍNEA TEMPORAL ESTABILIZADA</span><span>{chapter16Progress.songPlayed ? "HISTORIA PRINCIPAL FINALIZADA" : "EPÍLOGO"}</span></footer>
    </div>;
  }
  if (activeScene === "chapter15-studio" || activeScene === "chapter15-store") {
    const inStudio = activeScene === "chapter15-studio";
    const dialogueLine = CHAPTER15_DIALOGUES[chapter15Panel?.kind]?.[chapter15Panel?.index];
    const chapter15RuloCue = chapter15Progress.ruloDeparture && !chapter15Progress.ruloEscaped ? "walk"
      : chapter15Panel?.kind === "ruloFarewell" && !chapter15InvokeReady ? "invoke"
      : chapter15Panel?.kind === "ruloReveal" && chapter15Panel.index === 0 && !chapter15RevealReady ? "reveal"
      : ["rulo", "ruloConfront"].includes(chapter15Panel?.kind) && dialogueLine?.speaker === "RULO" ? "talk"
      : ["ruloReveal", "ruloReactions", "ruloFarewell"].includes(chapter15Panel?.kind) && dialogueLine?.speaker === "RULO" ? "speech"
      : "idle";
    const chapter15Locked = paused || mapOpen || inventoryOpen || Boolean(chapter15Panel);
    const visibleGuide = !chapter15Locked && chapter15Guide?.id === diaryTask?.id ? chapter15Guide : null;
    return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-chapter15"
      data-diary-guidance={visibleGuide ? "visible" : "idle"}
      data-frequency-vision={chapter15Progress.visionActive ? "active" : "inactive"}
      role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Capítulo 15, El origen de la señal">
      <RecordStoreScene scenario={activeScene} chapter15 chapter15Progress={chapter15Progress}
        onSceneReady={() => chapter15SceneReady(inStudio)} onChapter15RuloEscaped={chapter15RuloEscaped}
        onChapter15RuloMoment={chapter15RuloMoment} chapter15RuloCue={chapter15RuloCue}
        chapter15DiaryFocus={visibleGuide?.id || null}
        albums={DISCOGRAPHY_ALBUMS} onNearby={setNearby} onExamine={examineChapter15}
        onHugoInteract={() => { setChapter15Notice(null); setChapter15Panel({ kind: "hugo", index: 0 }); }}
        onNpcInteract={talkChapter15Npc} onSelect={() => setChapter15Notice("Algunas portadas tienen fechas que todavía no existen. Buscá las pistas marcadas por la señal.")}
        onOpenJukebox={interactChapter15Jukebox}
        onTakeCoins={() => 0} onChapter15Vision={() => commitChapter15("vision-toggle")}
        onViewChange={setFirstPerson} onJumpChange={setJumping} interactionLocked={chapter15Locked}
        paused={chapter15Locked} chapter15Cinematic={Boolean(CHAPTER15_DIALOGUES[chapter15Panel?.kind])}
        firstPerson={firstPerson} activeNpc={chapter15Panel?.kind?.startsWith("tito") ? "tito" : chapter15Panel?.kind?.startsWith("roxy") ? "roxy" : chapter15Panel?.kind?.startsWith("rulo") ? "rulo" : chapter15Panel?.kind || null}
        playerSnapshotRef={inStudio ? chapter15StudioPlayerRef : chapter15StorePlayerRef}
        studioTransformsRef={studioTransformsRef} studioAssetApiRef={inStudio ? studioAssetApiRef : undefined} />
      <header className="studio-header"><div><span>NEONBOY UNIVERSE / CAPÍTULO 15</span><h2>EL ORIGEN DE LA SEÑAL</h2><p>{inStudio ? "NEON RECORDING STUDIO · BUENOS AIRES — 1999" : "DISQUERÍA DE TITO · BUENOS AIRES — 1999"}</p></div>
        <Chapter15Actions onPause={onPause} diaryTask={diaryTask} onDiary={openChapter15Diary} onInventory={openInventory} onMap={openMap} locked={chapter15Locked} /></header>
      <div className="studio-control-hint">WASD: caminar | Arrastrar: mirar | E: hablar / examinar | C: visión | I: inventario | J: diario | M: mapa</div>
      <Chapter15Mission progress={chapter15Progress} diaryTask={diaryTask} onDiary={openChapter15Diary} />
      {visibleGuide && <Chapter15DiaryGuide task={visibleGuide} onOpen={openChapter15Diary} onDismiss={() => setChapter15Guide(null)} />}
      <div className="chapter15-senses">
      <button type="button" className={"chapter15-vision" + (chapter15Progress.visionActive ? " is-active" : "")}
        aria-pressed={chapter15Progress.visionActive} disabled={chapter15Locked} onClick={() => commitChapter15("vision-toggle")}>◈ VISIÓN DE FRECUENCIA · {chapter15Progress.visionActive ? "ACTIVA" : "INACTIVA"}</button>
      {inStudio && <button type="button" className="chapter15-audio" aria-label="Sonido ambiente" aria-pressed={!chapter15AudioMuted}
        title={chapter15AudioMuted ? "Activar sonido ambiente" : "Silenciar sonido ambiente"} onClick={toggleChapter15Audio}>
        {chapter15AudioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />} Ambiente {chapter15AudioMuted ? "apagado" : "activado"}
      </button>}
      </div>
      {nearby && !chapter15Locked && <button type="button" className="chapter15-cue" onClick={() => nearby.kind === "hugo" ? setChapter15Panel({ kind: "hugo", index: 0 }) : nearby.kind === "npc" ? talkChapter15Npc(nearby.id) : nearby.kind === "examine" ? examineChapter15(nearby.id) : nearby.kind === "jukebox" ? interactChapter15Jukebox() : setChapter15Notice("El disco parece normal hasta que la frecuencia cambia.")}>E · {nearby.kind === "hugo" ? "Hablar con Hugo" : nearby.kind === "npc" ? "Hablar con " + nearby.id.toUpperCase() : nearby.kind === "jukebox" ? "Examinar rockola" : nearby.label || "Examinar"}</button>}
      {chapter15Notice && !chapter15Panel && !visibleGuide && <Chapter15Notice message={chapter15Notice} onClose={() => setChapter15Notice(null)} />}
      {CHAPTER15_DIALOGUES[chapter15Panel?.kind] && <Chapter15Dialogue panel={chapter15Panel} onNext={advanceChapter15Dialogue} onClose={() => setChapter15Panel(null)}
        cinematicPending={(chapter15Panel.kind === "ruloReveal" && chapter15Panel.index === 0 && !chapter15RevealReady) ||
          (chapter15Panel.kind === "ruloFarewell" && chapter15Panel.index === 0 && !chapter15InvokeReady)}
        onSkip={skipChapter15Cinematic} />}
      {chapter15Panel?.kind === "console" && <Chapter15Console progress={chapter15Progress} onAction={handleChapter15Mix} onClose={() => setChapter15Panel(null)} />}
      {chapter15Panel?.kind === "diary" && <Chapter15Diary progress={chapter15Progress} onCompare={compareChapter15Evidence} onTapeProof={inspectChapter15TapeProof} onClose={() => setChapter15Panel(null)} />}
      {chapter15Panel?.kind === "ending" && <div className="chapter15-panel-backdrop"><section className="chapter15-diary chapter15-ending" role="dialog" aria-modal="true" aria-label="Capítulo 15 completado"><small>CAPÍTULO 15 COMPLETADO</small><h2>EL ORIGEN DE LA SEÑAL</h2><p>RESPONSABLE IDENTIFICADO: RULO</p><p>ÚLTIMA PUERTA DETECTADA · DESTINO: EL CORAZÓN DE LA ANOMALÍA</p><strong>CAPÍTULO 16 · LA ÚLTIMA FRECUENCIA</strong><button type="button" onClick={() => { setChapter15Panel(null); enterScenario("chapter16-heart"); }}>Atravesar la última puerta</button><button type="button" onClick={() => setChapter15Panel(null)}>Continuar explorando</button></section></div>}
      {inStudio && chapter15Progress.tapeTaken && <button className="chapter15-next" type="button" onClick={() => enterScenario("chapter15-store")}>Ir a la disquería de Tito →</button>}
      {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
      {inventoryPanel}{inventoryToast}
      <footer className="studio-footer"><span>BUENOS AIRES · 1999</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}</span><span>SEÑAL ALTERADA</span></footer>
    </div>;
  }

  if (activeScene === "buenos-aires-2049") return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-underworld neon-buenos-aires"
    data-frequency-vision={cityProgress.visionActive ? "active" : "inactive"}
    data-interference={cityInterference ? "active" : "inactive"} data-flight={cityFlight ? "active" : "inactive"}
    role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Capitulo 14, Buenos Aires 2049">
    <RecordStoreScene key={"city-"+combatRetryKey} scenario="buenos-aires-2049" albums={DISCOGRAPHY_ALBUMS}
      onNearby={setNearby} onExamine={examineCity} onViewChange={setFirstPerson} onJumpChange={setJumping}
      interactionLocked={paused || mapOpen || inventoryOpen || cityIntro === -1 || Boolean(cityFuegoPanel) || Boolean(cityNotice) || Boolean(cityDialogue) || combatHearts === 0}
      paused={paused || mapOpen || inventoryOpen || cityIntro === -1 || Boolean(cityFuegoPanel) || Boolean(cityNotice) || Boolean(cityDialogue) || combatHearts === 0}
      firstPerson={firstPerson} playerSnapshotRef={cityPlayerRef} lostShipProgress={lostShipProgress}
      onCombatDamage={onCombatDamage} playerFallen={combatHearts === 0} cityProgress={cityProgress} onCityEvent={handleCityEvent} cityFeedback={cityFeedback}
      cityFlightApiRef={cityFlightApiRef} onCityFlightState={setCityFlight}
      cityDialogueSpeaker={cityDialogue ? cityDialogueLines(cityDialogue)[cityDialogue.index]?.speaker : citySequenceLine !== null ? BUENOS_AIRES_SYNCHRONIZATION_DIALOGUE[citySequenceLine].speaker : null}
      orbApiRef={orbApiRef} onOrbStatus={setOrbStatus} orbStatus={orbStatus} />
    <header className="studio-header"><div><span>NEONBOY UNIVERSE / CAP&Iacute;TULO 14</span><h2>BUENOS AIRES 2049</h2><p>LA CIUDAD DE LOS AUSENTES</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}<button type="button" onClick={() => setCityDiaryOpen(open => !open)}><BookOpen size={17} /> DIARIO</button><button type="button" onClick={openMap}><MapPinned size={17} /> MAPA</button></GameToolbar></header>
    <div className="studio-control-hint">WASD: caminar | Arrastrar: mirar | V: vista | C: visi&oacute;n | E: examinar | F/Click: Orbe Ne&oacute;n | R: recuperar | M: mapa</div>
    <UniverseMissionCard className="underworld-mission city-mission" title={cityProgress.completed ? "FUGA DE LA RED" : cityProgress.fuegoStarted && !cityProgress.fuegoPowered ? "EL ÚLTIMO FUEGO" : cityProgress.escapeUnlocked ? "ESCAPÁ DE BUENOS AIRES 2049" : cityProgress.vigilanteDefeated ? "EL ÚLTIMO FUEGO" : cityProgress.vigilanteStarted ? "VIGILANTE DE LA RED" : cityProgress.synchronizationSeen ? "LA RED TE ENCONTR\u00d3" : cityProgress.disconnectedMet ? "INVESTIG\u00c1 LOS TRES TRANSMISORES DE LA RED" : "NADIE ESCUCHA"} kind="signal"
      objective={buenosAiresObjective(cityProgress)} complete={cityProgress.completed}
      details={[cityProgress.fuegoStarted && "COMPONENTES " + countFuegoComponents(cityProgress) + "/3",
        cityProgress.fuegoStarted && "INSTALADOS " + countFuegoInstalled(cityProgress) + "/3",
        "CIUDADANOS / " + cityProgress.citizens.length + " DE 3",
        cityProgress.signalFound ? "SE\u00d1AL / DETECTADA" : "SE\u00d1AL / OCULTA",
        cityProgress.obeliskExplored ? "OBELISCO / RECONOCIDO" : "OBELISCO / SIN EXPLORAR",
        "TRANSMISORES / " + [cityProgress.advertisingComplete, cityProgress.trafficComplete, cityProgress.coreComplete].filter(Boolean).length + " DE 3",
        cityProgress.synchronizationSeen ? "RED / TE DETECT\u00d3" : "RED / SIN ALERTA"]}
      footer={cityDiaryOpen && <div className="cathedral-diary-notes"><strong>DIARIO DE NEONBOY</strong>
        <p>Volv&iacute; a Buenos Aires, pero llegu&eacute; cincuenta a&ntilde;os despu&eacute;s de 1999.</p>
        {cityProgress.obeliskExplored && <p>Reconozco el Obelisco. Lo que lo rodea pertenece a otra &eacute;poca.</p>}
        {cityProgress.citizens.length >= 3 && <p>Nadie escucha: todos responden como si leyeran una pantalla.</p>}
        {cityProgress.signalFound && <p>Los teléfonos y carteles comparten una señal que converge en el Obelisco.</p>}
        {cityProgress.disconnectedMet && <p>{"La Desconectada afirma que una red utiliza las pantallas y los dispositivos de Buenos Aires 2049 para alterar la atenci\u00f3n y los recuerdos de sus habitantes."}</p>}
        {cityProgress.advertisingComplete && <p>{"Desconect\u00e9 la publicidad de Corrientes: MIRAR, DESEAR, CONSUMIR."}</p>}
        {cityProgress.trafficComplete && <p>{"Liber\u00e9 el control de tr\u00e1nsito: SE\u00d1AL, RUTA, CONTROL."}</p>}
        {cityProgress.coreComplete && <p>{"El n\u00facleo del Obelisco qued\u00f3 expuesto; la barrera se desvaneci\u00f3."}</p>}
        {cityProgress.synchronizationSeen && <p>{"La Red identific\u00f3 a NeonBoy como un usuario no registrado. La Desconectada advierte que los Vigilantes podr\u00edan estar acerc\u00e1ndose."}</p>}
        {cityProgress.record1999Found && <p>{"El Vigilante reconoció a NeonBoy y mencionó un registro del Neon Recording Studio de 1999. La relación entre ese estudio y la Red sigue siendo desconocida."}</p>}
        {cityProgress.fuegoStarted && <p>{"El Fuego necesita tres piezas. La llave se perdi\u00f3 cerca de la confiter\u00eda de Corrientes. Hay una celda en su estaci\u00f3n de carga y un m\u00f3dulo en la terminal al este del Obelisco."}</p>}
        {FUEGO_CLUES.filter(clue => cityProgress.fuegoNavigationClues.includes(clue.id)).map(clue => <p key={clue.id}><strong>{clue.symbol}</strong> / {clue.text}</p>)}
        {cityProgress.fuegoRecordShown && <p>ARCHIVO DE ORIGEN / Neon Recording Studio, 1999. Transmisi&oacute;n inicial: registro incompleto.</p>}
      </div>} />
    <div className="underworld-vision-control"><button type="button" className={cityProgress.visionActive ? "is-active" : ""} aria-pressed={cityProgress.visionActive}
      onClick={() => handleCityEvent("vision-toggle")} disabled={paused || mapOpen || inventoryOpen || cityIntro === -1 || Boolean(cityDialogue) || Boolean(cityFuegoPanel) || combatHearts === 0}>VISI&Oacute;N DE FRECUENCIA <kbd>C</kbd> &middot; {cityProgress.visionActive ? "ACTIVA" : "INACTIVA"}</button></div>
    <div className="parthenon-hearts" role="status" aria-label={"Salud " + combatHearts + " de 3"}>{Array.from({length:3},(_,i)=><span key={i}>{i<combatHearts?"\u2665":"\u2661"}</span>)}</div>
    {cityProgress.vigilanteEncountered && !cityProgress.vigilanteDefeated && <div className="city-vigilante-health" role="progressbar" aria-label="Vigilante de la Red" aria-valuemin={0} aria-valuemax={VIGILANTE_MAX_HEALTH} aria-valuenow={cityProgress.vigilanteHealth}>
      <strong>VIGILANTE DE LA RED</strong><div><span style={{width:(cityProgress.vigilanteHealth/VIGILANTE_MAX_HEALTH*100)+"%"}} /></div>
      <small>{vigilanteShielded(cityProgress) ? "ESCUDO / NODOS " + cityProgress.vigilanteNodes.length + "/3" : cityProgress.vigilanteHealth === 0 ? "FALLO CRÍTICO" : "PROTOCOLO DE CONTENCIÓN"}</small>
    </div>}
    {cityInterference && <div className="city-interference" aria-hidden="true" />}
    {cityCombatHint && <div className="city-combat-hint" role="status">{cityCombatHint}</div>}
    {damageTick > 0 && <div key={damageTick} className="parthenon-damage" aria-hidden="true" />}
    {combatHearts === 0 && <div className="parthenon-fallen"><section className="parthenon-fallen-card" role="dialog" aria-modal="true" aria-label="Has caído ante el Vigilante"><h2>LA RED TE ALCANZÓ</h2><p>Los tres transmisores se conservan. Volvé a intentar el encuentro con el Vigilante.</p><button type="button" onClick={retryCombat}>Reintentar combate</button></section></div>}
    {!cityFlight && <NeonOrbHud progress={lostShipProgress} status={orbStatus} label="BUENOS AIRES"
      locked={paused || mapOpen || inventoryOpen || cityIntro === -1 || Boolean(cityFuegoPanel) || Boolean(cityNotice) || Boolean(cityDialogue) || combatHearts === 0}
      onFire={() => orbApiRef.current?.fire()} onRecall={() => orbApiRef.current?.recall()} />}
    {nearby?.kind === "examine" && !cityFlight && !cityFuegoPanel && !cityNotice && !cityDialogue && cityIntro === null && !paused && combatHearts > 0 && (!cityProgress.vigilanteStarted || cityProgress.vigilanteDefeated) &&
      <InteractionPrompt className="studio-examine-cue" onClick={() => examineCity(nearby.id)}>[E] {nearby.label}</InteractionPrompt>}
    {cityIntro === -1 && <div className="city-arrival" role="status" aria-live="polite"><small>CAP&Iacute;TULO 14</small><h3>BUENOS AIRES 2049</h3><p>LA CIUDAD DE LOS AUSENTES</p><button type="button" onClick={finishCityIntro}>Omitir introducci&oacute;n</button></div>}
    {cityIntro !== null && cityIntro >= 0 && <div className="underworld-message underworld-subtitle city-subtitle" role="status" aria-live="polite" data-line-id={"city-intro-" + cityIntro}>
      <small>NEONBOY</small><p>{["\u00bfBuenos Aires? \u00a1Por fin volv\u00ed a casa!", "Par\u00e1... \u00bfQu\u00e9 pas\u00f3 con todos estos edificios?", "Esto no se parece mucho al 99..."][cityIntro]}</p>
      <button type="button" className="underworld-subtitle-close" onClick={finishCityIntro} aria-label="Omitir subtitulos">&times;</button>
    </div>}
    {cityVehicleLine && cityIntro === null && !cityFuegoPanel && !cityNotice && !cityDialogue &&
      <div className="underworld-message underworld-subtitle city-subtitle" role="status" aria-live="polite" data-line-id="yellow-car-first-sight">
        <small>NEONBOY</small><p>{cityVehicleLine}</p>
      </div>}
    {cityDialogue && <div className="underworld-message city-notice city-dialogue" role="dialog" aria-modal="true" aria-label="Conversación en Buenos Aires" data-line-id={cityDialogueLines(cityDialogue)[cityDialogue.index].id || "city-" + cityDialogue.kind + "-" + cityDialogue.index}>
      {cityDialogue.kind === "fuego-record" && <div className="city-fuego-record"><strong>ARCHIVO DE ORIGEN DETECTADO</strong><p>NEON RECORDING STUDIO / A&Ntilde;O 1999<br />TRANSMISI&Oacute;N INICIAL &mdash; REGISTRO INCOMPLETO</p></div>}
      <small>{cityDialogueLines(cityDialogue)[cityDialogue.index].speaker}</small>
      <p>{cityDialogueLines(cityDialogue)[cityDialogue.index].text}</p>
      <button type="button" disabled={paused || mapOpen || inventoryOpen || combatHearts === 0} onClick={advanceCityDialogue}>{cityDialogue.index === cityDialogueLines(cityDialogue).length - 1 ? "Terminar" : "Continuar"} <kbd>E</kbd></button>
    </div>}
    {citySequenceLine !== null && !cityFuegoPanel && !cityNotice && !cityDialogue && <div className="underworld-message underworld-subtitle city-subtitle city-sync-subtitle" role="status" aria-live="polite" data-line-id={BUENOS_AIRES_SYNCHRONIZATION_DIALOGUE[citySequenceLine].id}>
      <strong>USUARIO NO REGISTRADO ? IDENTIDAD: NEONBOY ? PROTOCOLO DE CONTENCIÓN INICIADO</strong>
      <small>{BUENOS_AIRES_SYNCHRONIZATION_DIALOGUE[citySequenceLine].speaker}</small>
      <p>{BUENOS_AIRES_SYNCHRONIZATION_DIALOGUE[citySequenceLine].text}</p>
    </div>}
    {cityNotice && <div className={"underworld-message city-notice" + (cityNotice.startsWith("SECUENCIA RECHAZADA") ? " city-rejected" : "")} role="status"><small>BUENOS AIRES / 2049</small><p>{cityNotice}</p><button type="button" onClick={() => setCityNotice(null)}>Continuar</button></div>}
    {cityFlight && <BuenosAiresEscapeHud state={cityFlight} apiRef={cityFlightApiRef} paused={paused} onPause={onPause} onExit={exitCityFlight} />}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {cityFuegoPanel && !paused && !mapOpen && !inventoryOpen && <BuenosAiresFuegoPanel key={cityFuegoPanel} kind={cityFuegoPanel} progress={cityProgress}
      onAction={performCityFuegoAction} onClose={() => setCityFuegoPanel(null)}
      onInventory={() => { setCityFuegoPanel(null); openInventory(); }} />}
    {inventoryPanel}{inventoryToast}
    <footer className="studio-footer"><span>CAP&Iacute;TULO 14 / BUENOS AIRES</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}</span><span>2049 / LA CIUDAD DE LOS AUSENTES</span></footer>
  </div>;

  if (activeScene === "abyss-throne") return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-underworld neon-throne"
    data-frequency-vision={throneProgress.visionActive ? "active" : "inactive"} data-chapter-ready={throneReady}
    role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Capítulo 13, El Trono del Abismo">
    <RecordStoreScene key={"throne-"+throneResetKey} scenario="abyss-throne" albums={DISCOGRAPHY_ALBUMS}
      onNearby={setNearby} onExamine={examineThrone} onViewChange={setFirstPerson} onJumpChange={setJumping}
      onSceneReady={() => setThroneReady(true)}
      interactionLocked={paused || mapOpen || inventoryOpen || Boolean(throneMessage) || Boolean(throneDialogue) || throneFinalOpen || combatHearts === 0}
      paused={paused || mapOpen || inventoryOpen || Boolean(throneMessage) || Boolean(throneDialogue) || throneFinalOpen || combatHearts === 0}
      firstPerson={firstPerson} playerSnapshotRef={thronePlayerRef} lostShipProgress={lostShipProgress}
      throneProgress={throneProgress} onThroneEvent={handleThroneEvent} onCombatDamage={onCombatDamage} playerFallen={combatHearts === 0}
      orbApiRef={orbApiRef} onOrbStatus={setOrbStatus} orbStatus={orbStatus} />
    <header className="studio-header"><div><span>NEONBOY UNIVERSE / CAPÍTULO 13</span><h2>EL TRONO DEL ABISMO</h2><p>La señal original aguarda entre memoria, voluntad y libertad</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}<button type="button" onClick={() => setThroneDiaryOpen(open => !open)}><BookOpen size={17} /> DIARIO</button><button type="button" onClick={openMap}><MapPinned size={17} /> MAPA</button>
        {import.meta.env.DEV && <button type="button" onClick={restartThroneForTesting}>↻ Reiniciar cap. 13</button>}</GameToolbar></header>
    <div className="studio-control-hint">WASD: caminar | Arrastrar: mirar | C: visión | E: examinar | F/Click: Orbe Neón | R: recuperar | M: mapa</div>
    <UniverseMissionCard className="underworld-mission throne-mission" title="CAPÍTULO 13 / EL TRONO DEL ABISMO" kind="signal"
      objective={throneObjective(throneProgress)} complete={throneProgress.completed}
      details={[
        "JURAMENTOS · "+throneProgress.vows.length+"/3",
        throneProgress.hallOpen && "NÚCLEO · "+throneProgress.conductors.length+"/3",
        throneProgress.bossIntro && !throneProgress.bossDefeated && "SOBERANO · "+throneProgress.bossHealth+"/"+THRONE_MAX_HEALTH,
        throneProgress.shieldActive && "ESCUDO · "+throneProgress.shieldNodes.length+"/3",
        throneProgress.completed && "BUENOS AIRES — 2049"
      ]}
      footer={throneDiaryOpen && <div className="cathedral-diary-notes"><strong>DIARIO DE NEONBOY</strong>
        <p>La Primera Voz me condujo a un salón suspendido sobre lava. La inscripción habla de tres juramentos.</p>
        {throneProgress.hallOpen && <p>El orden de los juramentos abrió la Cámara del Núcleo.</p>}
        {throneProgress.coreInspected.length === 3 && <p>La frecuencia nace, deja un eco y establece un enlace. El reflector responde al Orbe y a la Visión.</p>}
        {throneProgress.bossIntro && <p>El Soberano protege una parte de la transmisión original. Dice que no conoce a quien me envió.</p>}
        {throneProgress.completed && <p>El Abismo no es el origen. La transmisión apunta a Buenos Aires en 2049.</p>}
      </div>} />
    {throneProgress.bossIntro && !throneProgress.bossDefeated && <div className="throne-boss-health" role="status" aria-label={"Vida del Soberano "+throneProgress.bossHealth+" de "+THRONE_MAX_HEALTH}>
      <small>EL SOBERANO DEL ABISMO</small><div className="throne-boss-health-track"><span style={{width:(throneProgress.bossHealth/THRONE_MAX_HEALTH*100)+"%"}} /></div>
      <em>{throneProgress.shieldActive ? "ESCUDO DE TRES FRECUENCIAS" : throneProgress.bossHealth <= 4 ? "EL TRONO SE FRACTURA" : "EL GUARDIÁN"}</em>
    </div>}
    <div className="underworld-vision-control"><button type="button" className={throneProgress.visionActive ? "is-active" : ""} aria-pressed={throneProgress.visionActive}
      onClick={() => commitThrone("vision-toggle")} disabled={paused || mapOpen || inventoryOpen || Boolean(throneDialogue) || combatHearts === 0}>◈ VISIÓN DE FRECUENCIA <kbd>C</kbd> · {throneProgress.visionActive ? "ACTIVA" : "INACTIVA"}</button></div>
    <div className="parthenon-hearts" role="status" aria-label={"Salud "+combatHearts+" de 3"}>{Array.from({length:3},(_,i)=><span key={i}>{i<combatHearts?"♥":"♡"}</span>)}</div>
    <NeonOrbHud progress={lostShipProgress} status={orbStatus} label="TRONO"
      locked={paused || mapOpen || inventoryOpen || Boolean(throneMessage) || Boolean(throneDialogue) || throneFinalOpen || combatHearts === 0}
      onFire={() => orbApiRef.current?.fire()} onRecall={() => orbApiRef.current?.recall()} />
    {nearby?.kind === "examine" && !throneMessage && !throneDialogue && !paused && combatHearts > 0 &&
      <InteractionPrompt className="studio-examine-cue">[E] {nearby.id === "throne-transmission" ? "Proyección temporal" : nearby.label}</InteractionPrompt>}
    {throneLine && <RecordStoreConversation key={throneLine.id} npc={THRONE_CONVERSATION_NPC}
      node={{id:throneLine.id,kicker:"CAPÍTULO 13 · EL TRONO DEL ABISMO",
        lines:[{speaker:throneLine.speaker,text:throneLine.text}],
        options:[{id:"continue",label:throneDialogue.index===THRONE_DIALOGUES[throneDialogue.type].length-1?"Terminar":"Continuar"},{id:"skip",label:"Omitir"}]}}
      lastChoice="" overlayClassName="underworld-conversation-overlay" lineId={throneLine.id}
      sequenceId={throneDialogue.type} voiceUrlOverride={getThroneVoiceUrl(throneLine.id)}
      onChoose={choiceId=>advanceThroneDialogue(choiceId==="skip")}
      onClose={()=>advanceThroneDialogue(true)} onVoiceEnded={()=>advanceThroneDialogue()} />}
    {throneMessage && !throneLine && <div className="underworld-message" role="status"><small>TRONO / FRECUENCIA</small><p>{throneMessage}</p><button type="button" onClick={()=>setThroneMessage(null)}>Continuar</button></div>}
    {combatHearts === 0 && <div className="parthenon-fallen"><section className="parthenon-fallen-card" role="dialog" aria-modal="true" aria-label="Has caído ante el Soberano">
      <h2>LA FRECUENCIA SE APAGÓ</h2><p>Los juramentos y conductores se conservan. El combate se reinicia desde la entrada de la arena.</p>
      <div className="parthenon-fallen-actions"><button type="button" onClick={retryCombat}>Reintentar combate</button><button type="button" onClick={()=>enterScenario("cathedral")}>Volver a la Catedral</button></div>
    </section></div>}
    {throneFinalOpen && <div className="cathedral-final-backdrop"><section className="cathedral-final-panel" role="dialog" aria-modal="true" aria-label="Capítulo 13 completado">
      <small>TRANSMISIÓN TEMPORAL / TIERRA</small><h3>CAPÍTULO 13 COMPLETADO</h3><p>EL TRONO DEL ABISMO · NUEVA COORDENADA TEMPORAL DETECTADA</p>
      <strong>BUENOS AIRES — 2049</strong><span>ANOMALÍA: PROPAGACIÓN MASIVA · CONEXIONES HUMANAS: SINCRONIZADAS</span>
      <p>Una silueta conocida emerge de la se&ntilde;al: el Obelisco. La transmisi&oacute;n abre el camino a Buenos Aires en 2049.</p>
      <button type="button" onClick={()=>enterScenario("buenos-aires-2049")}>Viajar a Buenos Aires 2049</button><button type="button" onClick={()=>setThroneFinalOpen(false)}>Seguir explorando</button>
    </section></div>}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}{inventoryToast}
    <footer className="studio-footer"><span>CAPÍTULO 13 / INFRAMUNDO</span><span>{firstPerson?"PRIMERA PERSONA":"TERCERA PERSONA"}</span><span>{throneProgress.completed?"BUENOS AIRES — 2049":"FRECUENCIA DESCONOCIDA"}</span></footer>
  </div>;

  if (activeScene === "cathedral") return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-underworld neon-cathedral" data-frequency-vision={cathedralProgress.visionActive ? "active" : "inactive"} role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Capítulo 12, La Catedral de los Condenados">
    <RecordStoreScene key={"cathedral-" + cathedralResetKey} scenario="cathedral" albums={DISCOGRAPHY_ALBUMS}
      onNearby={setNearby} onExamine={examineCathedral} onViewChange={setFirstPerson} onJumpChange={setJumping}
      interactionLocked={paused || mapOpen || inventoryOpen || underworldResetOpen || cathedralResetOpen || Boolean(cathedralMessage) || Boolean(cathedralDialogue) || cathedralFinalOpen || cathedralTransition || cathedralReveal}
      paused={paused || mapOpen || inventoryOpen || underworldResetOpen || cathedralResetOpen || Boolean(cathedralMessage) || Boolean(cathedralDialogue) || cathedralFinalOpen || cathedralTransition || cathedralReveal}
      firstPerson={firstPerson} playerSnapshotRef={cathedralPlayerRef} lostShipProgress={lostShipProgress}
      cathedralProgress={cathedralProgress} cathedralCue={cathedralLine} onCathedralEvent={commitCathedral}
      onCathedralFeedback={handleCathedralFeedback} cathedralSequenceSkip={cathedralSequenceSkip}
      cathedralPresentationPaused={paused || mapOpen || inventoryOpen || underworldResetOpen || cathedralResetOpen}
      orbApiRef={orbApiRef} onOrbStatus={setOrbStatus} orbStatus={orbStatus} />
    <header className="studio-header"><div><span>NEONBOY UNIVERSE / CAPÍTULO 12</span><h2>LA CATEDRAL DE LOS CONDENADOS</h2><p>Los ecos guardan una transmisión imposible</p>
        <div className="cathedral-controls" aria-label="Controles del teclado">
          <span><kbd>WASD</kbd> Caminar</span><span>Arrastrar · Mirar</span><span><kbd>E</kbd> Examinar</span>
          <span><kbd>V</kbd> Vista</span><span><kbd>F</kbd> Orbe</span><span><kbd>R</kbd> Recuperar</span>
        </div></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}<button type="button" onClick={() => setCathedralDiaryOpen((open) => !open)}><BookOpen size={17} /> DIARIO</button><button type="button" onClick={openMap}><MapPinned size={17} /> MAPA</button><button type="button" className="cathedral-restart-current" aria-label="Reiniciar capitulo 12" onClick={() => setCathedralResetOpen(true)}><span className="cathedral-restart-full">REINICIAR CAP. 12</span><span className="cathedral-restart-compact" aria-hidden="true">↻ CAP. 12</span></button><button type="button" className="cathedral-restart-bridge" onClick={() => setUnderworldResetOpen(true)}>REINICIAR CAP. 11</button>{cathedralProgress.completed && <button type="button" onClick={() => setCathedralFinalOpen(true)}>REGISTRO FINAL</button>}</GameToolbar></header>
    <UniverseMissionCard className={"underworld-mission cathedral-mission" + (cathedralDiaryOpen ? " is-diary-open" : "")} title="CAPÍTULO 12 / LA PRIMERA VOZ" kind="signal"
      objective={cathedralObjective(cathedralProgress)} complete={cathedralProgress.completed}
      details={[cathedralProgress.archiveOpen ? "ARCHIVO · ABIERTO" : "SELLOS · "+cathedralProgress.seals.length+"/3",
        "RECUERDOS · "+cathedralProgress.memories.length+"/3", cathedralProgress.altarOpen && "ALTAR · ABIERTO",
        cathedralProgress.altarTuning && "SINTON\u00cdA \u00b7 "+cathedralProgress.altarSequence.length+"/3",
        cathedralProgress.custodianMet && "CUSTODIO · ENCONTRADO",
        cathedralProgress.anomalyHeard && "ANOMALÍA · SEÑAL DIVIDIDA",
        cathedralProgress.completed && "TRANSMISIÓN · LOCALIZADA"]}
      footer={cathedralDiaryOpen && <div className="cathedral-diary-notes"><strong>DIARIO DE NEONBOY</strong>
        <p>La inscripción habla de memoria, tiempo y verdad.</p>
        {cathedralProgress.archiveOpen && <p>El Archivo conserva ecos de la Nave Perdida, el Partenón Maldito y la Realidad Fracturada.</p>}
        {cathedralProgress.custodianMet && <p>El Custodio afirma que las puertas no fueron creadas por demonios y que mis recuerdos podrían estar incompletos.</p>}
        {cathedralProgress.anomalyHeard && <p>Los fragmentos de frecuencia forman parte de una transmisión original dividida deliberadamente.</p>}
        {cathedralProgress.altarHintHeard && <p>El Custodio señaló el Altar de la Primera Voz: responderá a una frecuencia conocida.</p>}
        {cathedralProgress.altarOpen && <p>El Archivo reconstruyó tres recuerdos, pero aún no conozco su origen.</p>}
        {cathedralProgress.altarTuning && !cathedralProgress.altarActivated && <p>La primera voz nace en un pulso, deja un eco y busca su origen. Las marcas de los resonadores aparecen con la Visión de Frecuencia.</p>}
        {cathedralProgress.completed && <p>El Altar contenía una grabación imposible: una melodía mía registrada hace más de mil años. Las respuestas aguardan en el Trono del Abismo.</p>}
      </div>} />
    <div className="underworld-vision-control"><button type="button" className={cathedralProgress.visionActive ? "is-active" : ""} aria-pressed={cathedralProgress.visionActive} onClick={() => commitCathedral("vision-toggle")} disabled={paused || mapOpen || inventoryOpen || Boolean(cathedralDialogue) || cathedralFinalOpen || cathedralReveal}>◈ VISIÓN DE FRECUENCIA <kbd>C</kbd> · {cathedralProgress.visionActive ? "ACTIVA" : "INACTIVA"}</button></div>
    <div className="parthenon-hearts" role="status" aria-label={"Salud " + combatHearts + " de 3"}>{Array.from({ length: 3 }, (_, i) => <span key={i}>{i < combatHearts ? "♥" : "♡"}</span>)}</div>
    <NeonOrbHud progress={lostShipProgress} status={orbStatus} label="CATEDRAL"
      locked={paused || mapOpen || inventoryOpen || underworldResetOpen || cathedralResetOpen || Boolean(cathedralMessage) || Boolean(cathedralDialogue) || cathedralFinalOpen || cathedralTransition || cathedralReveal}
      onFire={() => orbApiRef.current?.fire()} onRecall={() => orbApiRef.current?.recall()} />
    {nearby?.kind === "examine" && !cathedralMessage && !cathedralDialogue && !paused && !cathedralFinalOpen && !cathedralReveal && <InteractionPrompt className="studio-examine-cue">[E] {nearby.label}</InteractionPrompt>}
    {cathedralFeedback?.kind==="error" && !paused && <div key={cathedralFeedback.stamp} className="cathedral-error-pulse" aria-hidden="true" />}
    {cathedralFeedback && !cathedralDialogue && !cathedralFinalOpen && !paused && !mapOpen && !inventoryOpen && <aside className={"cathedral-recall-toast"+(cathedralFeedback.kind==="error"?" is-error":"")} role="status" style={{"--recall-color":cathedralFeedback.color}}>
      <small>{cathedralFeedback.heading}</small><strong>{cathedralFeedback.title}</strong>
      <p><span>NEONBOY</span> {cathedralFeedback.line}</p>
      {cathedralFeedback.hint && <em>{cathedralFeedback.hint}</em>}
      {cathedralFeedback.id==="fracturada" && cathedralProgress.altarOpen && <em>La transmisión vuelve a unirse. El Altar de la Primera Voz está abierto.</em>}
      <button type="button" aria-label="Cerrar recuerdo" onClick={()=>setCathedralFeedback(null)}>×</button>
    </aside>}
    {cathedralCinema && !cathedralDialogue && !paused && !mapOpen && !inventoryOpen && <button type="button" className="cathedral-skip-sequence" onClick={skipCathedralSequence}>Omitir secuencia</button>}
    {cathedralReveal && <div className="cathedral-revelation" aria-live="polite"><span>RECONSTRUYENDO LA PRIMERA VOZ</span></div>}
    {cathedralLine && <RecordStoreConversation key={cathedralLine.id}
      npc={CATHEDRAL_CONVERSATION_NPC}
      node={{ id: cathedralLine.id, kicker: "CAPÍTULO 12 · LA CATEDRAL DE LOS CONDENADOS",
        lines: [{speaker:cathedralLine.speaker,text:cathedralLine.text}],
        options:[{id:"continue",label:cathedralDialogue.index===CATHEDRAL_DIALOGUES[cathedralDialogue.type].length-1?"Terminar":"Continuar"},
          {id:"skip",label:"Omitir"}] }}
      lastChoice="" overlayClassName="underworld-conversation-overlay" lineId={cathedralLine.id}
      sequenceId={cathedralDialogue.type} voiceUrlOverride={getCathedralVoiceUrl(cathedralLine.id)}
      onChoose={(choiceId)=>advanceCathedralDialogue(choiceId==="skip")}
      onClose={()=>advanceCathedralDialogue(true)}
      onVoiceEnded={()=>advanceCathedralDialogue()} />}
    {cathedralMessage && !cathedralLine && <div className="underworld-message" role="status"><small>CATEDRAL / ECO</small><p>{cathedralMessage}</p><button type="button" onClick={() => setCathedralMessage(null)}>Continuar</button></div>}
    {cathedralFinalOpen && <div className="cathedral-final-backdrop"><section className="cathedral-final-panel" role="dialog" aria-modal="true" aria-label="Transmisión original localizada">
      <small>CAPÍTULO 12 / LA PRIMERA VOZ</small>
      <h3>{cathedralProgress.completed?"CAPÍTULO 12 COMPLETADO":"TRANSMISIÓN ORIGINAL LOCALIZADA"}</h3>
      <p>{cathedralProgress.completed?"LA CATEDRAL DE LOS CONDENADOS · NUEVO DESTINO IDENTIFICADO: EL TRONO DEL ABISMO":
        "REGISTRO TEMPORAL: INCOMPATIBLE · ORIGEN: DESCONOCIDO. Una melodía de NeonBoy fue registrada hace más de mil años."}</p>
      <strong>SIGUIENTE DESTINO: EL TRONO DEL ABISMO</strong><span>FRECUENCIA: DESCONOCIDA</span>
      {!cathedralProgress.completed && <button type="button" onClick={()=>startCathedralDialogue("farewell")}>Escuchar al Custodio</button>}
      {cathedralProgress.completed && <button type="button" onClick={() => { setCathedralFinalOpen(false); enterScenario("abyss-throne"); }}>Atravesar portal</button>}
      <button type="button" onClick={() => setCathedralFinalOpen(false)}>Seguir explorando</button>
    </section></div>}
    {(cathedralDialogue?.type==="altar" || cathedralReveal) && <div className="cathedral-ritual-fx" aria-hidden="true" />}
    {cathedralTransition && <div className="cathedral-entry-transition" aria-hidden="true"><span>CAPÍTULO 12 · LA CATEDRAL DE LOS CONDENADOS</span></div>}
    {underworldResetDialog}
    {cathedralResetDialog}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}{inventoryToast}
    <footer className="studio-footer"><span>CAPÍTULO 12 / INFRAMUNDO</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}</span><span>{cathedralProgress.completed ? "TRANSMISIÓN ORIGINAL" : "LA PRIMERA VOZ"}</span></footer>
  </div>;

  if (activeScene === "underworld") return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-underworld" data-frequency-vision={underworldProgress.visionActive ? "active" : "inactive"} role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Capítulo 11, Puente de las Almas">
    <RecordStoreScene key={"underworld-" + combatRetryKey} scenario="underworld" albums={DISCOGRAPHY_ALBUMS}
      onNearby={setNearby} onExamine={examineUnderworld} onViewChange={setFirstPerson} onJumpChange={setJumping} onSceneReady={() => setUnderworldSceneReady(true)}
      interactionLocked={paused || mapOpen || inventoryOpen || underworldResetOpen || Boolean(underworldMessage) || Boolean(underworldDialogue) || combatHearts === 0}
      paused={paused || mapOpen || inventoryOpen || underworldResetOpen || Boolean(underworldMessage) || Boolean(underworldDialogue && underworldDialogue.key !== "ferry-ride") || combatHearts === 0}
      firstPerson={firstPerson} playerSnapshotRef={underworldPlayerRef} lostShipProgress={lostShipProgress}
      underworldProgress={underworldProgress} onUnderworldEvent={handleUnderworldEvent} onCombatDamage={onCombatDamage}
      orbApiRef={orbApiRef} onOrbStatus={setOrbStatus} orbStatus={orbStatus} />
    <header className="studio-header"><div><span>NEONBOY UNIVERSE / CAPÍTULO 11</span><h2>PUENTE DE LAS ALMAS</h2><p>Primer ingreso al Inframundo</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}<button type="button" onClick={openMap}><MapPinned size={17} /> MAPA</button><button type="button" className="underworld-reset-button" onClick={() => setUnderworldResetOpen(true)}>↻ Reiniciar nivel</button></GameToolbar></header>
    <div className="studio-control-hint">WASD: caminar | Arrastrar: mirar | C: visión | E: examinar | F/Click: Orbe Neón | R: recuperar | M: mapa</div>
    <UniverseMissionCard className="underworld-mission" title="CAPÍTULO 11 / PUENTE DE LAS ALMAS" kind="signal"
      objective={underworldObjective(underworldProgress)} complete={underworldProgress.completed}
      details={["LLAMAS \u00b7 "+underworldProgress.flames.length+"/6",
        underworldProgress.bridgeTrialComplete && "PUENTE \u00b7 SUPERADO",
        underworldProgress.ferrymanTrialStarted && "RECUERDOS \u00b7 "+underworldProgress.memorySymbols.length+"/3",
        underworldProgress.ferryCompleted && "BARCA \u00b7 CRUZADA",
        underworldProgress.mechanismSolved && "ANILLOS \u00b7 ALINEADOS",
        underworldProgress.mechanismSolved && "EMBOSCADA \u00b7 "+underworldProgress.ambushHealth.filter((health)=>health===0).length+"/2",
        underworldProgress.mechanismSolved && "CENTINELAS \u00b7 "+underworldProgress.enemies.filter((health)=>health===0).length+"/2",
        underworldProgress.shieldActive && "RUNAS \u00b7 "+underworldProgress.witnessRunes.length+"/3",
        underworldProgress.completed && "UMBRAL \u00b7 ACTIVO"]} />
    <div className="underworld-vision-control"><button type="button" className={underworldProgress.visionActive ? "is-active" : ""} aria-pressed={underworldProgress.visionActive} onClick={() => commitUnderworld("vision-toggle")} disabled={paused || mapOpen || inventoryOpen || Boolean(underworldDialogue) || combatHearts === 0}>◈ VISIÓN DE FRECUENCIA <kbd>C</kbd> · {underworldProgress.visionActive ? "ACTIVA" : "INACTIVA"}</button></div>
    <div className="parthenon-hearts" role="status" aria-label={"Salud " + combatHearts + " de 3"}>{Array.from({ length: 3 }, (_, i) => <span key={i}>{i < combatHearts ? "♥" : "♡"}</span>)}</div>
    <NeonOrbHud progress={lostShipProgress} status={orbStatus} label="INFRAMUNDO"
      locked={paused || mapOpen || inventoryOpen || Boolean(underworldMessage) || Boolean(underworldDialogue) || combatHearts === 0}
      onFire={() => orbApiRef.current?.fire()} onRecall={() => orbApiRef.current?.recall()} />
    {nearby?.kind === "examine" && !underworldMessage && !underworldDialogue && !paused && <InteractionPrompt className="studio-examine-cue">[E] {nearby.label}</InteractionPrompt>}
    {underworldLine && underworldDialogue.mode === "conversation" && <RecordStoreConversation
      npc={UNDERWORLD_CONVERSATION_NPCS[underworldDialogue.key.split("-")[0]]}
      node={{ id: underworldLine.id, kicker: "CAPÍTULO 11 · PUENTE DE LAS ALMAS", lines: [{ speaker: underworldLine.speaker, text: underworldLine.text }], options: [
        { id: "continue", label: underworldDialogue.index === UNDERWORLD_SEQUENCES[underworldDialogue.key].ids.length - 1 ? "Terminar" : "Continuar" },
        { id: "skip", label: "Omitir" },
      ] }}
      lastChoice="" overlayClassName="underworld-conversation-overlay" lineId={underworldLine.id} sequenceId={underworldDialogue.key}
      onChoose={(choiceId) => advanceUnderworldDialogue(choiceId === "skip")} onClose={() => advanceUnderworldDialogue(true)} />}
    {underworldLine && underworldDialogue.mode === "auto" && <div className="underworld-message underworld-subtitle" role="status" aria-live="polite" data-line-id={underworldLine.id} data-sequence={underworldDialogue.key}>
      <small>{underworldLine.speaker}</small><p>{underworldLine.text}</p>
      <button type="button" className="underworld-subtitle-close" onClick={() => advanceUnderworldDialogue(true)} aria-label="Omitir subtítulo">×</button>
    </div>}
    {underworldMessage && !underworldLine && <div className="underworld-message" role="status"><small>{underworldMessage.speaker || "INFRAMUNDO / ECO"}</small><p>{underworldMessage.text || underworldMessage}</p><button type="button" onClick={() => setUnderworldMessage(null)}>Continuar</button></div>}
    {damageTick > 0 && <div key={damageTick} className="parthenon-damage" aria-hidden="true" />}
    {combatHearts === 0 && !underworldResetOpen && <div className="parthenon-fallen"><section className="parthenon-fallen-card" role="dialog" aria-modal="true" aria-label="Has caído en el Inframundo"><h2>LA FRECUENCIA SE APAGÓ</h2><p>La inscripción y los enemigos derrotados se conservan.</p><div className="parthenon-fallen-actions"><button type="button" onClick={retryCombat}>{underworldProgress.ferryCompleted ? "Reintentar desde la plataforma" : "Reintentar desde el puente"}</button><button type="button" onClick={() => setUnderworldResetOpen(true)}>Reiniciar nivel</button><button type="button" onClick={() => enterScenario("recording-studio")}>Volver al estudio</button></div></section></div>}
    {underworldResetDialog}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}{inventoryToast}
    <footer className="studio-footer"><span>CAPÍTULO 11 / INFRAMUNDO</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}</span><span>{underworldProgress.completed ? "UMBRAL ACTIVADO" : "SEÑAL 666"}</span></footer>
  </div>;

  if(activeScene==="matrix")return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-matrix" data-frequency-vision={matrixProgress.visionActive?"active":"inactive"} role={standalone?"region":"dialog"} aria-modal={standalone?undefined:"true"} aria-label="Puerta 03 La Realidad Fracturada">
    <RecordStoreScene key={"matrix-"+combatRetryKey} scenario="matrix" albums={DISCOGRAPHY_ALBUMS}
      onNearby={setNearby} onExamine={examineMatrix} onViewChange={setFirstPerson} onJumpChange={setJumping}
      interactionLocked={paused||mapOpen||inventoryOpen||Boolean(matrixPanel)||Boolean(matrixCinematic)||combatHearts===0}
      paused={paused||mapOpen||inventoryOpen||Boolean(matrixPanel)||Boolean(matrixCinematic)||combatHearts===0} firstPerson={firstPerson} playerSnapshotRef={matrixPlayerRef}
      lostShipProgress={lostShipProgress} orbApiRef={orbApiRef} onOrbStatus={setOrbStatus} orbStatus={orbStatus}
      matrixProgress={matrixProgress} onMatrixEvent={commitMatrix} onMatrixStatus={setMatrixBossStatus} onMatrixBossScreen={positionMatrixBossHud}
      matrixTransformsRef={matrixTransformsRef} matrixAssetApiRef={matrixAssetApiRef} onCombatDamage={onCombatDamage}/>
    <div className="matrix-frequency-overlay" aria-hidden="true"/>
    <header className="studio-header"><div><span>NEONBOY UNIVERSE / DIMENSIONES PERDIDAS</span><h2>LA REALIDAD FRACTURADA</h2><p>PUERTA 03 · memoria, código y corrupción</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}<button type="button" onClick={()=>setMatrixPanel('journal')}><BookOpen size={17} /> DIARIO</button><button type="button" onClick={openMap}><MapPinned size={17}/> MAPA</button></GameToolbar></header>
    <div className="studio-control-hint">WASD: caminar &nbsp;|&nbsp; Arrastrar: mirar &nbsp;|&nbsp; V: vista &nbsp;|&nbsp; C: visión &nbsp;|&nbsp; E: interactuar &nbsp;|&nbsp; F/Click: Orbe &nbsp;|&nbsp; R: recuperar &nbsp;|&nbsp; M: mapa</div>
    <UniverseMissionCard className="lost-ship-mission" title="PUERTA 03 / REALIDAD FRACTURADA" kind="signal" objective={matrixObjective(matrixProgress)} complete={matrixProgress.archiveRead}
      details={[matrixProgress.bridgeOpen&&"PUENTE · ACTIVO",matrixProgress.memoryOpen&&"MEMORIAS · RESTAURADAS",matrixProgress.blocksOpen&&"TALLER · ABIERTO",matrixProgress.securityOpen&&"SEGURIDAD · AUTORIZADA",matrixProgress.bossDefeated&&"NEON EVIL · DERROTADO"]}/>
    <div className="matrix-vision-control"><button type="button" className={matrixProgress.visionActive?'is-active':''} aria-pressed={matrixProgress.visionActive} disabled={!matrixProgress.visionUnlocked||paused||Boolean(matrixPanel)} onClick={()=>commitMatrix('vision-toggle')}>◈ VISIÓN DE FRECUENCIA <kbd>C</kbd> · {matrixProgress.visionActive?'ACTIVA':'INACTIVA'}</button></div>
    <MatrixBossHud progress={matrixProgress} status={matrixBossStatus} hudRef={matrixBossHudRef}/>
    <div className="parthenon-hearts" role="status" aria-label={"Salud "+combatHearts+" de 3"}>{Array.from({length:3},(_,i)=><span key={i}>{i<combatHearts?'♥':'♡'}</span>)}</div>
    <NeonOrbHud progress={lostShipProgress} status={orbStatus} label="PUERTA 03" locked={paused||mapOpen||inventoryOpen||Boolean(matrixPanel)||Boolean(matrixCinematic)||combatHearts===0} onFire={()=>orbApiRef.current?.fire()} onRecall={()=>orbApiRef.current?.recall()}/>
    {nearby?.kind==='examine'&&!matrixPanel&&<InteractionPrompt className="studio-examine-cue">[E] {nearby.label}</InteractionPrompt>}
    {matrixMessage&&<div className="studio-examine-message" role="status"><small>PUERTA 03 / REGISTRO</small><p>{matrixMessage}</p><button type="button" onClick={()=>setMatrixMessage(null)} aria-label="Cerrar aviso">&times;</button></div>}
    {matrixCinematic&&<div className="matrix-cinematic" role="status"><small>PUERTA 03 / ESPEJO DIGITAL</small>{matrixCinematic==="intro"?<><strong>EL REFLEJO</strong><p>NEONBOY: ¿Quién sos vos?</p><p>NEON EVIL: SOY LO QUE EL SISTEMA CREÓ A PARTIR DE VOS.</p><p>NEONBOY: ¡Bueno, me hizo bastante más grande!</p><p>NEON EVIL: TU EXISTENCIA DEBE SER CORREGIDA.</p></>:<><strong>IDENTIDAD NO ELIMINADA</strong><p>NEON EVIL: ERROR... IDENTIDAD NO ELIMINADA...</p><p>NEONBOY: ¡Y no pienso dejar que me borren!</p></>}</div>}
    {damageTick>0&&<div key={damageTick} className="parthenon-damage" aria-hidden="true"/>}
    {matrixPanel&&<MatrixPanel key={matrixPanel} mode={matrixPanel} progress={matrixProgress} onAction={commitMatrix} onClose={()=>setMatrixPanel(null)} onEnter={enterScenario}/>}
    {combatHearts===0&&<div className="parthenon-fallen"><section className="parthenon-fallen-card" role="dialog" aria-modal="true" aria-label="Has caído"><h2>LA SEÑAL TE ALCANZÓ</h2><p>Los acertijos y registros se conservan.</p><div className="parthenon-fallen-actions"><button type="button" onClick={retryCombat}>Reintentar desde el checkpoint</button><button type="button" onClick={()=>enterScenario('lost-ship')}>Volver a la nave</button>{import.meta.env.DEV&&<button type="button" onClick={restartMatrixForTesting}>Reiniciar Puerta 03 · DEV</button>}</div></section></div>}
    {import.meta.env.DEV&&!mapOpen&&!matrixPanel&&<div className="matrix-dev-controls"><button type="button" className="matrix-dev-restart" onClick={restartMatrixForTesting}>↻ Reiniciar Puerta 03 · DEV</button><details className="matrix-dev-jumps"><summary>Ir a sector / desarrollo</summary>{[['Ciudad',0,20],['Archivo',0,-10],['Taller',0,-30],['Seguridad',0,-55],['Espejo',0,-80]].map(([label,x,z])=><button type="button" key={label} onClick={()=>matrixAssetApiRef.current?.teleport(x,z)}>{label}</button>)}</details></div>}
    {import.meta.env.DEV&&!mapOpen&&!matrixPanel&&<RecordingStudioDevPanel transforms={matrixTransforms} onChange={changeMatrixTransforms} assets={MATRIX_ASSETS} onSave={saveMatrixTransforms} onDefault={defaultMatrixTransform} filename="matrixTransforms.json" ariaLabel="Ajustar modelos de Puerta 03" reachIds={['nex9','sentinel']} numericFields={[{field:"detect",label:"Radio de detección",min:2,max:20,step:.5},{field:"attackPower",label:"Daño por ataque",min:0,max:4,step:1},{field:"patrolRadius",label:"Radio de patrulla",min:.5,max:6,step:.2}]}/>}
    {mapOpen&&<NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios}/>}
    {inventoryPanel}{inventoryToast}
    <footer className="studio-footer"><span>PUERTA 03 / SIMULACIÓN FRACTURADA</span><span>{firstPerson?'PRIMERA PERSONA':'TERCERA PERSONA'}</span><span>{matrixProgress.archiveRead?'EL ARCHIVISTA / BUENOS AIRES':'FREQUENCY 09'}</span></footer>
  </div>;

  if (activeScene === "parthenon") return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-parthenon" role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="El Partenón Maldito, Puerta 02">
    <RecordStoreScene key={"parthenon-" + combatRetryKey} scenario="parthenon" albums={DISCOGRAPHY_ALBUMS}
      onNearby={setNearby} onExamine={examineParthenon} onViewChange={setFirstPerson} onJumpChange={setJumping}
      interactionLocked={paused || mapOpen || inventoryOpen || Boolean(parthenonPanel) || combatHearts === 0}
      paused={paused || mapOpen || inventoryOpen || Boolean(parthenonPanel) || combatHearts === 0}
      firstPerson={firstPerson} playerSnapshotRef={parthenonPlayerRef}
      lostShipProgress={lostShipProgress} parthenonProgress={parthenonProgress} parthenonTransformsRef={parthenonTransformsRef}
      onParthenonEvent={onParthenonEvent} onParthenonOrbHit={onParthenonOrbHit} onParthenonBossStatus={setParthenonBossStatus} parthenonBossApiRef={parthenonBossApiRef} onCombatDamage={onCombatDamage}
      orbApiRef={orbApiRef} onOrbStatus={setOrbStatus} orbStatus={orbStatus} />
    <header className="studio-header"><div><span>NEONBOY UNIVERSE / DIMENSIONES PERDIDAS</span><h2>EL PARTENÓN MALDITO</h2><p>PUERTA 02 · El templo entre épocas</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}{storeInvaded&&<button type="button" onClick={()=>setInvasionPanel("diary")}><BookOpen size={17} /> DIARIO</button>}<button type="button" onClick={openMap}><MapPinned size={17} /> MAPA</button></GameToolbar></header>
    <div className="studio-control-hint">WASD: caminar &nbsp;|&nbsp; Arrastrar: mirar &nbsp;|&nbsp; V: vista &nbsp;|&nbsp; E: examinar &nbsp;|&nbsp; F/Click: Orbe Neon &nbsp;|&nbsp; R: recuperar &nbsp;|&nbsp; M: mapa</div>
    {!parthenonProgress.altarRead && <UniverseMissionCard className="lost-ship-mission" title="PUERTA 02 / EL PARTENÓN MALDITO" kind="signal"
      objective={parthenonObjective(parthenonProgress)} complete={parthenonProgress.altarRead}
      details={[parthenonProgress.hopliteHealth === 0 && "ESTATUA · DERROTADA", parthenonProgress.guardianPuzzleCompleted && "GUARDIANES · ALINEADOS", parthenonProgress.reflectionPuzzleCompleted && "REFLEJOS · RESUELTOS", parthenonProgress.templeSealsCompleted && "SELLOS · ACTIVOS"]} />}
    {parthenonProgress.altarRead && <UniverseMissionCard className="parthenon-boss-mission" title="PUERTA 02 / LA MALDICIÓN DE MEDUSA" kind="signal" objective={medusaQuestObjective(parthenonProgress)} complete={parthenonProgress.frequencyFragment02Analyzed}
      details={[parthenonProgress.cursedHopliteHealth === 0 && "HOPLITA - DERROTADO", parthenonProgress.medusaBossDefeated && "MEDUSA - DERROTADA", parthenonProgress.frequencyFragment02Collected && "FRAGMENTO 02 - OBTENIDO"]} />}
    {["intro", "active", "victory"].includes(parthenonBossStatus.phase) && <div className="parthenon-boss-hud" role="status" aria-label={"Medusa, fase " + parthenonBossStatus.phaseNumber}>
      <strong>MEDUSA <small>FASE {parthenonBossStatus.phaseNumber}/3</small></strong>
      <div className="parthenon-boss-health"><span style={{width: (parthenonBossStatus.health / parthenonBossStatus.maxHealth * 100) + "%"}} /></div>
      <small>{parthenonBossStatus.cycle === "vulnerable" ? (parthenonBossStatus.phaseNumber === 3 && parthenonBossStatus.health === 1 ? "GOLPE FINAL - ORBE DIRECTO O REFLEJADO" : "DEFENSA ABIERTA - LANZÁ EL ORBE") : parthenonBossStatus.cycle === "gaze" ? "MIRADA PETRIFICANTE - BUSCÁ COBERTURA" : parthenonBossStatus.coverWarning ? "LA COLUMNA ROJA NO PROTEGE" : "OBSERVÁ SU PATRÓN DE ATAQUE"}</small>
      <small>PETRIFICACIÓN</small><div className="parthenon-petrify"><span style={{width: (parthenonBossStatus.petrification * 100) + "%"}} /></div>
    </div>}
    {parthenonBossStatus.phase === "intro" && <div className="parthenon-boss-intro" role="status"><strong>LA MIRADA DE MEDUSA</strong>
      {parthenonBossStatus.introAge < 2.2 ? <><p>NEONBOY: ¿Qué es este lugar? Está lleno de estatuas...</p><p>MEDUSA: Otro visitante ha cruzado el umbral.</p></> : parthenonBossStatus.introAge < 4.3 ? <><p>NEONBOY: ¡Uh, no! ¿Vos sos Medusa?</p><p>MEDUSA: Los que contemplan mis ojos permanecen aquí para siempre.</p></> : <p>NEONBOY: Bueno, entonces voy a tratar de no mirarte.</p>}
    </div>}
    <div className="parthenon-hearts" role="status" aria-label={"Salud " + combatHearts + " de 3"}>{Array.from({length:3},(_,i)=><span key={i}>{i<combatHearts?"♥":"♡"}</span>)}</div>
    <NeonOrbHud progress={lostShipProgress} status={orbStatus} label="PUERTA 02" locked={paused || mapOpen || inventoryOpen || Boolean(parthenonPanel) || combatHearts === 0}
      onFire={() => orbApiRef.current?.fire()} onRecall={() => orbApiRef.current?.recall()} />
    {nearby?.kind === "examine" && !parthenonPanel && <InteractionPrompt className="studio-examine-cue">[E] Examinar {nearby.label}</InteractionPrompt>}
    {parthenonMessage && <div className="studio-examine-message" role="status"><small>PUERTA 02 / REGISTRO</small><p>{parthenonMessage}</p><button type="button" onClick={() => setParthenonMessage(null)} aria-label="Cerrar aviso">&times;</button></div>}
    {damageTick > 0 && <div key={damageTick} className="parthenon-damage" aria-hidden="true" />}
    {parthenonPanel && <ParthenonPanel mode={parthenonPanel} progress={parthenonProgress} onClose={() => setParthenonPanel(null)} onReturn={() => enterScenario("lost-ship")} onStartBoss={() => { if (parthenonBossApiRef.current?.start()) setParthenonPanel(null); }} />}
    {combatHearts === 0 && <div className="parthenon-fallen"><section className="parthenon-fallen-card" role="dialog" aria-modal="true" aria-label="Has caido">
      <small>PUERTA 02 / COMBATE</small><h2>DERROTA - LA MALDICIÓN DE MEDUSA</h2><p>Tu inventario y los acertijos resueltos se conservaron.</p>
      <div className="parthenon-fallen-actions"><button type="button" onClick={retryCombat}>Reintentar combate</button><button type="button" onClick={() => { combatHeartsRef.current = 3; setCombatHearts(3); parthenonBossApiRef.current?.reset(); setParthenonMessage("SANTUARIO / Podés volver a iniciar el combate desde el altar."); }}>Volver al santuario</button><button type="button" onClick={() => enterScenario("lost-ship")}>Regresar al punto seguro anterior</button></div>
    </section></div>}
    {import.meta.env.DEV && !mapOpen && !parthenonPanel && <RecordingStudioDevPanel transforms={parthenonTransforms} onChange={changeParthenonTransforms} assets={PARTHENON_ASSETS}
      onSave={saveParthenonTransforms} onDefault={defaultParthenonTransform} filename="parthenonTransforms.json" ariaLabel="Ajustar modelos del Partenón" reachIds={[]} />}
    {import.meta.env.DEV && !mapOpen && !parthenonPanel && <details className="parthenon-dev"><summary>Combate / desarrollo</summary>{[["health",1,7,1],["attackDamage",1,2,1],["speed",.5,3,.1],["detectRange",3,14,.5],["attackRange",1,3,.1],["windup",.3,2,.1],["recovery",.5,4,.1]].map(([field,min,max,step])=><label key={field}>{field}<input type="range" min={min} max={max} step={step} value={devCombatSettings[field]} onChange={e=>{const value=Number(e.target.value);HOPLITE_CONFIG[field]=value;if(field==="health")commitParthenon("dev-health",value);setDevCombatSettings({...devCombatSettings,[field]:value});}}/><span>{devCombatSettings[field]}</span></label>)}</details>}
    {lostShipTransition && <div className="lost-ship-transition" role="status"><div><strong>PUERTA 02</strong><span>EL TEMPLO ANTIGUO RESPONDE</span></div></div>}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}{inventoryToast}
    <footer className="studio-footer"><span>PUERTA 02 / TIEMPO DESCONOCIDO</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}</span><span>ORBE NEON</span></footer>
  </div>;

  if (activeScene === "lost-ship") return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-lost-ship" role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="La Nave Perdida, Puerta 01">
    <RecordStoreScene key={"lost-ship-" + combatRetryKey} scenario="lost-ship" albums={DISCOGRAPHY_ALBUMS} onNearby={setNearby} onExamine={examineLostShip}
      onViewChange={setFirstPerson} onJumpChange={setJumping}
      interactionLocked={paused || mapOpen || inventoryOpen || Boolean(lostShipPanel) || combatHearts === 0}
      paused={paused || mapOpen || inventoryOpen || Boolean(lostShipPanel) || combatHearts === 0} firstPerson={firstPerson} playerSnapshotRef={lostShipPlayerRef}
      lostShipProgress={lostShipProgress} lostShipEffectRef={lostShipEffectRef} orbApiRef={orbApiRef} onOrbHit={onOrbHit} onOrbStatus={setOrbStatus} orbStatus={orbStatus} onCombatDamage={onCombatDamage} lostShipTransformsRef={lostShipTransformsRef} lostShipAssetApiRef={lostShipAssetApiRef} />
    <header className="studio-header"><div><span>NEONBOY UNIVERSE / DIMENSIONES PERDIDAS</span><h2>LA NAVE PERDIDA</h2><p>PUERTA 01 · entre coordenadas</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}<button type="button" onClick={() => setLostShipPanel("journal")}><BookOpen size={17} /> DIARIO</button><button type="button" onClick={openMap}><MapPinned size={17} /> MAPA</button></GameToolbar></header>
    <div className="studio-control-hint">WASD: caminar &nbsp;|&nbsp; Arrastrar: mirar &nbsp;|&nbsp; V: vista &nbsp;|&nbsp; Espacio: saltar &nbsp;|&nbsp; E: examinar &nbsp;|&nbsp; F/Click: orbe &nbsp;|&nbsp; R: recuperar &nbsp;|&nbsp; M: mapa</div>
    <UniverseMissionCard className="lost-ship-mission" title={lostShipProgress.archiveRecovered ? "PUERTA 02 / ORBE NEON" : "PUERTA 01 / LA NAVE PERDIDA"} kind="signal" objective={lostShipObjective(lostShipProgress)} complete={lostShipProgress.orbReceiverActivated}
      details={[lostShipProgress.accessGranted && "ACCESO · CONCEDIDO", lostShipProgress.powerRestored && "REACTOR · ACTIVO", lostShipProgress.navigationRestored && "NAVEGACIÓN · RESTABLECIDA"]} />
    <div className="parthenon-hearts" role="status" aria-label={"Salud " + combatHearts + " de 3"}>{Array.from({length:3},(_,i)=><span key={i}>{i<combatHearts?"♥":"♡"}</span>)}</div>
    <NeonOrbHud progress={lostShipProgress} status={orbStatus} locked={paused || mapOpen || inventoryOpen || Boolean(lostShipPanel) || combatHearts === 0}
      onFire={() => orbApiRef.current?.fire()} onRecall={() => orbApiRef.current?.recall()} />
    {nearby?.kind === "examine" && !lostShipPanel && <InteractionPrompt className="studio-examine-cue">[E] {nearby.id === "traveler" ? "Hablar con el Viajero" : "Examinar " + nearby.label}</InteractionPrompt>}
    {lostShipMessage && <div className="studio-examine-message" role="status"><small>PUERTA 01 / REGISTRO</small><p>{lostShipMessage}</p><button type="button" onClick={() => setLostShipMessage(null)} aria-label="Cerrar aviso">&times;</button></div>}
    {damageTick > 0 && <div key={damageTick} className="parthenon-damage" aria-hidden="true" />}
    {combatHearts === 0 && <div className="parthenon-fallen"><section className="parthenon-fallen-card" role="dialog" aria-modal="true" aria-label="Has caido"><h2>HAS CAIDO</h2><p>Tu progreso se conserva.</p><div className="parthenon-fallen-actions"><button type="button" onClick={retryCombat}>Reintentar desde el checkpoint</button><button type="button" onClick={() => enterScenario("neonboy-rooftop")}>Volver a una zona segura</button></div></section></div>}
    {lostShipPanel && <LostShipPanel mode={lostShipPanel} progress={lostShipProgress} parthenonProgress={parthenonProgress} onFragmentAnalyze={() => { commitParthenon("fragment-analyze"); setLostShipMessage("FRAGMENTO 02 ANALIZADO / La señal apunta hacia PUERTA 03."); }} onAction={commitLostShip} onClose={closeLostShipPanel} onEnter={enterScenario} />}
    {lostShipTransition && <div className="lost-ship-transition" role="status"><div><strong>PUERTA 01</strong><span>ENLACE DIMENSIONAL ESTABLECIDO</span></div></div>}
    {import.meta.env.DEV && !mapOpen && !lostShipPanel && <RecordingStudioDevPanel transforms={lostShipTransforms} onChange={changeLostShipTransforms} assets={LOST_SHIP_ASSETS}
      onSave={saveLostShipTransforms} onDefault={defaultLostShipTransform} filename="lostShipTransforms.json" ariaLabel="Ajustar modelos de la nave" reachIds={["traveler"]} />}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}{inventoryToast}
    <footer className="studio-footer"><span>PUERTA 01 / ∞</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}{jumping ? " · SALTANDO" : ""}</span><span>{lostShipProgress.archiveRecovered ? "PUERTA 02 · DETECTADA" : "FREQUENCY 09"}</span></footer>
  </div>;

  if (activeScene === "rooftop") return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-rooftop" role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="La Azotea 1999">
    <RecordStoreScene scenario="rooftop" albums={DISCOGRAPHY_ALBUMS} onNearby={setNearby} onExamine={examineRooftop}
      onViewChange={setFirstPerson} onJumpChange={setJumping}
      interactionLocked={paused || mapOpen || inventoryOpen || Boolean(rooftopPuzzle) || Boolean(lostShipPanel) || rooftopPhase === "intro" || rooftopPhase === "anomaly"}
      paused={paused || mapOpen} firstPerson={firstPerson} playerSnapshotRef={rooftopPlayerRef}
      rooftopTransformsRef={rooftopTransformsRef} rooftopAssetApiRef={rooftopAssetApiRef}
      rooftopProgress={rooftopProgress} rooftopPhase={rooftopPhase} rooftopPhaseAge={rooftopPhaseAge} />
    <RooftopAtmosphere phase={rooftopPhase} paused={paused || mapOpen} />
    <header className="studio-header"><div><span>NEONBOY UNIVERSE / BUENOS AIRES · 1999</span><h2>LA AZOTEA 1999</h2><p>La transmisión del abismo</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}{storeInvaded&&<button type="button" onClick={()=>setInvasionPanel("diary")}><BookOpen size={17} /> DIARIO</button>}<button type="button" onClick={openMap} aria-keyshortcuts="M"><MapPinned size={17} /> MAPA</button></GameToolbar></header>
    <div className="studio-control-hint">WASD: caminar &nbsp;|&nbsp; Arrastrar: mirar &nbsp;|&nbsp; V: vista &nbsp;|&nbsp; Espacio: saltar &nbsp;|&nbsp; E: examinar &nbsp;|&nbsp; M: mapa</div>
    {nearby?.kind === "examine" && !rooftopPuzzle && rooftopPhase === "idle" && <InteractionPrompt className="studio-examine-cue">[E] {nearby.id === "mainAntenna" ? (lostShipProgress.signalDecoded ? "Activar enlace dimensional" : "Ajustar antena") : nearby.id === "stairDoor" ? "Volver al mapa" : "Examinar " + nearby.label}</InteractionPrompt>}
    <UniverseMissionCard className="rooftop-mission" title="La transmisión del abismo" kind="signal" objective={rooftopObjective(rooftopProgress)} complete={rooftopProgress.missionCompleted}
      details={[rooftopProgress.powerRestored && "ENERGÍA · RESTABLECIDA", rooftopProgress.antennaAligned && "ANTENA · ORIENTADA", rooftopProgress.frequencyDecoded && "FREQUENCY 09 · DECODIFICADA"]} />
    {rooftopMessage && rooftopPhase === "idle" && <div className="studio-examine-message" role="status"><small>NEONBOY / AZOTEA 1999</small><p>{rooftopMessage}</p><button type="button" onClick={() => setRooftopMessage(null)} aria-label="Cerrar aviso">&times;</button></div>}
    {rooftopPhase === "intro" && <div className="rooftop-cinematic" role="status"><span>NEONBOY UNIVERSE · CAPÍTULO 7</span><strong>LA AZOTEA 1999</strong><span>LA TRANSMISIÓN DEL ABISMO</span><p>{rooftopPhaseAge < 2.5 ? "Qué lindo lugar para venir en medio de una tormenta..." : rooftopPhaseAge < 4.8 ? "Espero que Hugo tenga razón con esto de la antena." : "Y espero que no aparezca otro fantasma."}</p></div>}
    {rooftopPhase === "danger" && <div className="rooftop-danger" role="alert">SOBRECARGA · Alejate de la antena y alcanzá el círculo verde · {Math.max(0,Math.ceil(12-rooftopPhaseAge))} s</div>}
    {rooftopPhase === "anomaly" && <div className="rooftop-cinematic" role="status"><span>SEÑAL DESCONOCIDA · PATRÓN 09</span><strong>{rooftopPhaseAge < 3 ? "¿Qué carajo es eso...?" : rooftopPhaseAge < 5 ? "No... no puede ser." : rooftopPhaseAge < 8 ? "¡Es el mismo sonido del recital!" : "Hay algo del otro lado."}</strong><p>La distorsión se abre sobre Buenos Aires. Una silueta alada aparece a lo lejos.</p></div>}
    {rooftopPuzzle && <RooftopPuzzle mode={rooftopPuzzle} progress={rooftopProgress} onAdvance={commitRooftop} onClose={() => setRooftopPuzzle(null)} />}
    {lostShipPanel && <LostShipPanel mode={lostShipPanel} progress={lostShipProgress} onAction={commitLostShip} onClose={() => setLostShipPanel(null)} onEnter={enterScenario} />}
    {import.meta.env.DEV && !mapOpen && !rooftopPuzzle && <RecordingStudioDevPanel transforms={rooftopTransforms} onChange={changeRooftopTransforms} assets={ROOFTOP_ASSETS}
      onSave={saveRooftopTransforms} onDefault={defaultRooftopTransform} filename="rooftopTransforms.json" ariaLabel="Ajustar modelos de la azotea" reachIds={ROOFTOP_ASSETS.map(e => e.id)} />}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}{inventoryToast}
    <footer className="studio-footer"><span>BUENOS AIRES · 1999</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}{jumping ? " · SALTANDO" : ""}</span><span>FREQUENCY 09</span></footer>
  </div>;

  if (activeScene === "arcade") return <div ref={storeRef} className="neon-record-store neon-recording-studio neon-arcade" tabIndex={-1} role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Arcade 1999">
    <RecordStoreScene scenario="arcade" albums={DISCOGRAPHY_ALBUMS} onNearby={setNearby} onExamine={examineArcade}
      onArcadeEvent={onArcadePulse} arcadeAltered={clubQuest.anomalySeen}
      onViewChange={setFirstPerson} onJumpChange={setJumping}
      interactionLocked={paused || mapOpen || inventoryOpen || Boolean(conversation) || gameOpen || frequencyPhase !== "idle"}
      frequencyPhase={frequencyPhase} activeNpc={conversation?.npc || null} paused={paused || gameOpen} firstPerson={firstPerson}
      playerSnapshotRef={arcadePlayerRef} arcadeTransformsRef={arcadeTransformsRef} arcadeAssetApiRef={arcadeAssetApiRef} />
    <header className="studio-header">
      <div><span>NEONBOY UNIVERSE / BUENOS AIRES · 1999</span><h2>ARCADE 1999</h2><p>Hay algo extraño en las máquinas...</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}{storeInvaded&&<button type="button" onClick={()=>setInvasionPanel("diary")}><BookOpen size={17} /> DIARIO</button>}<button type="button" onClick={openMap} aria-keyshortcuts="M"><MapPinned size={17} /> MAPA</button></GameToolbar>
    </header>
    <div className="studio-control-hint">WASD: caminar &nbsp;|&nbsp; Arrastrar: mirar &nbsp;|&nbsp; V: vista &nbsp;|&nbsp; Espacio: saltar &nbsp;|&nbsp; E: examinar &nbsp;|&nbsp; M: mapa &nbsp;|&nbsp; I: inventario</div>
    {nearby?.kind === "examine" && !mapOpen && !inventoryOpen && !conversation && !gameOpen && frequencyPhase === "idle" &&
      <InteractionPrompt className="studio-examine-cue">{ARCADE_NPCS.some((entry) => entry.id === nearby.id) ? "[E] HABLAR CON " + nearby.label.toUpperCase() : ARCADE_GAME_CABINETS[nearby.id] ? "[E] JUGAR " + nearby.label.toUpperCase() : nearby.id === "frequency09Cabinet" ? "[E] INTERACTUAR CON FREQUENCY 09" : nearby.id === "exit" ? "[E] Volver al mapa" : "[E] Examinar " + nearby.label}</InteractionPrompt>}
    {arcadeProgress.recordStoreFutureVisionSeen
      ? <UniverseMissionCard className="frequency-objective" title="El futuro que no existe"
          description="FREQUENCY 09 mostró la tienda destruida." objective={storeInvestigationObjective(arcadeProgress)} />
      : clubQuest.anomalySeen && <ClubShowHud quest={clubQuest} masterTape={masterTape} scene="arcade" rikyProgress={rikyProgress} />}
    {inventoryToast}
    {frequencyPhase === "intake" && <div className={"frequency-intake" + (paused ? " is-paused" : "")} role="status">
      <div className="frequency-intake-reticle" aria-hidden="true"><i /><i /></div>
      <div className="frequency-intake-title"><small>TRANSMISIÓN INTERRUMPIDA</small>
        <strong>FREQUENCY <em>09</em></strong><span>CONECTANDO CON EL OTRO LADO</span>
        <i className="frequency-intake-progress" aria-hidden="true" /></div>
      <span className="frequency-intake-code" aria-hidden="true">F/09 · NO SIGNAL · 00:09:09</span>
    </div>}
    {arcadeMessage && <div className="studio-examine-message" role="status" aria-live="polite">
      <small>NEONBOY EXAMINA / {arcadeMessage.label}</small><p>{arcadeMessage.text}</p>
      {import.meta.env.DEV && arcadeMessage.id === "frequency09Cabinet" &&
        arcadeProgress.frequency09EventSeen && clubQuest.anomalySeen &&
        <button type="button" className="frequency-replay-button" onClick={() => startFrequency09(true)}>
          Repetir secuencia (prueba)
        </button>}
      <button type="button" onClick={() => setArcadeMessage(null)} aria-label="Cerrar examen">&times;</button>
    </div>}
    {conversationNpc && ARCADE_NPCS.some((entry) => entry.id === conversationNpc.id) && conversationNode &&
      <RecordStoreConversation npc={conversationNpc} node={conversationNode} lastChoice={conversation.lastChoice}
        onChoose={chooseConversationOption} onClose={closeConversation} />}
    {arcadeGameId === "orbit" && <ArcadeOrbitDuel progress={arcadeProgress} onFinish={finishArcadeOrbit} onClose={closeArcadeGame} paused={paused} />}
    {arcadeGameId && arcadeGameId !== "orbit" && <ArcadeMiniGame id={arcadeGameId} progress={arcadeProgress} onFinish={finishNewArcadeGame} onClose={closeArcadeGame} paused={paused} />}
    {import.meta.env.DEV && !mapOpen && !inventoryOpen && !conversation && !gameOpen &&
      <RecordingStudioDevPanel transforms={arcadeTransforms} onChange={changeArcadeTransforms}
        assets={ARCADE_ASSETS} onSave={saveArcadeTransforms} onDefault={defaultArcadeTransform}
        filename="arcadeTransforms.json" ariaLabel="Ajustar modelos del Arcade" reachIds={ARCADE_ASSETS.map((entry) => entry.id)} />}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}
    <footer className="studio-footer"><span>ARCADE 1999 · BUENOS AIRES</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}{jumping ? " · SALTANDO" : ""}</span><span>{clubQuest.anomalySeen ? "SEÑAL ALTERADA" : "MODO NORMAL"}</span></footer>
  </div>;

  if (activeScene === "studio") return <div ref={storeRef} className="neon-record-store neon-recording-studio" role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Neon Recording Studio 1999">
    <RecordStoreScene scenario="studio" albums={DISCOGRAPHY_ALBUMS} onNearby={setNearby} onExamine={examineStudio} onHugoInteract={openStudioConversation}
      onViewChange={setFirstPerson} onJumpChange={setJumping} interactionLocked={paused || mapOpen || inventoryOpen || Boolean(conversation) || Boolean(studioWorkbench) || Boolean(lostShipPanel) || studioAnalyzerOpen || studioAnomalyPhase === "active" || Boolean(studioMessage) || Boolean(chapter10Sequence)} firstPerson={firstPerson}
      playerSnapshotRef={studioPlayerRef} studioTransformsRef={studioTransformsRef} studioAssetApiRef={studioAssetApiRef}
      studioAnomalyRef={studioAnomalyRef} studioChapterSeen={studioProgress.studioAnomalySeen} paused={paused} />
    <header className="studio-header">
      <div><span>NEONBOY UNIVERSE / EST. 1999</span><h2>NEON RECORDING STUDIO</h2><p>Sala de control · Cabina de grabación</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}{storeInvaded&&<button type="button" onClick={()=>setInvasionPanel("diary")}><BookOpen size={17} /> DIARIO</button>}<button type="button" onClick={openMap} aria-keyshortcuts="M"><MapPinned size={17} /> MAPA</button></GameToolbar>
    </header>
    <div className="studio-control-hint">WASD: caminar &nbsp;|&nbsp; Arrastrar: mirar &nbsp;|&nbsp; Espacio: saltar &nbsp;|&nbsp; E: examinar / hablar &nbsp;|&nbsp; M: mapa &nbsp;|&nbsp; I: inventario</div>
    {nearby?.kind === "hugo" && !conversation && !mapOpen && !studioWorkbench &&
      <span className="studio-talk-accessible" role="status">Hugo Mendez cerca. Presioná E para hablar.</span>}
    {nearby?.kind === "examine" && <InteractionPrompt className="studio-examine-cue">[E] Examinar {nearby.label}</InteractionPrompt>}
    <div className="studio-mission-stack" aria-label="Misiones del estudio">
      <div className="studio-mission-stack__bar"><span>MISIONES / ESTUDIO</span><button type="button" disabled={!studioExpandedMission} onClick={()=>setStudioExpandedMission(null)}>Contraer todo</button></div>
      {rooftopProgress.missionCompleted && <UniverseMissionCard title={lostShipProgress.archiveRecovered ? "PUERTA 02 / ORBE NEON" : "PUERTA 01 / LA NAVE PERDIDA"} kind="signal" objective={lostShipObjective(lostShipProgress)} complete={lostShipProgress.orbReceiverActivated}
        expanded={studioExpandedMission==="door"} onToggle={()=>setStudioExpandedMission(value=>value==="door"?null:"door")} />}
      {chapter10Progress.coreAnalyzed && <UniverseMissionCard title="Capítulo 10 / La frecuencia del Abismo" kind="signal" objective={chapter10Objective(chapter10Progress)} complete={chapter10Progress.chapterCompleted}
        expanded={studioExpandedMission==="abyss"} onToggle={()=>setStudioExpandedMission(value=>value==="abyss"?null:"abyss")} />}
      {studioChapterObjective && <UniverseMissionCard title="La grabación imposible" kind="signal" objective={studioChapterObjective}
        complete={false} details={[studioProgress.reversedSignalDecoded && "PATRÓN 0-9-0-9", studioProgress.studioAnomalySeen && "Señal externa"]}
        expanded={studioExpandedMission==="recording"} onToggle={()=>setStudioExpandedMission(value=>value==="recording"?null:"recording")} />}
      <UniverseMissionCard title="Detrás de la mezcla" kind="sound" objective={studioMissionStep} complete={studioProgress.missionComplete}
        expanded={studioExpandedMission==="mix"} onToggle={()=>setStudioExpandedMission(value=>value==="mix"?null:"mix")}
        footer={<button type="button" className="studio-mission-archive" onClick={()=>setStudioWorkbench("archive")}>Abrir archivo ({Number(studioProgress.wakeUpInfo)+Number(studioProgress.jesusIsKingInfo)+Number(studioProgress.newBornInfo)+Number(studioProgress.missionComplete)})</button>} />
      <MasterTapeHud progress={masterTape} scene="studio" expanded={studioExpandedMission==="tape"} onToggle={()=>setStudioExpandedMission(value=>value==="tape"?null:"tape")} />
      <ClubShowHud quest={clubQuest} masterTape={masterTape} scene="studio" expanded={studioExpandedMission==="club"} onToggle={()=>setStudioExpandedMission(value=>value==="club"?null:"club")} />
    </div>
    {clubNoticePanel}
    {inventoryToast}
    {studioMessage && <div className="studio-examine-message" role="status" aria-live="polite"><small>NEONBOY EXAMINA / {STUDIO_EXAMINE.find((entry) => entry.id === studioMessage.id)?.label}</small><p>{studioMessage.text}</p><button type="button" onClick={() => setStudioMessage(null)} aria-label="Cerrar examen">&times;</button></div>}
    {conversationNpc?.id === "hugo" && conversationNode && <RecordStoreConversation npc={conversationNpc} node={conversationNode} lastChoice={conversation.lastChoice}
      onChoose={chooseConversationOption} onClose={closeConversation} />}
    {studioWorkbench && <StudioWorkbench key={studioWorkbench + ":" + studioAlbumId} mode={studioWorkbench} albumId={studioAlbumId} progress={studioProgress} masterTape={masterTape}
      onClose={() => setStudioWorkbench(null)} onExplore={exploreStudioEquipment} paused={paused}
      signalAvailable={arcadeProgress.recordStoreGhostSeen && studioProgress.impossibleRecordingStarted}
      onAnalyzeSignal={() => { advanceStudioChapter("computer"); setStudioWorkbench(null); setStudioAnalyzerOpen(true); }}
      chapter10Progress={chapter10Progress} chapter10Ready={chapter10FragmentsReady(lostShipProgress,parthenonProgress,matrixProgress)} chapter10Error={chapter10PuzzleError} onChapter10Channel={selectChapter10Channel}
      signalContextText={studioProgress.studioAnomalySeen ? "El patrón 09 sigue apareciendo, aunque la grabación haya terminado." : null} />}
    {lostShipPanel && <LostShipPanel mode={lostShipPanel} progress={lostShipProgress} onAction={commitLostShip} onClose={() => setLostShipPanel(null)} onEnter={enterScenario} />}
    {studioAnalyzerOpen && <StudioSignalAnalyzer progress={studioProgress} paused={paused} onMilestone={advanceStudioChapter}
      onBack={() => { setStudioAnalyzerOpen(false); setStudioWorkbench("computer"); }} />}
    {studioAnomalyPhase === "active" && <div className="studio-anomaly-overlay" role="status" aria-live="polite">
      <div className="studio-anomaly-overlay__panel"><small>NEON RECORDING STUDIO / SEÑAL 09</small>
        <div className="studio-anomaly-overlay__wave" aria-hidden="true"><span>F09_SIGNAL.WAV / PAUSADO</span><i /></div>
        <strong>{studioAnomalyStep < 2 ? "La señal no se detiene..." : studioAnomalyStep < 4 ? "La consola recibe algo sin entrada." : "El estudio vuelve a quedar en silencio."}</strong>
        <p>{["NEONBOY: ¡Hugo! ¡Apagá eso!", "HUGO: ¡Está apagado!", "NEONBOY: ¿Entonces de dónde viene?", "HUGO: No tengo la menor idea..."][Math.min(3, studioAnomalyStep)]}</p>
      </div></div>}
    {chapter10Sequence && <Chapter10Sequence scene={chapter10Sequence} onFinish={finishChapter10Sequence} />}
    {import.meta.env.DEV && !mapOpen && !conversation && !studioWorkbench && <RecordingStudioDevPanel transforms={studioTransforms} onChange={changeStudioTransforms} />}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}
    <footer className="studio-footer"><span>CONTROL ROOM · 1999</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}{jumping ? " · SALTANDO" : ""}</span><span>NEONBOY RECORDING</span></footer>
  </div>;

  if (activeScene === "club") return <div ref={storeRef} className={"neon-record-store neon-recording-studio neon-rock-club" + (concertEditor.open ? " concert-editing" : "")} role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Club de Rock 1999">
    <RecordStoreScene scenario="rock-club" albums={DISCOGRAPHY_ALBUMS} onNearby={setNearby} onExamine={examineClub}
      onNpcInteract={openClubConversation} activeNpc={conversation?.npc || null}
      onViewChange={setFirstPerson} onJumpChange={setJumping} interactionLocked={paused || mapOpen || inventoryOpen || Boolean(conversation) || concertPhase !== "idle"}
      onConcertStart={startConcert} concertReady={clubQuest.clubShowReady} concertActive={["live", "outro", "anomaly"].includes(concertPhase)} concertEffectRef={concertEffectRef}
      concertTransformsRef={concertTransformsRef} concertMotionRef={concertMotionRef} concertPoseRef={concertPoseRef}
      motionPlaybackOffsetsRef={motionPlaybackOffsetsRef}
      motionRecordingId={motionRecording?.id} concertCameraMode={concertCameraMode} concertEditor={concertEditor}
      onPoseGizmoChange={changeConcertPoseVector}
      paused={paused} firstPerson={firstPerson} playerSnapshotRef={clubPlayerRef} clubTransformsRef={clubTransformsRef} clubAssetApiRef={clubAssetApiRef} />
    <header className="studio-header">
      <div><span>NEONBOY UNIVERSE / EN VIVO DESDE 1999</span><h2>CLUB DE ROCK 1999</h2><p>Una noche para tocar fuerte.</p></div>
      <GameToolbar className="studio-header-actions" onPause={onPause}>{inventoryButton}{storeInvaded&&<button type="button" onClick={()=>setInvasionPanel("diary")}><BookOpen size={17} /> DIARIO</button>}<button type="button" onClick={openMap} aria-keyshortcuts="M"><MapPinned size={17} /> MAPA</button></GameToolbar>
    </header>
    <div className="studio-control-hint">WASD: caminar &nbsp;|&nbsp; Arrastrar: mirar &nbsp;|&nbsp; V: vista &nbsp;|&nbsp; Espacio: saltar &nbsp;|&nbsp; E: examinar / hablar &nbsp;|&nbsp; M: mapa &nbsp;|&nbsp; I: inventario</div>
    {nearby?.kind === "club-friends" && concertPhase === "idle" && !conversation && !mapOpen &&
      <InteractionPrompt className="studio-examine-cue">[E] HABLAR CON LOS AMIGOS</InteractionPrompt>}
    {nearby?.kind === "club-npc" && concertPhase === "idle" && !conversation && !mapOpen &&
      <InteractionPrompt className="studio-examine-cue">[E] HABLAR CON {ROCK_CLUB_NPCS.find((entry) => entry.id === nearby.id)?.name.toUpperCase()}</InteractionPrompt>}
    {nearby?.kind === "examine" && concertPhase === "idle" && !mapOpen && !conversation &&
      <InteractionPrompt className="studio-examine-cue" onClick={(nearby.id === "stage" || nearby.id === "microphone") && clubQuest.clubShowReady ? startConcert : undefined}>
        {(nearby.id === "stage" || nearby.id === "microphone") && clubQuest.clubShowReady ? "Iniciar recital" : `Examinar ${nearby.label}`}
      </InteractionPrompt>}
    {concertPhase === "idle" && <ClubShowHud quest={clubQuest} masterTape={masterTape} scene="club" rikyProgress={rikyProgress} />}
    {concertPhase === "intro" && <div className="club-concert-intro" role="status"><small>CHARLY PRESENTA</small><strong>¡Con ustedes, 9th Revelation!</strong></div>}
    {(concertPhase === "waiting-audio" || concertPhase === "live") && <aside className="club-concert-panel" aria-label="Recital Burn Lies">
      <span className="club-concert-kicker">9TH REVELATION / CLUB DE ROCK 1999</span>
      <strong>BURN LIES</strong>
      <em className={concertPhase === "live" ? "is-live" : ""}>{concertPhase === "live" ? "EN VIVO" : "SINTONIZANDO"}</em>
      <RockClubConcertAudio key={concertRun} paused={paused || (concertEditor.open && concertEditor.frozen)}
        onPlaying={() => { if (concertPhase === "waiting-audio") setConcertPhase("live"); }}
        onEnded={beginConcertEnding} onError={() => setConcertError(true)} />
      <label className="club-concert-camera-label">Cámara del recital
        <select aria-label="Cámara del recital" value={concertCameraMode} onChange={(event) => setConcertCameraMode(event.target.value)}>
          <option value="auto">Planos automáticos</option>{CONCERT_SHOTS.map((shot) => <option key={shot.id} value={shot.id}>{shot.label}</option>)}
        </select>
      </label>
      {concertError && <small>Si el video no arranca, usá Play o abrilo en YouTube.</small>}
      <button type="button" className="club-concert-finish" onClick={beginConcertEnding}>Finalizar show y continuar historia</button>
      <button type="button" className="club-concert-cancel" onClick={stopConcert}>[R] Cancelar recital</button>
    </aside>}
    {concertPhase === "outro" && <div className="club-concert-finale" role="status"><small>9TH REVELATION</small><strong>Fin del show</strong></div>}
    {concertPhase === "anomaly" && <div className="club-anomaly-overlay" role="status" aria-label="Interferencia desconocida"><span className="club-anomaly-symbol" aria-hidden="true">{"◇"}</span><strong>{"SEÑAL DESCONOCIDA"}</strong></div>}
    {(clubNotice || clubMessage) && <div className="club-feedback-stack">
      {clubNoticePanel}
      {clubMessage && <div className="studio-examine-message" role="status" aria-live="polite">
        <small>NEONBOY EXAMINA / {clubMessage.label}</small><p>{clubMessage.text}</p>
        <button type="button" onClick={() => setClubMessage(null)} aria-label="Cerrar examen">&times;</button>
      </div>}
    </div>}
    {inventoryToast}
    {conversationNpc && ROCK_CLUB_DIALOGUE_NPCS.some((entry) => entry.id === conversationNpc.id) && conversationNode &&
      <RecordStoreConversation npc={conversationNpc} node={conversationNode} lastChoice={conversation.lastChoice}
        onChoose={chooseConversationOption} onClose={closeConversation} />}
    {import.meta.env.DEV && !mapOpen && !conversation && concertPhase === "idle" &&
      <RecordingStudioDevPanel transforms={clubTransforms} onChange={changeClubTransforms}
        assets={CLUB_DEV_ASSETS} onSave={saveRockClubActorTransforms} onDefault={defaultRockClubActorTransform}
        filename="rockClubActorTransforms.json" ariaLabel="Ajustar modelos del club" reachIds={ROCK_CLUB_NPCS.map((entry) => entry.id)} />}
    {import.meta.env.DEV && !mapOpen && !conversation && concertPhase === "live" &&
      <RockClubConcertEditor transforms={concertTransforms} onChange={changeConcertTransforms} view={concertEditor} onViewChange={setConcertEditor}
        pose={concertPose} onPoseChange={changeConcertPose} onPoseReset={resetConcertPose}
        availablePoseBones={clubAssetApiRef.current?.getPoseBones?.(concertEditor.poseActor || concertEditor.selected) || []}
        motion={concertMotion} recording={motionRecording} cursor={motionCursor} onStartRecording={startMotionRecording}
        onStopRecording={stopMotionRecording} onCaptureFrame={captureMotionFrame} onDurationChange={changeMotionDuration}
        onTogglePlayback={toggleMotionPlayback} onLoadFrame={loadMotionFrame} onDeleteFrame={deleteMotionFrame} />}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}
    <footer className="studio-footer"><span>CLUB DE ROCK · 1999</span><span>{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}{jumping ? " · SALTANDO" : ""}</span><span>NEONBOY EN VIVO</span></footer>
  </div>;

  const invasionClueIndex=storeInvaded&&nearby?.id?.startsWith("invasion-clue-")?Number(nearby.id.slice(-1)):-1;
  const nearbyLabel=nearby?.kind === "coins" ? "E · Tomar monedas de la mesa" : nearby?.kind === "npc" ? (nearby.id === "jason" ? "E · Insistir con Belfegor" : "E · Hablar con " + (STORE_NPCS.find((entry) => entry.id === nearby.id)?.name || "personaje")) : nearby?.kind === "examine" ? "E · Examinar " + nearby.label : "E · Abrir la rockola";
  return <div ref={storeRef} className={"neon-record-store" + (storeAltered ? " is-altered" : "") + (storeInvaded ? " is-invaded" : "") + (listenerMinimized ? " listener-minimized" : " listener-open")} role={standalone ? "region" : "dialog"} aria-modal={standalone ? undefined : "true"} aria-label="Tienda de discos Neonboy">
    <RecordStoreScene key={"store-"+(storeInvaded?combatRetryKey:0)} albums={DISCOGRAPHY_ALBUMS} playerSnapshotRef={storePlayerRef} onSelect={listenToAlbumFromScene} onNearby={setNearby}
      onOpenJukebox={openJukebox} onTakeCoins={takeCoins} onNpcInteract={openConversation} credits={credits} activeNpc={conversation?.npc || null} roxyPlaying={roxyPlaying} dancingSkeleton={dancingSkeleton} onViewChange={setFirstPerson}
      onJumpChange={setJumping} onSceneReady={({ ghostLoaded }) => { setStoreGhostLoaded(ghostLoaded); setStoreSceneReady(true); }}
      onExamine={examineStore} storeAltered={storeAltered} storeClueUnlocked={arcadeProgress.recordStoreJukeboxAnomalySeen}
      storeGhostPending={!arcadeProgress.recordStoreGhostSeen}
      storeEventRef={storeEventRef} storeInvaded={storeInvaded} storeInvasionProgress={storeInvasionProgress} storeInvasionCrateHeld={invasionCrateHeld}
      onStoreInvasionEvent={commitInvasion} onStoreInvasionCrateToggle={setInvasionCrateHeld}
      lostShipProgress={lostShipProgress} orbApiRef={orbApiRef} onOrbStatus={setOrbStatus} orbStatus={orbStatus} onCombatDamage={onCombatDamage}
      interactionLocked={paused || jukeboxOpen || Boolean(conversation) || archiveOpen || sessionsOpen || mapOpen || inventoryOpen || Boolean(storeEvent) || Boolean(storeMessage) || Boolean(invasionPanel) || (storeInvaded && combatHearts===0)} projectionPaused={jukeboxOpen} paused={paused || (storeInvaded && (mapOpen || inventoryOpen || Boolean(invasionPanel) || Boolean(conversation) || jukeboxOpen || Boolean(storeEvent) || combatHearts===0))} firstPerson={firstPerson}
      outsideVideo={outsideVideo} playbackApiRef={scenePlayerRef} />
    {nearbyAlbum ? <div className="record-store-album-cue" role="status" aria-live="polite">
      <span className="record-store-album-cue-kicker">DISCO EN EXHIBICIÓN</span>
      <strong>{nearbyAlbum.name}</strong>
      <span className="record-store-album-cue-action">Presioná <kbd>E</kbd> {nearbyAlbum.tracks.length ? "para escuchar" : "para ver el disco"}</span>
    </div> : nearby && (storeInvaded&&nearby.kind==="examine"
      ? <InteractionPrompt className="record-store-nearby" aria-keyshortcuts="E" disabled={paused||jukeboxOpen||Boolean(conversation)||mapOpen||inventoryOpen||Boolean(invasionPanel)||Boolean(storeEvent)||combatHearts===0} onClick={()=>examineStore(nearby.id)}>{invasionClueIndex>=0&&storeInvasionProgress.jukeboxClues[invasionClueIndex]?"✓ Pista "+(invasionClueIndex+1)+" registrada · Volver a leer":nearbyLabel}</InteractionPrompt>
      : <InteractionPrompt className="record-store-nearby">{nearbyLabel}</InteractionPrompt>)}
    {encounterMessage && <div className="record-store-encounter-message" role="status" aria-live="polite">{encounterMessage}</div>}
    {storeEvent && <div className={"record-store-story-event record-store-story-event--" + storeEvent} role="status" aria-live="polite">
      <small>{storeEvent === "invasion" ? "CAPÍTULO 9 / LA INVASIÓN" : storeEvent === "intro" ? "CAPÍTULO 5" : storeEvent === "jukebox" ? "INTERFERENCIA / 09" : "UNA PRESENCIA EN LA TIENDA"}</small>
      <strong>{storeEvent === "invasion" ? "LA SEÑAL DEL ARCHIVISTA" : storeEvent === "intro" ? "EL REGRESO" : storeEvent === "jukebox" ? "LA PUERTA ESTÁ ABIERTA" : "¿QUIÉN ESTÁ AHÍ?"}</strong>
      <p>{storeEvent === "invasion" ? ["¡No puede ser! ¡La tienda de Tito!", "Esto se parece demasiado a lo que vi dentro de FREQUENCY 09.", "El Archivista llegó hasta Buenos Aires..."][storeEventLine] : storeEvent === "intro" ? ["Pará... esto no estaba así.", "Es la misma tienda que vi dentro de esa máquina.", "Pero todavía no está destruida..."][storeEventLine] :
        storeEvent === "jukebox" ? "La rockola se encendió sola. Algo responde desde FREQUENCY 09." :
          ["¿Quién está ahí?", "Eso no era una sombra...", "Había algo ahí. Y no parecía de este mundo."][storeEventLine]}</p>
      {storeEvent === "intro" && <span>Algo cruzó al otro lado.</span>}
      {storeEvent === "invasion" && <span>Los discos caídos vibran. Una sombra cruza el fondo.</span>}
    </div>}
    {storeMessage && <div className="record-store-investigation-note" role="status" aria-live="polite">
      <small>NEONBOY INVESTIGA</small><strong>{storeMessage.title}</strong>
      {storeMessage.lines.map((line) => <p key={line}>{line}</p>)}
      <button type="button" onClick={() => setStoreMessage(null)}>Continuar</button>
    </div>}
    <div className="record-store-status-stack">
      <div className="record-store-view-status" role="status">{firstPerson ? "PRIMERA PERSONA" : "TERCERA PERSONA"}{jumping ? " · SALTANDO" : ""}</div>
      {storeInvaded ? <UniverseMissionCard className="store-invasion-mission" title={chapter10Progress.coreAnalyzed ? "Capítulo 10 / La frecuencia del Abismo" : "La señal del Archivista"} kind="signal" description={storeInvasionProgress.coreNeutralized ? "Señal local desactivada / Corrupción global activa" : "Buenos Aires 1999 / Tienda invadida"} objective={chapter10Progress.coreAnalyzed ? chapter10Objective(chapter10Progress) : storeInvasionObjective(storeInvasionProgress)} details={[`Focos ${[storeInvasionProgress.jukeboxOff,storeInvasionProgress.archiveOff,storeInvasionProgress.transmissionOff].filter(Boolean).length}/3`,storeInvasionProgress.ghostDefeated&&"Aparición disipada",storeInvasionProgress.transmissionOff&&!storeInvasionProgress.bossDefeated&&"Escudos "+storeInvasionProgress.generators.filter(Boolean).length+"/2",storeInvasionProgress.generators.every(Boolean)&&!storeInvasionProgress.bossDefeated&&"Entidad "+storeInvasionProgress.bossHealth+"/5",storeInvasionProgress.bossDefeated&&"Entidad derrotada"]}/>
        : arcadeProgress.recordStoreFutureVisionSeen
        ? <UniverseMissionCard className="frequency-objective" title="El futuro que no existe"
          description="La visión mostró un futuro que todavía no ocurrió." objective={storeInvestigationObjective(arcadeProgress)} />
        : <ClubShowHud quest={clubQuest} masterTape={masterTape} scene="store" />}
      {!storeInvaded&&<MasterTapeHud progress={masterTape} scene="store" />}
      {storyProgress.duelCompleted && !storyProgress.archiveUnlocked && !conversation && <div className="record-store-quest-badge">✓ DUELO GANADO · Volvé con Tito</div>}
      {storyProgress.archiveUnlocked && !conversation && !archiveOpen && !jukeboxOpen && <button type="button" className="record-store-archive-trigger" onClick={() => setArchiveOpen(true)}>ARCHIVO PROHIBIDO</button>}
    </div>
    {storeInvaded&&<>
      <div className="store-invasion-vision"><button type="button" className={storeInvasionProgress.visionActive?"is-active":""} aria-pressed={storeInvasionProgress.visionActive} disabled={paused||Boolean(invasionPanel)||combatHearts===0} onClick={()=>commitInvasion("vision-toggle")}>VISI&Oacute;N DE FRECUENCIA <kbd>C</kbd> / {storeInvasionProgress.visionActive?"ACTIVA":"INACTIVA"}</button></div>
      <div className="store-invasion-hearts" role="status" aria-label={"Salud "+combatHearts+" de 3"}>{Array.from({length:3},(_,i)=><span key={i}>{i<combatHearts?"♥":"♡"}</span>)}</div>
      <NeonOrbHud progress={lostShipProgress} status={orbStatus} label="BUENOS AIRES" locked={paused||mapOpen||inventoryOpen||Boolean(conversation)||jukeboxOpen||Boolean(invasionPanel)||Boolean(storeEvent)||combatHearts===0} onFire={()=>orbApiRef.current?.fire()} onRecall={()=>orbApiRef.current?.recall()}/>
      {invasionCrateHeld&&<div className="store-invasion-crate-cue">CAJA SUJETA / W-S mover / E soltar</div>}
      {invasionNotice&&<div className="store-invasion-notice" role="status" aria-live="polite">{invasionNotice}</div>}
      {damageTick>0&&<div key={damageTick} className="parthenon-damage" aria-hidden="true"/>}
      {combatHearts===0&&<div className="parthenon-fallen"><section className="parthenon-fallen-card" role="dialog" aria-modal="true" aria-label="Has caido"><h2>LA SEÑAL TE ALCANZÓ</h2><p>Los focos y las pistas ya resueltos se conservan.</p><button type="button" onClick={retryCombat}>Reintentar desde el checkpoint</button></section></div>}
      {invasionPanel&&<StoreInvasionPanel mode={invasionPanel} progress={storeInvasionProgress} chapter10Progress={chapter10Progress} onAction={commitInvasion} onReplay={replayInvasionBoss} onClose={()=>setInvasionPanel(null)}/>}
      {chapter10Sequence && <Chapter10Sequence scene={chapter10Sequence} onFinish={finishChapter10Sequence} />}
    </>}
    {clubNoticePanel}
    {inventoryToast}

    <header className="record-store-header">
      <div className="record-store-brand"><span>NEONBOY MUSIC · DESDE HALLOWEEN</span><h2>LA TIENDA DE LOS DISCOS</h2><p>Entrá y recorré la discografía como en una disquería de los 90.</p>
    <div className="record-store-controls-hint">{storeInvaded ? "WASD: caminar | V: vista | C: visión | E: interactuar | F/Clic: Orbe Neon | R: recuperar | I: inventario" : firstPerson ? "WASD: caminar | Clic en escena: mirar con mouse | V: vista | Espacio: saltar | E: interactuar | I: inventario" : "WASD: caminar | Arrastrar: mirar | V: vista | Espacio: saltar | E: interactuar | I: inventario"}</div>
      </div>
    <GameToolbar className="record-store-arcade-hud" onPause={onPause}><span><Coins size={16} /> {credits}/10 monedas</span><button type="button" onClick={openJukebox}><Film size={17} /> Abrir rockola</button>{inventoryButton}{storeInvaded&&<button type="button" onClick={()=>setInvasionPanel("diary")}><BookOpen size={17} /> DIARIO</button>}<button type="button" onClick={openMap} aria-keyshortcuts="M"><MapPinned size={17} /> MAPA</button>{masterTape.phase === "complete" && <button type="button" className="neon-sessions-trigger" onClick={() => setSessionsOpen(true)}>NEON SESSIONS</button>}</GameToolbar>
      {onClose && !standalone && <button ref={closeRef} type="button" onClick={onClose}><ArrowLeft size={17} /> Volver al menú</button>}
    </header>

    <div className="record-store-content">
      <aside className={"record-store-listener" + (listenerMinimized ? " is-minimized" : "") + (sidebarTab === "discs" ? " is-catalog-tab" : "")} aria-label="Puesto de escucha"
        onPointerEnter={(event) => { if (event.pointerType === "mouse" && !listenerPinned) setListenerMinimized(false); }}
        onPointerLeave={(event) => { if (event.pointerType === "mouse" && !listenerPinned) setListenerMinimized(true); }}>
        {listenerMinimized && <button type="button" className="record-store-listener-handle" aria-label="Abrir panel de música" aria-controls="record-store-listener-body" aria-expanded="false"
          onClick={() => { setListenerPinned(true); setListenerMinimized(false); }}><Headphones size={20} /><span>MÚSICA</span><ChevronLeft size={16} /></button>}
        <div className="record-store-listener-top">
          <Headphones size={25} />
          <div><span>PUESTO DE ESCUCHA · 199X</span><strong>ESTACIÓN DE ESCUCHA</strong><small className="record-store-listener-summary">{album.name}{currentTrack ? " · " + currentTrack.name : ""}</small></div>
          <i>{listenerStatus}</i>
          <button type="button" className={"record-store-panel-toggle record-store-panel-pin" + (listenerPinned ? " is-pinned" : "")}
            aria-label={listenerPinned ? "Desfijar panel de música" : "Fijar panel de música"} aria-pressed={listenerPinned}
            title={listenerPinned ? "Desfijar panel" : "Fijar panel abierto"} onClick={() => setListenerPinned((value) => !value)}><Pin size={14} /></button>
          <button type="button" className="record-store-panel-toggle" aria-label="Minimizar panel de música"
            title="Minimizar panel de música" onClick={() => { setListenerPinned(false); setListenerMinimized(true); }}><Minimize2 size={14} /></button>
        </div>
        <div className="record-store-sidebar-tabs" role="tablist" aria-label="Panel de la tienda">
          <button id="record-store-tab-listen" type="button" role="tab" aria-selected={sidebarTab === "listen"} aria-controls="record-store-listener-body" onClick={() => setSidebarTab("listen")}><Headphones size={15} /> Escuchar</button>
          <button id="record-store-tab-discs" type="button" role="tab" aria-selected={sidebarTab === "discs"} aria-controls="record-store-catalog-tab" onClick={() => setSidebarTab("discs")}><Disc3 size={15} /> Discos</button>
        </div>
      <section id="record-store-catalog-tab" className="record-store-wall" role="tabpanel" aria-labelledby="record-store-tab-discs" hidden={sidebarTab !== "discs"}>
        <div className="record-store-wall-heading">
          <span><Disc3 size={18} /> DISCOS / COLECCIONES</span>
          <small>{DISCOGRAPHY_ALBUMS.length} discos</small>
        </div>
        <div id="record-store-catalog-body" className="record-store-wall-body">
        <div className="record-store-groups" role="group" aria-label="Elegir discografía">
          {DISCOGRAPHY_GROUPS.map((group) => <button type="button" key={group.id}
            aria-pressed={activeGroup === group.id} onClick={() => chooseGroup(group.id)}>
            {group.id === "band" && <img src={BAND_LOGO} alt="" />}
            <span><strong>{group.name}</strong><small>{group.description} · {DISCOGRAPHY_ALBUMS.filter((entry) => entry.group === group.id).length} discos</small></span>
          </button>)}
        </div>
        <div className="record-store-albums">
          {visibleAlbums.map((entry) => <button type="button" key={entry.id}
            className={"record-store-album" + (selectedId === entry.id ? " is-selected" : "") + (entry.incoming ? " is-incoming" : "")}
            aria-label={"Disco " + entry.name + (entry.incoming ? ", próximo lanzamiento" : "")}
            aria-pressed={selectedId === entry.id} onClick={() => chooseAlbum(entry.id)}>
            <span className="record-store-sleeve">
              <img src={entry.cover} alt={"Tapa de " + entry.name} loading="lazy" />
              {entry.incoming && <span className="record-store-incoming">INCOMING</span>}
            </span>
            <span className="record-store-album-label"><strong>{entry.name}</strong><small>{entry.incoming ? "PRÓXIMAMENTE" : entry.tracks.length ? "ESCUCHAR" : "TEMAS PENDIENTES"}</small></span>
          </button>)}
        </div>
        <div className="record-store-shelf" aria-hidden="true" />
        </div>
      </section>

        <div id="record-store-listener-body" className="record-store-listener-body" role="tabpanel" aria-labelledby="record-store-tab-listen" hidden={sidebarTab !== "listen"}>
        <div className="record-store-selected">
          <div className="record-store-selected-cover"><img src={album.cover} alt={"Tapa de " + album.name} /></div>
          <div><small>{album.group === "band" ? "9TH REVELATION" : "NEONBOY · INSTRUMENTAL"} / CATÁLOGO {album.number}</small><h3>{album.name}</h3><p>{album.incoming ? "INCOMING · Próximo lanzamiento" : tracks.length ? tracks.length + (tracks.length === 1 ? " tema para escuchar" : " temas para escuchar") : "Portada en exposición · temas pendientes"}</p></div>
        </div>
        {album.group === "band" && <img className="record-store-band-logo" src={BAND_LOGO} alt="Logo de 9th Revelation" />}

        {album.incoming ? <div className="record-store-message incoming-message"><Disc3 size={22} /><strong>INCOMING</strong><p>Unholy Fire está en proceso. Sus canciones aparecerán acá cuando se publiquen.</p></div>
          : tracks.length ? <>
            <div className="record-store-tracklist"><span>ELEGÍ UNA CANCIÓN</span>
              {tracks.map((track, index) => <button type="button" key={track.videoId}
                className={currentTrack?.videoId === track.videoId ? "is-active" : ""}
                aria-label={"Reproducir " + track.name}
                onClick={() => { setTrackIndex(index); setListening(true); setListenerPlayback("loading"); setListenerPlayRequest((value) => value + 1); setOutsideVideo(null); }}>
                <span>{String(index + 1).padStart(2, "0")}</span><Play size={12} aria-hidden="true" />{track.name}
              </button>)}
            </div>
            {currentTrack ? <RecordStoreAlbumPlayer key={album.id + ":" + currentTrack.videoId} albumName={album.name} track={currentTrack} onPlaybackChange={setListenerPlayback} playRequest={listenerPlayRequest} paused={paused} /> : <p className="record-store-play-hint">Elegí una canción para escucharla acá.</p>}
          </> : <div className="record-store-message"><Music2 size={22} /><strong>ESCUCHA PENDIENTE</strong><p>Los enlaces de este disco se incorporarán cuando estén disponibles.</p></div>}
        <div className="record-store-disc" aria-hidden="true"><span>NEONBOY RECORDS</span><i /></div>
        <div className="record-store-deck" aria-hidden="true"><span>NEONBOY STEREO</span><i /><i /><i /><b>● ● ● ● ● ● ●</b></div>
        </div>
      </aside>
    </div>

    {conversationNpc && conversationNode && <RecordStoreConversation npc={conversationNpc} node={conversationNode} lastChoice={conversation.lastChoice}
      onChoose={chooseConversationOption} onClose={closeConversation} onVoiceEnded={onNpcVoiceEnded} />}
    {archiveOpen && <div className="record-store-conversation-overlay"><section className="record-store-archive" role="dialog" aria-modal="true" aria-label="Archivo Prohibido de Neonboy">
      <small>LA TIENDA DE LOS DISCOS · 1999</small><h3>ARCHIVO PROHIBIDO — NEONBOY</h3>
      <p>Archivo prohibido desbloqueado. Próximamente, una nueva grabación de NeonBoy.</p>
      <button type="button" onClick={() => setArchiveOpen(false)}>Cerrar archivo</button>
    </section></div>}
    {sessionsOpen && <NeonSessionsArchive progress={masterTape} onClose={() => setSessionsOpen(false)} />}
    {jukeboxOpen && <RecordStoreJukebox credits={credits} onCollect={takeCoins} onSpend={spendCoin} onClose={closeJukebox}
      activeIndex={activeVideoIndex} onActiveChange={selectJukeboxVideo} startAt={playbackRef.current.seconds} startPlaying={playbackRef.current.playing}
      onPlaybackChange={setJukeboxPlaying} playerApiRef={jukeboxPlayerRef} />}
    {mapOpen && <NeonUniverseMap onClose={closeMap} onEnter={enterScenario} unlockedScenarios={unlockedScenarios} />}
    {inventoryPanel}
    <footer className="record-store-footer"><span>✦ NACIDO EN HALLOWEEN ✦</span><span>NEONBOY · DISCOS, MISTERIO Y VOLUMEN</span><span>31 OCT / ABIERTO TODA LA NOCHE</span></footer>
  </div>;
}
