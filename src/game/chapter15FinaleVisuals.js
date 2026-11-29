import { createRuloEscapePath, advanceRuloEscapePath } from "./chapter15RuloEscape.js";
import * as THREE from "three";

// Chapter 15 owns every effect. The original jukebox and all other store variants
// retain their geometry, material and NPC state.
export function createChapter15FinaleVisuals(scene, jukebox, records = []) {
  const root = new THREE.Group();
  root.name = "chapter15-last-door";
  jukebox.add(root);
  const portal = new THREE.Group();
  portal.position.set(0, 4.35, -1.08);
  root.add(portal);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 48),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { time: { value: 0 }, alpha: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec2 vUv;uniform float time;uniform float alpha;void main(){vec2 p=vUv-.5;float r=length(p)*2.;float wave=sin(r*26.-time*3.)*.07;float edge=smoothstep(1.,.53,r);vec3 violet=vec3(.30,.035,.48);vec3 red=vec3(.68,.025,.12);vec3 color=mix(violet,red,smoothstep(.25,.95,r+wave));float bands=.77+.23*sin(time*1.5+r*34.);gl_FragColor=vec4(color*bands,alpha*edge*.84);}"
    })
  );
  portal.add(disc);
  const rings = [1.03, 1.28, 1.51].map((radius, index) => {
    const material = new THREE.MeshBasicMaterial({
      color: [0xb175ff, 0xe04b9e, 0xef546a][index],
      transparent: true, opacity: 0, depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, .028 + index * .006, 8, 64), material);
    mesh.position.z = .03 + index * .025;
    portal.add(mesh);
    return mesh;
  });
  const rays = [];
  for (let i = 0; i < 8; i++) {
    const material = new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf874a3 : 0x9b63f0, transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.022, .28 + i % 3 * .13), material);
    const angle = i * Math.PI / 4;
    mesh.position.set(Math.sin(angle) * 1.63, Math.cos(angle) * 1.63, .1);
    mesh.rotation.z = -angle;
    portal.add(mesh); rays.push(mesh);
  }
  const fracturePoints = [];
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = side * (1.13 + i * .25), y = 1.05 + i * .5;
    fracturePoints.push(x, y, .86, x + side * .17, y + .3, .86);
  }
  const fractures = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(fracturePoints, 3)),
    new THREE.LineBasicMaterial({ color: 0xb070ef, transparent: true, opacity: 0, depthWrite: false })
  );
  root.add(fractures);
  const pulse = new THREE.PointLight(0x9d48d8, 0, 7, 2);
  pulse.position.set(0, 3.8, .45); root.add(pulse);
  const original = records.map(record => ({ record, y: record.position.y }));
  const target = new THREE.Vector3();
  let escapePath = null, escape = null, liftAge = 0;
  let time = 0, reveal = 0, opening = 0, reported = false;
  const snapshot = { opening: 0, fractures: 0, ruloVisible: true };
  function update(dt, progress, paused, reducedMotion, npcActors) {
    const activeDt = paused ? 0 : Math.min(dt, .05);
    time += activeDt;
    const revealTarget = progress?.revelationStarted ? 1 : 0;
    const portalTarget = progress?.portalOpen ? 1 : 0;
    reveal += (revealTarget - reveal) * Math.min(1, activeDt * .55);
    opening += (portalTarget - opening) * Math.min(1, activeDt * .7);
    portal.visible = opening > .015;
    fractures.material.opacity = reveal * .24;
    fractures.visible = reveal > .02;
    snapshot.opening = Number(opening.toFixed(2));
    snapshot.fractures = Number(fractures.material.opacity.toFixed(2));
    const breathe = reducedMotion ? 1 : .88 + .12 * Math.sin(time * 1.8);
    disc.material.uniforms.time.value = time;
    disc.material.uniforms.alpha.value = opening;
    rings.forEach((ring, i) => {
      ring.material.opacity = opening * (.65 + .2 * breathe);
      ring.rotation.z = (i % 2 ? -1 : 1) * time * (.06 + i * .025);
      ring.scale.setScalar(1 + opening * .025 * (reducedMotion ? 0 : Math.sin(time * 1.3 + i)));
    });
    rays.forEach((ray, i) => { ray.material.opacity = opening * (.20 + .10 * Math.sin(time * 2 + i)); });
    pulse.intensity = opening * (reducedMotion ? .48 : .42 + .09 * Math.sin(time * 1.7));
    for (let i = 0; i < original.length; i++) {
      const {record,y} = original[i];
      record.position.y = y + (reducedMotion ? 0 : reveal * Math.sin(time * 4.5 + i * 1.7) * .006);
    }
    const actor = npcActors?.actors?.get("rulo");
    if (actor) {
      if (progress?.ruloDeparture || progress?.ruloEscaped) actor.prompt.visible = false;
      if (progress?.ruloEscaped) actor.root.visible = false;
      else if (progress?.ruloDeparture) {
        if (!escapePath) {
          escapePath = createRuloEscapePath(actor.root.position, npcActors?.getPosition("roxy")?.z);
          escape = { ...escapePath[0], index: 1, yaw: actor.root.rotation.y };
        }
        if (!escape.done) {
          escape = advanceRuloEscapePath(escape, escapePath, activeDt);
          actor.root.position.set(escape.x, 0, escape.z);
          const delta = Math.atan2(Math.sin(escape.yaw - actor.root.rotation.y), Math.cos(escape.yaw - actor.root.rotation.y));
          actor.root.rotation.y += delta * Math.min(1, activeDt * 7);
        } else {
          // Only the final step rises into the elevated aperture of the jukebox.
          liftAge += activeDt;
          const u = Math.min(1, liftAge / 1.7);
          const smooth = u * u * (3 - 2 * u);
          jukebox.getWorldPosition(target);
          actor.root.position.set(
            escape.x + (target.x - escape.x) * smooth,
            3.8 * smooth,
            escape.z + (target.z - escape.z) * smooth
          );
          actor.root.scale.setScalar(u > .68 ? Math.max(.015, (1 - u) / .32) : 1);
          actor.root.visible = u < 1;
          if (u >= 1 && !reported) { reported = true; return "rulo-escaped"; }
        }
      }
      snapshot.ruloVisible = actor.root.visible;
    }
    return null;
  }
  function dispose() {
    for (const {record,y} of original) record.position.y = y;
    root.traverse(object => {
      object.geometry?.dispose();
      if (object.material) for (const material of [object.material].flat()) material.dispose();
    });
    root.removeFromParent();
  }
  return {update,dispose,snapshot};
}
