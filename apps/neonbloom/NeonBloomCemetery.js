import * as THREE from 'three';
import { createRecoletaArchitecture } from '../neonkart/RecoletaArchitecture.js';
import { createCemeteryNight } from '../neonkart/CemeteryNight.js';
import { setActiveTrack, sampleTrack } from '../neonkart/track.js';
import { INTERACTABLES, BARRELS } from './NeonBloomLayout.js';
import { createBloomWayfinding } from './NeonBloomWayfinding.js';
import { NeonBloomCarnivorousPlants } from './NeonBloomCarnivorousPlants.js';

// Reuse Recoleta's mausoleums, gate, lamps, night sky and mist. NeonBloom adds
// its own walkable avenue and low graves, avoiding the kart road and race props.
export function createBloomCemetery(scene, renderer, combatProps, plantCallbacks) {
  const root=new THREE.Group();root.name='NeonBloom / Cementerio de la Recoleta';scene.add(root);
  const geometries=new Set(),materials=new Set(),textures=new Set(),lights=[];
  const signResources=new Set(),signage=createBloomWayfinding({renderer,resources:signResources});
  const keep=(set,item)=>(set.add(item),item);
  const load=url=>{
    const map=new THREE.TextureLoader().load(url.href);
    map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    textures.add(map);return map;
  };
  const stoneMap=load(new URL('../neonkart/assets/recoleta-stone-v1.webp',import.meta.url));
  const pavingMap=load(new URL('../neonkart/assets/recoleta-pavers-v1.webp',import.meta.url));
  const skyMap=load(new URL('../neonkart/assets/cemetery/sky-cemetery-v2.webp',import.meta.url));
  skyMap.mapping=THREE.EquirectangularReflectionMapping;
  setActiveTrack('cemetery');
  let architecture,night,entrance;
  try{
    entrance=sampleTrack(0);
    architecture=createRecoletaArchitecture(root,stoneMap);
    architecture.root.traverse(object=>{
      if(object.userData?.index!==undefined)object.visible=false;
      const canvas=object.material?.map?.image;
      if(canvas?.width===1024&&canvas?.height===128)object.visible=false;
    });
    night=createCemeteryNight(scene,skyMap,architecture.lanterns);
  }finally{setActiveTrack('city');}
  const nightRoot=scene.getObjectByName('Recoleta / noche de luna llena');
  // The shared sky sphere has a 190 m radius, beyond this game's 180 m camera
  // limit. Keep it around the player but inside the camera range to avoid a
  // polygonal hole where the night sky meets the far clipping plane.
  nightRoot.getObjectByName('Cielo / luna llena entre nubes').scale.setScalar(.5);
  const stone=keep(materials,new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.028,color:0xa9a9a2,roughness:.9}));
  const floorMap=pavingMap.clone();floorMap.repeat.set(130,130);floorMap.needsUpdate=true;textures.add(floorMap);
  const ground=keep(materials,new THREE.MeshStandardMaterial({map:floorMap,color:0x7d8288,roughness:.96}));
  const pathMap=pavingMap.clone();pathMap.repeat.set(7,31);pathMap.needsUpdate=true;textures.add(pathMap);
  const pathMat=keep(materials,new THREE.MeshStandardMaterial({map:pathMap,bumpMap:pathMap,bumpScale:.045,color:0xc3c4bb,roughness:.88}));
  function plane(w,h,x,y,z,material){
    const geometry=keep(geometries,new THREE.PlaneGeometry(w,h));
    const mesh=new THREE.Mesh(geometry,material);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  plane(560,560,0,-.16,0,ground);
  plane(28,133,-125,-.095,-47,pathMat);
  plane(28,7,-125,.075,0,pathMat);
  const stoneBox=keep(geometries,new THREE.BoxGeometry(1,1,1));
  const iron=keep(materials,new THREE.MeshStandardMaterial({color:0x242a2b,metalness:.58,roughness:.58}));
  const moss=keep(materials,new THREE.MeshStandardMaterial({color:0x56665d,roughness:1}));
  // Gravestones and low border tombs are instanced to keep the large level cheap.
  const graveCount=112;
  const grave=new THREE.InstancedMesh(stoneBox,stone,graveCount);
  const bases=new THREE.InstancedMesh(stoneBox,stone,graveCount);
  const plaques=new THREE.InstancedMesh(stoneBox,iron,graveCount);
  const dummy=new THREE.Object3D();
  for(let i=0;i<graveCount;i++){
    const side=i%2?-1:1,row=Math.floor(i/2),z=14-row*2.14;
    const x=-125+side*(16.3+(row%3)*1.35);
    const height=1.3+(i%7)*.12,width=.85+(i%3)*.18;
    dummy.position.set(x,height/2,z);dummy.rotation.y=side*Math.PI/2;dummy.scale.set(width,height,.3);dummy.updateMatrix();grave.setMatrixAt(i,dummy.matrix);
    dummy.position.set(x,.14,z);dummy.scale.set(1.2,.28,1.75);dummy.updateMatrix();bases.setMatrixAt(i,dummy.matrix);
    dummy.position.set(x-side*.17,height*.57,z);dummy.scale.set(.026,.39,.55);dummy.updateMatrix();plaques.setMatrixAt(i,dummy.matrix);
  }
  for(const batch of [grave,bases,plaques]){batch.instanceMatrix.needsUpdate=true;batch.castShadow=false;batch.receiveShadow=true;batch.computeBoundingSphere();root.add(batch);}
  // A few tilted slabs and sunken graves break the long axis without blocking it.
  const slabCount=36,slabs=new THREE.InstancedMesh(stoneBox,moss,slabCount);
  for(let i=0;i<slabCount;i++){
    const side=i%2?-1:1,z=10-Math.floor(i/2)*6.6;
    dummy.position.set(-125+side*(21+i%3*1.4),.075,z);
    dummy.rotation.set(0,(i%4)*.23,side*.025);
    dummy.scale.set(2.4,.14,3.2);dummy.updateMatrix();slabs.setMatrixAt(i,dummy.matrix);
  }
  slabs.instanceMatrix.needsUpdate=true;slabs.receiveShadow=true;slabs.computeBoundingSphere();root.add(slabs);
  const curb=new THREE.InstancedMesh(stoneBox,stone,4);
  for(let side=0;side<2;side++)for(let end=0;end<2;end++){
    const z=end?-47:15,x=side?-139.2:-110.8;
    dummy.position.set(x,-.005,z);dummy.rotation.set(0,0,0);dummy.scale.set(.6,.22,end?129:3);dummy.updateMatrix();curb.setMatrixAt(side*2+end,dummy.matrix);
  }
  curb.instanceMatrix.needsUpdate=true;curb.receiveShadow=true;curb.computeBoundingSphere();root.add(curb);
  const objects=new Map(),barrels=new Map();
  const brass=keep(materials,new THREE.MeshStandardMaterial({color:0xd9b26b,metalness:.48,roughness:.45}));
  const ringGeometry=keep(geometries,new THREE.RingGeometry(.75,.86,32));
  const ringMaterial=keep(materials,new THREE.MeshBasicMaterial({color:0x9cf2d9,side:THREE.DoubleSide,transparent:true,opacity:.85,depthWrite:false}));
  function cube(parent,material,x,y,z,w,h,d){
    const mesh=new THREE.Mesh(stoneBox,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  for(const config of INTERACTABLES.filter(item=>item.stage===2)){
    const group=new THREE.Group();group.position.set(config.x,0,config.z);root.add(group);
    const supply=config.kind==='supply';
    let display,control;
    if(supply){
      const model=config.reward==='health'?combatProps.medicalCase():combatProps.ammoCrate();
      model.position.y=-.09;group.add(model);
    }else{
      control=combatProps.controlStation(config.id);control.position.y=-.09;group.add(control);
      display=signage.mount(group,{title:'PORT\u00d3N',category:'CONTROL DE SALIDA',action:'ABRIR PORT\u00d3N',interactive:true,x:0,y:2.38,z:.5,width:2.5,height:.72});
      for(const side of [-1,1]){
        cube(group,stone,side*2.35,2,-1,.65,4,.7);
        cube(group,brass,side*2.35,4.12,-1,.9,.25,.95);
      }
      cube(group,stone,0,4.25,-1,5.5,.4,.85);
    }
    const ring=new THREE.Mesh(ringGeometry,ringMaterial);ring.rotation.x=-Math.PI/2;ring.position.y=.028;group.add(ring);
    objects.set(config.id,{...config,root:group,ring,display,control,spent:false});
  }
  for(const config of BARRELS.filter(item=>item.stage===2)){
    const group=new THREE.Group();group.position.set(config.x,0,config.z);root.add(group);
    const model=combatProps.barrel();model.position.y=-.09;model.rotation.y=config.x< -125?.25:-.32;group.add(model);
    barrels.set(config.id,{...config,root:group,hp:2,spent:false,radius:.52});
  }
  // Cover the kart timing board on the reused entry portico with level signage.
  const entryDisplay=new THREE.Vector3(0,9.48*.72,2.32).applyAxisAngle(new THREE.Vector3(0,1,0),entrance.heading).add(entrance.position);
  signage.mount(root,{title:'RECOLETA',category:'CEMENTERIO',subtitle:'INGRESO AL CEMENTERIO / SEGU\u00cd LAS LUCES',code:'SECTOR 04',x:entryDisplay.x,y:entryDisplay.y,z:entryDisplay.z,rotation:entrance.heading,width:12.7,height:1.55});
  const moon=new THREE.DirectionalLight(0xb5ceef,1.45);
  moon.name='NeonBloom / luz de luna';moon.castShadow=true;
  moon.shadow.mapSize.setScalar(window.matchMedia('(pointer: coarse)').matches?1024:2048);
  Object.assign(moon.shadow.camera,{left:-22,right:22,top:26,bottom:-26,near:1,far:65});
  moon.shadow.camera.updateProjectionMatrix();moon.shadow.normalBias=.04;
  scene.add(moon,moon.target);lights.push(moon);
  const ambient=new THREE.HemisphereLight(0x93b8e7,0x202a25,.6);scene.add(ambient);lights.push(ambient);
  const heroFill=new THREE.PointLight(0xaccfe6,38,11,2);scene.add(heroFill);lights.push(heroFill);
  const plants=new NeonBloomCarnivorousPlants(scene,plantCallbacks);
  const previous={background:scene.background,fog:scene.fog,environment:scene.environment,environmentIntensity:scene.environmentIntensity};
  let active=false,time=0;
  const setActive=value=>{
    active=value;root.visible=value;nightRoot.visible=value;plants.setActive(value);
    for(const light of lights)light.visible=value;
    scene.background=value?new THREE.Color(0x192737):previous.background;
    scene.fog=value?new THREE.FogExp2(0x192737,.009):previous.fog;
    scene.environment=value?skyMap:previous.environment;
    scene.environmentIntensity=value?.3:previous.environmentIntensity;
  };
  setActive(false);
  return {
    root,night,architecture,objects,barrels,plants,setActive,
    reset(){plants.reset();for(const item of [...objects.values(),...barrels.values()]){item.spent=false;item.hp=2;item.root.visible=true;item.display?.setState('locked');}},
    update(dt,position,step){
      if(!active)return;time+=dt;signage.update(time);night.update(time,position);architecture.update(time,false);
      for(const item of objects.values()){
        const state=item.spent?'done':item.kind==='supply'||item.id===step?'ready':'locked';
        item.ring.visible=state==='ready';item.ring.scale.setScalar(1+Math.sin(time*3)*.08);
        item.display?.setState(state);combatProps.setControlState(item.control,state);
      }
      plants.update(dt,position);
      if(position){moon.position.set(position.x-18,37,position.z-24);moon.target.position.copy(position);moon.target.updateMatrixWorld();heroFill.position.set(position.x+2,3.5,position.z+4);}
    },
    dispose(){
      night.dispose();architecture.dispose();plants.dispose();root.removeFromParent();
      for(const light of lights)light.removeFromParent();moon.target.removeFromParent();moon.shadow.dispose();
      for(const batch of [grave,bases,plaques,slabs,curb])batch.dispose();
      signResources.forEach(resource=>resource.dispose());
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
    }
  };
}
