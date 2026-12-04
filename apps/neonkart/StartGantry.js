import * as THREE from 'three';
import { paintRallyLedSign } from './RallyLedSign.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { sampleTrack, TRACK_WIDTH } from './track.js';

function metalTexture() {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d'),pixels=c.createImageData(512,512);let seed=2019;
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=153+(seed>>>28)-8+Math.sin(y*2.1)*5;
    pixels.data.set([v,v+3,v+5,255],(y*512+x)*4);
  }c.putImageData(pixels,0,0);
  for(let i=0;i<180;i++){c.strokeStyle=i%3?'#d8e1e519':'#242d3625';c.lineWidth=.5;c.beginPath();const x=i*137%512,y=i*53%512;c.moveTo(x,y);c.lineTo(x+12+i%48,y+.3);c.stroke();}
  const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
function panelTexture(infernal,space=false,cemetery=false,glacier=false,iguazu=false,sevenLakes=false,tutorial=false,casaRosada=false) {
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=256;
  const accent=sevenLakes?'#bdeac9':iguazu?'#9ef8d2':glacier?'#a4f5ff':cemetery?'#a9e6c9':space?'#d1a3ff':infernal?'#ffb86b':'#83f1e9';
  const title=casaRosada?'CASA ROSADA':tutorial?'ESCUELA NEON':sevenLakes?'SIETE LAGOS':iguazu?'IGUAZU':glacier?'GLACIAR':cemetery?'RECOLETA':space?'ORBITA FINAL':infernal?'INFRAMUNDO':'9 DE JULIO';
  const number=casaRosada?'01':tutorial?'00':sevenLakes?'08':iguazu?'05':glacier?'04':cemetery?'03':space?'13':infernal?'14':'02';
  paintRallyLedSign(canvas.getContext('2d'),canvas.width,canvas.height,{
    title,number,accent,subtitle:tutorial?'PRACTICA / PRIMEROS PASOS':'LARGADA / META',
    series:tutorial?'ESCUELA DE PILOTOS':'GRAND PRIX'
  });
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function towerTexture(infernal,space=false,cemetery=false,glacier=false,iguazu=false,sevenLakes=false,tutorial=false,casaRosada=false) {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;const c=canvas.getContext('2d');
  c.fillStyle='#111d27';c.fillRect(0,0,256,512);c.strokeStyle=space?'#b48bde':infernal?'#c58955':'#6fc6d2';c.lineWidth=3;c.strokeRect(10,10,236,492);
  c.fillStyle='#a5b6be';c.font='bold 20px Arial';c.textAlign='center';c.fillText('NEONKART',128,51);
  c.fillStyle=space?'#d1a3ff':infernal?'#ffba78':'#9ff4ea';c.font='900 104px Arial';c.fillText(casaRosada?'01':tutorial?'00':sevenLakes?'08':iguazu?'05':glacier?'04':cemetery?'03':space?'13':infernal?'14':'02',128,173);
  c.font='bold 23px Arial';c.fillText(tutorial?'ESCUELA':'START',128,213);c.fillText(tutorial?'NEON':'/ FINISH',128,245);
  c.strokeStyle='#607989';c.beginPath();c.moveTo(38,273);c.lineTo(218,273);c.stroke();
  for(let i=0;i<7;i++){c.fillStyle=i%3?'#41505e':'#9eb0b8';c.fillRect(40,300+i*15,176-(i%3)*26,5);}
  c.fillStyle='#e1b170';c.font='bold 17px Arial';c.fillText('TIMING / ONLINE',128,453);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
function cutPanel(width,height,depth,cut=.22) {
  const shape=new THREE.Shape(),w=width/2,h=height/2;
  shape.moveTo(-w+cut,-h);shape.lineTo(w-cut,-h);shape.lineTo(w,-h+cut);shape.lineTo(w,h-cut);shape.lineTo(w-cut,h);shape.lineTo(-w+cut,h);shape.lineTo(-w,h-cut);shape.lineTo(-w,-h+cut);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelThickness:.035,bevelSize:.035});geometry.translate(0,0,-depth/2);return geometry;
}
function batchDetails(root) {
  const groups=new Map();root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert();
  root.traverse(mesh=>{if(!mesh.isMesh||mesh.userData.gantryKeep)return;let byMaterial=groups.get(mesh.geometry);if(!byMaterial){byMaterial=new Map();groups.set(mesh.geometry,byMaterial);}if(!byMaterial.has(mesh.material))byMaterial.set(mesh.material,[]);byMaterial.get(mesh.material).push(mesh);});
  for(const [geometry,materials] of groups)for(const [material,meshes] of materials){
    if(meshes.length<3)continue;const batch=new THREE.InstancedMesh(geometry,material,meshes.length);batch.name='Gantry / detalle agrupado';batch.castShadow=true;batch.receiveShadow=true;
    meshes.forEach((mesh,index)=>{batch.setMatrixAt(index,new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld));mesh.removeFromParent();});batch.instanceMatrix.needsUpdate=true;root.add(batch);
  }
}
export function createStartGantry(parent,{infernal=false,space=false,cemetery=false,glacier=false,iguazu=false,sevenLakes=false,tutorial=false,casaRosada=false}={}) {
  const root=new THREE.Group();root.name=space?'NeonKart / portal orbital':infernal?'NeonKart / portal de largada infernal':'NeonKart / arco de largada';
  const start=sampleTrack(0);root.position.copy(start.position);root.rotation.y=start.heading;parent.add(root);
  const width=TRACK_WIDTH,post=width/2+1.3,span=post*2,cy=infernal?6.75:6.7,screenW=span-1.4,screenH=screenW/8;
  const map=metalTexture(),panel=panelTexture(infernal,space,cemetery,glacier,iguazu,sevenLakes,tutorial,casaRosada),tower=towerTexture(infernal,space,cemetery,glacier,iguazu,sevenLakes,tutorial,casaRosada);
  const metal=new THREE.MeshStandardMaterial({color:0xb1bdc4,map,bumpMap:map,bumpScale:.045,metalness:.72,roughness:.36});
  const armor=new THREE.MeshStandardMaterial({color:infernal?0x625c59:0x607688,map,bumpMap:map,bumpScale:.07,metalness:.62,roughness:.47,emissive:0x16191d,emissiveIntensity:.18});
  const dark=new THREE.MeshStandardMaterial({color:0x0d1721,roughness:.67,metalness:.35});
  const trim=new THREE.MeshStandardMaterial({color:infernal?0xc8955c:0xc0cbd1,map,metalness:.72,roughness:.32});
  const accent=new THREE.MeshBasicMaterial({color:sevenLakes?0xbdeac9:iguazu?0x80f6c4:glacier?0x92f2ff:cemetery?0x9de9c7:space?0xb4eaff:infernal?0xffab65:0x8df5ed,toneMapped:false});
  const secondary=new THREE.MeshBasicMaterial({color:sevenLakes?0xffd97b:iguazu?0xffd585:glacier?0xa9b9ff:cemetery?0xb999f4:space?0xc979ff:infernal?0xff6034:0xf27dcb,toneMapped:false});
  const paint=new THREE.MeshStandardMaterial({color:0xf3e3c5,map,roughness:.83,metalness:.12,emissive:0x5c5142,emissiveIntensity:.2});
  const display=new THREE.MeshBasicMaterial({map:panel,toneMapped:false}),labels=new THREE.MeshBasicMaterial({map:tower,toneMapped:false});
  const box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(1,1,1,10),round=new RoundedBoxGeometry(1,1,1,2,.08),plane=new THREE.PlaneGeometry(1,1),bolts=new THREE.CylinderGeometry(.065,.065,.045,6);
  const solids=[];
  function part(material,x,y,z,w,h,d,solid=false,rounded=false){const mesh=new THREE.Mesh(rounded?round:box,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);if(solid){solids.push(mesh);mesh.userData.gantryKeep=true;}return mesh;}
  function strut(a,b,radius=.07,material=metal){const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),mesh=new THREE.Mesh(cylinder,material);mesh.position.copy(from).add(to).multiplyScalar(.5);mesh.scale.set(radius,from.distanceTo(to),radius);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.sub(from).normalize());root.add(mesh);}
  function bolt(x,y,z){const mesh=new THREE.Mesh(bolts,trim);mesh.position.set(x,y,z);mesh.rotation.x=Math.PI/2;root.add(mesh);}
  const towerHeight=cy-.2;
  for(const side of [-1,1]){
    const x=side*post;
    part(dark,x,.23,0,2.25,.46,2.9,true,true);part(trim,x,.48,0,2.12,.11,2.7);
    part(armor,x,towerHeight/2+.55,0,1.5,towerHeight,1.7,true,true);
    for(const edge of [-1,1])part(metal,x+edge*.79,towerHeight/2+.55,0,.12,towerHeight+.1,1.9);
    for(const face of [-1,1]){
      part(dark,x,3.4,face*.91,1.25,5.3,.14,true,true);
      for(const edge of [-1,1]){
        part(trim,x+edge*.6,3.4,face*1.02,.07,5.28,.09);
        for(let band=0;band<3;band++)part(edge===side?secondary:accent,x+edge*.48,1.9+band*1.45,face*1.05,.065,1.2,.065);
      }
      const plaque=new THREE.Mesh(plane,labels);plaque.scale.set(.76,1.52,1);plaque.position.set(x,4.8,face*1.001);if(face<0)plaque.rotation.y=Math.PI;root.add(plaque);
      for(let i=0;i<7;i++)part(metal,x,2.25+i*.13,face*1.01,.68,.045,.09).rotation.x=face*-.24;
      for(let i=0;i<4;i++)part(trim,x,1.15+i*.18,face*1.015,.78,.075,.04).rotation.z=side*.27;
      for(const y of [.74,3.3,5.72,cy-.15])for(const edge of [-1,1])bolt(x+edge*.67,y,face*1.08);
    }
    part(armor,x,cy+.28,0,1.85,.28,2.05,true,true);part(accent,x,cy+.45,0,1.65,.065,1.78);
    // The side stays outside the road's collision boundary.
    strut([x+side*.7,.6,.75],[x+side*1.15,cy-1.3,-.7],.14,armor);
    part(trim,x,cy+.78,0,1.12,.42,1.35,false,true);
    part(dark,x,cy+1.05,0,1.35,.15,1.55);
  }
  const frame=new THREE.Mesh(cutPanel(span+.3,screenH+.6,1.18,.26),trim);frame.position.y=cy;frame.castShadow=true;frame.receiveShadow=true;frame.userData.gantryKeep=true;root.add(frame);solids.push(frame);
  const housing=new THREE.Mesh(cutPanel(span-.02,screenH+.35,1.25,.23),armor);housing.position.y=cy;root.add(housing);
  // A structural truss on top and behind the display, visible from orbit view.
  const top=cy+screenH/2+.5;
  for(const z of [-.65,.65]){
    part(metal,0,top,z,span,.11,.11);part(armor,0,top+.48,z,span,.11,.11);
    const cells=Math.ceil(span/1.7);
    for(let i=0;i<cells;i++){const a=-span/2+i*span/cells,b=a+span/cells;strut([a,top,z],[b,top+.48,z],.045);strut([a,top+.48,z],[b,top,z],.045);}
  }
  part(dark,0,cy-screenH/2-.34,0,span,.24,1.55);
  for(const face of [-1,1]){
    const screen=new THREE.Mesh(plane,display);screen.scale.set(screenW,screenH,1);screen.position.set(0,cy,face*.69);if(face<0)screen.rotation.y=Math.PI;root.add(screen);
    part(accent,0,cy-screenH/2-.31,face*.81,span-1,.045,.065);
    part(secondary,0,cy+screenH/2+.23,face*.66,span-1,.045,.065);
    for(let i=0;i<16;i++){const x=(i-7.5)*(span-1)/16;part(i%4===0?secondary:accent,x,top+.49,face*.72,.55,.035,.06);}
    for(const side of [-1,1])for(const y of [cy-screenH/2,cy,cy+screenH/2])bolt(side*(span/2-.2),y,face*.69);
    for(const x of [-span*.32,span*.32]){const l=part(accent,x,cy-screenH/2-.5,face*.35,.72,.055,.3);l.rotation.x=face*.25;}
  }
  const lightY=cy-screenH/2-.83;
  part(armor,0,lightY,0,4.35,.75,1.1,true,true);part(trim,0,lightY+.39,0,4.5,.07,1.3);
  const lamps=[],lensGeo=new THREE.SphereGeometry(.225,18,12),bezelGeo=new THREE.TorusGeometry(.29,.055,6,24);
  for(const face of [-1,1])for(let i=0;i<3;i++){
    part(dark,(i-1)*1.15,lightY,face*.57,.84,.6,.1,false,true);
    const lens=new THREE.Mesh(lensGeo,new THREE.MeshBasicMaterial({color:0x152126,toneMapped:false}));lens.position.set((i-1)*1.15,lightY,face*.64);lens.scale.z=.42;lens.userData.gantryKeep=true;lens.userData.lightIndex=i;lens.name=`Largada / luz ${i+1}`;root.add(lens);lamps.push(lens);
    const bezel=new THREE.Mesh(bezelGeo,metal);bezel.position.copy(lens.position);root.add(bezel);
  }
  // High-contrast timing stripe stays on the actual checkpoint in both circuits.
  const columns=Math.round(width),cell=width/columns;
  part(dark,0,.025,.7,width, .02,2.75);
  for(let row=0;row<3;row++)for(let col=0;col<columns;col++)part((row+col)%2?dark:paint,(col-(columns-1)/2)*cell,.043,-.12+row*.8,cell-.025,.012,.77);
  for(const z of [-.65,2.06])part(trim,0,.045,z,width,.018,.045);
  for(const side of [-1,1]){part(accent,side*(width/2-.35),.063,.7,.12,.018,2.1);for(let i=0;i<4;i++)part(paint,side*(width/2-1.3),.033,5+i*4,.9,.014,.13);}
  const wash=new THREE.PointLight(infernal?0xffbc82:0xa1e5ff,infernal?140:85,30,2);wash.position.set(0,lightY-.45,1.4);root.add(wash);
  const rim=new THREE.PointLight(infernal?0x76b5dd:0xf299d0,70,30,2);rim.position.set(0,cy+1,-1.8);root.add(rim);
  batchDetails(root);
  return {root,solids,lamps,update(time,racing,countdown=null){
    for(const lamp of lamps){const waiting=countdown!==null,lit=waiting?lamp.userData.lightIndex<4-countdown:racing;lamp.material.color.setHex(lit?(waiting?0xff6852:0x8affc0):0x152126);lamp.userData.lit=lit;}
    secondary.color.setHex(space?0xc979ff:infernal?0xff6034:0xf27dcb).multiplyScalar(.9+Math.sin(time*1.8)*.1);
  }};
}
