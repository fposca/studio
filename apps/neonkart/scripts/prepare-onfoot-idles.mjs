// Extract the supplied idle poses as animation-only GLBs. The walking models
// provide the visible mesh and skeleton, so duplicating their textures here is
// unnecessary on both web and Android.
import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const fromCli = createRequire(realpathSync(path.join(workspace, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const dependency = name => import(pathToFileURL(fromCli.resolve(name)).href);
const { NodeIO } = await dependency('@gltf-transform/core');
const { ALL_EXTENSIONS } = await dependency('@gltf-transform/extensions');
const { prune, resample, meshopt } = await dependency('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder } = await dependency('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
});
const inputDir = path.join(workspace, 'src/assets/neonboy-animaciones/neonkart');
const outputDir = path.join(workspace, 'apps/neonkart/models/web');
const pairs = [
  ['neonboy-amarillo-corriendo', 'neonboy-amarillo-inactivo'],
  ['neonboy-morgue-camina', 'neonboy-zombie-inactivo'],
  ['neonboy-helado-camianndo', 'neonboy-heladero-inactivo'],
];
const jointNames = doc => doc.getRoot().listSkins()[0]?.listJoints().map(node => node.getName());
const channels = doc => doc.getRoot().listAnimations()[0]?.listChannels().map(channel =>
  `${channel.getTargetNode()?.getName()}:${channel.getTargetPath()}`);

mkdirSync(outputDir, { recursive: true });
for (const [walkingName, idleName] of pairs) {
  const walking = await io.read(path.join(inputDir, `${walkingName}.glb`));
  const idlePath = path.join(inputDir, `${idleName}.glb`);
  const idle = await io.read(idlePath);
  const joints = jointNames(idle), targets = channels(idle);
  if (!joints?.length || !targets?.length ||
      JSON.stringify(joints) !== JSON.stringify(jointNames(walking)) ||
      JSON.stringify(targets) !== JSON.stringify(channels(walking))) {
    throw new Error(`${idleName}: idle and walking rigs do not match`);
  }
  const root = idle.getRoot();
  for (const node of root.listNodes()) { node.setMesh(null); node.setSkin(null); }
  for (const item of [...root.listMeshes(), ...root.listSkins(), ...root.listMaterials(), ...root.listTextures()]) item.dispose();
  await idle.transform(prune(), resample({ tolerance: .0001 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const output = path.join(outputDir, `${idleName}.anim.glb`);
  await io.write(output, idle);
  const checked = await io.read(output);
  if (checked.getRoot().listMeshes().length || checked.getRoot().listTextures().length ||
      JSON.stringify(channels(checked)) !== JSON.stringify(targets)) {
    throw new Error(`${idleName}: extracted animation failed validation`);
  }
  console.log(`${idleName}: ${statSync(idlePath).size} -> ${statSync(output).size} bytes, ${targets.length} channels`);
}
