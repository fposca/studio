// Prepare compact runtime copies while leaving the supplied GLBs untouched.
import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const dependency=createRequire(realpathSync(path.join(root,'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli=name=>import(pathToFileURL(dependency.resolve(name)).href);
const {NodeIO}=await fromCli('@gltf-transform/core');
const {ALL_EXTENSIONS}=await fromCli('@gltf-transform/extensions');
const {weld,simplify,meshopt,resample,prune}=await fromCli('@gltf-transform/functions');
const sharp=(await fromCli('sharp')).default;
const {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier}=await fromCli('meshoptimizer');
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const source=path.join(root,'src/assets/neonboy-animaciones/neonkart/enemigos');
const output=path.join(root,'apps/neonkart/models/web');mkdirSync(output,{recursive:true});
let joints;
for(const name of ['nieve-camina','nieve-lanza']){
  const input=path.join(source,name+'.glb'),doc=await io.read(input),r=doc.getRoot();
  const originalJoints=r.listSkins()[0].listJoints().map(n=>n.getName());
  if(joints&&JSON.stringify(joints)!==JSON.stringify(originalJoints))throw Error('Snowman animation rigs differ');
  joints=originalJoints;
  const clip=r.listAnimations()[0];if(!clip||clip.listChannels().length<1)throw Error('Missing snowman animation');
  const channels=clip.listChannels().length;
  if(name==='nieve-lanza'){
    // Only the clip is used; the walking GLB already contains the mesh and textures.
    for(const node of r.listNodes()){node.setMesh(null);node.setSkin(null);}
    for(const item of [...r.listMeshes(),...r.listSkins(),...r.listMaterials(),...r.listTextures()])item.dispose();
    await doc.transform(prune(),resample({tolerance:.0001}));
  }else{
    await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.22,error:.006}),resample({tolerance:.0001}));
    for(const texture of r.listTextures()){
      const image=texture.getImage();if(!image)continue;
      texture.setImage(await sharp(image).resize(512,512,{fit:'inside',withoutEnlargement:true}).jpeg({quality:82,mozjpeg:true}).toBuffer()); texture.setMimeType('image/jpeg');
    }
  }
  await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));
  const file=path.join(output,name+(name==='nieve-lanza'?'.anim':'')+'.glb');await io.write(file,doc);
  const check=(await io.read(file)).getRoot();
  if(check.listAnimations()[0].listChannels().length!==channels)throw Error('Snowman animation changed');
  if(name==='nieve-camina'&&JSON.stringify(check.listSkins()[0].listJoints().map(n=>n.getName()))!==JSON.stringify(joints))throw Error('Snowman rig changed');
  console.log(`${name}: ${statSync(input).size} -> ${statSync(file).size} bytes`);
}
