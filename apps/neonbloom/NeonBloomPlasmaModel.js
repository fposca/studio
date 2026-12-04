import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { combatBuilder } from '../neonkart/kartCombatGeometry.js';

function profile(b,points,width,material,x=0,bevel=.006){
  const shape=new THREE.Shape();points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:width,steps:1,bevelEnabled:true,bevelSize:bevel,bevelThickness:Math.min(bevel,.003),bevelSegments:3});
  g.rotateY(Math.PI/2);g.translate(x-width/2,0,0);const smooth=toCreasedNormals(g,Math.PI/4);if(smooth!==g)g.dispose();b.part(smooth,material);
}
function atlas(keep){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const c=canvas.getContext('2d');
  c.fillStyle='#c6cbb9';c.font='900 78px Arial';c.fillText('TITAN / P-26',25,90);c.font='23px monospace';c.fillText('NEON INDUSTRIES  /  HEAVY PLASMA',29,133);
  c.fillStyle='#8c9e99';c.font='18px monospace';c.fillText('NB-2600   //   CONTAINMENT MODULE',30,166);
  c.fillStyle='#c4b783';c.fillRect(680,20,318,160);c.fillStyle='#292f2b';c.font='bold 33px Arial';c.fillText('HIGH ENERGY',707,66);c.font='bold 21px Arial';c.fillText('PLASMA REACTOR',713,102);
  for(let x=690;x<990;x+=40){c.beginPath();c.moveTo(x,133);c.lineTo(x+22,133);c.lineTo(x+9,166);c.lineTo(x-13,166);c.fill();}
  c.fillStyle='#061c1b';c.fillRect(0,220,610,270);c.strokeStyle='#67b58a';c.lineWidth=4;c.strokeRect(8,229,593,253);
  c.fillStyle='#a6ffbf';c.font='bold 32px monospace';c.fillText('PLASMA / READY',35,276);c.font='bold 88px Arial';c.fillText('26',37,375);c.font='23px monospace';c.fillText('CORE OUTPUT',170,327);c.fillText('CONTAINMENT OK',170,366);
  for(let i=0;i<22;i++){c.fillStyle=i<19?'#72e9ad':'#25463b';c.fillRect(39+i*24,420,17,28);}
  c.fillStyle='#83938f';c.font='23px monospace';c.fillText('COOLANT',697,270);c.fillText('LOCK // 07',697,304);c.fillText('P-26',698,352);
  const map=keep(new THREE.CanvasTexture(canvas));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}

export function createBloomPlasmaModel(keep,shared){
  const finish=(base,color,roughness,metalness)=>{const m=keep(base.clone());m.color.setHex(color);m.roughness=roughness;m.metalness=metalness;return m;};
  const armor=finish(shared.steel,0x68766c,.49,.76),steel=finish(shared.edge,0xc2cfca,.23,1),dark=finish(shared.dark,0x293337,.42,.93);
  for(const m of[armor,steel,dark]){m.envMap=shared.chromeEnvMap;m.envMapIntensity=1;m.bumpScale=.000065;}
  const rubber=finish(shared.grip,0x172120,.92,0),copper=finish(shared.brass,0xb48a54,.4,.9),black=shared.black;
  rubber.bumpScale=.0003;
  const energy=keep(new THREE.MeshStandardMaterial({color:0xa7f6be,emissive:0x3dff83,emissiveIntensity:1,roughness:.25,metalness:.15}));
  const lens=keep(new THREE.MeshStandardMaterial({color:0x183d2b,emissive:0x38ff7b,emissiveIntensity:.4,roughness:.18,metalness:.45,envMap:shared.chromeEnvMap}));
  const labels=atlas(keep),print=keep(new THREE.MeshStandardMaterial({map:labels,transparent:true,depthWrite:false,roughness:.7,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));
  const screen=keep(new THREE.MeshBasicMaterial({map:labels,toneMapped:false}));
  function decal(b,region,size,pos,rot=[0,0,0],material=print){
    const g=new THREE.PlaneGeometry(...size),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(region[0]+uv.getX(i)*region[2])/1024,1-(region[1]+(1-uv.getY(i))*region[3])/512);
    b.part(g,material,pos,rot);
  }
  function screw(b,pos,rot=[Math.PI/2,0,0]){
    b.part(new THREE.CylinderGeometry(.007,.007,.004,12),steel,pos,rot);
    const normal=new THREE.Vector3(0,1,0).applyEuler(new THREE.Euler(...rot));
    b.part(new THREE.CylinderGeometry(.0035,.0035,.0045,6),black,new THREE.Vector3(...pos).addScaledVector(normal,.001).toArray(),rot);
  }
  const b=combatBuilder(keep);
  // Wide armored shoulders surround the reactor instead of a thin rifle barrel.
  const pod=[[-.795,.055],[-.79,.219],[-.71,.29],[-.095,.29],[.052,.218],[.07,.028],[-.02,-.047],[-.655,-.047]];
  for(const side of[-1,1]){
    profile(b,pod,.175,armor,side*.231,.009);
    profile(b,[[-.716,.031],[-.706,.178],[-.58,.211],[-.16,.211],[-.036,.157],[-.026,.022]],.009,dark,side*.325,.004);
    b.box([.008,.005,.45],steel,[side*.332,.043,-.386],undefined,.001);
    for(const[z,y]of[[-.65,.067],[-.63,.177],[-.15,.172],[-.08,.061]])screw(b,[side*.335,y,z],[0,0,Math.PI/2]);
    decal(b,[0,0,654,182],[.235,.065],[side*.332,.138,-.365],[0,side*Math.PI/2,0]);
    decal(b,[678,15,324,167],[.091,.047],[side*.332,.097,-.604],[0,side*Math.PI/2,0]);
    // Interleaved cooling fins and inset energy channels beneath the opening covers.
    b.box([.143,.012,.35],black,[side*.229,.292,-.383],undefined,.002);
    b.box([.11,.006,.305],energy,[side*.229,.3,-.383],undefined,.002);
    for(let i=0;i<12;i++)b.box([.15,.022,.01],dark,[side*.229,.309,-.235-i*.027],undefined,.0015);
    b.box([.018,.11,.107],dark,[side*.248,.157,.065],undefined,.005);
    b.tube(.067,.054,dark,[side*.229,.158,.058]);b.ring(.059,.005,steel,[side*.229,.158,.087]);
    b.tube(.048,.004,rubber,[side*.229,.158,.09]);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;b.box([.008,.008,.006],steel,[side*.229+Math.cos(a)*.051,.158+Math.sin(a)*.051,.092],[0,0,a],.001);}
    b.box([.041,.012,.009],copper,[side*.229,.158,.096],undefined,.002);
    // Flexible coolant hoses with metal collars, routed outside the armored pods.
    const hose=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.249,.025,.02),new THREE.Vector3(side*.36,-.02,-.061),new THREE.Vector3(side*.355,-.026,-.33),new THREE.Vector3(side*.306,.021,-.571)]);
    b.part(new THREE.TubeGeometry(hose,30,.012,10),rubber);
    b.tube(.017,.035,steel,[side*.249,.025,.01]);b.tube(.017,.031,steel,[side*.306,.021,-.568]);
    const cable=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.16,.204,-.1),new THREE.Vector3(side*.139,.312,-.265),new THREE.Vector3(side*.12,.285,-.594)]);
    b.part(new THREE.TubeGeometry(cable,20,.005,8),copper);
  }
  b.box([.252,.151,.63],dark,[0,.075,-.329],undefined,.022);
  b.box([.255,.033,.36],steel,[0,-.014,-.315],undefined,.008);
  // A recessed reactor chamber and concentric rings inside a broad octagonal face.
  b.part(new THREE.CylinderGeometry(.114,.122,.48,40,1,true),dark,[0,.13,-.622],[Math.PI/2,0,0]);
  for(const z of[-.46,-.56,-.66,-.76])b.ring(.122,.007,copper,[0,.13,z]);
  const face=new THREE.Shape();const outline=[[-.334,.011],[-.334,.222],[-.267,.302],[.267,.302],[.334,.222],[.334,.011],[.271,-.051],[-.271,-.051]];
  outline.forEach(([x,y],i)=>i?face.lineTo(x,y):face.moveTo(x,y));face.closePath();
  const opening=new THREE.Path();opening.absellipse(0,.13,.15,.145,0,Math.PI*2,true);face.holes.push(opening);
  const front=new THREE.ExtrudeGeometry(face,{depth:.033,steps:1,bevelEnabled:true,bevelSize:.005,bevelThickness:.003,bevelSegments:3,curveSegments:32});
  front.translate(0,0,-.901);b.part(front,armor);
  b.part(new THREE.LatheGeometry([new THREE.Vector2(.118,-.022),new THREE.Vector2(.118,.022),new THREE.Vector2(.15,.022),new THREE.Vector2(.15,-.022)].reverse(),48),steel,[0,.13,-.9],[Math.PI/2,0,0]);
  b.tube(.115,.003,black,[0,.13,-.845]);b.tube(.094,.004,lens,[0,.13,-.853]);b.ring(.097,.006,energy,[0,.13,-.857]);
  for(const side of[-1,1]){
    for(const y of[.024,.234])screw(b,[side*.285,y,-.907]);
    for(let i=0;i<3;i++)b.box([.056,.008,.005],black,[side*.235,.09+i*.029,-.908],undefined,.002);
    b.box([.069,.005,.005],energy,[side*.235,.19,-.909],undefined,.001);
    profile(b,[[-.871,-.064],[-.864,.005],[-.54,.011],[-.45,-.033],[-.58,-.081]],.126,dark,side*.239,.005);
    b.box([.094,.008,.075],steel,[side*.239,-.07,-.78],undefined,.002);
  }
  // Rear control panel, warning stamp and covered connectors face the player.
  profile(b,[[-.185,.164],[-.185,.257],[-.102,.292],[.068,.257],[.094,.18]],.245,dark,0,.007);
  b.box([.217,.076,.022],rubber,[0,.22,.089],undefined,.005);
  decal(b,[0,220,610,270],[.19,.067],[0,.22,.102],[0,0,0],screen);
  b.box([.224,.009,.023],steel,[0,.265,.081],undefined,.002);
  for(const side of[-1,1]){
    b.tube(.008,.01,steel,[side*.125,.17,.077]);b.tube(.003,.012,energy,[side*.125,.17,.082]);
    b.box([.036,.013,.029],rubber,[side*.08,.162,.095],undefined,.004);
  }
  // Thick ergonomic grip and a second under-barrel support handle.
  profile(b,[[-.035,.011],[.042,.012],[.063,-.048],[.107,-.218],[.087,-.249],[.018,-.244],[-.013,-.146]],.09,rubber,0,.012);
  for(const side of[-1,1]){
    profile(b,[[.012,-.063],[.04,-.063],[.078,-.2],[.061,-.222],[.036,-.216],[.016,-.136]],.003,dark,side*.051,.003);
    for(let i=0;i<11;i++)b.box([.002,.003,.035],rubber,[side*.054,-.081-i*.011,.025+i*.0031],[-.22,0,0],.0006);
    screw(b,[side*.051,-.222,.058],[0,0,Math.PI/2]);
  }
  b.box([.105,.022,.089],dark,[0,-.25,.061],[-.16,0,0],.006);
  const guard=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.014,-.166),new THREE.Vector3(0,-.082,-.169),new THREE.Vector3(0,-.109,-.105),new THREE.Vector3(0,-.093,-.039),new THREE.Vector3(0,-.014,-.019)]);
  b.part(new THREE.TubeGeometry(guard,24,.009,10),steel);
  const trigger=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.015,-.084),new THREE.Vector3(0,-.063,-.101),new THREE.Vector3(0,-.082,-.076)]);
  b.part(new THREE.TubeGeometry(trigger,12,.005,8),dark);
  b.box([.097,.173,.068],rubber,[0,-.119,-.558],[.16,0,0],.018);
  for(let i=0;i<7;i++)b.box([.098,.006,.064],dark,[0,-.061-i*.018,-.558+i*.0028],[.16,0,0],.003);
  const root=b.finish('TITAN P-26 / heavy plasma cannon');
  const iris=combatBuilder(keep);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;iris.box([.013,.034,.011],dark,[Math.cos(a)*.102,.13+Math.sin(a)*.102,-.876],[0,0,a-Math.PI/2],.002);
    iris.box([.004,.012,.003],energy,[Math.cos(a)*.102,.13+Math.sin(a)*.102,-.884],[0,0,a-Math.PI/2],.0008);
  }
  const aperture=iris.finish('TITAN / plasma iris');root.add(aperture);
  const covers=[];
  for(const side of[-1,1]){
    const cover=combatBuilder(keep);cover.box([.163,.016,.352],armor,[side*.23,.33,-.386],undefined,.006);
    for(let i=0;i<4;i++)cover.box([.102,.003,.005],dark,[side*.23,.339,-.273-i*.07],undefined,.001);
    const mesh=cover.finish('TITAN / cooling shutter '+side);root.add(mesh);covers.push({side,mesh});
  }
  root.userData.muzzle=[0,.13,-.93];
  root.userData.animate=(age,clock=age)=>{
    const discharge=age<.5?Math.pow(1-age/.5,.55):0;
    energy.emissiveIntensity=1+discharge*3.4+Math.sin(clock*3)*.06;lens.emissiveIntensity=.4+discharge*4;
    for(const{side,mesh}of covers){mesh.position.x=side*discharge*.024;mesh.position.y=discharge*.018;}
    aperture.position.z=-discharge*.009;
    root.userData.discharge=discharge;
  };
  root.userData.animate(10,0);root.visible=false;return root;
}
