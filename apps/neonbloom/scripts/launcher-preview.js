import * as THREE from 'three';
export function renderLauncherPreview(game,side=-1){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x151c23);
  const model=game.weaponModel.models.rocketLauncher.clone();model.visible=true;scene.add(model);
  scene.add(new THREE.HemisphereLight(0xe0edff,0x303129,1.7));
  for(const [color,power,pos]of[[0xffe9d4,3,[-2,4,2]],[0xb9d9ff,2,[3,2,-3]]]){
    const light=new THREE.DirectionalLight(color,power);light.position.fromArray(pos);scene.add(light);
  }
  const camera=new THREE.PerspectiveCamera(32,innerWidth/innerHeight,.01,20);
  camera.position.set(side*1.55,.75,.76);camera.lookAt(0,.08,-.34);game.renderer.render(scene,camera);
}
