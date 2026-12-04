// Derive reusable PBR channels from the project's existing material photographs.
// Sources stay untouched. No texture work runs during a race.
import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const dep = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const sharp = dep('sharp'), size = 1024;
const output = path.join(root, 'apps/neonkart/assets/cabin'); mkdirSync(output, { recursive: true });
for (const [id, input, strength, base, contrast, roughness] of [
  ['leather', 'leather-texture.png', 2.3, 182, 1.25, 186],
  ['plastic', 'plastic-texture.png', 2.0, 184, 1.25, 203],
  ['steel', 'brushed-metal-texture.png', .85, 194, .55, 154],
]) {
  const height = await sharp(path.join(root, 'src/assets/environments', input)).resize(size, size).greyscale().normalise().raw().toBuffer();
  const albedo = Buffer.alloc(size * size * 3), normal = Buffer.alloc(size * size * 3), orm = Buffer.alloc(size * size * 3);
  const sample = (x, y) => height[((y + size) % size) * size + ((x + size) % size)] / 255;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = (y * size + x) * 3, h = height[y * size + x];
    const value = Math.max(0, Math.min(255, base + (h - 128) * contrast));
    albedo[k] = albedo[k + 1] = albedo[k + 2] = value;
    const nx = (sample(x - 1, y) - sample(x + 1, y)) * strength;
    const ny = (sample(x, y + 1) - sample(x, y - 1)) * strength;
    const length = Math.hypot(nx, ny, 1);
    normal[k] = (nx / length * .5 + .5) * 255; normal[k + 1] = (ny / length * .5 + .5) * 255; normal[k + 2] = (1 / length * .5 + .5) * 255;
    orm[k] = 210 + h * .176; orm[k + 1] = Math.min(255, Math.max(70, roughness + (128 - h) * .35)); orm[k + 2] = id === 'steel' ? 255 : 0;
  }
  for (const [suffix, data] of [['color', albedo], ['normal', normal], ['orm', orm]]) {
    const file = path.join(output, `${id}-${suffix}.webp`);
    await sharp(data, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: suffix === 'normal' ? 94 : 87 }).toFile(file);
    console.log(`${path.basename(file)} ${Math.round(statSync(file).size / 1024)} KB`);
  }
}
