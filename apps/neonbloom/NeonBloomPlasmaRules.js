import { projectileBlocked } from './NeonBloomLayout.js';

// Trace the whole beam, including a shutter or narrowing between two valid ends.
// Small steps find the first obstruction; bisection pins the visible impact to it.
export function tracePlasmaBeam(origin,direction,range,options={}){
  const size=Math.hypot(direction.x,direction.y,direction.z)||1;
  const d={x:direction.x/size,y:direction.y/size,z:direction.z/size};
  const at=t=>({x:origin.x+d.x*t,y:origin.y+d.y*t,z:origin.z+d.z*t});
  const blocked=(p,previous)=>projectileBlocked({...p,prevX:previous.x,prevZ:previous.z},options)||p.y<.08
    ||((options.stage??0)<2&&p.y>(p.z<19?5.65:6.85));
  if(blocked(origin,origin))return {end:{...origin},length:0,blocked:true};
  let previous={...origin},last=0;
  const steps=Math.max(1,Math.ceil(range/.18));
  for(let i=1;i<=steps;i++){
    const distance=range*i/steps,point=at(distance);
    if(blocked(point,previous)){
      let low=last,high=distance;
      for(let j=0;j<12;j++){const middle=(low+high)/2;if(blocked(at(middle),previous))high=middle;else low=middle;}
      return {end:at(low),length:low,blocked:true};
    }
    previous=point;last=distance;
  }
  return {end:at(range),length:range,blocked:false};
}
