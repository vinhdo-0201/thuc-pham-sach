import {checkout,slide,open,frontZ} from './plan3.js?v=20261226-aisle12';
import {angleDelta,ease,strideMetres} from './motion3.js?v=20261226-aisle12';

export const queuePitch=1.34, clearance=1.04, playerSpace=.82;
export const queuePoint=i=>checkout.spot(.008,1.434+queuePitch*i);
const queued=c=>c.stage==='queue'||c.stage==='pay';
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));

// The centre aisle has room for two passing lanes outside the queue.
// Approach the doors on different sides, leaving a full lane for oncoming traffic.
export function route(c){
  const {goal,walker}=c,via=[];
  if(Math.hypot(walker.p.x-c.x,walker.p.z-c.z)>.08)
    Object.assign(walker.p,{x:c.x,z:c.z,face:c.face});
  if(c.stage==='enter'||c.stage==='outside'){
    const side=c.stage==='enter'?-1:1;
    const x=side*(c.wideDoor?1.425:.96);
    via.push({x,z:frontZ-side*.97},{x,z:frontZ+side*.97});
  }else if(c.stage==='exit'&&c.z<7){
    via.push({x:(c.lane||1)*2.27,z:8.2});
  }
  return walker.go(goal,[],via)||walker.go(goal);
}

// Local avoidance is private to this walker. Plan ahead of a stationary
// obstacle, retaining the original destination and the shopper's basket.
function replan(c,player,customers){
  const avoid=[];
  for(const other of [...customers,player]){
    if(!other||other===c||other.visible===false)continue;
    const distance=Math.hypot(other.x-c.x,other.z-c.z);
    if(distance>4.5)continue;
    const gap=other===player?playerSpace+(player.extraSpace||0):clearance;
    const r=Math.min(gap+.085,distance-.003);
    if(r>0&&Math.hypot(other.x-c.goal.x,other.z-c.goal.z)>r)
      avoid.push({x:other.x,z:other.z,r});
  }
  Object.assign(c.walker.p,{x:c.x,z:c.z,face:c.face});
  // A line of people can be longer than a local path search. Walk around
  // its tail instead of trying to squeeze through a gap between two baskets.
  const side=Math.sign(c.x);
  if(c.stage==='shop'&&side*c.goal.x<0&&Math.abs(c.x)<3.12){
    let tail=-Infinity;
    for(const v of customers)if(v.visible&&queued(v)&&Math.abs(v.x)<1.65)tail=Math.max(tail,v.z);
    if(tail>c.z-.92){
      const z=Math.min(13.35,tail+1.53);
      const via=[{x:side*2.29,z:Math.max(-2.85,c.z)},{x:side*2.29,z},{x:-side*2.29,z}];
      if(c.walker.go(c.goal,[],via)){c.blocked=0;c.replanIn=1.15;return}
    }
  }
  if(!c.walker.go(c.goal,avoid))c.walker.go(c.goal);
  c.blocked=0;c.replanIn=.42+.014*c.id;
}

// Follow the path at a bounded acceleration. Predict a crossing before the
// personal spaces touch. Two oncoming walkers both favour their own right.
export function steer(c,dt,player,customers){
  if(!c.goal)return;
  const p=c.walker.p,ox=c.x,oz=c.z;
  const planted=c.stage==='browse'||c.stage==='pay';
  const space=playerSpace+(player?.extraSpace||0);
  const occupied=player&&player.visible!==false&&Math.hypot(player.x-c.goal.x,player.z-c.goal.z)<space;
  c.replanIn=Math.max(0,(c.replanIn||0)-dt);
  const doorLane=c.wideDoor&&((c.stage==='enter'&&oz>frontZ-.6)||(c.stage==='outside'&&oz<frontZ+.6));
  if(c.blocked>.23&&!planted&&!occupied&&!c.replanIn)replan(c,player,customers);
  const dx=p.x-ox,dz=p.z-oz,lag=Math.hypot(dx,dz);
  const distance=Math.hypot(c.goal.x-ox,c.goal.z-oz);
  const gain=Math.min(8.6,1.76/(lag||1));
  let vx=dx*gain,vz=dz*gain,pace=1;
  const near=[];
  let detour=false;
  for(const other of [...customers,player]){
    if(!other||other===c||other.visible===false)continue;
    const x=ox-other.x,z=oz-other.z,d=Math.hypot(x,z)||.0001;
    if(d>2.85)continue;
    const line=queued(c)&&queued(other);
    const gap=other===player?space:line&&Math.abs(x)<.45?1.23:clearance;
    if(d<gap+.18)near.push({other,gap,d});
    if(planted||distance<.04||lag<.006||doorLane&&other===player)continue;
    const u=vx-(other.vx||0),v=vz-(other.vz||0);
    const closing=-(x*u+z*v)/d;
    if(closing<=0||vx*x+vz*z>=0)continue;
    const ahead=clamp(d*closing/(u*u+v*v||1),0,.74);
    const miss=Math.hypot(x+u*ahead,z+v*ahead);
    const risk=clamp((gap+.25-miss)/.61,0,1)*clamp((2.85-d)/1.1,0,1);
    if(!risk)continue;
    const follows=line&&c.index>other.index&&Math.abs(x)<.48&&z>0;
    const yields=line?c.index>other.index:other===player||queued(other)||other.stage==='browse'||c.id>other.id;
    if(follows||yields&&c.delay<.91)pace=Math.min(pace,1-risk*(follows?.96:.58));
    if(follows)continue;
    if(!c.replanIn&&!occupied&&risk>.28&&d<2.14&&
       (other===player||Math.hypot(other.vx,other.vz)<.15)&&distance>d+.06)detour=true;
    // Prefer the side we're already passing on, unless the shelf blocks it.
    const across=(x*v-z*u)/(Math.hypot(u,v)||1);
    let sign=across>.18?-1:1;
    if(!open(ox+sign*.44*z/d,oz-sign*.44*x/d))sign=-sign;
    const lateral=sign*risk*Math.min(1.28,lag*7.1);
    vx+=lateral*z/d;vz-=lateral*x/d;
  }
  if(detour)replan(c,player,customers);
  c.delay=pace<.9?c.delay+dt:Math.max(0,c.delay-dt);
  c.pace+=(Math.min(pace,clamp(1-(lag-.31)*2,.12,1))-c.pace)*ease(10,dt);
  if(c.stage==='outside'){
    // The whole edge of the pavement is an exit. Commit to one side
    // before reaching a bystander and continue past them even if the
    // guide stops on its original destination.
    if(occupied&&distance<2.04){
      c.passSide ||= ox<player.x?-1:1;
      vx=clamp((player.x+c.passSide*1.13-ox)*3.6,-1.22,1.22);
      vz=1.12;
    }else if(!c.walker.walkingTo)vz=Math.max(vz,1);
  }
  // Soft braking at a stationary waypoint. Live shelf reach uses the
  // original contact curve so timing and wrist alignment stay exact.
  const limit=c.stage==='outside'?1.84:Math.min(1.84,Math.sqrt(2*6.4*lag));
  const norm=Math.min(1,limit/(Math.hypot(vx,vz)||1));
  vx*=norm;vz*=norm;
  const ax=vx-c.vx,az=vz-c.vz;
  const blend=Math.min(1,dt*8.4/(Math.hypot(ax,az)||1));
  slide(c,(c.vx+ax*blend)*dt,(c.vz+az*blend)*dt);
  // Project out only the inward component. Never move another customer's
  // feet while they are holding merchandise, paying or waiting their turn.
  for(const {other,gap,d} of near){
    const x=c.x-other.x,z=c.z-other.z,length=Math.hypot(x,z),r=Math.min(gap,d);
    if(length<r&&length>0)slide(c,x*(r/length-1),z*(r/length-1));
  }
  if(near.some(({other,gap,d})=>Math.hypot(c.x-other.x,c.z-other.z)<Math.min(gap,other===player?space:clearance,d)-1e-7)){
    c.x=ox;c.z=oz;
  }
  // Two simultaneous contact projections may reverse a stride at a corner.
  // Brake on the last safe footprint and begin the new stride from rest.
  if((c.x-ox)*c.vx+(c.z-oz)*c.vz<0&&Math.hypot(c.vx,c.vz)>.22){
    c.x=ox;c.z=oz;
  }
  c.vx=(c.x-ox)/dt;c.vz=(c.z-oz)/dt;
  const speed=Math.hypot(c.vx,c.vz);
  const waiting=!planted&&distance>.06;
  c.blocked=waiting&&(speed<.17||lag>.63)?c.blocked+dt:0;
  // Body yaw follows the actual trajectory on a detour. At a shelf or
  // queue point the guide controls the final orientation before contact.
  const moving=waiting&&speed>.17&&c.walker.walkingTo;
  const tangent=moving?clamp(angleDelta(p.face,Math.atan2(c.vx,c.vz)),-.86,.86):0;
  const ready=distance<.39&&c.stage==='queue';
  const heading=ready?Math.PI:p.face+.72*tangent;
  const turn=angleDelta(c.face,heading);
  const rotation=clamp(turn*ease(13,dt),-4.8*dt,4.8*dt);
  c.face+=rotation;
  c.turn+=(clamp(turn,-.72,.72)-c.turn)*ease(10,dt);
  c.anim+=(Math.min(1,speed/1.42)-c.anim)*ease(12,dt);
  const stride=Math.max(.24,c.anim)*strideMetres(c.anim,0);
  c.phase=(c.phase+2*Math.PI*speed*dt/stride)%(2*Math.PI);
}
