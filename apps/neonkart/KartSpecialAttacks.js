import * as THREE from 'three';
import { bombFlight } from './kartCrowdRules.js';
import { segmentSphereHit } from './kartItemRules.js';
import { groundHazardHit } from './infernalHazardRules.js';
import { nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { SPECIAL_ENEMIES, LAVA_SPELL_RADIUS, lavaSpellPose } from './kartSpecialEnemies.js';

export class KartSpecialAttacks {
  constructor(scene, effects, { onHit, onRival, onSound }) {
    this.effects = effects; this.onHit = onHit; this.onRival = onRival; this.onSound = onSound;
    this.root = new THREE.Group(); this.root.name = 'Ataques / demonios y reptiles'; scene.add(this.root);
    this.lava = new Map(); this.charges = new Map(); this.shots = []; this.puddles = []; this.time = { value: 0 };
    this.geometries = []; this.materials = [];
    const geo = g => { this.geometries.push(g); return g; };
    const mat = m => { this.materials.push(m); return m; };
    this.disk = geo(new THREE.CircleGeometry(1, 48));
    this.ring = geo(new THREE.RingGeometry(.95, 1.03, 48));
    this.crater = geo(new THREE.TorusGeometry(1, .08, 6, 48));
    this.lavaJet = geo(new THREE.LatheGeometry([[.75,0],[.8,.3],[.5,1.1],[.6,1.9],[.3,2.8],[.15,3.4],[.01,3.8]].map(p=>new THREE.Vector2(...p)),20));
    this.blob = geo(new THREE.SphereGeometry(.45, 16, 12));
    this.hot = mat(new THREE.MeshBasicMaterial({color:0xffa53d,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    this.rock = mat(new THREE.MeshStandardMaterial({color:0x24141a,roughness:.9}));
    this.lavaMaterial = mat(new THREE.ShaderMaterial({ uniforms:{time:this.time}, side:THREE.DoubleSide,
      vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float time;varying vec3 p;
        float hash(vec3 q){q=fract(q*.3183099+vec3(.1,.3,.7));q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
        float noise(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
          return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
        void main(){vec3 q=p*4.;q.y-=time*2.;q.x+=sin(p.y*3.+time)*.3;
          float flow=noise(q)*.62+noise(q*2.1+vec3(time*.4,0,0))*.26+noise(q*4.3)*.12;
          float crust=smoothstep(.49,.69,flow);float heat=smoothstep(.16,.49,flow);
          vec3 molten=mix(vec3(1.35,.65,.07),vec3(1.1,.12,.008),heat);
          vec3 cooled=mix(vec3(.15,.025,.012),vec3(.035,.012,.008),smoothstep(.62,.8,flow));
          gl_FragColor=vec4(mix(molten,cooled,crust),1.);}`,
    }));
    this.slime = mat(new THREE.ShaderMaterial({ uniforms:{time:this.time}, side:THREE.DoubleSide,
      vertexShader:`uniform float time;varying vec3 n;varying vec3 eye;varying vec3 p;
        void main(){p=position;vec3 v=position+normal*sin(position.x*13.+time*7.)*sin(position.y*17.-time*5.)*.05;
        vec4 mv=modelViewMatrix*vec4(v,1.);n=normalize(normalMatrix*normal);eye=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float time;varying vec3 n;varying vec3 eye;varying vec3 p;
        void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(eye))),2.);
        float shine=pow(max(0.,dot(normalize(n),normalize(vec3(-.4,.8,1.)))),28.);
        float veins=.5+.5*sin(p.x*24.+sin(p.z*21.+time*2.)*2.+p.y*10.);
        vec3 c=mix(vec3(.04,.19,.004),vec3(.35,.83,.025),veins*.6+rim*.4)+shine*vec3(.7,1.,.45);
        gl_FragColor=vec4(c,1.);}`,
    }));
    this.green = mat(new THREE.MeshBasicMaterial({color:0x9eff32,transparent:true,opacity:.65,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
    this.previous = new THREE.Vector3(); this.next = new THREE.Vector3(); this.velocity = new THREE.Vector3();
  }
  lavaTarget(player, heading, speed) {
    const nearest = nearestTrack(player.x, player.z), path = sampleTrack(nearest.progress);
    const lane = THREE.MathUtils.clamp((player.x-path.position.x)*path.tangent.z-(player.z-path.position.z)*path.tangent.x,-TRACK_WIDTH/2+4,TRACK_WIDTH/2-4);
    const direction = -Math.sin(heading)*path.tangent.x-Math.cos(heading)*path.tangent.z;
    return sampleTrack(nearest.progress + direction*Math.min(45,Math.max(0,speed)*SPECIAL_ENEMIES.demon.release)/TRACK_LENGTH,lane).position;
  }
  windup(actor, player, heading, speed) {
    this.cancel(actor);
    if (actor.kind !== 'demon') { this.charge(actor,player); this.onSound('reptileCharge',actor.holder.position); return; }
    if (this.lava.size >= 3) return;
    const target = this.lavaTarget(player,heading,speed), root = new THREE.Group(); root.position.copy(target); this.root.add(root);
    const warning = new THREE.Mesh(this.ring,this.hot); warning.rotation.x=-Math.PI/2; warning.position.y=.15; warning.scale.setScalar(LAVA_SPELL_RADIUS); root.add(warning);
    const pool = new THREE.Mesh(this.disk,this.lavaMaterial); pool.rotation.x=-Math.PI/2; pool.scale.setScalar(LAVA_SPELL_RADIUS-.2); pool.position.y=.13; pool.visible=false; root.add(pool);
    const rim = new THREE.Mesh(this.crater,this.rock); rim.rotation.x=-Math.PI/2; rim.scale.setScalar(LAVA_SPELL_RADIUS-.05); rim.position.y=.07; rim.visible=false; root.add(rim);
    const jets = new THREE.Group(); jets.visible=false; root.add(jets);
    for (let i=0;i<3;i++) { const jet=new THREE.Mesh(this.lavaJet,this.lavaMaterial); const a=i*Math.PI*2/3;jet.position.set(Math.sin(a)*.8,0,Math.cos(a)*.8);jet.scale.set(.7,i===0?1.15:.8,.7);jets.add(jet); }
    this.lava.set(actor,{root,warning,pool,rim,jets,x:target.x,z:target.z,age:0,active:false,hits:new Set(),emission:0});
    this.onSound('demonCharge',target);
  }
  hand(actor, target) {
    actor.holder.updateMatrixWorld(true);
    const point = actor.holder.position.clone(), direction = target.clone().sub(point); direction.y=0;direction.normalize();
    if(actor.throwHand) actor.throwHand.getWorldPosition(point); else point.y+=1.7;
    return point.addScaledVector(direction,.18);
  }
  createBlob() {
    const group=new THREE.Group(); group.add(new THREE.Mesh(this.blob,this.slime));
    for(let i=0;i<3;i++){const drop=new THREE.Mesh(this.blob,this.slime);drop.scale.setScalar(.38);drop.position.set(Math.sin(i*2.1)*.35,.15,Math.cos(i*2.1)*.35);group.add(drop);}
    return group;
  }
  charge(actor, player) {
    if(actor.kind!=='spaceReptile') return;
    let mesh=this.charges.get(actor);
    if(!mesh){mesh=this.createBlob();this.charges.set(actor,mesh);this.root.add(mesh);}
    mesh.position.copy(this.hand(actor,player));mesh.scale.setScalar(.4+.6*Math.min(1,actor.attack.elapsed/SPECIAL_ENEMIES.spaceReptile.release));
  }
  release(actor, player, heading, speed) {
    if(actor.kind==='demon') {
      const lava=this.lava.get(actor); if(!lava||lava.active)return false;
      lava.active=true;lava.age=0;lava.pool.visible=lava.rim.visible=lava.jets.visible=true;
      lava.jets.scale.y=.01;this.onSound('demonErupt',lava.root.position);return true;
    }
    const charged=this.charges.get(actor);if(charged){charged.removeFromParent();this.charges.delete(actor);}
    if(this.shots.length>=6)return false;
    const start=this.hand(actor,player),target=player.clone();target.y=.12;
    target.x-=Math.sin(heading)*Math.max(0,speed)*.35;target.z-=Math.cos(heading)*Math.max(0,speed)*.35;
    const flight=bombFlight(start,target),mesh=this.createBlob();mesh.position.copy(start);this.root.add(mesh);
    this.shots.push({mesh,start,target,flight,age:0,emission:0});this.onSound('reptileThrow',start);return true;
  }
  cancel(actor) {
    const charge=this.charges.get(actor);if(charge){charge.removeFromParent();this.charges.delete(actor);}
    const lava=this.lava.get(actor);if(lava&&!lava.active){lava.root.removeFromParent();this.lava.delete(actor);}
  }
  splash(shot, player, direct) {
    const position=shot.mesh.position.clone();position.y=.14;
    for(let i=0;i<22;i++){const a=i*2.4;this.velocity.set(Math.sin(a)*3,1+Math.random()*3,Math.cos(a)*3);this.effects.soft.emit(shot.mesh.position,this.velocity,5,.55,.12,1.3,a);}
    this.onSound('reptileImpact',position);
    const hits=new Set();
    if((direct||(Math.hypot(player.x-position.x,player.z-position.z)<2.3&&player.y<1))&&this.onHit('slime',position))hits.add('player');
    const root=new THREE.Group();root.position.copy(position);this.root.add(root);
    const puddle=new THREE.Mesh(this.disk,this.slime);puddle.rotation.x=-Math.PI/2;puddle.scale.setScalar(2.25);root.add(puddle);
    const edge=new THREE.Mesh(this.ring,this.green);edge.rotation.x=-Math.PI/2;edge.scale.setScalar(2.3);edge.position.y=.02;root.add(edge);
    this.puddles.push({root,x:position.x,z:position.z,age:0,hits});
    if(this.puddles.length>6)this.puddles.shift().root.removeFromParent();
    shot.mesh.removeFromParent();
  }
  update(dt, playerFrom, playerTo, rivals=[]) {
    if(dt<=0)return;this.time.value+=dt;
    const player={id:'player',from:playerFrom,to:playerTo};
    for(const [owner,lava] of this.lava){
      lava.warning.scale.setScalar(LAVA_SPELL_RADIUS*(.98+.025*Math.sin(this.time.value*12)));
      if(!lava.active)continue;
      lava.age+=dt;const pose=lavaSpellPose(lava.age);lava.jets.scale.y=Math.max(.001,pose.height);
      lava.pool.scale.setScalar((LAVA_SPELL_RADIUS-.2)*Math.max(.01,Math.min(1,(2.8-lava.age)/.4)));
      if(pose.gone){lava.root.removeFromParent();this.lava.delete(owner);continue;}
      if(!pose.active)continue;
      lava.emission+=dt;
      if(lava.emission>.06){lava.emission%=.06;
        for(let i=0;i<3;i++){this.next.set(lava.x+(Math.random()-.5)*2,.4,lava.z+(Math.random()-.5)*2);this.velocity.set((Math.random()-.5)*2,4+Math.random()*4,(Math.random()-.5)*2);
          this.effects.hot.emit(this.next,this.velocity,1,.6,.15);this.effects.hot.emit(this.next,this.velocity,0,.4,.65,2.5);}
      }
      for(const actor of [player,...rivals]) if(!lava.hits.has(actor.id)&&groundHazardHit(lava,actor,LAVA_SPELL_RADIUS,2.7)){
        const hit=actor.id==='player'?this.onHit('lava',lava.root.position):this.onRival?.(actor.id,'lava',lava.root.position);
        if(hit)lava.hits.add(actor.id);
      }
    }
    for(let i=this.shots.length-1;i>=0;i--){
      const shot=this.shots[i];this.previous.copy(shot.mesh.position);
      shot.age=Math.min(shot.flight.duration,shot.age+dt);const t=shot.age,f=shot.flight;
      this.next.set(shot.start.x+f.vx*t,shot.start.y+f.vy*t-6*t*t,shot.start.z+f.vz*t);
      const from={x:this.previous.x-playerFrom.x,y:this.previous.y-playerFrom.y-.95,z:this.previous.z-playerFrom.z};
      const to={x:this.next.x-playerTo.x,y:this.next.y-playerTo.y-.95,z:this.next.z-playerTo.z};
      const hit=segmentSphereHit(from,to,{x:0,y:0,z:0},1.25);
      shot.mesh.position.copy(this.previous).lerp(this.next,hit??1);shot.mesh.rotation.y+=dt*3;
      shot.emission+=dt;if(shot.emission>.035){shot.emission%=.035;this.velocity.copy(this.previous).sub(this.next).multiplyScalar(1.5);this.velocity.y+=.5;this.effects.soft.emit(shot.mesh.position,this.velocity,5,.4,.14,1.7,this.time.value);}
      if(hit!==null||shot.age>=f.duration){this.splash(shot,playerTo,hit!==null);this.shots.splice(i,1);}
    }
    for(let i=this.puddles.length-1;i>=0;i--){const puddle=this.puddles[i];puddle.age+=dt;
      if(puddle.age>=2.8){puddle.root.removeFromParent();this.puddles.splice(i,1);continue;}
      puddle.root.scale.setScalar(Math.min(1,(2.8-puddle.age)/.5));
      if(!puddle.hits.has('player')&&groundHazardHit(puddle,player,2.3,.65)&&this.onHit('slime',puddle.root.position))puddle.hits.add('player');
    }
  }
  reset(){for(const lava of this.lava.values())lava.root.removeFromParent();this.lava.clear();for(const charge of this.charges.values())charge.removeFromParent();this.charges.clear();for(const shot of this.shots)shot.mesh.removeFromParent();this.shots=[];for(const p of this.puddles)p.root.removeFromParent();this.puddles=[];this.time.value=0;}
  dispose(){this.reset();this.root.removeFromParent();this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());}
}
