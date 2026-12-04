import * as THREE from 'three';

const plasmaNoise = `
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float field(vec3 p){return .58*noise(p)+.28*noise(p*2.06)+.14*noise(p*4.13);}`;

// Shared resources for the idle core, charge animation and every projectile.
// Eight small draw calls per orb, no real-time lights or downloaded textures.
export class KartOrbVisual {
  constructor(parent) {
    this.time = { value: 0 }; this.resources = [];
    this.look = new THREE.Vector3(); this.offset = new THREE.Vector3();
    const keep = resource => { this.resources.push(resource); return resource; };
    this.sphere = keep(new THREE.SphereGeometry(1, 32, 20));
    this.ring = keep(new THREE.TorusGeometry(1.16, .018, 5, 64, Math.PI * 1.55));
    this.core = keep(new THREE.ShaderMaterial({ uniforms: { time: this.time }, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: `varying vec3 p;varying vec3 n;varying vec3 eye;
        void main(){p=position;n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);eye=-v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float time;varying vec3 p;varying vec3 n;varying vec3 eye;${plasmaNoise}
        void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(eye))),2.6);
          vec3 flow=p*3.3+vec3(time*.31,-time*.5,time*.2);
          float a=field(flow+field(flow*1.4)*2.3);
          float filaments=pow(1.-smoothstep(.015,.105,abs(a-.49)),2.);
          float band=.5+.5*sin(p.y*6.+p.x*3.-time*1.5);
          vec3 color=mix(vec3(.12,.12,.52),vec3(.06,.55,.75),band);
          color+=rim*vec3(.22,.8,1.)+filaments*vec3(.34,.95,1.25);
          float alpha=.12+rim*.66+filaments*.6;
          gl_FragColor=vec4(color,clamp(alpha,0.,.93));
          #include <colorspace_fragment>
        }`,
    }));
    this.heart = keep(new THREE.MeshBasicMaterial({color:0xdfffff,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
    this.arcMaterial = keep(new THREE.ShaderMaterial({ uniforms:{time:this.time}, transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float time;varying vec2 vUv;void main(){float sweep=pow(.5+.5*cos(vUv.x*6.283-time*3.),12.);float nodes=pow(.5+.5*cos(vUv.x*150.),14.);
        vec3 c=mix(vec3(.32,.17,.85),vec3(.16,.9,1.),vUv.x)+sweep*.8+nodes*.2;
        gl_FragColor=vec4(c,.45+sweep*.5+nodes*.2);
#include <colorspace_fragment>}`,
    }));
    const vertices=[];
    for(let arc=0;arc<5;arc++) for(let i=0;i<22;i++) {
      for(const step of [i,i+1]) {
        const t=step/22,angle=arc*1.256+t*1.6,r=.35+t*.75;
        vertices.push(Math.cos(angle)*r,Math.sin(t*11+arc)*.17+(t-.5)*.9,Math.sin(angle)*r);
      }
    }
    this.bolts=keep(new THREE.BufferGeometry());this.bolts.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    this.boltMaterial=keep(new THREE.ShaderMaterial({uniforms:{time:this.time},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
      vertexShader:`uniform float time;varying float power;void main(){vec3 p=position;float r=length(p);p+=sin(p.zxy*39.+time*12.)*.023;power=.25+.75*pow(.5+.5*sin(r*21.-time*8.),3.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying float power;void main(){gl_FragColor=vec4(.6,.87,1.,power);}`,
    }));
    const points=[];for(let i=0;i<28;i++){const a=i*2.399,r=1.22+(i%4)*.06;points.push(Math.cos(a)*r,Math.sin(i*1.7)*.9,Math.sin(a)*r);}
    this.motes=keep(new THREE.BufferGeometry());this.motes.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    this.moteMaterial=keep(new THREE.ShaderMaterial({uniforms:{time:this.time},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
      vertexShader:`uniform float time;varying float fade;void main(){vec3 p=position;p.y+=sin(time*1.6+p.x*4.)*.1;fade=.3+.7*pow(.5+.5*sin(time*3.+p.z*7.),2.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(36.*length(modelMatrix[0].xyz)/max(.1,-v.z),1.,5.);}`,
      fragmentShader:`varying float fade;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.46,.85,1.,pow(max(0.,1.-r),1.5)*fade);}`,
    }));
    this.haloGeometry=keep(new THREE.PlaneGeometry(3.6,3.6));
    this.haloMaterial=keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;vec4 v=modelViewMatrix*vec4(0,0,0,1);v.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*v;}`,
      fragmentShader:`varying vec2 vUv;void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float glow=pow(max(0.,1.-r),3.);float flare=exp(-abs(p.y)*80.)*pow(max(0.,1.-abs(p.x)),3.);gl_FragColor=vec4(.12,.45,1.,glow*.24+flare*.23);}`,
    }));
    this.charge=this.create();this.charge.name='Orb / charged plasma core';this.charge.visible=false;parent.add(this.charge);
  }
  create() {
    const group=new THREE.Group();group.name='NeonBoy / plasma orb';
    const shell=new THREE.Mesh(this.sphere,this.core);
    const heart=new THREE.Mesh(this.sphere,this.heart);heart.scale.setScalar(.19);
    const arcs=[];
    for(let i=0;i<3;i++){const arc=new THREE.Mesh(this.ring,this.arcMaterial);arc.rotation.set(.6+i*1.1,i*.9,i*1.7);arc.scale.setScalar(1+i*.065);arcs.push(arc);group.add(arc);}
    const bolts=new THREE.LineSegments(this.bolts,this.boltMaterial);
    const motes=new THREE.Points(this.motes,this.moteMaterial);
    const halo=new THREE.Mesh(this.haloGeometry,this.haloMaterial);halo.frustumCulled=false;
    group.add(shell,heart,bolts,motes,halo);group.userData.orb={arcs,bolts,motes,heart};return group;
  }
  animate(mesh,dt) {
    const {arcs,bolts,motes,heart}=mesh.userData.orb;
    arcs.forEach((arc,i)=>{arc.rotation.z+=dt*(i%2?-1.3:1.6);arc.rotation.y+=dt*(.35+i*.2);});
    bolts.rotation.y+=dt*.7;motes.rotation.y-=dt*.22;
    heart.scale.setScalar(.19+Math.sin(this.time.value*6)*.022);
  }
  update(dt,position,heading,unlocked,state,cockpit) {
    this.time.value+=dt;this.charge.visible=unlocked&&state.remaining<=0;
    if(!this.charge.visible)return;
    const fill=state.charge,ahead=cockpit?3:1.65;
    this.charge.position.set(position.x-Math.sin(heading)*ahead,position.y+1.2,position.z-Math.cos(heading)*ahead);
    this.charge.scale.setScalar((fill>0?.27+fill*.55:.24)*(1+Math.sin(this.time.value*3)*.025));
    this.animate(this.charge,dt*(1+fill*1.6));
  }
  frameCharge(camera, firstPerson, fill, onFoot = false) {
    if (!firstPerson || !this.charge.visible) return;
    camera.getWorldDirection(this.look);
    this.charge.position.copy(camera.position).addScaledVector(this.look, 4.3);
    this.offset.set(onFoot ? -.75 : 0, -.55, 0).applyQuaternion(camera.quaternion);
    this.charge.position.add(this.offset);
    this.charge.scale.setScalar((.2 + fill * .4) * (1 + Math.sin(this.time.value * 3) * .025));
  }
  reset(){this.charge.visible=false;this.time.value=0;}
  dispose(){this.charge.removeFromParent();this.resources.forEach(resource=>resource.dispose());}
}
