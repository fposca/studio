import * as THREE from 'three';

// Rubber chips and a short dusty contact puff, used only by heavy wheel impacts.
export class NeonBloomWheelDebris{
  constructor(scene,groundHeight){
    this.groundHeight=groundHeight;this.bits=Array.from({length:48},()=>({life:0}));
    this.puffs=Array.from({length:24},()=>({life:0}));this.cursor=this.puffCursor=0;this.transform=new THREE.Object3D();
    this.chips=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
      new THREE.MeshStandardMaterial({color:0x343735,roughness:.9,metalness:.12}),48);
    this.chips.name='Wheel impact / rubber fragments';this.chips.frustumCulled=false;scene.add(this.chips);
    this.chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const plane=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=plane.index.clone();
    for(const key of ['position','uv'])g.setAttribute(key,plane.attributes[key].clone());plane.dispose();
    for(const [name,size] of [['center',3],['shape',3],['fade',1]])g.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(24*size),size).setUsage(THREE.DynamicDrawUsage));
    const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:`attribute vec3 center;attribute vec3 shape;attribute float fade;varying vec2 vUv;varying float vFade;varying float vSeed;
        void main(){vec4 p=modelViewMatrix*vec4(center,1.);float c=cos(shape.z),s=sin(shape.z);
          p.xy+=mat2(c,-s,s,c)*position.xy*shape.xy;vUv=uv;vFade=fade;vSeed=shape.z;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec2 vUv;varying float vFade;varying float vSeed;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
        void main(){vec2 p=vUv*2.-1.;float n=noise2(p*3.+vSeed)*.65+noise2(p*6.+vSeed)*.35;
          float a=(1.-smoothstep(.18+n*.35,.98,length(p)))*(.4+n*.6)*vFade;
          if(a<.004)discard;gl_FragColor=vec4(mix(vec3(.11,.12,.12),vec3(.48,.43,.35),n),a);
          #include <colorspace_fragment>
        }`});
    this.dust=new THREE.Mesh(g,material);this.dust.name='Wheel impact / billowing road dust';this.dust.frustumCulled=false;scene.add(this.dust);this.reset();
  }
  hit(point,normal,compact){
    const scale=compact?.48:1,heading=Math.atan2(normal.z,normal.x);
    for(let i=0;i<12;i++){
      const a=heading+(i-5.5)*.38,p=this.bits[this.cursor];this.cursor=(this.cursor+1)%this.bits.length;
      Object.assign(p,{x:point.x,y:point.y,z:point.z,vx:Math.cos(a)*(1.8+i%4*.55)*scale,
        vz:Math.sin(a)*(1.8+i%4*.55)*scale,vy:(1+i%5*.4)*scale,life:.65+i%4*.12,total:1,
        size:(.025+i%3*.018)*scale,angle:a,spin:4+i%4,bounces:0});
    }
    for(let i=0;i<6;i++){
      const a=heading+(i-2.5)*.7,p=this.puffs[this.puffCursor];this.puffCursor=(this.puffCursor+1)%this.puffs.length;
      Object.assign(p,{x:point.x,y:point.y-.08*scale,z:point.z,vx:Math.cos(a)*.8*scale,vz:Math.sin(a)*.8*scale,
        life:.48+i*.07,total:.48+i*.07,size:(.3+i*.045)*scale,angle:a});
    }this.update(0);
  }
  update(dt){
    let count=0,puffs=0;const matrix=this.transform,a=this.dust.geometry.attributes;
    for(const p of this.bits){p.life=Math.max(0,p.life-dt);if(!p.life)continue;
      p.vy-=dt*10;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;
      const ground=this.groundHeight(p.x,p.z)+.025;
      if(p.y<ground){p.y=ground;p.vy=Math.abs(p.vy)*.3;p.vx*=.6;p.vz*=.6;p.bounces++;if(p.bounces>2)p.life=Math.min(p.life,.12);}
      matrix.position.set(p.x,p.y,p.z);matrix.rotation.set(p.angle,p.angle*.7,p.angle*.4);
      matrix.scale.set(p.size,p.size*.6,p.size*1.4).multiplyScalar(Math.min(1,p.life/.16));matrix.updateMatrix();this.chips.setMatrixAt(count++,matrix.matrix);
    }
    for(const p of this.puffs){p.life=Math.max(0,p.life-dt);if(!p.life)continue;
      p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=dt*.18;const age=1-p.life/p.total;
      a.center.setXYZ(puffs,p.x,p.y,p.z);a.shape.setXYZ(puffs,p.size*(1+age*2),p.size*(.8+age*1.6),p.angle+age*.2);
      a.fade.setX(puffs,Math.min(1,age*16)*(1-age)*.44);puffs++;
    }
    this.chips.count=count;this.chips.visible=count>0;this.chips.instanceMatrix.needsUpdate=true;
    this.dust.geometry.instanceCount=puffs;this.dust.visible=puffs>0;
    for(const attr of Object.values(a))if(attr.isInstancedBufferAttribute)attr.needsUpdate=true;
  }
  reset(){for(const p of [...this.bits,...this.puffs])p.life=0;this.cursor=this.puffCursor=0;this.update(0);}
  dispose(){for(const mesh of [this.chips,this.dust]){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();}}
}
