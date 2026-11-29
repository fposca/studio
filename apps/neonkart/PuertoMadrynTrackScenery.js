import * as THREE from 'three';
import { nearestTrack, TRACK_WIDTH } from './track.js';
import { madrynSurfaceMaps, createMadrynOcean, madrynShoreX } from './PuertoMadrynSurfaces.js';
import { buildMadrynRoad, madrynBeachHeight } from './PuertoMadrynRoad.js';
import { createHarborStartGate } from './PuertoMaderoStartGate.js';

// Level 11: a coastal road between Puerto Madryn's waterfront and the pale
// Patagonian cliffs. Wildlife is scenery and stays well outside the racing line.
export function createPuertoMadrynTrackScenery(scene, renderer) {
  const root = new THREE.Group();
  root.name = 'Puerto Madryn / costa patagónica';
  scene.add(root);
  const previous = { background: scene.background, environment: scene.environment, environmentIntensity: scene.environmentIntensity, fog: scene.fog };
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const geo = g => (geometries.add(g), g);
  const mat = m => (materials.add(m), m);
  let seed = 3511;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function canvas(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8,renderer?.capabilities.getMaxAnisotropy() || 4);
    textures.add(t); return t;
  }
  const sky = canvas(1024, 512, (c,w,h) => {
    const g = c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#2269a8'); g.addColorStop(.48,'#71b9e0'); g.addColorStop(.78,'#cce9ed'); g.addColorStop(1,'#f3e9d5');
    c.fillStyle=g; c.fillRect(0,0,w,h);
    for(let i=0;i<52;i++) {
      const x=rand()*w,y=110+rand()*175,r=20+rand()*60;
      const cloud=c.createRadialGradient(x,y,0,x,y,r);
      cloud.addColorStop(0,'#ffffff90'); cloud.addColorStop(1,'#ffffff00');
      c.fillStyle=cloud; c.fillRect(x-r,y-r,r*2,r*2);
    }
  });
  sky.mapping=THREE.EquirectangularReflectionMapping;
  scene.background=sky; scene.environment=sky; scene.environmentIntensity=.42;
  scene.fog=new THREE.Fog(0xb5ddeb,530,1190);

  const sandMap=canvas(512,512,(c,w,h)=>{
    c.fillStyle='#cbb997';c.fillRect(0,0,w,h);
    for(let i=0;i<17000;i++) {const v=75+Math.floor(rand()*100);c.fillStyle=`rgba(${v+20},${v+13},${v},${.08+rand()*.28})`;c.fillRect(rand()*w,rand()*h,1+rand()*4,1+rand()*3);}
    for(let i=0;i<85;i++){const x=rand()*w,y=rand()*h;c.strokeStyle='#796f54a0';c.lineWidth=.3+rand();c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*11,y+rand()*5);c.stroke();}
  });
  sandMap.wrapS=sandMap.wrapT=THREE.RepeatWrapping;sandMap.repeat.set(36,36);
  const rockMap=canvas(512,512,(c,w,h)=>{
    c.fillStyle='#d8c8ad';c.fillRect(0,0,w,h);
    for(let i=0;i<28;i++){const y=i*h/28+(rand()-.5)*9;c.strokeStyle=i%3===0?'#80756683':'#f9f0d08f';c.lineWidth=2+rand()*6;c.beginPath();c.moveTo(0,y);for(let x=0;x<w;x+=25)c.lineTo(x,y+Math.sin(x*.035+i)*4+rand()*3);c.stroke();}
    for(let i=0;i<2700;i++){const v=rand()<.5?'#766e6575':'#fff6d059';c.fillStyle=v;c.fillRect(rand()*w,rand()*h,1+rand()*5,1+rand()*3);}
  });
  rockMap.wrapS=rockMap.wrapT=THREE.RepeatWrapping;rockMap.repeat.set(2,1);
  const sand=mat(new THREE.MeshStandardMaterial({map:sandMap,bumpMap:sandMap,bumpScale:.025,roughness:1}));
  const chalk=mat(new THREE.MeshStandardMaterial({color:0xe9e1ce,map:rockMap,bumpMap:rockMap,bumpScale:.08,roughness:1,flatShading:true}));
  const chalkShade=mat(new THREE.MeshStandardMaterial({color:0xbdb2a1,map:rockMap,bumpMap:rockMap,bumpScale:.09,roughness:1,flatShading:true}));
  const pebble=mat(new THREE.MeshStandardMaterial({color:0x756f66,roughness:1}));
  const concrete=mat(new THREE.MeshStandardMaterial({color:0xd0c6b4,roughness:.88}));
  const dark=mat(new THREE.MeshStandardMaterial({color:0x26363b,metalness:.34,roughness:.6}));
  const timber=mat(new THREE.MeshStandardMaterial({color:0x78614c,roughness:.86}));
  const scrub=mat(new THREE.MeshStandardMaterial({color:0x807f55,roughness:1,flatShading:true}));
  const scrubLight=mat(new THREE.MeshStandardMaterial({color:0xa3975f,roughness:1,flatShading:true}));
  const black=mat(new THREE.MeshStandardMaterial({color:0x17252b,roughness:.72}));
  const whaleSkin=mat(new THREE.MeshStandardMaterial({color:0x2b3b42,roughness:.5,metalness:.12}));
  const whaleLight=mat(new THREE.MeshStandardMaterial({color:0x85989a,roughness:.65}));
  const foam=mat(new THREE.MeshBasicMaterial({color:0xd8fbff,transparent:true,opacity:.58,depthWrite:false}));
  const sphere=geo(new THREE.SphereGeometry(1,12,8));
  const box=geo(new THREE.BoxGeometry(1,1,1));
  const cylinder=geo(new THREE.CylinderGeometry(1,1,1,10));
  const cone=geo(new THREE.ConeGeometry(1,1,7));
  function mesh(g,m,name,parent=root) {const o=new THREE.Mesh(geo(g),m);o.name=name;o.receiveShadow=true;parent.add(o);return o;}
  function part(g,m,x,y,z,sx,sy,sz,parent=root) {
    const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=sy>2;o.receiveShadow=true;parent.add(o);return o;
  }
  const ground=mesh(new THREE.PlaneGeometry(1500,1500),sand,'Meseta árida y costa patagónica');ground.rotation.x=-Math.PI/2;ground.position.set(-555,-.35,0);ground.receiveShadow=true;
  const maps=madrynSurfaceMaps(canvas,rand);
  const coastalRoad=buildMadrynRoad({root,geo,mat,maps,canvas,rand});
  const ocean=createMadrynOcean({scene,renderer,root,geo,mat});
  // A close limestone escarpment anchors the first sea-facing straight.
  const nearCliffGeo=geo(new THREE.BoxGeometry(21,18,108,3,7,22));
  const cliffPositions=nearCliffGeo.attributes.position;
  for(let i=0;i<cliffPositions.count;i++){
    const x=cliffPositions.getX(i),y=cliffPositions.getY(i),z=cliffPositions.getZ(i);
    cliffPositions.setXYZ(i,x+(rand()-.5)*2.3,y+(rand()-.5)*1.45+Math.sin(z*.18)*.4,z+(rand()-.5)*1.4);
  }
  nearCliffGeo.computeVertexNormals();
  const nearCliff=part(nearCliffGeo,chalk,132,8.6,-67,1,1,1);nearCliff.name='Acantilado estratificado / costa de Puerto Madryn';
  for(let i=0;i<13;i++){
    const z=-116+i*8.2, y=2+i%4*3.2;
    const ledge=part(box,i%3?chalkShade:chalk,143.6,y,z,1.3,.18,5+rand()*3);ledge.rotation.y=(rand()-.5)*.15;
  }
  // Layered light cliffs: irregular faceted bands, sparse drought shrubs.
  for(let side of [-1,1])for(let i=0;i<14;i++){
    const z=side*(185+i*21),x=side>0?140+Math.sin(i*.43)*10:205+Math.sin(i*.44)*12;
    const h=10+rand()*17;
    const rock=part(box,i%3===0?chalkShade:chalk,x,h*.48-.5,z,21+rand()*13,h,19+rand()*7);rock.rotation.y=rand()*.22;
    for(let band=0;band<3;band++)part(box,band%2?chalkShade:concrete,x+11,h*.22+band*h*.2,z,1.1,.18,16+rand()*8);
  }
  for(let i=0;i<170;i++){
    const x=-270+rand()*520,z=-280+rand()*560;
    if(nearestTrack(x,z).distance<TRACK_WIDTH/2+13||x>209)continue;
    const size=.3+rand()*1.3;
    part(sphere,i%3?scrub:scrubLight,x,size*.4-.2,z,size*1.4,size*.5,size*1.1);
    if(i%5===0)part(sphere,pebble,x+2,.04,z-1,size*.9,size*.38,size*.7);
  }
  // The town is set back on the inland side: pastel waterfront blocks and a pier.
  const glass=mat(new THREE.MeshStandardMaterial({color:0x638a99,metalness:.16,roughness:.28}));
  const facadeColors=['#e7d8b9','#d9e2df','#dec9a8','#b9d5d4','#c8c5af'];
  const facades=facadeColors.map((color,index)=>{
    const map=canvas(512,512,(c,w,h)=>{
      c.fillStyle=color;c.fillRect(0,0,w,h);
      c.strokeStyle='#938e8360';c.lineWidth=2;
      for(let y=0;y<h;y+=20){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
      c.fillStyle='#f6eedb';c.fillRect(0,0,w,19);c.fillRect(0,h-26,w,26);
      for(let floor=0;floor<4;floor++)for(let col=0;col<4;col++){
        const x=37+col*120,y=47+floor*109;
        c.fillStyle='#ece8da';c.fillRect(x-6,y-7,80,81);
        c.fillStyle='#304e61';c.fillRect(x,y,68,66);
        c.fillStyle='#6da4b0';c.fillRect(x+5,y+5,56,29);
        c.fillStyle='#263d50';c.fillRect(x+5,y+37,56,24);
        c.fillStyle='#d4ddd8';c.fillRect(x+32,y,4,66);c.fillRect(x,y+32,68,4);
        c.fillStyle='#b2aaa0';c.fillRect(x-10,y+68,88,6);
        if((floor+col+index)%3===0){c.fillStyle='#566b59';c.fillRect(x+7,y+41,15,18);}
      }
      c.fillStyle='#b3a28e';for(let y=15;y<h;y+=109)c.fillRect(0,y,w,6);
    });
    return mat(new THREE.MeshStandardMaterial({map,roughness:.84}));
  });
  for(let i=0;i<17;i++){
    const z=-180+i*22,x=76-(i%3)*8;
    if(nearestTrack(x,z).distance<42)continue;
    const w=11+rand()*7,h=11+rand()*10,d=11+rand()*5,m=facades[i%facades.length];
    part(box,m,x,h/2-.2,z,w,h,d);
    part(box,concrete,x,h+.1,z,w+1,.5,d+1);
    part(box,chalkShade,x,h-.7,z,w+.7,.22,d+.7);
    part(box,dark,x+w/2+.12,1.5,z,.25,2.7,1.5);
    part(box,concrete,x+w/2+.3,3,z,.65,.18,2.4);
  }
  // Whale-watching sign and lookout on the coast, clear of the drivable lane.
  const lookout=new THREE.Group();lookout.name='Mirador de avistaje de ballenas';lookout.position.set(210,0,-25);root.add(lookout);
  for(const x of [-3,3])part(box,timber,x,1.45,0,.28,2.9,.28,lookout);
  const lookoutMap=canvas(512,192,(c,w,h)=>{
    c.fillStyle='#123448';c.fillRect(0,0,w,h);c.strokeStyle='#9cdbe2';c.lineWidth=8;c.strokeRect(5,5,w-10,h-10);
    c.fillStyle='#f8efd5';c.font='bold 40px Arial';c.textAlign='center';c.fillText('AVISTAJE DE BALLENAS',w/2,68);
    c.fillStyle='#9ce4dc';c.font='bold 27px Arial';c.fillText('GOLFO NUEVO  /  PUERTO MADRYN',w/2,121);
    c.fillStyle='#f5d596';c.font='bold 24px Arial';c.fillText('COSTA PATAGÓNICA',w/2,162);
  });
  const lookoutSign=part(geo(new THREE.PlaneGeometry(6.5,2.45)),mat(new THREE.MeshStandardMaterial({map:lookoutMap,side:THREE.DoubleSide})),0,3.45,0,1,1,1,lookout);lookoutSign.rotation.y=-Math.PI/2;lookoutSign.castShadow=false;
  // Timber pier and small passenger boat, recognizable from the waterfront.
  const pierZ=-172;
  for(let x=235;x<345;x+=8){part(cylinder,timber,x,-1,pierZ-4,.28,5,.28);part(cylinder,timber,x,-1,pierZ+4,.28,5,.28);}
  part(box,timber,290,1.15,pierZ,112,.6,9);
  for(let x=239;x<344;x+=10)for(const side of [-1,1])part(box,dark,x,2.2,pierZ+side*4.2,.18,1.7,.18);
  const boat=new THREE.Group();boat.name='Lancha de avistaje';boat.position.set(365,0,-184);root.add(boat);
  part(sphere,concrete,0,-.3,0,8,1.2,2.8,boat);
  part(box,concrete,-.5,.6,0,2,2,2.1,boat);part(box,glass,.6,1.1,0,.15,.9,1.5,boat);
  part(cylinder,dark,-.6,2.2,0,.08,1.2,.08,boat);

  const penguinWhite=mat(new THREE.MeshStandardMaterial({color:0xf2eee1,roughness:.9}));
  const penguins=[];
  for(let i=0;i<12;i++){
    const g=new THREE.Group();g.name='Pingüino de Magallanes';g.position.set(230+rand()*13,0,-57+rand()*46);g.position.x=Math.min(g.position.x,madrynShoreX(g.position.z)-5);g.position.y=madrynBeachHeight(g.position.x,g.position.z);g.rotation.y=rand()*Math.PI*2;root.add(g);
    part(sphere,black,0,.8,0,.45,.9,.37,g);part(sphere,penguinWhite,0,.76,.27,.32,.64,.14,g);
    part(sphere,black,0,1.64,0,.39,.4,.37,g);part(cone,mat(new THREE.MeshStandardMaterial({color:0xd5a163})),0,1.53,.42,.12,.22,.12,g).rotation.x=Math.PI/2;
    for(const side of [-1,1]){part(sphere,black,side*.43,.91,.02,.16,.55,.26,g).rotation.z=side*.35;part(sphere,dark,side*.28,.13,.2,.22,.09,.33,g);}
    penguins.push(g);
  }
  for(let i=0;i<8;i++){
    const g=new THREE.Group();g.name='Lobo marino en la costa';g.position.set(233+rand()*12,-.12,-132+rand()*25);g.position.x=Math.min(g.position.x,madrynShoreX(g.position.z)-5);g.position.y=madrynBeachHeight(g.position.x,g.position.z);g.rotation.y=rand()*6.28;root.add(g);
    const fur=mat(new THREE.MeshStandardMaterial({color:i%2?0x6c5542:0x947455,roughness:.92}));
    part(sphere,fur,0,.4,0,.95,.52,1.8,g);part(sphere,fur,0,.8,-1.15,.48,.5,.55,g);
    for(const side of [-1,1])part(sphere,fur,side*.78,.15,.42,.42,.1,.65,g).rotation.y=side*.4;
  }
  // Southern right whales breach offshore in a staggered, repeating cycle.
  const whales=[];
  for(const [index,x,z,scale] of [[0,263,-100,1.7],[1,315,-212,1.05],[2,279,105,1.12]]){
    const pivot=new THREE.Group();pivot.name='Ballena franca austral / salto';pivot.position.set(x,-6.7,z);pivot.scale.setScalar(scale);root.add(pivot);
    const body=new THREE.Group();pivot.add(body);
    part(sphere,whaleSkin,0,0,0,3.4,3.2,10,body);
    part(sphere,whaleSkin,0,.1,-8.4,2.4,2.3,4.4,body);
    part(sphere,whaleLight,0,-2.3,-3.7,2.3,.55,6.1,body);
    for(const side of [-1,1]){
      const fin=part(sphere,whaleSkin,side*3.3,-1.8,2.4,3.1,.45,1.4,body);fin.rotation.z=side*.35;
      const fluke=part(sphere,whaleSkin,side*2.05,.25,10.4,2.6,.34,1.35,body);fluke.rotation.y=side*.38;
      part(sphere,black,side*2.23,.65,-9.2,.19,.14,.2,body);
    }
    for(let j=0;j<14;j++){const a=j*2.4;part(sphere,whaleLight,Math.sin(a)*1.8,1.6+Math.cos(a*2)*.5,-9.4+(j%3)*.8,.12+rand()*.2,.11,.14,body);}
    const splash=new THREE.Group();splash.name='Espuma del salto';splash.position.y=3.5;pivot.add(splash);
    for(let j=0;j<18;j++){const a=j/18*Math.PI*2,r=2+rand()*3;part(sphere,foam,Math.cos(a)*r,0,Math.sin(a)*r,.35+rand()*.65,.12,.35+rand()*.5,splash);}
    whales.push({pivot,body,splash,index});
  }
  const startGate=createHarborStartGate({root,geo,mat,canvas,maps,identity:{
    number:'11',title:'PUERTO MADRYN',region:'CHUBUT / PATAGONIA',
    subtitle:'GOLFO NUEVO  /  COSTA PATAGONICA  /  GRAN PREMIO',
    surfaceHeight:.045,steel:0x213e49,accent:0x81d4d9,
  }});
  const sun=new THREE.DirectionalLight(0xffedcb,2.5);sun.position.set(-110,155,115);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.04;
  Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:360});sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
  const hemi=new THREE.HemisphereLight(0xd5f2ff,0x7b725c,.55);scene.add(hemi);
  return {root,ready:ocean.ready,cameraSolids:[],colliders:[],buildings:[],setQuality(tier){ocean.setQuality(tier);coastalRoad.setQuality(tier);for(const w of whales)w.pivot.visible=tier!=='low'||w.index===0;for(let i=0;i<penguins.length;i++)penguins[i].visible=tier!=='low'||i<5;},
    update(time,racing,position,countdown=null){
      ocean.update(time);coastalRoad.update(position);startGate.update(racing,countdown);
      for(const w of whales){
        const phase=(time*.072+w.index*.31)%1,breach=phase<.38?Math.sin(phase/.38*Math.PI):0;
        w.pivot.position.y=-6.7+breach*7.8;
        w.body.rotation.x=.04+breach*.78;w.body.rotation.z=Math.sin(phase*Math.PI*2)*.08;
        w.splash.visible=breach>.12;w.splash.position.y=(-1.0-w.pivot.position.y)/w.pivot.scale.y;
        w.splash.scale.setScalar(.8+breach*.7);
      }
      for(let i=0;i<penguins.length;i++)penguins[i].rotation.z=Math.sin(time*1.5+i)*.035;

      if(position){sun.position.set(position.x-110,155,position.z+115);sun.target.position.copy(position);sun.target.updateMatrixWorld();}
    },
    dispose(){ocean.dispose();root.removeFromParent();sun.removeFromParent();sun.target.removeFromParent();sun.shadow.dispose();hemi.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());Object.assign(scene,previous);}
  };
}

