import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HEROES } from '../NeonBloomData.js';

export async function renderPortraits(){
    const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(768,960);renderer.setPixelRatio(1);renderer.setClearColor(0,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    const scene=new THREE.Scene();
    const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);
    scene.environment=environment.texture;scene.environmentIntensity=.6;
    scene.add(new THREE.HemisphereLight(0xcceaf6,0x263038,1.2));
    for(const [color,intensity,x,y,z] of [[0xffe2ba,3,-3,5,5],[0x79eee9,2,4,3,2],[0xff5cab,3,-2,3,-4]]){
      const light=new THREE.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);
    }
    const camera=new THREE.PerspectiveCamera(30,768/960,.1,30);
    camera.position.set(0,1.9,6.6);camera.lookAt(0,1.58,0);
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),result=[];
    for(const hero of HEROES){
      const [source,idle]=await Promise.all([loader.loadAsync(hero.model),loader.loadAsync(hero.idle)]);
      const root=new THREE.Group(),model=source.scene;root.add(model);scene.add(root);
      const mixer=new THREE.AnimationMixer(model);
      const clip=idle.animations[0].clone();
      for(const track of clip.tracks)if(/(Hips|Root)\.position$/.test(track.name))for(let i=0;i<track.values.length;i+=3){track.values[i]=0;track.values[i+2]=0;}
      mixer.clipAction(clip).play();mixer.update(.4);model.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(model,true),size=bounds.getSize(new THREE.Vector3());
      const scale=2.95/size.y;model.scale.setScalar(scale);
      model.position.set(-(bounds.min.x+bounds.max.x)*.5*scale,-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)*.5*scale);
      root.rotation.y=-.18;renderer.render(scene,camera);
      result.push({id:hero.id,data:renderer.domElement.toDataURL('image/webp',.92).split(',')[1]});
      scene.remove(root);mixer.stopAllAction();
      model.traverse(node=>{if(node.isMesh){node.geometry.dispose();for(const material of Array.isArray(node.material)?node.material:[node.material]){for(const value of Object.values(material))if(value?.isTexture)value.dispose();material.dispose();}}});
    }
    environment.dispose();room.dispose();pmrem.dispose();renderer.dispose();return result;
}
