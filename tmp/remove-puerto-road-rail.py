from pathlib import Path

path = Path('apps/neonkart/PuertoMaderoTrackScenery.js')
source = path.read_text(encoding='utf-8')
source = source.replace(
    "import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';",
    "import { sampleTrack, nearestTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';",
    1,
)
old = '''  // Working port: stone promenades, bollards, cranes and brick warehouses.
  for(const side of [-1,1]){
    for(let z=-145;z<=145;z+=13){const x=side*91;
      inst(cylinderGeo,dark,x,-.2,z,.45,.65,.45);inst(boxGeo,stone,x,-.55,z,2,.25,3.2);
      inst(boxGeo,dark,x,1,z,1.7,.15,.2);
    }
    for(let z=-148;z<=148;z+=2.7){inst(boxGeo,dark,side*99,.55,z,.11,1.2,.11);if(Math.round(z)%3===0)inst(boxGeo,white,side*99,1.12,z,.16,.12,.16);}
    inst(boxGeo,dark,side*99,1.12,0,.12,.12,300);
  }
'''
new = '''  // Bollards stay on the quay. A fixed straight railing used to cut across
  // the curving road here, so keep the waterfront open at those crossings.
  for(const side of [-1,1]){
    for(let z=-145;z<=145;z+=13){const x=side*91;
      if(nearestTrack(x,z).distance<TRACK_WIDTH/2+4)continue;
      inst(cylinderGeo,dark,x,-.2,z,.45,.65,.45);inst(boxGeo,stone,x,-.55,z,2,.25,3.2);
      inst(boxGeo,dark,x,1,z,1.7,.15,.2);
    }
  }
'''
assert old in source, 'Expected fixed railing section was not found'
path.write_text(source.replace(old, new, 1), encoding='utf-8')
