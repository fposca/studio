import * as THREE from 'three';

const noise=`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
float fbm(vec2 p){return .57*noise2(p)+.29*noise2(p*2.07)+.14*noise2(p*4.11);}`;
const random=n=>THREE.MathUtils.euclideanModulo(Math.sin(n*127.1+311.7)*43758.5453,1);

// All six fires share four animated draw batches. Motion lives in the shader:
// no particle allocation, per-frame buffer uploads, or extra shadow maps.
function layer(root,stations,count,kind,time){
  const plane=new THREE.PlaneGeometry(1,1),geometry=new THREE.InstancedBufferGeometry();
  geometry.index=plane.index.clone();
  for(const key of ['position','uv'])geometry.setAttribute(key,plane.attributes[key].clone());
  plane.dispose();
  const origins=[],parameters=[];
  stations.forEach((station,index)=>{
    for(let i=0;i<count;i++){
      const seed=index*13.3+i*1.71,angle=i/count*Math.PI*2;
      const spread=kind===0?(i?station.size*.19:0):kind===3?0:station.size*.22;
      origins.push(station.x+Math.cos(angle)*spread,0,station.z+Math.sin(angle)*spread);
      parameters.push(station.size,seed,random(seed+2),random(seed+11));
    }
  });
  geometry.setAttribute('origin',new THREE.InstancedBufferAttribute(new Float32Array(origins),3));
  geometry.setAttribute('params',new THREE.InstancedBufferAttribute(new Float32Array(parameters),4));
  geometry.instanceCount=stations.length*count;
  const material=new THREE.ShaderMaterial({
    uniforms:{time,kind:{value:kind}},transparent:true,depthWrite:false,toneMapped:false,
    blending:kind===2?THREE.AdditiveBlending:THREE.NormalBlending,
    vertexShader:`uniform float time;uniform float kind;attribute vec3 origin;attribute vec4 params;
      varying vec2 vUv;varying vec3 vData;
      void main(){
        vUv=uv;float size=params.x,seed=params.y;vec3 p=origin;vec2 extent;
        float age=fract(time*(.18+params.z*.13)+params.w);
        vData=vec3(seed,age,params.z);
        if(kind<.5){
          float h=size*(.59+params.z*.45)*(1.+sin(time*4.1+seed)*.08);
          p.y=.13+uv.y*h;
          p.x+=sin(time*1.8+seed+uv.y*3.)*.12*size*uv.y*uv.y;
          p.z+=sin(time*.9+seed)*.08*size*uv.y;
          extent=vec2(size*(.39+params.w*.2),0.);
        }else if(kind<1.5){
          p.y=size*(.52+age*2.35);p.x+=age*age*size*.85;
          p.z+=sin(age*4.+seed)*age*size*.22;
          extent=vec2(size*(.4+age*1.12));
        }else if(kind<2.5){
          age=fract(time*(.35+params.z*.3)+params.w);vData.y=age;
          p.y=.2+age*size*(1.1+params.z);p.x+=sin(age*7.+seed)*age*size*.25+age*age*.5;
          p.z+=cos(age*5.+seed)*age*size*.3;
          extent=vec2(size*(.006+params.w*.005),size*(.03+params.z*.04));
        }else{
          p+=vec3(position.x*size*1.65,.035,-position.y*size*1.65);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);return;
        }
        vec4 center=modelViewMatrix*vec4(p,1.);
        if(kind<.5)center.x+=position.x*extent.x;
        else{
          float angle=kind<1.5?seed+age*.7:sin(seed+time)*.22;
          vec2 q=position.xy*extent;
          center.xy+=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q;
        }
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`uniform float time;uniform float kind;varying vec2 vUv;varying vec3 vData;
      ${noise}
      void main(){
        vec2 q=vUv*2.-1.;float seed=vData.x,age=vData.y;float alpha;vec3 color;
        if(kind<.5){
          float h=vUv.y;
          float plume=fbm(vec2(q.x*2.8+seed,h*4.8-time*2.5));
          float detail=fbm(vec2(q.x*6.+seed,h*8.-time*4.2));
          float curl=(plume-.5)*.5*h+sin(h*8.-time*3.+seed)*.1*h;
          float width=(1.-pow(h,.85))*.88+.025;
          float body=1.-smoothstep(width*.12,width,abs(q.x+curl));
          float torn=smoothstep(.18+h*.2,.49+h*.12,plume+body*.28);
          alpha=body*torn*smoothstep(0.,.06,h)*(1.-smoothstep(.85,1.,h))*.88;
          float heat=clamp(body*(1.-h*.54)+detail*.28-.12,0.,1.);
          color=mix(vec3(.52,.028,.003),vec3(1.,.24,.008),smoothstep(.05,.46,heat));
          color=mix(color,vec3(1.,.68,.08),smoothstep(.43,.8,heat));
          color=mix(color,vec3(1.,.95,.62),smoothstep(.78,1.,heat));
        }else if(kind<1.5){
          float n=fbm(q*2.7+seed+vec2(time*.09,-time*.18));
          float edge=1.-smoothstep(.25+n*.25,.92,length(q));
          alpha=edge*(.3+n*.5)*smoothstep(0.,.17,age)*(1.-smoothstep(.5,1.,age))*.46;
          color=mix(vec3(.065,.071,.08),vec3(.23,.235,.24),n);
          color=mix(color,vec3(.36,.145,.04),(1.-smoothstep(.05,.4,age))*.6);
        }else if(kind<2.5){
          alpha=pow(max(0.,1.-abs(q.x)),1.6)*(1.-smoothstep(.3,1.,abs(q.y)));
          alpha*=smoothstep(0.,.06,age)*(1.-smoothstep(.45,1.,age));
          color=mix(vec3(1.,.16,.008),vec3(1.,.83,.35),1.-abs(q.x));
        }else{
          float n=fbm(q*7.+seed),r=length(q);
          alpha=(1.-smoothstep(.4+n*.15,.9,r))*.82;
          float coal=(1.-smoothstep(.08,.52,r))*smoothstep(.6,.85,n);
          float pulse=.6+.4*sin(time*3.+seed+n*14.);
          color=mix(vec3(.035,.029,.026),vec3(.78,.12,.007),coal*pulse);
        }
        if(alpha<.004)discard;gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;
  mesh.name=['City / turbulent flames','City / rising smoke','City / floating embers','City / charred ground'][kind];
  mesh.renderOrder=kind===3?0:kind===1?1:2;root.add(mesh);return mesh;
}

export class NeonBloomCityFire{
  constructor(parent,stations){
    this.root=new THREE.Group();this.root.name='9 de Julio / burning wreckage';parent.add(this.root);
    this.time={value:0};this.fires=stations.map((station,index)=>({station,index}));
    this.layers=[layer(this.root,stations,7,0,this.time),layer(this.root,stations,9,1,this.time),
      layer(this.root,stations,26,2,this.time),layer(this.root,stations,1,3,this.time)];
    this.debris=[];
    const transform=new THREE.Object3D(),color=new THREE.Color();
    for(let kind=0;kind<2;kind++){
      const count=kind?7:6;
      const geometry=kind?new THREE.DodecahedronGeometry(1,0):new THREE.BoxGeometry(1,1,1);
      const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:kind?.98:.76,metalness:kind?.03:.62});
      const mesh=new THREE.InstancedMesh(geometry,material,stations.length*count);this.root.add(mesh);
      mesh.name=kind?'City / scorched rubble':'City / torn steel fragments';mesh.receiveShadow=true;
      stations.forEach((station,index)=>{
        for(let i=0;i<count;i++){
          const n=index*51+i*7+kind*23,angle=random(n)*Math.PI*2,radius=station.size*(.14+random(n+1)*.27);
          transform.position.set(station.x+Math.cos(angle)*radius,kind?.11:.16,station.z+Math.sin(angle)*radius);
          transform.rotation.set(random(n+2)*.65,angle,(random(n+3)-.5)*.5);
          if(kind)transform.scale.set(.15+random(n+4)*.23,.1+random(n+6)*.19,.16+random(n+5)*.24);
          else transform.scale.set(.3+random(n+4)*.65,.035+random(n+6)*.08,.17+random(n+5)*.45);
          transform.updateMatrix();mesh.setMatrixAt(index*count+i,transform.matrix);
          color.setHSL(.075,kind?.12:.09,.075+random(n+8)*.08);mesh.setColorAt(index*count+i,color);
        }
      });
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;this.debris.push(mesh);
    }
    // Only two local lights are needed. Keep their visibility stable to avoid
    // recompiling every scene material as the player passes another fire.
    this.lights=Array.from({length:2},()=>{const light=new THREE.PointLight(0xff983e,0,13,2);this.root.add(light);return light;});
    this.reset();
  }
  update(time,player){
    this.time.value=time;let first=null,second=null,d1=Infinity,d2=Infinity;
    for(const fire of this.fires){const s=fire.station,d=(player.x-s.x)**2+(player.z-s.z)**2;
      if(d<d1){second=first;d2=d1;first=fire;d1=d;}else if(d<d2){second=fire;d2=d;}}
    this.lights.forEach((light,index)=>{
      const fire=index?second:first,dist=index?d2:d1;
      if(!fire||dist>38**2){light.intensity=0;return;}
      const {station:s,index:seed}=fire;light.position.set(s.x,s.size*.38,s.z);
      const fade=1-THREE.MathUtils.smoothstep(Math.sqrt(dist),24,38);
      light.intensity=fade*(23+Math.sin(time*11+seed)*3+Math.sin(time*19+seed)*2);
    });
  }
  reset(){this.time.value=0;for(const light of this.lights)light.intensity=0;}
  dispose(){this.root.removeFromParent();for(const mesh of [...this.layers,...this.debris]){mesh.geometry.dispose();mesh.material.dispose();}
    for(const light of this.lights)light.dispose();}
}
