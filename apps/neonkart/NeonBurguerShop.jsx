import { isPremiumProduct } from './NeonBurguerPremiumArt.js';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { NEONBURGUER_CATALOG, NEONBURGUER_CATEGORIES, shopItem } from './NeonBurguerCatalog.js';
import { advanceShopMotion } from './neonBurguerMovement.js';
import { getFootVehicle } from './kartOnFootRules.js';
import { createNeonBurguerInterior } from './NeonBurguerInterior.js';
import { NEONBURGUER_LOGO_URL } from './NeonBurguerLogo.js';
import { shopProductThumbnail } from './NeonBurguerArt.js';
import NeonBurguerConversation from './NeonBurguerConversation.jsx';
import KartJoystick from './KartJoystick.jsx';
import NeonBurguerLoadout from './NeonBurguerLoadout.jsx';
import { shopOffer, installationMessage } from './neonBurguerEquipment.js';
import { requiresSnowChains } from './kartIceAccess.js';
import './neonburguer-shop.css';

const employeeUrl = new URL('./models/web/neonburguer-empleado.glb', import.meta.url).href;
const speakingUrl = new URL('./models/web/neonburguer-empleado-hablando.anim.glb', import.meta.url).href;
const SHOP_VISITOR_MODELS = Object.freeze({
  original: {
    walk: new URL('./models/web/neonboy-corriendo.glb', import.meta.url).href,
    idle: new URL('./models/web/neonboy-inactivo.anim.glb', import.meta.url).href,
  },
  fast: { walk: new URL('./models/web/neonboy-amarillo-corriendo.glb', import.meta.url).href, idle: new URL('./models/web/neonboy-amarillo-inactivo.anim.glb', import.meta.url).href },
  zombie: { walk: new URL('./models/web/neonboy-morgue-camina.glb', import.meta.url).href, idle: new URL('./models/web/neonboy-zombie-inactivo.anim.glb', import.meta.url).href },
  icecream: { walk: new URL('./models/web/neonboy-helado-caminando.glb', import.meta.url).href, idle: new URL('./models/web/neonboy-heladero-inactivo.anim.glb', import.meta.url).href },
});
const INTRO = [
  { speaker: 'NEONBOY', text: '¿Esto es una hamburguesería o un taller de karts?' },
  { speaker: 'EMPLEADO', text: 'Las dos cosas. Bienvenido a NeonBurguer: cargamos energía y mejoramos tu máquina.' },
  { speaker: 'NEONBOY', text: 'Mostrame qué puedo comprar con mis monedas.' },
  { speaker: 'EMPLEADO', products: ['motor1', 'jump', 'bazookaMount', 'bazookaAmmo'], text: 'Motores por niveles, ruedas para cada terreno y armas de salida. Cada precio está en la pantalla; lo comprado queda guardado para este vehículo.' },
];

function inPlacePlayerClip(source) {
  const clip = source.clone();
  for (const track of clip.tracks) {
    if (!/(Hips|Root)\.position$/.test(track.name)) continue;
    const y = track.values[1];
    for (let i = 0; i < track.values.length; i += 3) {
      track.values[i] = 0; track.values[i + 1] = y; track.values[i + 2] = 0;
    }
  }
  return clip;
}

function ShopScene({ speaking, locked, onNear, driveThrough = false, skinId = 'original', touchMode = false }) {
  const mount = useRef(null), speakingRef = useRef(speaking), lockedRef = useRef(locked), nearRef = useRef(onNear), motion = useRef({ x:0, y:0 });
  const shopStick = useRef(null);
  if (!shopStick.current) shopStick.current = { setJoystick:(x,y) => { motion.current = { x,y }; } };
  speakingRef.current = speaking; lockedRef.current = locked; nearRef.current = onNear;
  useEffect(() => {
    const host = mount.current; if (!host) return;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c1521);
    const camera = new THREE.PerspectiveCamera(57, 1, .1, 70);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    host.appendChild(renderer.domElement);
    const root = new THREE.Group(); scene.add(root);
    const resources = new Set();
    createNeonBurguerInterior(root,scene,renderer,resources);

    const player = new THREE.Group(); player.position.set(0,0,3.8);player.visible=!driveThrough;root.add(player);
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const mixers=[]; let idleAction=null,talkAction=null,runAction=null,playerIdleAction=null,employee=null,disposed=false,currentTalking=false;
    const fit=(model,height)=>{const bounds=new THREE.Box3().setFromObject(model), size=bounds.getSize(new THREE.Vector3());const scale=height/Math.max(size.y,.01);model.scale.multiplyScalar(scale);model.position.y=-bounds.min.y*scale;};
    loader.loadAsync(employeeUrl).then(gltf=>{if(disposed)return;employee=gltf.scene;fit(employee,2.15);employee.position.set(0,employee.position.y,-3.48);employee.rotation.y=0;root.add(employee);const mixer=new THREE.AnimationMixer(employee);mixers.push(mixer);idleAction=mixer.clipAction(gltf.animations[0]);idleAction.play();return loader.loadAsync(speakingUrl).then(talk=>{if(disposed)return;talkAction=mixer.clipAction(talk.animations[0]);talkAction.play();talkAction.setEffectiveWeight(0);});}).catch(error=>console.warn('NeonBurguer employee',error));
    const visitorModel = SHOP_VISITOR_MODELS[skinId] || SHOP_VISITOR_MODELS.original;
    if (!driveThrough) loader.loadAsync(visitorModel.walk).then(gltf=>{if(disposed)return;const model=gltf.scene;fit(model,1.95);model.rotation.y=Math.PI;player.add(model);const mixer=new THREE.AnimationMixer(model);mixers.push(mixer);runAction=mixer.clipAction(inPlacePlayerClip(gltf.animations[0]));runAction.play();runAction.paused=true;
      if (!visitorModel.idle) return;
      return loader.loadAsync(visitorModel.idle).then(idle=>{if(disposed)return;playerIdleAction=mixer.clipAction(inPlacePlayerClip(idle.animations[0]));playerIdleAction.play();playerIdleAction.setEffectiveWeight(1);runAction.paused=false;runAction.setEffectiveWeight(0);});
    }).catch(error=>console.warn('NeonBurguer visitor',skinId,error));
    const pressed=new Set();const down=e=>{if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){pressed.add(e.code);e.preventDefault();}};
    const up=e=>pressed.delete(e.code);const blur=()=>{pressed.clear();motion.current={x:0,y:0};};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
    let dragging=false,lastX=0,orbit=.34;
    const pointerDown=e=>{if(e.target.closest?.('.nk-joystick-dock'))return;dragging=true;lastX=e.clientX;host.setPointerCapture?.(e.pointerId);};
    const pointerMove=e=>{if(!dragging)return;orbit=THREE.MathUtils.clamp(orbit+(e.clientX-lastX)*.006,-1.3,1.3);lastX=e.clientX;};
    const pointerUp=()=>{dragging=false;};host.addEventListener('pointerdown',pointerDown);host.addEventListener('pointermove',pointerMove);host.addEventListener('pointerup',pointerUp);host.addEventListener('pointercancel',pointerUp);
    const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};resize();window.addEventListener('resize',resize);
    const clock=new THREE.Clock();let frame=0,lastNear=false;
    let movement={vx:0,vz:0,yaw:0,blend:0,speed:0};
    const cameraTarget=new THREE.Vector3(player.position.x,1.7,player.position.z-1.4);
    camera.position.set(player.position.x+Math.sin(orbit)*4.8,3.45,player.position.z+Math.cos(orbit)*4.8);camera.lookAt(cameraTarget);
    const loop=()=>{frame=requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.5),hold=lockedRef.current;
      const forward=THREE.MathUtils.clamp(Number(pressed.has('KeyW')||pressed.has('ArrowUp'))-Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-motion.current.y,-1,1);
      const lateral=THREE.MathUtils.clamp(Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'))+motion.current.x,-1,1);
      movement=advanceShopMotion(movement,hold?0:forward,hold?0:lateral,dt);
      if(!hold){player.position.x=THREE.MathUtils.clamp(player.position.x+movement.vx*dt,-5.0,5.0);player.position.z=THREE.MathUtils.clamp(player.position.z+movement.vz*dt,-.25,4.5);}
      player.rotation.y=movement.yaw;
      if(runAction){
        if(playerIdleAction){runAction.paused=false;runAction.setEffectiveWeight(movement.blend);playerIdleAction.setEffectiveWeight(1-movement.blend);}
        else{runAction.paused=movement.speed<.08;runAction.setEffectiveWeight(1);}
        runAction.timeScale=.66+Math.min(.34,movement.speed*.09);
      }
      const near=player.position.z<1.25;if(near!==lastNear){lastNear=near;nearRef.current(near);}
      const talking=Boolean(speakingRef.current);if(talkAction&&talking!==currentTalking){currentTalking=talking;talkAction.setEffectiveWeight(talking?1:0);idleAction?.setEffectiveWeight(talking?0:1);}
      mixers.forEach(mixer=>mixer.update(dt));
      if (driveThrough) {
        camera.position.set(Math.sin(orbit)*1.2,2.15,1.6); camera.lookAt(0,1,-3.48);
        renderer.render(scene,camera); return;
      }
      const target=new THREE.Vector3(player.position.x,1.7,player.position.z-1.4),follow=1-Math.exp(-8*dt);
      camera.position.lerp(new THREE.Vector3(player.position.x+Math.sin(orbit)*4.8,3.45,player.position.z+Math.cos(orbit)*4.8),follow);cameraTarget.lerp(target,follow);camera.lookAt(cameraTarget);
      renderer.render(scene,camera);
    };loop();
    return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);window.removeEventListener('resize',resize);host.removeEventListener('pointerdown',pointerDown);host.removeEventListener('pointermove',pointerMove);host.removeEventListener('pointerup',pointerUp);host.removeEventListener('pointercancel',pointerUp);scene.traverse(object=>{if(object.geometry)resources.add(object.geometry);for(const m of [].concat(object.material||[])){if(!m)return;resources.add(m);for(const value of Object.values(m))if(value?.isTexture)resources.add(value);}});resources.forEach(value=>value.dispose?.());renderer.dispose();renderer.domElement.remove();};
  },[skinId,driveThrough]);
  return <div className="nk-burger-scene" ref={mount} aria-label={touchMode?'Interior 3D de NeonBurguer; caminá con la ruedita y arrastrá para mirar':'Interior 3D de NeonBurguer; caminá con WASD y arrastrá para mirar'}>
    {!locked&&touchMode&&!driveThrough&&<KartJoystick game={shopStick.current} onFoot/>}
  </div>;
}

export default function NeonBurguerShop({ game, state, touchMode = false }) {
  const iceNeedsChains=requiresSnowChains(state.circuit)&&!state.shop?.chains;
  const [near,setNear]=useState(false),[dialogue,setDialogue]=useState(null),[category,setCategory]=useState(iceNeedsChains?'Ruedas':'Motor'),[catalog,setCatalog]=useState(Boolean(state.shopQuickService||iceNeedsChains)),[notice,setNotice]=useState('');
  const [talkLines,setTalkLines]=useState(INTRO),[choices,setChoices]=useState(Boolean(state.shopQuickService));
  const visitor = getFootVehicle(state.skinId) || getFootVehicle('original');
  const current=dialogue===null?null:talkLines[dialogue];
  const dialogueProducts=(current?.products||[]).map(shopItem).filter(Boolean);
  const speaking=current?.speaker==='EMPLEADO'||Boolean(notice);
  const next=()=>{if(dialogue<talkLines.length-1)setDialogue(dialogue+1);else{setDialogue(null);setChoices(true);}};
  const begin=lines=>{setTalkLines(lines.map(line => line.speaker === 'NEONBOY' ? { ...line, speaker: visitor.actor } : line));setDialogue(0);setChoices(false);};
  useEffect(()=>{
    const key=e=>{
      if(e.repeat)return;
      if(e.code==='Escape'){e.preventDefault();game?.closeShop();}
      else if(e.code==='KeyB'){e.preventDefault();setDialogue(null);setChoices(true);setCatalog(true);}
      else if(e.code==='KeyE'&&(near||state.shopDriveThrough||dialogue!==null||choices)&&!catalog){
        e.preventDefault();if(dialogue===null){if(choices)setCatalog(true);else begin(INTRO);}else next();
      }
    };
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
  },[game,near,catalog,dialogue,talkLines,choices,state.shopDriveThrough]);
  const [receipt,setReceipt]=useState(null);
  const noticeTimer=useRef(null), productsRef=useRef(null);
  useEffect(()=>{if(receipt)productsRef.current?.scrollTo({top:0});},[receipt]);
  useEffect(()=>()=>window.clearTimeout(noticeTimer.current),[]);
  const notify=text=>{window.clearTimeout(noticeTimer.current);setNotice(text);noticeTimer.current=window.setTimeout(()=>setNotice(''),4200);};
  const buy=item=>{
    const result=game?.buyShop(item.id);
    if(!result?.ok){notify(result?.reason||'No se pudo comprar.');return;}
    const message=installationMessage(item,state.shopSource==='race');
    setReceipt({item,message,price:item.price,balance:result.balance});
    notify(`${item.name}: ${item.kind==='footAmmo'?'munición a pie guardada':item.kind==='ammo'?(state.shopSource==='race'?'munición cargada':'munición reservada'):item.kind==='mount'?'arma instalada con carga inicial':item.kind==='shield'?'escudo cargado':'instalación completada'}. Saldo: ${result.balance} monedas.`);
  };
  const installWheel=id=>{
    if(!game?.equipShopWheel(id)){notify('No se pudieron instalar esas ruedas.');return;}
    setReceipt(null);notify(`${shopItem(id)?.name||'Ruedas de serie'} instaladas sin costo.`);
  };
  const vehicle=state.shop||{balance:0,motor:0,wheels:[],mounts:[],ammo:{},wheel:null};
  return <section className="nk-burger" role="dialog" aria-modal="true" aria-label="NeonBurguer, tienda de mejoras para el kart">
    <ShopScene skinId={state.skinId} driveThrough={Boolean(state.shopDriveThrough)} speaking={speaking} locked={dialogue!==null||catalog||choices||state.shopDriveThrough} touchMode={touchMode} onNear={setNear}/>
    <header className="nk-burger-head"><div><small>NEONKART / 9 DE JULIO</small><img className="nk-burger-head-logo" src={NEONBURGUER_LOGO_URL} alt="NeonBurguer"/><p>{state.shopDriveThrough ? 'Auto Neón · Atención en ventanilla' : 'Motores · ruedas · escudos · armas · estética · a pie'}</p></div><div className="nk-burger-balance"><small>SALDO</small><strong>{vehicle.balance} <em>N</em></strong><span>Vehículo: {state.skinName}</span></div><button type="button" onClick={()=>game?.closeShop()} aria-label="Salir de NeonBurguer">{state.shopSource==='race' ? 'VOLVER A LA PISTA' : 'VOLVER AL MENÚ'} <kbd>Esc</kbd></button></header>
    {!catalog&&<NeonBurguerConversation
      current={current} products={dialogueProducts} step={dialogue} total={talkLines.length}
      visitor={visitor} skinId={state.skinId} near={near||state.shopDriveThrough} choices={choices} touchMode={touchMode}
      onBegin={()=>begin(INTRO)} onNext={next} onTopic={begin}
      onCatalog={()=>{setDialogue(null);setChoices(true);setCatalog(true);}}
      onDismiss={()=>{setDialogue(null);setChoices(false);}}
    />}
    {catalog&&<aside className="nk-burger-catalog">
      <div className="nk-burger-catalog-head">
        <small>NEONBURGUER / TALLER Y EQUIPAMIENTO</small><h3>COMPRÁ E INSTALÁ</h3>
        <p>Instalación incluida. Las mejoras se guardan para {state.skinName}.</p>
        <button type="button" onClick={()=>setCatalog(false)}>{state.shopDriveThrough ? 'VOLVER AL EMPLEADO' : 'VOLVER AL LOCAL'}</button>
      </div>
      <NeonBurguerLoadout key={category} vehicle={vehicle} onStockWheels={()=>installWheel(null)}/>
      <nav aria-label="Categorías de la tienda">{NEONBURGUER_CATEGORIES.map(c=><button type="button" key={c} className={category===c?'selected':''} onClick={()=>{setCategory(c);setReceipt(null);}}>{c}</button>)}</nav>
      <div className="nk-burger-products" ref={productsRef}>
        {receipt&&<div className="nk-burger-installation" role="status">
          <img src={shopProductThumbnail(receipt.item.id)} width="70" height="50" alt=""/>
          <div><small>{['ammo','footAmmo'].includes(receipt.item.kind)?'RECARGA COMPLETADA':'INSTALACIÓN COMPLETADA'}</small><strong>{receipt.item.name}</strong><p>{receipt.message}</p><span>−{receipt.price} N · Saldo: {receipt.balance} N</span></div>
          {['mount','footWeapon'].includes(receipt.item.kind)&&<button type="button" onClick={()=>{setCategory('Munición');setReceipt(null);}}>COMPRAR MUNICIONES</button>}
        </div>}
        {NEONBURGUER_CATALOG.filter(item=>item.category===category).map(item=>{
          const offer=shopOffer(item,vehicle,vehicle.balance,vehicle.raceAmmo);
          const ammo=(item.kind==='footAmmo'||item.kind==='footWeapon'?vehicle.footAmmo:vehicle.raceAmmo||vehicle.ammo)?.[item.weapon]||0;
          return <article key={item.id} data-premium={isPremiumProduct(item.id) || undefined} className={(offer.action==='installed'?'is-installed':'')+(item.id==='snowChains'&&iceNeedsChains?' is-required':'')}>
            <img className="nk-burger-product-art" src={shopProductThumbnail(item.id)} alt="" width="100" height="80"/>
            <div><strong>{item.name}</strong><small>{item.detail}</small>
              {item.kind==='footWeapon'&&<em className="nk-burger-ammo-count">A PIE / Q ELEGIR / F DISPARAR / CARGA INICIAL INCLUIDA</em>}
              {item.kind==='footAmmo'&&<em className="nk-burger-ammo-count">{ammo}/{item.cap} CARGAS A PIE GUARDADAS</em>}
              {item.kind==='shield'&&<em className="nk-burger-ammo-count">{vehicle.shields || 0}/{item.cap} CARGAS GUARDADAS</em>}
              {item.kind==='chains'&&<em className="nk-burger-ammo-count">REQUISITO PARA GLACIAR Y 7 LAGOS / PERMANENTE EN ESTE VEHICULO</em>}
              {item.kind==='ammo'&&<em className="nk-burger-ammo-count">{ammo}/{item.cap} {vehicle.raceAmmo?'EN ESTA CARRERA':'RESERVADAS'}</em>}
              {item.kind==='mount'&&<em className="nk-burger-ammo-count">CARGA INICIAL INCLUIDA / RECARGAS POR SEPARADO</em>}
            </div>
            <span>{item.price} N</span>
            <button type="button" title={offer.reason||offer.label} disabled={offer.disabled} onClick={()=>offer.action==='equip'?installWheel(item.id):buy(item)}>{offer.label}</button>
            {offer.action==='buy'&&<small className="nk-burger-after-balance">Te quedan {offer.balanceAfter} monedas</small>}
          </article>;
        })}
      </div>
      <p className="nk-burger-note">Los premios ya desbloqueados permanecen. La munición a pie se guarda hasta dispararla. {vehicle.raceAmmo?'Las recargas del kart se cargan ahora.':'Las recargas del kart se reservan para la próxima carrera.'}</p>
    </aside>}
    {notice&&<div className="nk-burger-notice" role="status"><strong>EMPLEADO</strong><span>{notice}</span></div>}
    <footer className="nk-burger-foot">{touchMode ? catalog ? 'Elegí una categoría y tocá una mejora.' : dialogue!==null ? 'Tocá CONTINUAR para seguir la conversación.' : choices ? 'Elegí un tema o abrí el catálogo.' : state.shopSource==='race' ? 'Ruedita: caminar · Arrastrá: mirar · Parada: 8 s' : 'Ruedita: caminar · Arrastrá: mirar' : state.shopSource==='race'?'Esc: volver a la pista · B: compra rápida · Parada de 8 segundos.':'Al salir volvés al menú con tu circuito seleccionado.'}</footer>
  </section>;
}
