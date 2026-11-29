// Only physical props block movement; energy paths and hidden/inactive devices do not.
export const CHAPTER16_PLAYER_RADIUS = .42;
export function createChapter16Obstacles() {
  return [
    { id:"archive", x:0, z:1.6, hx:.625, hz:.475, bottom:0, height:1.16 },
    { id:"chamber", x:0, z:-5.5, radius:1.65, bottom:-.12, height:.9 },
    ...[-8.4,8.4].map(x=>({id:`column:${x}`,x,z:-28,radius:.64,bottom:0,height:5.4})),
    ...[-3.7,0,3.7].map((x,i)=>({id:`pattern:${i}`,x,z:-10,radius:1.23,bottom:0,height:.48,phase:"pattern"})),
    ...[-5,0,5].map((x,i)=>({id:`final:${i}`,x,z:-19.6,radius:1.23,bottom:0,height:.48,phase:"final"})),
    {id:"shield-resonator",x:0,z:-19.4,radius:1.2,bottom:.1,height:2.75,phase:"shield",orbTarget:true},
    {id:"rulo",x:0,z:-26,radius:.67,bottom:0,height:1.87,phase:"boss",orbTarget:true},
  ];
}
export function chapter16ObstacleActive(o,p={}) {
  if(o.phase==="pattern")return Boolean(p.chamberReached&&!p.patternKnown);
  if(o.phase==="final")return Boolean(p.anomalyAwake&&!p.finalReady);
  if(o.phase==="shield")return Boolean(p.bossIntroduced&&p.bossHealth<=6&&!p.shieldBroken&&!p.anomalyAwake&&!p.defeated);
  if(o.phase==="boss")return Boolean(p.bossIntroduced&&!p.defeated);
  return true;
}
function clearance(o,x,z) {
  const dx=Math.abs(x-o.x),dz=Math.abs(z-o.z);
  if(o.radius)return Math.hypot(dx,dz)-o.radius-CHAPTER16_PLAYER_RADIUS;
  const qx=dx-o.hx,qz=dz-o.hz;
  return Math.hypot(Math.max(0,qx),Math.max(0,qz))+Math.min(Math.max(qx,qz),0)-CHAPTER16_PLAYER_RADIUS;
}
export function chapter16BlocksMovement(o,x,z,current,p) {
  if(!chapter16ObstacleActive(o,p))return false;
  const next=clearance(o,x,z);
  if(next>=0)return false;
  const previous=clearance(o,current.x,current.z);
  // Old saves can overlap new props. Never lock the player in: allow outward or tangential steps.
  return previous>=0||next<previous-.00001;
}
