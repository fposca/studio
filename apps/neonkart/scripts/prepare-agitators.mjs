// Keep the supplied characters untouched; create compact animated race copies.
import { createRequire } from 'node:module';
import { realpathSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const dependency = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli = name => import(pathToFileURL(dependency.resolve(name)).href);
const { NodeIO } = await fromCli('@gltf-transform/core');
const { ALL_EXTENSIONS } = await fromCli('@gltf-transform/extensions');
const { weld, simplify, meshopt, resample } = await fromCli('@gltf-transform/functions');
const sharp = (await fromCli('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await fromCli('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
});
const names = ['abuela-agitadora', 'bruja-agita', 'gorda-agitadora', 'gordo-agitador',
  'linyera-agita', 'viejo-agitador', 'villero-agitador'];
for (const name of names) {
  const input = path.join(root, 'src/assets/neonboy-animaciones/neonkart/enemigos', name + '.glb');
  const output = path.join(root, 'apps/neonkart/models/web', name + '.glb');
  const doc = await io.read(input), graph = doc.getRoot();
  const animation = graph.listAnimations().map(clip => [clip.getName(), clip.listChannels().length]);
  const skins = graph.listSkins().map(skin => skin.listJoints().length);
  const textureCount = graph.listTextures().length;
  await doc.transform(weld(), simplify({simplifier: MeshoptSimplifier, ratio: .32, error: .004}), resample({tolerance: .0001}));
  for (const texture of graph.listTextures()) {
    const image = texture.getImage();
    if (!image) continue;
    texture.setImage(await sharp(image).resize(640, 640, {fit:'inside', withoutEnlargement:true})
      .jpeg({quality:86, mozjpeg:true}).toBuffer());
    texture.setMimeType('image/jpeg');
  }
  await doc.transform(meshopt({encoder: MeshoptEncoder, level:'high'}));
  await io.write(output, doc);
  const checked = (await io.read(output)).getRoot();
  if (JSON.stringify(checked.listAnimations().map(clip => [clip.getName(), clip.listChannels().length])) !== JSON.stringify(animation)
    || JSON.stringify(checked.listSkins().map(skin => skin.listJoints().length)) !== JSON.stringify(skins)
    || checked.listTextures().length !== textureCount) throw Error('Rig or animations changed: ' + name);
  console.log(name + ': ' + statSync(input).size + ' -> ' + statSync(output).size + ' bytes');
}