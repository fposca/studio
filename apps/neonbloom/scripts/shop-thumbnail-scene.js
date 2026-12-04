import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NeonBloomWeapon } from '../NeonBloomWeapon.js';
import { createBloomCombatProps } from '../NeonBloomCombatProps.js';

// Offline catalog photography: ship small images, never a WebGL context per card.
export function renderShopThumbnails(){
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(480,240);renderer.setPixelRatio(1);renderer.setClearColor(0,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.4;
  const scene=new THREE.Scene(),resources=new Set(),keep=value=>(resources.add(value),value);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);
  scene.environment=environment.texture;scene.environmentIntensity=.8;
  scene.add(new THREE.HemisphereLight(0xe9f9ff,0x253844,2));
  for(const [color,intensity,x,y,z] of [[0xffe4ba,3.5,-3,5,4],[0x80fff0,2.5,3,2,-3],[0xff9bca,1.5,-4,2,-4]]){
    const light=new THREE.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);
  }
  const metal=(color,roughness=.4,metalness=.5)=>keep(new THREE.MeshStandardMaterial({color,roughness,metalness}));
  const steel=metal(0x80959e),dark=metal(0x1c2c34,.7),cloth=metal(0x40534b,.95,0),rubber=metal(0x0e1b22,.94,0),brass=metal(0xd9af55,.28,.7),red=metal(0xb34c35,.45),pale=metal(0xcbdedc,.5,.15);
  const cyan=keep(new THREE.MeshStandardMaterial({color:0x91fff2,emissive:0x43cfce,emissiveIntensity:1.3,roughness:.3}));
  function mesh(root,geometry,material,x=0,y=0,z=0){const part=new THREE.Mesh(keep(geometry),material);part.position.set(x,y,z);root.add(part);return part;}
  const box=(r,m,x,y,z,w,h,d,bevel=.025)=>mesh(r,new RoundedBoxGeometry(w,h,d,2,Math.min(bevel,w/4,h/4,d/4)),m,x,y,z);
  const tube=(r,m,x,y,z,radius,height)=>mesh(r,new THREE.CylinderGeometry(radius,radius,height,24),m,x,y,z);
  function vest(heavy){
    const root=new THREE.Group(),shape=new THREE.Shape();
    const points=[[-.46,-.55],[.46,-.55],[.52,.12],[.38,.26],[.3,.62],[.14,.62],[.12,.39],[-.12,.39],[-.14,.62],[-.3,.62],[-.38,.26],[-.52,.12]];
    shape.moveTo(...points[0]);for(const point of points.slice(1))shape.lineTo(...point);shape.closePath();
    mesh(root,new THREE.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.025}),heavy?steel:cloth);
    box(root,dark,0,.03,.29,.68,.55,.06);
    if(heavy){box(root,steel,0,.04,.34,.6,.46,.06);box(root,cyan,0,.11,.378,.22,.018,.012);}
    for(const side of [-1,1]){
      box(root,rubber,side*.245,.45,.27,.095,.31,.04);
      box(root,brass,side*.245,.4,.298,.12,.09,.035);
      box(root,heavy?dark:cloth,side*.22,-.34,.33,.33,.25,.13);
      for(let i=0;i<3;i++)box(root,rubber,side*.22,-.26-i*.065,.406,.27,.025,.016);
      for(const y of [-.14,.22])tube(root,brass,side*.31,y,.33,.018,.025).rotation.x=Math.PI/2;
    }
    box(root,steel,0,-.48,.31,.14,.08,.03);return root;
  }
  function boots(){
    const root=new THREE.Group();
    for(const side of [-1,1]){
      const boot=new THREE.Group();boot.position.x=side*.24;boot.position.z=side*.1;root.add(boot);
      box(boot,rubber,0,.075,.08,.37,.15,.7,.05);
      box(boot,dark,0,.2,.08,.34,.22,.64,.065);
      box(boot,cloth,0,.48,-.07,.31,.58,.31,.04);
      box(boot,rubber,0,.76,-.07,.33,.09,.33,.025);
      box(boot,dark,0,.48,.102,.22,.45,.03,.015);
      for(let i=0;i<5;i++){
        for(const x of [-.105,.105])tube(boot,brass,x,.3+i*.08,.13,.016,.018).rotation.x=Math.PI/2;
        box(boot,pale,0,.3+i*.08,.14,.21,.018,.015,.005).rotation.z=(i%2?1:-1)*.2;
      }
      for(let i=0;i<6;i++)box(boot,steel,0,.07,-.2+i*.1,.375,.02,.035,.006);
    }return root;
  }
  function fuel(){
    const root=new THREE.Group();
    box(root,red,0,0,0,.67,.85,.36,.065);
    for(const angle of [-.65,.65])box(root,dark,0,0,.19,.055,.6,.018,.008).rotation.z=angle;
    for(const x of [-.19,.19])box(root,steel,x,.51,0,.07,.22,.09);
    box(root,steel,0,.62,0,.45,.065,.09);tube(root,dark,.22,.46,0,.078,.08);
    box(root,brass,0,.24,.195,.27,.1,.01,.003);return root;
  }
  function rounds(energy=false){
    const root=new THREE.Group();
    for(let i=0;i<(energy?3:6);i++){
      const x=(i-(energy?1:2.5))*(energy?.19:.12),h=energy?.48:.44;
      tube(root,energy?dark:brass,x,0,0,energy?.07:.049,h);
      tube(root,energy?cyan:brass,x,-h/2,0,energy?.076:.056,.045);
      if(energy){tube(root,cyan,x,.03,0,.073,.3);tube(root,steel,x,.25,0,.08,.06);}
      else mesh(root,new THREE.ConeGeometry(.049,.16,20),steel,x,.3,0);
    }
    box(root,rubber,0,-.14,0,energy?.6:.77,.14,.17);return root;
  }
  const weapons=new NeonBloomWeapon(),props=createBloomCombatProps(renderer,resources);
  const art={};
  for(const id of ['grenade','flamethrower','chainsaw','machineGun','laser'])art[id]=weapons.models[id].clone();
  weapons.setUpgrades({shotgunPower:true});
  art.shotgunPower=weapons.models.shotgun.clone();art.rocketPower=weapons.models.rocketLauncher.clone();
  art.armorHeavy=vest(true);art.armor=vest(false);art.speed=boots();
  art.extraLife=props.medicalCase();art.medkit=props.pickup('health');
  art.shotgunAmmo=props.pickup('shotgun');art.rocketAmmo=props.pickup('rocketLauncher');
  art.fuel=fuel();art.machineGunAmmo=rounds();art.laserAmmo=rounds(true);
  art.grenadeAmmo=new THREE.Group();
  for(let i=0;i<4;i++){const g=weapons.models.grenade.clone();g.visible=true;g.position.x+=(i%2)*.32;g.position.z+=Math.floor(i/2)*.28;art.grenadeAmmo.add(g);}
  const camera=new THREE.OrthographicCamera(-2,2,1,-1,.01,100),result=[];
  for(const [id,model] of Object.entries(art)){
    const root=new THREE.Group();model.visible=true;root.add(model);scene.add(root);
    const bounds=new THREE.Box3().setFromObject(root),center=bounds.getCenter(new THREE.Vector3());model.position.sub(center);root.updateMatrixWorld(true);
    const weapon=['grenade','flamethrower','chainsaw','machineGun','laser','shotgunPower','rocketPower'].includes(id);
    if(id==='grenade'||id==='grenadeAmmo')camera.position.set(-3,1.7,4);
    else camera.position.set(weapon?-4:3,weapon?1.9:2.3,weapon?-2.2:4);
    camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
    const projected=new THREE.Box3().setFromObject(root).applyMatrix4(camera.matrixWorldInverse),size=projected.getSize(new THREE.Vector3());
    const h=Math.max(size.y/2,size.x/4)*1.1;camera.left=-h*2;camera.right=h*2;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix();
    renderer.render(scene,camera);result.push({id,data:renderer.domElement.toDataURL('image/webp',.9).split(',')[1]});scene.remove(root);
  }
  weapons.dispose();for(const r of resources)r.dispose();environment.dispose();room.dispose();pmrem.dispose();renderer.dispose();return result;
}
