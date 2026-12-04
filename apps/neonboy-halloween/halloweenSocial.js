import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Browser } from "@capacitor/browser";

export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=ar.com.neonboy.halloween";
export const SHARE_TEXT = "Descubrí NeonBoy Universe, una aventura misteriosa inspirada en la cultura rock de los 90, con música original, secretos y personajes que desafían la realidad. ¿Podrás descubrirlos todos?";

export async function shareHalloween() {
  if (Capacitor.getPlatform() === "android") {
    await Share.share({ title: "NeonBoy Universe", text: SHARE_TEXT, url: PLAY_STORE_URL, dialogTitle: "Compartir NeonBoy Universe" });
    return "shared";
  }
  if (navigator.share) {
    try {
      await navigator.share({ title: "NeonBoy Universe", text: SHARE_TEXT, url: PLAY_STORE_URL });
      return "shared";
    } catch (error) {
      if (error?.name === "AbortError") return "cancelled";
    }
  }
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(PLAY_STORE_URL); return "copied"; }
    catch { /* Try the classic copy command below. */ }
  }
  const field = document.createElement("textarea");
  field.value = PLAY_STORE_URL;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Clipboard unavailable");
  return "copied";
}

export async function rateHalloween() {
  if (Capacitor.isNativePlatform()) await Browser.open({ url: PLAY_STORE_URL });
  else window.open(PLAY_STORE_URL, "_blank", "noopener,noreferrer");
}
