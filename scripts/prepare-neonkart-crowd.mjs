import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'src/assets/neonboy-animaciones/neonkart');
const output = path.join(root, 'apps/neonkart/models');
const temp = path.join(root, 'tmp/neonkart-crowd-assets');
mkdirSync(temp, { recursive: true }); mkdirSync(output, { recursive: true });
function run(script, args) {
  const result = spawnSync(process.execPath, [path.join(root, script), ...args], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) throw new Error('Asset preparation failed: ' + args.join(' '));
}
const cli = 'node_modules/@gltf-transform/cli/bin/cli.js';
for (const [input, name] of [['saladino-camina', 'saladino'], ['silla de ruedas', 'wheelchair']]) {
  const resized = path.join(temp, name + '.resized.glb');
  run(cli, ['resize', path.join(source, input + '.glb'), resized, '--width', '1024', '--height', '1024']);
  run(cli, ['webp', resized, path.join(output, name + '.glb'), '--quality', '82']);
}
// Extract only the clips; all Saladinos share one body and one texture set.
for (const [input, name] of [['saladino-inactivo', 'saladino-idle'], ['sladino-golpe', 'saladino-cast'], ['saladino-salto', 'saladino-fall']]) {
  copyFileSync(path.join(source, input + '.glb'), path.join(temp, input + '.glb'));
  run('scripts/extract-record-store-roxy-animations.mjs', ['--asset-dir', temp, input]);
  copyFileSync(path.join(temp, input + '.anim.glb'), path.join(output, name + '.anim.glb'));
}
for (const name of ['saladino.glb', 'wheelchair.glb', 'saladino-idle.anim.glb', 'saladino-cast.anim.glb', 'saladino-fall.anim.glb']) {
  const file = path.join(output, name), bytes = readFileSync(file);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  if (name.includes('.anim.') && (!json.animations?.length || json.meshes?.length)) throw Error('Invalid animation: ' + name);
  console.log(name + ': ' + (statSync(file).size / 1048576).toFixed(2) + ' MiB');
}
