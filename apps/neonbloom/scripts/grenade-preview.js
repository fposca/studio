import * as THREE from 'three';
export function renderGrenadePreview(game){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x101920);
 const model=game.weaponModel.models.grenade.clone();model.visible=true;model.position.set(0,0,0);scene.add(model);
 scene.add(new THREE.HemisphereLight(0xe3f3ff,0x273534,2));
 for(const[color,power,pos]of[[0xffe2b8,3,[-2,4,2]],[0xb9e6ff,2,[3,2,-3]]]){const light=new THREE.DirectionalLight(color,power);light.position.fromArray(pos);scene.add(light);}
 const camera=new THREE.PerspectiveCamera(32,innerWidth/innerHeight,.01,20);camera.position.set(-.65,.34,.95);camera.lookAt(0,.025,0);game.renderer.render(scene,camera);
}
