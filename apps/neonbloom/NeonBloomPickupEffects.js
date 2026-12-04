import * as THREE from 'three';

const SPARKS=256,MARKS=128;
const PALETTES={coin:[1,.72,.2],ammo:[.32,.83,1],health:[.28,1,.56]};
function batch(count,attributes,vertexShader,fragmentShader){
  const plane=new THREE.PlaneGeometry(1,1),geometry=new THREE.InstancedBufferGeometry();
  geometry.index=plane.index.clone();geometry.setAttribute('position',plane.attributes.position.clone());geometry.setAttribute('uv',plane.attributes.uv.clone());plane.dispose();
  for(const [name,size] of Object.entries(attributes))geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(count*size),size).setUsage(THREE.DynamicDrawUsage));
  geometry.instanceCount=count;
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false});
  const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;return mesh;
}

// Two shared batches for all pickups; collecting a row never allocates GPU resources.
export class NeonBloomPickupEffects {
  constructor(scene){
    this.particles=Array.from({length:SPARKS},()=>({life:0}));this.marks=Array.from({length:MARKS},()=>({life:0}));
    this.cursor=0;this.markCursor=0;this.serial=0;
    this.trails=batch(SPARKS,{head:3,tail:3,width:1,fade:1,tint:3},`
      attribute vec3 head,tail,tint;attribute float width,fade;
      varying vec2 vUv;varying vec3 vTint;varying float vFade;
      void main(){
        vec4 h=modelViewMatrix*vec4(head,1.),t=modelViewMatrix*vec4(tail,1.);
        vec2 axis=h.xy-t.xy;float lengthSq=dot(axis,axis);
        vec2 across=lengthSq>.000001?vec2(-axis.y,axis.x)*inversesqrt(lengthSq):vec2(1.,0.);
        vec4 p=mix(t,h,uv.x);p.xy+=across*position.y*width;
        vUv=uv;vTint=tint;vFade=h.z<-.08&&t.z<-.08?fade:0.;gl_Position=projectionMatrix*p;
      }`, `
      varying vec2 vUv;varying vec3 vTint;varying float vFade;
      void main(){
        float taper=.15+.85*sin(vUv.x*3.14159265),edge=abs(vUv.y*2.-1.)/taper;
        float core=1.-smoothstep(.09,.3,edge),halo=pow(max(0.,1.-edge),1.6);
        float a=halo*smoothstep(0.,.12,vUv.x)*(1.-smoothstep(.88,1.,vUv.x))*vFade;
        if(a<.006)discard;gl_FragColor=vec4(mix(vTint,vec3(1.,.99,.9),core*.8),a);
      }`);
    this.trails.name='Pickups / fine colored spark trails';
    this.symbols=batch(MARKS,{center:3,extent:1,fade:1,turn:1,shape:1,tint:3},`
      attribute vec3 center,tint;attribute float extent,fade,turn,shape;
      varying vec2 vUv;varying vec3 vTint;varying float vFade,vShape;
      void main(){
        vec4 p=modelViewMatrix*vec4(center,1.);float c=cos(turn),s=sin(turn);
        p.xy+=mat2(c,-s,s,c)*position.xy*extent;
        vUv=uv;vTint=tint;vShape=shape;vFade=p.z<-.08?fade:0.;gl_Position=projectionMatrix*p;
      }`, `
      varying vec2 vUv;varying vec3 vTint;varying float vFade,vShape;
      void main(){
        vec2 p=vUv*2.-1.,q=abs(p);float r=length(p),a=0.,core=0.;
        if(vShape<.5){
          core=exp(-r*r*95.);
          float rays=exp(-q.x*34.)*pow(max(0.,1.-q.y),1.4)+exp(-q.y*34.)*pow(max(0.,1.-q.x),1.4);
          a=core+rays*.85+exp(-r*r*13.)*.1;
        }else if(vShape<1.5){
          float d=min(max(q.x-.13,q.y-.51),max(q.x-.51,q.y-.13)),aa=max(fwidth(d),.008);
          core=1.-smoothstep(-aa,aa,d);a=core*.75+exp(-max(d,0.)*25.)*.15;
        }else if(vShape<2.5){
          float body=max(q.x-.18,abs(p.y+.12)-.38),nose=max(q.x-(.23-p.y*.35),abs(p.y-.37)-.23);
          float base=max(q.x-.23,abs(p.y+.57)-.055),d=min(min(body,nose),base),aa=max(fwidth(d),.008);
          core=1.-smoothstep(-aa,aa,d);a=core*.8+exp(-max(d,0.)*30.)*.09;
        }else{
          float d=abs(r-.73),aa=max(fwidth(r),.008);
          a=(1.-smoothstep(.012,.012+aa*1.5,d))*.65+exp(-d*28.)*.12;
        }
        a*=vFade;if(a<.006)discard;gl_FragColor=vec4(mix(vTint,vec3(1.),core*.45),a);
      }`);
    this.symbols.name='Pickups / glints, cartridges, healing crosses and light pulses';
    scene.add(this.trails,this.symbols);this.reset();
  }
  mark(data){Object.assign(this.marks[this.markCursor],data);this.markCursor=(this.markCursor+1)%MARKS;}
  collect(point,kind='coin',compact=false){
    if(!PALETTES[kind])kind='ammo';
    const tint=PALETTES[kind],scale=compact?.62:1,seed=++this.serial*.79;
    const y=point.y??.7,count=kind==='health'?12:kind==='ammo'?22:18;
    for(let i=0;i<count;i++){
      const angle=i*2.399+seed,speed=(1.8+i%5*.29)*scale*(kind==='health'?.6:1),life=.38+i%6*.055;
      const radius=(.25+i%3*.045)*scale;
      Object.assign(this.particles[this.cursor],{x:point.x+Math.cos(angle)*radius,y:y+(i%3)*.055,z:point.z+Math.sin(angle)*radius,
        vx:Math.cos(angle)*speed,vz:Math.sin(angle)*speed,vy:(kind==='health'?1.05:1.2+i%4*.26)*scale,
        gravity:kind==='health'?-.3:3.2,life,total:life,width:(.031+i%3*.011)*scale,tint,kind});
      this.cursor=(this.cursor+1)%SPARKS;
    }
    const countMarks=kind==='ammo'?4:6;
    for(let i=0;i<countMarks;i++){
      const angle=i*2.399+seed,radial=(kind==='health'?.38:.6)*scale,life=.5+i%4*.095;
      this.mark({x:point.x+Math.cos(angle)*.44*scale,y:y+(i%2)*.1,z:point.z+Math.sin(angle)*.44*scale,
        vx:Math.cos(angle)*radial,vz:Math.sin(angle)*radial,vy:(.75+i%3*.19)*scale,
        life,total:life,size:(kind==='health'?.32:kind==='ammo'?.26:.23)*scale,
        turn:kind==='health'?0:angle*.35,spin:kind==='health'?0:.4,shape:kind==='health'?1:kind==='ammo'?2:0,tint,kind});
    }
    this.mark({x:point.x,y,z:point.z,vx:0,vy:0,vz:0,life:.38,total:.38,size:1.5*scale,turn:0,spin:0,shape:3,tint,kind});
    this.mark({x:point.x,y,z:point.z,vx:0,vy:.08,vz:0,life:.21,total:.21,size:.48*scale,turn:.3,spin:0,shape:0,tint,kind});
    this.update(0);
  }
  update(dt){
    const a=this.trails.geometry.attributes,b=this.symbols.geometry.attributes;let active=0,marks=0;
    for(let i=0;i<SPARKS;i++){
      const p=this.particles[i];a.fade.array[i]=0;if(p.life<=0)continue;
      p.life=Math.max(0,p.life-dt);if(!p.life)continue;
      const drag=Math.exp(-dt*2.5);p.vx*=drag;p.vz*=drag;p.vy-=dt*p.gravity;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      const remaining=p.life/p.total,trail=.032+remaining*.045;
      a.head.setXYZ(i,p.x,p.y,p.z);a.tail.setXYZ(i,p.x-p.vx*trail,p.y-p.vy*trail,p.z-p.vz*trail);
      a.width.array[i]=p.width*(.55+remaining*.45);a.fade.array[i]=Math.min(1,p.life/.2);
      a.tint.setXYZ(i,...p.tint);active++;
    }
    for(let i=0;i<MARKS;i++){
      const p=this.marks[i];b.fade.array[i]=0;if(p.life<=0)continue;
      p.life=Math.max(0,p.life-dt);if(!p.life)continue;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.turn+=dt*p.spin;
      const age=1-p.life/p.total;
      b.center.setXYZ(i,p.x,p.y,p.z);b.extent.array[i]=p.size*(p.shape===3?.25+age*1.3:.75+Math.sin(age*Math.PI)*.25);
      b.fade.array[i]=(1-age)**1.25*(p.shape===3?.38:1);b.turn.array[i]=p.turn;b.shape.array[i]=p.shape;b.tint.setXYZ(i,...p.tint);marks++;
    }
    if(active||this.trails.visible)for(const attr of Object.values(a))if(attr.isInstancedBufferAttribute)attr.needsUpdate=true;
    if(marks||this.symbols.visible)for(const attr of Object.values(b))if(attr.isInstancedBufferAttribute)attr.needsUpdate=true;
    this.trails.visible=active>0;this.symbols.visible=marks>0;
  }
  reset(){for(const p of this.particles)p.life=0;for(const p of this.marks)p.life=0;this.cursor=this.markCursor=0;this.update(0);}
  dispose(){this.reset();for(const mesh of [this.trails,this.symbols]){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();}}
}
