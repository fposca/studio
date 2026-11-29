from pathlib import Path
p=Path('apps/neonkart/sevenLakesTrack.test.js')
s=p.read_text(encoding='utf-8')
s=s.replace("import assert from 'node:assert/strict';","import assert from 'node:assert/strict';\nimport * as THREE from 'three';\nimport { SevenLakesHazards } from './SevenLakesHazards.js';",1)
s+="""

test('warned rockfall crosses the road once and can be jumped', () => {
  setActiveTrack('sevenLakes');
  const hits = [], sounds = [], scene = new THREE.Scene();
  const hazards = new SevenLakesHazards(scene, null, {
    onPlayer: kind => (hits.push(kind), true), onRival: () => true, onSound: sound => sounds.push(sound),
  });
  try {
    const position = sampleTrack(hazards.rocks[0].progress).position;
    const actor = y => ({ id: 'player', from: new THREE.Vector3(position.x, y, position.z), to: new THREE.Vector3(position.x, y, position.z) });
    hazards.update(.4, [actor(0)]);
    assert.equal(hazards.rocks[0].marker.visible, true);
    assert.deepEqual(hits, []);
    for (let i = 0; i < 120; i++) hazards.update(.04, [actor(0)]);
    assert.deepEqual(hits, ['rock']);
    assert.ok(sounds.includes('lakesRockWarning') && sounds.includes('lakesRockRoll'));
    hazards.reset(); hits.length = 0;
    for (let i = 0; i < 120; i++) hazards.update(.04, [actor(3)]);
    assert.deepEqual(hits, []);
  } finally { hazards.dispose(); setActiveTrack('city'); }
});
"""
p.write_text(s,encoding='utf-8',newline='\n')
print('test added')
