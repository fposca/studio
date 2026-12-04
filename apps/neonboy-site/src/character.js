import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function stationaryClip(source) {
  if (!source) return null;
  const clip = source.clone();
  const start = Math.min(...clip.tracks.map(track => track.times[0]));
  for (const track of clip.tracks) {
    track.shift(-start);
    if (/Hips\.position$/.test(track.name)) for (let i = 0; i < track.values.length; i += 3) { track.values[i] = 0; track.values[i + 2] = 0; }
  }
  clip.resetDuration(); return clip;
}
export async function mountCharacter(host, motion) {
  const canvas = host.querySelector('canvas'), status = host.querySelector('.model-status');
  const kart = host.dataset.model === 'kart', coarse = matchMedia('(pointer: coarse)').matches;
  let renderer;
  const fallback = () => { host.dataset.ready = 'false'; canvas.removeAttribute('tabindex'); canvas.setAttribute('aria-hidden', 'true'); status.textContent = kart ? 'NEONBOY EN LA PISTA' : 'EL UNIVERSO SIGUE VIVO'; };
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { fallback(); return; }
  renderer.setClearColor(0, 0); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = kart ? 1.65 : 1.16;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(kart ? 35 : 34, 1, .1, 30);
  camera.position.set(kart ? 2.8 : .2, kart ? 2 : 1.5, kart ? 4 : 4.8); camera.lookAt(0, kart ? .55 : 1.25, 0);
  scene.add(new THREE.HemisphereLight(0xdae5ef, 0x414526, 1.7));
  const key = new THREE.DirectionalLight(0xffe9e9, 3.5); key.position.set(-3, 4, 4); scene.add(key);
  const edge = new THREE.DirectionalLight(0xa5f7ff, 4.5); edge.position.set(3, 2, -3); scene.add(edge);
  const pink = new THREE.PointLight(0xff4da7, 11, 6, 2); pink.position.set(-1.5, 1.3, .8); scene.add(pink);
  const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, .08); scene.environment = environment.texture; scene.environmentIntensity = .5; room.dispose(); pmrem.dispose();
  const turntable = new THREE.Group(); turntable.rotation.y = kart ? -.3 : -.18; scene.add(turntable);
  const ring = new THREE.Mesh(new THREE.RingGeometry(kart ? 1.22 : .81, kart ? 1.235 : .82, 80), new THREE.MeshBasicMaterial({ color: 0xc5ff59, transparent: true, opacity: .48, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -.015; scene.add(ring);
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 128;
  const gx = glowCanvas.getContext('2d'), gradient = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(215,255,180,.9)'); gradient.addColorStop(.2, 'rgba(177,255,90,.5)'); gradient.addColorStop(1, 'rgba(120,255,70,0)'); gx.fillStyle = gradient; gx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(glowCanvas);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ color: 0x273b15, map: texture, transparent: true, opacity: .2, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -.02; scene.add(shadow);
  const orb = new THREE.Group();
  const orbCore = new THREE.Mesh(new THREE.SphereGeometry(.10, 16, 12), new THREE.MeshBasicMaterial({ color: 0xedffcc, toneMapped: false }));
  const orbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); orbGlow.scale.setScalar(.9); orb.add(orbGlow, orbCore); orb.visible = false; scene.add(orb);
  const powerButton = kart ? null : document.querySelector('.power-button');
  let visible = true, dirty = true, yaw = turntable.rotation.y, targetYaw = yaw, tilt = 0, last = 0, frameId, age = 0, alive = true, lost = false;
  let mixer, idle, power, hand, castAge = Infinity, castLength = 0, returning = false, dragging = null;
  function resize() {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.35 : 1.75)); renderer.setSize(width, height, false);
    camera.aspect = width / height; camera.fov = kart ? 35 : camera.aspect < .7 ? 39 : 34; camera.updateProjectionMatrix(); dirty = true;
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host);
  const intersectionObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = 0; dirty = true; }); intersectionObserver.observe(host);
  const unsubscribe = motion.subscribe(() => { dirty = true; last = 0; });
  canvas.addEventListener('pointerdown', event => { if (event.button !== 0) return; dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: targetYaw }; });
  canvas.addEventListener('pointermove', event => {
    if (dragging && event.pointerId === dragging.id) {
      const dx = event.clientX - dragging.x, dy = event.clientY - dragging.y;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 5) { if (!canvas.hasPointerCapture(event.pointerId)) canvas.setPointerCapture(event.pointerId); targetYaw = dragging.yaw + dx * .008; dirty = true; }
    } else if (!coarse && !motion.paused) {
      const b = canvas.getBoundingClientRect(); tilt = ((event.clientX - b.left) / b.width - .5) * .16; dirty = true;
    }
  });
  const release = () => { dragging = null; };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release); canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointerleave', () => { tilt = 0; dirty = true; });
  canvas.addEventListener('keydown', event => { if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(event.key)) return; event.preventDefault(); targetYaw = event.key === 'Home' ? (kart ? -.3 : -.18) : targetYaw + (event.key === 'ArrowLeft' ? -.3 : .3); dirty = true; });
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); lost = true; fallback(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; host.dataset.ready = 'true'; canvas.removeAttribute('aria-hidden'); canvas.tabIndex = 0; dirty = true; });
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  try {
    const asset = await loader.loadAsync(kart ? '/models/neonkart.glb' : '/models/neonboy-idle.glb');
    if (!alive) return;
    const model = asset.scene;
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model), center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
    const scale = kart ? Math.min(1.7 / size.y, 2.8 / Math.max(size.x, size.z)) : 2.5 / size.y;
    model.scale.multiplyScalar(scale); model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    model.traverse(object => { if (object.isMesh) object.frustumCulled = false; if (object.isBone && /RightHand$/.test(object.name)) hand = object; });
    turntable.add(model);
    if (!kart && asset.animations[0]) { mixer = new THREE.AnimationMixer(model); idle = mixer.clipAction(stationaryClip(asset.animations[0])).play(); mixer.update(0); }
    host.dataset.ready = 'true'; dirty = true;
    if (!kart && mixer) {
      // The small animation-only file reuses the existing skeleton and textures.
      loader.loadAsync('/models/neonboy-power.glb').then(animation => {
        if (!alive) return;
        const clip = stationaryClip(animation.animations.find(item => item.duration > .2));
        if (!clip) return;
        power = mixer.clipAction(clip); power.setLoop(THREE.LoopOnce, 1); power.clampWhenFinished = true; castLength = clip.duration;
        powerButton.disabled = false;
        powerButton.addEventListener('click', () => {
          if (castAge < castLength + .2) return;
          castAge = 0; returning = false; power.reset().setEffectiveWeight(1).fadeIn(.12).play(); idle.fadeOut(.12); dirty = true;
          host.dataset.cast = String((Number(host.dataset.cast) || 0) + 1);
        });
      }).catch(() => { powerButton.textContent = 'Girá a NeonBoy'; powerButton.disabled = false; powerButton.addEventListener('click', () => { targetYaw += Math.PI / 2; dirty = true; }); });
    }
  } catch (error) { console.warn('No se pudo iniciar el modelo de NeonBoy:', error); fallback(); }
  const handPosition = new THREE.Vector3();
  function frame(now) {
    if (!alive) return;
    frameId = requestAnimationFrame(frame);
    if (!visible || document.hidden || lost) { last = 0; return; }
    const casting = castAge < castLength + 1;
    if (motion.paused && !dirty && !casting) return;
    if (!dirty && now - last < (coarse ? 1000 / 30 : 1000 / 45)) return;
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    if (!motion.paused) age += dt;
    yaw += (targetYaw - yaw) * (motion.paused ? 1 : .15); turntable.rotation.y = yaw + tilt + (motion.paused ? 0 : Math.sin(age * .45) * .055);
    if (mixer && (!motion.paused || casting)) mixer.update(dt);
    if (casting) {
      castAge += dt;
      if (castAge > castLength && !returning) { returning = true; idle.reset().setEffectiveWeight(1).fadeIn(.2).play(); power.fadeOut(.2); }
      orb.visible = castAge > .1 && castAge < castLength + .65;
      if (hand) { hand.getWorldPosition(handPosition); orb.position.copy(handPosition); } else orb.position.set(.6, 1.5, .4);
      orb.position.z += Math.max(0, castAge - castLength * .7) * 2.3;
      const pulse = Math.max(.02, Math.sin(Math.min(1, castAge / (castLength + .65)) * Math.PI)); orb.scale.setScalar(pulse);
    } else orb.visible = false;
    ring.material.opacity = motion.paused ? .35 : .33 + Math.sin(age * 1.5) * .1;
    canvas.dataset.rotation = turntable.rotation.y.toFixed(3); renderer.render(scene, camera); dirty = false;
  }
  resize(); frameId = requestAnimationFrame(frame);
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    alive = false; cancelAnimationFrame(frameId); resizeObserver.disconnect(); intersectionObserver.disconnect(); unsubscribe();
    mixer?.stopAllAction(); const geometries = new Set(), materials = new Set(), textures = new Set([texture]);
    scene.traverse(object => { if (object.geometry) geometries.add(object.geometry); for (const material of [].concat(object.material || [])) { materials.add(material); for (const value of Object.values(material)) if (value?.isTexture) textures.add(value); } });
    geometries.forEach(item => item.dispose()); materials.forEach(item => item.dispose()); textures.forEach(item => item.dispose()); environment.dispose(); renderer.dispose();
  });
}
