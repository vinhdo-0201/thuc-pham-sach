import {open,checkout} from './plan3.js?v=20261226-aisle12';
import {playerSpace} from './navigation3.js?v=20261226-aisle12';

// The walker steers the midpoint between the buyer and the front axle.
// The expanded disk also encloses the corners during a turn in place.
const reach=.64;
export const cartBay={id:'trolley',name:'Xe đẩy',angle:0,
  front:{x:5.62,z:19.06+reach},anchor:{x:7.17,z:19.28}};
const park={x:cartBay.front.x,z:cartBay.front.z-reach};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const buffer=playerSpace+.52;
export function createPushCart(walker){
  const p=walker.p;
  let active=false,wait=0,blocked=0;
  function body(){
    return active?{x:p.x-reach*Math.sin(p.face),z:p.z-reach*Math.cos(p.face)}:p;
  }
  function set(on){
    if(active===on)return;
    const next=on?park:body();
    walker.setClearance(on?reach:0);
    walker.setLoaded(on);
    p.x=next.x;p.z=next.z;p.extraSpace=on?buffer-playerSpace:0;
    active=on;wait=blocked=0;
  }
  function exchange(){
    if(gap(p,active?park:cartBay.front)>.05)return false;
    p.face=Math.PI;
    set(!active);
    return true;
  }
  // Use the end of the till instead of parking across the NPC checkout line.
  function stops(b){
    if(b===cartBay)return [park];
    if(!b.spot)return [b.front];
    const offsets=b.id===checkout.id?[1.58,-1.58,1.9,-1.9].map(x=>p.x<0?-x:x):[0,-.91,.91,-1.65,1.65];
    return offsets.flatMap(u=>[b.spot(u,2.16),b.spot(u,2.78)]).filter(q=>open(q.x,q.z,reach));
  }
  function route(b,customers,detour=false,aisles){
    if(!active)return walker.visit(b);
    const others=[...customers.filter(c=>c.visible!==false),...(aisles?.spaces?.()||[])];
    const points=stops(b);
    const clear=points.filter(q=>others.every(c=>gap(c,q)>buffer+(c.extraSpace||0)+.03));
    if(detour||others.some(c=>c.stage==='queue')){
      const avoid=others.filter(c=>gap(c,p)<5||c.stage==='queue'||c.stage==='pay').map(c=>({
        x:c.x,z:c.z,r:Math.min(buffer+.05+(c.extraSpace||0),gap(c,p)-.001)
      })).filter(c=>c.r>0);
      // A single parked shopper may force a long loop to the exact centre.
      // Compare alternative positions on the same shelf before committing.
      let shortest=Infinity,best,last;
      for(const q of clear.slice(0,5)){
        if(!walker.go(q,avoid))continue;
        last=q;
        if(walker.remaining<shortest){shortest=walker.remaining;best=q}
        if(shortest<gap(p,points[0])+2.5)break;
      }
      if(best)return last===best||walker.go(best,avoid);
    }
    return walker.go(clear[0]||points[0]);
  }
  function visit(b,customers){
    wait=blocked=0;
    return route(b,customers);
  }
  function step(dt,x,z,yaw,goal,customers,aisles){
    const manual=Math.hypot(x,z)>.085;
    if(!goal||manual)wait=blocked=0;
    if(wait>0){
      wait-=dt;
      if(wait<=0&&!route(goal,customers,true,aisles))return 'stop';
      return 'wait';
    }
    const before={x:p.x,z:p.z,face:p.face,phase:p.phase};
    const guided=!!walker.walkingTo;
    walker.step(dt,x,z,yaw);
    const collision=customers.some(c=>c.visible!==false&&gap(p,c)<Math.min(buffer,gap(before,c))-1e-7)
      ||!aisles.free(p);
    if(!collision){
      blocked=Math.max(0,blocked-gap(p,before)*2);
      return;
    }
    Object.assign(p,before);
    walker.halt();
    if(!goal||manual)return guided&&!manual?'stop':undefined;
    blocked+=.2;
    if(blocked>10)return 'stop';
    wait=.2;
    return 'wait';
  }
  return {body,exchange,visit,step,release:()=>set(false),
    get active(){return active},get padding(){return active?reach:0}};
}
