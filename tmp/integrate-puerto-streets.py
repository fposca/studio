from pathlib import Path
p=Path('apps/neonkart/PuertoMaderoTrackScenery.js');s=p.read_text(encoding='utf-8')
s=s.replace("import { buildHarborRoadDetails } from './PuertoMaderoRoad.js';", "import { buildHarborRoadDetails } from './PuertoMaderoRoad.js';\nimport { buildHarborPromenade } from './PuertoMaderoPromenade.js';\nimport { createHarborStartGate } from './PuertoMaderoStartGate.js';")
s='\n'.join(line for line in s.split('\n') if not line.startswith('  const paving =') and not line.startswith('  const cyan =') and "mesh(ribbon(0,TRACK_WIDTH+4" not in line and "mesh(ribbon(side*(TRACK_WIDTH/2+1.85)" not in line)
start=s.index('  const n=Math.floor(TRACK_LENGTH/5);')
end=s.index('  buildHarborRoadDetails(',start)
s=s[:start]+'''  const n=Math.floor(TRACK_LENGTH/5);
  for(let i=1;i<n;i+=2){
    const p=sampleTrack(i/n,0);inst(boxGeo,yellow,p.position.x,.012,p.position.z,.11,.018,2.5,p.heading);
  }
  buildHarborPromenade({root,geo,mat,canvas,rand,maps,ribbon,inst,boxGeo});
''' +s[end:]
start=s.index('  // Promenade lights follow the circuit,')
end=s.index('  for(const [parent,vertices] of threadBatches)',start)
s=s[:start]+s[end:]
start=s.index('  // Start/finish arch styled')
end=s.index('  const sun=new THREE.DirectionalLight',start)
s=s[:start]+'''  const startGate=createHarborStartGate({root,geo,mat,canvas,maps});
''' +s[end:]
s='\n'.join('      startGate.update(racing,countdown);' if '      lamps.forEach(' in line else line for line in s.split('\n'))
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/PuertoMaderoPromenade.js');s=p.read_text(encoding='utf-8')
s=s.replace("at.heading+=side>0?Math.PI/2:-Math.PI/2;benches.push(at);", "at.heading+=side>0?Math.PI/2:-Math.PI/2;if(lights.every(light=>light.position.distanceToSquared(at.position)>18))benches.push(at);")
s=s.replace("for(let i=0;i<20;i++)for(const side of [-1,1])planters.push(sampleTrack((i+.65)/20,side*(TRACK_WIDTH/2+5.75)));", "for(let i=0;i<18;i++)for(const side of [-1,1]){\n    const at=sampleTrack((i+.75)/18,side*(TRACK_WIDTH/2+5.75));\n    if([...lights,...benches].every(prop=>prop.position.distanceToSquared(at.position)>20))planters.push(at);\n  }")
p.write_text(s,encoding='utf-8')
