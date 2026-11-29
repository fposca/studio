import * as THREE from 'three';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

export function buildHarborRoadDetails({root,geo,mat,canvas,rand,inst,boxGeo,cylinderGeo,stone,dark,white}) {
  const curb=mat(new THREE.MeshStandardMaterial({color:0xb9bbb0,roughness:.86}));
  const rubber=mat(new THREE.MeshBasicMaterial({color:0x111c25,transparent:true,opacity:.14,depthWrite:false}));
  const grate=mat(new THREE.MeshStandardMaterial({color:0x18272d,metalness:.66,roughness:.72}));
  const lidMap=canvas(512,512,(c,w,h)=>{
    c.fillStyle='#424d50';c.fillRect(0,0,w,h);c.strokeStyle='#15272c';c.lineWidth=8;
    for(let r=90;r<=245;r+=26){c.beginPath();c.arc(w/2,h/2,r,0,Math.PI*2);c.stroke();}
    c.lineWidth=5;for(let i=0;i<20;i++){const a=i*Math.PI/10;c.beginPath();c.moveTo(256+Math.cos(a)*95,256+Math.sin(a)*95);c.lineTo(256+Math.cos(a)*240,256+Math.sin(a)*240);c.stroke();}
    c.fillStyle='#7a8585';c.textAlign='center';c.font='bold 32px Arial';c.fillText('PM',256,266);
  });
  const lidMat=mat(new THREE.MeshStandardMaterial({map:lidMap,bumpMap:lidMap,bumpScale:.03,metalness:.55,roughness:.7}));
  const lidGeo=geo(new THREE.CircleGeometry(.68,40).rotateX(-Math.PI/2));
  const flat=geo(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const count=Math.ceil(TRACK_LENGTH/2.45);
  for(let i=0;i<count;i++)for(const side of [-1,1]){
    const p=sampleTrack(i/count,side*(TRACK_WIDTH/2+.35));
    inst(boxGeo,curb,p.position.x,.005,p.position.z,.55,.27,2.39,p.heading);
    if(i%14===0){
      const p=sampleTrack(i/count,side*(TRACK_WIDTH/2-.8));
      inst(boxGeo,stone,p.position.x,.006,p.position.z,.95,.028,1.7,p.heading);
      inst(boxGeo,grate,p.position.x,.025,p.position.z,.74,.016,1.48,p.heading);
      for(let slit=-4;slit<=4;slit++){
        const q=sampleTrack(i/count+slit*.15/TRACK_LENGTH,side*(TRACK_WIDTH/2-.8));
        inst(boxGeo,curb,q.position.x,.036,q.position.z,.69,.01,.048,q.heading);
      }
    }
  }
  for(const progress of [.045,.14,.29,.4,.56,.73,.88]){
    const at=sampleTrack(progress,8.7);inst(lidGeo,lidMat,at.position.x,.023,at.position.z,1,1,1,at.heading);
  }
  // Short, irregular wheel marks follow the actual road curve rather than crossing it.
  for(const progress of [.16,.3,.45,.62,.79,.91])for(const lane of [-4.2,-2.8])for(let i=0;i<30;i++){
    const at=sampleTrack(progress+i*.54/TRACK_LENGTH,lane+Math.sin(i*.07)*.2);
    inst(flat,rubber,at.position.x,.024,at.position.z,.13+rand()*.07,1,.56,at.heading);
  }
  // Thin repaired cracks are grouped into one draw and stay below all gameplay objects.
  const crackVertices=[];
  for(let i=0;i<38;i++){
    const progress=(i*.6180339)%1,lane=(rand()-.5)*22;
    let p=sampleTrack(progress,lane).position;
    for(let k=0;k<5;k++){
      const q=sampleTrack(progress+(k+1)*.29/TRACK_LENGTH,lane+Math.sin(k*1.7+i)*.4).position;
      crackVertices.push(p.x,.018,p.z,q.x,.018,q.z);p=q;
    }
  }
  const cracks=geo(new THREE.BufferGeometry());cracks.setAttribute('position',new THREE.Float32BufferAttribute(crackVertices,3));
  const seams=new THREE.LineSegments(cracks,mat(new THREE.LineBasicMaterial({color:0x15272e,transparent:true,opacity:.38})));
  seams.name='Asfalto / juntas y reparaciones';root.add(seams);
  // Painted grid boxes and direction arrows give the long, wide road a readable scale.
  for(let i=0;i<6;i++)for(const side of [-1,1]){
    const t=1-(11+i*7)/TRACK_LENGTH,lane=side*3.7,p=sampleTrack(t,lane);
    inst(boxGeo,white,p.position.x,.019,p.position.z,3,.012,.12,p.heading);
    for(const edge of [-1,1]){const q=sampleTrack(t-1.2/TRACK_LENGTH,lane+edge*1.44);inst(boxGeo,white,q.position.x,.019,q.position.z,.1,.012,2.4,q.heading);}
  }
  const arrow=new THREE.Shape();arrow.moveTo(-.2,-2);arrow.lineTo(.2,-2);arrow.lineTo(.2,.3);arrow.lineTo(.8,.3);arrow.lineTo(0,1.5);arrow.lineTo(-.8,.3);arrow.lineTo(-.2,.3);arrow.closePath();
  const arrowGeo=geo(new THREE.ShapeGeometry(arrow).rotateX(-Math.PI/2));
  for(const progress of [.08,.24,.39,.56,.72,.87])for(const lane of [-5,5]){
    const p=sampleTrack(progress,lane);inst(arrowGeo,white,p.position.x,.02,p.position.z,1,1,1,p.heading);
  }
  // Timber pontoons and individual planks clarify the small marina inside the first dock.
  const timber=mat(new THREE.MeshStandardMaterial({color:0x8a7456,roughness:.9}));
  for(const x of [-72,70]){
    inst(boxGeo,dark,x,-.7,-101,2.6,.3,81);
    for(let z=-140;z<-60;z+=.6)inst(boxGeo,timber,x,-.46,z,2.55,.18,.55);
    for(const z of [-130,-101,-66]){
      const side=x<0?1:-1,center=x+side*14;
      inst(boxGeo,dark,center,-.73,z,28,.3,2.3);
      for(let i=0;i<46;i++)inst(boxGeo,timber,x+side*(i*.6),-.46,z,.55,.18,2.3);
      for(const offset of [3,25]){inst(cylinderGeo,dark,x+side*offset,-.34,z,.13,.62,.13);}
    }
  }
}
