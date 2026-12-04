// Prepare the three ice-only rivals without changing their source GLBs.
import { createRequire } from 'node:module';
import { mkdirSync, realpathSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const fromCli = createRequire(realpathSync(path.join(workspace, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const load = name => import(pathToFileURL(fromCli.resolve(name)).href);
const { NodeIO } = await load('@gltf-transform/core');
const { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { weld, simplify, meshopt } = await load('@gltf-transform/functions');
const sharp = (await load('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await load('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});
const sourceDir = path.join(workspace, 'src/assets/neonboy-animaciones/neonkart/enemigos');
const outputDir = path.join(workspace, 'apps/neonkart/models/web');
mkdirSync(outputDir, { recursive: true });

function signature(doc) {
  const root = doc.getRoot();
  return JSON.stringify({
    nodes: root.listNodes().length,
    meshes: root.listMeshes().length,
    skins: root.listSkins().map(skin => skin.listJoints().map(joint => joint.getName())),
    animations: root.listAnimations().map(animation => animation.listChannels().length),
    textures: root.listTextures().length,
  });
}

for (const name of ['lobo', 'pinguino', 'zombie']) {
  const input = path.join(sourceDir, name + '.glb');
  const output = path.join(outputDir, 'ice-kart-' + name + '.glb');
  const document = await io.read(input);
  const original = signature(document);
  const materials = document.getRoot().listMaterials();
  for (const texture of document.getRoot().listTextures()) {
    const image = texture.getImage();
    if (!image) continue;
    const dataMap = materials.some(material =>
      material.getNormalTexture() === texture || material.getMetallicRoughnessTexture() === texture ||
      material.getOcclusionTexture() === texture);
    const pixels = dataMap ? 768 : 1024;
    const resized = sharp(image).resize(pixels, pixels, { fit: 'inside', withoutEnlargement: true });
    texture.setImage(await resized.webp(dataMap ? { lossless: true, effort: 6 } : { quality: 90, effort: 6 }).toBuffer());
    texture.setMimeType('image/webp');
  }
  await document.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .55, error: .004 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  await io.write(output, document);
  const checked = await io.read(output);
  if (signature(checked) !== original) throw new Error('Ice rival structure changed: ' + name);
  console.log(name, statSync(input).size, '->', statSync(output).size, 'bytes');
}
