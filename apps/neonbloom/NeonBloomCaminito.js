import * as THREE from 'three';
import { ACTIVE_CIRCUIT, setActiveTrack } from '../neonkart/track.js';
import { createCaminitoTrackScenery } from '../neonkart/CaminitoTrackScenery.js';
import { INTERACTABLES } from './NeonBloomLayout.js';
import { createBloomWayfinding } from './NeonBloomWayfinding.js';
import { caminitoPoint } from './NeonBloomCaminitoPath.js';

export function createBloomCaminito(scene,renderer,combatProps){
  const previous={background:scene.background,environment:scene.environment,environmentIntensity:scene.environmentIntensity,fog:scene.fog};
  const priorLights=new Set(scene.children.filter(object=>object.isLight));
  const previousTrack=ACTIVE_CIRCUIT;
  let scenery;
  try{setActiveTrack('caminito');scenery=createCaminitoTrackScenery(scene);}
  finally{setActiveTrack(previousTrack);}
  const look={background:scene.background,environment:scene.environment,environmentIntensity:scene.environmentIntensity,fog:scene.fog};
  const lights=scene.children.filter(object=>object.isLight&&!priorLights.has(object));
  const root=new THREE.Group();root.name='NeonBloom / Caminito infectado';scene.add(root);
  const resources=new Set(),signage=createBloomWayfinding({renderer,resources});
  const objects=new Map(),barrels=new Map();
  const ringGeometry=new THREE.RingGeometry(.76,.88,32);
  const ringMaterial=new THREE.MeshBasicMaterial({color:0x91f0dc,side:THREE.DoubleSide,transparent:true,opacity:.87,depthWrite:false});
  const entry=caminitoPoint(.006,-12);
  signage.mount(root,{title:'CAMINITO',category:'LA BOCA',subtitle:'BARRIO TOMADO / SEGUI EL CAMINO',code:'SECTOR 05',x:entry.x,y:3.8,z:entry.z,rotation:entry.heading,width:5,height:.95});
  for(const config of INTERACTABLES.filter(item=>item.stage===4)){
    const group=new THREE.Group();group.position.set(config.x,0,config.z);root.add(group);
    let display,control;
    if(config.kind==='supply'){
      const model=config.reward==='health'?combatProps.medicalCase():combatProps.ammoCrate();model.position.y=-.08;group.add(model);
    }else{
      control=combatProps.controlStation('exit');control.position.y=-.08;group.add(control);
      display=signage.mount(group,{title:'CAMINITO',category:'CONTROL DE SALIDA',action:'ABRIR SALIDA',interactive:true,x:0,y:2.25,z:.5,width:2.7,height:.7});
    }
    const ring=new THREE.Mesh(ringGeometry,ringMaterial);ring.rotation.x=-Math.PI/2;ring.position.y=.03;group.add(ring);
    objects.set(config.id,{...config,root:group,ring,display,control,spent:false});
  }
  let active=false,time=0;
  function setActive(value){
    active=value;root.visible=scenery.root.visible=value;
    for(const light of lights)light.visible=value;
    Object.assign(scene,value?look:previous);
  }
  function reset(){
    time=0;
    for(const item of objects.values()){item.spent=false;item.root.visible=true;item.display?.setState('locked');}
  }
  setActive(false);
  return {
    root,scenery,objects,barrels,ready:scenery.ready,setActive,reset,
    update(dt,position,step){
      if(!active)return;
      time+=dt;scenery.update(time,true,position);signage.update(time);
      for(const item of objects.values()){
        const state=item.spent?'done':item.kind==='supply'||item.id===step?'ready':'locked';
        item.ring.visible=state==='ready';item.ring.scale.setScalar(1+Math.sin(time*3)*.08);
        item.display?.setState(state);combatProps.setControlState(item.control,state);
      }
    },
    dispose(){
      setActive(false);scenery.dispose();root.removeFromParent();
      ringGeometry.dispose();ringMaterial.dispose();resources.forEach(resource=>resource.dispose());
    }
  };
}