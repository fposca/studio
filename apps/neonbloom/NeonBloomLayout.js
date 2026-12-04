import { CAMINITO_WAVES, caminitoPoint, nearestCaminito, clampCaminito } from './NeonBloomCaminitoPath.js';
// The inherited kitchen sits at z = -10. The front counter face reaches -10.805;
// stop the actor center 0.55 m before it, leaving the checkout accessible.
export const COUNTER_FRONT_Z = -10.805;
const DINING_WALK_MIN_Z = COUNTER_FRONT_Z + .55;
const DINING_CAMERA_MIN_Z = COUNTER_FRONT_Z + .15;
// Playable floors leave room for furniture and the character's radius.
export const AREAS = {
  dining: { name:'COMEDOR', x1:-4.55,x2:4.55,z1:DINING_WALK_MIN_Z,z2:17.8 },
  passage: { name:'PASILLO', x1:-3.35,x2:3.35,z1:17.2,z2:21.5 },
  arcade: { name:'SAL\u00d3N RECREATIVO', x1:-8.5,x2:8.5,z1:20.8,z2:40.4 },
  depot: { name:'DEP\u00d3SITO', x1:-8.5,x2:8.5,z1:43.7,z2:64.5 },
  graveEntrance: { name:'P\u00d3RTICO', x1:-137,x2:-113,z1:-22,z2:16 },
  graveRows: { name:'PANTEONES', x1:-137,x2:-113,z1:-64,z2:-22 },
  graveCrypt: { name:'CRIPTAS', x1:-137,x2:-113,z1:-107,z2:-64 },
  cityNorth: { name:'9 DE JULIO',x1:13,x2:28,z1:18,z2:95 },
  cityObelisk: { name:'OBELISCO',x1:-28,x2:28,z1:-30,z2:18 },
  cityDrive1: { name:'AVENIDA NORTE',x1:13,x2:28,z1:-76,z2:-30 },
  cityDrive2: { name:'AVENIDA CENTRAL',x1:13,x2:28,z1:-125,z2:-76 },
  cityDrive3: { name:'AVENIDA SUR',x1:13,x2:28,z1:-174,z2:-125 },
  cityDrive4: { name:'SALIDA DE LA CIUDAD',x1:13,x2:28,z1:-225,z2:-174 },
  bocaGate:{name:'ENTRADA DE LA BOCA',progress:CAMINITO_WAVES[0]},
  bocaMurals:{name:'CALLE DE LOS MURALES',progress:CAMINITO_WAVES[1]},
  bocaCorners:{name:'CONVENTILLOS',progress:CAMINITO_WAVES[2]},
  bocaBombonera:{name:'CAMINO A LA BOMBONERA',progress:CAMINITO_WAVES[3]},
  bocaMarket:{name:'PASEO DE CAMINITO',progress:CAMINITO_WAVES[4]},
  bocaExit:{name:'SALIDA DE LA BOCA',progress:CAMINITO_WAVES[5]},
};
export const INTERACTABLES = [
  {id:'gate',kind:'gate',label:'ABRIR SAL\u00d3N RECREATIVO',x:2.8,z:16.6,stage:0,zone:'dining'},
  {id:'power',kind:'power',label:'RESTABLECER ENERG\u00cdA',x:-7.6,z:37.4,stage:0,zone:'arcade'},
  {id:'exit',kind:'exit',label:'ABRIR SALIDA',x:0,z:63.2,stage:1,zone:'depot'},
  {id:'dining-ammo',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:-3.8,z:2.5,stage:0,zone:'dining'},
  {id:'dining-health',kind:'supply',reward:'health',label:'BOTIQU\u00cdN +30',x:3.8,z:12,stage:0,zone:'dining'},
  {id:'arcade-ammo',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:7.5,z:24,stage:0,zone:'arcade'},
  {id:'arcade-health',kind:'supply',reward:'health',label:'BOTIQU\u00cdN +30',x:-7.5,z:32,stage:0,zone:'arcade'},
  {id:'depot-ammo',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:-7.5,z:47.5,stage:1,zone:'depot'},
  {id:'depot-health',kind:'supply',reward:'health',label:'BOTIQU\u00cdN +30',x:7.5,z:58,stage:1,zone:'depot'},
  {id:'grave-exit',kind:'exit',label:'ABRIR EL PORT\u00d3N',x:-125,z:-103,stage:2,zone:'graveCrypt'},
  {id:'grave-ammo-1',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:-134,z:-9,stage:2,zone:'graveEntrance'},
  {id:'grave-health-1',kind:'supply',reward:'health',label:'BOTIQU\u00cdN +30',x:-116,z:-33,stage:2,zone:'graveRows'},
  {id:'grave-ammo-2',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:-134,z:-73,stage:2,zone:'graveCrypt'},
  {id:'grave-health-2',kind:'supply',reward:'health',label:'BOTIQU\u00cdN +30',x:-116,z:-91,stage:2,zone:'graveCrypt'},
  {id:'city-vehicle',kind:'vehicle',label:'SUBIR AL VEH\u00cdCULO',x:20,z:-25,stage:3,zone:'cityObelisk'},
  {id:'city-exit',kind:'exit',label:'SALIR DE BUENOS AIRES',x:20,z:-215,stage:3,zone:'cityDrive4'},
  {id:'city-ammo-1',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:27,z:60,stage:3,zone:'cityNorth'},
  {id:'city-health-1',kind:'supply',reward:'health',label:'BOTIQU\u00cdN +30',x:27,z:15,stage:3,zone:'cityObelisk'},
  {id:'city-health-plaza',kind:'supply',reward:'health',label:'BOTIQUIN +30',x:-20,z:25,stage:3,zone:'cityNorth'},
  {id:'city-ammo-plaza',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:-22,z:10,stage:3,zone:'cityObelisk'},
  {id:'caminito-ammo-1',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:-146.25,z:-43.9,stage:4,zone:'bocaGate'},
  {id:'caminito-health-1',kind:'supply',reward:'health',label:'BOTIQUIN +30',x:-139.1,z:-106.55,stage:4,zone:'bocaMurals'},
  {id:'caminito-ammo-2',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:-97.5,z:-149,stage:4,zone:'bocaCorners'},
  {id:'caminito-health-2',kind:'supply',reward:'health',label:'BOTIQUIN +30',x:-39.5,z:-167.3,stage:4,zone:'bocaBombonera'},
  {id:'caminito-ammo-3',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:21.5,z:-169,stage:4,zone:'bocaMarket'},
  {id:'caminito-exit',kind:'exit',label:'ABRIR LA SALIDA',x:85.3,z:-152.2,stage:4,zone:'bocaExit'},
  {id:'city-ammo-2',kind:'supply',reward:'ammo',label:'CAJA DE MUNICIONES',x:27,z:-23,stage:3,zone:'cityObelisk'},
];
export const BARRELS = [
  {id:'d1',x:-3.7,z:6,stage:0,zone:'dining'},{id:'d2',x:3.7,z:-.5,stage:0,zone:'dining'},
  {id:'a1',x:-5.7,z:26,stage:0,zone:'arcade'},{id:'a2',x:5.7,z:34,stage:0,zone:'arcade'},
  {id:'p1',x:-5.8,z:52,stage:1,zone:'depot'},{id:'p2',x:5.8,z:59,stage:1,zone:'depot'},
  {id:'g1',x:-131,z:-12,stage:2,zone:'graveEntrance'},{id:'g2',x:-119,z:-49,stage:2,zone:'graveRows'},
  {id:'g3',x:-131,z:-84,stage:2,zone:'graveCrypt'},
  {id:'c1',x:26,z:42,stage:3,zone:'cityNorth'},{id:'c2',x:27,z:-8,stage:3,zone:'cityObelisk'},
];
export const SPAWNS = {
  dining:[[-3.5,-1],[3.5,-1],[-3.8,7],[3.8,7],[-3.6,16],[3.6,16]],
  arcade:[[-7.8,23],[7.8,23],[-7.8,31],[7.8,31],[-6.5,39],[6.5,39]],
  depot:[[-7.8,46],[7.8,46],[-7.8,55],[7.8,55],[-6.5,63],[6.5,63]],
  graveEntrance:[[-134,9],[-116,9],[-134,-8],[-116,-8],[-133,-19],[-117,-19]],
  graveRows:[[-134,-27],[-116,-27],[-134,-43],[-116,-43],[-133,-59],[-117,-59]],
  graveCrypt:[[-134,-69],[-116,-69],[-134,-83],[-116,-83],[-133,-98],[-117,-98]],
  cityNorth:[[15,82],[25,79],[20,72],[15,64],[25,59],[20,51]],
  cityObelisk:[[15,16],[25,14],[20,8],[15,0],[25,-8],[20,-16]],
  cityDrive1:[[15,-36],[25,-40],[20,-45],[15,-52],[25,-60],[20,-68]],
  cityDrive2:[[15,-82],[25,-87],[20,-94],[15,-101],[25,-110],[20,-118]],
  cityDrive3:[[15,-132],[25,-138],[20,-145],[15,-153],[25,-161],[20,-169]],
  cityDrive4:[[15,-180],[25,-186],[20,-193],[15,-201],[25,-209],[20,-216]],
};
// The whole plaza is playable. The monument itself remains solid.
export const CITY_MONUMENT = Object.freeze({x:0,z:-5,halfExtent:12.8});
export function insideCityMonument(x,z){return Math.abs(x-CITY_MONUMENT.x)<CITY_MONUMENT.halfExtent&&Math.abs(z-CITY_MONUMENT.z)<CITY_MONUMENT.halfExtent;}
export function cityDetourTarget(from,to){
  let crosses=false;
  for(let i=1;i<12;i++){
    const t=i/12;
    if(insideCityMonument(from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t)){crosses=true;break;}
  }
  if(!crosses)return to;
  const h=CITY_MONUMENT.halfExtent+2.1,z=CITY_MONUMENT.z;
  if(Math.abs(to.x-from.x)>=Math.abs(to.z-from.z)){
    const north=z+h,south=z-h;
    const via=Math.abs(from.z-north)+Math.abs(to.z-north)<Math.abs(from.z-south)+Math.abs(to.z-south)?north:south;
    return Math.abs(from.z-via)>.6?{x:from.x,z:via}:{x:to.x,z:via};
  }
  const west=-h,east=h;
  const via=Math.abs(from.x-west)+Math.abs(to.x-west)<Math.abs(from.x-east)+Math.abs(to.x-east)?west:east;
  return Math.abs(from.x-via)>.6?{x:via,z:from.z}:{x:via,z:to.z};
}
export function arenaRects({stage=0,gateOpen=false}={}) {
  return stage===4?[{x1:-158,x2:110,z1:-183,z2:18}]:stage===3?[{x1:-28,x2:28,z1:-225,z2:95}]:stage===2?[AREAS.graveEntrance,AREAS.graveRows,AREAS.graveCrypt]:stage===1?[AREAS.depot]:gateOpen?[AREAS.dining,AREAS.passage,AREAS.arcade]:[AREAS.dining];
}
const STAGE4_ZONES=['bocaGate','bocaMurals','bocaCorners','bocaBombonera','bocaMarket','bocaExit'];
export function areaAt(position,stage=0){return stage===4?STAGE4_ZONES[Math.min(5,Math.floor(nearestCaminito(position).progress/.06))]:stage===3?position.z< -174?'cityDrive4':position.z< -125?'cityDrive3':position.z< -76?'cityDrive2':position.z< -30?'cityDrive1':position.z<18?'cityObelisk':'cityNorth':stage===2?position.z< -64?'graveCrypt':position.z< -22?'graveRows':'graveEntrance':stage===1?'depot':position.z>20?'arcade':'dining';}
export function spawnPositions(zone,hero,wave=0){
  const points=SPAWNS[zone].map(([x,z],i)=>({x,z,order:(i+wave*2)%6,distance:Math.hypot(x-hero.x,z-hero.z)}));
  return points.sort((a,b)=>(a.distance<5)-(b.distance<5)||a.order-b.order);
}
// Place a wave across a walkable stretch instead of repeating three fixed lanes.
// Prepared waves stay near the far end of their zone until they are activated.
export function scatterWavePositions(zone,hero,members,{stage=0,prepared=false,occupied=[],random=Math.random}={}){
  if(stage===4){
    const placed=[],props=INTERACTABLES.filter(prop=>prop.stage===4);
    for(const member of members){
      let best=null,bestClearance=-Infinity;
      for(let attempt=0;attempt<180;attempt++){
        const progress=AREAS[zone].progress+(random()-.5)*(attempt<120?.024:.037);
        const lane=(random()-.5)*16;
        const point=caminitoPoint(progress,lane),radius=member.radius;
        const clearance=Math.min(Math.hypot(point.x-hero.x,point.z-hero.z)-(5.4+radius*.5),
          ...[...occupied,...placed].map(other=>Math.hypot(point.x-other.x,point.z-other.z)-(radius+other.radius+.65)),
          ...props.map(prop=>Math.hypot(point.x-prop.x,point.z-prop.z)-(radius+1.2)));
        if(clearance>bestClearance){bestClearance=clearance;best={x:point.x,z:point.z,radius};}
        if(clearance>=0){best={x:point.x,z:point.z,radius};break;}
      }
      placed.push(best);
    }
    return placed;
  }
  const area=AREAS[zone],centerX=(area.x1+area.x2)/2;
  const direction=hero.z-area.z1>area.z2-hero.z?-1:1;
  const nearZ=Math.max(area.z1+2,Math.min(area.z2-2,hero.z+direction*8.5));
  const farZ=direction<0?area.z1+1.4:area.z2-1.4;
  const centerZ=stage===3?area.z2-16:prepared?farZ-direction*3.5:nearZ;
  const spread=stage===3?12:prepared?3.5:6.5;
  const placed=[];
  for(const member of members){
    const radius=member.radius,margin=Math.max(1.1,radius+.35);
    const minX=area.x1+margin,maxX=area.x2-margin;
    const minZ=area.z1+margin,maxZ=area.z2-margin;
    const nearbyProps=[...INTERACTABLES,...BARRELS].filter(prop=>prop.stage===stage&&prop.zone===zone);
    let chosen=null,best=null,bestClearance=-Infinity;
    for(let attempt=0;attempt<160;attempt++){
      // A full-zone fallback keeps unusually crowded waves from piling up.
      const wide=attempt>=110;
      const low=wide?minZ:Math.max(minZ,centerZ-spread);
      const high=wide?maxZ:Math.min(maxZ,centerZ+spread);
      const x=member.kind==='giant'?centerX:minX+random()*(maxX-minX);
      const z=low+random()*Math.max(0,high-low);
      if(stage===3&&insideCityMonument(x,z))continue;
      const clearance=Math.min(
        Math.hypot(x-hero.x,z-hero.z)-(5.2+radius*.45),
        ...[...occupied,...placed].map(other=>Math.hypot(x-other.x,z-other.z)-(radius+other.radius+.65)),
        ...nearbyProps.map(prop=>Math.hypot(x-prop.x,z-prop.z)-(radius+(prop.kind==='vehicle'?2.7:1.15)))
      );
      if(clearance>bestClearance){bestClearance=clearance;best={x,z,radius};}
      if(clearance>=0){chosen={x,z,radius};break;}
    }
    placed.push(chosen||best);
  }
  return placed;
}
export function waveDestination(stage,wave,lastWave){
  if(stage===0&&wave===1)return 'gate';
  if(stage===2&&wave===1)return 'walkToRows';
  if(stage===2&&wave===3)return 'walkToCrypt';
  if(stage===4)return wave===lastWave?'caminito-exit':'walkToCaminito';
  if(stage===3&&wave===0)return 'walkToObelisk';
  if(stage===3&&wave===1)return 'city-vehicle';
  if(wave===lastWave)return stage===0?'power':stage===2?'grave-exit':stage===3?'city-exit':'exit';
  return 'next';
}
export function projectileBlocked(projectile,{stage=0,gateOpen=false}={}){
  if(stage===4)return nearestCaminito(projectile).distance>13;
  if(stage===3)return projectile.z< -229||projectile.z>99||projectile.x< -29||projectile.x>29||insideCityMonument(projectile.x,projectile.z);
  if(stage===2)return projectile.x< -140||projectile.x> -110||projectile.z< -112||projectile.z>19;
  if(Math.abs(projectile.x)>10.5||projectile.z<COUNTER_FRONT_Z||projectile.z>66)return true;
  if(stage===1)return projectile.z<43;
  const a=projectile.prevZ??projectile.z,b=projectile.z;
  if((a<19&&b>=19)||(a>19&&b<=19)){
    const t=(19-a)/(b-a),x=(projectile.prevX??projectile.x)+(projectile.x-(projectile.prevX??projectile.x))*t;
    return !gateOpen||Math.abs(x)>3.95;
  }
  return projectile.z>41.5||(!gateOpen&&projectile.z>=19)||projectile.z<19&&Math.abs(projectile.x)>7.5;
}

export function constrainCamera(eye,desired,{stage=0,gateOpen=false}={}){
  if(stage===4){const point=clampCaminito(desired,19);return {...point,y:Math.max(.3,Math.min(24,desired.y))};}
  if(stage===3)return {x:Math.max(-75,Math.min(75,desired.x)),y:Math.max(.3,Math.min(28,desired.y)),z:Math.max(-235,Math.min(105,desired.z))};
  if(stage===2)return {x:Math.max(-139,Math.min(-111,desired.x)),y:Math.max(.3,Math.min(18,desired.y)),z:Math.max(-111,Math.min(19,desired.z))};
  const floors=[{x1:-7.45,x2:7.45,z1:DINING_CAMERA_MIN_Z,z2:18.9}];
  if(gateOpen||stage===1)floors.push({x1:-10.5,x2:10.5,z1:18.9,z2:41.85});
  if(stage===1)floors.push({x1:-10.5,x2:10.5,z1:41.85,z2:66.5});
  const length=Math.hypot(desired.x-eye.x,desired.y-eye.y,desired.z-eye.z),steps=Math.max(1,Math.ceil(length/.15));
  const point=t=>({x:eye.x+(desired.x-eye.x)*t,y:eye.y+(desired.y-eye.y)*t,z:eye.z+(desired.z-eye.z)*t});
  const inside=p=>p.y>=.3&&p.y<=(p.z<19?5.65:6.85)
    &&floors.some(r=>p.x>=r.x1&&p.x<=r.x2&&p.z>=r.z1&&p.z<=r.z2)
    &&!(Math.abs(p.z-19)<.3&&Math.abs(p.x)>3.85)
    &&!(Math.abs(p.z-42)<.3&&Math.abs(p.x)>4.05);
  let lastT=0;
  for(let i=1;i<=steps;i++){
    const t=i/steps;
    if(!inside(point(t))){
      // Resolve the wall/ceiling contact continuously. Returning the last
      // .15 m sample made the camera and its FOV hop between steps while walking.
      let low=lastT,high=t;
      for(let j=0;j<10;j++){const mid=(low+high)/2;if(inside(point(mid)))low=mid;else high=mid;}
      return point(Math.max(0,low-.012/Math.max(length,.001)));
    }
    lastT=t;
  }
  return desired;
}
