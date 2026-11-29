import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { harborAssembly } from './HarborStreetGeometry.js';

export function createHarborStartGate({root,geo,mat,canvas,maps,identity={}}) {
  const theme={number:'10',title:'PUERTO MADERO',region:'BUENOS AIRES',subtitle:'CIRCUITO DE LOS DIQUES  /  PUENTE DE LA MUJER',surfaceHeight:0,steel:0x263946,accent:0x62cad2,emissiveAccent:0x42bac4,...identity};
  const at=sampleTrack(0),group=new THREE.Group();
  group.name=`${theme.title} / pórtico de acero con estructura y semáforo`;
  group.position.copy(at.position);group.rotation.y=at.heading;root.add(group);
  const steel=mat(new THREE.MeshStandardMaterial({color:theme.steel,metalness:.68,roughness:.4,map:maps.metal,bumpMap:maps.metal,bumpScale:.009}));
  const silver=mat(new THREE.MeshStandardMaterial({color:0xb6c6c9,metalness:.72,roughness:.34,map:maps.metal}));
  const black=mat(new THREE.MeshStandardMaterial({color:0x101d27,metalness:.5,roughness:.54}));
  const stone=mat(new THREE.MeshStandardMaterial({color:0xb5b6aa,map:maps.stone,bumpMap:maps.stone,bumpScale:.035,roughness:.9}));
  const gold=mat(new THREE.MeshStandardMaterial({color:0xb9a578,metalness:.66,roughness:.38}));
  const blue=mat(new THREE.MeshStandardMaterial({color:theme.accent,emissive:theme.emissiveAccent,emissiveIntensity:.38,metalness:.25,roughness:.32}));
  const lampGlass=mat(new THREE.MeshStandardMaterial({color:0xffebc1,emissive:0xffe2a2,emissiveIntensity:.5,roughness:.35}));
  const a=harborAssembly(geo),half=TRACK_WIDTH/2+2.85,span=half*2;
  function plaque(texture,w,h,x,y,z,back=false){
    const panel=new THREE.Mesh(geo(new THREE.PlaneGeometry(w,h)),mat(new THREE.MeshStandardMaterial({map:texture,roughness:.6,metalness:.05})));
    panel.name=`Señalética del pórtico / ${theme.title}`;panel.position.set(x,y,z);if(back)panel.rotation.y=Math.PI;group.add(panel);
  }
  const hazard=canvas(256,128,(c,w,h)=>{
    c.fillStyle='#b7a466';c.fillRect(0,0,w,h);c.fillStyle='#202d32';
    for(let x=-150;x<w;x+=65){c.beginPath();c.moveTo(x,0);c.lineTo(x+30,0);c.lineTo(x+160,h);c.lineTo(x+130,h);c.fill();}
    c.strokeStyle='#d1c59d';c.lineWidth=5;c.strokeRect(3,3,w-6,h-6);
  });
  const vertical=canvas(256,1024,(c,w,h)=>{
    const bg=c.createLinearGradient(0,0,w,0);bg.addColorStop(0,'#101e2a');bg.addColorStop(.5,'#203746');bg.addColorStop(1,'#111e28');c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.strokeStyle='#527480';c.lineWidth=4;c.strokeRect(9,9,w-18,h-18);
    c.fillStyle='#a5e8ea';c.textAlign='center';c.font='900 123px Arial';c.fillText(theme.number,w/2,166);
    c.font='bold 19px Arial';c.fillStyle='#ede2bc';c.fillText('GRAND PRIX',w/2,211);
    c.save();c.translate(w/2,590);c.rotate(-Math.PI/2);c.font='bold 48px Arial';c.fillStyle='#dce9e8';c.fillText(theme.title,0,16);c.restore();
    for(let y=870;y<960;y+=26){c.strokeStyle='#70d6d7';c.lineWidth=7;c.beginPath();c.moveTo(60,y+10);c.lineTo(128,y-10);c.lineTo(196,y+10);c.stroke();}
  });
  for(const side of [-1,1]){
    const x=side*half;
    a.box(stone,x,.3,0,3.15,.6,4.8);a.box(stone,x,.66,0,2.65,.14,4.15);
    a.box(steel,x,.79,0,2.35,.16,3.85);
    // Four open steel uprights, real gussets and repeated diagonal braces.
    for(const dx of [-.65,.65])for(const z of [-1.12,1.12]){
      a.box(steel,x+dx,5.07,z,.23,8.5,.23);
      a.box(silver,x+dx,.93,z,.48,.14,.48);
      for(const ex of [-.16,.16])for(const ez of [-.16,.16])a.cylinder(gold,x+dx+ex,1.035,z+ez,.037,.037,.07,6);
    }
    for(let y=1.5;y<9;y+=1.35){
      for(const z of [-1.12,1.12]){
        a.box(silver,x,y,z,1.55,.11,.16);
        a.beam(silver,[x-.65,y,z],[x+.65,y+1.15,z],.055);
      }
      for(const dx of [-.65,.65]){
        a.beam(steel,[x+dx,y,-1.12],[x+dx,y+1.2,1.12],.06);
        a.box(steel,x+dx,y,0,.17,.14,2.45);
      }
    }
    a.box(black,x,4.85,1.3,1.24,6.9,.2);
    plaque(vertical,1.17,6.72,x,4.85,1.415);
    for(const dx of [-.76,.76]){
      a.box(silver,x+dx,4.94,1.36,.1,7.1,.12);
      a.box(blue,x+dx,4.93,1.44,.045,6.7,.035);
      for(let y=1.5;y<8.4;y+=.58)a.cylinder(gold,x+dx,y,1.46,.035,.035,.04,6,[Math.PI/2,0,0]);
    }
    plaque(hazard,2.13,.56,x,.78,1.95);
    a.box(black,x,1.8,-1.42,1.5,1.65,.48);
    for(let y=1.25;y<2.5;y+=.15)a.box(silver,x,y,-1.68,1.19,.035,.025);
    // Angled knee braces visibly transfer the crossbeam into each tower.
    for(const z of [-1.1,1.1])a.beam(silver,[x,6.7,z],[x-side*3.05,8.2,z],.14,8);
    a.box(steel,x,9.4,0,2.05,.35,3.05);
    a.box(silver,x,9.63,0,2.2,.12,3.17);
  }
  // Open lattice top and rear: a real gantry rather than one solid box.
  for(const z of [-1.22,1.22])for(const y of [8.5,9.72])a.box(steel,0,y,z,span+1,.19,.22);
  for(let x=-half;x<half-.1;x+=2.4){
    const end=Math.min(half,x+2.4);
    for(const z of [-1.22,1.22])a.beam(silver,[x,8.55,z],[end,9.67,z],.065,6);
    a.box(steel,x,9.71,0,.13,.14,2.5);
    a.beam(steel,[x,9.7,-1.22],[end,9.7,1.22],.055);
  }
  a.box(black,0,7.67,0,span+1.2,1.65,2.15);
  // Separate panel casing, seams, exposed fasteners and a rain cap.
  for(const z of [-1.16,1.16]){
    a.box(silver,0,8.54,z,span+1.5,.13,.2);a.box(silver,0,6.83,z,span+1.5,.1,.2);
    a.box(blue,0,8.41,z+.015,span+1.05,.038,.23);
    for(let x=-half;x<=half;x+=1.25){
      for(const y of [6.88,8.48])a.cylinder(gold,x,y,z+(z>0?.13:-.13),.032,.032,.035,6,[Math.PI/2,0,0]);
    }
  }
  for(let x=-half;x<half;x+=3.75)a.box(steel,x,7.65,-1.14,.055,1.55,.12);
  a.box(steel,0,8.68,0,span+1.9,.13,2.9);
  const board=canvas(2048,256,(c,w,h)=>{
    const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#163644');bg.addColorStop(.48,'#102833');bg.addColorStop(1,'#0a1c29');c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.strokeStyle='#5e8289';c.lineWidth=2;c.strokeRect(10,10,w-20,h-20);
    c.strokeStyle='#ffffff07';c.lineWidth=1;for(let x=20;x<w;x+=12){c.beginPath();c.moveTo(x,0);c.lineTo(x-70,h);c.stroke();}
    c.fillStyle='#b2d8dc';c.font='bold 25px Arial';c.textAlign='left';c.fillText('NEONKART / GRAND PRIX',55,53);
    c.font='900 110px Arial';c.fillStyle='#f1dfad';c.fillText(theme.number,55,172);c.font='bold 21px Arial';c.fillStyle='#a5c6cc';c.fillText(theme.region,55,214);
    c.textAlign='center';c.font='900 113px Arial';c.fillStyle='#f1f4e9';c.fillText(theme.title,w/2,151);
    c.font='bold 27px Arial';c.fillStyle='#9bced3';c.fillText(theme.subtitle,w/2,212);
    c.textAlign='right';c.font='bold 34px Arial';c.fillStyle='#e1cf97';c.fillText('SALIDA / META',w-55,74);
    for(let row=0;row<3;row++)for(let col=0;col<10;col++)if((row+col)%2===0){c.fillStyle='#dbe5dd';c.fillRect(w-285+col*23,110+row*23,23,23);}
    c.font='bold 20px Arial';c.fillStyle='#abc5ca';c.fillText('03 VUELTAS',w-55,215);
  });
  plaque(board,span+.95,1.51,0,7.67,1.18);plaque(board,span+.95,1.51,0,7.67,-1.18,true);
  // Warm floodlight banks have separate housings, lenses and brackets.
  for(const x of [-12,-6,6,12]){
    a.beam(silver,[x,6.8,0],[x,6.48,0],.055);
    a.box(steel,x,6.49,.3,1.13,.25,.7);a.box(lampGlass,x,6.35,.38,.86,.025,.42);
  }
  a.box(steel,0,6.07,.5,6.3,1.3,1.05);
  a.box(silver,0,6.77,.5,6.6,.1,1.3);
  const lamps=[];
  for(const x of [-1.95,0,1.95]){
    a.cylinder(black,x,6.08,1.15,.51,.51,.46,16,[Math.PI/2,0,0]);
    a.add(new THREE.TorusGeometry(.45,.046,6,24),silver,[x,6.08,1.4]);
    const hood=new THREE.CylinderGeometry(.55,.55,.65,14,1,true,Math.PI/2,Math.PI);
    a.add(hood,steel,[x,6.08,1.58],[Math.PI/2,0,0]);
    const material=mat(new THREE.MeshStandardMaterial({color:0x23333a,emissive:0xff3925,emissiveIntensity:0,roughness:.27}));
    const lens=new THREE.Mesh(geo(new THREE.SphereGeometry(.4,16,10)),material);
    lens.name='Lente del semáforo de largada';lens.scale.z=.3;lens.position.set(x,6.08,1.42);group.add(lens);lamps.push(lens);
  }
  // Full alternating checkerboard replaces the sparse single-color rectangles.
  const checkerMap=canvas(1024,128,(c,w,h)=>{
    c.fillStyle='#15262c';c.fillRect(0,0,w,h);
    for(let row=0;row<2;row++)for(let col=0;col<24;col++)if((row+col)%2===0){c.fillStyle='#eeeadd';c.fillRect(col*w/24,row*h/2,w/24,h/2);}
    c.fillStyle='#b6a77a';c.fillRect(0,0,w,5);c.fillRect(0,h-5,w,5);
  });
  const checker=new THREE.Mesh(geo(new THREE.PlaneGeometry(TRACK_WIDTH,2.1).rotateX(-Math.PI/2)),mat(new THREE.MeshStandardMaterial({map:checkerMap,roughness:.9,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));
  checker.name='Línea de meta / damero completo y bordes';checker.position.set(0,.028+theme.surfaceHeight,-.55);checker.receiveShadow=true;group.add(checker);
  for(const {geometry,material} of a.finish()){
    const mesh=new THREE.Mesh(geometry,material);mesh.name='Pórtico / ensamblaje de acero y fijaciones';mesh.castShadow=!material.emissive?.getHex();mesh.receiveShadow=true;group.add(mesh);
  }
  return {root:group,lamps,update(racing,countdown){
    lamps.forEach((lamp,i)=>{
      const green=racing&&countdown==null||countdown===0;
      const on=green||(countdown!=null&&i<4-countdown);
      lamp.material.color.setHex(on?(green?0x63df9f:0xdf4938):0x23333a);
      lamp.material.emissive.setHex(green?0x39ce78:0xef2d18);lamp.material.emissiveIntensity=on?.75:0;
    });
  }};
}
