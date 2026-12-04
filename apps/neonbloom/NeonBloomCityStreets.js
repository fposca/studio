import * as THREE from 'three';
import { createJacarandas } from '../neonkart/Jacarandas.js';
import { disposeObjects } from '../../src/game/disposeGameObjects.js';

// One six-metre atlas keeps the original block and avenue extensions at the
// same tile scale. Colour, relief and roughness have separate baked maps.
function pavingAtlas() {
  let seed=39148;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const canvases=Array.from({length:3},()=>{const c=document.createElement('canvas');c.width=c.height=512;return c;});
  const [color,height,rough]=canvases.map(c=>c.getContext('2d'));
  for(const [ctx,base] of [[color,'#494b48'],[height,'#363636'],[rough,'#fafafa']]){ctx.fillStyle=base;ctx.fillRect(0,0,512,512);}
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const x=col*64,y=row*64,shade=Math.round(154+random()*26);
    color.fillStyle=`rgb(${shade+7},${shade+5},${shade})`;color.fillRect(x+2,y+2,60,60);
    color.strokeStyle='#efeadb55';color.lineWidth=1;color.strokeRect(x+3.5,y+3.5,57,57);
    height.fillStyle='#898989';height.fillRect(x+2,y+2,60,60);
    height.fillStyle='#b5b5b5';height.fillRect(x+4,y+4,56,56);
    rough.fillStyle=`rgb(${220+Math.floor(random()*28)},${220+Math.floor(random()*28)},230)`;rough.fillRect(x+2,y+2,60,60);
    // Fine scored quadrants and occasional edge damage, rather than deep cracks.
    for(const ctx of [color,height]){
      ctx.strokeStyle=ctx===color?'#686b635e':'#8c8c8c';ctx.lineWidth=.7;
      ctx.beginPath();ctx.moveTo(x+32,y+4);ctx.lineTo(x+32,y+60);ctx.moveTo(x+4,y+32);ctx.lineTo(x+60,y+32);ctx.stroke();
    }
    if(random()<.17){
      const crack=[[x+3,y+18],[x+11,y+23],[x+15,y+35],[x+25,y+40]];
      for(const ctx of [color,height]){ctx.strokeStyle=ctx===color?'#4f514c8c':'#727272';ctx.lineWidth=1;ctx.beginPath();crack.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.stroke();}
    }
  }
  for(let i=0;i<36000;i++){
    const x=random()*512,y=random()*512,w=.4+random()*1.1;
    color.fillStyle=i%3?'#232c2816':'#fff5db38';color.fillRect(x,y,w,w);
    height.fillStyle=i%2?'#0000000a':'#ffffff12';height.fillRect(x,y,w,w);
  }
  for(let i=0;i<16;i++){
    const x=random()*512,y=random()*512,r=12+random()*32;
    const stain=color.createRadialGradient(x,y,0,x,y,r);stain.addColorStop(0,'#493b281c');stain.addColorStop(1,'#493b2800');color.fillStyle=stain;color.fillRect(x-r,y-r,r*2,r*2);
    const damp=rough.createRadialGradient(x,y,0,x,y,r);damp.addColorStop(0,'#77777766');damp.addColorStop(1,'#77777700');rough.fillStyle=damp;rough.fillRect(x-r,y-r,r*2,r*2);
  }
  return canvases.map((canvas,i)=>{const t=new THREE.CanvasTexture(canvas);t.colorSpace=i===0?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;});
}

export function createBloomCityStreets(parent, inheritedCity) {
  const root=new THREE.Group();root.name='Buenos Aires / veredas y arbolado';parent.add(root);
  const atlas=pavingAtlas(),owned=new Set(atlas),oldMaps=new Set(),changed=new Set();
  function maps(rx,ry,own=true){
    const copies=atlas.map(source=>{const t=source.clone();t.repeat.set(rx,ry);if(own)owned.add(t);return t;});
    return {map:copies[0],bumpMap:copies[1],roughnessMap:copies[2],bumpScale:.033};
  }
  inheritedCity.traverse(object=>{
    for(const material of [object.material].flat().filter(Boolean)){
      if(changed.has(material)||!material.name.startsWith('Baldosas'))continue;
      changed.add(material);
      const repeat=material.map.repeat.clone();
      for(const key of ['map','bumpMap','roughnessMap'])if(material[key])oldMaps.add(material[key]);
      Object.assign(material,maps(repeat.x,repeat.y,false));material.color.setHex(0xe1ded2);material.roughness=.94;material.needsUpdate=true;
    }
  });
  oldMaps.forEach(map=>map.dispose());
  const pavingMaterials=new Map();
  function paving(width,depth){
    const key=width+'/'+depth;
    if(!pavingMaterials.has(key)){
      const material=new THREE.MeshStandardMaterial({name:'Buenos Aires / baldosas de cemento gastadas',color:0xe1ded2,...maps(width/6,depth/6),roughness:.94});
      pavingMaterials.set(key,material);owned.add(material);
    }
    return pavingMaterials.get(key);
  }
  // Paint the two long road extensions with the same lanes as the inherited
  // avenue. Instancing keeps crossings, edge lines and arrows to two draws.
  const paintCanvas=document.createElement('canvas');paintCanvas.width=paintCanvas.height=128;
  const paintContext=paintCanvas.getContext('2d');
  paintContext.fillStyle='#ffffff';paintContext.fillRect(0,0,128,128);
  let paintSeed=917;
  const paintRandom=()=>((paintSeed=(Math.imul(paintSeed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<370;i++){
    const x=paintRandom()*128,y=paintRandom()*128;
    paintContext.clearRect(x,y,1+paintRandom()*5,.3+paintRandom()*2.3);
  }
  const paintMap=new THREE.CanvasTexture(paintCanvas);paintMap.colorSpace=THREE.SRGBColorSpace;
  const roadWhite=new THREE.MeshBasicMaterial({name:'Calzada / pintura blanca desgastada',color:0xe6e9e5,map:paintMap,transparent:true,opacity:.86,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
  const roadYellow=new THREE.MeshBasicMaterial({name:'Calzada / pintura amarilla desgastada',color:0xe5ba65,map:paintMap,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
  const roadMarks=new Map([[roadWhite,[]],[roadYellow,[]]]);
  const roadTemp=new THREE.Object3D();
  function mark(material,x,z,width,depth,angle=0){
    roadTemp.position.set(x,.018,z);roadTemp.rotation.set(0,angle,0);
    roadTemp.scale.set(width,1,depth);roadTemp.updateMatrix();
    roadMarks.get(material).push(roadTemp.matrix.clone());
  }
  for(const [start,end] of [[-230,-79],[79,100]]){
    const center=(start+end)/2,length=end-start;
    for(const side of [-1,1]){
      mark(roadYellow,side*28.1,center,.16,length);
      mark(roadWhite,side*14.3,center,.13,length);
      for(let z=start+4;z<end-2;z+=9){
        for(const lane of [7.15,21.3])mark(roadWhite,side*lane,z,.15,3.5);
      }
    }
  }
  // Full-width crossings define the intersections on both carriageways.
  for(const z of [-215,-174,-126,-81,73,92]){
    for(let x=-28.5;x<=28.5;x+=2.7)mark(roadWhite,x,z,1.3,3.8);
    for(const side of [-1,1])mark(roadWhite,side*21.2,z-5.6,13.2,.26);
  }
  // Lane-direction arrows make the empty southern approach read as a road.
  for(const z of [-203,-151,-106,86])for(const x of [-23,-9,9,23]){
    mark(roadWhite,x,z,.17,2.4);
    mark(roadWhite,x-.38,z-.95,.16,1.05,-.65);
    mark(roadWhite,x+.38,z-.95,.16,1.05,.65);
  }
  const roadPlane=new THREE.PlaneGeometry(1,1);roadPlane.rotateX(-Math.PI/2);
  for(const [material,matrices] of roadMarks){
    const mesh=new THREE.InstancedMesh(roadPlane,material,matrices.length);
    mesh.name=material.name;matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);
  }
  const placements=[];
  for(const side of [-1,1])for(const [index,z] of [90,58,14,-16,-58,-97,-133,-174,-212].entries())placements.push([side*34.8,z,.78+(index%3)*.075]);
  for(const z of [-68,-53,62])placements.push([0,z,.67]);
  const trees=createJacarandas(root,placements,{name:'Buenos Aires / jacarandas de la avenida',avoidTrack:false,radialSegments:8,rootSpread:.5,rootFlareHeight:.6});
  const box=new THREE.BoxGeometry(1,1,1),batches=new Map(),temp=new THREE.Object3D();
  const iron=new THREE.MeshStandardMaterial({name:'Veredas / desagues de hierro',color:0x253139,metalness:.6,roughness:.68});
  const concrete=new THREE.MeshStandardMaterial({name:'Veredas / marcos de granito',color:0x7c837f,roughness:.9});
  function block(material,x,y,z,w,h,d){
    if(!batches.has(material))batches.set(material,[]);
    temp.position.set(x,y,z);temp.rotation.set(0,0,0);temp.scale.set(w,h,d);temp.updateMatrix();batches.get(material).push(temp.matrix.clone());
  }
  for(const side of [-1,1]){
    for(const [z,depth,edge] of [[-60,38,30.55],[26,106,30.55],[89.5,21,30.55],[-154.5,151,30.55]]){
      for(let at=z-depth/2+.7;at<z+depth/2;at+=1.5)block(iron,side*edge,.06,at,.22,.105,.018);
    }
    for(const z of [89,52,5,-57,-101,-145,-191,-222]){
      const edge=30.55,x=side*(edge-.5);
      block(concrete,x,.005,z,.78,.035,1.65);
      block(iron,x,.027,z,.64,.026,1.48);
      for(let i=0;i<9;i++)block(concrete,x,.045,z-.64+i*.16,.59,.025,.035);
      // Flush utility covers stay on the walk, outside the combat corridor.
      block(iron,side*32.1,.042,z+4,.82,.022,.82);
      block(concrete,side*32.1,.058,z+4,.7,.014,.7);
      for(const shift of [-.24,0,.24])block(iron,side*32.1+shift,.069,z+4,.016,.008,.63);
    }
  }
  for(const [material,matrices]of batches){
    const mesh=new THREE.InstancedMesh(box,material,matrices.length);mesh.name=material.name;
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
  }
  // Soft canopy grounding adds depth without another shadow-casting light.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,6,64,64,63);
  g.addColorStop(0,'#0000008c');g.addColorStop(.4,'#00000048');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,128,128);
  const shadowMap=new THREE.CanvasTexture(canvas),shadowMat=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.42,depthWrite:false});
  const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),shadowMat,placements.length);shadows.name='Arbolado / sombras de contacto';
  placements.forEach(([x,z,s],i)=>{temp.position.set(x,.028,z);temp.rotation.set(-Math.PI/2,0,0);temp.scale.set(6*s,5*s,1);temp.updateMatrix();shadows.setMatrixAt(i,temp.matrix);});
  shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();root.add(shadows);
  root.userData.treeCount=trees.trees.length;
  return {root,paving,update(time){trees.update(time);},dispose(){root.removeFromParent();disposeObjects([root]);owned.forEach(resource=>resource.dispose());}};
}
