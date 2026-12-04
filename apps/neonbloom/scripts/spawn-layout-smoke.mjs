import assert from 'node:assert/strict';
import { AREAS, INTERACTABLES, BARRELS, scatterWavePositions } from '../NeonBloomLayout.js';
import { STAGES, ENEMIES } from '../NeonBloomData.js';

function seeded(seed){
  return () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}
const heroes=[
  [{x:0,z:13},{x:0,z:1},{x:0,z:25},{x:0,z:32}],
  [{x:0,z:46},{x:0,z:52},{x:0,z:55}],
  [{x:-125,z:12},{x:-125,z:0},{x:-125,z:-30},{x:-125,z:-45},{x:-125,z:-72},{x:-125,z:-84}],
  [{x:20,z:88},{x:20,z:12},{x:20,z:-25},{x:20,z:-75},{x:20,z:-124},{x:20,z:-173}],
];
let total=0;
for(const [stage,config] of STAGES.entries())for(const [wave,entries] of config.waves.entries()){
  const zone=config.zones[wave],area=AREAS[zone],hero=heroes[stage][wave];
  const members=entries.map(entry=>{
    const kind=typeof entry==='string'?entry:entry.kind,boss=typeof entry==='string'?false:entry.boss;
    return {kind,radius:kind==='giant'?2.1:boss?1.25:ENEMIES[kind].radius};
  });
  const props=[...INTERACTABLES,...BARRELS].filter(prop=>prop.stage===stage&&prop.zone===zone);
  const layouts=[];
  for(let seed=1;seed<=60;seed++){
    const positions=scatterWavePositions(zone,hero,members,{stage,random:seeded(seed*7349+stage*101+wave)});
    assert.equal(positions.length,members.length);
    for(const [i,p] of positions.entries()){
      const radius=members[i].radius,margin=Math.max(1.1,radius+.35);
      assert.ok(p.x>=area.x1+margin&&p.x<=area.x2-margin&&p.z>=area.z1+margin&&p.z<=area.z2-margin,stage+'/'+wave+' bounds');
      assert.ok(Math.hypot(p.x-hero.x,p.z-hero.z)>=5.2+radius*.45-.001,stage+'/'+wave+' hero collision '+seed);
      for(const prop of props)assert.ok(Math.hypot(p.x-prop.x,p.z-prop.z)>=radius+(prop.kind==='vehicle'?2.7:1.15)-.001,stage+'/'+wave+' prop collision '+seed);
      for(const other of positions.slice(0,i))assert.ok(Math.hypot(p.x-other.x,p.z-other.z)>=p.radius+other.radius+.65-.001,stage+'/'+wave+' enemy collision '+seed);
      if(members[i].kind==='giant')assert.equal(p.x,(area.x1+area.x2)/2);
    }
    layouts.push(positions.map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join(';'));
    total++;
  }
  assert.ok(new Set(layouts).size>55,stage+'/'+wave+' layouts repeat');
  const first=layouts[0].split(';').map(p=>p.split(',').map(Number));
  assert.ok(new Set(first.map(p=>p[0])).size>1 || members.length===1);
  assert.ok(new Set(first.map(p=>p[1])).size>1 || members.length===1);
}
const prepared=scatterWavePositions('graveRows',heroes[2][2],
  [{kind:'andre',radius:.68},{kind:'woman',radius:.52},{kind:'fat',radius:.76}],
  {stage:2,prepared:true,random:seeded(43)});
assert.ok(prepared.every(p=>p.z< -54));
console.log(JSON.stringify({result:'ok',layouts:total,stages:STAGES.length,preparedFar:true}));
