// Build small runtime copies of the supplied kart skins. Originals stay untouched.
import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const dependency = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli = name => import(pathToFileURL(dependency.resolve(name)).href);
const { NodeIO } = await fromCli('@gltf-transform/core');
const { ALL_EXTENSIONS } = await fromCli('@gltf-transform/extensions');
const { weld, simplify, meshopt } = await fromCli('@gltf-transform/functions');
const sharp = (await fromCli('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await fromCli('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
});
const source = path.join(root, 'src/assets/neonboy-animaciones/neonkart');
const output = path.join(root, 'apps/neonkart/models/web');
mkdirSync(output, { recursive: true });
for (const name of ['neonboyFastCar', 'neonboyRoman', 'neonboyToilet', 'neonboymonsterTruck', 'neonboyZombie', 'neonboyHelado']) {
  const input = path.join(source, name + '.glb');
  const doc = await io.read(input);
  const before = doc.getRoot().listAnimations().map(clip => [clip.getName(), clip.listChannels().length]);
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .38, error: .005 }));
  for (const texture of doc.getRoot().listTextures()) {
    const image = texture.getImage();
    if (!image) continue;
    texture.setImage(await sharp(image).resize(768, 768, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 83, effort: 5 }).toBuffer());
    texture.setMimeType('image/webp');
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const file = path.join(output, name + '.glb');
  await io.write(file, doc);
  const checked = await io.read(file);
  const after = checked.getRoot().listAnimations().map(clip => [clip.getName(), clip.listChannels().length]);
  if (JSON.stringify(before) !== JSON.stringify(after) || !checked.getRoot().listMeshes().length)
    throw new Error('Skin structure changed: ' + name);
  console.log(name, statSync(input).size, '->', statSync(file).size);
}
