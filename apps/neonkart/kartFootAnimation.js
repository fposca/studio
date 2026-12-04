import * as THREE from 'three';

// Transfer the kick to a differently proportioned Neonboy without replacing
// his bone lengths, bind pose or adding tracks for fingers the rig lacks.
export function retargetFootClip(clip, sourceRoot, targetRoot) {
  const result = clip.clone();
  const sourceHips = sourceRoot.getObjectByName('mixamorigHips');
  const targetHips = targetRoot.getObjectByName('mixamorigHips');
  const ratio = sourceHips?.position.y ? targetHips.position.y / sourceHips.position.y : 1;
  result.tracks = result.tracks.filter(track => {
    const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(track.name);
    const source = sourceRoot.getObjectByName(nodeName), target = targetRoot.getObjectByName(nodeName);
    if (!source || !target) return false;
    const values = track.values;
    if (propertyName === 'quaternion') {
      const correction = target.quaternion.clone().multiply(source.quaternion.clone().invert());
      const q = new THREE.Quaternion();
      for (let i = 0; i < values.length; i += 4) q.fromArray(values, i).premultiply(correction).normalize().toArray(values, i);
    } else if (propertyName === 'position') {
      for (let i = 0; i < values.length; i++) {
        const axis = i % 3;
        values[i] = target.position.getComponent(axis) + (target === targetHips ? (values[i] - source.position.getComponent(axis)) * ratio : 0);
      }
    } else if (propertyName === 'scale') {
      for (let i = 0; i < values.length; i++) values[i] = target.scale.getComponent(i % 3);
    }
    return true;
  });
  return result;
}
