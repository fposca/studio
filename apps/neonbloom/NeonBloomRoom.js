import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNeonBurguerInterior } from '../neonkart/NeonBurguerInterior.js';
import { createBloomExtension } from './NeonBloomExtension.js';
import { createBloomAdvertising } from './NeonBloomAdvertising.js';
import { createBloomFloorMaterials } from './NeonBloomFloor.js';
import { createBloomRestaurantArtwork } from './NeonBloomRestaurantArt.js';
import { createNeonBurguerDiningProps } from '../neonkart/NeonBurguerDiningProps.js';

// Map by meters, including vertical surfaces: a long wall must not stretch one tile.
function surfaceUV(geometry, density) {
  const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    if(y>=x&&y>=z)uv.setXY(i,p.getX(i)*density,p.getZ(i)*density);
    else if(x>=z)uv.setXY(i,p.getZ(i)*density,p.getY(i)*density);
    else uv.setXY(i,p.getX(i)*density,p.getY(i)*density);
  }
  return geometry;
}

export function createBloomRoom(scene, renderer, resources, combatProps) {
  const room=new THREE.Group();room.name='NeonBloom / restaurant';scene.add(room);
  const original=new THREE.Group();original.position.z=-10;room.add(original);
  const priorLights=new Set(scene.children.filter(object=>object.isLight));
  const restaurantArt=createBloomRestaurantArtwork();
  const {materials:m}=createNeonBurguerInterior(original,scene,renderer,resources,restaurantArt);
  // Bring the menu strip clear of the kitchen shelf, which otherwise cuts through its lettering.
  original.getObjectByName('neonburguer-menu-ticker').position.z=-5.17;
  restaurantArt.ready.then(()=>original.traverse(object=>{
    if(object.isMesh&&restaurantArt.canvases.has(object.material?.map?.image))object.material.map.needsUpdate=true;
  }));
  const floors=createBloomFloorMaterials(renderer,resources),previousFloor=m.floor;
  original.traverse(object=>{if(object.isMesh&&object.material===previousFloor)object.material=floors.tile;});
  m.floor=floors.tile;m.floorInset=floors.inset;m.floorIndustrial=floors.industrial;
  // The reused kitchen is translated ten meters. Its shop lights are replaced by
  // a lighting rig covering the whole arena, rather than piling up ambient light.
  for(const light of [...scene.children])if(light.isLight&&!priorLights.has(light))scene.remove(light);
  original.traverse(object=>{if(object.isMesh)object.receiveShadow=true;});
  scene.environmentIntensity=.38;
  const keep=value=>{resources.add(value);return value;};
  const plain=options=>keep(new THREE.MeshStandardMaterial(options));
  const ceiling=plain({color:0x18232a,roughness:.88,metalness:.08});
  const glow=plain({color:0xffe5b3,emissive:0xffcc7e,emissiveIntensity:2.1,roughness:.4});
  const staticParts=[],geometryCache=new Map();
  function mesh(parent,geometry,material,x,y,z,cast=true){
    const object=new THREE.Mesh(geometry,material);object.position.set(x,y,z);
    object.castShadow=cast;object.receiveShadow=true;parent.add(object);staticParts.push(object);return object;
  }
  function box(parent,material,x,y,z,w,h,d,{bevel=0,density=1,cast=true}={}){
    const key=[w,h,d,bevel,density].join('/');let geometry=geometryCache.get(key);
    if(!geometry){geometry=keep(surfaceUV(bevel?new RoundedBoxGeometry(w,h,d,2,Math.min(bevel,w/4,h/4,d/4)):new THREE.BoxGeometry(w,h,d),density));geometryCache.set(key,geometry);}
    return mesh(parent,geometry,material,x,y,z,cast);
  }
  function cylinder(parent,material,x,y,z,radius,height,top=radius,cast=true){
    const key=['cylinder',radius,height,top].join('/');let geometry=geometryCache.get(key);
    if(!geometry){geometry=keep(new THREE.CylinderGeometry(top,radius,height,24));geometryCache.set(key,geometry);}
    return mesh(parent,geometry,material,x,y,z,cast);
  }
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
  const sc=shadowCanvas.getContext('2d'),shade=sc.createRadialGradient(64,64,3,64,64,64);
  shade.addColorStop(0,'#0000008c');shade.addColorStop(.38,'#00000057');shade.addColorStop(1,'#00000000');
  sc.fillStyle=shade;sc.fillRect(0,0,128,128);
  const shadowMaterial=keep(new THREE.MeshBasicMaterial({map:keep(new THREE.CanvasTexture(shadowCanvas)),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  const shadowGeometry=keep(new THREE.PlaneGeometry(1,1));
  function contact(parent,x,z,w,d){
    const object=new THREE.Mesh(shadowGeometry,shadowMaterial);object.rotation.x=-Math.PI/2;
    object.position.set(x,.006,z);object.scale.set(w,d,1);object.renderOrder=1;parent.add(object);return object;
  }

  // The open center remains the playable lane. All furniture is beyond x = +/- 5.
  box(room,m.floor,0,-.13,7.5,16,.24,23,{density:.25,cast:false});
  for(const side of [-1,1]){
    box(room,m.cement,side*7.95,3,7.5,.22,6,23,{density:.7,cast:false});
    box(room,m.tile,side*7.8,1.15,7.5,.07,2.3,22.8,{density:.7,cast:false});
    box(room,m.dark,side*7.74,.12,7.5,.08,.24,22.8,{cast:false});
    box(room,m.brass,side*7.72,2.32,7.5,.07,.045,22.8,{cast:false});
    box(room,m.floorInset,side*6.6,-.002,7.5,2.4,.02,22.7,{density:.75,cast:false});
    box(room,m.brass,side*5.35,.014,7.5,.025,.015,22.8,{cast:false});
    box(room,m.cyan,side*7.72,.09,7.5,.045,.025,22.6,{cast:false});
    for(const z of [-3.4,4.4,10.9,18.3]){
      box(room,m.wood,side*7.69,3.9,z,.11,2.8,.42,{density:.9,cast:false});
      for(const dz of [-.13,0,.13])box(room,m.brass,side*7.61,3.9,z+dz,.045,2.8,.012,{cast:false});
    }
    for(const z of [0,6.5,13.2]){
      // Upholstered banquettes, curved edges, vertical seams and solid wood feet.
      box(room,m.wood,side*7.13,.33,z,1.22,.53,3.5,{bevel:.045,density:1.5});
      box(room,m.fabric,side*7.12,.67,z,1.18,.23,3.42,{bevel:.09,density:2});
      box(room,m.fabric,side*7.56,1.19,z,.26,1.14,3.42,{bevel:.09,density:2});
      box(room,m.brass,side*7.56,1.77,z,.29,.027,3.44,{bevel:.008});
      for(let i=-3;i<=3;i++){
        box(room,m.piping,side*7.418,1.23,z+i*.47,.012,.9,.012,{cast:false});
        box(room,m.piping,side*7.12,.793,z+i*.47,1.02,.006,.012,{cast:false});
      }
      for(const dz of [-1.48,1.48]){
        box(room,m.steel,side*7.13,.095,z+dz,.96,.17,.1,{bevel:.015});
        box(room,m.fabric,side*7.12,.92,z+dz,1.16,.25,.18,{bevel:.06,density:2});
      }
      contact(room,side*7.08,z,1.9,4.1);
      cylinder(room,m.dark,side*5.99,.055,z,.47,.08);
      cylinder(room,m.steel,side*5.99,.47,z,.075,.8);
      box(room,m.brass,side*5.99,.858,z,1.62,.055,1.58,{bevel:.045});
      box(room,m.stone,side*5.99,.91,z,1.68,.09,1.64,{bevel:.045,density:1.1});
      contact(room,side*5.99,z,2.35,2.3);
      // Suspended shades with warm recessed diffusers, over each dining bay.
      cylinder(room,m.dark,side*5.99,5.08,z,.015,1.7,.015,false);
      cylinder(room,m.brass,side*5.99,4.23,z,.37,.28,.12,false);
      cylinder(room,glow,side*5.99,4.082,z,.32,.015,.32,false);
    }
  }
  const diningParts=[];
  const dining=createNeonBurguerDiningProps(room,renderer,resources,diningParts,m);
  for(const side of [-1,1])for(const z of [0,6.5,13.2]){
    dining.meal(side*5.99,.964,z,side<0?.25:-.32);
    dining.coffeeCup(side*6.48,.964,z+.49,side*.5);
  }

  const advertising=createBloomAdvertising({renderer,resources,mesh,box,m});
  for(const side of [-1,1])for(const [i,z] of [0,6.5,13.2].entries()){
    advertising.mount(room,{x:side*7.63,y:3.83,z,rotation:side<0?Math.PI/2:-Math.PI/2,variant:(i+(side===1?1:0))%3});
  }
  // Replace the inherited shop promos in the kitchen bays with the same print campaign.
  // Preserve the separate NeonBurguer brand sign and the product menu above the counter.
  let inheritedAd=0;
  original.traverse(object=>{
    if(object.isMesh&&/^neonburguer-wall-sign-(left|right)-[0-9]+$/.test(object.name)){
      object.material=advertising.materials[inheritedAd++%3];
      object.scale.x=(1.71*1.6)/3.04;
      object.name='NeonBloom kitchen advertisement / '+object.material.userData.advertisement;
    }
  });

  box(room,ceiling,0,6,7.5,16,.25,23,{cast:false});
  for(const side of [-1,1]){
    box(room,m.dark,side*7.6,5.7,7.5,.48,.26,23,{cast:false});
    box(room,side===-1?m.cyan:m.pink,side*7.35,5.64,7.5,.045,.045,22.8,{cast:false});
  }
  for(const z of [-2.7,3.7,10.2,16.8]){
    box(room,m.dark,0,5.71,z,15.3,.22,.28,{cast:false});
    box(room,m.brass,0,5.585,z,15.2,.022,.06,{cast:false});
    box(room,m.dark,0,5.62,z+.45,3.8,.13,.55,{bevel:.035,cast:false});
    box(room,glow,0,5.54,z+.45,3.52,.028,.34,{bevel:.01,cast:false});
    for(const x of [-4.8,4.8]){
      box(room,m.steel,x,5.84,z+1.4,1.25,.04,1.5,{cast:false});
      for(let i=0;i<10;i++)box(room,ceiling,x,5.81,z+.82+i*.13,1.1,.025,.065,{cast:false});
    }
  }
  // Wide service doorway connects the original dining hall to the new arcade.
  for(const side of [-1,1])box(room,m.cement,side*6.08,3,19.1,3.84,6,.25,{density:.7,cast:false});
  box(room,m.cement,0,5.45,19.1,8.35,1.1,.25,{cast:false});
  box(room,m.steel,0,4.88,18.94,8.5,.15,.3,{cast:false});
  for(const x of [-4.16,4.16]){
    box(room,m.steel,x,2.4,18.94,.13,4.8,.3,{cast:false});
    box(room,m.cyan,x,2.4,18.74,.035,4.7,.025,{cast:false});
  }
  const portal=new THREE.Group();room.add(portal);
  box(portal,m.steel,0,2.4,19,8.15,4.8,.14,{cast:false});
  for(let i=0;i<25;i++)box(portal,m.dark,0,.1+i*.19,18.91,8.1,.026,.022,{cast:false});
  box(portal,m.brass,0,.12,18.85,8.1,.12,.07,{cast:false});
  const extension=createBloomExtension({room,scene,renderer,resources,box,cylinder,mesh,m,ceiling,glow,advertising,combatProps,dining});
  for(const object of diningParts){object.castShadow=true;staticParts.push(object);}
  let gateOpen=false,roomTime=0;

  // Bake only static geometry. Keep shadow casters separate from the ceiling and
  // walls so one directional shadow atlas can cover the arena without a black roof.
  const batches=new Map();
  for(const object of staticParts){
    object.updateMatrix();const geometry=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
    geometry.applyMatrix4(object.matrix);
    const parent=object.parent;if(!batches.has(parent))batches.set(parent,new Map());
    const key=object.material.uuid+'/'+object.castShadow,groups=batches.get(parent);
    if(!groups.has(key))groups.set(key,{material:object.material,cast:object.castShadow,geometries:[]});
    groups.get(key).geometries.push(geometry);parent.remove(object);
  }
  for(const [parent,groups] of batches)for(const {material,cast,geometries} of groups.values()){
    const geometry=keep(mergeGeometries(geometries,false));geometries.forEach(part=>part.dispose());
    const object=new THREE.Mesh(geometry,material);object.castShadow=cast;object.receiveShadow=true;parent.add(object);
  }
  for(const geometry of new Set(staticParts.map(object=>object.geometry))){resources.delete(geometry);geometry.dispose();}

  scene.add(new THREE.HemisphereLight(0xbcdce8,0x493124,.45));
  const key=new THREE.DirectionalLight(0xffdcaf,1.15);
  key.name='Bloom / dynamic soft shadows';key.position.set(-3.5,10,11.5);key.target.position.set(0,0,6);
  key.castShadow=true;const mobile=window.matchMedia('(pointer: coarse)').matches;
  key.shadow.mapSize.setScalar(mobile?1024:2048);
  Object.assign(key.shadow.camera,{left:-13,right:13,top:18,bottom:-18,near:.5,far:40});
  key.shadow.bias=-.00015;key.shadow.normalBias=.035;key.shadow.intensity=.68;
  resources.add(key.shadow);scene.add(key,key.target);
  // Only this directional light casts real-time shadows. Colored fixtures remain
  // unshadowed, giving warm/cool pools without six extra shadow renders per frame.
  for(const [x,z,color,intensity] of [[-2,0,0xffd6a0,170],[2,7.5,0x8ee7e1,140],[-1.5,15,0xffbe9f,160]]){
    const light=new THREE.SpotLight(color,intensity,14,1.08,.85,2);
    light.position.set(x,5.35,z);light.target.position.set(x*.5,0,z-1);
    scene.add(light,light.target);
  }
  const kitchen=new THREE.PointLight(0xffd4a0,85,16,2);kitchen.position.set(0,4.5,-10.5);scene.add(kitchen);
  return {
    root:room,
    addContactShadow(parent,radius){return contact(parent,0,0,radius*2.8,radius*2.4);},
    objects:extension.objects,barrels:extension.barrels,
    setStage(index){extension.reset(index);gateOpen=index===1;portal.position.y=gateOpen?5.3:0;},
    openGate(){gateOpen=true;},
    update(dt,hero,step){
      roomTime+=dt;portal.position.y=THREE.MathUtils.damp(portal.position.y,gateOpen?5.3:0,3,dt);
      extension.update(roomTime,step);
      if(hero){key.position.z=hero.z+5.5;key.target.position.z=hero.z;}
    },
  };
}
