import {booths,unloading,open,pathTo} from './plan3.js?v=20261223-inspect1';
import {smooth} from './life3.js?v=20261223-inspect1';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const atShelf=b=>[1.55,1.69,1.82,2.07].map(z=>b.spot(0,z)).find(q=>open(q.x,q.z,.04,true));
export function createDelivery(walker,getStore,finish){
  let job=null;
  function start(lines,ticket){
    const store=getStore();
    if(job||distance(walker.p,unloading)>.08||!store.canReceive(lines))return false;
    if(ticket&&(lines!==ticket.lines||!store.ready(ticket)))return false;
    const target=booths.find(b=>b.category===store.product(lines[0].sku).category);
    if(!target)return false;
    const to=atShelf(target);
    if(!to||!pathTo(walker.p,to,true).length)return false;
    walker.halt();
    job={target,ticket,to,stage:'lift',age:0,manual:false,lines:lines.map(({sku,qty})=>({sku,qty})),
      locked:new Set(lines.map(l=>l.sku)),weight:0,extend:1,lower:1};
    return true;
  }
  function guide(){
    if(job?.stage!=='carry'||!walker.go(job.to))return false;
    job.manual=false;return true;
  }
  function clear(){
    const prev=job;
    job=null;walker.setLoaded(false);walker.halt();
    return prev;
  }
  function step(dt,x=0,z=0,yaw=0){
    const j=job;
    if(!j)return;
    if(getStore().role!=='seller'){clear();return}
    j.age+=dt;
    if(j.stage==='lift'){
      j.weight=smooth(j.age/.49);
      j.extend=1-smooth((j.age-.61)/.63);
      j.lower=1-smooth((j.age-.48)/.67);
      if(j.age>=1.29){
        j.stage='carry';j.age=0;walker.setLoaded(true);guide();
      }
    }else if(j.stage==='carry'){
      if(Math.hypot(x,z)>.085)j.manual=true;
      walker.step(dt,x,z,yaw);
      if(!walker.walkingTo&&distance(walker.p,j.to)<.24&&Math.hypot(x,z)<.085){
        if(distance(walker.p,j.to)>.016){guide();return}
        if(walker.face(j.target.angle+Math.PI,dt)){
          walker.halt();j.stage='place';j.age=0;
        }
      }
    }else{
      j.extend=smooth(j.age/.49);j.lower=smooth((j.age-.19)/.48);
      j.weight=1-smooth((j.age-.75)/.44);
      if(j.age>1.21){
        // Consume the job first so no duplicate frame or double tap can post twice.
        clear();
        finish(j.ticket?getStore().accept(j.ticket):getStore().receive(j.lines),j.target);
      }
    }
  }
  return {start,step,guide,clear,get current(){return job}};
}
