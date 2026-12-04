import * as THREE from 'three';

// One fixed billboard batch, shared by all pigeons; no textures or meshes per kill.
export class NeonBloomBirdFeathers{
  constructor(parent){
    this.items=Array.from({length:64},()=>({life:0}));this.cursor=0;
    const plane=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=plane.index.clone();
    for(const key of ['position','uv'])g.setAttribute(key,plane.attributes[key].clone());plane.dispose();
    for(const [key,size] of [['center',3],['shape',3],['fade',1]])g.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(64*size),size).setUsage(THREE.DynamicDrawUsage));
    const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:`attribute vec3 center;attribute vec3 shape;attribute float fade;varying vec2 vUv;varying float vFade;
        void main(){vec4 p=modelViewMatrix*vec4(center,1.);float c=cos(shape.z),s=sin(shape.z);
          p.xy+=mat2(c,-s,s,c)*position.xy*shape.xy;vUv=uv;vFade=fade;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec2 vUv;varying float vFade;
        void main(){float y=vUv.y,x=abs(vUv.x-.5),width=.38*pow(max(0.,sin(y*3.14159)),.65);
          float edge=1.-smoothstep(width*.84,width,x);float shaft=1.-smoothstep(.008,.025,x);
          float barbs=.6+.4*pow(abs(sin(y*96.+x*36.)),.7);
          float a=max(edge*barbs,shaft)*smoothstep(0.,.06,y)*(1.-smoothstep(.92,1.,y))*vFade;
          if(a<.02)discard;vec3 color=mix(vec3(.22,.27,.3),vec3(.71,.76,.74),y*.6+shaft*.4);
          gl_FragColor=vec4(color,a);#include <colorspace_fragment>
        }`.replace(';#include',';\n#include')});
    this.mesh=new THREE.Mesh(g,material);this.mesh.name='Palomas / falling feathers';this.mesh.frustumCulled=false;
    parent.add(this.mesh);this.reset();
  }
  burst(point){
    for(let i=0;i<16;i++){
      const a=i*2.399,p=this.items[this.cursor];this.cursor=(this.cursor+1)%this.items.length;
      Object.assign(p,{x:point.x,y:point.y,z:point.z,vx:Math.cos(a)*(1+i%3*.4),vz:Math.sin(a)*(1+i%3*.4),
        vy:1+i%4*.45,life:2+i%4*.24,total:2+i%4*.24,size:.18+i%3*.055,angle:a,spin:(i%2?1:-1)*(1+i%3*.5)});
    }this.update(0);
  }
  update(dt){
    const a=this.mesh.geometry.attributes;let count=0;
    for(const p of this.items){p.life=Math.max(0,p.life-dt);if(!p.life)continue;
      p.vx*=Math.exp(-dt*.9);p.vz*=Math.exp(-dt*.9);p.vy=Math.max(-1.8,p.vy-dt*3.3);
      p.x+=p.vx*dt;p.y=Math.max(.07,p.y+p.vy*dt);p.z+=p.vz*dt;p.angle+=p.spin*dt;
      if(p.y<=.07)p.life=Math.min(p.life,.4);
      a.center.setXYZ(count,p.x,p.y,p.z);a.shape.setXYZ(count,p.size*.45,p.size,p.angle);
      a.fade.setX(count,Math.min(1,p.life/.6));count++;
    }
    this.mesh.geometry.instanceCount=count;this.mesh.visible=count>0;
    for(const attr of Object.values(a))if(attr.isInstancedBufferAttribute)attr.needsUpdate=true;
  }
  reset(){for(const p of this.items)p.life=0;this.cursor=0;this.update(0);}
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
