import { useEffect, useRef, useState } from 'react';
import { KartMusic } from './KartMusic.js';
import { normalizeSound, readSoundSettings, saveSoundSettings } from './kartSoundSettings.js';

export function useKartSound(state, game, gameRef) {
  const [settings, setSettings] = useState(readSoundSettings);
  const settingsRef = useRef(settings); settingsRef.current = settings;
  const [status, setStatus] = useState({ unlocked: false, track: 'intro', playing: false, error: false });
  const music = useRef(null);
  useEffect(() => {
    const mixer = new KartMusic(setStatus); music.current = mixer;
    return () => { mixer.dispose(); music.current = null; };
  }, []);
  useEffect(() => {
    saveSoundSettings(settings);
    if (game && !game.disposed) {
      game.setVolume(settings.volume);
      if (game.muted !== settings.muted) game.setMuted(settings.muted);
    }
    music.current?.sync({ ...settings, mode: state.mode, circuit: state.circuit || 'city' });
  }, [settings, game, state.mode, state.circuit]);
  const unlock = () => { music.current?.unlock(); gameRef.current?.enableAudio(); };
  const change = patch => {
    const next = normalizeSound({ ...settingsRef.current, ...patch });
    settingsRef.current = next; setSettings(next);
    const currentGame = gameRef.current;
    if (currentGame && !currentGame.disposed) {
      currentGame.setVolume(next.volume);
      if (currentGame.muted !== next.muted) currentGame.setMuted(next.muted);
    }
    // Apply inside the user's gesture so turning sound on also works on mobile.
    music.current?.sync({ ...next, mode: state.mode, circuit: state.circuit || 'city' });
    music.current?.unlock();
  };
  return { settings, settingsRef, status, unlock, change };
}
