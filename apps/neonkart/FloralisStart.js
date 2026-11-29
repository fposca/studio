import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';

export function buildFloralisStart({ instanceMatrix, beam, box, plane, cylinder, geo, mesh, mat, canvas, stone, marble, dark, white, gold }) {
  const start = sampleTrack(0), pose = new THREE.Matrix4().makeRotationY(start.heading); pose.setPosition(start.position);
  const object = new THREE.Object3D(), combined = new THREE.Matrix4();
  const put = (g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0) => {
    object.position.set(x,y*.85,z);object.rotation.set(rx,ry,rz);object.scale.set(w,h*.85,d);object.updateMatrix();
    instanceMatrix(g,m,combined.multiplyMatrices(pose,object.matrix));
  };
  const block = (m,x,y,z,w,h,d) => put(box,m,x,y,z,w,h,d);
  const steel=mat(new THREE.MeshStandardMaterial({color:0x646a68,metalness:.62,roughness:.58}));
  const aluminium=mat(new THREE.MeshStandardMaterial({color:0xa5ada9,metalness:.68,roughness:.43}));
  const rubber=mat(new THREE.MeshStandardMaterial({color:0x141d23,roughness:.94}));
  const panelMap=canvas(512,512,(c,w,h)=>{
    const bg=c.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#35464b');bg.addColorStop(.5,'#19282f');bg.addColorStop(1,'#283a3e');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++){c.fillStyle=i%2?'#ffffff08':'#0000000a';c.fillRect(i*31.7%w,i*73.9%h,24,1);}
    c.strokeStyle='#0b171cd9';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14);c.strokeStyle='#b0bdb336';c.lineWidth=2;c.strokeRect(13,13,w-26,h-26);
    for(const x of [28,w-28])for(const y of [28,h-28]){c.fillStyle='#97a9ab';c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();c.fillStyle='#273b40';c.fillRect(x-3,y-1,6,2);}
  });
  const panels=mat(new THREE.MeshStandardMaterial({map:panelMap,bumpMap:panelMap,bumpScale:.008,roughness:.65,metalness:.38}));
  const strut = (from,to,width) => beam(steel,new THREE.Vector3(from[0],from[1]*.85,from[2]).applyMatrix4(pose),new THREE.Vector3(to[0],to[1]*.85,to[2]).applyMatrix4(pose),width);
  const led=mat(new THREE.MeshBasicMaterial({color:0xb4f4ea,toneMapped:false}));
  const lampWhite=mat(new THREE.MeshBasicMaterial({color:0xf1e9d0,toneMapped:false}));
  const edge=TRACK_WIDTH/2+1.65, ring=geo(new THREE.TorusGeometry(1,.07,6,28));
  const bolts=geo(new THREE.CylinderGeometry(1,1,1,6));
  const badge=mat(new THREE.MeshBasicMaterial({toneMapped:false,map:canvas(256,512,(c,w,h)=>{
    c.fillStyle='#13262e';c.fillRect(0,0,w,h);c.textAlign='center';c.strokeStyle='#b8ccba';c.lineWidth=4;c.strokeRect(13,13,w-26,h-26);
    c.fillStyle='#d6c289';c.font='bold 104px Arial';c.fillText('08',w/2,145);c.fillStyle='#c8e2dc';c.font='21px Arial';c.fillText('RECOLETA',w/2,192);
    c.fillStyle='#83c6bc';c.font='bold 23px Arial';c.fillText('RACE',w/2,330);c.fillText('CONTROL',w/2,360);
    for(let i=0;i<7;i++){c.fillStyle=i<5?'#b0e7d1':'#344e51';c.fillRect(35+i*28,420,20,9);}
  })}));

  for(const side of [-1,1]) {
    const x=side*edge;
    block(stone,x,.25,0,2.65,.5,3.7);block(marble,x,.56,0,2.32,.16,3.35);block(rubber,x,.68,0,1.9,.12,2.8);
    for(const dx of [-.7,.7])for(const dz of [-.96,.96]){
      block(aluminium,x+dx,.79,dz,.48,.12,.48);put(bolts,steel,x+dx,.92,dz,.13,.19,.13);
      block(steel,x+dx,3.92,dz,.22,6.5,.22);
    }
    for(let y=1.15;y<6.5;y+=1.1)for(const z of [-.96,.96]){
      strut([x-.7,y,z],[x+.7,y+1.05,z],.1);
      block(aluminium,x-.7,y,z,.36,.28,.12);block(aluminium,x+.7,y+1.05,z,.36,.28,.12);
    }
    for(let j=0;j<4;j++)block(panels,x,1.48+j*1.37,0,1.16,1.31,1.65);
    for(const face of [-1,1]){
      put(plane,badge,x,3.76,face*.842,.9,2.15,1,0,face<0?Math.PI:0);
      for(let j=0;j<8;j++){
        block(rubber,x-side*.61,1.24+j*.67,face*.86,.16,.56,.1);
        block(led,x-side*.61,1.24+j*.67,face*.925,.065,.43,.025);
      }
      for(let j=0;j<7;j++)block(aluminium,x,1.13+j*.105,face*.86,.77,.04,.08);
      block(gold,x+side*.62,3.6,face*.88,.075,5.4,.08);
    }
    // Braced electrical cabinets and service conduits on the outside of the piers.
    block(panels,x+side*.91,2.08,0,.44,1.62,1.18);
    block(steel,x+side*.96,4.55,.48,.075,3.2,.075);
    block(steel,x+side*.96,4.55,-.48,.075,3.2,.075);
    block(aluminium,x,6.28,0,2.1,.22,2.55);
    block(panels,x,7.55,0,2.4,2.3,2.65);
    for(const face of [-1,1])for(let j=0;j<6;j++)block(aluminium,x,6.88+j*.23,face*1.35,1.55,.07,.08);
  }

  // Four rails, cross braces, a service deck and the underside remain real geometry.
  for(const y of [6.4,8.65])for(const z of [-1.05,1.05])block(steel,0,y,z,edge*2,.23,.24);
  for(let x=-edge;x<edge;x+=1.7){
    for(const z of [-1.05,1.05])strut([x,6.4,z],[Math.min(x+1.7,edge),8.65,z],.1);
    block(steel,x,6.4,0,.12,.14,2.2);
    strut([x,8.65,-1.05],[Math.min(x+1.7,edge),8.65,1.05],.08);
  }
  block(panels,0,6.31,0,edge*2-1.3,.14,2.48);
  for(let x=-edge+1.2;x<edge;x+=2.4){
    block(rubber,x,6.225,0,1.5,.04,1.6);
    for(const z of [-.68,.68])block(aluminium,x,6.19,z,1.28,.035,.07);
  }

  const map=canvas(3072,384,(c,w,h)=>{
    const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#263c43');bg.addColorStop(.4,'#132b33');bg.addColorStop(1,'#07171f');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.fillStyle='#99dbd110';for(let x=8;x<w;x+=9)for(let y=8;y<h;y+=9)c.fillRect(x,y,1.5,1.5);
    c.strokeStyle='#698b8c';c.lineWidth=3;c.strokeRect(19,19,w-38,h-38);
    c.strokeStyle='#d6c18d';c.lineWidth=5;
    for(const x of [21,w-21]){c.beginPath();c.moveTo(x,90);c.lineTo(x,22);c.lineTo(x+(x<w/2?80:-80),22);c.stroke();}
    c.fillStyle='#29484c';c.fillRect(295,45,3,h-90);c.fillRect(w-455,45,3,h-90);
    c.textAlign='left';c.fillStyle='#ddca93';c.font='bold 133px Arial';c.fillText('08',65,204);
    c.fillStyle='#a6c5c3';c.font='25px Arial';c.fillText('RECOLETA',69,255);c.font='17px Arial';c.fillText('ARG  /  CIRCUITO',69,295);
    c.textAlign='center';c.font='bold 153px Arial';c.shadowColor='#b3d9d849';c.shadowBlur=14;
    const ink=c.createLinearGradient(0,100,0,240);ink.addColorStop(0,'#ffffff');ink.addColorStop(.55,'#d6e8e1');ink.addColorStop(1,'#9cb9b9');
    c.fillStyle=ink;c.fillText('FLORALIS',w/2-30,235);c.shadowBlur=0;
    c.font='bold 23px Arial';c.fillStyle='#d7bc82';c.fillText('GRAN PREMIO  /  BUENOS AIRES',w/2-30,76);
    c.font='26px Arial';c.fillStyle='#9ebebc';c.fillText('PLAZA DE LAS NACIONES UNIDAS',w/2-30,301);
    for(const side of [-1,1])for(let i=0;i<5;i++){
      c.strokeStyle=i===4?'#e1c98a':'#3e6c70';c.lineWidth=5;const x=w/2-30+side*(690+i*37);
      c.beginPath();c.moveTo(x,143);c.lineTo(x+side*22,183);c.lineTo(x,223);c.stroke();
    }
    c.textAlign='right';c.fillStyle='#e6d09b';c.font='bold 48px Arial';c.fillText('NEONKART',w-62,127);
    c.fillStyle='#d1e7e3';c.font='28px Arial';c.fillText('SALIDA / META',w-62,176);
    c.fillStyle='#8ab7ad';c.font='19px Arial';c.fillText('TIMING SYSTEM  /  ONLINE',w-62,214);
    for(let i=0;i<12;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#dce8df':'#344d50';c.fillRect(w-300+i*19,252+j*20,18,19);}
  });
  const signMaterial=mat(new THREE.MeshBasicMaterial({map,toneMapped:false})), lamps=[];
  const lensMap=canvas(128,128,(c,w,h)=>{
    c.fillStyle='#263637';c.fillRect(0,0,w,h);
    for(let x=8;x<w;x+=11)for(let y=8;y<h;y+=11){
      c.fillStyle='#e5fff2';c.beginPath();c.arc(x,y,3.8,0,Math.PI*2);c.fill();
      c.fillStyle='#ffffff';c.beginPath();c.arc(x-1,y-1,1.5,0,Math.PI*2);c.fill();
    }
  });
  const lensGeometry=geo(new THREE.CircleGeometry(1,32));
  for(const face of [-1,1]){
    const fy=face<0?Math.PI:0;
    block(rubber,0,7.55,face*1.19,edge*2-1.6,2.3,.28);
    for(const y of [6.37,8.73]){
      block(aluminium,0,y,face*1.39,edge*2-1.35,.1,.2);
      block(steel,0,y+(y>7?.06:-.06),face*1.29,edge*2-1.25,.08,.32);
    }
    block(led,0,8.78,face*1.5,edge*2-2,.035,.025);
    put(plane,signMaterial,0,7.55,face*1.35,edge*2-1.85,2.12,1,0,fy);
    for(let x=-edge+1.5;x<edge-1;x+=1.25)for(const y of [6.44,8.66])put(bolts,aluminium,x,y,face*1.51,.055,.04,.055,Math.PI/2);
    block(panels,0,5.8,face*.98,6.35,1.12,.68);
    block(aluminium,0,5.21,face*1.1,6.45,.08,.9);
    for(let i=0;i<3;i++){
      const x=(i-1)*1.7;
      put(cylinder,rubber,x,5.83,face*1.39,.46,.37,.46,Math.PI/2);
      put(ring,aluminium,x,5.83,face*1.59,.42,.49,1);
      block(steel,x,6.35,face*1.6,1.04,.07,.75);
      for(const side of [-1,1])block(steel,x+side*.51,6.15,face*1.55,.055,.42,.65);
      const bulb=mesh(lensGeometry,mat(new THREE.MeshBasicMaterial({map:lensMap,color:0x263944,toneMapped:false})),'Floralis / semáforo LED');
      bulb.position.set(x,5.83*.85,face*1.63).applyMatrix4(pose);bulb.rotation.y=start.heading+fy;bulb.scale.set(.36,.36,1);bulb.userData.index=i;lamps.push(bulb);
    }
    // Compact photo-finish cameras and floodlights flank the display.
    for(const side of [-1,1]){
      const x=side*(edge-2.2);
      block(steel,x,8.99,face*.75,.12,.46,.12);
      block(panels,x,9.22,face*.8,.78,.36,.92);
      put(cylinder,rubber,x,9.2,face*1.34,.13,.2,.13,Math.PI/2);
      put(lensGeometry,led,x,9.2,face*1.45,.085,.1,1,0,fy);
      block(rubber,x,6.1,face*1.35,1.3,.23,.56);
      block(lampWhite,x,5.98,face*1.54,1.08,.055,.12);
    }
  }
  for(let row=0;row<3;row++)for(let i=0;i<32;i++)block((i+row)%2?white:dark,(i-15.5)*TRACK_WIDTH/32,.011,row*.7-.7,TRACK_WIDTH/32-.015,.018,.68);
  for(const z of [-1.22,1.22])block(gold,0,.025,z,TRACK_WIDTH,.02,.1);
  for(let row=0;row<4;row++)for(const side of [-1,1]){
    block(white,side*4.8,.02,5+row*5,3.1,.02,.1);
    for(const dx of [-1.5,1.5])block(white,side*4.8+dx,.02,5.5+row*5,.1,.02,1.1);
  }
  return {lamps,led};
}
