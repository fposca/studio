import * as THREE from 'three';
import { combatBuilder } from '../neonkart/kartCombatGeometry.js';

function compositeSurface(keep) {
  const w=1024,h=256,pixels=new Uint8Array(w*h*4),rough=new Uint8Array(w*h*4);let seed=9041;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,grain=random()*12,weave=((x+y)%7<2?3:0)+((x-y+1024)%7<2?2:0),v=182+grain+weave;
    pixels[i]=v;pixels[i+1]=v+3;pixels[i+2]=v;pixels[i+3]=255;
    rough[i]=rough[i+1]=rough[i+2]=185+grain+weave;rough[i+3]=255;
  }
  // Sparse scratches break up the paint without turning the casing into camouflage.
  for(let n=0;n<145;n++){
    const x=random()*w|0,y=random()*h|0,length=3+(random()*31|0);
    for(let j=0;j<length;j++){
      const i=(y*w+(x+j)%w)*4,v=n%4?205:142;
      pixels[i]=v;pixels[i+1]=v+3;pixels[i+2]=v;rough[i]=rough[i+1]=rough[i+2]=n%4?149:215;
    }
  }
  const texture=(data,srgb)=>{
    const t=keep(new THREE.DataTexture(data,w,h));t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;
    if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
  };
  return {map:texture(pixels,true),rough:texture(rough,false)};
}
function instrumentAtlas(keep){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const c=canvas.getContext('2d');
  c.fillStyle='#c1c7bb';c.font='bold 58px Arial';c.fillText('KRAKEN / 01',24,74);
  c.fillStyle='#8f9b93';c.font='23px monospace';c.fillText('NEON INDUSTRIES  /  HEAVY',26,111);
  c.font='18px monospace';c.fillText('NB 02419    SERIE DE CAMPO',27,142);
  c.fillStyle='#c9ad6e';c.fillRect(24,181,470,98);c.fillStyle='#222a28';
  c.beginPath();c.moveTo(42,258);c.lineTo(68,201);c.lineTo(94,258);c.closePath();c.fill();
  c.fillStyle='#d2b36c';c.font='bold 38px Arial';c.fillText('!',62,250);
  c.fillStyle='#222a28';c.font='bold 26px Arial';c.fillText('ZONA DE ESCAPE',115,225);c.font='17px monospace';c.fillText('MANTENER DESPEJADA',115,253);
  c.fillStyle='#9ba59d';c.font='20px monospace';c.fillText('INSPECCION / 0419',565,40);c.fillText('K-01  //  NEON',565,69);
  for(let i=0;i<45;i++)c.fillRect(568+i*5,88,(i%3)+1,32);
  c.strokeStyle='#a4b0a8';c.lineWidth=2;c.beginPath();c.arc(612,203,40,0,Math.PI*2);c.stroke();
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;c.beginPath();c.moveTo(612+Math.cos(a)*30,203+Math.sin(a)*30);c.lineTo(612+Math.cos(a)*38,203+Math.sin(a)*38);c.stroke();}
  c.font='bold 22px Arial';c.fillText('4X',597,211);c.font='18px monospace';c.fillText('OPTICA',665,194);c.fillText('NB / 04',665,221);
  c.fillStyle='#b2b8b0';c.font='bold 30px Arial';c.fillText('01',25,346);c.font='18px monospace';c.fillText('KRAKEN',24,372);
  c.font='17px monospace';c.fillText('SEGURO',190,329);c.fillText('LISTO',190,363);
  c.strokeStyle='#76867a';c.lineWidth=1;c.strokeRect(559,299,215,75);c.font='18px monospace';c.fillText('CONTROL / NB',577,330);c.fillText('SERIE 0419',577,355);
  const map=keep(new THREE.CanvasTexture(canvas));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}

// Local close-up model: material batches keep clamps, fasteners and optic hardware
// inexpensive to render. Only the trigger and its indicator animate on launch.
export function createBloomLauncherModel(keep,shared){
  const surface=compositeSurface(keep),atlas=instrumentAtlas(keep);
  const finish=(base,color,roughness,metalness=base.metalness)=>{const m=keep(base.clone());m.color.setHex(color);m.roughness=roughness;m.metalness=metalness;return m;};
  const casing=finish(shared.paint,0x66705b,.65,.25);casing.map=surface.map;casing.roughnessMap=surface.rough;casing.bumpMap=surface.rough;casing.bumpScale=.00022;
  const steel=finish(shared.edge,0x8f9695,.38,.82),gunmetal=finish(shared.dark,0x36413f,.5,.76);
  const scorched=finish(shared.dark,0x4a463e,.69,.72),rubber=finish(shared.grip,0x28302e,.94,0);
  const fabric=finish(shared.grip,0x555749,.9,0);fabric.bumpScale=.00045;fabric.side=THREE.DoubleSide;
  const bronze=finish(shared.brass,0x807052,.49,.75),stripe=finish(shared.paint,0xbca670,.74,.05);
  const cavity=shared.black;
  const ink=keep(new THREE.MeshStandardMaterial({map:atlas,transparent:true,depthWrite:false,roughness:.76,metalness:.08,polygonOffset:true,polygonOffsetFactor:-1}));
  function decal(builder,region,size,pos,rotation){
    const geo=new THREE.PlaneGeometry(...size),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(region[0]+uv.getX(i)*region[2])/1024,1-(region[1]+(1-uv.getY(i))*region[3])/512);
    builder.part(geo,ink,pos,rotation);
  }
  function lathe(builder,points,mat,center=[0,.16,0],segments=48){
    builder.part(new THREE.LatheGeometry(points.map(([r,z])=>new THREE.Vector2(r,z)),segments),mat,center,[Math.PI/2,0,0]);
  }
  function ring(builder,r,t,mat,z,y=.16,x=0){builder.part(new THREE.TorusGeometry(r,t,6,32),mat,[x,y,z]);}
  function bolt(builder,x,y,z,r=.0045){
    const side=Math.sign(x);builder.part(new THREE.CylinderGeometry(r,r,.003,6),steel,[x,y,z],[0,0,Math.PI/2]);
    builder.part(new THREE.CylinderGeometry(r*.4,r*.4,.0008,6),cavity,[x+side*.002,y,z],[0,0,Math.PI/2]);
  }
  function band(builder,z,r,width,material){
    lathe(builder,[[r-.003,z-width/2],[r,z-width/2+.003],[r,z+width/2-.003],[r-.003,z+width/2]],material,[0,.16,0],32);
  }
  const b=combatBuilder(keep);
  // A smooth composite tube and an independent dark bore, open at both ends.
  lathe(b,[[.102,-.943],[.105,-.91],[.105,.126],[.101,.153]],casing);
  lathe(b,[[.094,.19],[.091,.13],[.091,-.97]],cavity);
  // Front collar: machined rolled lip, recessed bore and separate clamp shoulders.
  lathe(b,[[.096,-.913],[.114,-.939],[.118,-.97],[.118,-1.016],[.113,-1.04],[.094,-1.04],[.091,-1.013],[.091,-.955]].reverse(),gunmetal);
  lathe(b,[[.113,-1.039],[.115,-1.035],[.115,-1.025],[.113,-1.021]],steel);
  for(const z of[-.971,-.989,-1.006])band(b,z,.119,.004,rubber);
  // Flared rear nozzle has a deep stepped throat instead of a grille on a disk.
  lathe(b,[[.102,.115],[.105,.15],[.107,.205],[.12,.257],[.129,.276],[.13,.299],
    [.125,.315],[.111,.315],[.105,.295],[.098,.258],[.086,.195],[.086,.13]],scorched);
  lathe(b,[[.123,.307],[.127,.309],[.127,.316],[.121,.322],[.111,.322],[.109,.316]],gunmetal);
  ring(b,.127,.0016,steel,.313);ring(b,.107,.0018,bronze,.187);
  for(const z of[.148,.159,.17])band(b,z,.108,.004,gunmetal);
  // Fine longitudinal heat marks continue into the rear throat.
  for(let i=0;i<18;i++){
    const a=i*Math.PI*2/18,r=.087;
    b.part(new THREE.CylinderGeometry(.0012,.0012,.047,5),bronze,[Math.sin(a)*r,.16+Math.cos(a)*r,.159],[Math.PI/2,0,0]);
  }
  for(const z of[-.84,-.27,.09]){
    band(b,z,.112,.028,gunmetal);ring(b,.11,.0012,steel,z-.011);ring(b,.11,.0012,steel,z+.011);
    for(const side of[-1,1]){
      b.box([.012,.046,.028],gunmetal,[side*.109,.165,z],undefined,.003);
      bolt(b,side*.119,.165,z);
      b.box([.007,.017,.051],steel,[side*.117,.137,z+.012],[.1,0,0],.003);
      b.box([.003,.008,.027],rubber,[side*.122,.135,z+.014],undefined,.001);
    }
  }
  // Paint identification bands are matte, with a fine worn border.
  band(b,-.752,.1057,.023,stripe);band(b,-.717,.1057,.008,stripe);
  // A short heat shield with real slots between ribs.
  for(const side of[-1,1]){
    b.box([.006,.009,.25],gunmetal,[side*.101,.207,-.496],undefined,.002);
    b.box([.006,.009,.25],gunmetal,[side*.106,.139,-.496],undefined,.002);
    for(let i=0;i<11;i++)b.box([.009,.06,.012],gunmetal,[side*.109,.171,-.61+i*.023],undefined,.002);
    for(const z of[-.615,-.377])bolt(b,side*.118,.173,z,.0037);
  }
  // Riveted serial plate and warning label follow the visible left side.
  b.box([.004,.066,.253],gunmetal,[-.108,.17,-.076],undefined,.004);
  decal(b,[0,0,520,154],[.231,.06],[-.111,.17,-.076],[0,-Math.PI/2,0]);
  for(const z of[-.192,.04])bolt(b,-.113,.17,z,.0032);
  // A flexible warning decal follows the tapered nozzle, avoiding intersections.
  {
    const points=[],uv=[],ix=[],columns=18,rows=4,region=[20,178,478,105];
    const radius=z=>z<=.205?THREE.MathUtils.lerp(.105,.107,(z-.15)/.055):z<=.257?THREE.MathUtils.lerp(.107,.12,(z-.205)/.052):z<=.276?THREE.MathUtils.lerp(.12,.129,(z-.257)/.019):THREE.MathUtils.lerp(.129,.13,(z-.276)/.023);
    for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++){
      const u=col/columns,v=row/rows,z=.194+u*.105,angle=.13+v*.29,r=radius(z)+.001;
      points.push(-Math.cos(angle)*r,.16+Math.sin(angle)*r,z);
      uv.push((region[0]+u*region[2])/1024,1-(region[1]+(1-v)*region[3])/512);
      if(row<rows&&col<columns){const a=row*(columns+1)+col,b=a+columns+1;ix.push(a,a+1,b,a+1,b+1,b);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();b.part(g,ink);
  }
  decal(b,[553,12,260,115],[.13,.057],[.107,.174,-.075],[0,Math.PI/2,0]);
  // Receiver and curved, overmolded pistol grip.
  b.box([.083,.054,.19],gunmetal,[0,.032,-.083],undefined,.009);
  const grip=new THREE.Shape();grip.moveTo(.009,.025);grip.quadraticCurveTo(-.026,.021,-.03,-.01);
  grip.lineTo(-.073,-.194);grip.quadraticCurveTo(-.066,-.213,-.044,-.213);grip.lineTo(.016,-.207);
  grip.quadraticCurveTo(.035,-.201,.031,-.18);grip.lineTo(.057,-.006);grip.quadraticCurveTo(.052,.025,.009,.025);grip.closePath();
  const gripGeo=new THREE.ExtrudeGeometry(grip,{depth:.07,bevelEnabled:true,bevelThickness:.006,bevelSize:.008,bevelSegments:4,steps:1,curveSegments:14});
  gripGeo.rotateY(Math.PI/2);gripGeo.translate(-.035,0,0);b.part(gripGeo,rubber);
  for(const side of[-1,1]){
    b.box([.003,.14,.049],fabric,[side*.042,-.109,.018],[-.23,0,0],.004);
    for(let i=0;i<13;i++)b.part(new THREE.BoxGeometry(.0018,.002,.041),rubber,[side*.044,-.055-i*.009,.006+i*.002]);
    bolt(b,side*.045,-.043,.006,.0035);
  }
  const guard=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.014,-.17),new THREE.Vector3(0,-.075,-.164),new THREE.Vector3(0,-.085,-.102),new THREE.Vector3(0,-.056,-.055),new THREE.Vector3(0,.013,-.05)]);
  b.part(new THREE.TubeGeometry(guard,24,.006,8),gunmetal);
  b.box([.008,.016,.033],steel,[-.047,.029,-.052],undefined,.002);
  b.tube(.009,.006,bronze,[-.051,.029,-.028],[0,0,Math.PI/2]);
  // Folding front grip and its hinge, with rounded rubber rather than a square block.
  b.box([.068,.03,.084],gunmetal,[0,.039,-.552],undefined,.005);
  b.tube(.014,.092,steel,[0,.015,-.552],[0,0,Math.PI/2]);
  b.part(new THREE.CapsuleGeometry(.031,.105,5,16),rubber,[0,-.067,-.545],[.08,0,0]);
  for(let i=0;i<6;i++){
    const g=new THREE.TorusGeometry(.032,.0024,5,20);g.rotateX(Math.PI/2);b.part(g,gunmetal,[0,-.019-i*.018,-.55+i*.001]);
  }
  // Concave shoulder saddle, stitched cushion and flush mounting rails.
  b.box([.116,.015,.21],gunmetal,[0,.029,.157],undefined,.004);
  b.box([.135,.047,.215],rubber,[0,-.002,.157],undefined,.015);
  b.box([.113,.016,.193],fabric,[0,-.031,.157],undefined,.006);
  for(const side of[-1,1]){
    b.box([.007,.024,.165],gunmetal,[side*.066,.009,.157],undefined,.003);
    for(let i=0;i<14;i++)b.part(new THREE.BoxGeometry(.0018,.002,.003),bronze,[side*.067,-.013,.075+i*.012]);
  }
  // Fabric sling hangs along the underside; hardware stays bolted to the clamps.
  for(const z of[-.839,.091]){
    b.box([.013,.028,.029],gunmetal,[.093,.089,z],undefined,.003);
    b.part(new THREE.TorusGeometry(.016,.003,6,16),steel,[.106,.069,z],[0,Math.PI/2,0]);
  }
  const strapPath=new THREE.CatmullRomCurve3([new THREE.Vector3(.11,.057,-.837),new THREE.Vector3(.143,-.029,-.65),new THREE.Vector3(.145,-.048,-.39),new THREE.Vector3(.134,-.005,-.12),new THREE.Vector3(.108,.057,.09)]);
  const verts=[],uv=[],ix=[];
  for(let i=0;i<=32;i++){
    const p=strapPath.getPoint(i/32);
    for(const offset of[-.012,.012]){verts.push(p.x,p.y+offset,p.z);uv.push(i/8,offset<0?0:1);}
    if(i<32){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const strap=new THREE.BufferGeometry();strap.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));strap.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));strap.setIndex(ix);strap.computeVertexNormals();b.part(strap,fabric);
  b.box([.012,.034,.043],bronze,[.145,-.035,-.58],undefined,.004);
  b.box([.014,.022,.029],rubber,[.146,-.035,-.58],undefined,.002);

  // Cantilever optic mount, focus rings, turrets and a recessed coated lens.
  b.box([.052,.013,.224],gunmetal,[-.05,.27,-.359],undefined,.002);
  for(const z of[-.428,-.291]){
    b.box([.039,.038,.031],gunmetal,[-.05,.293,z],undefined,.004);
    b.tube(.006,.057,steel,[-.05,.281,z],[0,0,Math.PI/2]);
    ring(b,.026,.003,steel,z,.335,-.05);
  }
  lathe(b,[[.024,-.534],[.026,-.516],[.026,-.478],[.021,-.455],[.021,-.267],[.029,-.245],[.029,-.195],[.025,-.184],[.019,-.184],[.019,-.224]],gunmetal,[-.05,.335,0],32);
  for(const z of[-.514,-.5,-.228,-.216,-.204])ring(b,z<-.4?.027:.03,.0015,rubber,z,.335,-.05);
  for(let i=0;i<24;i++){
    const a=i*Math.PI*2/24;b.part(new THREE.BoxGeometry(.002,.002,.024),steel,[-.05+Math.sin(a)*.03,.335+Math.cos(a)*.03,-.22],[0,0,-a]);
  }
  b.tube(.014,.022,gunmetal,[-.05,.367,-.349],[0,0,0]);
  b.tube(.017,.008,steel,[-.05,.38,-.349],[0,0,0]);
  b.tube(.013,.015,gunmetal,[-.076,.335,-.349],[0,0,Math.PI/2]);
  b.tube(.015,.006,steel,[-.085,.335,-.349],[0,0,Math.PI/2]);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;b.part(new THREE.BoxGeometry(.002,.005,.002),rubber,[-.05+Math.cos(a)*.017,.38,-.349+Math.sin(a)*.017]);
  }
  const glass=keep(new THREE.MeshPhysicalMaterial({color:0x24464a,roughness:.09,metalness:.62,envMap:shared.steel.envMap,envMapIntensity:1.4,clearcoat:1,clearcoatRoughness:.08}));
  b.tube(.0186,.001,glass,[-.05,.335,-.199]);b.tube(.022,.001,glass,[-.05,.335,-.523]);
  // Etched reticle sits inside the eyepiece, with a discreet central aiming dot.
  const reticle=finish(shared.steel,0xbfc5a4,.55,.12);
  ring(b,.006,.00035,reticle,-.198,.335,-.05);
  b.part(new THREE.BoxGeometry(.021,.0005,.0003),reticle,[-.05,.335,-.198]);
  b.part(new THREE.BoxGeometry(.0005,.018,.0003),reticle,[-.05,.335,-.198]);
  decal(b,[559,151,232,98],[.058,.024],[-.073,.336,-.398],[0,-Math.PI/2,0]);
  const root=b.finish('KRAKEN-01 / composite heavy launcher');
  const t=combatBuilder(keep);
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,-.023,-.013),new THREE.Vector3(0,-.05,-.006)]);
  t.part(new THREE.TubeGeometry(curve,12,.004,8),steel);
  const trigger=t.finish('KRAKEN / launch trigger');trigger.position.set(0,.006,-.089);root.add(trigger);
  const indicator=finish(shared.amber,0xc8aa59,.6,.05);indicator.emissiveIntensity=.12;
  const lamp=new THREE.Mesh(keep(new THREE.SphereGeometry(.0038,10,6)),indicator);lamp.position.set(-.049,.034,-.092);root.add(lamp);
  root.userData.muzzle=[0,.16,-1.045];
  root.userData.animate=age=>{
    trigger.rotation.x=-.2*(1-THREE.MathUtils.smoothstep(age,.09,.3));
    indicator.emissiveIntensity=.12+(age<.16?.5*(1-age/.16):0);
  };
  return root;
}
