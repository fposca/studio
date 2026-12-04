import * as THREE from 'three';

const noise=`float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.57+noise(p*2.03)*.28+noise(p*4.07)*.15;}`;
class BlastPlumes {
  constructor(root,keep,count,fire=false,groundHeight=()=>.012){
    this.items=Array.from({length:count},()=>({life:0}));this.cursor=0;this.fire=fire;this.groundHeight=groundHeight;
    const base=new THREE.PlaneGeometry(2,2),g=keep(new THREE.InstancedBufferGeometry());
    g.index=base.index.clone();g.setAttribute('position',base.attributes.position.clone());g.setAttribute('uv',base.attributes.uv.clone());base.dispose();
    for(const[name,size]of[['center',3],['extent',1],['turn',1],['progress',1],['seed',1],['dust',1],['floorLevel',1]])g.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(count*size),size).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount=count;this.geometry=g;
    const material=keep(new THREE.ShaderMaterial({uniforms:{fire:{value:fire?1:0}},transparent:true,depthWrite:false,blending:THREE.NormalBlending,toneMapped:false,
      vertexShader:`attribute vec3 center;attribute float extent;attribute float turn;attribute float progress;attribute float seed;attribute float dust;attribute float floorLevel;
        varying vec2 vUv;varying float vAge;varying float vSeed;varying float vDust;varying float vAboveFloor;
        void main(){vUv=uv;vAge=progress;vSeed=seed;vDust=dust;vec2 p=position.xy;float c=cos(turn),s=sin(turn);p=mat2(c,-s,s,c)*p;
          vec4 view=modelViewMatrix*vec4(center,1.);view.xy+=p*extent;vAboveFloor=center.y-floorLevel+(viewMatrix[1][0]*p.x+viewMatrix[1][1]*p.y)*extent;gl_Position=projectionMatrix*view;}`,
      fragmentShader:`uniform float fire;varying vec2 vUv;varying float vAge;varying float vSeed;varying float vDust;varying float vAboveFloor;${noise}
        void main(){vec2 p=vUv*2.-1.;float n=fbm(p*3.1+vec2(vSeed,vAge*1.4));float shape=length(p)+(n-.5)*.37;
          float edge=1.-smoothstep(.54,1.,shape);float fade=pow(max(0.,1.-vAge),fire>.5?.75:1.15);
          vec3 color;float alpha;
          if(fire>.5){float hot=clamp((1.-length(p))*.55+n*.7-vAge*.32,0.,1.);
            color=mix(vec3(.78,.12,.025),vec3(1.,.65,.16),smoothstep(.15,.65,hot));
            color=mix(color,vec3(1.5,1.3,.88),smoothstep(.62,.96,hot));alpha=edge*fade*(.55+n*.5);
          }else{vec3 shade=mix(vec3(.115,.12,.125),vec3(.34,.32,.28),n*.75+(1.-vUv.y)*.25);
            color=mix(shade,vec3(.42,.38,.3)*( .7+n*.5),vDust);
            color+=vec3(.38,.12,.015)*exp(-vAge*12.)*(1.-vDust);
            alpha=edge*fade*mix(smoothstep(.06,.2,vAge),smoothstep(.015,.09,vAge),vDust)*mix(.57,.33,vDust);}
          alpha*=smoothstep(0.,.24,vAboveFloor);if(alpha<.003)discard;gl_FragColor=vec4(color,alpha);
        }`,
    }));
    this.mesh=new THREE.Mesh(g,material);this.mesh.frustumCulled=false;this.mesh.name=fire?'Grenade / turbulent fireball':'Grenade / rolling smoke and dust';root.add(this.mesh);
  }
  add(x,y,z,vx,vy,vz,life,size,dust=0){
    Object.assign(this.items[this.cursor],{x,y,z,vx,vy,vz,life,total:life,size,dust,seed:Math.random()*47,turn:Math.random()*6.28});this.cursor=(this.cursor+1)%this.items.length;
  }
  update(dt){
    const a=this.geometry.attributes;let alive=0;
    for(let i=0;i<this.items.length;i++){
      const p=this.items[i];p.life=Math.max(0,p.life-dt);
      if(!p.life){a.extent.array[i]=0;a.progress.array[i]=1;continue;}
      alive++;const age=1-p.life/p.total,drag=Math.exp(-dt*(p.dust?2.4:1.1));
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=drag;p.vz*=drag;
      p.vy+=dt*(this.fire?.12:p.dust?-.12:.24);
      a.center.setXYZ(i,p.x,p.y,p.z);a.extent.array[i]=p.size*(this.fire?.5+age*.85:.48+age*1.25);
      a.turn.array[i]=p.turn+age*.3;a.progress.array[i]=age;a.seed.array[i]=p.seed;a.dust.array[i]=p.dust;a.floorLevel.array[i]=this.groundHeight(p.x,p.z);
    }
    for(const attribute of Object.values(a))if(attribute.isInstancedBufferAttribute)attribute.needsUpdate=true;
    this.mesh.visible=alive>0;
  }
  reset(){for(const p of this.items)p.life=0;this.update(0);}
}

// Fixed buffers and short, shadow-free lights support simultaneous chain blasts.
export class NeonBloomGrenadeBlast {
  constructor(scene,groundHeight=()=>.012){
    this.resources=new Set();const keep=r=>(this.resources.add(r),r);this.groundHeight=groundHeight;
    this.root=new THREE.Group();this.root.name='N-G4 / grenade detonations';scene.add(this.root);
    this.fire=new BlastPlumes(this.root,keep,144,true,groundHeight);this.smoke=new BlastPlumes(this.root,keep,256,false,groundHeight);
    this.bits=Array.from({length:128},()=>({life:0}));this.bitCursor=0;this.dummy=new THREE.Object3D();
    this.fragments=new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1,0)),keep(new THREE.MeshStandardMaterial({color:0x4b5147,metalness:.72,roughness:.66})),128);
    this.fragments.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.fragments.frustumCulled=false;this.fragments.name='N-G4 / thrown metal fragments';this.root.add(this.fragments);
    const plane=keep(new THREE.PlaneGeometry(2,2));
    const decal=(wave)=>keep(new THREE.ShaderMaterial({uniforms:{fade:{value:0},age:{value:0}},transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float fade;uniform float age;varying vec2 vUv;${noise}void main(){vec2 p=vUv*2.-1.;float n=fbm(p*9.);float r=length(p)+(n-.5)*.09;
        float a=${wave?'smoothstep(.61,.79,r)*(1.-smoothstep(.8,1.,r))*(.2+n*.8)':'(1.-smoothstep(.25,.97,r))*(.4+n*.6)'};
        gl_FragColor=vec4(${wave?'vec3(.44,.39,.3)':'vec3(.055,.045,.033)'},a*fade);}`,
    }));
    this.blasts=Array.from({length:6},()=>{const wave=new THREE.Mesh(plane,decal(true)),mark=new THREE.Mesh(plane,decal(false));
      for(const mesh of[wave,mark]){mesh.rotation.x=-Math.PI/2;mesh.visible=false;this.root.add(mesh);}return{life:0,wave,mark};});this.cursor=0;
    this.lights=Array.from({length:2},()=>{const light=new THREE.PointLight(0xffa14e,0,10,2);this.root.add(light);return{light,life:0};});this.lightCursor=0;this.reset();
  }
  explode(x,y,z,radius=5.2){
    const ground=this.groundHeight(x,z),height=Math.max(ground+.18,y);
    this.fire.add(x,height+.25,z,0,.3,0,.24,1.9);
    for(let i=0;i<14;i++){
      const a=i*2.399,r=.25+(i%4)*.17,speed=1.3+(i%3)*.7;
      this.fire.add(x+Math.cos(a)*r,height+.18+(i%3)*.22,z+Math.sin(a)*r,Math.cos(a)*speed,.45+(i%4)*.2,Math.sin(a)*speed,.32+(i%4)*.07,.6+(i%4)*.15);
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;this.fire.add(x,height,z,Math.cos(a)*12,1.5+i%3,Math.sin(a)*12,.22,.07);
    }
    for(let i=0;i<18;i++){
      const a=i*2.399,r=.3+(i%4)*.25;
      this.smoke.add(x+Math.cos(a)*r,height+(i%3)*.23,z+Math.sin(a)*r,Math.cos(a)*.8,.65+(i%4)*.18,Math.sin(a)*.8,1.8+(i%4)*.22,.7+(i%4)*.2);
    }
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,speed=2.8+i%3;
      this.smoke.add(x+Math.cos(a)*.4,ground+.12,z+Math.sin(a)*.4,Math.cos(a)*speed,.12,Math.sin(a)*speed,1.2+(i%3)*.15,.6,1);
      Object.assign(this.bits[this.bitCursor],{x,y:height,z,vx:Math.cos(a)*(4+i%4),vy:1.8+(i%5)*.65,vz:Math.sin(a)*(4+i%4),life:1.65,total:1.65,size:.025+(i%4)*.013,rx:a,ry:a*.7,ground,bounced:false});
      this.bitCursor=(this.bitCursor+1)%this.bits.length;
    }
    const blast=this.blasts[this.cursor];this.cursor=(this.cursor+1)%this.blasts.length;
    blast.life=3.5;blast.radius=radius;blast.wave.position.set(x,ground+.009,z);blast.mark.position.set(x,ground+.003,z);blast.mark.scale.setScalar(1.2);blast.mark.rotation.z=Math.random()*6.28;
    const flash=this.lights[this.lightCursor];this.lightCursor=(this.lightCursor+1)%this.lights.length;
    flash.life=.22;flash.light.position.set(x,height+.4,z);flash.light.intensity=65;
    this.update(0);
  }
  update(dt){
    this.fire.update(dt);this.smoke.update(dt);let count=0;
    for(const p of this.bits){
      p.life=Math.max(0,p.life-dt);if(!p.life)continue;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=12*dt;p.ground=this.groundHeight(p.x,p.z);
      if(p.y<p.ground+p.size){p.y=p.ground+p.size;p.vy=p.bounced?0:Math.abs(p.vy)*.22;p.vx*=.55;p.vz*=.55;p.bounced=true;}
      p.rx+=dt*9;p.ry+=dt*7;this.dummy.position.set(p.x,p.y,p.z);this.dummy.rotation.set(p.rx,p.ry,p.rx*.3);
      const scale=p.size*Math.min(1,p.life/.25);this.dummy.scale.set(scale,scale*.5,scale*1.7);this.dummy.updateMatrix();this.fragments.setMatrixAt(count++,this.dummy.matrix);
    }
    this.fragments.count=count;this.fragments.visible=count>0;if(count)this.fragments.instanceMatrix.needsUpdate=true;
    for(const blast of this.blasts){
      blast.life=Math.max(0,blast.life-dt);const age=3.5-blast.life;
      blast.wave.visible=blast.life>0&&age<.65;blast.mark.visible=blast.life>0;
      blast.wave.scale.setScalar(.3+Math.min(1,age/.5)*blast.radius);blast.wave.material.uniforms.fade.value=Math.max(0,1-age/.65)*.5;
      blast.mark.material.uniforms.fade.value=Math.min(1,age/.15)*Math.min(1,blast.life/.9)*.4;
    }
    for(const flash of this.lights){flash.life=Math.max(0,flash.life-dt);flash.light.intensity=65*(flash.life/.22)**2;}
  }
  reset(){this.fire.reset();this.smoke.reset();for(const p of this.bits)p.life=0;for(const b of this.blasts)b.life=0;for(const f of this.lights)f.life=0;this.update(0);}
  dispose(){this.reset();this.root.removeFromParent();for(const f of this.lights)f.light.dispose();for(const r of this.resources)r.dispose();this.resources.clear();}
}

const noiseBuffers=new WeakMap();
export function playGrenadeExplosion(audio){
  if(!audio)return;const now=audio.currentTime;
  let buffer=noiseBuffers.get(audio);if(!buffer){buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.85),audio.sampleRate);const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;noiseBuffers.set(audio,buffer);}
  const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();noise.buffer=buffer;
  filter.type='lowpass';filter.frequency.setValueAtTime(3100,now);filter.frequency.exponentialRampToValueAtTime(180,now+.75);
  gain.gain.setValueAtTime(.22,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.82);
  noise.connect(filter).connect(gain).connect(audio.bloomOutput||audio.destination);noise.onended=()=>{noise.disconnect();filter.disconnect();gain.disconnect();};noise.start(now);
  const bass=audio.createOscillator(),thump=audio.createGain();bass.frequency.setValueAtTime(94,now);bass.frequency.exponentialRampToValueAtTime(29,now+.4);
  thump.gain.setValueAtTime(.0001,now);thump.gain.exponentialRampToValueAtTime(.17,now+.012);thump.gain.exponentialRampToValueAtTime(.0001,now+.48);
  bass.connect(thump).connect(audio.bloomOutput||audio.destination);bass.onended=()=>{bass.disconnect();thump.disconnect();};bass.start(now);bass.stop(now+.5);
}
