import * as THREE from 'three';

// Shared surface maps and the room's material batches keep the extra detailing static.
export function createBloomArcadeFurniture({renderer,resources,box,cylinder,mesh,m,glow,dining}){
  const keep=o=>(resources.add(o),o), cache=new Map();
  const geometry=(key,make)=>{if(!cache.has(key))cache.set(key,keep(make()));return cache.get(key);};
  const hash=(x,y)=>{let n=Math.imul(x+71,374761393)^Math.imul(y+19,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const texture=(c,color=true,repeat=false)=>{
    const t=keep(new THREE.CanvasTexture(c));if(color)t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
  };
  const material=(name,options)=>keep(new THREE.MeshPhysicalMaterial({name,...options}));
  function surface(kind,base){
    const size=kind==='leather'?256:512,color=canvas(size,size),rough=canvas(size,size);
    const c=color.getContext('2d'),r=rough.getContext('2d'),pixels=c.createImageData(size,size),data=r.createImageData(size,size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size,v=y/size,n=hash(x,y),i=(y*size+x)*4;
      const grain=Math.sin((u*89+Math.sin(v*6.283)*.42+Math.sin(v*18.85)*.06)*6.283);
      const vein=Math.pow(Math.max(0,Math.cos((u*2+v+Math.sin(v*12.566)*.11)*6.283)),38);
      const pores=kind==='leather'?Math.pow(n,9)*17:0;
      const detail=kind==='wood'?grain*8+Math.sin(u*6.283*21)*4+(n-.5)*5:kind==='stone'?(n-.5)*9+vein*24+(n>.994?27:0):(n-.5)*6-pores;
      for(let j=0;j<3;j++)pixels.data[i+j]=Math.max(0,Math.min(255,base[j]+detail));
      pixels.data[i+3]=255;
      const value=kind==='stone'?145+(n-.5)*13-vein*12:kind==='wood'?174+grain*12:196-pores*2;
      data.data[i]=data.data[i+1]=data.data[i+2]=value;data.data[i+3]=255;
    }
    c.putImageData(pixels,0,0);r.putImageData(data,0,0);
    return {map:texture(color,true,true),relief:texture(rough,false,true)};
  }
  const walnut=surface('wood',[83,52,33]),quartz=surface('stone',[31,40,45]),hide=surface('leather',[24,77,78]);
  const wood=material('Arcade / nogal con veta fina',{map:walnut.map,bumpMap:walnut.relief,bumpScale:.006,roughnessMap:walnut.relief,roughness:1,clearcoat:.2,clearcoatRoughness:.5});
  const stone=material('Barra / cuarzo grafito pulido',{map:quartz.map,bumpMap:quartz.relief,bumpScale:.0015,roughnessMap:quartz.relief,roughness:.65,clearcoat:.55,clearcoatRoughness:.23,metalness:.05});
  const leather=material('Asientos / cuero verde petroleo',{map:hide.map,bumpMap:hide.relief,bumpScale:.004,roughnessMap:hide.relief,roughness:.95,clearcoat:.14,clearcoatRoughness:.7});
  const metalCanvas=canvas(128,128),metalContext=metalCanvas.getContext('2d'),metalPixels=metalContext.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const i=(y*128+x)*4,value=172+hash(x,y)*25+Math.sin(y*2.8)*9;
    metalPixels.data[i]=metalPixels.data[i+1]=metalPixels.data[i+2]=value;metalPixels.data[i+3]=255;
  }
  metalContext.putImageData(metalPixels,0,0);const microMetal=texture(metalCanvas,false,true);
  const graphite=material('Arcade / esmalte grafito',{color:0x1e2c34,roughness:.57,roughnessMap:microMetal,bumpMap:microMetal,bumpScale:.0007,metalness:.3,clearcoat:.36,clearcoatRoughness:.35});
  const alloy=material('Muebles / aluminio satinado',{color:0xa1b8bd,roughness:.4,roughnessMap:microMetal,bumpMap:microMetal,bumpScale:.0004,metalness:.83});
  const brass=material('Muebles / laton cepillado',{color:0xb69c65,roughness:.34,metalness:.78});
  const piping=material('Asientos / costura contrastante',{color:0x679994,roughness:.86});
  const rubber=material('Arcade / goma y rejillas',{color:0x091419,roughness:.87});
  const accents=[0x64e7e5,0xff65b5,0xecc16a].map(color=>material('Arcade / luz de acento',{color,emissive:color,emissiveIntensity:1.15,roughness:.3}));
  const buttons=[0x3fcac6,0xe84c98,0xe3ad4a].map(color=>material('Arcade / botones de resina pulida',{color,roughness:.22,clearcoat:.85,clearcoatRoughness:.14}));
  const ring=(parent,mat,x,y,z,r,t,rotation=-Math.PI/2)=>{const o=mesh(parent,geometry('ring/'+r+'/'+t,()=>new THREE.TorusGeometry(r,t,6,40)),mat,x,y,z,false);o.rotation.x=rotation;return o;};
  const sphere=(parent,mat,x,y,z,r)=>mesh(parent,geometry('sphere/'+r,()=>new THREE.SphereGeometry(r,16,10)),mat,x,y,z);
  const plane=(parent,mat,x,y,z,w,h,ry=0,rx=0)=>{const o=mesh(parent,geometry('plane/'+w+'/'+h,()=>new THREE.PlaneGeometry(w,h)),mat,x,y,z,false);o.rotation.set(rx,ry,0);return o;};
  function printed(name,c,emissive=0){
    const map=texture(c);return material(name,{map,emissiveMap:emissive?map:null,emissive:0xffffff,emissiveIntensity:emissive,roughness:.4,clearcoat:.38,clearcoatRoughness:.25});
  }
  const labels=new Map();
  function label(title,sub,accent='#80e6df'){
    const key=title+'/'+sub+'/'+accent;if(labels.has(key))return labels.get(key);
    const c=canvas(768,192),g=c.getContext('2d');g.fillStyle='#111e26';g.fillRect(0,0,768,192);
    g.strokeStyle=accent;g.lineWidth=2;g.strokeRect(12,12,744,168);
    g.fillStyle=accent;g.fillRect(28,34,7,48);g.textAlign='center';g.font='900 54px Arial';g.fillText(title,392,94,686);
    g.fillStyle='#b4c7c6';g.font='bold 19px monospace';g.fillText(sub,384,147,690);
    const result=printed('Muebles / '+title,c,.32);labels.set(key,result);return result;
  }
  const shadowCanvas=canvas(128,128),sc=shadowCanvas.getContext('2d'),gradient=sc.createRadialGradient(64,64,5,64,64,63);
  gradient.addColorStop(0,'#000000a0');gradient.addColorStop(.5,'#00000060');gradient.addColorStop(1,'#00000000');sc.fillStyle=gradient;sc.fillRect(0,0,128,128);
  const shadow=keep(new THREE.MeshBasicMaterial({map:texture(shadowCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  const contact=(parent,x,z,w,d)=>plane(parent,shadow,x,.008,z,w,d,0,-Math.PI/2);

  function stool(parent,z){
    const r=new THREE.Group();r.name='Taburete / cuero, respaldo y aro reposapies';r.position.set(9.02,0,z);parent.add(r);
    cylinder(r,rubber,0,.035,0,.34,.05);
    cylinder(r,alloy,0,.075,0,.335,.07,.28);
    cylinder(r,graphite,0,.125,0,.27,.045,.24);
    cylinder(r,alloy,0,.51,0,.065,.76);
    cylinder(r,graphite,0,.38,0,.084,.19);
    ring(r,alloy,0,.43,0,.25,.021);
    for(const angle of [0,Math.PI*2/3,Math.PI*4/3]){
      const spoke=box(r,alloy,Math.cos(angle)*.13,.43,Math.sin(angle)*.13,.25,.026,.026,{bevel:.009});spoke.rotation.y=-angle;
    }
    cylinder(r,graphite,0,.9,0,.32,.065);
    cylinder(r,leather,0,1.01,0,.345,.18,.33);
    ring(r,piping,0,1.08,0,.327,.0045);
    ring(r,leather,0,.954,0,.338,.009);
    // Compact curved back faces the counter; its silhouette stays outside the combat lane.
    const back=mesh(r,geometry('stool-back',()=>new THREE.CylinderGeometry(.34,.34,.42,24,1,true,Math.PI*1.08,Math.PI*.84)),leather,0,1.29,0);

    const lining=mesh(r,geometry('stool-back-inner',()=>new THREE.CylinderGeometry(.318,.318,.38,24,1,true,Math.PI*1.08,Math.PI*.84)),leather,0,1.29,0);
    lining.material.side=THREE.DoubleSide;
    const rim=mesh(r,geometry('stool-back-rim',()=>new THREE.TorusGeometry(.329,.013,6,32,Math.PI*.84)),piping,0,1.5,0,false);
    rim.rotation.set(Math.PI/2,0,Math.PI*.58);
    for(const dz of [-.21,.21])box(r,alloy,-.23,1.1,dz,.03,.49,.03,{bevel:.009});
    for(const dz of [-.13,0,.13])box(r,piping,-.32,1.29,dz,.006,.29,.006,{bevel:.002,cast:false});
    const lever=box(r,graphite,.21,.84,.13,.22,.027,.045,{bevel:.01});lever.rotation.z=-.25;
    contact(parent,9.02,z,1.08,1.08);
  }

  function bar(parent){
    const r=new THREE.Group();r.name='Barra / nogal acanalado y cuarzo';parent.add(r);
    box(r,rubber,10.15,.13,29.5,1.08,.22,9.92,{bevel:.04});
    box(r,wood,10.15,.84,29.5,1.1,1.3,10,{bevel:.025,density:.75});
    box(r,graphite,9.585,.87,29.5,.045,1.22,9.9,{bevel:.008});
    for(let i=0;i<73;i++)box(r,wood,9.542,.87,24.62+i*.135,.075,1.17,.095,{bevel:.014,density:1.1});
    for(const y of [.26,1.46])box(r,brass,9.495,y,29.5,.045,.032,10.04,{bevel:.009});
    box(r,brass,10.15,1.506,29.5,1.22,.038,10.25,{bevel:.018});
    box(r,stone,10.15,1.59,29.5,1.26,.13,10.32,{bevel:.042,density:.85});
    box(r,accents[2],9.532,1.49,29.5,.028,.018,10.08,{cast:false});
    const rail=cylinder(r,brass,9.4,.32,29.5,.03,9.8);rail.rotation.x=Math.PI/2;
    for(const z of [25,27.25,31.75,34]){
      const support=cylinder(r,brass,9.49,.32,z,.025,.22);support.rotation.z=Math.PI/2;
      cylinder(r,brass,9.6,.2,z,.027,.25);
    }
    box(r,graphite,9.52,.88,29.5,.06,.62,2.65,{bevel:.025});
    plane(r,label('NEON / LOUNGE','RECARGA TU NOCHE  /  DESDE 2049','#efcc85'),9.487,.88,29.5,2.55,.54,-Math.PI/2);
    // Coasters, branded ceramics and food use the restaurant's existing shared kit.
    for(const [i,z] of [25.7,28.1,30.6,33.1].entries()){
      stool(parent,z);
      cylinder(r,rubber,9.8,1.667,z,.15,.012);
      dining.coffeeCup(9.8,1.674,z,Math.PI/2);
      if(i===0||i===2)dining.meal(10.25,1.659,z+.28,Math.PI/2);
    }
    for(const z of [26.3,29.5,32.7]){
      cylinder(r,graphite,10.15,4.51,z,.017,2.5,.017,false);
      cylinder(r,brass,10.15,3.22,z,.31,.2,.2,false);
      cylinder(r,graphite,10.15,3.115,z,.32,.025,.32,false);
      cylinder(r,glow,10.15,3.096,z,.265,.014,.265,false);
      box(r,graphite,10.55,2.65,z,.45,.07,2.15,{bevel:.022});
      box(r,accents[2],10.34,2.61,z,.025,.018,2.0,{cast:false});
      for(const dz of [-.7,0,.7]){
        cylinder(r,graphite,10.48,2.79,z+dz,.08,.22);
        cylinder(r,brass,10.48,2.94,z+dz,.031,.13);
        cylinder(r,accents[(Math.round((z+dz)*7)%3+3)%3],10.48,2.81,z+dz,.081,.065,.081,false);
      }
    }
    contact(parent,10.15,29.5,1.8,10.9);
  }

  const games=[{title:'NEON INVADERS',color:'#72ece6',sub:'DEFEND THE CITY'},{title:'MIDNIGHT RUN',color:'#ff7dbd',sub:'SURVIVE THE NIGHT'},{title:'NEON BRAWL',color:'#f4d080',sub:'ROUND 01 / READY'}];
  function screenArt(index){
    const c=canvas(512,640),g=c.getContext('2d'),game=games[index];
    const bg=g.createRadialGradient(256,290,15,256,320,410);bg.addColorStop(0,'#153e55');bg.addColorStop(1,'#030915');g.fillStyle=bg;g.fillRect(0,0,512,640);
    for(let i=0;i<110;i++){g.fillStyle=i%3?'#6994a9':'#e9e5bd';g.fillRect(hash(i,2)*512,65+hash(i,3)*450,1.5,1.5);}
    g.fillStyle=game.color;g.font='bold 17px monospace';g.fillText('1UP  024900',25,32);g.textAlign='right';g.fillText('HI  086500',487,32);
    g.strokeStyle=game.color;g.globalAlpha=.24;g.strokeRect(16,52,480,526);g.globalAlpha=1;
    if(index===0){
      for(let row=0;row<4;row++)for(let col=0;col<6;col++){
        const x=52+col*72,y=105+row*69;g.fillStyle=row%2?'#f87ab7':'#68e8dc';
        for(const [px,py] of [[1,0],[4,0],[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[0,2],[2,2],[3,2],[5,2],[1,3],[4,3]])g.fillRect(x+px*5,y+py*5,5,5);
      }
      g.fillStyle='#f8d48b';g.beginPath();g.moveTo(255,458);g.lineTo(230,499);g.lineTo(255,488);g.lineTo(280,499);g.closePath();g.fill();
      for(const [x,y] of [[255,420],[150,370],[345,335]]){g.shadowBlur=13;g.shadowColor=game.color;g.fillRect(x,y,3,20);}g.shadowBlur=0;
    }else if(index===1){
      g.strokeStyle='#cf61ae';g.lineWidth=1;for(let i=0;i<12;i++){g.beginPath();g.moveTo(256,300);g.lineTo(i*75-150,560);g.stroke();}
      for(let y=340;y<560;y+=31){g.beginPath();g.moveTo(20,y);g.lineTo(492,y);g.stroke();}
      for(let i=0;i<11;i++){const h=45+hash(i,4)*130;g.fillStyle=i%2?'#21485a':'#143343';g.fillRect(i*48,315-h,42,h);g.fillStyle='#d780ae';for(let j=0;j<4;j++)g.fillRect(i*48+8,330-h+j*24,5,8);}
      g.fillStyle='#f77fbd';g.beginPath();g.arc(265,405,20,0,Math.PI*2);g.fill();g.fillRect(253,423,24,48);g.fillRect(239,460,15,35);g.fillRect(276,460,15,35);
      g.fillStyle='#85f5df';g.fillRect(315,395,16,16);g.fillRect(180,345,12,12);
    }else{
      g.fillStyle='#f0b96d';g.globalAlpha=.14;g.beginPath();g.arc(256,285,150,0,Math.PI*2);g.fill();g.globalAlpha=1;
      for(const [x,col,flip] of [[152,'#78e5df',1],[348,'#f378ac',-1]]){
        g.fillStyle=col;g.beginPath();g.arc(x,290,30,0,Math.PI*2);g.fill();g.fillRect(x-20,320,40,75);g.fillRect(x-42*flip,330,64*flip,18);g.fillRect(x-31,390,22,65);g.fillRect(x+10,390,22,65);
      }
      g.fillStyle='#edca7a';g.font='900 38px Arial';g.textAlign='center';g.fillText('VS',256,355);
      for(const x of [40,292]){g.fillStyle='#1b2e38';g.fillRect(x,110,180,12);g.fillStyle=game.color;g.fillRect(x,110,140,12);}
    }
    g.textAlign='center';g.fillStyle='#e9e4c8';g.font='bold 23px monospace';g.fillText('PRESS START',256,550);
    g.fillStyle=game.color;g.font='bold 17px monospace';g.fillText('CREDIT  02       1P / 2P',256,612);
    for(let y=0;y<640;y+=4){g.fillStyle='#00000025';g.fillRect(0,y,512,1);}
    const shine=g.createLinearGradient(0,0,480,640);shine.addColorStop(0,'#ffffff1e');shine.addColorStop(.32,'#ffffff05');shine.addColorStop(.35,'#ffffff00');shine.addColorStop(1,'#ffffff08');g.fillStyle=shine;g.fillRect(0,0,512,640);
    return printed('Arcade CRT / '+game.title,c,.82);
  }
  function sideArt(index){
    const c=canvas(256,512),g=c.getContext('2d'),color=games[index].color;
    g.fillStyle='#15242d';g.fillRect(0,0,256,512);
    g.strokeStyle=color;g.lineWidth=5;for(let i=0;i<5;i++){g.beginPath();g.moveTo(-80+i*33,510);g.lineTo(210+i*33,0);g.stroke();}
    g.fillStyle='#13232b';g.beginPath();g.arc(128,229,95,0,Math.PI*2);g.fill();g.strokeStyle=color;g.lineWidth=6;g.stroke();
    for(const x of [94,162]){g.beginPath();g.moveTo(x-12,196);g.lineTo(x+12,220);g.moveTo(x+12,196);g.lineTo(x-12,220);g.stroke();}
    g.beginPath();g.arc(128,224,46,.2,Math.PI-.2);g.stroke();
    g.fillStyle='#eff2de';g.font='900 37px Arial';g.textAlign='center';g.fillText('NEON',128,369);g.fillStyle=color;g.font='bold 15px monospace';g.fillText('ARCADE SYSTEM',128,398);
    return printed('Arcade / lateral impreso '+index,c,.12);
  }
  function cabinet(parent,index,z){
    const r=new THREE.Group();r.name='Arcade / '+games[index].title;r.position.set(-9.8,0,z);r.rotation.y=Math.PI/2;parent.add(r);
    box(r,rubber,0,.07,0,1.63,.12,1.38,{bevel:.04});
    box(r,graphite,0,.72,-.1,1.55,1.24,1.17,{bevel:.035});
    box(r,graphite,0,2.12,-.46,1.55,1.93,.27,{bevel:.025});
    const profile=geometry('arcade-cheek',()=>{
      const shape=new THREE.Shape();const points=[[-.63,.13],[.55,.13],[.55,1.12],[.87,1.38],[.87,1.54],[.4,1.68],[.2,2.55],[.57,2.74],[.57,3.16],[-.63,3.16]];
      points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();
      const g=new THREE.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,steps:1});g.translate(0,0,-.0375);g.rotateY(Math.PI/2);return g;
    });
    const decal=sideArt(index);
    for(const side of [-1,1]){
      mesh(r,profile,graphite,side*.79,0,0);
      plane(r,decal,side*.843,1.6,-.19,.66,2.45,side*Math.PI/2);
      box(r,accents[index],side*.78,2.12,.365,.022,.97,.02,{bevel:.007,cast:false}).rotation.x=-.22;
      box(r,alloy,side*.79,.81,.575,.025,.62,.03,{bevel:.009});
    }
    const bezel=box(r,rubber,0,2.12,.355,1.47,1.22,.14,{bevel:.06});bezel.rotation.x=-.22;
    plane(r,screenArt(index),0,2.133,.434,1.28,1.02,0,-.22);
    box(r,graphite,0,2.97,.04,1.56,.4,1.12,{bevel:.035});
    plane(r,label(games[index].title,games[index].sub,games[index].color),0,2.98,.612,1.43,.32);
    for(const side of [-1,1])for(let i=0;i<6;i++)box(r,rubber,side*(.35+i*.047),2.712,.594,.021,.07,.015,{bevel:.004,cast:false});
    const deck=box(r,graphite,0,1.45,.56,1.55,.17,.65,{bevel:.04});deck.rotation.x=.06;
    box(r,accents[index],0,1.385,.893,1.52,.017,.02,{bevel:.005,cast:false});
    plane(r,label('1P    /    2P','NEON SYSTEM / 6 BUTTON'),0,1.548,.57,1.36,.35,0,-Math.PI/2);
    for(const x of [-.48,.24]){
      cylinder(r,rubber,x,1.58,.69,.09,.025);
      cylinder(r,alloy,x,1.685,.69,.018,.2);
      sphere(r,buttons[index],x,1.79,.69,.067);
      for(let row=0;row<2;row++)for(let col=0;col<3;col++){
        const bx=x+.16+col*.083,bz=.58+row*.115;
        cylinder(r,rubber,bx,1.583,bz,.041,.022);
        cylinder(r,buttons[(index+row)%3],bx,1.602,bz,.031,.027,.034,false);
      }
    }
    box(r,alloy,0,.72,.502,.62,.64,.05,{bevel:.026});
    box(r,graphite,0,.72,.534,.565,.585,.024,{bevel:.019});
    box(r,rubber,-.1,.86,.551,.23,.052,.012,{bevel:.008});
    box(r,accents[index],-.1,.86,.56,.15,.008,.006,{cast:false});
    plane(r,label('COIN','PUSH TO REJECT'),.04,.66,.551,.36,.13);
    for(const sx of [-.245,.245])for(const y of [.48,.96]){
      const screw=cylinder(r,alloy,sx,y,.552,.014,.012);screw.rotation.x=Math.PI/2;
    }
    for(let i=0;i<6;i++)box(r,rubber,0,.23+i*.027,.505,.82,.012,.009,{cast:false});
    contact(parent,-9.8,z,2.2,2.25);
  }
  return {wallPanel:wood,mount(parent){bar(parent);[24,29.5,35].forEach((z,i)=>cabinet(parent,i,z));}};
}
