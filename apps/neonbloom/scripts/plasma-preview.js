import * as THREE from 'three';
export function renderPlasmaPreview(game,side=-1){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x101920);const model=game.weaponModel.models.laser.clone();model.visible=true;scene.add(model);
  scene.add(new THREE.HemisphereLight(0xe3f3ff,0x273534,2));
  for(const[color,power,pos]of[[0xffe2b8,3,[-2,4,2]],[0xb9e6ff,2,[3,2,-3]]]){const light=new THREE.DirectionalLight(color,power);light.position.fromArray(pos);scene.add(light);}
  const camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.01,20);camera.position.set(side*1.35,.85,-1.65);camera.lookAt(0,.08,-.37);game.renderer.render(scene,camera);
}
