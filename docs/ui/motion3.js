import { line, pathTo, slide } from './plan3.js?v=20261217-play';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const toward=(x,target,step)=>x+clamp(target-x,-step,step);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
export const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const ease=(rate,dt)=>1-Math.exp(-rate*dt);

// Quadratic fillets, reduced until the entire polyline fits in the aisle.
export function roundRoute(start,waypoints){
  const nodes=[{x:start.x,z:start.z},...waypoints],points=[nodes[0]];
  for(let i=1;i<nodes.length-1;i++){
    const a=nodes[i-1],b=nodes[i],c=nodes[i+1];
    const u=distance(a,b),v=distance(b,c);
    let rounded=false;
    for(let r=Math.min(.66,.42*u,.42*v);r>.025;r*=.5){
      const first=mix(b,a,r/u),last=mix(b,c,r/v),arc=[first];
      for(let j=1;j<9;j++){
        const t=j/8;
        arc.push(mix(mix(first,b,t),mix(b,last,t),t));
      }
      if(arc.every((q,j)=>line(j?arc[j-1]:points.at(-1),q))&&line(last,c)){
        points.push(...arc);rounded=true;break;
      }
    }
    if(!rounded)points.push(b);
  }
  if(waypoints.length)points.push(waypoints.at(-1));
  return points.slice(1);
}

// Substep both the manual and guided controllers at no more than 1/120 s.
// Integration uses seconds, not the number of times the display repaints.
export function createWalker(){
  const p={};
  let route=[],remaining=0,cruise=0,vx=0,vz=0;
  function cancel(){
    route=[];remaining=0;cruise=0;
  }
  function halt(){
    cancel();vx=0;vz=0;p.speed=0;p.anim=0;p.run=0;p.lean=0;
  }
  function reset(){
    halt();Object.assign(p,{x:-.16,z:4.39,face:Math.PI,phase:0});
  }
  reset();
  function go(end){
    const raw=pathTo(p,end);
    if(!raw.length)return false;
    route=roundRoute(p,raw);
    remaining=route.reduce((s,q,i)=>s+distance(i?route[i-1]:p,q),0);
    cruise=Math.min(p.speed,2.7);
    return true;
  }
  function guide(dt){
    const old=cruise;
    const corner=route.length>1&&distance(p,route[0])<.58;
    const target=Math.min(corner?2.08:3.15,Math.sqrt(2*10*remaining));
    cruise=toward(cruise,target,(target>cruise?10:13)*dt);
    let travel=dt*(old+cruise)*.5;
    while(route.length){
      const q=route[0],d=distance(p,q);
      if(d>travel+1e-8&&remaining>.0003){
        const ratio=travel/d;
        p.x+=(q.x-p.x)*ratio;p.z+=(q.z-p.z)*ratio;
        remaining=Math.max(0,remaining-travel);
        break;
      }
      p.x=q.x;p.z=q.z;
      remaining=Math.max(0,remaining-d);travel=Math.max(0,travel-d);
      route.shift();
    }
    if(!route.length)cruise=0;
  }
  function move(dt,x,z,yaw,sprint){
    const len=Math.hypot(x,z);
    const strength=clamp((len-.085)/.915,0,1);
    const speed=strength*(sprint?3.68:2.19);
    const co=Math.cos(yaw),si=Math.sin(yaw),gain=speed/(len||1);
    const tx=(co*x+si*z)*gain,tz=(co*z-si*x)*gain;
    const delta=Math.hypot(tx-vx,tz-vz);
    const limit=dt*(!speed?19.5:tx*vx+tz*vz<0?22:15.8);
    const t=delta?Math.min(1,limit/delta):1;
    const px=vx,pz=vz;
    vx+=(tx-vx)*t;vz+=(tz-vz)*t;
    if(px||pz||vx||vz)slide(p,(px+vx)*dt*.5,(pz+vz)*dt*.5);
  }
  function step(dt,x=0,z=0,yaw=0,sprint=false){
    if(dt<=0)return;
    if(Math.hypot(x,z)>.085)cancel();
    const count=Math.ceil(dt*120),h=dt/count;
    for(let i=0;i<count;i++){
      const x0=p.x,z0=p.z,guided=route.length>0;
      if(guided)guide(h);
      else move(h,x,z,yaw,sprint);
      const dx=p.x-x0,dz=p.z-z0,d=Math.hypot(dx,dz);
      p.speed=d/h;
      if(guided){
        vx=route.length?dx/h:0;
        vz=route.length?dz/h:0;
      }
      const turn=p.speed>.025?angleDelta(p.face,Math.atan2(dx,dz)):0;
      p.face+=clamp(turn*ease(17,h),-12*h,12*h);
      p.lean+=(clamp(turn,-.75,.75)*Math.min(p.speed/2,1)-p.lean)*ease(10,h);
      const run=clamp((p.speed-2.2)/1.15,0,1);
      const weight=clamp(p.speed/1.47,0,1);
      p.anim+=(weight-p.anim)*ease(22,h);
      p.run+=(run-p.run)*ease(12,h);
      // Shorter steps when creeping. Advance the gait by actual travel, even beside a wall.
      p.phase=(p.phase+d*2*Math.PI/(.68+.69*weight+.54*p.run))%(2*Math.PI);
    }
  }
  return {p,reset,go,cancel,halt,step,
    get active(){return !!(route.length||p.speed>.001||p.anim>.01||Math.abs(p.lean)>.005)},
    get walkingTo(){return route.at(-1)},
    get waypoints(){return route},
    get remaining(){return remaining}
  };
}
