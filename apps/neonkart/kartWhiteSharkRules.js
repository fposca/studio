import { footWeaponDamage } from './kartFootWeapons.js';
export const WHITE_SHARK = Object.freeze({ health:4, spawnDelay:20, approachDistance:95, approachSpeed:12, windupDistance:55, dashSpeed:30, windup:1.15, dashSeconds:1.9, recovery:2.2, reward:1500 });

export function damageWhiteShark(state,type,token) {
  if(state.health<=0||state.phase==='waiting'||state.phase==='down'||state.hits.has(token))return false;
  state.hits.add(token);
  const damage=type==='orb'?4:type==='bazooka'?3:type==='mine'||type==='fire'||type==='harpoon'?2:footWeaponDamage(type);
  state.health=Math.max(0,state.health-damage);
  state.phase=state.health===0?'down':'recover';return true;
}

export function playerRamsShark(contact,from,to,enemyFrom,enemyTo,dt,onFoot=false) {
  if(!contact||dt<=0||onFoot||to.y>2)return false;
  const approach=-((to.x-from.x)*contact.nx+(to.z-from.z)*contact.nz)/dt;
  const closing=approach+((enemyTo.x-enemyFrom.x)*contact.nx+(enemyTo.z-enemyFrom.z)*contact.nz)/dt;
  return approach>=6&&closing>=4;
}
