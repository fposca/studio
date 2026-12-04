import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { combatBuilder, combatSurface } from '../neonkart/kartCombatGeometry.js';

function profile(b,points,width,material,{bevel=.003,x=0,holes=[]}={}){
  const shape=new THREE.Shape();points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();
  for(const outline of holes){const hole=new THREE.Path();outline.forEach(([z,y],i)=>i?hole.lineTo(-z,y):hole.moveTo(-z,y));hole.closePath();shape.holes.push(hole);}
  const g=new THREE.ExtrudeGeometry(shape,{depth:width,steps:1,bevelEnabled:true,bevelThickness:Math.min(.0015,bevel),bevelSize:bevel,bevelSegments:3,curveSegments:12});
  g.rotateY(Math.PI/2);g.translate(x-width/2,0,0);
  const positions=g.attributes.position,uv=g.attributes.uv,zs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const minZ=Math.min(...zs),minY=Math.min(...ys),dz=Math.max(...zs)-minZ,dy=Math.max(...ys)-minY;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(positions.getZ(i)-minZ)/dz,(positions.getY(i)-minY)/dy);
  const smooth=toCreasedNormals(g,Math.PI/4);if(smooth!==g)g.dispose();b.part(smooth,material);
}

function oval(b,sections,material,power=.8){
  const p=[],uv=[],ix=[],n=24;
  for(const[z,lo,hi,w]of sections)for(let j=0;j<=n;j++){
    const a=j/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    p.push(Math.sign(c)*Math.abs(c)**power*w/2,(lo+hi)/2+Math.sign(s)*Math.abs(s)**power*(hi-lo)/2,z);
    uv.push(j/n,(z-sections[0][0])/(sections.at(-1)[0]-sections[0][0]));
  }
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;ix.push(a,a+1,b,a+1,b+1,b);}
  for(const[index,reverse]of[[0,true],[sections.length-1,false]]){
    const[z,lo,hi]=sections[index],center=p.length/3;p.push(0,(lo+hi)/2,z);uv.push(.5,.5);
    for(let j=0;j<=n;j++){const k=(index*(n+1)+j)*3;p.push(...p.slice(k,k+3));uv.push(j/n,0);
      if(j)reverse?ix.push(center,center+j+1,center+j):ix.push(center,center+j,center+j+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();b.part(g,material);
}

function markings(keep){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');
  c.fillStyle='#b9bdb3';c.font='600 58px Arial';c.fillText('RAPTOR / MG',24,76);c.font='21px monospace';c.fillText('NEON INDUSTRIES  /  FIELD SUPPORT',27,112);
  c.fillStyle='#8a928e';c.font='19px monospace';c.fillText('NB-110482  //  AUTO',29,147);
  c.fillStyle='#d6c59c';c.font='bold 28px Arial';c.fillText('110 / LINKED',20,208);c.font='18px monospace';c.fillText('FIELD PACK',24,239);
  c.fillStyle='#aeb6b5';c.font='bold 23px Arial';c.fillText('RAPTOR',416,202);c.font='17px monospace';c.fillText('TACTICAL SERIES',416,230);
  c.fillStyle='#b3bab4';c.font='bold 23px monospace';c.fillText('S    A',710,49);c.fillStyle='#c94d3e';c.fillRect(793,63,10,10);
  c.fillStyle='#a7b0ae';c.font='18px monospace';c.fillText('01  02  03  04',675,124);
  const map=keep(new THREE.CanvasTexture(canvas));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}

// All static fittings are merged by finish. Only the bolt, belt and a small pool
// of casings animate, keeping sustained fire free of geometry/texture allocations.
export function createBloomMachineGunModel(keep,shared){
  const finish=(base,color,roughness,metalness)=>{const m=keep(base.clone());m.color.setHex(color);m.roughness=roughness;m.metalness=metalness;return m;};
  const receiver=finish(shared.steel,0x647074,.4,.93),steel=finish(shared.edge,0xc8d0ce,.24,1),dark=finish(shared.dark,0x303a40,.42,.95);
  for(const m of[receiver,steel,dark]){m.envMap=shared.chromeEnvMap;m.envMapIntensity=1;m.bumpScale=.000045;}
  const polymer=finish(shared.grip,0x2c3332,.84,0),rubber=finish(shared.grip,0x141b1c,.95,0);
  polymer.bumpScale=.0002;rubber.bumpScale=.00055;
  const cloth=finish(shared.grip,0x505644,.97,0);cloth.bumpMap=combatSurface('fabric',keep);cloth.bumpScale=.00035;
  const brass=finish(shared.brass,0xc3a164,.33,.85),copper=finish(shared.brass,0x9f674b,.36,.85),black=shared.black;
  const red=finish(shared.paint,0x9e3b2e,.55,.12);
  const atlas=markings(keep),print=keep(new THREE.MeshStandardMaterial({map:atlas,transparent:true,depthWrite:false,roughness:.75,metalness:.1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));
  function decal(b,region,size,pos,rot){
    const g=new THREE.PlaneGeometry(...size),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(region[0]+uv.getX(i)*region[2])/1024,1-(region[1]+(1-uv.getY(i))*region[3])/256);
    b.part(g,print,pos,rot);
  }
  function pin(b,x,y,z,r=.004){
    b.part(new THREE.CylinderGeometry(r,r,.003,12),steel,[x,y,z],[0,0,Math.PI/2]);
    b.part(new THREE.CylinderGeometry(r*.48,r*.48,.001,6),black,[x+Math.sign(x)*.002,y,z],[0,0,Math.PI/2]);
  }
  const b=combatBuilder(keep);
  // Stamped side walls around a recessed action, with an open right ejection port.
  const receiverOutline=[[-.373,.045],[-.373,.139],[-.348,.167],[-.033,.167],[.024,.136],[.032,.054],[.006,.027],[-.315,.027]];
  profile(b,receiverOutline,.007,receiver,{x:-.065,bevel:.004});
  profile(b,receiverOutline,.007,receiver,{x:.065,bevel:.004,holes:[[[-.245,.077],[-.105,.077],[-.105,.129],[-.245,.129]]]});
  b.box([.113,.078,.318],black,[0,.088,-.169],undefined,.006);
  b.box([.123,.017,.337],dark,[0,.025,-.16],undefined,.004);
  b.box([.122,.083,.025],receiver,[0,.087,.023],undefined,.007);
  b.box([.122,.09,.025],dark,[0,.092,-.362],undefined,.006);
  // Hinged feed cover, its machined shoulder and a full-length low mounting rail.
  profile(b,[[-.358,.165],[-.335,.191],[-.065,.191],[-.025,.17]],.125,dark,{bevel:.004});
  b.box([.135,.004,.263],steel,[0,.167,-.193],undefined,.001);
  b.box([.031,.008,.29],dark,[0,.195,-.182],undefined,.0015);
  for(let i=0;i<17;i++)b.box([.044,.005,.007],receiver,[0,.202,-.046-i*.017],undefined,.0007);
  b.tube(.011,.149,dark,[0,.165,-.339],[0,0,Math.PI/2]);
  for(const side of[-1,1]){
    for(const[z,y]of[[-.34,.05],[-.296,.142],[-.055,.051],[.014,.108]])pin(b,side*.071,y,z);
    b.box([.002,.004,.238],steel,[side*.07,.039,-.179],undefined,.0006);
    b.box([.008,.028,.027],polymer,[side*.072,.137,-.041],undefined,.003);
  }
  decal(b,[0,0,635,156],[.165,.038],[-.0705,.14,-.18],[0,-Math.PI/2,0]);
  b.tube(.008,.007,dark,[-.076,.058,-.024],[0,0,Math.PI/2]);
  b.box([.006,.011,.033],steel,[-.081,.06,-.011],[.27,0,0],.003);
  decal(b,[690,15,156,70],[.042,.019],[-.072,.078,-.028],[0,-Math.PI/2,0]);
  b.tube(.002,.0015,red,[-.074,.073,-.006],[0,0,Math.PI/2]);
  // Tapered barrel, gas tube and vented fore-end with real open slots on both sides.
  b.part(new THREE.CylinderGeometry(.021,.027,.625,40),dark,[0,.13,-.684],[Math.PI/2,0,0]);
  b.tube(.01,.515,receiver,[0,.074,-.654]);
  const vents=[];
  for(let i=0;i<6;i++){const z=-.435-i*.044;vents.push([[z,.084],[z-.026,.084],[z-.031,.09],[z-.031,.138],[z-.005,.138],[z,.132]]);}
  for(const side of[-1,1]){
    profile(b,[[-.748,.076],[-.737,.148],[-.709,.162],[-.401,.162],[-.385,.139],[-.396,.064],[-.718,.064]],.005,dark,{x:side*.047,bevel:.0013,holes:vents});
    b.box([.004,.007,.279],receiver,[side*.051,.071,-.566],undefined,.001);
    for(const z of[-.406,-.725])pin(b,side*.052,.105,z,.0036);
  }
  b.box([.072,.009,.326],polymer,[0,.059,-.56],undefined,.004);
  for(let i=0;i<7;i++)b.box([.074,.003,.013],rubber,[0,.053,-.427-i*.04],undefined,.001);
  for(const z of[-.397,-.722]){
    b.ring(.029,.004,receiver,[0,.13,z]);b.box([.062,.011,.016],dark,[0,.165,z],undefined,.002);
  }
  // Compact gas block and folded bipod legs hug the underside of the fore-end.
  b.box([.057,.069,.027],dark,[0,.1,-.815],undefined,.005);b.tube(.016,.037,receiver,[0,.075,-.843]);
  for(const side of[-1,1]){
    b.tube(.009,.238,dark,[side*.055,.032,-.609]);b.tube(.005,.19,steel,[side*.055,.032,-.51]);
    b.box([.023,.014,.038],rubber,[side*.055,.028,-.411],undefined,.003);
    pin(b,side*.059,.055,-.728,.008);
  }
  // Open muzzle brake: annular ends and six ribs leave visible exhaust slots.
  for(const z of[-1.008,-1.069]){
    const g=new THREE.LatheGeometry([new THREE.Vector2(.016,-.005),new THREE.Vector2(.016,.005),new THREE.Vector2(.029,.005),new THREE.Vector2(.029,-.005)].reverse(),40);
    b.part(g,steel,[0,.13,z],[Math.PI/2,0,0]);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;b.box([.009,.009,.052],dark,[Math.cos(a)*.024,.13+Math.sin(a)*.024,-1.039],[0,0,a],.0013);
  }
  b.tube(.0155,.002,black,[0,.13,-.994]);b.ring(.024,.002,dark,[0,.13,-.972]);
  // Protected front post and low aperture rear sight; no glowing decorative bars.
  b.box([.029,.015,.037],dark,[0,.164,-.844],undefined,.003);
  b.box([.004,.034,.004],steel,[0,.188,-.843],undefined,.0006);
  for(const side of[-1,1])b.box([.004,.033,.024],dark,[side*.016,.187,-.843],[0,0,-side*.15],.0015);
  b.box([.042,.012,.036],dark,[0,.202,-.04],undefined,.002);
  b.ring(.009,.0024,steel,[0,.224,-.041]);
  for(const side of[-1,1])b.box([.004,.028,.026],dark,[side*.018,.219,-.039],undefined,.002);
  // Carry handle folds to the right of the sight line with a molded grip sleeve.
  const handle=new THREE.CatmullRomCurve3([new THREE.Vector3(.043,.15,-.385),new THREE.Vector3(.08,.23,-.402),new THREE.Vector3(.082,.246,-.509),new THREE.Vector3(.054,.155,-.551)]);
  b.part(new THREE.TubeGeometry(handle,24,.006,8),steel);b.tube(.012,.091,rubber,[.082,.242,-.463]);
  for(let i=0;i<7;i++)b.ring(.012,.0015,polymer,[.082,.242,-.429-i*.011]);
  // Pistol grip, curved trigger guard and safety behind the receiver.
  profile(b,[[-.042,.025],[.027,.025],[.044,-.013],[.089,-.159],[.081,-.19],[.016,-.193],[-.009,-.128]],.071,polymer,{bevel:.009});
  for(const side of[-1,1]){
    profile(b,[[.001,-.034],[.029,-.036],[.065,-.153],[.055,-.171],[.025,-.172],[.006,-.116]],.002,rubber,{x:side*.042,bevel:.002});
    for(let i=0;i<9;i++)b.box([.001,.002,.027],polymer,[side*.044,-.06-i*.011,.024+i*.0032],[-.22,0,0],.0004);
    pin(b,side*.041,-.174,.042,.0035);
  }
  b.box([.079,.016,.07],rubber,[0,-.195,.049],[-.17,0,0],.005);
  const guard=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.021,-.142),new THREE.Vector3(0,-.047,-.148),new THREE.Vector3(0,-.072,-.103),new THREE.Vector3(0,-.07,-.049),new THREE.Vector3(0,-.016,-.019)]);
  b.part(new THREE.TubeGeometry(guard,24,.006,8),dark);
  const trigger=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.014,-.079),new THREE.Vector3(0,-.031,-.094),new THREE.Vector3(0,-.052,-.075)]);
  b.part(new THREE.TubeGeometry(trigger,10,.0038,8),steel);
  // Skeletal stock, metal extension, cheek rest and shaped rubber shoulder pad.
  b.box([.107,.083,.027],dark,[0,.083,.045],undefined,.007);
  b.tube(.022,.21,dark,[0,.095,.156]);b.ring(.026,.004,steel,[0,.095,.071]);
  profile(b,[[.151,.121],[.341,.131],[.371,.103],[.372,-.106],[.34,-.118],[.114,-.017],[.109,.013],[.151,.019]],.074,polymer,
    {bevel:.005,holes:[[[.176,.002],[.324,.002],[.324,-.07],[.193,-.014]]]});
  oval(b,[[.154,.102,.124,.068],[.179,.101,.143,.085],[.305,.101,.145,.085],[.337,.09,.128,.067]],rubber);
  oval(b,[[.367,-.109,.102,.079],[.376,-.122,.111,.096],[.39,-.123,.109,.101],[.4,-.111,.097,.091]],rubber,.7);
  for(let i=0;i<12;i++){
    const y=.08-i*.016,ny=(y+.007)/.104,w=.091*Math.pow(1-Math.pow(Math.abs(ny),2/.7),.7/2)*.89;
    b.box([w,.002,.002],dark,[0,y,.4],undefined,.0006);
  }
  for(const side of[-1,1]){
    pin(b,side*.041,.058,.327);pin(b,side*.041,-.077,.343);
    b.ring(.009,.002,steel,[side*.043,-.078,.341],[0,Math.PI/2,0]);
    decal(b,[401,169,248,70],[.072,.021],[side*.0405,.055,.263],[0,side*Math.PI/2,0]);
  }
  b.box([.041,.01,.074],dark,[0,-.027,.162],[.32,0,0],.003);
  // Canvas ammunition pack under the feed tray, with reinforced seams and clasps.
  b.box([.166,.182,.186],cloth,[-.128,-.073,-.236],[0,0,-.04],.02);
  b.box([.176,.021,.192],dark,[-.128,.025,-.236],undefined,.005);
  for(const z of[-.304,-.168]){
    b.box([.008,.163,.013],polymer,[-.214,-.071,z],undefined,.003);
    for(let i=0;i<18;i++)b.box([.001,.003,.0015],receiver,[-.219,-.143+i*.008,z+.008],undefined,.0003);
  }
  b.box([.017,.042,.033],steel,[-.216,.005,-.235],undefined,.003);
  b.box([.018,.024,.02],dark,[-.226,.005,-.235],undefined,.002);
  decal(b,[0,168,318,80],[.088,.025],[-.218,-.073,-.235],[0,-Math.PI/2,0]);
  // Feed opening and cartridge guide are visible between the pack and action.
  b.box([.011,.042,.099],black,[-.077,.108,-.254],undefined,.004);
  b.box([.09,.006,.085],steel,[-.11,.081,-.254],undefined,.002);
  b.box([.009,.018,.09],dark,[-.157,.071,-.254],undefined,.003);
  const root=b.finish('RAPTOR-MG / tactical belt-fed machine gun');
  const feed=combatBuilder(keep);
  for(let i=0;i<6;i++){
    const x=-.092-i*.023,y=.111-.0025*i*i,z=-.244;
    feed.tube(.007,.046,brass,[x,y,z]);feed.tube(.008,.003,steel,[x,y,z+.026]);
    feed.part(new THREE.ConeGeometry(.0068,.019,16),copper,[x,y,z-.032],[-Math.PI/2,0,0]);
    for(const dz of[-.008,.008])feed.ring(.0075,.0012,dark,[x,y,z+dz]);
    if(i<5){
      const dx=-.023,dy=-.0025*((i+1)*(i+1)-i*i),length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
      // Each connecting plate reaches both cartridge loops as the belt bends.
      for(const dz of[-.008,.008]){
        feed.box([length,.0028,.005],dark,[x+dx/2,y+dy/2+.006,z+dz],[0,0,angle],.0005);
        feed.box([length*.8,.0007,.001],steel,[x+dx/2,y+dy/2+.0076,z+dz+.0017],[0,0,angle],.0002);
      }
    }
  }
  const belt=feed.finish('RAPTOR / moving ammunition belt');root.add(belt);
  const action=combatBuilder(keep);action.box([.006,.039,.105],steel,[.064,.104,-.18],undefined,.003);
  action.box([.03,.011,.028],dark,[.08,.092,-.153],undefined,.0025);
  for(let i=0;i<5;i++)action.box([.003,.018,.002],dark,[.068,.109,-.202+i*.008],undefined,.0003);
  const bolt=action.finish('RAPTOR / cycling bolt');root.add(bolt);
  const shellBuilder=combatBuilder(keep);shellBuilder.tube(.0065,.036,brass,[0,0,0],[0,0,0]);shellBuilder.tube(.0074,.003,steel,[0,-.019,0],[0,0,0]);
  shellBuilder.tube(.0058,.001,black,[0,.018,0],[0,0,0]);
  const shell=shellBuilder.finish('RAPTOR / spent casing'),casings=[];
  for(let i=0;i<4;i++){const mesh=i?shell.clone():shell;mesh.name='RAPTOR / spent casing '+i;mesh.visible=false;root.add(mesh);casings.push({mesh,age:1});}
  let lastAge=10,lastClock=0,cursor=0,ejected=false;
  root.userData.muzzle=[0,.13,-1.075];
  root.userData.animate=(age,clock=age)=>{
    const dt=Math.max(0,Math.min(.1,clock-lastClock));lastClock=clock;
    const reset=age>2;if(age<lastAge)ejected=false;
    const pulse=age<.088?Math.sin(Math.PI*THREE.MathUtils.clamp(age/.088,0,1)):0;
    bolt.position.z=pulse*.043;belt.position.x=pulse*.004;belt.rotation.z=pulse*.012;
    for(const casing of casings){
      casing.age=reset?1:casing.age+dt;const t=casing.age;
      casing.mesh.visible=t<.32;
      if(casing.mesh.visible){casing.mesh.position.set(.08+t*1.05,.102+t*.65-t*t*2.5,-.17+t*.22);casing.mesh.rotation.set(t*21,.3+t*12,t*17);}
    }
    if(!reset&&!ejected&&age>=.016&&age<.095){
      const casing=casings[cursor];cursor=(cursor+1)%casings.length;casing.age=0;casing.mesh.visible=true;
      casing.mesh.position.set(.08,.102,-.17);casing.mesh.rotation.set(0,.3,0);ejected=true;
    }
    if(reset)ejected=false;lastAge=age;
  };
  root.userData.animate(10,0);root.visible=false;return root;
}
