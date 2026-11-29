// Optional user-supplied soundtrack. The puzzle is visual and works with no files here.
const supplied = import.meta.glob("../assets/neonboy-animaciones/capitulo16/musica/*.mp3", { eager: true, query: "?url", import: "default" });
const FILES = {
  exploration: "exploracion-dimensional.mp3",
  combat: "rulo-combate.mp3",
  resolution: "ultima-frecuencia.mp3",
};

export function createChapter16Music() {
  const urls = Object.fromEntries(Object.entries(FILES).map(([stage, file]) =>
    [stage, supplied[`../assets/neonboy-animaciones/capitulo16/musica/${file}`] || null]));
  if (!Object.values(urls).some(Boolean)) return { setStage() {}, unlock() {}, dispose() {} };
  let context = null, active = null, suspended = false, disposed = false;
  const tracks = new Map();
  const pauseTimers = new Set();
  function ensure() {
    if (context || disposed) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    for (const [stage, url] of Object.entries(urls)) {
      if (!url) continue;
      const audio = new Audio(url); audio.loop = true; audio.preload = "none";
      const source = context.createMediaElementSource(audio), gain = context.createGain();
      gain.gain.value = 0; source.connect(gain).connect(context.destination);
      tracks.set(stage, { audio, gain });
    }
  }
  function unlock() { ensure(); if (context?.state === "suspended") void context.resume().catch(() => {}); }
  function setStage(stage, paused = false) {
    if (disposed || (active === stage && suspended === paused)) return;
    unlock();
    active = stage; suspended = paused;
    if (!context) return;
    const now = context.currentTime;
    for (const [name, { audio, gain }] of tracks) {
      const target = name === stage && !paused ? .42 : 0;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(target, now + .85);
      if (target) void audio.play().catch(() => {});
      else {
        const timer = window.setTimeout(() => { pauseTimers.delete(timer); if (active !== name || suspended) audio.pause(); }, 950);
        pauseTimers.add(timer);
      }
    }
  }
  function dispose() {
    disposed = true;
    for (const timer of pauseTimers) window.clearTimeout(timer);
    for (const { audio } of tracks.values()) { audio.pause(); audio.src = ""; }
    tracks.clear();
    if (context) void context.close().catch(() => {});
  }
  return { setStage, unlock, dispose };
}
