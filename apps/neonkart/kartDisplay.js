import { Capacitor, registerPlugin } from '@capacitor/core';

const nativeDisplay = registerPlugin('KartDisplay');

export function initialFullscreen() {
  return Capacitor.isNativePlatform() || Boolean(document.fullscreenElement);
}

export async function currentFullscreen() {
  if (Capacitor.isNativePlatform()) return (await nativeDisplay.getState()).fullscreen;
  return Boolean(document.fullscreenElement);
}

export async function setFullscreen(enabled) {
  if (Capacitor.isNativePlatform()) return (await nativeDisplay.setFullscreen({ enabled })).fullscreen;
  if (enabled && !document.fullscreenElement) await document.documentElement.requestFullscreen();
  else if (!enabled && document.fullscreenElement) await document.exitFullscreen();
  return Boolean(document.fullscreenElement);
}
