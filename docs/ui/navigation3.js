import {checkout,slide} from './plan3.js?v=20261223-cast1';
import {strideMetres} from './motion3.js?v=20261223-cast1';

export const queuePitch=1.34, clearance=1.04;
export const queuePoint=i=>checkout.spot(.008,1.434+queuePitch*i);
const queued=c=>c.stage==='queue'||c.stage==='pay';

// A guide can turn a corner before its owner gets there. Slow it down
// instead of letting a waiting shopper cut diagonally across another lane.
export function steer(c,dt,player,customers){
  const p=c.walker.p,ox=c.x,oz=c.z;
  if(!c.goal)return;
  // When several pedestrians meet in the narrow middle aisle, replan from
  // the actual feet, with occupied places as temporary discs. Retain the
  // original destination, reservation and FIFO position.
  if(c.blocked>.55){
    const avoid=[];
    for(const other of customers){
      if(other===c||!other.visible)continue;
      const r=Math.min(clearance+.04,Math.hypot(other.x-ox,other.z-oz)-.001);
      if(Math.hypot(other.x-c.goal.x,other.z-c.goal.z)>r)avoid.push({x:other.x,z:other.z,r});
    }
    Object.assign(p,{x:ox,z:oz,face:c.face});
    if(!c.walker.go(c.goal,avoid))c.walker.go(c.goal);
    c.blocked=0;
  }
  let dx=p.x-ox,dz=p.z-oz,pace=1;
  const speed=Math.hypot(dx,dz);
  const planted=c.stage==='browse'||c.stage==='pay';
  const near=[];
  for(const other of [...customers,player]){
    if(!other||other===c||other.visible===false)continue;
    const x=ox-other.x,z=oz-other.z,d=Math.hypot(x,z)||.0001;
    if(d>1.64)continue;
    const line=queued(c)&&queued(other);
    const gap=line?1.23:clearance;
    const approach=-(x*dx+z*dz)/(d*speed||1);
    const yieldTo=line?c.index>other.index:other===player||queued(other)||other.stage==='browse'||c.id>other.id;
    if(other!==player)near.push({other,gap});
    if(planted)continue;
    if(approach>.46&&d<gap+.25&&yieldTo&&c.delay<.74)pace=.26;
    if(d<gap){
      const push=(gap-d)*1.38/d;
      dx+=x*push;dz+=z*push;
    }
    if(c.stage!=='depart'&&approach>.48&&d<gap+.37&&speed>.016&&!(line&&Math.abs(x)<.25&&c.index>other.index)){
      // Always pass to the same relative side, even on a head-on approach.
      const slideBy=(gap+.37-d)*(line&&yieldTo ? .42 : 1.35);
      dx+=slideBy*z/d;dz-=slideBy*x/d;
    }
  }
  if(c.stage==='exit'&&c.z<2.7&&c.x*c.lane>.45&&customers.some(o=>queued(o)&&o.z>oz-1.2)){
    // Just over one metre between the queue and the angled produce racks.
    dx=c.lane*1.124-ox;
  }
  c.delay=pace<1?c.delay+dt:Math.max(0,c.delay-dt*.3);
  c.pace=speed>.57&&c.walker.walkingTo ? .12 : pace;
  if(c.stage==='outside'&&!c.walker.walkingTo){
    if(dz<.075&&player&&Math.hypot(ox-player.x,oz-player.z)<.91)dx+=ox<player.x?-.44:.44;
    dz=Math.max(dz,.107);
  }
  const k=Math.min(1,dt*13,dt*1.96/(Math.hypot(dx,dz)||1));
  slide(c,dx*k,dz*k);
  // Enforce a hard disc after wall sliding, even when the path guide has
  // stopped. Never displace another actor who is scanning or handling stock.
  for(const {other,gap} of near){
    const x=c.x-other.x,z=c.z-other.z,d=Math.hypot(x,z);
    const r=Math.min(gap,Math.hypot(ox-other.x,oz-other.z));
    if(d<r&&d>0)slide(c,x*(r/d-1),z*(r/d-1));
  }
  if(near.some(({other})=>Math.hypot(c.x-other.x,c.z-other.z)<clearance-1e-7)){
    c.x=ox;c.z=oz;
  }
  const travel=Math.hypot(c.x-ox,c.z-oz);
  const waiting=!planted&&Math.hypot(c.x-c.goal.x,c.z-c.goal.z)>.06;
  c.blocked=waiting&&(travel<dt*.19||speed>.64)?c.blocked+dt:0;
  c.anim+=(Math.min(1,travel/(dt*1.42))-c.anim)*(1-Math.exp(-19*dt));
  c.phase=(c.phase+travel*2*Math.PI/(Math.max(.25,c.anim)*strideMetres(c.anim,0)))%(2*Math.PI);
}
