import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Flame } from 'lucide-react';
import { ItemIcon } from './KartItemHud.jsx';
import { ORB_CHARGE_SECONDS, ORB_COOLDOWN_SECONDS } from './kartCoinPerks.js';
import { SIDE_FLAME } from './kartVehiclePerkRules.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { KART_MENU_SKINS, getKartSkin } from './kartSkins.js';
import { getFootVehicle } from './kartOnFootRules.js';
import { shopProductThumbnail } from './NeonBurguerArt.js';
import { equipmentSections } from './kartEquipmentInventory.js';
import './kart-equipment-inventory.css';

const MODELS = {
  original: { avatar: new URL('./models/web/neonboy-corriendo.glb', import.meta.url).href, idle: new URL('./models/web/neonboy-inactivo.anim.glb', import.meta.url).href, kart: new URL('./models/web/neonkart-solo.glb', import.meta.url).href },
  fast: { avatar: new URL('./models/web/neonboy-amarillo-corriendo.glb', import.meta.url).href, idle: new URL('./models/web/neonboy-amarillo-inactivo.anim.glb', import.meta.url).href, kart: new URL('./models/web/auto-amarillo-deportivo.glb', import.meta.url).href },
  zombie: { avatar: new URL('./models/web/neonboy-morgue-camina.glb', import.meta.url).href, idle: new URL('./models/web/neonboy-zombie-inactivo.anim.glb', import.meta.url).href, kart: new URL('./models/web/auto-morgue.glb', import.meta.url).href },
  icecream: { avatar: new URL('./models/web/neonboy-helado-caminando.glb', import.meta.url).href, idle: new URL('./models/web/neonboy-heladero-inactivo.anim.glb', import.meta.url).href, kart: new URL('./models/web/camioneta-helados.glb', import.meta.url).href },
};

function disposeModel(model) {
  model?.traverse(object => {
    object.geometry?.dispose();
    for (const material of [].concat(object.material || [])) {
      if (!material) continue;
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      material.dispose();
    }
  });
}

function inPlaceClip(source) {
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

function ModelStage({ skinId }) {
  const host = useRef(null);
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    setStatus('loading');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    element.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xcdefff, 0x354252, 2.2));
    const key = new THREE.DirectionalLight(0xffe3ca, 3.0); key.position.set(-3, 7, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0x6eeaff, 2.2); rim.position.set(5, 4, -3); scene.add(rim);
    const avatar = new THREE.Group(), kart = new THREE.Group();
    scene.add(avatar, kart);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const models = MODELS[skinId] || MODELS.original;
    const mixers = [];
    let dead = false, frame = 0, yaw = 0.4, dragging = false, lastX = 0;
    const place = (gltf, group, maxHeight, maxWidth, facing) => {
      const model = gltf.scene;
      if (dead) { disposeModel(model); return null; }
      const bounds = new THREE.Box3().setFromObject(model), size = bounds.getSize(new THREE.Vector3());
      const scale = Math.min(maxHeight / Math.max(size.y, 0.01), maxWidth / Math.max(size.x, size.z, 0.01));
      model.scale.multiplyScalar(scale);
      model.position.set(-(bounds.min.x + size.x / 2) * scale, -bounds.min.y * scale, -(bounds.min.z + size.z / 2) * scale);
      model.rotation.y = facing;
      group.add(model);
      model.traverse(object => { if (object.isMesh) { object.castShadow = false; object.frustumCulled = false; } });
      return model;
    };
    const avatarRequest = loader.loadAsync(models.avatar).then(async gltf => {
      const model = place(gltf, avatar, 3.2, 2.6, 0);
      if (!model) return;
      if (!gltf.animations.length) throw new Error('El personaje no tiene animación');
      const mixer = new THREE.AnimationMixer(model); mixers.push(mixer);
      const walk = mixer.clipAction(inPlaceClip(gltf.animations[0])); walk.play(); walk.timeScale = 0.35;
      if (models.idle) {
        const idle = await loader.loadAsync(models.idle);
        if (dead) return;
        if (!idle.animations.length) throw new Error('Falta la pose de reposo');
        walk.stop(); mixer.clipAction(inPlaceClip(idle.animations[0])).play();
      }
    });
    const kartRequest = loader.loadAsync(models.kart).then(gltf => { place(gltf, kart, 2.65, 4.25, -Math.PI / 2); });
    Promise.allSettled([avatarRequest, kartRequest]).then(results => {
      if (!dead) setStatus(results.every(result => result.status === 'fulfilled') ? 'ready' : 'error');
    });
    const resize = () => {
      const width = Math.max(1, element.clientWidth), height = Math.max(1, element.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.set(0, 2.85, width < 560 ? 8.7 : 8.2);
      camera.lookAt(0, 1.05, 0);
      camera.updateProjectionMatrix();
      avatar.position.x = width < 560 ? -2.0 : -2.55;
      kart.position.x = width < 560 ? 2.0 : 2.5;
    };
    const observer = new ResizeObserver(resize); observer.observe(element); resize();
    const pointerDown = event => { dragging = true; lastX = event.clientX; element.setPointerCapture(event.pointerId); };
    const pointerMove = event => { if (dragging) { yaw += (event.clientX - lastX) * 0.007; lastX = event.clientX; } };
    const pointerUp = () => { dragging = false; };
    element.addEventListener('pointerdown', pointerDown); element.addEventListener('pointermove', pointerMove);
    element.addEventListener('pointerup', pointerUp); element.addEventListener('pointercancel', pointerUp);
    let previous = performance.now();
    const render = now => {
      frame = requestAnimationFrame(render);
      if (document.hidden || now - previous < 32) return;
      const dt = Math.min((now - previous) / 1000, 0.06); previous = now;
      if (!dragging) yaw += dt * 0.16;
      avatar.rotation.y = yaw; kart.rotation.y = yaw * 0.65;
      mixers.forEach(mixer => mixer.update(dt));
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(render);
    return () => {
      dead = true; cancelAnimationFrame(frame); observer.disconnect();
      element.removeEventListener('pointerdown', pointerDown); element.removeEventListener('pointermove', pointerMove);
      element.removeEventListener('pointerup', pointerUp); element.removeEventListener('pointercancel', pointerUp);
      mixers.forEach(mixer => mixer.stopAllAction());
      disposeModel(avatar); disposeModel(kart);
      renderer.forceContextLoss(); renderer.dispose(); renderer.domElement.remove();
    };
  }, [skinId]);
  return <div className="nk-equipment-stage" ref={host} aria-label="Vista 3D separada del personaje a pie y su vehículo. Arrastrá para girarlos.">
    <div className="nk-equipment-stage-label is-avatar"><span>01 / PERSONAJE</span><strong>A PIE</strong></div>
    <div className="nk-equipment-stage-label is-kart"><span>02 / VEHÍCULO</span><strong>EN PISTA</strong></div>
    {status === 'loading' && <span className="nk-equipment-loading">PREPARANDO MODELOS 3D…</span>}
    {status === 'error' && <span className="nk-equipment-loading">No se pudieron cargar todos los modelos.</span>}
    <small>ARRASTRÁ PARA GIRAR</small>
  </div>;
}

function EquipmentCard({ item }) {
  const status = item.equipped ? 'ACTIVO' : item.owned ? 'COMPRADO' : 'SIN COMPRAR';
  const label = item.count !== null ? `${item.count} / ${item.cap || '—'} CARGAS` : status;
  return <li className={'nk-equipment-item' + (item.owned ? ' is-owned' : '') + (item.equipped ? ' is-equipped' : '')}>
    <img src={shopProductThumbnail(item.id)} alt="" loading="lazy" />
    <div><small>{item.category}</small><strong>{item.name}</strong><p>{item.detail}</p></div>
    <aside><b>{label}</b><span>{item.owned ? item.kind === 'wheel' && !item.equipped ? 'CAMBIÁ EN NEONBURGUER' : 'EN ESTE PERSONAJE' : `${item.price} N EN NEONBURGUER`}</span></aside>
  </li>;
}

export default function KartEquipmentInventory({ skinId, perks, vehicle, onSelectSkin, onClose, onShop }) {
  const [section, setSection] = useState('avatar');
  const closeButton = useRef(null), powersPanel = useRef(null);
  const skin = getKartSkin(skinId), actor = getFootVehicle(skinId)?.actor || 'NEONBOY';
  const content = useMemo(() => equipmentSections(vehicle, perks, skinId), [vehicle, perks, skinId]);
  const items = content[section];
  useEffect(() => { if (section === 'kart') powersPanel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, [section]);
  useEffect(() => {
    closeButton.current?.focus();
    const onKey = event => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return <div className="nk-equipment-backdrop" role="dialog" aria-modal="true" aria-labelledby="nk-equipment-title">
    <div className="nk-equipment-shell">
      <header className="nk-equipment-header"><div><small>NEONKART / GARAJE PERSONAL</small><h2 id="nk-equipment-title">MI INVENTARIO <em>3D</em></h2><p>Revisá qué tiene instalado cada personaje y qué le falta comprar.</p></div><button ref={closeButton} type="button" onClick={onClose} aria-label="Cerrar inventario">✕ <span>CERRAR</span></button></header>
      <nav className="nk-equipment-skins" aria-label="Elegir personaje">{KART_MENU_SKINS.map(option => <button key={option.id} type="button" className={option.id === skinId ? 'is-selected' : ''} aria-pressed={option.id === skinId} onClick={() => onSelectSkin(option.id)}><img src={option.image} alt=""/><span>{option.name}</span></button>)}</nav>
      <div className="nk-equipment-body">
        <ModelStage skinId={skinId}/>
        <div className="nk-equipment-summary"><div><small>PERSONAJE / A PIE</small><strong>{actor}</strong><span>{vehicle.footWeapons?.length || 0} armas compradas · {vehicle.avatar?.length || 0} mejoras activas</span></div><div><small>VEHÍCULO / {skin.ability}</small><strong>{skin.name}</strong><span>Motor {vehicle.motor || 0}/3 · {vehicle.wheel ? 'ruedas especiales' : 'ruedas de serie'} / {vehicle.chains ? 'cadenas instaladas' : 'sin cadenas'} · {vehicle.mounts?.length || 0} monturas</span></div></div>
        <div className="nk-equipment-tabs" role="tablist" aria-label="Tipo de mejoras"><button type="button" role="tab" aria-selected={section === 'avatar'} onClick={() => setSection('avatar')}>PERSONAJE A PIE <b>{content.avatar.filter(item => item.owned && item.count === null).length}/{content.avatar.filter(item => item.count === null).length}</b></button><button type="button" role="tab" aria-selected={section === 'kart'} onClick={() => setSection('kart')}>AUTO Y EQUIPO <b>{content.kart.filter(item => item.owned && item.count === null).length}/{content.kart.filter(item => item.count === null).length}</b></button></div>
        {section === 'avatar' && content.signature.onFoot && <section className={'nk-equipment-foot-power' + (perks.orbUnlocked ? ' is-unlocked' : '')} aria-label="Orbe de NeonBoy a pie">
          <ItemIcon type={content.signature.icon}/><div><small>PODER TAMBIÉN DISPONIBLE A PIE / 600 N</small><strong>{content.signature.name}</strong><p>Mantené F o DISPARAR {ORB_CHARGE_SECONDS.toFixed(1)} s para lanzar el orbe. Recarga de {ORB_COOLDOWN_SECONDS} s.</p></div><b>{perks.orbUnlocked ? 'DESBLOQUEADO' : 'BLOQUEADO'}</b>
        </section>}
        {section === 'kart' && <section className="nk-equipment-coin-powers" ref={powersPanel} aria-label="Poderes obtenidos con monedas">
          <div className="nk-equipment-coin-heading"><div><small>PROGRESO COMPARTIDO / TODAS LAS CARRERAS</small><strong>PODERES Y VIDA</strong></div><span>{perks.unlockedTotal || 0} N ACUMULADAS</span></div>
          <div className="nk-equipment-hearts">{content.milestones.slice(0,2).map(item => <span key={item.id} className={item.active ? 'is-active' : ''}><b>{item.active ? '✓' : item.threshold + ' N'}</b>{item.name}</span>)}<span className="nk-equipment-hearts-current">VIDA MÁXIMA <b>{perks.maxHealth || 3} CORAZONES</b></span></div>
          <div className="nk-equipment-power-grid">
            <article className={'nk-equipment-power-card is-signature' + (perks.orbUnlocked ? ' is-unlocked' : '')} style={{'--power-accent':content.signature.color}} data-power="signature">
              <div className="nk-equipment-power-icon"><ItemIcon type={content.signature.icon}/></div><div><small>600 N / PODER EXCLUSIVO</small><strong>{content.signature.name}</strong><p>{content.signature.description}</p><span>Mantené F o DISPARAR {ORB_CHARGE_SECONDS.toFixed(1)} s · Recarga {ORB_COOLDOWN_SECONDS} s{content.signature.onFoot ? ' · También a pie' : ' · Solo en el vehículo'}</span></div><b>{perks.orbUnlocked ? 'ACTIVO' : 'BLOQUEADO'}</b>
            </article>
            <article className={'nk-equipment-power-card is-led' + (perks.ledUnlocked ? ' is-unlocked' : '')} data-power="led">
              <div className="nk-equipment-power-icon"><span className="nk-equipment-led-ring" aria-hidden="true"/></div><div><small>1000 N / EFECTO DEL AUTO</small><strong>HALO LED</strong><p>Un haz de luz animado rodea el vehículo durante la carrera.</p><span>Se activa automáticamente al conducir</span></div><b>{perks.ledUnlocked ? 'ACTIVO' : 'BLOQUEADO'}</b>
            </article>
            <article className={'nk-equipment-power-card is-flame' + (perks.sideFlameUnlocked ? ' is-unlocked' : '')} data-power="flame">
              <div className="nk-equipment-power-icon"><Flame/><span>×2</span><Flame/></div><div><small>1500 N / PODER DEL AUTO</small><strong>LANZALLAMAS DOBLE</strong><p>Dos boquillas disparan a ambos costados. {SIDE_FLAME.charges} usos por carrera, solo desde el auto.</p><span>Presioná R para disparar</span></div><b>{perks.sideFlameUnlocked ? 'ACTIVO' : 'BLOQUEADO'}</b>
            </article>
          </div>
        </section>}
        <div className="nk-equipment-list-head"><div><small>{section === 'avatar' ? 'ARSENAL Y CAPACIDADES' : 'PIEZAS, ARMAS Y PROTECCIÓN'}</small><strong>{section === 'avatar' ? actor : skin.name}</strong></div><span>Las compras se guardan por personaje</span></div>
        <ul className="nk-equipment-list">{items.map(item => <EquipmentCard key={item.id} item={item}/>)}</ul>
      </div>
      <footer className="nk-equipment-footer"><span>Monedas disponibles <b>{vehicle.balance || 0} N</b></span><button type="button" onClick={onShop}>IR A NEONBURGUER <span>↗</span></button></footer>
    </div>
  </div>;
}
