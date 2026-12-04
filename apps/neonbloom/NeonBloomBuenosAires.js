import * as THREE from 'three';
import { buildBuenosAires } from '../../src/game/buenosAiresScenery.js';
import { citySurface } from '../../src/game/buenosAiresArt.js';
import { createCityWindowTexture } from '../../src/game/buenosAiresWindows.js';
import { createBloomWayfinding } from './NeonBloomWayfinding.js';
import { createBloomCityStreets } from './NeonBloomCityStreets.js';
import { INTERACTABLES, BARRELS } from './NeonBloomLayout.js';
import { NeonBloomCityHazards } from './NeonBloomCityHazards.js';

// The 9 de Julio scenery is shared with NeonKart/NeonBoy. Only the two long
// avenue extensions, combat pickups, hazards and mission signage are game-specific.
export function createBloomBuenosAires(scene, renderer, combatProps, hazardCallbacks={}) {
  const previous={background:scene.background,fog:scene.fog,environmentIntensity:scene.environmentIntensity};
  const ambient=scene.children.find(item=>item.isHemisphereLight);
  const ambientBefore=ambient?{color:ambient.color.clone(),ground:ambient.groundColor.clone(),intensity:ambient.intensity}:null;
  const city=buildBuenosAires(scene,{staticOnly:true,openAvenueEnds:true,tier:'medium',medianTrees:false,includeGarden:true});
  const root=new THREE.Group();root.name='Zombie Neon / avenida extensa';scene.add(root);
  const hazards=new NeonBloomCityHazards(scene,hazardCallbacks);
  const streets=createBloomCityStreets(root,city.root);
  const geometries=new Set(),materials=new Set(),textures=new Set(),resources=new Set(),lights=[];
  const surface=(kind,x,y)=>{const maps=citySurface(kind,x,y);Object.values(maps).forEach(value=>{if(value?.isTexture)textures.add(value);});return maps;};
  const windowMap=createCityWindowTexture();textures.add(windowMap);
  const signage=createBloomWayfinding({renderer,resources});
  const keep=(set,item)=>(set.add(item),item);
  const mat=options=>keep(materials,new THREE.MeshStandardMaterial(options));
  // Match the inherited 9 de Julio asphalt at the same world tile scale.
  const facade=mat({color:0x9ca4ae,...surface('stone',5,8),roughness:.82,metalness:.06});
  const facadeAlt=mat({color:0x667380,...surface('stone',5,8),roughness:.85});
  const window=mat({color:0x7f9caa,map:windowMap,emissiveMap:windowMap,emissive:0x77afd0,emissiveIntensity:.43,roughness:.26,metalness:.42});
  const warm=mat({color:0xffc77a,map:windowMap,emissiveMap:windowMap,emissive:0xffa64d,emissiveIntensity:1.1,roughness:.4});
  const white=mat({color:0xc4ccd2,roughness:.75});
  const metal=mat({color:0x172532,metalness:.65,roughness:.38});
  const box=keep(geometries,new THREE.BoxGeometry(1,1,1));
  const plane=keep(geometries,new THREE.PlaneGeometry(1,1));
  function block(x,y,z,w,h,d,material=facade){
    const object=new THREE.Mesh(box,material);object.position.set(x,y,z);object.scale.set(w,h,d);
    object.castShadow=h>1;object.receiveShadow=true;root.add(object);return object;
  }
  function ground(x,z,w,d,y,material){
    const object=new THREE.Mesh(plane,material);object.rotation.x=-Math.PI/2;
    object.position.set(x,y,z);object.scale.set(w,d,1);object.receiveShadow=true;root.add(object);
  }
  // Follow the full-width inherited avenue north and south of the Obelisk.
  for(const [center,length] of [[89.5,21],[-154.5,151]]){
    const asphalt=mat({color:0x8d9aaa,...surface('asphalt',26,length/158*26),roughness:.98,metalness:.12});
    ground(0,center,61,length,-.012,asphalt);
    for(const side of [-1,1]){
      ground(side*48.85,center,36.6,length,.023,streets.paving(36.6,length));
      block(side*30.55,.07,center,.34,.14,length,white);
      for(let z=center-length/2+13;z<center+length/2-8;z+=24){
        const height=25+(Math.abs(Math.floor(z)*7+side*13)%20);
        block(side*50,height/2,z,19,height,20,Math.floor(z/24)%2?facade:facadeAlt);
        block(side*50,height-.7,z+10,19,.36,.42,white);
        for(let row=0;row<7;row++)for(let column=0;column<5;column++){
          const lit=(row*5+column+Math.floor(z))%4===0;
          block(side*(40.45),3+row*3,z-7.2+column*3.55,lit?1.35:1.25,1.55,.04,lit?warm:window);
        }
      }
    }

  }
  for(const z of [72,40,-42,-78,-126,-173,-220]){
    for(const side of [-1,1]){
      const x=side*31.7;
      block(x,3.8,z,.17,7.6,.17,metal);
      block(x-side*1.4,7.5,z,2.8,.14,.17,metal);
      block(x-side*2.7,7.45,z,.65,.06,.32,warm);
      const light=new THREE.PointLight(0xffc88b,24,19,2);light.position.set(x-side*2.7,7.3,z);root.add(light);lights.push(light);
    }
  }

  const objects=new Map(),barrels=new Map();
  const ringGeo=keep(geometries,new THREE.RingGeometry(.78,.91,32));
  const ringMat=keep(materials,new THREE.MeshBasicMaterial({color:0x82f5e8,side:THREE.DoubleSide,transparent:true,opacity:.82,depthWrite:false}));
  for(const config of INTERACTABLES.filter(item=>item.stage===3)){
    const group=new THREE.Group();group.position.set(config.x,0,config.z);root.add(group);
    const supply=config.kind==='supply';
    let display,control;
    if(supply){const model=config.reward==='health'?combatProps.medicalCase():combatProps.ammoCrate();model.position.y=-.09;group.add(model);}
    else{
      control=combatProps.controlStation(config.id==='city-vehicle'?'gate':'exit');control.position.y=-.09;group.add(control);
      display=signage.mount(group,{title:config.id==='city-vehicle'?'GARAJE 9 DE JULIO':'SALIDA DE LA CIUDAD',category:config.id==='city-vehicle'?'TU VEHICULO':'RUTA DESPEJADA',action:config.id==='city-vehicle'?'SUBIR / E':'FINALIZAR / E',interactive:true,x:4.5,y:2.8,z:-5.5,width:3.3,height:.72});
    }
    const ring=new THREE.Mesh(ringGeo,ringMat);ring.rotation.x=-Math.PI/2;ring.position.y=.03;group.add(ring);
    objects.set(config.id,{...config,root:group,ring,display,control,spent:false});
  }
  for(const config of BARRELS.filter(item=>item.stage===3)){
    const group=new THREE.Group();group.position.set(config.x,0,config.z);root.add(group);
    const model=combatProps.barrel();model.position.y=-.09;group.add(model);
    barrels.set(config.id,{...config,root:group,hp:2,spent:false,radius:.52});
  }
  signage.mount(root,{title:'BUENOS AIRES',category:'9 DE JULIO / ZONA INFECTADA',subtitle:'AVANZA AL OBELISCO',x:20,y:4.2,z:91,width:8,height:1.25});
  signage.mount(root,{title:'CORREDOR DE EVACUACION',category:'OLEADAS DE ZOMBIS',subtitle:'ATROPELLA PARA SUMAR PUNTOS',x:20,y:4.2,z:-87,width:10,height:1.25});
  if(ambient&&ambientBefore){ambient.color.copy(ambientBefore.color);ambient.groundColor.copy(ambientBefore.ground);ambient.intensity=ambientBefore.intensity;}
  scene.background=previous.background;scene.fog=previous.fog;scene.environmentIntensity=previous.environmentIntensity;
  let active=false,time=0;
  function setActive(value){
    active=value;root.visible=value;city.root.visible=value;hazards.setActive(value);
    scene.background=value?new THREE.Color(0x040b19):previous.background;
    scene.fog=value?new THREE.Fog(0x101e31,70,230):previous.fog;
    scene.environmentIntensity=value?.5:previous.environmentIntensity;
    if(ambient&&ambientBefore){ambient.color.copy(value?new THREE.Color(0x9cbbd6):ambientBefore.color);ambient.groundColor.copy(value?new THREE.Color(0x333640):ambientBefore.ground);ambient.intensity=value?.6:ambientBefore.intensity;}
  }
  setActive(false);
  return {root,city,streets,hazards,objects,barrels,setActive,
    reset(){hazards.reset();for(const item of [...objects.values(),...barrels.values()]){item.spent=false;item.hp=2;item.root.visible=true;item.display?.setState('locked');}},
    update(dt,position,step){
      if(!active)return;time+=dt;signage.update(time);city.update(dt,position);streets.update(time);
      for(const item of objects.values()){
        const state=item.spent?'done':item.kind==='supply'||item.id===step?'ready':'locked';
        item.ring.visible=state==='ready';item.ring.scale.setScalar(1+Math.sin(time*3)*.08);
        item.display?.setState(state);combatProps.setControlState(item.control,state);
      }
    },
    dispose(){hazards.dispose();streets.dispose();city.dispose();root.removeFromParent();geometries.forEach(item=>item.dispose());materials.forEach(item=>item.dispose());textures.forEach(item=>item.dispose());resources.forEach(item=>item.dispose());}
  };
}


