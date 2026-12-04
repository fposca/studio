import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { NeonBloomWeapon } from './NeonBloomWeapon.js';
import { NeonBloomFlameStream } from './NeonBloomFlameStream.js';
import { NeonBloomPlasmaBeam, playPlasmaDischarge } from './NeonBloomPlasmaBeam.js';
import { tracePlasmaBeam } from './NeonBloomPlasmaRules.js';
import { NeonBloomSound } from './NeonBloomSound.js';
import { NeonBloomBallistics } from './NeonBloomBallistics.js';
import { playGrenadeExplosion } from './NeonBloomGrenadeBlast.js';
import { NeonBloomRunovers } from './NeonBloomRunovers.js';
import { NeonBloomCityKart, CITY_KART_URL } from './NeonBloomCityKart.js';
import { groundActorBody } from './NeonBloomActorGrounding.js';
import { NeonBloomSpawnEffects } from './NeonBloomSpawnEffects.js';
import { NeonBloomHitEffects } from './NeonBloomHitEffects.js';
import { NeonBloomPickupEffects } from './NeonBloomPickupEffects.js';
import { createHeroCameraFade } from './NeonBloomCameraFade.js';
import { KartOrbVisual } from '../neonkart/KartOrbVisual.js';
import { KartThrownStones } from '../neonkart/KartThrownStones.js';
import { KartFireBombs } from '../neonkart/KartFireBombs.js';
import { KartWeaponEffects } from '../neonkart/KartWeaponEffects.js';
import { retargetFootClip } from '../neonkart/kartFootAnimation.js';
import { createBloomCombatProps } from './NeonBloomCombatProps.js';
import { createBloomRoom } from './NeonBloomRoom.js';
import { createBloomCemetery } from './NeonBloomCemetery.js';
import { createBloomCaminito } from './NeonBloomCaminito.js';
import { caminitoPoint, nearestCaminito, CAMINITO_WAVES, caminitoChaseTarget } from './NeonBloomCaminitoPath.js';
import { NeonBloomEarthSpell, EARTH_SPELL, playEarthSpellSound } from './NeonBloomEarthSpell.js';
import { HEROES, ENEMIES, STAGES, WEAPONS, ADVANCED_WEAPON_IDS, CITY_VEHICLES, KICK_URL, heroSpeedFactor, heroWeaponFactor, heroDamageTakenFactor } from './NeonBloomData.js';
import { AREAS, INTERACTABLES, spawnPositions, scatterWavePositions, waveDestination, projectileBlocked, constrainCamera, cityDetourTarget } from './NeonBloomLayout.js';
import { moveInArena, projectileHits, canFire } from './NeonBloomRules.js';
import { ON_FOOT, footControls, footLook, footMotion } from '../neonkart/kartOnFootRules.js';
import { COIN_POINTS } from '../neonkart/kartCoinRules.js';
import { NeonBloomCoins } from './NeonBloomCoins.js';
import { NeonBloomEconomy } from './NeonBloomEconomy.js';
const EMPLOYEE_IDLE_URL = new URL('../neonkart/models/web/neonburguer-empleado.glb', import.meta.url).href;
const EMPLOYEE_TALK_URL = new URL('../neonkart/models/web/neonburguer-empleado-hablando.anim.glb', import.meta.url).href;

// Locomotion stays in place; death clips must keep the authored downward motion.
function inPlace(source, preserveVertical = false) {
  const clip = source.clone();
  for (const track of clip.tracks) {
    if (!/(Hips|Root)\.position$/.test(track.name)) continue;
    const y = track.values[1];
    for (let i=0;i<track.values.length;i+=3) {
      track.values[i]=0;if(!preserveVertical)track.values[i+1]=y;track.values[i+2]=0;
    }
  }
  return clip;
}
function makeActor(source, height, scale = 1, maxWidth = 2.2) {
  const root = new THREE.Group(), orientation = new THREE.Group(), norm = new THREE.Group();
  const model = cloneSkeleton(source.scene);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  if (size.y < .001) throw Error('Modelo 3D vacío');
  const normalized = Math.min(height / size.y, maxWidth / Math.max(size.x,size.z));
  norm.scale.setScalar(normalized);
  norm.position.set(-(box.min.x+box.max.x)*.5*normalized,-box.min.y*normalized,-(box.min.z+box.max.z)*.5*normalized);
  norm.add(model); orientation.add(norm); orientation.rotation.y=Math.PI;
  orientation.scale.setScalar(scale); root.add(orientation);
  model.traverse(node => { if (node.isMesh) { node.castShadow=true; node.receiveShadow=true; } });
  const mixer = new THREE.AnimationMixer(model);
  return { root, orientation, model, mixer, actions: {}, current: null, actionEnd: 0, radius: .48, heading: 0, visualHeight: size.y * normalized * scale, visualSize: size.clone().multiplyScalar(normalized * scale) };
}
function addAction(actor, name, clip, loop = true) {
  if (!clip) return;
  const action = actor.mixer.clipAction(inPlace(clip,name==='death'));
  if (!loop) { action.setLoop(THREE.LoopOnce,1); action.clampWhenFinished = true; }
  actor.actions[name] = action;
}
function play(actor, name, duration = .16) {
  const next = actor.actions[name]; if (!next || actor.current === name) return;
  const previous = actor.actions[actor.current];
  next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
  if (previous) previous.crossFadeTo(next,duration,false);
  actor.current = name;
}
function sound(type, audio) {
  if (!audio) return;
  if(type==='laser'){playPlasmaDischarge(audio);return;}
  const now=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain();
  osc.type=type==='orb'||type==='coin'?'sine':['kick','birdWarning','birdDive'].includes(type)?'triangle':'sawtooth';
  const base=type==='grenadeThrow'?210:type==='coin'?720:type==='chainsaw'?105:type==='flame'?170:type==='laser'?900:type==='machineGun'?310:type==='orb'?400:type==='rocket'?95:type==='kick'?135:type==='damage'?160:type==='stoneThrow'?360:type==='stoneImpact'?105:type==='bombThrow'?230:type==='bombImpact'?85:type==='tireWarning'?510:type==='tireRoll'?85:type==='birdWarning'?690:type==='birdDive'?330:260;
  osc.frequency.setValueAtTime(base,now);
  osc.frequency.exponentialRampToValueAtTime(type==='coin'?1180:type==='laser'?1350:type==='chainsaw'?200:type==='flame'?70:type==='orb'?720:Math.max(45,base*.35),now+.15);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(type==='coin' ? .075 : type==='orb' ? .095 : .065,now+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,now+.19);
  osc.connect(gain).connect(audio.bloomOutput || audio.destination);osc.start(now);osc.stop(now+.2);
}
const initialState = () => ({ phase:'menu',stage:0,wave:0,score:0,hp:100,weapon:'pistol',ammo:{shotgun:20,rocketLauncher:4,grenade:0,flamethrower:0,machineGun:0,laser:0},vendorOpen:false,orb:1,notice:'',damageFlash:0,hero:'original',view:'third',locked:false });

export class NeonBloomGame {
  constructor(container, onUpdate) {
    this.container=container;this.onUpdate=onUpdate;
    if(import.meta.env.DEV)window.__neonBloomGame=this;this.frames=0;
    this.renderer=new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    this.renderer.setSize(container.clientWidth,container.clientHeight);
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.12;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x07101c);
    this.scene.fog=new THREE.FogExp2(0x0b1725,.009);
    this.camera=new THREE.PerspectiveCamera(58,Math.max(1,container.clientWidth)/Math.max(1,container.clientHeight),.1,90);
    this.camera.position.set(0,4.6,18.2);this.camera.lookAt(0,1.25,7);this.scene.add(this.camera);
    this.resources=new Set();this.combatProps=createBloomCombatProps(this.renderer,this.resources);
    this.room=createBloomRoom(this.scene,this.renderer,this.resources,this.combatProps);
    this.restaurantLights=this.scene.children.filter(o=>o.isLight);this.cemetery=null;this.city=null;this.caminito=null;this.cityKart=null;this.vehicle=null;this.parkedVehicle=null;this.vehicleUnlocked=false;this.cockpit=null;this.driving=false;this.vehicleSpeed=0;this.driveSteer=0;this.runovers=0;
    this.loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);this.assetCache=new Map();
    this.keys=new Set();this.touch=new Set();this.projectiles=[];this.effects=[];this.enemies=[];this.pickups=[];
    this.previousHeroPosition=new THREE.Vector3();
    this.stones=new KartThrownStones(this.scene,{onHit:point=>this.hurtPlayer(10+this.state.stage*2,point),onSound:event=>sound(event,this.audio)});
    this.fireEffects=new KartWeaponEffects(this.scene);
    this.flameStream=new NeonBloomFlameStream(this.scene);
    this.plasmaBeam=new NeonBloomPlasmaBeam(this.scene);
    this.fireBombs=new KartFireBombs(this.scene,this.fireEffects,{onHit:point=>this.hurtPlayer(18+this.state.stage*2,point),onSound:event=>sound(event,this.audio)});
    this.rewards=[];this.pendingRewards=[];this.nextRewardId=0;
    this.placedWaves=new Set();this.gateOpen=false;this.step='fight';this.comboKills=0;this.comboTimer=0;this.noticeTimer=0;
    this.attackGeometry=new THREE.RingGeometry(.88,1,32);this.attackMaterial=new THREE.MeshBasicMaterial({color:0xffbf62,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false});
    for(const resource of [this.attackGeometry,this.attackMaterial])this.resources.add(resource);
    this.state=initialState();this.soundtrack=new NeonBloomSound();this.economy=new NeonBloomEconomy();this.coins=new NeonBloomCoins(this.scene);
    this.cooldown=0;this.orbCooldown=0;this.kickCooldown=0;this.invincible=0;this.waveDelay=0;this.emitClock=0;this.clock=new THREE.Clock();
    this.mouseAim=null;this.pointerDown=false;this.dragPoint=null;this.lookPitch=0;this.orbitYaw=0;this.orbitDistance=4.4;this.cameraArmLength=null;this.walkClock=0;this.audio=null;this.disposed=false;
    this.orbVisual=new KartOrbVisual(this.scene);
    this.ballistics=new NeonBloomBallistics(this.scene,(_x,z)=>this.state.stage===2?(Math.abs(z)<3.5?.09:-.08):.012);
    this.runoverEffects=new NeonBloomRunovers(container,this.ballistics.blood);
    this.spawnEffects=new NeonBloomSpawnEffects(this.scene,this.ballistics.blood.groundHeight);
    this.hitEffects=new NeonBloomHitEffects(this.scene,this.ballistics.blood.groundHeight);
    this.pickupEffects=new NeonBloomPickupEffects(this.scene);
    this.resize=()=>{ const w=container.clientWidth,h=container.clientHeight;this.renderer.setSize(w,h);this.camera.aspect=w/Math.max(h,1);this.camera.updateProjectionMatrix(); };
    this.keyDown=e=>{ if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();this.keys.add(e.code);
      if(this.state.phase==='playing'){
        if(e.code==='KeyJ'&&!e.repeat)this.fire();
        if(e.code==='Digit1')this.selectWeapon('pistol');
        if(e.code==='Digit2')this.selectWeapon('shotgun');
        if(e.code==='Digit3')this.selectWeapon('rocketLauncher');
        if(/^Digit[4-8]$/.test(e.code))this.selectWeapon(ADVANCED_WEAPON_IDS[Number(e.code.at(-1))-4]);
        if(e.code==='KeyK'||e.code==='Space')this.kick();
        if(e.code==='KeyL')this.orb();
        if(e.code==='KeyV'&&!e.repeat)this.toggleView();
        if(e.code==='KeyC'&&!e.repeat&&this.driving){this.lookPitch=0;this.orbitYaw=0;this.updateCamera(0,0);}
        if(e.code==='KeyE'&&!e.repeat)this.interact();
        if(e.code==='Escape'){if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock?.();else this.pause();}
      }else if(this.state.phase==='paused'&&e.code==='Escape')this.resume();
    };
    this.keyUp=e=>this.keys.delete(e.code);
    this.menuSoundGesture=()=>{if(this.state.phase==='menu')this.soundtrack.playMenu();};
    this.blur=()=>{this.keys.clear();this.touch.clear();this.pointerDown=false;this.dragPoint=null;if(this.state.phase==='playing')this.pause();};
    this.pointerLockChange=()=>{this.state.locked=document.pointerLockElement===this.renderer.domElement;
      if(!this.state.locked){this.pointerDown=false;this.dragPoint=null;}
      this.emit();
    };
    this.pointerMove=e=>{
      if(this.state.phase!=='playing')return;
      if(this.driving){
        if(!this.dragPoint||this.dragPoint.id!==e.pointerId)return;
        const dx=e.clientX-this.dragPoint.x,dy=e.clientY-this.dragPoint.y;
        this.dragPoint.x=e.clientX;this.dragPoint.y=e.clientY;this.dragPoint.moved+=Math.hypot(dx,dy);
        if(this.dragPoint.moved>4){
          const interior=this.state.view==='first';
          this.orbitYaw=THREE.MathUtils.clamp(this.orbitYaw-dx*.006,interior?-1.25:-1.8,interior?1.25:1.8);
          this.lookPitch=THREE.MathUtils.clamp(this.lookPitch-dy*.004,interior?-.3:-.35,interior?.3:.65);
        }
        return;
      }
      const locked=document.pointerLockElement===this.renderer.domElement&&this.state.view==='first';
      if(!locked&&(!this.dragPoint||this.dragPoint.id!==e.pointerId))return;
      const dx=locked?e.movementX:e.clientX-this.dragPoint.x;
      const dy=locked?e.movementY:e.clientY-this.dragPoint.y;
      if(!locked){this.dragPoint.x=e.clientX;this.dragPoint.y=e.clientY;this.dragPoint.moved+=Math.hypot(dx,dy);}
      if(locked||this.dragPoint.moved>4){
        const look=footLook(this.state.view,{yaw:this.hero.heading,orbitYaw:this.orbitYaw,pitch:this.lookPitch},dx,dy);
        this.hero.heading=look.yaw;this.hero.root.rotation.y=this.hero.heading;
        this.orbitYaw=look.orbitYaw;this.lookPitch=look.pitch;
      }
    };
    this.pointerDownHandler=e=>{
      if(this.state.phase!=='playing'||e.button>(this.state.view==='third'?2:0))return;
      this.dragPoint={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,click:e.pointerType!=='touch'&&e.button===0};
      if(this.driving||this.state.view==='third'||e.pointerType==='touch'){
        this.renderer.domElement.setPointerCapture?.(e.pointerId);
        return;
      }
      this.pointerDown=true;this.fire();
      if(document.pointerLockElement!==this.renderer.domElement){
        try{this.renderer.domElement.requestPointerLock?.()?.catch?.(()=>{});}catch{}
      }
    };
    this.pointerUpHandler=e=>{
      if(this.dragPoint&&e.pointerId!==this.dragPoint.id)return;
      const click=!this.driving&&this.state.view==='third'&&e.type==='pointerup'&&this.dragPoint?.click&&this.dragPoint.moved<=4;
      if(this.dragPoint&&this.renderer.domElement.hasPointerCapture?.(e.pointerId))this.renderer.domElement.releasePointerCapture(e.pointerId);
      this.pointerDown=false;this.dragPoint=null;
      if(click&&this.state.phase==='playing'){
        const rect=this.renderer.domElement.getBoundingClientRect();
        const mouse=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
        const ray=new THREE.Raycaster();ray.setFromCamera(mouse,this.camera);
        const pos=new THREE.Vector3();
        if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),pos))this.mouseAim=pos;
        this.mouseRay=ray.ray.clone();this.fire();this.mouseAim=null;this.mouseRay=null;
      }
    };
    this.contextMenu=e=>{if(this.state.phase==='playing')e.preventDefault();};
    this.wheel=e=>{
      if(this.state.phase!=='playing'||this.state.view!=='third')return;
      e.preventDefault();
      const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?this.renderer.domElement.clientHeight:1);
      this.orbitDistance=THREE.MathUtils.clamp(this.orbitDistance+THREE.MathUtils.clamp(pixels,-240,240)*.012,2.6,11.5);
      this.updateCamera(0,0);
    };
    window.addEventListener('resize',this.resize);window.addEventListener('keydown',this.keyDown);
    window.addEventListener('pointerdown',this.menuSoundGesture);window.addEventListener('keydown',this.menuSoundGesture);
    window.addEventListener('keyup',this.keyUp);window.addEventListener('blur',this.blur);
    document.addEventListener('pointerlockchange',this.pointerLockChange);
    window.addEventListener('pointermove',this.pointerMove);
    this.renderer.domElement.addEventListener('pointerdown',this.pointerDownHandler);
    window.addEventListener('pointerup',this.pointerUpHandler);
    window.addEventListener('pointercancel',this.pointerUpHandler);
    this.renderer.domElement.addEventListener('contextmenu',this.contextMenu);
    this.renderer.domElement.addEventListener('wheel',this.wheel,{passive:false});
    this.loop=()=>{if(this.disposed)return;this.frames++;this.frame(Math.min(this.clock.getDelta(),.25));this.renderer.render(this.scene,this.camera);this.frameId=requestAnimationFrame(this.loop);};
    this.loop();this.emit();
  }
  arenaOptions(){return {stage:this.state.stage,gateOpen:this.gateOpen};}
  tell(text){this.state.notice=text;this.noticeTimer=3;}
  interaction(){
    if(!this.hero||this.state.phase!=='playing')return null;
    const p=this.hero.root.position;
    if(this.state.stage===0&&this.vendor&&p.z< -7.8&&Math.abs(p.x)<2.6)return {id:'vendor',kind:'vendor',label:'HABLAR CON EL VENDEDOR',x:0,z:-10.25};
    const nearby=[...this.room.objects.values()].filter(o=>!o.spent&&o.stage===this.state.stage&&(o.zone!=='arcade'||this.gateOpen)&&((o.kind==='supply'&&!this.driving)||o.id===this.step))
      .map(o=>({...o,distance:Math.hypot(o.x-p.x,o.z-p.z)})).filter(o=>o.distance<(o.kind==='vehicle'?3.4:o.id==='city-exit'?4:2.25)).sort((a,b)=>a.distance-b.distance)[0]||null;
    if(nearby?.id==='city-exit')return nearby;
    if(this.vehicleUnlocked&&!this.driving&&this.parkedVehicle?.root.visible){
      const vehicle=this.parkedVehicle.root.position,distance=Math.hypot(vehicle.x-p.x,vehicle.z-p.z);
      if(distance<3.4)return {id:'city-vehicle',kind:'vehicle',label:'SUBIR AL VEHICULO',x:vehicle.x,z:vehicle.z,distance};
    }
    return nearby;
  }
  objective(){
    const stage=STAGES[this.state.stage],zone=stage.zones[this.state.wave];
    const labels={gate:'ABR\u00cd EL SAL\u00d3N RECREATIVO',power:'RESTABLEC\u00c9 LA ENERG\u00cdA',exit:'ABR\u00cd LA SALIDA','grave-exit':'ABR\u00cd EL PORT\u00d3N DEL CEMENTERIO','city-vehicle':'SUB\u00cd A TU VEH\u00cdCULO','city-exit':'SAL\u00cd DE BUENOS AIRES','caminito-exit':'SAL\u00cd DE CAMINITO'};
    const point=INTERACTABLES.find(o=>o.id===this.step);
    if(point)return {title:labels[this.step],hint:this.step==='city-vehicle'?'El veh\u00edculo corresponde al NeonBoy elegido. Acercate y presion\u00e1 E para conducir.':this.step==='city-exit'?'Lleg\u00e1 al control de salida y presion\u00e1 E.':this.step==='grave-exit'?'Acercate al port\u00f3n y presion\u00e1 E.':this.step==='caminito-exit'?'Acercate a la salida y presion\u00e1 E.':'Acercate al tablero y presion\u00e1 E.',x:point.x,z:point.z};
    if(this.step==='walkToCaminito'){const target=caminitoPoint(CAMINITO_WAVES[this.state.wave+1]-.037);return {title:'AVANZ\u00c1 A '+AREAS[stage.zones[this.state.wave+1]].name,hint:'Seguí la calle adoquinada. La próxima horda está más adelante.',x:target.x,z:target.z};}
    if(this.step==='walkToObelisk')return {title:'LLEG\u00c1 AL OBELISCO',hint:'Avanz\u00e1 por la 9 de Julio. La horda espera m\u00e1s adelante.',x:20,z:12};
    if(this.step==='walkToRows')return {title:'LLEGÁ A LOS PANTEONES',hint:'Avanzá por la avenida iluminada. Buscá munición entre las tumbas.',x:-125,z:-35};
    if(this.step==='walkToCrypt')return {title:'LLEGÁ A LAS CRIPTAS',hint:'Seguí hasta el fondo del cementerio. Prepará la bazooka.',x:-125,z:-76};
    if(this.step==='travel')return {title:'AVANZÁ AL SALÓN RECREATIVO',hint:'Seguí las luces del pasillo. Hay suministros adentro.',x:0,z:24};
    if(this.state.stage===2&&this.state.wave===stage.waves.length-1&&this.enemies.some(e=>e.kind==='giant'&&e.hp>0))return {title:'DERROTÁ AL GIGANTE',hint:'Salí de las marcas verdes antes de que surjan las rocas. Alejate de su patada y atacá mientras se recupera.'};
    const hint=this.state.stage===4?'Resistí a la horda y avanzá entre los conventillos. Juntá monedas y suministros para sobrevivir.':this.state.stage===3&&this.state.wave===1&&this.cityKart?.alive?'Rodea el Obelisco. El kart zombi embiste: esquivalo y destruilo para avanzar.':this.state.stage===3?(this.driving?'Aceler\u00e1 con W, gir\u00e1 con A/D y atropell\u00e1 la horda para sumar puntos.':this.vehicleUnlocked?'Segu\u00ed luchando a pie o acercate al veh\u00edculo y presion\u00e1 E para subir.':'Resist\u00ed la horda a pie. El veh\u00edculo espera despu\u00e9s del Obelisco.'):this.state.stage===1&&this.state.wave===2?'El encargado anuncia su golpe. Salí del círculo.':this.state.stage===2?'Resistí entre las tumbas. Aprovechá los bidones y los suministros.':'Dispará a los bidones. Hablá con el vendedor del mostrador para comprar armas con monedas N.';
    return {title:'DESPEJÁ '+AREAS[zone].name,hint};
  }
  emit() {
    this.soundtrack.syncPhase(this.state.phase);
    const boss=this.enemies.find(e=>e.boss&&e.hp>0&&e.wave===this.state.wave),kartBoss=this.state.stage===3&&this.cityKart?.alive&&this.cityKart.wave===this.state.wave?this.cityKart:null,goal=this.objective();
    const p=this.hero?.root.position,near=this.interaction();
    if(p&&goal.x!==undefined)goal.distance=Math.ceil(Math.hypot(goal.x-p.x,goal.z-p.z));
    this.onUpdate({...this.state,...this.soundtrack.snapshot,...this.economy.snapshot(this.state.hero),maxHp:this.maxHp(),stageCoins:this.coins.collected,stageCoinTotal:this.coins.coins.length,driving:this.driving,vehicleName:this.driving?CITY_VEHICLES[this.heroProfile?.id]?.name:null,vehicleSpeed:Math.abs(this.vehicleSpeed),runovers:this.runovers,rewards:this.rewards,ammo:{...this.state.ammo},remaining:this.enemies.filter(e=>e.hp>0&&e.wave===this.state.wave).length+Number(Boolean(kartBoss)),
      goal,interaction:near?{label:near.label,id:near.id}:null,combo:1+Math.min(3,Math.floor(this.comboKills/3)),comboTime:this.comboTimer,
      boss:boss?{hp:boss.hp,maxHp:boss.maxHp,name:boss.bossName,casting:boss.castTime>0,hint:boss.kind==='giant'?'SAL DE LA MARCA VERDE':'ESQUIVA EL CIRCULO'}:kartBoss?{hp:kartBoss.hp,maxHp:kartBoss.maxHp,name:'KART ZOMBI',casting:false,hint:'ESQUIVA SU EMBESTIDA'}:null,
      radar:p?{x:p.x,z:p.z,yaw:this.hero.heading,gateOpen:this.gateOpen,enemies:this.enemies.filter(e=>e.hp>0&&(e.wave===this.state.wave||e.awake)).map(e=>({x:e.root.position.x,z:e.root.position.z}))}:null});
  }
  collectCoin(coin){
    this.economy.collect(1);this.state.score+=COIN_POINTS;
    this.addReward(1,'MONEDA N','MONEDA','coin');
    this.pickupEffects.collect(coin,'coin',this.state.view==='first'&&!this.driving);sound('coin',this.audio);this.emit();
  }
  getShopState(heroId=this.state.hero){return this.economy.snapshot(heroId);}
  maxHp(heroId=this.state.hero){return this.economy.upgrades[heroId]?.extraLife?125:100;}
  startingAmmo(heroId=this.state.hero){
    const owned=this.economy.upgrades[heroId]||{};
    return {shotgun:20,rocketLauncher:4,grenade:owned.grenade?4:0,flamethrower:owned.flamethrower?70:0,machineGun:owned.machineGun?110:0,laser:owned.laser?36:0};
  }
  async prepareVendor(){
    if(this.vendor)return;
    const [idle,talk]=await Promise.all([this.loadAsset(EMPLOYEE_IDLE_URL),this.loadAsset(EMPLOYEE_TALK_URL)]);
    if(this.disposed||this.vendor)return;
    const vendor=makeActor(idle,2.15,1,2.4);
    vendor.root.name='NeonBurguer / vendedor';vendor.root.position.set(0,0,-13.48);
    vendor.orientation.rotation.y=0;
    addAction(vendor,'idle',idle.animations[0]);addAction(vendor,'talk',talk.animations[0]);play(vendor,'idle',0);
    this.room.root.add(vendor.root);this.vendor=vendor;
  }
  buyItem(itemId,heroId=this.state.hero){
    const live=this.state.phase==='paused'&&this.heroProfile?.id===heroId?{hp:this.state.hp,maxHp:this.maxHp(heroId)}:null;
    const result=this.economy.purchase(itemId,heroId,live);
    if(!result.ok)return result;
    if(live)this.weaponModel?.setUpgrades(this.economy.upgrades[heroId]);
    if(itemId==='shotgunAmmo')this.state.ammo.shotgun+=result.item.amount;
    if(itemId==='rocketAmmo')this.state.ammo.rocketLauncher+=result.item.amount;
    if(result.item.weapon&&live)this.state.ammo[result.item.weapon]+=result.item.amount;
    if(itemId==='medkit')this.state.hp=Math.min(this.maxHp(heroId),this.state.hp+result.item.amount);
    if(itemId==='extraLife'&&live)this.state.hp=Math.min(125,this.state.hp+25);
    if(ADVANCED_WEAPON_IDS.includes(itemId)&&live){if(result.item.amount)this.state.ammo[itemId]=result.item.amount;this.selectWeapon(itemId);}
    this.emit();return result;
  }
  addReward(amount,label,caption='PUNTOS',kind='score'){
    if(amount<=0)return;
    const reward={id:++this.nextRewardId,amount,label,caption,kind};
    // Queue simultaneous rewards so explosions and mixed ammo crates keep every amount readable.
    if(this.rewards.length>=2){this.pendingRewards.push(reward);return;}
    const slot=[0,1].find(value=>!this.rewards.some(item=>item.slot===value));
    this.rewards=[...this.rewards,{...reward,slot}];
  }
  finishReward(id){
    const expired=this.rewards.find(reward=>reward.id===id);if(!expired)return;
    this.rewards=this.rewards.filter(reward=>reward.id!==id);
    const next=this.pendingRewards.shift();
    if(next)this.rewards=[...this.rewards,{...next,slot:expired.slot}];
    this.emit();
  }
  awardPoints(amount,label,multiplier=1){
    const points=amount*multiplier;this.state.score+=points;
    this.addReward(points,label,multiplier>1?'PUNTOS / COMBO \u00d7'+multiplier:'PUNTOS');
  }
  grantSupply(type,amount){
    if(type==='health'){
      const gained=Math.min(amount,this.maxHp()-this.state.hp);this.state.hp+=gained;
      this.addReward(Math.round(gained*10)/10,'BOTIQU\u00cdN','SALUD','health');return;
    }
    this.state.ammo[type]+=amount;
    this.addReward(amount,WEAPONS[type].label,type==='shotgun'?'CARTUCHOS':'COHETES','ammo');
  }
  leaveVehicle(){
    if(!this.driving||!this.parkedVehicle)return false;
    const origin=this.vehicle.root.position,yaw=this.hero.heading;
    const side=Math.max(2.4,(this.vehicleHalfWidth||1.2)+.6),rear=Math.max(2.8,(this.vehicleHalfLength||1.5)+.6);
    let exit=null;
    for(const [x,z] of [[side,0],[-side,0],[0,rear],[0,-rear]]){
      const candidate=moveInArena(origin,{x:origin.x+x*Math.cos(yaw)+z*Math.sin(yaw),z:origin.z-x*Math.sin(yaw)+z*Math.cos(yaw)},this.arenaOptions());
      if(Math.hypot(candidate.x-origin.x,candidate.z-origin.z)>1.8){exit=candidate;break;}
    }
    if(!exit){this.tell('BUSCA UN LUGAR CON ESPACIO PARA BAJAR');this.emit();return false;}
    this.parkedVehicle.root.position.copy(origin);this.parkedVehicle.root.rotation.y=yaw;this.parkedVehicle.root.visible=true;
    this.vehicle.root.visible=false;this.driving=false;this.vehicleSpeed=0;this.driveSteer=0;this.cockpit?.reset();this.runoverEffects.reset();
    this.hero.root.position.set(exit.x,0,exit.z);this.hero.heading=yaw;this.hero.root.rotation.y=yaw;
    this.hero.root.visible=true;this.weaponModel.root.visible=true;play(this.hero,'idle');
    if(this.footViewBeforeDrive==='first')this.setView('first');else this.updateCamera(0,0);
    this.tell('NEONBOY A PIE / ACERCATE AL AUTO Y PULSA E PARA SUBIR');this.emit();return true;
  }
  interact(){
    const o=this.interaction();
    if(this.driving&&o?.id!=='city-exit'){this.leaveVehicle();return;}
    if(!o)return;
    if(o.id==='vendor'){this.state.vendorOpen=true;play(this.vendor,'talk');this.pause();return;}
    if(o.kind==='supply'){
      if(o.reward==='health'&&this.state.hp>=this.maxHp()){this.tell('SALUD COMPLETA / GUARDÁ EL BOTIQUÍN');this.emit();return;}
      o.spent=true;const item=this.room.objects.get(o.id);item.spent=true;item.root.visible=false;
      if(o.reward==='health')this.grantSupply('health',30);
      else{this.grantSupply('shotgun',10);this.grantSupply('rocketLauncher',2);}
      this.pickupEffects.collect({x:o.x,y:.7,z:o.z},o.reward==='health'?'health':'ammo',this.state.view==='first'&&!this.driving);sound('orb',this.audio);
    }else if(o.id==='gate'){
      this.room.objects.get(o.id).spent=true;this.gateOpen=true;this.room.openGate();this.step='travel';this.awardPoints(200,'SAL\u00d3N ABIERTO');
      this.tell('SALÓN ABIERTO / AVANZÁ AL SECTOR 02');sound('orb',this.audio);
    }else if(o.id==='city-vehicle'){
      const firstBoard=!this.vehicleUnlocked;
      if(firstBoard){const marker=this.room.objects.get(o.id);marker.spent=true;marker.root.visible=false;this.vehicleUnlocked=true;}
      this.footViewBeforeDrive=this.state.view;
      if(this.state.view==='first')this.setView('third');
      this.driving=true;this.vehicleSpeed=0;this.driveSteer=0;this.hero.root.visible=false;this.weaponModel.root.visible=false;
      this.hero.root.position.copy(this.parkedVehicle.root.position);this.hero.heading=this.parkedVehicle.root.rotation.y;this.hero.root.rotation.y=this.hero.heading;
      this.vehicle.root.position.copy(this.parkedVehicle.root.position);this.vehicle.root.rotation.y=this.hero.heading;
      this.parkedVehicle.root.visible=false;
      this.updateCamera(0,0);
      if(firstBoard){this.state.wave++;this.spawnWave();}
      this.tell(firstBoard?'VEH\u00cdCULO LISTO / ATROPELL\u00c1 ZOMBIS PARA SUMAR PUNTOS':'NEONBOY AL VOLANTE / E PARA BAJAR');sound('orb',this.audio);
    }else if(o.id==='power'||o.id==='exit'||o.id==='grave-exit'||o.id==='city-exit'||o.id==='caminito-exit'){
      this.room.objects.get(o.id).spent=true;this.state.score+=500;this.state.phase='clear';sound('orb',this.audio);
      this.keys.clear();this.touch.clear();this.pointerDown=false;this.dragPoint=null;
      if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock?.();
    }
    this.emit();
  }
  audioReady() {try{this.audio ||= new (window.AudioContext||window.webkitAudioContext)();this.soundtrack.attachEffects(this.audio);this.audio.resume();}catch{}}
  setSoundVolume(value){this.soundtrack.setVolume(value);if(this.state.phase==='menu')this.soundtrack.playMenu();this.emit();}
  toggleSound(){this.soundtrack.toggleMute();if(this.state.phase==='menu')this.soundtrack.playMenu();this.emit();}
  async loadAsset(url) {
    if(!this.assetCache.has(url))this.assetCache.set(url,this.loader.loadAsync(url).catch(error=>{this.assetCache.delete(url);throw error;}));
    return this.assetCache.get(url);
  }
  async showLoading(stage, step, notice) {
    this.state.phase='loading';this.state.loadingStage=stage;this.state.loadingStep=step;this.state.notice=notice;this.emit();
    // Let React and the browser paint the current step before building the scene.
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  }
  async loadGame(heroId,startStageIndex=0) {
    if(this.state.phase!=='menu')return;
    const profile=HEROES.find(h=>h.id===heroId)||HEROES[0];
    this.state.phase='loading';this.state.loadingStage=startStageIndex;this.state.loadingStep=0;this.state.hero=profile.id;this.state.hp=this.maxHp(profile.id)-20;this.state.ammo=this.startingAmmo(profile.id);this.state.notice='Preparando tu NeonBoy y sus movimientos…';this.emit();
    this.audioReady();this.soundtrack.playStage(startStageIndex);
    try{
      const heroSources=await Promise.all([profile.model,profile.shot,profile.idle,KICK_URL].map(u=>this.loadAsset(u)));
      await this.showLoading(startStageIndex,1,'Preparando la horda y sus ataques…');
      if(this.disposed)return;
      const assets=new Map();
      const loadEnemyAsset=url=>{if(!url)return null;if(!assets.has(url))assets.set(url,this.loadAsset(url));return assets.get(url);};
      const enemySources=Object.fromEntries(await Promise.all(Object.entries(ENEMIES).map(async ([id,config])=>
        [id,await Promise.all([config.model,config.idle,config.reaction,config.attack,config.death,config.spell,config.throw].map(loadEnemyAsset))])));
      if(this.disposed)return;
      this.enemySources=enemySources;this.heroProfile=profile;
      this.hero=makeActor(heroSources[0],1.85);this.hero.root.position.set(0,0,13);
      this.heroCameraFade=createHeroCameraFade(this.hero.model,this.hero.visualHeight,this.resources);
      addAction(this.hero,'run',heroSources[0].animations[0]);
      addAction(this.hero,'shot',heroSources[1].animations[0],false);
      addAction(this.hero,'idle',heroSources[2].animations[0]);
      const kickClip=profile.id==='original'?heroSources[3].animations[0]:retargetFootClip(heroSources[3].animations[0],heroSources[3].scene,this.hero.model);
      addAction(this.hero,'kick',kickClip,false);
      this.hero.model.traverse(node=>{if(node.isBone&&/RightHand$/.test(node.name))this.hero.hand=node;});
      this.scene.add(this.hero.root);this.room.addContactShadow(this.hero.root,.55);play(this.hero,'idle',0);
      this.weaponModel=new NeonBloomWeapon();this.weaponModel.setUpgrades(this.economy.upgrades[profile.id]);this.scene.add(this.weaponModel.root);this.weaponModel.setType('pistol');
      await this.startStage(startStageIndex);
    }catch(error){console.error('NeonBloom assets',error);this.state.phase='error';this.state.notice='No se pudieron cargar los modelos: '+error.message;this.emit();}
  }
  async startStage(index) {
    await this.showLoading(index,2,index===3?'Preparando tu vehículo y su interior…':'Preparando el equipo y los suministros…');
    if(this.disposed)return;
    this.soundtrack.playStage(index);
    if(index===0&&!this.vendor)await this.prepareVendor();
    if(index===3&&(!this.vehicle||this.vehicleHero!==this.heroProfile.id)){
      this.state.phase='loading';this.state.notice='Preparando Buenos Aires y tu veh\u00edculo...';this.emit();
      try{
        const profile=CITY_VEHICLES[this.heroProfile.id];
        const [source,parkedSource]=await Promise.all([this.loadAsset(profile.model),this.loadAsset(profile.parkedModel)]);
        if(this.disposed)return;
        this.vehicle?.root.removeFromParent();this.parkedVehicle?.root.removeFromParent();
        this.vehicle=makeActor(source,2.35,profile.scale,3.5);
        this.vehicle.orientation.rotation.y=profile.headingOffset;this.vehicle.root.name=profile.name;
        if(source.animations?.[0])this.vehicle.mixer.clipAction(inPlace(source.animations[0])).play();
        this.parkedVehicle=makeActor(parkedSource,2.35,profile.parkedScale,3.5);
        this.parkedVehicle.orientation.rotation.y=-Math.PI/2;this.parkedVehicle.root.name=profile.name+' / ESTACIONADO';
        const size=new THREE.Box3().setFromObject(this.parkedVehicle.orientation).getSize(new THREE.Vector3());
        this.vehicleHalfWidth=size.x/2;this.vehicleHalfLength=size.z/2;
        this.scene.add(this.vehicle.root,this.parkedVehicle.root);this.vehicleHero=this.heroProfile.id;
        const cabinModule=await (this.heroProfile.id==='zombie'?import('../neonkart/ZombieCockpit.js'):this.heroProfile.id==='icecream'?import('../neonkart/IceCreamCockpit.js'):import('../neonkart/KartCockpit.js'));
        if(this.disposed)return;
        this.cockpit?.dispose();
        const Cabin=cabinModule.ZombieCockpit||cabinModule.IceCreamCockpit||cabinModule.KartCockpit;
        this.cockpit=new Cabin(this.scene,this.renderer);
        if(this.heroProfile.id==='fast'){
          this.cockpit.root.name='Deportivo amarillo / interior';
          this.cockpit.materials.cyan.color.set('#ffe063');
          this.cockpit.materials.amber.color.set('#fbbd53');
        }
      }catch(error){console.error('NeonBloom vehicle',error);this.state.phase='error';this.state.notice='No se pudo cargar el veh\u00edculo: '+error.message;this.emit();return;}
    }
    await this.showLoading(index,3,'Preparando '+STAGES[index].name.toLocaleLowerCase('es-AR')+'…');
    if(this.disposed)return;
    if(index===3&&!this.cityKart){
      try{
        const source=await this.loadAsset(CITY_KART_URL);
        if(this.disposed)return;
        this.cityKart=new NeonBloomCityKart(this.scene,source,{
          onAttack:point=>this.hurtPlayer(16,point,'kart'),
          onHit:(point,dx,dz)=>{this.ballistics.sparks.add(point.x,1.1,point.z,dx,.2,dz,.22,.5,0xffbd68);this.emit();},
          onDefeat:(point,dx,dz)=>{
            this.ballistics.blood.runover(point.x,1.1,point.z,dx,dz,.85);
            this.burst(point.x,point.z,0xffbc68,18);
            this.burst(point.x,point.z,0x7cf166,10);
            this.blast(point.x,point.z,3.1,4);
            if(Math.hypot(this.hero.root.position.x-point.x,this.hero.root.position.z-point.z)<2.8)this.hurtPlayer(12,point,'kart');
            this.awardPoints(450,'KART ZOMBI DESTRUIDO');sound('rocket',this.audio);this.emit();
          }
        });
      }catch(error){console.error('NeonBloom city kart',error);this.state.phase='error';this.state.notice='No se pudo cargar el kart zombi: '+error.message;this.emit();return;}
    }
    let createBloomBuenosAires=null;
    if(index===3&&!this.city){
      this.state.phase='loading';this.state.notice='Preparando la avenida de Buenos Aires...';this.emit();
      try{({createBloomBuenosAires}=await import('./NeonBloomBuenosAires.js'));}
      catch(error){console.error('NeonBloom city',error);this.state.phase='error';this.state.notice='No se pudo cargar Buenos Aires: '+error.message;this.emit();return;}
      if(this.disposed)return;
    }
    this.clearDynamic();this.vehicleUnlocked=false;this.placedWaves.clear();this.gateOpen=index===1;this.step='fight';this.comboKills=0;this.comboTimer=0;
    this.state.stage=index;this.state.wave=0;this.state.vendorOpen=false;this.state.hp=Math.min(this.maxHp(),this.state.hp+20);
    this.state.ammo.shotgun+=index?8:0;this.state.ammo.rocketLauncher+=index?2:0;
    if(index)for(const [id,amount] of [['grenade',2],['flamethrower',30],['machineGun',45],['laser',12]])if(this.economy.upgrades[this.state.hero]?.[id])this.state.ammo[id]+=amount;
    if(this.vendor)this.vendor.root.visible=index===0;
    this.state.phase='playing';this.room.setStage(index);this.coins.setStage(index);
    this.camera.far=index===4?340:index===3?245:index===2?180:90;this.camera.updateProjectionMatrix();
    const graveyard=index===2,urban=index===3,boca=index===4;
    this.room.root.visible=!(graveyard||urban||boca);
    for(const light of this.restaurantLights)light.visible=!(graveyard||urban||boca);
    if(graveyard){
      if(!this.cemetery){
        this.cemetery=createBloomCemetery(this.scene,this.renderer,this.combatProps,{
          onAttack:point=>this.hurtPlayer(11,point,'plant'),
          onHit:(point,damage)=>this.ballistics.blood.hit(point.x,point.y,point.z,0,1,Math.min(1.1,.5+damage*.06)),
          onDefeat:(point,plant)=>{this.awardPoints(120,'PLANTA CARNIVORA');this.burst(plant.x,plant.z,0x83ea6f,8);sound('orb',this.audio);this.emit();}
        });
        for(const [id,item] of this.cemetery.objects)this.room.objects.set(id,item);
        for(const [id,item] of this.cemetery.barrels)this.room.barrels.set(id,item);
      }
      this.cemetery.setActive(true);this.cemetery.reset();
    }else this.cemetery?.setActive(false);
    if(urban){
      if(!this.city){
        this.city=createBloomBuenosAires(this.scene,this.renderer,this.combatProps,{
          onDamage:(kind,point)=>this.hurtPlayer(kind==='tire'?(this.driving?11:16):(this.driving?7:11),point,kind),
          onDefeat:(kind,point)=>{this.awardPoints(kind==='tire'?90:45,kind==='tire'?'RUEDA DESTRUIDA':'PALOMA ELIMINADA');if(kind==='tire')this.hitEffects.hit(point,{x:0,z:1},1,false,'tire');sound('orb',this.audio);this.emit();},
          onCue:type=>sound(type,this.audio)
        });
        for(const [id,item] of this.city.objects)this.room.objects.set(id,item);
        for(const [id,item] of this.city.barrels)this.room.barrels.set(id,item);
      }
      this.city.setActive(true);this.city.reset();this.vehicle.root.visible=false;this.parkedVehicle.root.visible=true;this.parkedVehicle.root.position.set(20,0,-25);this.parkedVehicle.root.rotation.y=0;
    }else{this.city?.setActive(false);if(this.vehicle)this.vehicle.root.visible=false;if(this.parkedVehicle)this.parkedVehicle.root.visible=false;}
    if(boca){
      if(!this.caminito){
        this.caminito=createBloomCaminito(this.scene,this.renderer,this.combatProps);
        for(const [id,item] of this.caminito.objects)this.room.objects.set(id,item);
      }
      this.caminito.setActive(true);this.caminito.reset();
    }else this.caminito?.setActive(false);
    this.driving=false;this.vehicleSpeed=0;this.runovers=0;this.cockpit?.reset();this.hero.root.visible=true;this.weaponModel.root.visible=true;
    const bocaStart=boca?caminitoPoint(0):null;
    this.hero.root.position.set(boca?bocaStart.x:urban?20:graveyard?-125:0,0,boca?bocaStart.z:urban?88:graveyard?12:index===1?46:13);
    this.hero.heading=boca?bocaStart.heading:index===1?Math.PI:0;
    this.hero.root.rotation.y=this.hero.heading;this.lookPitch=0;this.orbitYaw=0;this.mouseAim=null;
    this.cooldown=this.kickCooldown=this.invincible=0;this.cameraArmLength=null;this.updateCamera(0,0);
    this.spawnWave();this.emit();
  }
  placeWave(wave, prepared = false) {
    const stage = STAGES[this.state.stage], kinds = stage.waves[wave], zone = stage.zones[wave];
    const members=kinds.map(entry=>{
      const config=typeof entry==='string'?{kind:entry}:entry;
      return {...config,radius:config.kind==='giant'?2.1:config.boss?1.25:ENEMIES[config.kind].radius};
    });
    const occupied=this.enemies.filter(enemy=>enemy.hp>0).map(enemy=>({x:enemy.root.position.x,z:enemy.root.position.z,radius:enemy.kind==='giant'?2.1:enemy.radius}));
    const positions=scatterWavePositions(zone,this.hero.root.position,members,{stage:this.state.stage,prepared,occupied});
    this.placedWaves.add(wave);
    kinds.forEach((entry,i) => {
      const config = typeof entry === 'string' ? {kind:entry} : entry;
      this.spawnEnemy(config.kind,i,kinds.length,positions[i],Boolean(config.boss),wave,false);
    });
  }
  prepareNextWave() {
    const stage = STAGES[this.state.stage], next = this.state.wave+1;
    if ((this.state.stage===3||this.state.stage===4)||next >= stage.waves.length || waveDestination(this.state.stage,this.state.wave,stage.waves.length-1) !== 'next') return;
    if (!this.placedWaves.has(next)) this.placeWave(next,true);
  }
  spawnWave(){
    this.step='fight';this.waveDelay=0;
    const stage=STAGES[this.state.stage],kinds=stage.waves[this.state.wave];
    const wasWaiting=this.placedWaves.has(this.state.wave);
    if(!wasWaiting)this.placeWave(this.state.wave);
    if(this.state.stage===3&&this.state.wave===1)this.cityKart?.spawn(1,21,4);
    for(const enemy of this.enemies)if(enemy.wave===this.state.wave&&enemy.hp>0){
      enemy.awake=wasWaiting;
      if(enemy.awake&&!enemy.spawning)play(enemy,'walk',.12);else play(enemy,'idle',.12);
    }
    this.prepareNextWave();
    const bossEntry=kinds.find(k=>k.boss);
    this.tell(bossEntry?.kind==='giant'?'JEFE FINAL / GIGANTE DE RECOLETA':bossEntry?'EL ENCARGADO / CUIDADO CON SU GOLPE':this.state.stage===3&&this.state.wave===1?'KART ZOMBI / ESQUIVA LA EMBESTIDA':'OLEADA '+(this.state.wave+1)+' / '+stage.waves.length);
    sound('orb',this.audio);this.emit();
  }
  alertWave(){
    // One sighting or gunshot calls the entire active wave into the fight.
    // Prepared later waves stay idle until their own stage begins.
    for(const enemy of this.enemies){
      if(enemy.wave!==this.state.wave||enemy.hp<=0||enemy.awake)continue;
      enemy.awake=true;if(!enemy.spawning)play(enemy,'walk',.12);
    }
  }
  spawnEnemy(kind,index,count,position=null,boss=false,wave=this.state.wave,awake=true) {
    const config=ENEMIES[kind],src=this.enemySources[kind];
    const actor=makeActor(src[0],config.height,boss?(config.bossScale??1.35):1,config.maxWidth);
    const p=position||spawnPositions(STAGES[this.state.stage].zones[wave],this.hero.root.position)[index%6];
    actor.root.position.set(p.x,0,p.z);
    const clip=index=>config.retarget&&[1,2,4].includes(index)
      ?retargetFootClip(src[index].animations[0],src[index].scene,actor.model):src[index].animations[0];
    addAction(actor,'walk',clip(0));addAction(actor,'idle',clip(1));
    addAction(actor,'reaction',clip(2),false);
    addAction(actor,'attack',clip(3),false);addAction(actor,'death',clip(4),false);
    if(src[5]){addAction(actor,'spell',clip(5),false);this.earthSpells??=new NeonBloomEarthSpell(this.scene);}
    if(src[6])addAction(actor,'throw',clip(6),false);
    actor.kind=kind;actor.boss=boss;actor.wave=wave;actor.awake=awake;
    const giant=kind==='giant';
    actor.bossName=giant?config.name:'EL ENCARGADO';
    if(giant){
      // A local, shadow-free fill keeps the textured silhouette readable under the moon.
      actor.bossLight=new THREE.PointLight(0xc5f4dd,42,10,2);
      actor.bossLight.position.set(0,3.5,-2.7);actor.root.add(actor.bossLight);
    }
    actor.hp=giant?config.hp:boss?36:config.hp+this.state.stage;actor.maxHp=actor.hp;
    actor.damage=giant?config.damage:boss?(config.bossDamage??22):config.damage+this.state.stage*2;
    actor.speed=config.speed*(boss?.86:1+this.state.stage*.1);actor.points=giant?config.points:boss?700:config.points;
    actor.spellCooldown=2;actor.castTime=0;actor.attackRecovery=0;
    const melee=(boss&&config.bossMelee)||config.melee;
    actor.attackInterval=melee?.interval??(boss?2.6:kind==='fat'?2.15:1.45);
    actor.meleeWindup=melee?.windup??(giant?.85:boss?.95:kind==='fat'?.85:.65);
    actor.meleeRecovery=melee?.recovery??(giant?.45:0);
    actor.attackDuration=melee?actor.meleeWindup+actor.meleeRecovery:null;
    actor.meleeRange=giant?3.25:boss?2.85:1.95;actor.meleeStart=giant?2.45:boss?2.1:1.45;
    actor.cooldown=.5+index*.2;actor.stun=0;actor.reactionTime=0;actor.deadTime=0;actor.deathGrounded=false;
    actor.throwCooldown=(kind==='woman'?2.6:2.1)+index*.55;actor.throwWindup=0;actor.throwDuration=kind==='woman'?1.15:1.1;actor.throwProxy={holder:actor.root,attack:{elapsed:0}};
    actor.radius=giant?config.radius:boss?.9:config.radius;actor.attackWindup=0;
    actor.walkRate=src[0].animations[0].duration/(kind==='fat'?3.4:2.6);
    play(actor,awake?'walk':'idle',0);
    actor.attackRing=new THREE.Mesh(this.attackGeometry,this.attackMaterial);actor.attackRing.rotation.x=-Math.PI/2;
    actor.attackRing.position.y=.035;actor.attackRing.visible=false;actor.root.add(actor.attackRing);
    actor.contactShadow=this.room.addContactShadow(actor.root,actor.radius);this.enemies.push(actor);this.scene.add(actor.root);
    play(actor,'idle',0);this.spawnEffects.begin(actor,index);
  }
  toggleView(){this.setView(this.state.view==='first'?'third':'first');}
  setView(mode){
    if(!this.hero||!this.weaponModel||!['third','first'].includes(mode)||mode===this.state.view)return;
    if(this.driving){
      this.state.view=mode;this.lookPitch=0;this.orbitYaw=0;this.dragPoint=null;
      this.updateCamera(0,0);this.emit();return;
    }
    this.state.view=mode;this.mouseAim=null;this.dragPoint=null;this.lookPitch=0;this.orbitYaw=0;
    if(mode==='first'){
      this.hero.orientation.visible=false;
      this.camera.add(this.weaponModel.root);
      this.weaponModel.poseFirstPerson(0,0);
    }else{
      if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock?.();
      this.scene.add(this.weaponModel.root);
      this.hero.orientation.visible=true;
    }
    this.updateCamera(0,0);this.emit();
  }
  updateCamera(dt,speed){
    this.runoverEffects.setView(this.driving&&this.state.view==='first');
    if(this.driving){
      const p=this.hero.root.position,h=this.hero.heading,interior=this.state.view==='first';
      this.vehicle.root.visible=!interior;this.cockpit.root.visible=interior;
      this.cockpit.update(dt,p,h,{speed:this.vehicleSpeed,steering:this.driveSteer,throttle:this.vehicleSpeed>.2,brake:this.vehicleSpeed<-.2,health:Math.max(1,Math.ceil(this.state.hp/25)),maxHealth:4,lap:1});
      const forward=new THREE.Vector3(-Math.sin(h),0,-Math.cos(h));
      if(interior){
        const seat=this.cockpit.seat||{x:0,y:1.5,z:.3};
        this.camera.position.set(p.x+Math.cos(h)*seat.x+Math.sin(h)*seat.z,p.y+seat.y,p.z-Math.sin(h)*seat.x+Math.cos(h)*seat.z);
        this.camera.rotation.set(this.lookPitch-.065,h+this.orbitYaw,0,'YXZ');
      }else{
        const offset=forward.clone().multiplyScalar(-Math.max(4.4,this.orbitDistance+.4));
        offset.applyAxisAngle(new THREE.Vector3(0,1,0),this.orbitYaw);
        const follow=new THREE.Vector3(p.x+offset.x,p.y+4.55,p.z+offset.z);
        this.camera.position.lerp(follow,dt?Math.min(1,dt*5):1);
        this.camera.lookAt(p.x+forward.x*7,1.45+this.lookPitch*3,p.z+forward.z*7);
      }
      const fov=interior?70+Math.min(Math.abs(this.vehicleSpeed),44)*.12:65;
      if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}
      return;
    }
    const first=this.state.view==='first';
    const rotation=new THREE.Euler(this.lookPitch,this.hero.heading+(first?0:this.orbitYaw),0,'YXZ');
    const eye=new THREE.Vector3(this.hero.root.position.x,1.52,this.hero.root.position.z);
    this.camera.rotation.copy(rotation);this.camera.position.copy(eye);
    if(first){this.camera.position.y+=Math.sin(this.walkClock*2.8)*Math.min(.025,speed*.004);}
    else{
      const height=.65+Math.max(0,this.orbitDistance-4.4)*.27;
      const offset=new THREE.Vector3(.7,height,this.orbitDistance).applyEuler(rotation);
      this.camera.position.add(offset);
      const desired=this.camera.position.clone();
      const clipped=constrainCamera(eye,desired,this.arenaOptions());
      const safeDistance=eye.distanceTo(clipped);
      // Pull in immediately at a wall; ease back out so crossing a doorway
      // cannot release the entire camera arm in one frame.
      const arm=this.cameraArmLength===null||!dt?safeDistance
        :Math.min(safeDistance,THREE.MathUtils.damp(this.cameraArmLength,safeDistance,7,dt),this.cameraArmLength+6*dt);
      this.cameraArmLength=arm;
      this.camera.position.copy(eye).addScaledVector(desired.sub(eye).normalize(),arm);
    }
    // Widen the view only when a wall/floor stops the camera from reaching
    // its requested distance. The camera remains inside the restaurant.
    const actual=this.camera.position.distanceTo(eye);
    const requested=first?actual:Math.hypot(.7,.65+Math.max(0,this.orbitDistance-4.4)*.27,this.orbitDistance);
    const fov=first?76:Math.min(92,2*THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(65)/2)*Math.max(1,requested/Math.max(actual,.1)))));
    if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}
    this.heroCameraFade?.update(actual,fov,first,dt);
  }
  selectWeapon(type){if(!WEAPONS[type]||(ADVANCED_WEAPON_IDS.includes(type)&&!this.economy.upgrades[this.state.hero]?.[type]))return;this.state.weapon=type;this.weaponModel?.setType(type);this.emit();}
  aimDirection(){
    if(this.state.view==='third'&&this.mouseAim){
      const dx=this.mouseAim.x-this.hero.root.position.x,dz=this.mouseAim.z-this.hero.root.position.z;
      if(Math.hypot(dx,dz)>.4)return new THREE.Vector2(dx,dz).normalize();
    }
    return new THREE.Vector2(-Math.sin(this.hero.heading),-Math.cos(this.hero.heading));
  }
  birdAim(range){
    if(this.state.stage!==3||!this.city?.hazards.active)return null;
    this.camera.updateMatrixWorld(true);
    const ray=this.mouseRay||new THREE.Ray(this.camera.position.clone(),this.camera.getWorldDirection(new THREE.Vector3()));
    const origin=this.hero.root.position.clone();origin.y+=1.3;
    const target=this.city.hazards.aimBird(ray,origin,range);
    if(target&&projectileBlocked({x:target.x,z:target.z,prevX:origin.x,prevZ:origin.z},this.arenaOptions()))return null;
    return target;
  }
  fire(){
    if(this.driving||this.state.phase!=='playing'||!this.hero||!canFire(this.state.weapon,this.state.ammo,this.cooldown))return;
    const type=this.state.weapon,config=WEAPONS[type],dir=this.aimDirection(),aerial=this.birdAim(config.range||(type==='rocketLauncher'?14:18));
    if(aerial)dir.set(aerial.x-this.hero.root.position.x,aerial.z-this.hero.root.position.z).normalize();
    this.hero.heading=Math.atan2(-dir.x,-dir.y);this.hero.root.rotation.y=this.hero.heading;
    if(config.ammo!==Infinity)this.state.ammo[type]--;
    this.alertWave();
    this.cooldown=config.cooldown;this.hero.actionEnd=.48;play(this.hero,'shot',.07);this.weaponModel.shoot();
    sound(type==='grenade'?'grenadeThrow':type==='rocketLauncher'?'rocket':type==='chainsaw'?'chainsaw':type==='flamethrower'?'flame':type==='laser'?'laser':type==='machineGun'?'machineGun':'shot',this.audio);
    if(type==='laser'){this.firePlasma(dir,config,aerial);this.emit();return;}
    if(type==='chainsaw'||type==='flamethrower'){this.fireCone(type,dir,config,aerial);this.emit();return;}
    for(let i=0;i<config.pellets;i++){
      const a=Math.atan2(dir.x,dir.y)+(config.pellets>1?(i-(config.pellets-1)/2)*.085:0);
      const dx=Math.sin(a),dz=Math.cos(a);
      this.spawnProjectile(type,this.hero.root.position.x+dx*.66,this.hero.root.position.z+dz*.66,dx,dz,config,aerial);
    }
    this.emit();
  }
  firePlasma(dir,config,aerial=null){
    const origin=new THREE.Vector3(),target=new THREE.Vector3(),direction=new THREE.Vector3();
    this.weaponModel.body.updateWorldMatrix(true,false);
    origin.fromArray(this.weaponModel.style.muzzle).applyMatrix4(this.weaponModel.body.matrixWorld);
    const hero=this.hero.root.position;
    if(aerial)target.copy(aerial);
    else if(this.state.view==='first'){
      this.camera.updateMatrixWorld(true);this.camera.getWorldDirection(direction);
      target.copy(this.camera.position).addScaledVector(direction,config.range);
    }else target.set(hero.x+dir.x*config.range,1.3,hero.z+dir.y*config.range);
    direction.copy(target).sub(origin).normalize();
    const trace=tracePlasmaBeam(origin,direction,config.range,this.arenaOptions());
    const end=new THREE.Vector3(trace.end.x,trace.end.y,trace.end.z);
    const damage=config.damage*heroWeaponFactor(this.heroProfile);
    const segment={prevX:origin.x,prevY:origin.y,prevZ:origin.z,x:end.x,y:end.y,z:end.z,
      dx:direction.x,dy:direction.y,dz:direction.z,radius:config.beamRadius,damage,hit:new Set(),mesh:{position:end}};
    if(trace.length>.01){
      for(const enemy of this.enemies)if(enemy.hp>0&&!enemy.spawning&&!projectileBlocked({x:enemy.root.position.x,z:enemy.root.position.z,prevX:origin.x,prevZ:origin.z},this.arenaOptions())&&projectileHits({x:enemy.root.position.x,z:enemy.root.position.z,radius:enemy.radius,minY:0,maxY:enemy.visualHeight},segment)){
        const dx=end.x-origin.x,dz=end.z-origin.z;
        const t=THREE.MathUtils.clamp(((enemy.root.position.x-origin.x)*dx+(enemy.root.position.z-origin.z)*dz)/Math.max(.0001,dx*dx+dz*dz),0,1);
        const hit={x:origin.x+dx*t,y:origin.y+(end.y-origin.y)*t,z:origin.z+dz*t};
        this.hitEnemy(enemy,damage,direction.x,direction.z,hit);this.ballistics.impact(hit.x,hit.y,hit.z,'laser',direction.x,direction.z);
      }
      if(this.state.stage===3&&this.cityKart?.alive&&this.cityKart.projectileHit(segment))this.cityKart.hit(damage,direction.x,direction.z);
      for(const barrel of this.room.barrels.values())if(!barrel.spent&&barrel.stage===this.state.stage&&!projectileBlocked({x:barrel.x,z:barrel.z,prevX:origin.x,prevZ:origin.z},this.arenaOptions())&&projectileHits({...barrel,minY:0,maxY:1.2},segment))this.hitBarrel(barrel,damage);
      if(this.state.stage===3)while(this.city?.hazards.hitProjectile(segment)){/* A single beam can cross multiple aerial targets. */}
      if(this.state.stage===2)while(this.cemetery?.plants.hitProjectile(segment)){/* The beam can pass through several traps. */}
    }
    this.plasmaBeam.fire(origin,end,config.beamRadius,trace.blocked);
    if(trace.blocked)this.ballistics.impact(end.x,end.y,end.z,'laser',direction.x,direction.z);
  }
  fireCone(type,dir,config,aerial=null){
    const source=this.hero.root.position,flame=type==='flamethrower',range=config.range;
    const factor=heroWeaponFactor(this.heroProfile),point=new THREE.Vector3(source.x,1.3,source.z);
    const direction=aerial?aerial.clone().sub(point).normalize():new THREE.Vector3(dir.x,0,dir.y);
    const withinElevation=(x,y,z)=>!aerial||new THREE.Vector3(x,y,z).sub(point).normalize().dot(direction)>(flame?.48:.68);
    for(const enemy of this.enemies)if(enemy.hp>0&&!enemy.spawning){
      const dx=enemy.root.position.x-source.x,dz=enemy.root.position.z-source.z,d=Math.hypot(dx,dz);
      if(d<range+enemy.radius&&withinElevation(enemy.root.position.x,Math.min(1.3,enemy.visualHeight*.5),enemy.root.position.z)&&(dx*dir.x+dz*dir.y)/Math.max(.01,d)>(flame?.48:.68))
        this.hitEnemy(enemy,config.damage*factor,dx/Math.max(.01,d),dz/Math.max(.01,d));
    }
    for(const barrel of this.room.barrels.values())if(!barrel.spent&&barrel.stage===this.state.stage){
      const dx=barrel.x-source.x,dz=barrel.z-source.z,d=Math.hypot(dx,dz);
      if(d<range&&withinElevation(barrel.x,.7,barrel.z)&&(dx*dir.x+dz*dir.y)/Math.max(.01,d)>(flame?.48:.68))this.hitBarrel(barrel,config.damage);
    }
    if(this.state.stage===3&&this.cityKart?.alive){
      const kart=this.cityKart.root.position,dx=kart.x-source.x,dz=kart.z-source.z,d=Math.hypot(dx,dz);
      if(d<range+this.cityKart.radius&&(dx*dir.x+dz*dir.y)/Math.max(.01,d)>(flame?.48:.68))this.cityKart.hit(config.damage*factor,dir.x,dir.y);
    }
    if(this.state.stage===3)this.city?.hazards.hitCone(point,direction,range,flame?.48:.68,config.damage*factor);
    if(this.state.stage===2)this.cemetery?.plants.hitCone(point,direction,range,flame?.48:.68,config.damage*factor);
    if(flame)this.flameStream.pulse(range,aerial);
    else this.ballistics.sparks.add(source.x+dir.x*1.5,1.05,source.z+dir.y*1.5,dir.x,.1,dir.y,.15,.42,0xffd28e);
  }
  spawnProjectile(type,x,z,dx,dz,config,aerial=null) {
    const orb=type==='orb',rocket=type==='rocketLauncher',grenade=type==='grenade';
    const height=orb?1.15:rocket?1.35:grenade?1.38:1.28;
    let dy=0;
    if(aerial){const slope=(aerial.y-height)/Math.max(.1,Math.hypot(aerial.x-x,aerial.z-z));
      const flat=1/Math.sqrt(1+slope*slope);dx*=flat;dz*=flat;dy=slope*flat;}
    const mesh=this.ballistics.create(type,dx,dz);mesh.rotation.order='YXZ';mesh.rotation.x=Math.atan2(dy,Math.hypot(dx,dz));
    mesh.position.set(x,height,z);
    // Blend the drawn round from the actual barrel into the existing collision path.
    // This keeps spread, range and damage unchanged in either camera view.
    const muzzleOffset=new THREE.Vector3();
    if(!orb&&this.weaponModel){
      this.weaponModel.body.updateWorldMatrix(true,false);
      muzzleOffset.fromArray(this.weaponModel.style.muzzle).applyMatrix4(this.weaponModel.body.matrixWorld).sub(mesh.position);
      mesh.position.add(muzzleOffset);
    }
    let visual=null;if(orb){visual=this.orbVisual.create();visual.scale.setScalar(.3);visual.position.copy(mesh.position);this.scene.add(visual);}
    this.projectiles.push({type,x,z,dx,dz,dy,mesh,visual,muzzleOffset,height,y:height,prevY:height,radius:rocket ? .4 : grenade ? .38 : orb ? .55 : type==='laser'?.22:.17,damage:config.damage*heroWeaponFactor(this.heroProfile)*(type==='shotgun'&&this.economy.upgrades[this.heroProfile.id].shotgunPower?1.35:type==='rocketLauncher'&&this.economy.upgrades[this.heroProfile.id].rocketPower?1.4:1),speed:config.speed,range:config.range|| (orb?13:rocket?14:18),travel:0,aoe:config.radius||0,hit:new Set()});
  }
  kick(){
    if(this.driving||this.state.phase!=='playing'||this.kickCooldown>0)return;
    this.kickCooldown=.65;this.hero.actionEnd=.48;play(this.hero,'kick',.07);sound('kick',this.audio);
    const dir=this.aimDirection();this.hero.heading=Math.atan2(-dir.x,-dir.y);this.hero.root.rotation.y=this.hero.heading;
    for(const enemy of this.enemies)if(enemy.hp>0){
      const dx=enemy.root.position.x-this.hero.root.position.x,dz=enemy.root.position.z-this.hero.root.position.z;
      const distance=Math.hypot(dx,dz);if(distance<2.35&&(dx*dir.x+dz*dir.y)/Math.max(.1,distance)>.35)this.hitEnemy(enemy,2.2,dx/Math.max(.01,distance),dz/Math.max(.01,distance));
    }
    if(this.state.stage===3&&this.cityKart?.alive){
      const kart=this.cityKart.root.position,dx=kart.x-this.hero.root.position.x,dz=kart.z-this.hero.root.position.z,d=Math.hypot(dx,dz);
      if(d<2.35+this.cityKart.radius&&(dx*dir.x+dz*dir.y)/Math.max(.01,d)>.35)this.cityKart.hit(2.2,dir.x,dir.y);
    }
    if(this.state.stage===3)this.city?.hazards.hitCone(new THREE.Vector3(this.hero.root.position.x,1.1,this.hero.root.position.z),new THREE.Vector3(dir.x,0,dir.y),2.35,.35,2.2);
    if(this.state.stage===2)this.cemetery?.plants.hitCone(new THREE.Vector3(this.hero.root.position.x,1.1,this.hero.root.position.z),new THREE.Vector3(dir.x,0,dir.y),2.35,.35,2.2);
    for(const barrel of this.room.barrels.values())if(!barrel.spent&&barrel.stage===this.state.stage){
      const dx=barrel.x-this.hero.root.position.x,dz=barrel.z-this.hero.root.position.z,d=Math.hypot(dx,dz);
      if(d<2.3&&(dx*dir.x+dz*dir.y)/Math.max(.01,d)>.35)this.hitBarrel(barrel,2);
    }
  }
  orb(){
    if(this.driving||this.state.phase!=='playing'||this.orbCooldown>0)return;
    this.alertWave();this.orbCooldown=8;const dir=this.aimDirection(),aerial=this.birdAim(13);
    if(aerial)dir.set(aerial.x-this.hero.root.position.x,aerial.z-this.hero.root.position.z).normalize();
    this.hero.heading=Math.atan2(-dir.x,-dir.y);this.hero.root.rotation.y=this.hero.heading;
    this.spawnProjectile('orb',this.hero.root.position.x+dir.x*.7,this.hero.root.position.z+dir.y*.7,dir.x,dir.y,{damage:3.2,speed:11,radius:1.8},aerial);
    this.hero.actionEnd=.5;play(this.hero,'shot',.05);sound('orb',this.audio);this.emit();
  }
  burst(x,z,color=0xffdd98,count=12){
    for(let i=0;i<count;i++){
      const angle=i*2.399,mesh=new THREE.Mesh(new THREE.OctahedronGeometry(.06+(i%3)*.027),new THREE.MeshBasicMaterial({color,transparent:true,opacity:1}));
      mesh.position.set(x,.6+(i%4)*.21,z);this.scene.add(mesh);
      this.effects.push({mesh,vx:Math.cos(angle)*(1.3+i%3),vy:2+(i%4)*.4,vz:Math.sin(angle)*(1.3+i%3),life:.65});
    }
  }
  hurtPlayer(damage,source=null,kind='body'){
    if(this.invincible>0||this.state.phase!=='playing')return;
    this.state.hp=Math.max(0,this.state.hp-damage*heroDamageTakenFactor(this.heroProfile)*(this.economy.upgrades[this.heroProfile.id].armor ? .82 : 1)*(this.economy.upgrades[this.heroProfile.id].armorHeavy ? .84 : 1));this.state.damageFlash++;this.invincible=.75;this.comboKills=0;this.comboTimer=0;
    const p=this.hero.root.position,h=this.hero.heading;
    let dx=(source?.x??p.x-Math.sin(h))-p.x,dz=(source?.z??p.z-Math.cos(h))-p.z;
    const length=Math.hypot(dx,dz);
    if(length>.001){dx/=length;dz/=length;}else{dx=-Math.sin(h);dz=-Math.cos(h);}
    const side=dx*Math.cos(h)-dz*Math.sin(h),front=-dx*Math.sin(h)-dz*Math.cos(h);
    const radius=this.driving?Math.abs(side)*this.vehicleHalfWidth+Math.abs(front)*this.vehicleHalfLength:.42;
    const point=new THREE.Vector3(p.x+dx*radius,p.y+(this.driving ? .85 : this.hero.visualHeight*.62),p.z+dz*radius);
    const first=this.state.view==='first';
    if(first){
      // Keep close-camera sparks low and to the struck side, clear of the crosshair.
      this.camera.updateMatrixWorld(true);
      point.set((side<0?-1:1)*.36,-.3,-1.1).applyMatrix4(this.camera.matrixWorld);
    }
    this.hitEffects.hit(point,{x:dx,z:dz},damage/18,first,kind);sound('damage',this.audio);
    if(this.state.hp<=0){
      this.state.phase='dead';this.keys.clear();this.touch.clear();this.pointerDown=false;this.dragPoint=null;
      if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock?.();
      this.tell('NEONBOY CAY\u00d3');
    }this.emit();
  }
  hitBarrel(barrel,damage){
    if(barrel.spent||barrel.stage!==this.state.stage)return;
    barrel.hp-=damage;if(barrel.hp>0){this.burst(barrel.x,barrel.z,0xffc265,5);return;}
    barrel.spent=true;barrel.root.visible=false;this.awardPoints(50,'BARRIL DESTRUIDO');
    this.blast(barrel.x,barrel.z,4.3,6);
    if(Math.hypot(this.hero.root.position.x-barrel.x,this.hero.root.position.z-barrel.z)<3.2)this.hurtPlayer(18,barrel);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1,40),new THREE.MeshBasicMaterial({color:0xffba66,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;ring.position.set(barrel.x,.1,barrel.z);this.scene.add(ring);
    this.effects.push({mesh:ring,vx:0,vy:0,vz:0,life:.65,shockwave:true});sound('rocket',this.audio);this.emit();
  }
  castEarthSpell(enemy){
    if(enemy.hp<=0||enemy.spawning||enemy.wave!==this.state.wave)return;
    enemy.castTime=EARTH_SPELL.windup+.75;enemy.spellCooldown=EARTH_SPELL.cooldown;
    enemy.cooldown=Math.max(enemy.cooldown,enemy.castTime+.5);
    play(enemy,'spell',.12);enemy.actions.spell.timeScale=enemy.actions.spell.getClip().duration/enemy.castTime;
    this.earthSpells.cast(enemy,this.hero.root.position);playEarthSpellSound(this.audio);
    this.emit();
  }
  hitEnemy(enemy,damage,dx,dz,impact=null){
    if(enemy.hp<=0||enemy.spawning)return;
    enemy.hp-=damage;
    if(enemy.wave===this.state.wave)this.alertWave();
    const armored=enemy.kind==='giant';
    // The giant takes full weapon damage, but bullets cannot stunlock or push him.
    enemy.reactionTime=armored?0:enemy.kind==='fat'?1.15:enemy.kind==='andre'?.85:.7;
    enemy.stun=enemy.reactionTime;
    if(!armored){enemy.attackWindup=0;enemy.attackRing.visible=false;enemy.throwWindup=0;this.stones.cancelCharge(enemy.throwProxy);this.fireBombs.cancelCharge(enemy.throwProxy);}
    const push=armored?0:.3;
    const p=moveInArena(enemy.root.position,{x:enemy.root.position.x+dx*push,z:enemy.root.position.z+dz*push},this.arenaOptions());
    enemy.root.position.x=p.x;enemy.root.position.z=p.z;
    this.ballistics.blood.hit(impact?.x??p.x-dx*enemy.radius*.7,
      impact?.y??Math.min(1.65,enemy.visualHeight*.55),impact?.z??p.z-dz*enemy.radius*.7,
      dx,dz,enemy.hp<=0?1.7:Math.min(1.3,.75+damage*.15));
    if(enemy.hp<=0){
      enemy.hp=0;enemy.deadTime=3.2;enemy.attackWindup=0;enemy.throwWindup=0;this.stones.cancelCharge(enemy.throwProxy);this.fireBombs.cancelCharge(enemy.throwProxy);enemy.castTime=0;enemy.attackRing.visible=false;this.earthSpells?.cancel(enemy);play(enemy,'death',.08);
      this.comboKills=this.comboTimer>0?this.comboKills+1:1;this.comboTimer=6;
      this.awardPoints(enemy.points,enemy.boss?enemy.bossName:ENEMIES[enemy.kind].name,1+Math.min(3,Math.floor(this.comboKills/3)));
      sound('damage',this.audio);
      if(Math.random()<.3)this.dropPickup(p.x,p.z);this.emit();
    }else if(!armored){
      if(enemy.current==='reaction')enemy.actions.reaction.reset().play();
      else play(enemy,'reaction',.04);
      enemy.actions.reaction.timeScale=enemy.actions.reaction.getClip().duration/enemy.reactionTime;
    }
  }
  runOverEnemy(enemy,dx,dz,speed){
    if(enemy.hp<=0||enemy.spawning)return;
    this.hitEnemy(enemy,enemy.hp+1,dx,dz);
    this.runoverEffects.launch(enemy,dx,dz,speed);
    this.awardPoints(150,'ATROPELLADO');this.runovers++;
    sound('kick',this.audio);
  }
  dropPickup(x,z){
    const type=this.state.hp<45&&Math.random()<.6?'health':Math.random()<.7?'shotgun':'rocketLauncher';
    const mesh=this.combatProps.pickup(type);
    mesh.position.set(x,.2,z);this.scene.add(mesh);this.pickups.push({mesh,type,age:0});
  }
  blast(x,z,radius,damage,exclude=null,height=1.1,effect=null) {
    if(effect==='grenade'){this.ballistics.grenadeBlast.explode(x,height,z,radius);playGrenadeExplosion(this.audio);}
    else this.ballistics.explode(x,height,z,radius);
    if(this.state.stage===3)this.city?.hazards.hitArea(new THREE.Vector3(x,height,z),radius,damage);
    if(this.state.stage===2)this.cemetery?.plants.hitArea(new THREE.Vector3(x,height,z),radius,damage);
    for(const enemy of this.enemies)if(enemy.hp>0&&enemy!==exclude){
      if(effect==='grenade'&&projectileBlocked({prevX:x,prevZ:z,x:enemy.root.position.x,z:enemy.root.position.z},this.arenaOptions()))continue;
      const dx=enemy.root.position.x-x,dz=enemy.root.position.z-z,d=Math.hypot(dx,dz,Math.max(0,height-enemy.visualHeight));
      if(d<radius)this.hitEnemy(enemy,damage*(1-d/radius*.45),dx/Math.max(.1,d),dz/Math.max(.1,d));
    }
    if(this.state.stage===3&&this.cityKart?.alive){
      const p=this.cityKart.root.position,dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz,Math.max(0,height-1.1));
      if(d<radius+this.cityKart.radius)this.cityKart.hit(damage*(1-d/Math.max(radius,1)*.45),dx/Math.max(.1,d),dz/Math.max(.1,d));
    }
    for(const barrel of this.room.barrels.values())if(!barrel.spent&&barrel.stage===this.state.stage&&(effect!=='grenade'||!projectileBlocked({prevX:x,prevZ:z,x:barrel.x,z:barrel.z},this.arenaOptions()))&&Math.hypot(barrel.x-x,barrel.z-z,Math.max(0,height-1.2))<radius)this.hitBarrel(barrel,damage);
  }
  retry(){
    if(this.state.phase!=='dead')return;
    const stage=this.state.stage;
    this.state.hp=this.maxHp()-20;this.state.ammo=this.startingAmmo();
    this.cooldown=this.orbCooldown=this.kickCooldown=this.invincible=0;
    if(stage===0)this.state.score=0;
    this.startStage(stage);
  }
  pause(){if(this.state.phase==='playing'){if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock?.();this.state.phase='paused';this.emit();}}
  resume(){if(this.state.phase==='paused'){this.state.vendorOpen=false;if(this.vendor)play(this.vendor,'idle');this.state.phase='playing';this.clock.getDelta();this.emit();}}
  returnToMenu(){
    if(this.state.phase==='menu'||this.state.phase==='loading')return;
    if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock?.();
    this.clearDynamic();this.hero?.mixer.stopAllAction();this.hero?.root.removeFromParent();
    this.heroCameraFade?.dispose();this.heroCameraFade=null;
    this.hero=null;this.heroProfile=null;
    this.weaponModel?.dispose();this.weaponModel=null;
    this.cemetery?.setActive(false);this.city?.setActive(false);this.caminito?.setActive(false);this.coins.hide();this.state.vendorOpen=false;if(this.vendor)play(this.vendor,'idle');this.cockpit?.dispose();this.cockpit=null;this.vehicle?.root.removeFromParent();this.parkedVehicle?.root.removeFromParent();this.vehicle=null;this.parkedVehicle=null;this.vehicleHero=null;this.driving=false;this.room.root.visible=true;
    for(const light of this.restaurantLights)light.visible=true;
    this.room.setStage(0);this.placedWaves.clear();this.gateOpen=false;this.step='fight';
    this.keys.clear();this.touch.clear();this.pointerDown=false;this.mouseAim=null;this.dragPoint=null;
    this.cooldown=this.orbCooldown=this.kickCooldown=this.invincible=0;
    this.comboKills=this.comboTimer=this.noticeTimer=this.emitClock=0;
    this.lookPitch=this.orbitYaw=0;this.orbitDistance=4.4;this.walkClock=0;
    this.camera.far=90;this.camera.fov=58;this.camera.updateProjectionMatrix();
    this.camera.position.set(0,4.6,18.2);this.camera.lookAt(0,1.25,7);
    this.state=initialState();this.emit();
  }
  setTouch(code,pressed){pressed?this.touch.add(code):this.touch.delete(code);}
  frame(dt){
    this.runoverEffects.update(this.state.phase==='playing'?dt:0);
    this.room.update(this.state.phase==='playing'?dt:0,this.hero?.root.position,this.step);
    this.caminito?.update(this.state.phase==='playing'?dt:0,this.hero?.root.position,this.step);
    this.cemetery?.update(this.state.phase==='playing'?dt:0,this.hero?.root.position,this.step);
    this.city?.update(this.state.phase==='playing'?dt:0,this.hero?.root.position,this.step);
    if(this.vendor?.root.visible)this.vendor.mixer.update(dt);
    if(this.state.phase==='playing'&&this.hero){
      this.spawnEffects.update(dt);
      this.previousHeroPosition.copy(this.hero.root.position);
      this.noticeTimer=Math.max(0,this.noticeTimer-dt);if(this.noticeTimer===0)this.state.notice='';
      this.comboTimer=Math.max(0,this.comboTimer-dt);if(this.comboTimer===0)this.comboKills=0;
      this.cooldown=Math.max(0,this.cooldown-dt);this.orbCooldown=Math.max(0,this.orbCooldown-dt);
      this.kickCooldown=Math.max(0,this.kickCooldown-dt);this.invincible=Math.max(0,this.invincible-dt);
      const controls=footControls(this.keys);
      const turn=THREE.MathUtils.clamp(controls.turn+Number(this.touch.has('left'))-Number(this.touch.has('right')),-1,1);
      const y=controls.y+Number(this.touch.has('down'))-Number(this.touch.has('up'));
      let speed=0;
      if(this.driving){
        this.vehicle?.mixer.update(dt);this.driveSteer=turn;
        const targetSpeed=y<0?17:y>0?-7:0;
        this.vehicleSpeed=THREE.MathUtils.damp(this.vehicleSpeed,targetSpeed,y?2.4:3.8,dt);
        this.hero.heading+=turn*1.65*dt*Math.min(1,Math.abs(this.vehicleSpeed)/4)*(this.vehicleSpeed<0?-1:1);
        this.hero.root.rotation.y=this.hero.heading;
        const oldX=this.hero.root.position.x,oldZ=this.hero.root.position.z;
        const p=moveInArena(this.hero.root.position,{x:oldX-Math.sin(this.hero.heading)*this.vehicleSpeed*dt,z:oldZ-Math.cos(this.hero.heading)*this.vehicleSpeed*dt},this.arenaOptions());
        this.hero.root.position.x=p.x;this.hero.root.position.z=p.z;
        this.vehicle.root.position.copy(this.hero.root.position);this.vehicle.root.rotation.y=this.hero.heading;
        speed=Math.hypot(p.x-oldX,p.z-oldZ)/Math.max(dt,.001);
        if(speed>4){
          for(const enemy of this.enemies)if(enemy.hp>0&&!enemy.spawning&&enemy.wave===this.state.wave){
            const dx=enemy.root.position.x-p.x,dz=enemy.root.position.z-p.z;
            const side=dx*Math.cos(this.hero.heading)-dz*Math.sin(this.hero.heading);
            const front=-dx*Math.sin(this.hero.heading)-dz*Math.cos(this.hero.heading);
            if(Math.abs(side)<this.vehicleHalfWidth+enemy.radius+.12&&Math.abs(front)<this.vehicleHalfLength+enemy.radius+.12){
              const distance=Math.hypot(p.x-oldX,p.z-oldZ);
              this.runOverEnemy(enemy,(p.x-oldX)/distance,(p.z-oldZ)/distance,speed);
            }
          }
        }
      }else{
        this.hero.heading+=turn*ON_FOOT.turnSpeed*dt;this.hero.root.rotation.y=this.hero.heading;
        const x=controls.x,sprint=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight');
        const velocity=footMotion(x,y,this.hero.heading,sprint,heroSpeedFactor(this.heroProfile)*(this.economy.upgrades[this.heroProfile.id].speed?1.12:1));
        const oldX=this.hero.root.position.x,oldZ=this.hero.root.position.z;
        const p=moveInArena(this.hero.root.position,{x:oldX+velocity.x*dt,z:oldZ+velocity.z*dt},this.arenaOptions());
        this.hero.root.position.x=p.x;this.hero.root.position.z=p.z;
        speed=Math.hypot(p.x-oldX,p.z-oldZ)/Math.max(dt,.001);
        this.walkClock+=speed*dt;
        if((this.keys.has('KeyJ')||this.pointerDown||this.touch.has('fire')))this.fire();
        if(this.hero.actionEnd>0)this.hero.actionEnd-=dt;else play(this.hero,speed>.1?'run':'idle');
        if(this.hero.actions.run)this.hero.actions.run.timeScale=Math.max(.62,speed/ON_FOOT.walkSpeed);
        this.hero.mixer.update(dt);this.weaponModel.update(dt);
        if(this.state.view==='third'&&this.hero.hand){this.hero.model.updateMatrixWorld(true);this.hero.hand.getWorldPosition(this.weaponModel.root.position);
          this.weaponModel.root.position.y+=.04;this.weaponModel.root.rotation.set(0,this.hero.heading,0);this.weaponModel.root.scale.setScalar(.95*this.hero.visualHeight/2.35);}
        if(this.state.view==='first')this.weaponModel.poseFirstPerson(this.walkClock,speed);
      }
      if(this.state.stage===3)this.cityKart?.update(dt,this.hero.root.position,this.state.wave===1&&this.state.phase==='playing',this.arenaOptions());
      // Hazards need the completed movement segment for both walking and driving.
      if(this.state.stage===3)this.city?.hazards.update(dt,this.hero.root.position,this.previousHeroPosition,this.driving);
      this.coins.update(dt);this.coins.collect(this.previousHeroPosition,this.hero.root.position,coin=>this.collectCoin(coin),this.driving);
      const currentWave=this.enemies.filter(enemy=>enemy.hp>0&&enemy.wave===this.state.wave);
      if(currentWave.some(enemy=>!enemy.awake)&&currentWave.some(enemy=>enemy.awake||enemy.root.position.distanceToSquared(this.hero.root.position)<49))this.alertWave();
      for(const enemy of this.enemies){
        enemy.mixer.update(dt);
        if(enemy.hp<=0){
          if(enemy.flight)this.runoverEffects.updateEnemy(enemy,dt);
          else{
            const death=enemy.actions.death;
            if(!enemy.deathGrounded&&(!death||death.time>=death.getClip().duration)){
              const p=enemy.root.position;
              groundActorBody(enemy,this.ballistics.blood.groundHeight(p.x,p.z));
              enemy.deathGrounded=true;
            }
            enemy.deadTime-=dt;
            if(enemy.deadTime<=0){this.scene.remove(enemy.root);enemy.mixer.stopAllAction();enemy.removed=true;}
          }
          continue;
        }
        if(enemy.spawning)continue;
        enemy.stun=Math.max(0,enemy.stun-dt);enemy.cooldown=Math.max(0,enemy.cooldown-dt);
        enemy.throwCooldown=Math.max(0,enemy.throwCooldown-dt);
        const dx=this.hero.root.position.x-enemy.root.position.x,dz=this.hero.root.position.z-enemy.root.position.z,d=Math.hypot(dx,dz)||.01;
        if(enemy.reactionTime>0){enemy.reactionTime=Math.max(0,enemy.reactionTime-dt);if(enemy.reactionTime===0)play(enemy,'walk',.1);continue;}
        if(!enemy.awake){play(enemy,'idle');continue;}
        enemy.spellCooldown=Math.max(0,enemy.spellCooldown-dt);
        if(enemy.castTime>0){enemy.castTime=Math.max(0,enemy.castTime-dt);continue;}
        if(enemy.attackRecovery>0){enemy.attackRecovery=Math.max(0,enemy.attackRecovery-dt);continue;}
        if(enemy.throwWindup>0){
          enemy.throwWindup=Math.max(0,enemy.throwWindup-dt);
          enemy.throwProxy.attack.elapsed=enemy.throwDuration-enemy.throwWindup;
          const throws=enemy.kind==='woman'?this.fireBombs:this.stones;
          if(enemy.throwWindup>0)throws.charge(enemy.throwProxy,this.hero.root.position);
          else throws.launch(enemy.throwProxy,this.hero.root.position,this.hero.heading,speed);
          continue;
        }
        if(enemy.attackWindup>0){
          enemy.attackWindup-=dt;
          if(enemy.attackWindup<=0){
            enemy.attackRing.visible=false;
            if(d<enemy.meleeRange)this.hurtPlayer(enemy.damage,enemy.root.position);
            enemy.attackRecovery=enemy.meleeRecovery;
          }
          continue;
        }
        enemy.heading=Math.atan2(-dx,-dz);enemy.root.rotation.y=enemy.heading;
        if(enemy.stun>0)continue;
        if(enemy.kind==='giant'&&enemy.spellCooldown<=0&&d>enemy.meleeStart&&d<EARTH_SPELL.range){this.castEarthSpell(enemy);continue;}
        if((enemy.kind==='fat'||enemy.kind==='woman')&&enemy.throwCooldown<=0&&d>4&&d<17&&!projectileBlocked({x:this.hero.root.position.x,z:this.hero.root.position.z,prevX:enemy.root.position.x,prevZ:enemy.root.position.z},this.arenaOptions())){
          enemy.throwWindup=enemy.throwDuration;enemy.throwCooldown=(enemy.kind==='woman'?5.4:4.3)+Math.random()*.8;enemy.cooldown=Math.max(enemy.cooldown,1.4);
          enemy.throwProxy.attack.elapsed=0;(enemy.kind==='woman'?this.fireBombs:this.stones).charge(enemy.throwProxy,this.hero.root.position);
          play(enemy,'throw',.08);enemy.actions.throw.timeScale=enemy.actions.throw.getClip().duration/enemy.throwDuration;
          continue;
        }
        if(d>enemy.meleeStart){
          let tx=this.hero.root.position.x,tz=this.hero.root.position.z;
          if(this.state.stage===0&&this.gateOpen){
            if(enemy.root.position.z<18.5&&tz>21){tx=0;tz=20.5;}
            else if(enemy.root.position.z>20.8&&tz<18.5){tx=0;tz=18;}
          }
          if(this.state.stage===3){const waypoint=cityDetourTarget(enemy.root.position,{x:tx,z:tz});tx=waypoint.x;tz=waypoint.z;}
          if(this.state.stage===4){const waypoint=caminitoChaseTarget(enemy.root.position,{x:tx,z:tz});tx=waypoint.x;tz=waypoint.z;}
          const targetX=tx-enemy.root.position.x,targetZ=tz-enemy.root.position.z,length=Math.hypot(targetX,targetZ)||1;
          let vx=targetX/length*enemy.speed,vz=targetZ/length*enemy.speed;
          for(const other of this.enemies)if(other!==enemy&&other.hp>0){
            const sx=enemy.root.position.x-other.root.position.x,sz=enemy.root.position.z-other.root.position.z,sd=Math.hypot(sx,sz);
            if(sd>.01&&sd<1.3){vx+=sx/sd*(1.3-sd)*1.7;vz+=sz/sd*(1.3-sd)*1.7;}
          }
          const p=moveInArena(enemy.root.position,{x:enemy.root.position.x+vx*dt,z:enemy.root.position.z+vz*dt},this.arenaOptions());
          enemy.root.position.x=p.x;enemy.root.position.z=p.z;play(enemy,'walk');
          if(enemy.actions.walk)enemy.actions.walk.timeScale=enemy.walkRate*(d>4?1.1:.86);
        }else if(enemy.cooldown<=0){
          enemy.cooldown=enemy.attackInterval;
          enemy.attackWindup=enemy.meleeWindup;play(enemy,'attack',.08);
          if(enemy.attackDuration)enemy.actions.attack.timeScale=enemy.actions.attack.getClip().duration/enemy.attackDuration;
          enemy.attackRing.visible=true;enemy.attackRing.scale.setScalar(enemy.meleeRange);
        }else play(enemy,'walk');
      }
      this.enemies=this.enemies.filter(e=>!e.removed);
      this.stones.update(dt,this.previousHeroPosition,this.hero.root.position);
      this.fireBombs.update(dt,this.previousHeroPosition,this.hero.root.position);
      this.fireEffects.update(dt);
      for(let i=this.projectiles.length-1;i>=0;i--){
        const p=this.projectiles[i];p.prevX=p.x;p.prevZ=p.z;p.prevY=p.y??p.height;p.x+=p.dx*p.speed*dt;p.z+=p.dz*p.speed*dt;p.height+=(p.dy||0)*p.speed*dt;p.travel+=p.speed*dt;
        const grenadeProgress=Math.min(1,p.travel/p.range);
        p.y=p.height+(p.type==='grenade'?2.4*grenadeProgress*(1-grenadeProgress)-((p.dy||0)>0?0:1.16)*grenadeProgress**2:0);
        p.mesh.position.set(p.x,p.y,p.z).addScaledVector(p.muzzleOffset,Math.max(0,1-p.travel/2));
        this.ballistics.updateProjectile(p,dt);
        if(p.visual){p.visual.position.copy(p.mesh.position);this.orbVisual.animate(p.visual,dt);}
        const blocked=projectileBlocked(p,this.arenaOptions());
        let remove=p.travel>p.range||blocked;
        if((blocked||p.travel>p.range)&&p.type==='grenade'){
          // Detonate on the reachable side of the wall, never behind the shutter.
          this.blast(blocked?p.prevX:p.x,blocked?p.prevZ:p.z,p.aoe,p.damage,null,blocked?p.prevY:p.y,'grenade');
        }
        else if(blocked){
          if(p.type==='rocketLauncher')this.ballistics.explode(p.x,p.mesh.position.y,p.z,p.aoe);
          else this.ballistics.impact(p.x,p.mesh.position.y,p.z,p.type,p.dx,p.dz);
        }
        for(const enemy of this.enemies)if(!remove&&enemy.hp>0&&!enemy.spawning&&!p.hit.has(enemy)&&projectileHits({x:enemy.root.position.x,z:enemy.root.position.z,radius:enemy.radius,minY:0,maxY:enemy.visualHeight},p)){
          p.hit.add(enemy);this.hitEnemy(enemy,p.damage,p.dx,p.dz,{x:p.x,y:p.mesh.position.y,z:p.z});
          if(p.aoe)this.blast(p.x,p.z,p.aoe,p.damage*(p.type==='grenade'?1:.7),enemy,p.y,p.type);
          remove=p.type!=='orb'&&p.type!=='laser';if(remove)break;
        }
        if(!remove&&this.state.stage===3&&this.cityKart?.projectileHit(p)){
          p.hit.add(this.cityKart);
          this.cityKart.hit(p.damage,p.dx,p.dz);
          if(p.aoe)this.blast(p.x,p.z,p.aoe,p.damage*(p.type==='grenade'?1:.7),null,p.y,p.type);
          remove=p.type!=='orb'&&p.type!=='laser';
        }
        for(const barrel of this.room.barrels.values())if(!remove&&!barrel.spent&&barrel.stage===this.state.stage&&!p.hit.has(barrel)&&projectileHits({...barrel,minY:0,maxY:1.2},p)){
          this.ballistics.impact(p.x,p.mesh.position.y,p.z,p.type,p.dx,p.dz);
          p.hit.add(barrel);this.hitBarrel(barrel,p.damage);if(p.aoe)this.blast(p.x,p.z,p.aoe,p.damage*(p.type==='grenade'?1:.7),null,p.y,p.type);remove=p.type!=='orb'&&p.type!=='laser';
        }
        if(!remove&&this.state.stage===2&&this.cemetery?.plants.hitProjectile(p)){
          this.ballistics.impact(p.x,p.mesh.position.y,p.z,p.type,p.dx,p.dz);
          if(p.aoe)this.blast(p.x,p.z,p.aoe,p.damage*(p.type==='grenade'?1:.7),null,p.y,p.type);
          remove=p.type!=='orb'&&p.type!=='laser';
        }
        if(!remove&&this.city?.hazards.hitProjectile(p)){
          this.ballistics.impact(p.x,p.mesh.position.y,p.z,p.type,p.dx,p.dz);
          if(p.aoe)this.blast(p.x,p.z,p.aoe,p.damage*(p.type==='grenade'?1:.7),null,p.y,p.type);
          remove=p.type!=='orb'&&p.type!=='laser';
        }
        if(remove){this.ballistics.remove(p.mesh);if(p.visual)this.scene.remove(p.visual);this.projectiles.splice(i,1);}
      }
      this.earthSpells?.update(dt,this.hero.root.position,(_spell,hit)=>{
        playEarthSpellSound(this.audio,true);
        if(hit)this.hurtPlayer(EARTH_SPELL.damage,_spell);
      });
      for(let i=this.pickups.length-1;i>=0;i--){
        const p=this.pickups[i];p.age+=dt;p.mesh.rotation.y+=dt*.65;p.mesh.position.y=.2+Math.sin(p.age*3)*.035;
        if(this.hero.root.position.distanceToSquared(p.mesh.position)<1.2&&(p.type!=='health'||this.state.hp<this.maxHp())){
          this.grantSupply(p.type,p.type==='health'?25:p.type==='shotgun'?7:2);
          this.pickupEffects.collect({x:p.mesh.position.x,y:p.mesh.position.y+.3,z:p.mesh.position.z},p.type==='health'?'health':'ammo',this.state.view==='first'&&!this.driving);sound('orb',this.audio);
          this.scene.remove(p.mesh);this.pickups.splice(i,1);this.emit();
        }else if(p.age>25){this.scene.remove(p.mesh);this.pickups.splice(i,1);}
      }
      if(this.state.phase==='playing'&&this.step==='walkToCaminito'&&nearestCaminito(this.hero.root.position).progress>=CAMINITO_WAVES[this.state.wave+1]-.037){this.state.wave++;this.spawnWave();}
      if(this.state.phase==='playing'&&this.step==='walkToObelisk'&&this.hero.root.position.z<18){this.state.wave++;this.spawnWave();}
      if(this.state.phase==='playing'&&this.step==='walkToRows'&&this.hero.root.position.z< -32){this.state.wave++;this.spawnWave();}
      if(this.state.phase==='playing'&&this.step==='walkToCrypt'&&this.hero.root.position.z< -72){this.state.wave++;this.spawnWave();}
      if(this.state.phase==='playing'&&this.step==='travel'&&this.hero.root.position.z>23){
        this.state.wave++;this.spawnWave();
      }
      if(this.state.phase==='playing'&&this.step==='fight'&&this.enemies.every(e=>e.wave!==this.state.wave||e.hp<=0)&&!(this.state.stage===3&&this.cityKart?.alive&&this.cityKart.wave===this.state.wave)){
        this.waveDelay+=dt;
        if(this.waveDelay>2.5){
          this.waveDelay=0;const stage=STAGES[this.state.stage],destination=waveDestination(this.state.stage,this.state.wave,stage.waves.length-1);
          if(destination==='next'){this.state.wave++;this.spawnWave();}
          else{this.step=destination;this.tell(destination==='gate'?'COMEDOR DESPEJADO / ABR\u00cd LA PERSIANA':destination==='walkToRows'?'P\u00d3RTICO DESPEJADO / AVANZ\u00c1 A LOS PANTEONES':destination==='walkToCrypt'?'PANTEONES DESPEJADOS / AVANZ\u00c1 A LAS CRIPTAS':destination==='walkToObelisk'?'AVANZ\u00c1 AL OBELISCO / M\u00c1S ZOMBIS EN LA AVENIDA':destination==='city-vehicle'?'SUB\u00cd A TU VEH\u00cdCULO / E PARA CONDUCIR':destination==='city-exit'?'AVENIDA DESPEJADA / LLEG\u00c1 A LA SALIDA':destination==='walkToCaminito'?'CALLE DESPEJADA / AVANZ\u00c1 POR CAMINITO':destination==='caminito-exit'?'CAMINITO DESPEJADO / LLEG\u00c1 A LA SALIDA':'SECTOR DESPEJADO / SEGU\u00cd EL OBJETIVO');this.emit();sound('orb',this.audio);}
        }
      }else this.waveDelay=0;
      this.updateCamera(dt,speed);
      this.orbVisual.time.value+=dt;
      this.ballistics.update(dt);
      this.emitClock+=dt;if(this.emitClock>.16){this.emitClock=0;this.emit();}
    }
    const flameDt=this.state.phase==='playing'||this.state.phase==='dead'?dt:0;
    this.flameStream.update(flameDt,this.weaponModel,this.hero?.root.position,this.hero?this.aimDirection():null,
      this.state.phase==='playing'&&this.state.weapon==='flamethrower'&&!this.driving);
    this.plasmaBeam.update(flameDt,this.weaponModel,this.state.phase==='playing'&&this.state.weapon==='laser'&&!this.driving);
    this.hitEffects.update(this.state.phase==='playing'||this.state.phase==='dead'?dt:0);
    this.pickupEffects.update(this.state.phase==='playing'||this.state.phase==='dead'?dt:0);
    for(let i=this.effects.length-1;i>=0;i--){
      const e=this.effects[i];e.life-=dt;
      if(e.shockwave)e.mesh.scale.setScalar(1+(1-e.life/.65)*4);
      else{e.vy-=dt*7;e.mesh.position.x+=e.vx*dt;e.mesh.position.y+=e.vy*dt;e.mesh.position.z+=e.vz*dt;}
      e.mesh.material.opacity=Math.max(0,e.life/.65);
      if(e.life<=0){this.scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();this.effects.splice(i,1);}
    }
  }
  clearDynamic(){
    this.cityKart?.clear();this.spawnEffects.reset();this.hitEffects.reset();this.pickupEffects.reset();this.flameStream.reset();this.plasmaBeam.reset();
    this.earthSpells?.reset();this.stones.reset();this.fireBombs.reset();this.fireEffects.reset();this.runoverEffects.reset();
    this.driving=false;this.vehicleSpeed=0;this.cockpit?.reset();if(this.vehicle)this.vehicle.root.visible=false;if(this.parkedVehicle)this.parkedVehicle.root.visible=false;
    this.rewards=[];this.pendingRewards=[];
    for(const effect of this.effects){this.scene.remove(effect.mesh);effect.mesh.geometry.dispose();effect.mesh.material.dispose();}this.effects=[];
    for(const e of this.enemies){this.scene.remove(e.root);e.mixer.stopAllAction();}
    this.enemies=[];
    for(const p of this.projectiles){this.ballistics.remove(p.mesh);if(p.visual)this.scene.remove(p.visual);}this.projectiles=[];
    this.ballistics.reset();this.weaponModel?.reset();
    for(const p of this.pickups){this.scene.remove(p.mesh);}this.pickups=[];
    this.waveDelay=0;
  }
  dispose(){
    this.disposed=true;cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize',this.resize);window.removeEventListener('keydown',this.keyDown);
    window.removeEventListener('pointerdown',this.menuSoundGesture);window.removeEventListener('keydown',this.menuSoundGesture);
    window.removeEventListener('keyup',this.keyUp);window.removeEventListener('blur',this.blur);
    document.removeEventListener('pointerlockchange',this.pointerLockChange);
    if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock?.();
    window.removeEventListener('pointermove',this.pointerMove);
    this.renderer.domElement.removeEventListener('pointerdown',this.pointerDownHandler);
    window.removeEventListener('pointerup',this.pointerUpHandler);
    window.removeEventListener('pointercancel',this.pointerUpHandler);
    this.renderer.domElement.removeEventListener('contextmenu',this.contextMenu);
    this.renderer.domElement.removeEventListener('wheel',this.wheel);
    this.clearDynamic();this.vendor?.root.removeFromParent();this.vendor?.mixer.stopAllAction();this.weaponModel?.dispose();this.flameStream.dispose();this.plasmaBeam.dispose();this.orbVisual.dispose();this.runoverEffects.dispose();this.spawnEffects.dispose();this.hitEffects.dispose();this.pickupEffects.dispose();this.ballistics.dispose();this.earthSpells?.dispose();this.stones.dispose();this.fireBombs.dispose();this.fireEffects.dispose();this.cemetery?.dispose();this.city?.dispose();this.caminito?.dispose();this.cityKart?.dispose();this.coins.dispose();this.cockpit?.dispose();this.vehicle?.root.removeFromParent();this.parkedVehicle?.root.removeFromParent();
    this.hero?.mixer.stopAllAction();this.resources.forEach(r=>r.dispose?.());this.renderer.dispose();
    this.renderer.domElement.remove();this.soundtrack.dispose();this.audio?.close();
    if(window.__neonBloomGame===this)delete window.__neonBloomGame;
  }
}


