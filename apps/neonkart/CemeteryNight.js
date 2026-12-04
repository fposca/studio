import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';

// A single sky dome and one instanced mist layer keep the night inexpensive on mobile.
// The panorama already contains the full moon; remap its elevation without adding a second moon.
export function createCemeteryNight(scene, sky, lanterns) {
  const root = new THREE.Group(); root.name = 'Recoleta / noche de luna llena'; scene.add(root);
  const skyGeometry = new THREE.SphereGeometry(190, 32, 20);
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: { uSky: { value: sky }, uHorizon: { value: new THREE.Color(0x192737) } },
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vDirection;
      void main() { vDirection = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uSky; uniform vec3 uHorizon; varying vec3 vDirection;
      void main() {
        vec3 direction = normalize(vDirection);
        float u = fract(atan(direction.z, direction.x) / 6.2831853 + .88);
        float elevation = asin(clamp(direction.y, -1.0, 1.0)) / 1.5707963;
        float v = elevation >= 0.0 ? .4 + .6 * pow(elevation, .30) : .4 * (1.0 + elevation);
        vec3 sky = texture2D(uSky, vec2(u, v)).rgb;
        sky = mix(sky, uHorizon, .38 * pow(1.0 - max(direction.y, 0.0), 9.0));
        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(skyGeometry, skyMaterial); dome.name = 'Cielo / luna llena entre nubes';
  dome.frustumCulled = false; dome.renderOrder = -1000; root.add(dome);
  const plane = new THREE.PlaneGeometry(1, 1);
  const mistMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x8098aa) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying float vSeed; varying float vDistance;
      void main() {
        vUv = uv;
        vec4 center = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vSeed = dot(center.xz, vec2(.13, .19));
        vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
        vec3 world = center.xyz + right * position.x * length(instanceMatrix[0].xyz);
        world.y += position.y * length(instanceMatrix[1].xyz);
        vec4 view = viewMatrix * vec4(world, 1.0);
        vDistance = length(view.xyz);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor;
      varying vec2 vUv; varying float vSeed; varying float vDistance;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
          mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec2 p = vUv * vec2(4.0, 2.0) + vec2(vSeed - uTime * .07, uTime * .018);
        float cloud = noise(p) * .6 + noise(p * 2.1 + 7.0) * .28 + noise(p * 4.3) * .12;
        float edge = smoothstep(0.0, .22, vUv.x) * smoothstep(0.0, .22, 1.0 - vUv.x);
        edge *= smoothstep(0.0, .22, vUv.y) * smoothstep(0.0, .62, 1.0 - vUv.y);
        float range = smoothstep(3.0, 12.0, vDistance) * (1.0 - smoothstep(85.0, 165.0, vDistance));
        float alpha = edge * range * smoothstep(.19, .78, cloud) * .29;
        gl_FragColor = vec4(uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mist = new THREE.InstancedMesh(plane, mistMaterial, 72);
  mist.name = 'Neblina baja / pasajes y mausoleos'; mist.userData.sceneryManaged = true;
  // Camera-facing quads extend beyond the bounds of their source plane.
  mist.frustumCulled = false; mist.renderOrder = 2; root.add(mist);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 72; i++) {
    const p = sampleTrack((Math.floor(i / 2) + .35) / 36, (i % 2 ? 1 : -1) * (TRACK_WIDTH / 2 + 1.2));
    dummy.position.copy(p.position); dummy.position.y = 1.1 + (i % 3) * .17;
    dummy.scale.set(28 + (i % 4) * 3, 3.3 + (i % 3) * .35, 1); dummy.updateMatrix();
    mist.setMatrixAt(i, dummy.matrix);
  }
  mist.instanceMatrix.needsUpdate = true;

  // Only the two nearest lanterns illuminate actual geometry; the distant halos are batched.
  const lanternLights = Array.from({ length: 2 }, () => {
    const light = new THREE.PointLight(0xffc582, 78, 17, 2); root.add(light); return light;
  });
  const haloMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(0xffbb6a) } },
    vertexShader: `varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 center = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        center.xy += position.xy * 2.2;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float radius = length(vUv - .5) * 2.0;
        float glow = exp(-radius * radius * 5.5) * (1.0 - smoothstep(.2, 1.0, radius));
        gl_FragColor = vec4(uColor, glow * .3);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const halos = new THREE.InstancedMesh(plane, haloMaterial, lanterns.length);
  halos.name = 'Halos cálidos / faroles de Recoleta'; halos.frustumCulled = false; root.add(halos);
  dummy.scale.setScalar(1);
  lanterns.forEach((p, i) => { dummy.position.copy(p); dummy.updateMatrix(); halos.setMatrixAt(i, dummy.matrix); });
  halos.instanceMatrix.needsUpdate = true;
  const nearest = [null, null], distances = [Infinity, Infinity];
  return {
    update(time, position) {
      mistMaterial.uniforms.uTime.value = time;
      if (!position) return;
      dome.position.copy(position); dome.position.y = 4;
      nearest.fill(null); distances.fill(Infinity);
      for (const p of lanterns) {
        const distance = p.distanceToSquared(position);
        if (distance < distances[0]) {
          nearest[1] = nearest[0]; distances[1] = distances[0]; nearest[0] = p; distances[0] = distance;
        } else if (distance < distances[1]) { nearest[1] = p; distances[1] = distance; }
      }
      lanternLights.forEach((light, i) => {
        light.intensity = nearest[i] ? 78 * (1 - THREE.MathUtils.smoothstep(Math.sqrt(distances[i]), 13, 24)) : 0;
        if (nearest[i]) light.position.copy(nearest[i]);
      });
    },
    dispose() {
      root.removeFromParent(); mist.dispose(); halos.dispose();
      skyGeometry.dispose(); plane.dispose(); skyMaterial.dispose(); mistMaterial.dispose(); haloMaterial.dispose();
    },
  };
}
