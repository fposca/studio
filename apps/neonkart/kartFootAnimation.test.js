import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { retargetFootClip } from './kartFootAnimation.js';

test('ice cream kick keeps the new rig proportions and skips missing fingers', () => {
  const source = new THREE.Group(), target = new THREE.Group();
  for (const root of [source, target]) {
    for (const name of ['mixamorigHips', 'mixamorigRightLeg']) {
      const bone = new THREE.Bone(); bone.name = name; bone.position.y = root === source ? 2 : 1; root.add(bone);
    }
  }
  const a = source.getObjectByName('mixamorigRightLeg'), b = target.getObjectByName('mixamorigRightLeg');
  a.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), .3);
  b.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), .5);
  const clip = new THREE.AnimationClip('kick', 1, [
    new THREE.VectorKeyframeTrack('mixamorigRightLeg.position', [0, 1], [0, 2, 0, 0, 2, 0]),
    new THREE.VectorKeyframeTrack('mixamorigHips.position', [0, 1], [0, 2, 0, 0, 3, 0]),
    new THREE.QuaternionKeyframeTrack('mixamorigRightLeg.quaternion', [0, 1], [...a.quaternion, ...a.quaternion]),
    new THREE.QuaternionKeyframeTrack('mixamorigLeftHandIndex1.quaternion', [0, 1], [0, 0, 0, 1, 0, 0, 0, 1]),
  ]);
  const result = retargetFootClip(clip, source, target);
  assert.equal(result.tracks.length, 3);
  assert.deepEqual([...result.tracks[0].values], [0, 1, 0, 0, 1, 0]);
  assert.deepEqual([...result.tracks[1].values], [0, 1, 0, 0, 1.5, 0]);
  assert.ok(Math.abs(new THREE.Quaternion().fromArray(result.tracks[2].values).dot(b.quaternion)) > .99999);
  assert.deepEqual([...clip.tracks[0].values], [0, 2, 0, 0, 2, 0]);
});
