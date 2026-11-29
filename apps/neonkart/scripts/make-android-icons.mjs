import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../..');
const source = resolve(root, 'src/assets/neonboy-animaciones/neonkart/neonkartgoogle.png');
const res = resolve(root, 'apps/neonkart/android/app/src/main/res');

function png(destination, size, foreground = false) {
  mkdirSync(resolve(destination, '..'), { recursive: true });
  const imageSize = foreground ? Math.round(size * 0.8) : size;
  const filter = `scale=${imageSize}:${imageSize}:flags=lanczos${foreground ? `,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000` : ''},format=rgba`;
  const result = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', source,
    '-vf', filter, '-frames:v', '1', '-update', '1', destination], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`No se pudo generar ${destination}: ${result.stderr}`);
}

png(resolve(root, 'release-assets/neonkart-google-play-icon-512.png'), 512);
for (const [density, legacy, adaptive] of [
  ['mdpi', 48, 108], ['hdpi', 72, 162], ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324], ['xxxhdpi', 192, 432],
]) {
  const dir = resolve(res, `mipmap-${density}`);
  png(resolve(dir, 'ic_launcher.png'), legacy);
  png(resolve(dir, 'ic_launcher_round.png'), legacy);
  png(resolve(dir, 'ic_launcher_foreground.png'), adaptive, true);
}
console.log('Iconos NeonKart generados desde neonkartgoogle.png');
