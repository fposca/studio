import * as THREE from 'three';

// Product lighting for inspecting the same mesh used during combat.
export function renderChainsawPreview(game){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b151c);
  const model=game.weaponModel.models.chainsaw.clone();model.visible=true;scene.add(model);
  scene.add(new THREE.HemisphereLight(0xe3f3ff,0x273534,2.2));
  for(const [color,power,pos] of [[0xffe2b8,4,[-2,4,2]],[0xb9e6ff,3,[3,2,-3]]]){
    const light=new THREE.DirectionalLight(color,power);light.position.fromArray(pos);scene.add(light);
  }
  const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,.01,20);
  camera.position.set(-2,1.2,-2.1);camera.lookAt(0,.05,-.68);
  game.renderer.render(scene,camera);
}
