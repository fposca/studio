import * as THREE from "three";

// A brief launch into the pane: the contact must feel part of the same hit.
export const SNOWMAN_FLIGHT_SECONDS = .08;
export const SNOWMAN_STICK_SECONDS = 2.6;
export const SNOWMAN_SLIDE_SECONDS = .8;
export const SNOWMAN_GLASS_SECONDS = SNOWMAN_STICK_SECONDS + SNOWMAN_SLIDE_SECONDS;
export const SNOWMAN_GLASS_POINT = Object.freeze({ x: .59, y: .37 });

// Reuse the exact struck actor, including its skinned meshes, textures and frozen pose.
// No copy, billboard or replacement snowman is created at the glass.
export function beginSnowmanWindshield(ped) {
  restoreSnowmanWindshield(ped);
  const holder = ped.holder;
  holder.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(holder);
  const center = bounds.getCenter(new THREE.Vector3());
  const parts = [];
  holder.traverse(node => {
    if (!node.isMesh) return;
    parts.push({ node, culled: node.frustumCulled, shadow: node.castShadow });
    node.frustumCulled = false; node.castShadow = false;
  });
  ped.snowWindshield = {
    center: holder.worldToLocal(center.clone()), start: center,
    height: Math.max(.1, bounds.max.y - bounds.min.y),
    scale: holder.scale.clone(), quaternion: holder.quaternion.clone(), parts,
    impacted: false, phase: "flight",
    target: new THREE.Vector3(), targetQuaternion: new THREE.Quaternion(),
    spin: new THREE.Quaternion(), roll: new THREE.Quaternion(), offset: new THREE.Vector3(),
  };
}

export function restoreSnowmanWindshield(ped) {
  const state = ped.snowWindshield;
  if (!state) return;
  ped.holder.scale.copy(state.scale); ped.holder.quaternion.copy(state.quaternion);
  for (const { node, culled, shadow } of state.parts) { node.frustumCulled = culled; node.castShadow = shadow; }
  delete ped.snowWindshield;
}

// flyTime advances with race simulation, so flight, attachment and sliding all pause together.
export function updateSnowmanWindshield(ped, camera) {
  const state = ped.snowWindshield;
  if (!state) return null;
  const age = Math.max(0, ped.flyTime), afterHit = age - SNOWMAN_FLIGHT_SECONDS;
  if (age >= SNOWMAN_FLIGHT_SECONDS + SNOWMAN_GLASS_SECONDS) {
    restoreSnowmanWindshield(ped);
    ped.holder.visible = false; ped.gone = true; ped.cameraFlight = false;
    return "finished";
  }
  const u = THREE.MathUtils.clamp(age / SNOWMAN_FLIGHT_SECONDS, 0, 1);
  const travel = 1 - (1 - u) * (1 - u);
  const slide = THREE.MathUtils.clamp((afterHit - SNOWMAN_STICK_SECONDS) / SNOWMAN_SLIDE_SECONDS, 0, 1);
  const slip = slide * slide;
  // The pane is close to the eye, ahead of other racers and the cockpit geometry.
  // A constant screen proportion in chase, cockpit and narrow/mobile aspect ratios.
  const depth = .6, halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * depth;
  const scale = halfHeight * 2 * .43 / state.height;
  const press = Math.exp(-Math.max(0, afterHit) * 19);
  camera.updateMatrixWorld(true);
  state.target.set((SNOWMAN_GLASS_POINT.x * 2 - 1 + slip * .06) * halfHeight * camera.aspect,
    (1 - SNOWMAN_GLASS_POINT.y * 2 - slip * 1.85) * halfHeight, -depth);
  camera.localToWorld(state.target);
  // The source model faces -Z after normalization; turn its face toward the glass/viewer.
  state.roll.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.16 - slip * .24 + (afterHit >= 0 ? Math.sin(afterHit * 37) * press * .075 : 0));
  state.targetQuaternion.copy(camera.quaternion).multiply(state.roll);
  state.spin.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  state.targetQuaternion.multiply(state.spin);

  const holder = ped.holder;
  if (u < 1) {
    state.phase = "flight";
    const fit = THREE.MathUtils.smoothstep(u, .18, 1);
    holder.scale.copy(state.scale).multiplyScalar(THREE.MathUtils.lerp(1, scale, fit));
    state.spin.setFromEuler(new THREE.Euler(-Math.sin(u * Math.PI) * .28, u * .35, Math.sin(u * Math.PI) * .12));
    holder.quaternion.copy(state.quaternion).multiply(state.spin).slerp(state.targetQuaternion, travel);
    state.target.lerpVectors(state.start, state.target, travel);
    state.target.y += Math.sin(u * Math.PI) * .24;
  } else {
    state.phase = slide > 0 ? "sliding" : "stuck";
    holder.scale.copy(state.scale).multiplyScalar(scale);
    // Compress the same 3D body against the pane; retain enough depth to read its face.
    holder.scale.x *= 1.12 + press * .09;
    holder.scale.y *= .96 - press * .055;
    holder.scale.z *= .23 + press * .04;
    holder.quaternion.copy(state.targetQuaternion);
  }
  state.offset.copy(state.center).multiply(holder.scale).applyQuaternion(holder.quaternion);
  holder.position.copy(state.target).sub(state.offset); holder.visible = true;
  if (u >= 1 && !state.impacted) {
    state.impacted = true; ped.cameraSplat = true;
    return "impact";
  }
  return state.phase;
}
