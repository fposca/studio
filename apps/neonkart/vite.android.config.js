import { mergeConfig } from "vite";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import base from "./vite.config.js";

const compactMusic = [
  "Neuro-Ruta-primernivel", "Turbo Inferno-segundonivel", "Midnight Kart Chase",
  "Nebula Dash-nivel3", "Frozen World Dash", "Neon Kart RacerINTRO",
];
const compactTextures = ["ship-forged-gunmetal-v1", "sky-space-nebula-v3"];
const compactModels = [
  "auto-morgue", "neonboy-morgue-camina", "auto-amarillo-deportivo",
  "neonboy-amarillo-corriendo", "camioneta-helados", "neonboy-corriendo",
  "neonboy-helado-caminando", "neonkart-solo",
];
function androidModels() {
  return {
    name: "neonkart-android-models",
    enforce: "pre",
    buildStart() {
      execFileSync(process.execPath, [fileURLToPath(new URL("./scripts/prepare-android-models.mjs", import.meta.url))], { stdio: "inherit" });
      execFileSync(process.execPath, [fileURLToPath(new URL("./scripts/prepare-android-media.mjs", import.meta.url))], { stdio: "inherit" });
    },
    transform(code, id) {
      if (!/\.(jsx?|tsx?)$/.test(id.split("?")[0])) return null;
      let updated = code;
      for (const name of compactModels) {
        updated = updated.replaceAll("./models/web/" + name + ".glb", "./models/android/" + name + ".glb");
      }
      for (const name of compactMusic) updated = updated.replaceAll(name + ".mp3", name + ".android.mp3");
      for (const name of compactTextures) updated = updated.replaceAll(name + ".png", name + ".android.webp");
      return updated === code ? null : { code: updated, map: null };
    },
  };
}
export default mergeConfig(base, {
  plugins: [androidModels()],
  build: { outDir: fileURLToPath(new URL("../../dist-neonkart-android/", import.meta.url)) },
});
