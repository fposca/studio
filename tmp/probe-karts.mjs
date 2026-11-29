import { chromium } from '@playwright/test';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const p=await b.newPage();
await p.route('**/probe.html',r=>r.fulfill({contentType:'text/html',body:'<div id="host" style="width:960px;height:600px"></div>'}));
await p.goto('http://127.0.0.1:5177/probe.html');
console.log(JSON.stringify(await p.evaluate(async()=>{
const code=await (await fetch('/NeonKartGame.js')).text(); const urls=[...code.matchAll(/from "([^"]+)"/g)].map(m=>m[1]); const T=await import(urls.find(x=>/three\.js/.test(x)));
const {GLTFLoader}=await import(urls.find(x=>x.includes('GLTFLoader')));
const {clone}=await import(urls.find(x=>x.includes('SkeletonUtils')));
const results=[];
for(const name of ['neonkart-neonboy','neonkart-enemy-devil','neonkart-enemy-reptil','neonkart-enemy-zombie','viejo-caminando']){
const g=await new GLTFLoader().loadAsync('/models/'+name+'.glb');
const model=clone(g.scene);model.updateMatrixWorld(true);
const box=new T.Box3().setFromObject(model);const size=box.getSize(new T.Vector3());
const meshes=[];model.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();meshes.push({name:o.name,type:o.type,raw:o.geometry.boundingBox.getSize(new T.Vector3()).toArray(),box:new T.Box3().setFromObject(o).getSize(new T.Vector3()).toArray(),scale:o.scale.toArray(),bind:o.bindMatrix?.elements,inverse:o.bindMatrixInverse?.elements});}});
const scale=Math.min(2.35/size.y,3.5/Math.max(size.x,size.z));model.scale.setScalar(scale);model.rotation.y=Math.PI;model.updateMatrixWorld(true);
const precise=new T.Box3().setFromObject(model,true).getSize(new T.Vector3());
results.push({name,size:size.toArray(),scale,after:new T.Box3().setFromObject(model).getSize(new T.Vector3()).toArray(),precise:precise.toArray(),meshes});
}
return results;
}),null,2));await b.close();
