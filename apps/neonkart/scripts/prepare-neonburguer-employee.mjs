// Compact runtime copies. The source files stay untouched.
import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const dependency = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli = name => import(pathToFileURL(dependency.resolve(name)).href);
const { NodeIO } = await fromCli('@gltf-transform/core');
const { ALL_EXTENSIONS } = await fromCli('@gltf-transform/extensions');
const { weld, simplify, meshopt, resample, prune } = await fromCli('@gltf-transform/functions');
const sharp = (await fromCli('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await fromCli('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const source = path.join(root, 'src/assets/neonboy-animaciones/neonkart');
const output = path.join(root, 'apps/neonkart/models/web');
mkdirSync(output, { recursive: true });
let rig;
for (const [action, filename] of [['inactivo', 'neonburguer-empleado.glb'], ['hablando', 'neonburguer-empleado-hablando.anim.glb']]) {
  const input = path.join(source, `empleado-${action}.glb`);
  const doc = await io.read(input), r = doc.getRoot();
  const joints = r.listSkins()[0].listJoints().map(n => n.getName());
  if (rig && JSON.stringify(rig) !== JSON.stringify(joints)) throw Error('Employee animation rigs differ');
  rig = joints;
  const channels = r.listAnimations()[0]?.listChannels().length;
  if (!channels) throw Error(`Missing ${action} animation`);
  if (action === 'hablando') {
    for (const node of r.listNodes()) { node.setMesh(null); node.setSkin(null); }
    for (const item of [...r.listMeshes(), ...r.listSkins(), ...r.listMaterials(), ...r.listTextures()]) item.dispose();
    await doc.transform(prune(), resample({ tolerance: .0001 }));
  } else {
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .45, error: .0015 }), resample({ tolerance: .0001 }));
    for (const texture of r.listTextures()) {
      if (!texture.getImage()) continue;
      texture.setImage(await sharp(texture.getImage()).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88, mozjpeg: true }).toBuffer());
      texture.setMimeType('image/jpeg');
    }
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const file = path.join(output, filename);
  await io.write(file, doc);
  const check = (await io.read(file)).getRoot();
  if (check.listAnimations()[0].listChannels().length !== channels) throw Error(`Lost ${action} animation channels`);
  console.log(`${path.basename(file)}: ${statSync(input).size} -> ${statSync(file).size} bytes`);
}
