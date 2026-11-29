import * as THREE from 'three';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { harborAssembly, placeHarborProp } from './HarborStreetGeometry.js';

export function buildHarborPromenade({root,geo,mat,canvas,rand,maps,ribbon,inst,boxGeo}) {
  const slateMap=canvas(1024,1024,(c,w,h)=>{
    c.fillStyle='#555b5b';c.fillRect(0,0,w,h);
    for(let row=0;row<8;row++)for(let col=-1;col<6;col++){
      const x=(col+(row%2)*.5)*w/6,y=row*h/8,v=143+rand()*20;
      c.fillStyle=`rgb(${v+7},${v+4},${v-2})`;c.fillRect(x+2,y+2,w/6-4,h/8-4);
      c.strokeStyle='#dfdfce65';c.lineWidth=1.5;c.strokeRect(x+4,y+4,w/6-8,h/8-8);
      for(let j=0;j<180;j++){
        c.fillStyle=j%3?'#303b3918':'#f7f1dc35';c.fillRect(x+4+rand()*(w/6-8),y+4+rand()*(h/8-8),.5+rand()*2,.5+rand()*2);
      }
      const wash=c.createLinearGradient(x,y,x+w/6,y+h/8);wash.addColorStop(0,'#faf4d500');wash.addColorStop(1,'#25302b12');c.fillStyle=wash;c.fillRect(x+2,y+2,w/6-4,h/8-4);
    }
  });
  const slate=mat(new THREE.MeshStandardMaterial({map:slateMap,bumpMap:slateMap,bumpScale:.035,roughness:.84,side:THREE.DoubleSide}));
  const granite=mat(new THREE.MeshStandardMaterial({color:0x697677,map:maps.stone,bumpMap:maps.stone,bumpScale:.025,roughness:.8,side:THREE.DoubleSide}));
  const pale=mat(new THREE.MeshStandardMaterial({color:0xd0c8b3,map:maps.stone,roughness:.82}));
  const iron=mat(new THREE.MeshStandardMaterial({color:0x243139,metalness:.62,roughness:.43}));
  const bronze=mat(new THREE.MeshStandardMaterial({color:0x8d8062,metalness:.72,roughness:.4}));
  const warm=mat(new THREE.MeshStandardMaterial({color:0xf2ddb1,emissive:0xf3ce83,emissiveIntensity:.4,roughness:.28,metalness:.1}));
  const woodMap=canvas(512,128,(c,w,h)=>{
    c.fillStyle='#947049';c.fillRect(0,0,w,h);
    for(let i=0;i<190;i++){c.strokeStyle=i%3?'#412e202c':'#d8b9764a';c.lineWidth=.5+rand();const y=rand()*h;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y-4,w*.7,y+3,w,y);c.stroke();}
  });
  const wood=mat(new THREE.MeshStandardMaterial({map:woodMap,bumpMap:woodMap,bumpScale:.018,roughness:.69}));
  function strip(offset,width,height,material,name,tile=4.8){
    const mesh=new THREE.Mesh(geo(ribbon(offset,width,height,tile)),material);mesh.name=name;mesh.receiveShadow=true;root.add(mesh);
  }
  for(const side of [-1,1]){
    strip(side*(TRACK_WIDTH/2+4.1),7,.15,slate,'Vereda / losas de piedra a escala');
    strip(side*(TRACK_WIDTH/2+.85),.5,.158,granite,'Vereda / guarda de granito junto al cordón');
    strip(side*(TRACK_WIDTH/2+7.2),.62,.158,granite,'Vereda / terminación exterior');
    strip(side*(TRACK_WIDTH/2+4.1),.12,.159,granite,'Vereda / franja de orientación');
    const segments=Math.ceil(TRACK_LENGTH/2.4);
    for(let i=0;i<segments;i++){
      const p=sampleTrack(i/segments,side*(TRACK_WIDTH/2+7.6));
      inst(boxGeo,granite,p.position.x,-.025,p.position.z,.24,.35,TRACK_LENGTH/segments+.04,p.heading);
    }
  }
  // Cast-iron, swan-neck lanterns: fluted pedestal, collar, curved bracket,
  // six-sided glazed housing and metal roof. No extra real-time point lights.
  const lamp=harborAssembly(geo);
  lamp.box(granite,0,.26,0,.82,.2,.82);
  const profile=[[.32,.34],[.32,.46],[.23,.5],[.2,1.13],[.15,1.3],[.135,1.4]].map(([r,y])=>new THREE.Vector2(r,y));
  lamp.add(new THREE.LatheGeometry(profile,10),iron);
  lamp.cylinder(iron,0,3.85,0,.085,.14,5.2,10);
  for(const y of [.46,1.3,5.9,6.3])lamp.cylinder(bronze,0,y,0,.17,.17,.09,10);
  lamp.curve(iron,[[0,6.1,0],[0,7.05,0],[.55,7.65,0],[1.35,7.6,0],[1.82,7.12,0],[1.82,6.73,0]],.09,18);
  lamp.curve(iron,[[0,6.04,0],[.43,6.06,0],[.8,6.42,0],[.53,6.72,0],[.24,6.52,0]],.045,12);
  lamp.cylinder(iron,1.82,6.7,0,.13,.48,.27,6);
  lamp.cylinder(bronze,1.82,6.54,0,.49,.49,.075,6);
  lamp.cylinder(warm,1.82,6.09,0,.39,.27,.78,6);
  lamp.cylinder(iron,1.82,5.66,0,.32,.22,.15,6);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;lamp.beam(iron,[1.82+Math.sin(a)*.4,6.51,Math.cos(a)*.4],[1.82+Math.sin(a)*.28,5.7,Math.cos(a)*.28],.024);
  }
  lamp.box(iron,0,.83,.205,.13,.22,.04);
  for(const x of [-.29,.29])for(const z of [-.29,.29])lamp.cylinder(bronze,x,.38,z,.043,.043,.05,6);
  const lights=[];
  for(let i=0;i<34;i++)for(const side of [-1,1]){
    const at=sampleTrack((i+.17)/34,side*(TRACK_WIDTH/2+5.55));
    at.heading+=side<0?Math.PI:0;lights.push(at);
  }
  const closeLights=placeHarborProp(root,lamp.finish(),lights,'Farolas del puerto / hierro, vidrio y brazo curvo');

  // Preserve the curved silhouette in the distance; reserve the lantern bars,
  // screws and pedestal mouldings for the part of the promenade being driven.
  const farLamp=harborAssembly(geo);
  farLamp.cylinder(iron,0,3.4,0,.105,.17,6.35,6);
  farLamp.curve(iron,[[0,6.1,0],[0,7.05,0],[.55,7.65,0],[1.35,7.6,0],[1.82,7.12,0],[1.82,6.73,0]],.09,8);
  farLamp.cylinder(iron,1.82,6.68,0,.1,.48,.28,6);
  farLamp.cylinder(warm,1.82,6.09,0,.38,.27,.8,6);
  const farLights=placeHarborProp(root,farLamp.finish(),lights,'Farolas del puerto / silueta distante',{distant:true});

  const bench=harborAssembly(geo);
  for(const x of [-1.05,1.05]){
    bench.box(iron,x,.52,0,.11,.7,.72);
    bench.box(iron,x,.23,0,.5,.12,.85);
    bench.beam(iron,[x,.55,.29],[x,1.28,.42],.052);
    bench.curve(iron,[[x,.79,-.34],[x,.99,-.29],[x,.99,.24],[x,.85,.3]],.04,8);
  }
  for(let i=0;i<6;i++)bench.box(wood,0,.84,-.32+i*.125,2.7,.075,.108);
  for(let i=0;i<4;i++)bench.box(wood,0,1.02+i*.13,.34+i*.025,2.7,.105,.065,[-.17,0,0]);
  const benches=[];
  for(let i=0;i<18;i++)for(const side of [-1,1]){
    const at=sampleTrack((i+.46)/18,side*(TRACK_WIDTH/2+6));
    at.heading+=side>0?Math.PI/2:-Math.PI/2;if(lights.every(light=>light.position.distanceToSquared(at.position)>18))benches.push(at);
  }
  const nearbyBenches=placeHarborProp(root,bench.finish(),benches,'Bancos del paseo / listones de madera y fundición');

  // Physical planter rims and clipped foliage break up the paving, set well
  // behind the kerb so every kart and item keeps its original clearance.
  const planter=harborAssembly(geo),soil=mat(new THREE.MeshStandardMaterial({color:0x394238,roughness:1}));
  planter.box(iron,0,.54,0,2.6,.76,1.15);planter.box(soil,0,.935,0,2.38,.025,.94);
  for(const z of [-.55,.55])planter.box(bronze,0,.96,z,2.7,.1,.12);
  for(const x of [-1.3,1.3])planter.box(bronze,x,.96,0,.1,.1,1.15);
  for(let i=-6;i<=6;i++)for(const z of [-.586,.586])planter.box(iron,i*.2,.56,z,.045,.6,.035);
  const green=[0x465b36,0x5f7246,0x334e38].map(color=>mat(new THREE.MeshStandardMaterial({color,roughness:.94})));
  for(let i=0;i<12;i++){
    const shrub=new THREE.IcosahedronGeometry(.42,1);shrub.scale(1,.7+rand()*.5,.82);
    planter.add(shrub,green[i%3],[(i%4-.5)*.56-.55,1.05+rand()*.1,Math.floor(i/4)*.26-.27]);
  }
  const planters=[];
  for(let i=0;i<18;i++)for(const side of [-1,1]){
    const at=sampleTrack((i+.75)/18,side*(TRACK_WIDTH/2+5.75));
    if([...lights,...benches].every(prop=>prop.position.distanceToSquared(at.position)>20))planters.push(at);
  }
  const nearbyPlanters=placeHarborProp(root,planter.finish(),planters,'Jardineras del paseo / bordes metálicos y vegetación');

  // Expansion joints, utility covers and tactile pads read clearly at kart height.
  const tactile=mat(new THREE.MeshStandardMaterial({color:0xb7a16d,roughness:.8}));
  const dot=geo(new THREE.CylinderGeometry(.035,.045,.018,6));
  for(let i=0;i<28;i++)for(const side of [-1,1]){
    const at=sampleTrack((i+.25)/28,side*(TRACK_WIDTH/2+2.1));
    inst(boxGeo,iron,at.position.x,.165,at.position.z,.85,.025,.67,at.heading);
    inst(boxGeo,pale,at.position.x,.182,at.position.z,.73,.018,.55,at.heading);
    if(i%4===0){
      const pad=sampleTrack((i+.29)/28,side*(TRACK_WIDTH/2+1.4));
      inst(boxGeo,tactile,pad.position.x,.17,pad.position.z,.9,.035,1.5,pad.heading);
      for(let row=-4;row<=4;row++)for(let col=-2;col<=2;col++){
        const point=sampleTrack((i+.29)/28+row*.15/TRACK_LENGTH,side*(TRACK_WIDTH/2+1.4)+col*.15);
        inst(dot,pale,point.position.x,.198,point.position.z,1,1,1);
      }
    }
  }
  let radius=155;
  return {
    setQuality(tier){radius=({low:100,medium:125,high:155,ultra:200})[tier]||155;},
    update(position){
      closeLights.update(position,radius);farLights.update(position,900,radius);
      nearbyBenches.update(position,radius+25);nearbyPlanters.update(position,radius+35);
    },
  };

}
