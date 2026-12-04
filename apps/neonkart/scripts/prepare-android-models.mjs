// Smaller texture atlases for the Android package. Desktop source models stay unchanged.
import { createRequire } from 'node:module';
import { mkdirSync, realpathSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const loadCli = createRequire(realpathSync(path.join(workspace, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli = name => import(pathToFileURL(loadCli.resolve(name)).href);
const names = [
  'auto-morgue', 'neonboy-morgue-camina', 'auto-amarillo-deportivo',
  'neonboy-amarillo-corriendo', 'camioneta-helados', 'neonboy-corriendo',
  'neonboy-helado-caminando', 'neonkart-solo',
];
const inputDir = path.join(workspace, 'apps/neonkart/models/web');
const outputDir = path.join(workspace, 'apps/neonkart/models/android');
const scriptPath = fileURLToPath(import.meta.url);

function signature(doc) {
  const root = doc.getRoot();
  return JSON.stringify({
    nodes: root.listNodes().length,
    meshes: root.listMeshes().map(mesh => mesh.listPrimitives().length),
    skins: root.listSkins().map(skin => skin.listJoints().map(joint => joint.getName())),
    animations: root.listAnimations().map(animation => animation.listChannels().length),
    textures: root.listTextures().length,
  });
}

export async function prepareAndroidModels() {
  const { NodeIO } = await fromCli('@gltf-transform/core');
  const { ALL_EXTENSIONS } = await fromCli('@gltf-transform/extensions');
  const sharp = (await fromCli('sharp')).default;
  const { MeshoptDecoder, MeshoptEncoder } = await fromCli('meshoptimizer');
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
  mkdirSync(outputDir, { recursive: true });
  const report = [];
  for (const name of names) {
    const input = path.join(inputDir, name + '.glb');
    const output = path.join(outputDir, name + '.glb');
    const before = statSync(input).size;
    const existing = (() => { try { return statSync(output); } catch { return null; } })();
    if (existing && existing.mtimeMs >= statSync(input).mtimeMs && existing.mtimeMs >= statSync(scriptPath).mtimeMs) {
      report.push({ name, before, after: existing.size, cached: true });
      continue;
    }
    const doc = await io.read(input);
    const original = signature(doc);
    const root = doc.getRoot();
    const materials = root.listMaterials();
    for (const texture of root.listTextures()) {
      const image = texture.getImage();
      if (!image) continue;
      const dataMap = materials.some(material =>
        material.getNormalTexture() === texture ||
        material.getMetallicRoughnessTexture() === texture ||
        material.getOcclusionTexture() === texture);
      const resized = sharp(image).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true });
      texture.setImage(await resized.webp(dataMap ? { lossless: true, effort: 6 } : { quality: 94, effort: 6 }).toBuffer());
      texture.setMimeType('image/webp');
    }
    await io.write(output, doc);
    const checked = await io.read(output);
    if (signature(checked) !== original) throw new Error('Android model structure changed: ' + name);
    for (const texture of checked.getRoot().listTextures()) {
      if (!texture.getImage()) continue;
      const { width, height } = await sharp(texture.getImage()).metadata();
      if (width > 1024 || height > 1024) throw new Error('Android texture budget exceeded: ' + name);
    }
    report.push({ name, before, after: statSync(output).size });
  }
  for (const item of report) console.log('[Android model]', item.name, item.before, '->', item.after, item.cached ? '(cached)' : '');
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) await prepareAndroidModels();
