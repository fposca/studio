// Android-only media copies. Keep the desktop source assets untouched.
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const workspace = fileURLToPath(new URL("../../../", import.meta.url));
const mediaRoot = path.join(workspace, "src/assets");
const tracks = [
  "Neuro-Ruta-primernivel",
  "Turbo Inferno-segundonivel",
  "Midnight Kart Chase",
  "Nebula Dash-nivel3",
  "Frozen World Dash",
  "Neon Kart RacerINTRO",
];
const textures = ["ship-forged-gunmetal-v1", "sky-space-nebula-v3"];
const scriptTime = statSync(fileURLToPath(import.meta.url)).mtimeMs;
function prepare(input, output, args) {
  const source = statSync(input);
  let previous;
  try { previous = statSync(output); } catch { /* Generate below. */ }
  if (previous && previous.mtimeMs >= Math.max(source.mtimeMs, scriptTime)) {
    console.log("[Android media] cached", path.basename(output), previous.size);
    return;
  }
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", input, ...args, output], { stdio: "inherit" });
  console.log("[Android media]", path.basename(input), source.size, "->", statSync(output).size);
}
for (const name of tracks) {
  const dir = path.join(mediaRoot, "neonboy-animaciones/neonkart");
  prepare(path.join(dir, name + ".mp3"), path.join(dir, name + ".android.mp3"), ["-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "128k"]);
}
for (const name of textures) {
  const dir = path.join(mediaRoot, "environments");
  prepare(path.join(dir, name + ".png"), path.join(dir, name + ".android.webp"), ["-frames:v", "1", "-c:v", "libwebp", "-quality", "90"]);
}
