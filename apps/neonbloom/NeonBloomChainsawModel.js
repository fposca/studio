import * as THREE from 'three';
import { combatBuilder } from '../neonkart/kartCombatGeometry.js';

const GUIDE_BAR_LENGTH=.98,GUIDE_BAR_RADIUS=.078;

function chainsawAtlas(keep) {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');let seed=513;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const steel=c.createLinearGradient(0,0,0,256);
  steel.addColorStop(0,'#7e8584');steel.addColorStop(.2,'#c6cbc7');steel.addColorStop(.51,'#d6d8cf');steel.addColorStop(.84,'#b1b8b4');steel.addColorStop(1,'#6e7978');
  c.fillStyle=steel;c.fillRect(0,0,1024,256);
  for(let i=0;i<1300;i++){
    c.strokeStyle=i%3?'rgba(45,55,54,.055)':'rgba(255,255,240,.15)';c.lineWidth=.4+random()*.6;
    const x=random()*1024,y=random()*256;c.beginPath();c.moveTo(x,y);c.lineTo(x+20+random()*200,y+(random()-.5)*3);c.stroke();
  }
  // Keep the engraving's proportions on the longer guide bar.
  c.save();c.translate(512,0);c.scale((.616+GUIDE_BAR_RADIUS*2)/(GUIDE_BAR_LENGTH+GUIDE_BAR_RADIUS*2),1);c.translate(-512,0);
  c.fillStyle='#37413d';c.font='900 93px Arial';c.fillText('CUT / 13',240,146);
  c.font='bold 23px Arial';c.fillText('NEON INDUSTRIES',243,71);
  c.font='17px monospace';c.fillText('PRO SERIES  //  GUIDE BAR',248,181);
  c.fillStyle='#985438';c.fillRect(241,201,338,5);c.restore();
  for(let i=0;i<95;i++){
    const x=110+random()*770,y=30+random()*192;c.strokeStyle=i%2?'rgba(230,232,219,.5)':'rgba(49,57,51,.18)';
    c.lineWidth=.5+random();c.beginPath();c.moveTo(x,y);c.lineTo(x+4+random()*32,y-2-random()*4);c.stroke();
  }
  c.fillStyle='#ddd3b3';c.fillRect(0,270,490,218);
  c.fillStyle='#272c28';c.fillRect(12,282,466,52);c.fillStyle='#e6dbc1';c.font='bold 35px Arial';c.fillText('CUT-13 / PRO',29,321);
  c.fillStyle='#323831';c.font='bold 21px Arial';c.fillText('NEON INDUSTRIES',28,369);
  c.font='16px monospace';c.fillText('SERIAL NB-130247',29,401);c.fillText('INSPECT BEFORE USE',29,428);
  for(let i=0;i<70;i++)c.fillRect(30+i*5,450,1+(i%3),19);
  c.fillStyle='#e6b744';c.fillRect(520,270,240,218);c.strokeStyle='#352d1e';c.lineWidth=9;
  c.beginPath();c.moveTo(640,289);c.lineTo(548,441);c.lineTo(732,441);c.closePath();c.stroke();
  c.fillStyle='#352d1e';c.font='bold 105px Arial';c.fillText('!',623,419);
  c.font='bold 16px Arial';c.fillText('HOT SURFACE',581,473);
  c.fillStyle='#a1442d';c.fillRect(786,270,238,218);c.fillStyle='#ecdfc3';c.font='bold 38px Arial';c.fillText('STOP',846,330);
  c.font='16px monospace';c.fillText('CHAIN BRAKE',814,366);c.fillText('FUEL / OIL',824,454);
  const map=keep(new THREE.CanvasTexture(canvas));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function panelUV(geometry,region) {
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(region[0]+uv.getX(i)*region[2])/1024,1-(region[1]+(1-uv.getY(i))*region[3])/512);
  return geometry;
}

export function createBloomChainsawModel(keep,shared) {
  const paint=keep(shared.paint.clone());paint.color.setHex(0xc45b25);paint.roughness=.67;paint.metalness=.18;
  const alloy=keep(shared.steel.clone());alloy.color.setHex(0x87938e);alloy.roughness=.49;
  const steel=shared.edge,dark=shared.dark,black=shared.black,rubber=shared.grip;
  const atlas=chainsawAtlas(keep);
  const printed=keep(new THREE.MeshStandardMaterial({map:atlas,roughness:.59,metalness:.3,envMap:shared.steel.envMap,envMapIntensity:.65,side:THREE.DoubleSide}));
  const b=combatBuilder(keep);
  // Molded engine shell above a cast alloy crankcase, with actual panel seams.
  b.box([.286,.155,.356],alloy,[0,-.014,-.315],undefined,.038);
  b.box([.291,.234,.331],paint,[0,.12,-.317],undefined,.052);
  b.box([.258,.041,.298],black,[0,.221,-.302],undefined,.014);
  b.box([.245,.075,.272],paint,[0,.255,-.303],undefined,.028);
  b.box([.165,.039,.184],rubber,[0,.3,-.276],undefined,.011);
  b.box([.31,.017,.326],dark,[0,.013,-.31],undefined,.006);
  b.box([.273,.032,.305],rubber,[0,-.099,-.312],undefined,.009);
  // Cooling louvers sit in a recessed black opening, with thin raised fins.
  for(const side of [-1,1]){
    b.box([.006,.103,.154],black,[side*.145,.153,-.351],undefined,.006);
    for(let i=0;i<7;i++)b.box([.009,.007,.146],paint,[side*.15,.109+i*.015,-.351],[0,0,side*.12],.001);
    for(const z of [-.432,-.192]){
      b.part(new THREE.CylinderGeometry(.007,.007,.009,6),steel,[side*.147,.049,z],[0,0,Math.PI/2]);
      b.box([.002,.002,.008],black,[side*.153,.049,z],undefined,.0003);
    }
    b.box([.012,.013,.24],alloy,[side*.129,-.062,-.31],undefined,.002);
  }
  // Starter housing: concentric grille, pull cord, and a separate T-shaped pull grip.
  b.tube(.101,.035,dark,[-.161,.105,-.282],[0,0,Math.PI/2]);
  b.tube(.091,.009,paint,[-.181,.105,-.282],[0,0,Math.PI/2]);
  b.ring(.072,.005,rubber,[-.188,.105,-.282],[0,Math.PI/2,0]);
  b.tube(.033,.008,alloy,[-.19,.105,-.282],[0,0,Math.PI/2]);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    b.box([.006,.012,.047],black,[-.188,.105+Math.sin(a)*.059,-.282+Math.cos(a)*.059],[a,0,0],.003);
  }
  const cord=new THREE.CatmullRomCurve3([new THREE.Vector3(-.155,.17,-.185),new THREE.Vector3(-.199,.221,-.164),new THREE.Vector3(-.2,.246,-.135)]);
  b.part(new THREE.TubeGeometry(cord,10,.003,5),dark);
  b.box([.075,.025,.028],rubber,[-.2,.247,-.125],[0,.15,0],.009);
  // Front muffler, perforated heat shield and restrained heat discoloration.
  b.box([.178,.12,.054],dark,[0,.101,-.508],undefined,.012);
  b.box([.153,.094,.008],alloy,[0,.107,-.539],undefined,.006);
  for(let row=0;row<3;row++)for(let col=0;col<7;col++)b.tube(.005,.002,black,[-.057+col*.019,.082+row*.024,-.544]);
  b.tube(.016,.03,dark,[-.062,.054,-.543]);
  // Rear grip is a loop with open space for the glove, its trigger at the origin.
  const rear=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.052,-.049,-.153),new THREE.Vector3(-.052,-.1,.07),new THREE.Vector3(-.052,-.023,.139),
    new THREE.Vector3(-.052,.065,.114),new THREE.Vector3(-.052,.097,-.153),
  ]);
  b.part(new THREE.TubeGeometry(rear,32,.023,10),rubber);
  b.box([.102,.055,.163],rubber,[-.013,.056,-.023],[.12,0,0],.018);
  b.box([.033,.014,.083],paint,[-.013,.091,-.019],[.12,0,0],.004);
  b.box([.012,.046,.022],steel,[-.014,.012,-.061],[.3,0,0],.004);
  for(let i=0;i<9;i++)b.box([.104,.004,.005],dark,[-.013,.04,-.091+i*.017],[.12,0,0],.001);
  // Wraparound tubular handle and a ribbed chain-brake guard in front of the hand.
  const handle=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.147,-.044,-.413),new THREE.Vector3(-.213,.19,-.413),new THREE.Vector3(-.167,.35,-.413),
    new THREE.Vector3(.147,.35,-.413),new THREE.Vector3(.211,.21,-.413),new THREE.Vector3(.146,-.04,-.413),
  ]);
  b.part(new THREE.TubeGeometry(handle,40,.019,10),rubber);
  for(const side of [-1,1])b.box([.028,.068,.053],alloy,[side*.148,-.01,-.415],[0,0,side*.18],.004);
  b.box([.274,.103,.025],rubber,[0,.317,-.493],[.17,0,0],.012);
  for(let i=0;i<9;i++)b.box([.017,.066,.009],dark,[-.104+i*.026,.321,-.509],[.17,0,0],.003);
  for(const side of [-1,1])b.box([.022,.096,.022],rubber,[side*.124,.235,-.479],[.15,0,0],.006);
  // Oil and fuel caps, switch, clutch cover and two exposed guide-bar nuts.
  for(const z of [-.151,-.315]){
    b.tube(.031,.022,rubber,[.106,-.06,z],[Math.PI/2,0,.35]);
    b.box([.041,.007,.008],alloy,[.106,-.041,z],[0,0,.35],.002);
  }
  b.box([.029,.036,.009],black,[.087,.181,-.139],undefined,.005);
  b.box([.016,.017,.013],paint,[.087,.189,-.132],[.2,0,0],.002);
  b.box([.037,.156,.256],alloy,[.161,.035,-.344],undefined,.022);
  b.box([.041,.019,.217],dark,[.166,-.035,-.347],undefined,.005);
  for(const z of [-.291,-.391]){
    b.ring(.016,.003,steel,[.186,.047,z],[0,Math.PI/2,0]);
    b.part(new THREE.CylinderGeometry(.013,.013,.012,6),steel,[.19,.047,z],[0,0,Math.PI/2]);
    b.tube(.004,.015,dark,[.193,.047,z],[0,0,Math.PI/2]);
  }
  // Small bumper teeth at the base of the bar, stamped from one steel plate.
  for(let i=0;i<4;i++)b.part(new THREE.ConeGeometry(.016,.043,3),steel,[.092,-.056+i*.049,-.527],[-Math.PI/2,0,Math.PI/2],[.4,1,1]);
  // Restrained exposed scuffs on the housing's ridges.
  for(const side of [-1,1])for(let i=0;i<6;i++)b.box([.002,.002,.011+i%3*.005],alloy,[side*.126,.247,-.386+i*.027],[0,0,side*.15],.0003);
  const decal=(region,size,pos,rot)=>b.part(panelUV(new THREE.PlaneGeometry(...size),region),printed,pos,rot);
  decal([0,270,490,218],[.13,.058],[.182,.11,-.341],[0,Math.PI/2,0]);
  decal([0,270,490,218],[.055,.025],[-.197,.105,-.282],[0,-Math.PI/2,0]);
  decal([520,270,240,218],[.035,.038],[.105,.295,-.33],[-Math.PI/2,0,0]);
  decal([786,270,238,140],[.04,.024],[.085,.219,-.148],[0,0,0]);

  // Vertical laminated guide bar, with a rounded sprocket nose and engraved faces.
  const barX=.084,barY=.065,rearZ=-.462,length=GUIDE_BAR_LENGTH,radius=GUIDE_BAR_RADIUS;
  const shape=new THREE.Shape();shape.absarc(0,0,radius,Math.PI/2,Math.PI*1.5,false);
  shape.lineTo(length,-radius);shape.absarc(length,0,radius,-Math.PI/2,Math.PI/2,false);shape.closePath();
  b.part(new THREE.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:1,steps:1,curveSegments:16}),alloy,[barX-.008,barY,rearZ],[0,Math.PI/2,0]);
  for(const side of [-1,1]){
    const face=new THREE.ShapeGeometry(shape,24),uv=face.attributes.uv,pos=face.attributes.position;
    for(let i=0;i<uv.count;i++){
      const u=(pos.getX(i)+radius)/(length+radius*2),v=(pos.getY(i)+radius)/(radius*2);
      uv.setXY(i,side<0?1-u:u,.5+v*.5);
    }
    b.part(face,printed,[barX+side*.0102,barY,rearZ],[0,Math.PI/2,0]);
    for(const dz of [-.029,0,.029])b.part(new THREE.CylinderGeometry(.004,.004,.003,8),dark,[barX+side*.012,barY,rearZ-length+dz],[0,0,Math.PI/2]);
  }
  const root=b.finish('CUT-13 / petrol chainsaw');
  // Preserve the link pitch as the guide bar grows, with alternating cutters every two links.
  const trackRadius=radius+.005,perimeter=length*2+2*Math.PI*trackRadius;
  const linkCount=Math.round(perimeter/(.022*4))*4,cutterCount=linkCount/4;
  // One instanced track and two alternating cutter batches follow the entire bar.
  const linkBuilder=combatBuilder(keep);
  for(const side of [-1,1])linkBuilder.box([.004,.011,.019],dark,[side*.012,0,0],undefined,.002);
  for(const z of [-.006,.006])linkBuilder.part(new THREE.CylinderGeometry(.003,.003,.032,8),dark,[0,0,z],[0,0,Math.PI/2]);
  const linkGeometry=linkBuilder.finish('Chain link geometry').children[0].geometry;
  const links=new THREE.InstancedMesh(linkGeometry,dark,linkCount);links.name='CUT-13 / moving chain links';root.add(links);
  const cutters=[];
  for(const side of [-1,1]){
    const tooth=combatBuilder(keep);
    tooth.box([.004,.023,.012],steel,[side*.015,.006,0],undefined,.0005);
    tooth.box([.017,.004,.013],steel,[side*.008,.019,0],[.13,0,0],.0005);
    tooth.box([.004,.012,.005],steel,[side*.014,.003,-.008],undefined,.0004);
    const geometry=tooth.finish('Cutter geometry').children[0].geometry;
    const mesh=new THREE.InstancedMesh(geometry,steel,cutterCount);mesh.name='CUT-13 / '+(side<0?'left':'right')+' cutters';root.add(mesh);cutters.push(mesh);
  }
  for(const mesh of [links,...cutters]){mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=true;mesh.frustumCulled=false;}
  const dummy=new THREE.Object3D();
  let phase=0,speed=0,lastClock=0;
  function transform(distance){
    let s=((distance%perimeter)+perimeter)%perimeter,y,z,angle;
    if(s<length){y=trackRadius;z=-s;angle=0;}
    else if((s-=length)<Math.PI*trackRadius){const a=s/trackRadius;y=trackRadius*Math.cos(a);z=-length-trackRadius*Math.sin(a);angle=-a;}
    else if((s-=Math.PI*trackRadius)<length){y=-trackRadius;z=-length+s;angle=-Math.PI;}
    else{const a=(s-length)/trackRadius;y=-trackRadius*Math.cos(a);z=trackRadius*Math.sin(a);angle=-Math.PI-a;}
    dummy.position.set(barX,barY+y,rearZ+z);dummy.rotation.set(angle,0,0);dummy.updateMatrix();return dummy.matrix;
  }
  root.userData.animate=(age,clock=age)=>{
    const dt=Math.max(0,Math.min(.1,clock-lastClock));lastClock=clock;
    const running=age>=0&&age<.26;
    speed=age>2?0:THREE.MathUtils.damp(speed,running?3.7:0,13,dt);
    phase=(phase+speed*dt)%perimeter;
    for(let i=0;i<linkCount;i++)links.setMatrixAt(i,transform(i/linkCount*perimeter+phase));
    for(let i=0;i<cutterCount;i++)for(let side=0;side<2;side++)cutters[side].setMatrixAt(i,transform((i*4+side*2)/linkCount*perimeter+phase));
    for(const mesh of [links,...cutters])mesh.instanceMatrix.needsUpdate=true;
    const vibration=running?1:0;
    root.position.y=Math.sin(clock*87)*.0012*vibration;
    root.rotation.z=Math.sin(clock*71)*.0025*vibration;
    root.userData.chainSpeed=speed;
  };
  root.userData.animate(10,0);return root;
}
