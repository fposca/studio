import * as THREE from 'three';

const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
float fbm(vec2 p){return .57*noise2(p)+.29*noise2(p*2.07)+.14*noise2(p*4.11);}`;

// Three fixed buffers, no meshes, textures or materials allocated while firing.
class FlameLayer {
  constructor(root, capacity, kind, time) {
    this.kind=kind;this.cursor=0;this.side=new THREE.Vector3();
    this.items=Array.from({length:capacity},()=>({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),total:1,seed:0}));
    const plane=new THREE.PlaneGeometry(1,1);
    this.geometry=new THREE.InstancedBufferGeometry();this.geometry.index=plane.index.clone();
    for(const key of ['position','uv'])this.geometry.setAttribute(key,plane.attributes[key].clone());
    plane.dispose();
    for(const [key,size] of [['offset',3],['flow',3],['extent',2],['phase',3]])
      this.geometry.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(capacity*size),size).setUsage(THREE.DynamicDrawUsage));
    this.geometry.instanceCount=0;
    this.material=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,toneMapped:false,
      blending:kind===2?THREE.AdditiveBlending:THREE.NormalBlending,
      uniforms:{time,kind:{value:kind}},
      vertexShader:`attribute vec3 offset;attribute vec3 flow;attribute vec2 extent;attribute vec3 phase;
        varying vec2 vUv;varying vec3 vPhase;
        void main(){vUv=uv;vPhase=phase;vec4 center=modelViewMatrix*vec4(offset,1.);
          vec2 along=(modelViewMatrix*vec4(flow,0.)).xy;
          along=length(along)>.001?normalize(along):vec2(sin(phase.y),cos(phase.y));
          vec2 across=vec2(along.y,-along.x);
          center.xy+=across*position.x*extent.x+along*position.y*extent.y;
          gl_Position=projectionMatrix*center;}`,
      fragmentShader:`uniform float time;uniform float kind;varying vec2 vUv;varying vec3 vPhase;
        ${noise}
        void main(){vec2 q=vUv*2.-1.;float age=vPhase.x,seed=vPhase.y;
          float fade=(1.-smoothstep(.55,1.,age))*vPhase.z;vec3 color;float alpha;
          if(kind<.5){
            float n=fbm(vec2(q.x*3.7+seed,q.y*3.-time*5.4));
            float curl=sin(q.y*5.-time*12.+seed)*.12;
            vec2 warped=vec2(q.x+curl+(n-.5)*.38,q.y);
            float edge=1.-smoothstep(.28+n*.32,.88,length(warped*vec2(1.,.88)));
            float filament=fbm(vec2(q.x*6.+seed,q.y*2.4-time*7.));
            float heat=clamp(edge*.67+filament*.48-age*.27,0.,1.);
            color=mix(vec3(.98,.075,.008),vec3(1.,.43,.025),smoothstep(.14,.55,heat));
            color=mix(color,vec3(1.,.84,.31),smoothstep(.5,.87,heat));
            color=mix(color,vec3(1.,.96,.77),smoothstep(.83,1.,heat)*.65);
            color=mix(color,vec3(.13,.42,1.),(1.-smoothstep(.01,.14,age))*.78);
            alpha=edge*(.45+n*.55)*fade*smoothstep(0.,.035,age+.018);
          }else if(kind<1.5){
            float n=fbm(q*2.6+seed+vec2(time*.25,-time*.36));
            alpha=(1.-smoothstep(.22,.98,length(q)))*(.2+n*.4)*fade*smoothstep(0.,.16,age)*.38;
            color=mix(vec3(.075,.065,.06),vec3(.29,.27,.24),n);
          }else{
            alpha=pow(max(0.,1.-abs(q.x)),2.)*(1.-smoothstep(.35,1.,abs(q.y)))*fade;
            color=mix(vec3(1.,.23,.01),vec3(1.,.86,.35),1.-abs(q.x));
          }
          if(alpha<.006)discard;gl_FragColor=vec4(color,alpha);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh=new THREE.Mesh(this.geometry,this.material);this.mesh.frustumCulled=false;
    this.mesh.name=['PYRO / turbulent flame volume','PYRO / cooling smoke','PYRO / drifting embers'][kind];
    root.add(this.mesh);
  }
  emit(origin,direction,reach,seed,delay=0) {
    const p=this.items[this.cursor];this.cursor=(this.cursor+1)%this.items.length;
    const side=this.side.set(-direction.z,0,direction.x);
    const spread=(Math.random()-.5),speed=this.kind===0?11.5+Math.random()*2:this.kind===1?1.7:5+Math.random()*4;
    p.p.copy(origin);p.v.copy(direction).multiplyScalar(speed);p.seed=seed;
    if(this.kind===0){
      p.p.addScaledVector(side,spread*.045);
      p.v.addScaledVector(side,spread*3.1);p.v.y+=(Math.random()-.35)*1.5;
      p.life=p.total=Math.max(.08,reach/speed);
    }else if(this.kind===1){
      p.p.addScaledVector(direction,reach*(.65+Math.random()*.22));p.p.addScaledVector(side,spread*.8);
      p.v.addScaledVector(side,spread*.7);p.v.y=.8+Math.random()*.6;
      p.life=p.total=.7+Math.random()*.4;
    }else{
      p.p.addScaledVector(direction,Math.random()*Math.min(1.4,reach));p.v.addScaledVector(side,spread*2.1);
      p.v.y+=(Math.random()-.2)*2;p.life=p.total=Math.min(.45,reach/speed);
    }
    // Distribute births through this frame, keeping the jet attached at low FPS.
    p.life+=delay;p.p.addScaledVector(p.v,-delay);
  }
  update(dt) {
    const a=this.geometry.attributes;let count=0;
    for(const p of this.items){
      p.life=Math.max(0,p.life-dt);if(!p.life)continue;
      p.p.addScaledVector(p.v,dt);
      p.v.y+=dt*(this.kind===0?1.6:this.kind===1?.9:-2.6);
      const age=1-p.life/p.total;
      const width=this.kind===0?.11+Math.pow(age,.8)*.94:this.kind===1?.38+age*1.25:.014;
      const length=this.kind===0?.32+age*1.12:this.kind===1?width:.08+(1-age)*.14;
      a.offset.setXYZ(count,p.p.x,p.p.y,p.p.z);a.flow.setXYZ(count,p.v.x,p.v.y,p.v.z);
      a.extent.setXY(count,width,length);a.phase.setXYZ(count,age,p.seed,1);count++;
    }
    this.geometry.instanceCount=count;this.mesh.visible=count>0;
    for(const name of ['offset','flow','extent','phase'])a[name].needsUpdate=true;
  }
  reset(){for(const p of this.items)p.life=0;this.geometry.instanceCount=0;this.mesh.visible=false;this.cursor=0;}
  dispose(){this.geometry.dispose();this.material.dispose();}
}

export class NeonBloomFlameStream {
  constructor(scene){
    this.root=new THREE.Group();this.root.name='NeonBloom / continuous flamethrower';scene.add(this.root);
    this.time={value:0};this.hot=new FlameLayer(this.root,128,0,this.time);
    this.smoke=new FlameLayer(this.root,40,1,this.time);this.embers=new FlameLayer(this.root,64,2,this.time);
    this.light=new THREE.PointLight(0xff9d48,0,7,2);this.root.add(this.light);
    this.muzzle=new THREE.Vector3();this.previous=new THREE.Vector3();this.direction=new THREE.Vector3(0,0,-1);
    this.target=new THREE.Vector3();this.origin=new THREE.Vector3();this.remaining=0;this.accumulator=0;this.sequence=0;this.reach=5.2;
    this.fresh=true;this.reset();
  }
  pulse(range=5.2,target=null){this.remaining=.16;this.range=range;this.aimTarget=target?.clone()||null;}
  stop(){this.remaining=0;this.fresh=true;this.accumulator=0;}
  update(dt,weapon,hero,direction,emit=true){
    if(!dt)return;
    this.time.value+=dt;
    if(!emit)this.stop();
    if(this.remaining>0&&weapon&&hero){
      weapon.body.updateWorldMatrix(true,false);
      this.muzzle.fromArray(weapon.style.muzzle).applyMatrix4(weapon.body.matrixWorld);
      if(this.aimTarget)this.target.copy(this.aimTarget);
      else this.target.set(hero.x+direction.x*this.range,1.3,hero.z+direction.y*this.range);
      this.direction.copy(this.target).sub(this.muzzle);this.reach=Math.min(this.range,this.direction.length());this.direction.normalize();
      if(this.fresh||this.previous.distanceToSquared(this.muzzle)>9){this.previous.copy(this.muzzle);this.fresh=false;}
      const active=Math.min(dt,this.remaining);this.accumulator+=active;
      const count=Math.floor(this.accumulator*180);this.accumulator-=count/180;
      for(let i=0;i<count;i++){
        this.origin.copy(this.previous).lerp(this.muzzle,(i+1)/Math.max(1,count));
        const seed=(this.sequence++*.618034)%100,delay=active*(i+.5)/Math.max(1,count);
        this.hot.emit(this.origin,this.direction,this.reach,seed,delay);
        if(this.sequence%7===0)this.smoke.emit(this.origin,this.direction,this.reach,seed+23,delay);
        if(this.sequence%3===0)this.embers.emit(this.origin,this.direction,this.reach,seed+47,delay);
      }
      this.previous.copy(this.muzzle);this.remaining=Math.max(0,this.remaining-dt);
      this.light.position.copy(this.muzzle).addScaledVector(this.direction,.45);
    }else{this.fresh=true;this.accumulator=0;}
    for(const layer of [this.hot,this.smoke,this.embers])layer.update(dt);
    const glow=this.remaining>0?13+Math.sin(this.time.value*39)*1.5:0;
    this.light.intensity=THREE.MathUtils.damp(this.light.intensity,glow,18,dt);
    if(this.light.intensity<.01)this.light.intensity=0;
  }
  reset(){this.aimTarget=null;this.remaining=0;this.accumulator=0;this.sequence=0;this.fresh=true;this.time.value=0;
    for(const layer of [this.hot,this.smoke,this.embers])layer.reset();this.light.intensity=0;}
  dispose(){this.reset();this.root.removeFromParent();for(const layer of [this.hot,this.smoke,this.embers])layer.dispose();this.light.dispose();}
}
