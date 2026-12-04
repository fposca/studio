import * as THREE from 'three';
import { INTERACTABLES, BARRELS } from './NeonBloomLayout.js';
import { createBloomWayfinding } from './NeonBloomWayfinding.js';
import { createBloomArcadeFurniture } from './NeonBloomArcadeFurniture.js';

export function createBloomExtension({room,scene,renderer,resources,box,cylinder,mesh,m,ceiling,glow,advertising,combatProps,dining}){
  const keep=o=>{resources.add(o);return o;};
  const material=options=>keep(new THREE.MeshStandardMaterial(options));
  const warning=material({color:0xe6af43,roughness:.6,metalness:.25});
  const industrial=m.floorIndustrial;
  const furniture=createBloomArcadeFurniture({renderer,resources,box,cylinder,mesh,m,glow,dining});
  const signage=createBloomWayfinding({renderer,resources});
  function sign(parent,title,subtitle,x,y,z,w=5,h=1.2,rotation=0,accent='#8cecf7'){
    return signage.mount(parent,{title,subtitle,x,y,z,width:w,height:h,rotation,accent});
  }
  const arcade=new THREE.Group(),depot=new THREE.Group();room.add(arcade,depot);
  arcade.name='Salon recreativo';depot.name='Deposito de abastecimiento';
  for(const [parent,z,length,floor] of [[arcade,30.5,23,m.floor],[depot,54.5,25,industrial]]){
    box(parent,floor,0,-.13,z,22,.24,length,{density:.25,cast:false});
    box(parent,ceiling,0,7.25,z,22,.2,length,{cast:false});
    for(const side of [-1,1]){
      box(parent,m.cement,side*10.95,3.6,z,.2,7.2,length,{density:.8,cast:false});
      box(parent,parent===arcade?furniture.wallPanel:m.steel,side*10.79,1.1,z,.08,2.2,length-.2,{density:.8,cast:false});
      box(parent,m.dark,side*10.7,.14,z,.1,.28,length-.2,{cast:false});
      box(parent,parent===arcade?m.pink:warning,side*10.68,2.24,z,.05,.055,length-.2,{cast:false});
      box(parent,m.cyan,side*10.65,6.9,z,.05,.05,length-.2,{cast:false});
      box(parent,parent===arcade?m.brass:warning,side*8.8,.012,z,.035,.02,length-.2,{cast:false});
    }
    for(let depth=z-length/2+3;depth<z+length/2;depth+=6){
      box(parent,m.dark,0,6.95,depth,21.5,.25,.3,{cast:false});
      for(const x of [-5,5]){
        box(parent,m.steel,x,6.8,depth,3.6,.1,.45,{cast:false});
        box(parent,glow,x,6.73,depth,3.4,.035,.3,{cast:false});
      }
    }
    const light=new THREE.SpotLight(parent===arcade?0xa3dfe8:0xffd2a0,330,26,1.21,.85,2);
    light.position.set(0,7,z);light.target.position.set(0,0,z);scene.add(light,light.target);
  }
  for(const side of [-1,1])box(arcade,m.cement,side*9.5,3.6,19.05,3,7.2,.22,{cast:false});
  sign(arcade,'SAL\u00d3N RECREATIVO','ACCESO AL SECTOR 02',0,5.4,18.84,6.5,.86,Math.PI);
  sign(arcade,'COMEDOR','VOLVER AL SECTOR 01',0,5.4,19.4,6,.86);
  // A real opening joins the restaurant to the new hall and loading area.
  for(const side of [-1,1])box(depot,m.cement,side*7.65,3.6,42,6.5,7.2,.3,{cast:false});
  box(depot,m.cement,0,6,42,9,2.4,.3,{cast:false});
  for(const x of [-4.35,4.35])box(depot,warning,x,2.4,41.8,.15,4.8,.24,{cast:false});
  const depotDoor=new THREE.Group();depot.add(depotDoor);
  box(depotDoor,m.steel,0,2.35,42,8.5,4.7,.15,{cast:false});
  for(let i=0;i<22;i++)box(depotDoor,m.dark,0,.2+i*.2,41.9,8.4,.027,.03,{cast:false});
  sign(arcade,'DEP\u00d3SITO','SECTOR 03 / CONTROL DE ENERG\u00cdA',0,5.65,41.7,7,1.4,Math.PI,'#f5c56b');
  box(depot,m.cement,0,3.6,67,22,7.2,.3,{cast:false});
  box(depot,m.dark,0,2.1,66.8,4.7,4.2,.12,{cast:false});
  for(const x of [-2.3,2.3])box(depot,m.cyan,x,2.1,66.7,.06,4.2,.05,{cast:false});
  sign(depot,'SALIDA DE EMERGENCIA','SECTOR 03 / CONTROL DE CARGA',0,5.25,66.65,7,1.4,Math.PI);

  furniture.mount(arcade);
  sign(arcade,'ARCADE / 24 H','LAS M\u00c1QUINAS SIGUEN ENCENDIDAS',-10.63,4.5,29.5,8,1.45,Math.PI/2);
  for(const [variant,z] of [26.3,29.5,32.7].entries())advertising.mount(arcade,{x:10.64,y:4.5,z,rotation:-Math.PI/2,variant,width:2.8});
  for(const side of [-1,1])for(const z of [47.5,54.5,61.5]){
    for(const dz of [-1.6,1.6])for(const dx of [-.52,.52])box(depot,warning,side*9.9+dx,2.3,z+dz,.07,4.6,.07);
    for(const y of [.25,1.5,2.8,4.15]){
      box(depot,m.steel,side*9.9,y,z,1.25,.08,3.6);
      if(y<4)for(const dz of [-1.05,0,1.05]){
        box(depot,m.wood,side*9.9,y+.45,z+dz,1.05,.83,.9,{bevel:.02,density:1.4});
        box(depot,m.paper,side*9.9-side*.53,y+.48,z+dz,.012,.22,.4,{cast:false});
      }
    }
  }

  const objects=new Map(),barrels=new Map();
  const iconGeometry=keep(new THREE.RingGeometry(.7,.79,32));
  const markerMaterial=keep(new THREE.MeshBasicMaterial({color:0x8cf5de,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));
  for(const config of INTERACTABLES.filter(item=>item.stage<2)){
    const root=new THREE.Group();root.position.set(config.x,0,config.z);room.add(root);
    const supply=config.kind==='supply',health=config.reward==='health';
    let control,display;
    if(supply)root.add(health?combatProps.medicalCase():combatProps.ammoCrate());
    else{
      control=combatProps.controlStation(config.kind);control.rotation.y=Math.PI;root.add(control);
      display=signage.mount(root,{
        title:config.kind==='gate'?'ACCESO 02':config.kind==='power'?'ENERG\u00cdA':'SALIDA',
        category:'CONTROL DE SECTOR',interactive:true,icon:config.kind==='power'?'power':'arrow',
        action:config.kind==='power'?'RESTABLECER':'ABRIR ACCESO',
        x:0,y:2.04,z:-.36,width:2.5,height:.72,rotation:Math.PI,
      });
    }
    const ring=new THREE.Mesh(iconGeometry,markerMaterial);ring.rotation.x=-Math.PI/2;ring.position.y=.025;root.add(ring);
    objects.set(config.id,{...config,root,ring,display,control,spent:false});
  }
  for(const config of BARRELS.filter(item=>item.stage<2)){
    const root=new THREE.Group();root.position.set(config.x,0,config.z);room.add(root);
    const model=combatProps.barrel();model.rotation.y=config.x<0?.25:-.32;root.add(model);
    barrels.set(config.id,{...config,root,hp:2,spent:false,radius:.52});
  }
  return {
    arcade,depot,depotDoor,objects,barrels,
    reset(stage){
      for(const o of [...objects.values(),...barrels.values()]){o.spent=false;o.hp=2;o.root.visible=o.stage===stage;o.display?.setState('locked');}
      depotDoor.position.y=stage===1?5.3:0;
    },
    update(time,step){
      signage.update(time);
      for(const o of objects.values()){
        const active=!o.spent&&(o.kind==='supply'||o.id===step);
        const state=o.spent?'done':active?'ready':'locked';
        o.display?.setState(state);combatProps.setControlState(o.control,state);
        o.ring.visible=active;o.ring.scale.setScalar(1+Math.sin(time*3)*.09);
      }
    },
  };
}
