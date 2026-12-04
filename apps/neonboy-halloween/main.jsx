import React, { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { readAppPreferences, saveAppPreferences } from "./halloweenAppPreferences.js";
import { createRoot } from "react-dom/client";
import HalloweenStoreApp from "./HalloweenStoreApp.jsx";
import HalloweenStartScreen from "./HalloweenStartScreen.jsx";
import { deleteHalloweenSave, readHalloweenSaves, writeHalloweenSave } from "./halloweenSaves.js";
import "./halloween.css";
import "./halloweenGuidance.css";
import "./halloweenHud.css";
import "./halloweenAndroidUX.css";
import faviconUrl from "../../src/assets/neonboy-logo.png";

document.getElementById("halloween-favicon").href = faviconUrl;

function HalloweenExperience() {
  const [slots, setSlots] = useState(() => readHalloweenSaves());
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [preferences, setPreferences] = useState(readAppPreferences);
  const [exitConfirm, setExitConfirm] = useState(false);
  const sessionRef = useRef(session);
  const preferencesRef = useRef(preferences);
  const exitConfirmRef = useRef(exitConfirm);
  sessionRef.current = session;
  preferencesRef.current = preferences;
  exitConfirmRef.current = exitConfirm;
  useEffect(() => { try { saveAppPreferences(preferences); } catch { /* Storage may be unavailable. */ } }, [preferences]);
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;
    let disposed = false;
    let listener;
    App.addListener("backButton", () => {
      if (sessionRef.current) {
        window.dispatchEvent(new Event("neonboy:android-back"));
        return;
      }
      if (exitConfirmRef.current) { setExitConfirm(false); return; }
      const openDialog = document.querySelector("dialog[open]");
      if (openDialog) { openDialog.close(); return; }
      if (preferencesRef.current.confirmExit) setExitConfirm(true);
      else App.exitApp();
    }).then((handle) => { if (disposed) handle.remove(); else listener = handle; });
    return () => { disposed = true; listener?.remove(); };
  }, []);
  const refresh = () => setSlots(readHalloweenSaves());
  const onNew = (slot) => {
    try {
      const record = writeHalloweenSave(window.localStorage, slot, {});
      refresh();
      setError("");
      setSession({ slot, progress: record.progress, key: Date.now() });
    } catch {
      setError("No se pudo guardar en este dispositivo. Revisá el espacio disponible.");
    }
  };
  const onLoad = (slot, replayTutorial = false) => {
    const record = readHalloweenSaves()[slot];
    if (!record) { refresh(); setError("Esa partida ya no está disponible."); return; }
    setError("");
    setSession({ slot, progress: record.progress, key: Date.now(), replayTutorial });
  };
  const onDelete = (slot) => {
    try {
      deleteHalloweenSave(window.localStorage, slot);
      refresh();
      setError("");
      return true;
    } catch {
      setError("No se pudieron borrar los datos locales de esta partida.");
      return false;
    }
  };
  const onSave = (slot, progress) => {
    try {
      writeHalloweenSave(window.localStorage, slot, progress);
      refresh();
      setError("");
      return true;
    } catch {
      setError("No se pudo guardar la partida en este dispositivo.");
      return false;
    }
  };
  const onExit = () => { refresh(); setSession(null); };
  const onRetry = () => onLoad(session.slot);
  return <>
    {session
      ? <HalloweenStoreApp key={session.key} initialSave={session.progress} saveSlot={session.slot}
          onSave={onSave} onExit={onExit} onRetry={onRetry} replayTutorial={session.replayTutorial}
          preferences={preferences} onPreferencesChange={setPreferences} />
      : <HalloweenStartScreen slots={slots} onLoad={onLoad} onNew={onNew} onDelete={onDelete} error={error}
          preferences={preferences} onPreferencesChange={setPreferences} />}
    {exitConfirm && <div className="halloween-exit-backdrop" role="presentation"><section className="halloween-exit-dialog" role="alertdialog" aria-modal="true" aria-labelledby="halloween-exit-title">
      <small>NEONBOY UNIVERSE / FIN DE SESIÓN</small>
      <h2 id="halloween-exit-title">¿Querés salir de NeonBoy Universe?</h2>
      <p>Tu partida guardada queda en este dispositivo.</p>
      <div><button type="button" autoFocus onClick={() => setExitConfirm(false)}>Cancelar</button><button type="button" className="is-confirm" onClick={() => App.exitApp()}>Salir del juego</button></div>
    </section></div>}
  </>;
}
createRoot(document.getElementById("root")).render(<HalloweenExperience />);
