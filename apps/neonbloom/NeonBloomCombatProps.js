import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const hash=(x,y)=>{let n=Math.imul(x+41,374761393)^Math.imul(y+17,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const clamp=value=>Math.max(0,Math.min(255,value));

// One kit for all three stages and dropped loot. Static parts are baked by
// material, then cloned with shared geometry/textures; collecting loot allocates
// and disposes no GPU resources. Dimensions retain the existing gameplay radius.
export function createBloomCombatProps(renderer,resources){
  const keep=value=>(resources.add(value),value);
  const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const texture=(image,color=false)=>{
    const map=keep(new THREE.CanvasTexture(image));map.anisotropy=anisotropy;
    if(color)map.colorSpace=THREE.SRGBColorSpace;return map;
  };
  const material=(name,options)=>keep(new THREE.MeshStandardMaterial({name,...options}));
  function finish(name,base,kind){
    const w=kind==='drum'?1024:256,h=kind==='drum'?512:256;
    const color=canvas(w,h),data=canvas(w,h),c=color.getContext('2d'),d=data.getContext('2d');
    const rgb=c.createImageData(w,h),packed=d.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4,grain=hash(x,y),u=x/w,v=y/h;
      const edge=Math.max(0,1-Math.min(v,1-v)*24);
      const cloud=(Math.sin(u*Math.PI*18+Math.sin(v*31))*.5+Math.sin(v*49+u*39)*.25+.75)/1.5;
      const scuff=hash(Math.floor(x/5),Math.floor(y/3));
      const seam=Math.min(u,1-u)<.005;
      const rust=(kind==='drum'||kind==='lid')&&(edge>.2&&grain> .36||cloud>.86&&scuff>.64||seam&&grain>.2);
      const scratch=kind!=='steel'&&hash(Math.floor(x/2),Math.floor(y/17))>.994&&grain>.42;
      const variation=1+(grain-.5)*.08+Math.sin(v*95)*.018-cloud*.07;
      for(let channel=0;channel<3;channel++){
        const tone=rust?[76,44,26][channel]*(.7+grain*.6):scratch?[124,128,115][channel]:base[channel]*variation;
        rgb.data[i+channel]=clamp(tone);
      }
      rgb.data[i+3]=255;
      packed.data[i]=clamp(130+(grain-.5)*12-(rust?32:0)-(scratch?17:0));
      packed.data[i+1]=clamp(rust?232:kind==='steel'?85+grain*22:148+grain*24+(scratch?-36:0));
      packed.data[i+2]=rust?20:scratch?210:kind==='steel'?220:65;
      packed.data[i+3]=255;
    }
    c.putImageData(rgb,0,0);d.putImageData(packed,0,0);
    if(kind==='drum'){
      c.textAlign='center';c.fillStyle='rgba(240,221,185,.78)';
      for(const x of [256,768]){
        c.font='bold 24px monospace';c.fillText('NEON / INDUSTRIAL',x,73);
        c.font='bold 16px monospace';c.fillText('COMBUSTIBLE  /  200 L',x,105);
        c.fillStyle='rgba(232,215,180,.58)';c.font='14px monospace';c.fillText('UN 1203    LOTE NB-042',x,445);
        c.fillStyle='rgba(240,221,185,.78)';
      }
      // Small chipped paint breaks the stencils as well as the colored coating.
      for(let i=0;i<450;i++){c.fillStyle='rgba(49,34,25,.25)';c.fillRect(hash(i,1)*w,hash(i,2)*h,1+hash(i,3)*4,1);}
    }
    const map=texture(color,true),surface=texture(data);
    return material(name,{map,roughnessMap:surface,metalnessMap:surface,bumpMap:surface,bumpScale:kind==='steel'?.0015:.003,roughness:1,metalness:1,envMapIntensity:1.2});
  }
  const paint=finish('Barril / acero pintado, pintura saltada y oxido',[153,48,28],'drum');
  const lidPaint=finish('Barril / tapa de acero gastada',[137,43,26],'lid');
  const olive=finish('Municion / chapa oliva satinada',[73,84,62],'crate');
  const cabinet=finish('Control / chapa grafito satinada',[41,57,63],'cabinet');
  const steel=finish('Acero / cepillado fino',[122,132,132],'steel');
  const dark=material('Acero pavonado / cantos y cierres',{color:0x273337,metalness:.72,roughness:.38});
  const rubber=material('Goma y espuma protectora',{color:0x141c1e,metalness:0,roughness:.94});
  const brass=material('Laton / culotes de cartucho',{color:0xc9a15a,metalness:.82,roughness:.29});
  const shellRed=material('Cartucho / polimero rojo',{color:0x9f3429,metalness:.06,roughness:.46});
  const ochre=material('Marcas de seguridad',{color:0xdfb34e,metalness:.14,roughness:.65});
  const copper=material('Ojiva / cobre satinado',{color:0xb87542,metalness:.78,roughness:.31});
  const teal=material('Botiquin / esmalte verde medico',{color:0x268e83,metalness:.25,roughness:.47});
  const ledLocked=material('Control / estado',{color:0xc88a44,emissive:0xff9b37,emissiveIntensity:.85,roughness:.23});
  const ledReady=material('Control / listo',{color:0x4dc5bc,emissive:0x26d2c5,emissiveIntensity:.85,roughness:.23});
  const ledDone=material('Control / completado',{color:0x82d998,emissive:0x57cc68,emissiveIntensity:.85,roughness:.23});
  const pale=material('Botiquin / carcasa esmaltada',{color:0xd0d9cb,metalness:.22,roughness:.53});

  function label(type){
    const c=canvas(512,256),ctx=c.getContext('2d');
    ctx.fillStyle=type==='danger'?'#e9dec7':type==='health'?'#d9e1ce':'#d9c38d';ctx.fillRect(0,0,512,256);
    for(let i=0;i<6000;i++){
      ctx.fillStyle=`rgba(41,38,25,${hash(i,13)*.055})`;ctx.fillRect(hash(i,7)*512,hash(i,9)*256,1,1);
    }
    ctx.strokeStyle='#333a30';ctx.lineWidth=3;ctx.strokeRect(9,9,494,238);
    ctx.fillStyle='#283229';ctx.textAlign='left';
    if(type==='danger'){
      ctx.save();ctx.translate(105,120);ctx.rotate(Math.PI/4);ctx.fillStyle='#a53023';ctx.fillRect(-57,-57,114,114);ctx.fillStyle='#f0e9d8';ctx.fillRect(-46,-46,92,92);ctx.restore();
      ctx.fillStyle='#1b2725';ctx.beginPath();ctx.moveTo(105,73);ctx.bezierCurveTo(126,96,109,98,125,114);ctx.bezierCurveTo(151,142,116,166,92,152);ctx.bezierCurveTo(65,139,79,117,89,104);ctx.bezierCurveTo(86,127,108,121,105,73);ctx.fill();
      ctx.fillRect(77,162,55,4);ctx.font='900 36px Arial';ctx.fillText('PELIGRO',193,82);
      ctx.font='bold 23px Arial';ctx.fillText('INFLAMABLE',193,121);ctx.font='18px monospace';ctx.fillText('UN 1203 / CLASE 3',193,153);
      ctx.font='bold 17px Arial';ctx.fillText('MANTENER LEJOS DEL CALOR',193,192);
    }else if(type==='health'){
      ctx.fillStyle='#26786a';ctx.fillRect(40,97,92,30);ctx.fillRect(71,66,30,92);
      ctx.font='900 42px Arial';ctx.fillText('BOTIQU\u00cdN',160,99);ctx.font='bold 24px monospace';ctx.fillText('PRIMEROS AUXILIOS',160,138);
      ctx.font='20px monospace';ctx.fillText('NB / EQUIPO DE CAMPO',35,214);
    }else{
      ctx.font='900 52px Arial';ctx.fillText('MUNICI\u00d3N',29,76);
      ctx.font='bold 26px monospace';ctx.fillText('12 GA   /   CARGA MIXTA',29,119);
      ctx.fillRect(29,141,454,2);ctx.font='20px monospace';ctx.fillText('NEONBLOOM / NB-042',29,177);
      ctx.font='bold 17px monospace';ctx.fillText('MANTENER SECO',29,223);
      for(let i=0;i<50;i++){ctx.fillRect(325+i*3,193,hash(i,90)>.5?1:2,33);}
    }
    for(let i=0;i<120;i++){ctx.fillStyle='rgba(79,62,36,.18)';ctx.fillRect(hash(i,31)*512,hash(i,32)*256,1+hash(i,33)*11,1);}
    return material('Etiqueta / '+type,{map:texture(c,true),roughness:.84,metalness:0});
  }
  const dangerLabel=label('danger'),ammoLabel=label('ammo'),healthLabel=label('health');
  const geometryCache=new Map();
  function geometry(key,make){if(!geometryCache.has(key))geometryCache.set(key,make());return geometryCache.get(key);}
  function part(root,g,m,x=0,y=0,z=0,rotation=null){const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);if(rotation)mesh.rotation.set(...rotation);root.add(mesh);return mesh;}
  const box=(r,m,x,y,z,w,h,d,bevel=.012)=>part(r,geometry(['box',w,h,d,bevel].join(','),()=>bevel?new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,w/3,h/3,d/3)):new THREE.BoxGeometry(w,h,d)),m,x,y,z);
  const cylinder=(r,m,x,y,z,radius,height,top=radius,segments=radius<.1?16:32)=>part(r,geometry(['cyl',radius,height,top,segments].join(','),()=>new THREE.CylinderGeometry(top,radius,height,segments)),m,x,y,z);
  const ring=(r,m,x,y,z,radius,tube)=>part(r,geometry(['ring',radius,tube].join(','),()=>new THREE.TorusGeometry(radius,tube,radius<.1?4:6,radius<.1?16:48)),m,x,y,z,[-Math.PI/2,0,0]);
  const plaque=(r,m,x,y,z,w,h)=>part(r,geometry(['plane',w,h].join(','),()=>new THREE.PlaneGeometry(w,h)),m,x,y,z);
  function bake(root,name){
    root.updateMatrixWorld(true);const batches=new Map(),result=new THREE.Group();result.name=name;
    root.traverse(node=>{
      if(!node.isMesh)return;
      const g=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone();g.applyMatrix4(node.matrixWorld);
      if(!batches.has(node.material))batches.set(node.material,[]);batches.get(node.material).push(g);
    });
    for(const [m,parts] of batches){
      const g=keep(mergeGeometries(parts,false));parts.forEach(p=>p.dispose());g.computeBoundingSphere();
      const mesh=new THREE.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=m.name;result.add(mesh);
    }
    return result;
  }
  function shell(root,x,y,z,tilt=0){
    const r=new THREE.Group();r.position.set(x,y,z);r.rotation.z=tilt;root.add(r);
    cylinder(r,shellRed,0,.145,0,.038,.23);
    cylinder(r,brass,0,.034,0,.042,.06);
    cylinder(r,brass,0,.008,0,.046,.014);
    cylinder(r,copper,0,0,0,.013,.003);
    for(const height of [.075,.105,.135,.165,.195,.225])ring(r,shellRed,0,height,0,.0375,.0013);
    cylinder(r,shellRed,0,.261,0,.035,.008,.031,12);
    for(let i=0;i<6;i++){
      const seam=box(r,dark,0,.266,0,.0015,.001,.028,0);seam.rotation.y=i*Math.PI/3;
    }
    // Printed brass-yellow band remains readable at gameplay distance.
    cylinder(r,ochre,0,.214,0,.0383,.015);
  }
  function rocket(root,x,y,z,scale=1){
    const r=new THREE.Group();r.position.set(x,y,z);r.scale.setScalar(scale);root.add(r);
    cylinder(r,olive,0,.25,0,.055,.36);
    cylinder(r,dark,0,.062,0,.044,.04);
    cylinder(r,copper,0,.465,0,.055,.07,.038);
    part(r,geometry('rocket-nose',()=>new THREE.LatheGeometry([new THREE.Vector2(.038,0),new THREE.Vector2(.029,.025),new THREE.Vector2(.013,.057),new THREE.Vector2(0,.073)],24)),copper,0,.5,0);
    for(const height of [.37,.39])cylinder(r,ochre,0,height,0,.056,.01);
    for(let i=0;i<4;i++){
      const fin=new THREE.Group();fin.rotation.y=i*Math.PI/2;r.add(fin);
      box(fin,dark,0,.1,.064,.009,.12,.07,.002);
    }
    cylinder(r,steel,0,.031,0,.046,.015);cylinder(r,rubber,0,.021,0,.027,.005);
  }
  function barrel(){
    const r=new THREE.Group();
    const profile=[[.392,.025],[.42,.045],[.422,.08],[.406,.105],[.415,.26],[.418,.29],[.438,.315],[.44,.34],[.418,.366],[.421,.58],[.418,.792],[.439,.815],[.44,.842],[.416,.869],[.406,1.045],[.422,1.068],[.423,1.105],[.402,1.125]];
    part(r,geometry('drum-shell',()=>new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),48)),paint);
    cylinder(r,dark,0,.035,0,.396,.035);
    cylinder(r,lidPaint,0,1.103,0,.402,.026);
    for(const y of [.065,.329,.828,1.104])ring(r,steel,0,y,0,y===.329||y===.828?.438:.421,.009);
    ring(r,lidPaint,0,1.119,0,.357,.004);ring(r,lidPaint,0,1.12,0,.324,.0025);
    // Threaded filling bung and smaller vent, with recessed hexagonal caps.
    for(const [x,z,radius] of [[.21,.13,.061],[-.23,-.14,.033]]){
      cylinder(r,dark,x,1.124,z,radius+.009,.013);
      cylinder(r,steel,x,1.137,z,radius,.02,radius,6);
      cylinder(r,dark,x,1.149,z,radius*.69,.004,radius*.69,6);
      box(r,steel,x,1.154,z,radius*1.05,.008,.014,.002);
      ring(r,paint,x,1.123,z,radius+.018,.004);
    }
    const curved=geometry('drum-hazard',()=>new THREE.CylinderGeometry(.423,.423,.25,20,1,true,-.54,1.08));
    part(r,curved,dangerLabel,0,.59,0);part(r,curved,dangerLabel,0,.59,0,[0,Math.PI,0]);
    return bake(r,'Barril / combustible industrial');
  }
  function crate(){
    const r=new THREE.Group();
    box(r,olive,0,.275,0,.96,.49,.67,.026);
    box(r,rubber,0,.524,0,.895,.014,.61,.01);
    box(r,dark,0,.54,0,.94,.026,.65,.012);
    // Foam tray is inset; cartridges protrude from the top rather than a symbol.
    box(r,rubber,0,.555,0,.85,.035,.56,.012);
    for(const side of [-1,1]){
      for(const z of [-.28,.28])box(r,dark,side*.454,.29,z,.042,.45,.058,.009);
      box(r,olive,side*.47,.29,0,.034,.21,.3,.007);
      for(const z of [-.11,.11])box(r,steel,side*.499,.32,z,.03,.08,.035,.004);
      box(r,dark,side*.516,.29,0,.035,.036,.25,.009);
      box(r,rubber,side*.516,.29,0,.039,.039,.15,.01);
    }
    for(const x of [-.33,.33]){
      box(r,steel,x,.41,.345,.09,.145,.026,.009);box(r,dark,x,.416,.364,.052,.077,.022,.006);
      cylinder(r,steel,x,.35,.372,.012,.012,.012,8).rotation.x=Math.PI/2;
      cylinder(r,steel,x,.532,-.342,.034,.14).rotation.z=Math.PI/2;
      box(r,dark,x,.044,0,.13,.055,.64,.008);
    }
    const lid=new THREE.Group();lid.position.set(0,.55,-.322);lid.rotation.x=-1.9;r.add(lid);
    box(lid,olive,0,0,.322,.97,.075,.67,.023);
    box(lid,rubber,0,-.043,.322,.885,.012,.585,.01);
    box(lid,olive,0,-.052,.322,.83,.014,.53,.012);
    const inner=plaque(lid,ammoLabel,0,-.061,.322,.66,.33);inner.rotation.x=Math.PI/2;
    for(const x of [-.34,.34])box(lid,steel,x,-.045,.65,.09,.055,.05,.006);
    plaque(r,ammoLabel,0,.26,.338,.43,.215);
    for(const z of [-.13,.06])for(const x of [-.29,-.17,-.05]){
      cylinder(r,dark,x,.579,z,.05,.012);shell(r,x,.523,z);
    }
    rocket(r,.18,.32,-.1,.9);rocket(r,.33,.32,.1,.9);
    box(r,ochre,.25,.578,0,.035,.008,.49,.002);
    return bake(r,'Caja de municiones / abierta');
  }
  function consoleScreen(kind){
    const c=canvas(384,256),ctx=c.getContext('2d');
    const title={gate:'ACCESO 02',power:'ENERGIA',exit:'SALIDA', 'grave-exit':'PORTON'}[kind];
    const subtitle={gate:'PERSIANA / MANUAL',power:'TABLERO DE RED',exit:'SALIDA / BLOQUEADA','grave-exit':'CERRADURA / NORTE'}[kind];
    ctx.fillStyle='#071720';ctx.fillRect(0,0,384,256);
    ctx.strokeStyle='rgba(71,186,184,.13)';ctx.lineWidth=1;
    for(let x=0;x<384;x+=24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,256);ctx.stroke();}
    for(let y=0;y<256;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(384,y);ctx.stroke();}
    ctx.strokeStyle='#4cb6b2';ctx.lineWidth=4;ctx.strokeRect(8,8,368,240);
    ctx.strokeStyle='#e6af65';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(22,46);ctx.lineTo(362,46);ctx.moveTo(22,203);ctx.lineTo(362,203);ctx.stroke();
    ctx.fillStyle='#87eee4';ctx.font='700 15px monospace';ctx.fillText('NB / CENTRAL DE CONTROL',24,33);
    ctx.fillStyle='#e5e4d0';ctx.font='900 32px Arial';ctx.fillText(title,24,97);
    ctx.fillStyle='#d5ad72';ctx.font='bold 17px monospace';ctx.fillText(subtitle,24,127);
    ctx.strokeStyle='#77d2ca';ctx.lineWidth=5;ctx.beginPath();ctx.arc(304,152,25,.18,Math.PI*1.79);ctx.stroke();
    ctx.strokeStyle='#9db8af';ctx.lineWidth=3;ctx.strokeRect(297,151,15,14);ctx.beginPath();ctx.arc(304.5,151,7,Math.PI,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#9ddcd4';ctx.font='bold 14px monospace';ctx.fillText('ESPERANDO ORDEN',24,181);
    ctx.fillStyle='#b0c8c1';ctx.font='13px monospace';ctx.fillText('E / ACTIVAR   //   NB-042',24,228);
    const map=texture(c,true);
    return material('Control / pantalla '+kind,{map,emissiveMap:map,emissive:0x6cb0af,emissiveIntensity:.46,metalness:0,roughness:.3});
  }
  function controlStation(kind){
    const r=new THREE.Group(),screen=consoleScreen(kind);
    // Cast metal casing, inset face and serviceable fasteners keep the stations
    // legible even when their floating sign is outside the camera view.
    box(r,dark,0,.045,0,1.03,.09,.8,.018);
    box(r,cabinet,0,.67,0,.89,1.22,.69,.035);
    box(r,steel,0,1.3,0,.93,.065,.73,.017);
    box(r,dark,0,1.345,-.008,.85,.047,.67,.008);
    box(r,cabinet,0,1.385,-.008,.82,.055,.64,.012);
    for(const side of [-1,1]){
      box(r,steel,side*.44,.69,.29,.035,1.12,.046,.006);
      box(r,steel,side*.44,.69,-.29,.035,1.12,.046,.006);
      box(r,dark,side*.42,.19,.355,.075,.13,.034,.008);
      for(const y of [.18,1.19]){
        cylinder(r,steel,side*.38,y,.372,.013,.011,.013,8).rotation.x=Math.PI/2;
      }
    }
    box(r,dark,0,1.055,.355,.8,.51,.065,.018);
    box(r,steel,0,1.055,.388,.746,.456,.014,.012);
    box(r,rubber,0,1.055,.402,.702,.412,.011,.009);
    plaque(r,screen,0,1.055,.409,.672,.378);
    box(r,dark,0,.685,.37,.76,.145,.043,.011);
    for(const x of [-.305,-.18,.18,.305]){
      cylinder(r,dark,x,.685,.398,.044,.024,.044,20).rotation.x=Math.PI/2;
      cylinder(r,x<0?ochre:steel,x,.685,.413,.022,.01,.022,16).rotation.x=Math.PI/2;
    }
    box(r,steel,0,.393,.355,.69,.345,.018,.012);
    box(r,dark,0,.393,.369,.62,.281,.014,.006);
    for(let i=0;i<5;i++)box(r,steel,-.222+i*.111,.42,.381,.062,.011,.008,.002);
    for(const x of [-.23,.23]){
      box(r,ochre,x,.295,.38,.027,.107,.015,.002);
      box(r,steel,x,.3,.389,.04,.037,.009,.003);
    }
    box(r,dark,0,.105,.355,.8,.07,.042,.008);
    for(const x of [-.24,0,.24])box(r,ochre,x,.107,.379,.13,.011,.006,.002);
    cylinder(r,ledLocked,.317,1.378,.355,.027,.025,.027,20).rotation.x=Math.PI/2;
    return bake(r,'Terminal / '+kind);
  }
  function medicalCase(){
    const r=new THREE.Group();
    box(r,rubber,0,.035,0,.93,.067,.7,.017);
    box(r,pale,0,.307,0,.89,.53,.67,.038);
    box(r,dark,0,.572,0,.895,.022,.67,.008);
    box(r,pale,0,.617,0,.91,.074,.69,.021);
    box(r,teal,0,.659,0,.87,.015,.65,.008);
    for(const side of [-1,1]){
      box(r,steel,side*.427,.31,0,.032,.49,.61,.007);
      box(r,dark,side*.46,.32,0,.035,.048,.28,.009);
      box(r,rubber,side*.465,.32,0,.032,.04,.17,.01);
      box(r,steel,side*.26,.285,.347,.1,.2,.03,.009);
      box(r,dark,side*.26,.29,.368,.055,.116,.028,.005);
      cylinder(r,steel,side*.325,.526,-.334,.025,.095).rotation.z=Math.PI/2;
      for(const y of [.116,.515])cylinder(r,dark,side*.36,y,.344,.013,.009,.013,8).rotation.x=Math.PI/2;
    }
    box(r,dark,0,.375,.339,.43,.275,.025,.008);
    plaque(r,healthLabel,0,.376,.356,.397,.252);
    box(r,rubber,0,.28,-.352,.26,.16,.03,.009);
    box(r,teal,0,.29,-.37,.16,.035,.009,.004);
    box(r,rubber,0,.701,0,.27,.068,.076,.014);
    box(r,steel,0,.725,0,.19,.025,.042,.008);
    box(r,pale,0,.671,.03,.13,.018,.4,.003);
    box(r,pale,0,.671,.03,.4,.018,.13,.003);
    return bake(r,'Botiquin / carcasa de campo');
  }
  function shellPickup(){
    const r=new THREE.Group();box(r,rubber,0,.028,0,.38,.055,.28,.012);
    for(const z of [-.075,.075])for(const x of [-.12,0,.12])shell(r,x,.03,z);
    box(r,olive,0,.15,-.122,.37,.085,.021,.004);
    return bake(r,'Municion / cartuchos de escopeta');
  }
  function rocketPickup(){
    const r=new THREE.Group();box(r,dark,0,.035,0,.3,.07,.2,.012);
    for(const x of [-.078,.078])rocket(r,x,.045,0,.9);
    box(r,rubber,0,.26,0,.24,.06,.14,.012);
    return bake(r,'Municion / cohetes');
  }
  function medicalPickup(){
    const r=new THREE.Group();box(r,pale,0,.14,0,.42,.27,.24,.026);
    box(r,dark,0,.14,0,.426,.018,.246,.005);
    for(const x of [-.12,.12])box(r,steel,x,.16,.125,.035,.068,.019,.004);
    for(const x of [-.07,.07])box(r,dark,x,.292,0,.025,.04,.036,.006);
    box(r,rubber,0,.313,0,.16,.022,.037,.007);plaque(r,healthLabel,0,.143,.125,.31,.155);
    return bake(r,'Botiquin / equipo de campo');
  }
  const models={barrel:barrel(),ammo:crate(),medical:medicalCase(),gate:controlStation('gate'),power:controlStation('power'),exit:controlStation('exit'),'grave-exit':controlStation('grave-exit'),shotgun:shellPickup(),rocketLauncher:rocketPickup(),health:medicalPickup()};
  for(const g of geometryCache.values())g.dispose();geometryCache.clear();
  return {
    barrel(){return models.barrel.clone();},
    ammoCrate(){return models.ammo.clone();},
    medicalCase(){return models.medical.clone();},
    controlStation(kind){return models[kind].clone();},
    setControlState(model,state){
      const indicator=model?.getObjectByName('Control / estado');
      if(indicator)indicator.material=state==='done'?ledDone:state==='ready'?ledReady:ledLocked;
    },
    pickup(type){const model=models[type];if(!model)throw new Error('Unknown pickup: '+type);return model.clone();},
  };
}
