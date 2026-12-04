export const WITCH_SLOW_SECONDS = 4.5;
export const POLICE_TRIGGER_SPEED = 25; // 90 km/h, held rather than a single spike.
export const POLICE_TRIGGER_SECONDS = 1.6;
export const POLICE_HITS_TO_DEFEAT = 1;
export class WitchCurse {
  constructor(){this.remaining=0;}
  hit(){this.remaining=WITCH_SLOW_SECONDS;}
  update(dt){this.remaining=Math.max(0,this.remaining-Math.max(0,dt));}
  get multiplier(){return this.remaining>0?.46:1;}
  reset(){this.remaining=0;}
}
export function newWitchAttack(index=0){return {phase:'patrol',elapsed:0,released:false,cooldown:1.4+index*.17};}
export function advanceWitchAttack(s,dt,distance){
  if(dt<=0||s.phase==='down')return null;
  if(s.phase==='patrol'){
    s.cooldown=Math.max(0,s.cooldown-dt);
    if(s.cooldown===0&&distance>3&&distance<32){s.phase='cast';s.elapsed=0;s.released=false;return 'windup';}
    return null;
  }
  s.elapsed+=dt;
  if(!s.released&&s.elapsed>=1.12){s.released=true;return 'throw';}
  if(s.elapsed>=2.66){s.phase='patrol';s.cooldown=5.5;return 'recover';}
  return null;
}
export function newPoliceState(maxHealth=POLICE_HITS_TO_DEFEAT){return {phase:'idle',health:maxHealth,maxHealth,fastTime:0,cooldown:0,age:0,recover:0,attackIn:2.5,shotIn:3.2,escapeTime:0,hits:new Set()};}
export function advancePoliceTrigger(s,dt,speed,ready=true){
  if(dt<=0||s.phase!=='idle'||!ready)return false;
  s.cooldown=Math.max(0,s.cooldown-dt);
  if(s.cooldown>0){s.fastTime=0;return false;}
  s.fastTime=speed>=POLICE_TRIGGER_SPEED?s.fastTime+dt:0;
  if(s.fastTime<POLICE_TRIGGER_SECONDS)return false;
  Object.assign(s,{phase:'chase',health:s.maxHealth??POLICE_HITS_TO_DEFEAT,fastTime:0,age:0,recover:0,attackIn:2.5,shotIn:3.2,escapeTime:0});s.hits.clear();return true;
}
export function damagePolice(s,token,damage=1){
  if(s.phase==='idle'||s.phase==='down'||s.health<=0||s.hits.has(token))return false;
  s.hits.add(token);s.health=Math.max(0,s.health-damage);s.recover=1.15;s.attackIn=2.5;
  s.phase=s.health===0?'down':'recover';return true;
}
export function forwardTrackGap(from,to,length){let gap=(to-from)%1;if(gap>.5)gap-=1;if(gap<-.5)gap+=1;return gap*length;}
