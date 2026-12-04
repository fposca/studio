import { clampCaminito } from './NeonBloomCaminitoPath.js';
import { WEAPONS } from './NeonBloomData.js';
import { arenaRects, CITY_MONUMENT, insideCityMonument } from './NeonBloomLayout.js';
export function clampToArena(position,options={}) {
  let best=null,distance=Infinity;
  for(const r of arenaRects(options)){
    const point={x:Math.max(r.x1,Math.min(r.x2,position.x)),z:Math.max(r.z1,Math.min(r.z2,position.z))};
    const d=(point.x-position.x)**2+(point.z-position.z)**2;
    if(d<distance){best=point;distance=d;}
  }
  if(options.stage===3&&insideCityMonument(best.x,best.z)){
    const x=best.x-CITY_MONUMENT.x,z=best.z-CITY_MONUMENT.z,h=CITY_MONUMENT.halfExtent;
    if(h-Math.abs(x)<h-Math.abs(z))best.x=CITY_MONUMENT.x+(x<0?-h:h);
    else best.z=CITY_MONUMENT.z+(z<0?-h:h);
  }
  if(options.stage===4)best=clampCaminito(best);
  return best;
}
export function moveInArena(from,to,options={}) {
  const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.18));
  const dx=(to.x-from.x)/steps,dz=(to.z-from.z)/steps;
  let point={x:from.x,z:from.z};
  for(let i=0;i<steps;i++)point=clampToArena({x:point.x+dx,z:point.z+dz},options);
  return point;
}
export function nextWave(stage, currentWave) {
  return currentWave + 1 < stage.waves.length ? currentWave + 1 : null;
}
export function projectileHits(target, projectile) {
  const ax=projectile.prevX ?? projectile.x,az=projectile.prevZ ?? projectile.z;
  const dx=projectile.x-ax,dz=projectile.z-az;
  const t=Math.max(0,Math.min(1,((target.x-ax)*dx+(target.z-az)*dz)/Math.max(.0001,dx*dx+dz*dz)));
  if(target.maxY!==undefined){
    const from=projectile.prevY??projectile.height??1.28,to=projectile.y??projectile.height??1.28;
    const y=from+(to-from)*t;
    if(y+projectile.radius<(target.minY??0)||y-projectile.radius>target.maxY)return false;
  }
  const px=ax+dx*t,pz=az+dz*t;
  return (target.x-px)**2+(target.z-pz)**2 <= (target.radius+projectile.radius)**2;
}
export function canFire(weapon, ammo, cooldown) {
  return !!WEAPONS[weapon] && cooldown <= 0 && (WEAPONS[weapon].ammo === Infinity || ammo[weapon] > 0);
}
