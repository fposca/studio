import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const source=path.join(root,'src/assets/neonboy-animaciones/neonkart');
const output=path.join(root,'apps/neonkart/models'),temp=path.join(root,'tmp/neonkart-threat-assets');
mkdirSync(temp,{recursive:true});mkdirSync(output,{recursive:true});
function run(script,args){const r=spawnSync(process.execPath,[path.join(root,script),...args],{cwd:root,stdio:'inherit'});if(r.status!==0)throw Error('Asset preparation failed');}
const cli='node_modules/@gltf-transform/cli/bin/cli.js';
for(const [input,name] of [['bruja-camianndo','witch'],['policia','police']]){
 const resized=path.join(temp,name+'.resized.glb');
 run(cli,['resize',path.join(source,input+'.glb'),resized,'--width','1024','--height','1024']);
 run(cli,['webp',resized,path.join(output,name+'.glb'),'--quality','82']);
}
for(const [input,name] of [['bruja-hechizo','witch-cast'],['bruja-muere','witch-fall']]){
 copyFileSync(path.join(source,input+'.glb'),path.join(temp,input+'.glb'));
 run('scripts/extract-record-store-roxy-animations.mjs',['--asset-dir',temp,input]);
 copyFileSync(path.join(temp,input+'.anim.glb'),path.join(output,name+'.anim.glb'));
}
for(const name of ['witch.glb','police.glb','witch-cast.anim.glb','witch-fall.anim.glb']){
 const b=readFileSync(path.join(output,name)),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 if(name.includes('.anim.')&&(!j.animations?.length||j.meshes?.length))throw Error('Invalid clip: '+name);
 console.log(name+': '+(statSync(path.join(output,name)).size/1048576).toFixed(2)+' MiB');
}
