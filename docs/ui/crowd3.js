// Separate shopping lists, baskets and a FIFO queue. Sales use the tab's practice store.
import {booths,checkout,visitors,slide,open,frontZ,bounds} from './plan3.js?v=20261223-basket1';
import {createWalker,angleDelta,strideMetres} from './motion3.js?v=20261223-basket1';
import {pickupSpot} from './shelf3.js?v=20261223-basket1';
import {take,till,paymentStart,registerState} from './timing3.js?v=20261223-basket1';
import {seeded} from './mesh3.js?v=20261223-basket1';
const pi=Math.PI, distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const shelves=booths.filter(b=>b.category);
const queuePoint=i=>checkout.spot(.008,1.434+1.13*i);
const entrance={x:-.79,z:13.13},outward={x:.8,z:13.18};
const destinations=['veg','fruit','meat','grain'];
export function createCrowd(store,onChange=()=>{}){
  const rand=seeded(),queue=[];
  const customers=visitors.map(([x,z,face],i)=>{
    const walker=createWalker(1.17+rand()*.45);
    if(i===3){x=-.79;z=18.6;face=pi}
    Object.assign(walker.p,{x,z,face});
    return {id:i,visible:true,visit:0,walker,x,z,face,stage:'arrive',clock:0,phase:0,anim:0,turn:0,
      items:[],packs:[],route:[],pace:1,last:false,delay:0};
  });
  const bins=new Map(shelves.map(b=>[b,store.products.filter(p=>p.category===b.category)]));
  const choices=(b,locked)=>bins.get(b).filter(p=>p.available>p.qty&&!locked?.has(p.sku));
  function go(c,stage,point){
    c.stage=stage;c.clock=0;c.goal=point;
    if(!c.walker.go(point))c.stage='retry';
  }
  function next(c,locked){
    while(c.route.length){
      const b=c.route.shift();
      const list=choices(b,locked);
      const offset=Math.floor(rand()*list.length);
      for(let i=0;i<list.length;i++){
        const item=list[(i+offset)%list.length],target=pickupSpot(b,item);
        if(!target||!open(target.point.x,target.point.z,.035)||!open(target.stance.x,target.stance.z,.035))continue;
        const occupied=customers.some(v=>v!==c&&v.goal&&
          (distance(v.goal,target.stance)<.91||v.item===item&&['shop','align','browse'].includes(v.stage)));
        if(occupied)continue;
        c.shelf=b;c.target=target;c.item=item;
        return go(c,'shop',target.point);
      }
    }
    if(c.items.length){
      queue.push(c);c.index=queue.length-1;
      go(c,'queue',queuePoint(c.index));
    }else go(c,'exit',outward);
  }
  function start(c,locked){
    c.items=[];c.packs=[];c.hand=null;c.chosen=false;
    const home=shelves.find(b=>b.id===destinations[c.id]);
    const candidates=shelves.filter(b=>choices(b,locked).length);
    c.route=[];
    for(let i=0,len=1+Math.floor(rand()*3);i<len&&candidates.length;i++){
      const at=i===0&&!c.last&&candidates.includes(home)?candidates.indexOf(home):Math.floor(rand()*candidates.length);
      c.route.push(candidates.splice(at,1)[0]);
    }
    c.last=true;
    if(c.z>frontZ)go(c,'enter',entrance);
    else next(c,locked);
  }
  function arrive(c,player,locked){
    // Start a new visit from a free spot in the inbound lane. Reuse the rig
    // only after the previous shopper and their bag have left the scene.
    const offset=Math.floor(rand()*4);
    for(let i=0;i<4;i++){
      const x=-.84-((i+offset)%4)*1.21,z=bounds.bottom;
      if([...customers,player].some(p=>p&&p.visible!==false&&distance(p,{x,z})<1.04))continue;
      c.walker.reset();
      Object.assign(c.walker.p,{x,z,face:pi});
      Object.assign(c,{x,z,face:pi,visible:true,visit:c.visit+1,turn:0,anim:0,phase:0,delay:0,pace:1});
      return start(c,locked);
    }
    c.clock=0;c.pause=.45;
  }
  function leave(c){
    c.visible=false;c.goal=null;
    c.items=[];c.packs=[];c.hand=null;c.item=null;c.target=null;
    c.stage='wait';c.clock=0;c.pause=4+rand()*7;
  }
  function advance(c,dt,locked,player){
    const w=c.walker;
    c.clock+=dt;
    if(c.stage==='arrive')return start(c,locked);
    if(c.stage==='retry'){
      if(c.clock<.3)return;
      const i=queue.indexOf(c);
      if(i>=0)queue.splice(i,1);
      store.drop(c);c.items=[];c.packs=[];c.hand=null;onChange();
      return go(c,'exit',outward);
    }
    if(c.stage==='queue'&&c.index!==queue.indexOf(c)){
      c.index=queue.indexOf(c);go(c,'queue',queuePoint(c.index));
    }
    if(w.walkingTo){
      w.step(dt*c.pace);
      c.face=w.p.face;c.turn=w.p.turn;
      return;
    }
    const aim=c.stage==='align'?c.shelf.angle+pi:c.stage==='queue'?pi:null;
    if(aim!==null){
      w.face(aim,dt);c.face=w.p.face;c.turn=w.p.turn;
      if(Math.abs(angleDelta(c.face,aim))>.08)return;
    }
    c.turn=0;
    switch(c.stage){
      case 'enter':return next(c,locked);
      case 'shop':{
        const spot=pickupSpot(c.shelf,c.item);
        if(!spot||locked?.has(c.item.sku)||c.item.available<=c.item.qty)return next(c,locked);
        c.target=spot;
        return go(c,'align',spot.stance);
      }
      case 'align':
        if(distance(c,c.goal)>.035)break;
        c.stage='browse';c.clock=0;c.pause=.61+rand()*.87;c.chosen=false;c.hand=null;
        break;
      case 'browse':{
        const t=c.clock-c.pause;
        if(t>=take.contact&&!c.chosen){
          c.chosen=true;
          // Stock may change between approaching the shelf and closing the hand.
          const p=c.item,spot=pickupSpot(c.shelf,p);
          if(spot&&spot.min===c.target.min&&distance(c,spot.stance)<.061&&
              !locked?.has(p.sku)&&store.pick(c,p.sku)){
            c.hand=p;c.packs.push(spot);onChange('pick',p);
          }else return next(c,locked);
        }
        if(c.hand&&t>.94){
          const f=Math.min(1,(t-.94)/.596),u=f*f*(3-2*f);
          const {stance,back}=c.target;
          const x=stance.x+(back.x-stance.x)*u,z=stance.z+(back.z-stance.z)*u;
          slide(w.p,x-w.p.x,z-w.p.z);
        }
        if(t>=take.release&&c.hand){c.items.push(c.hand);c.hand=null}
        if(t>=take.end)next(c,locked);
        break;
      }
      case 'queue':
        if(!c.index&&distance(c,c.goal)<.04){
          c.stage='pay';c.clock=0;c.scanned=0;c.pause=paymentStart(c.items.length)+till.leave;
        }
        break;
      case 'pay':{
        const {index,progress}=registerState(c);
        if(progress>=till.scan&&c.scanned===index)c.scanned++;
        if(c.clock>=c.pause&&c.scanned===c.items.length){
          const receipt=store.pay(c);
          queue.shift();
          if(receipt)onChange('sale',receipt);
          go(c,'depart',checkout.spot(1.34,1.92));
        }
        break;
      }
      case 'depart':return go(c,'exit',outward);
      case 'exit':return go(c,'outside',{x:.98+rand()*3.34,z:bounds.bottom});
      case 'wait':if(c.clock>=c.pause)arrive(c,player,locked);break;
    }
  }
  // Steer the displayed position through the same collision solver as the player.
  // The guide stays on its path. Short yielding avoids deadlocks in opposite lanes.
  function steer(c,dt,player){
    const p=c.walker.p,ox=c.x,oz=c.z;
    let dx=p.x-ox,dz=p.z-oz,pace=1;
    const speed=Math.hypot(dx,dz);
    let sx=0,sz=0;
    for(const other of [...customers,player]){
      if(!other||other===c||other.visible===false)continue;
      const x=ox-other.x,z=oz-other.z,d=Math.hypot(x,z)||.0001;
      if(d>1.28)continue;
      const ahead=-(x*dx+z*dz)/(d*speed||1);
      if(ahead>.55&&d<1.1&&c.delay<.82&&(other===player||c.id>other.id))pace=.28;
      if(d<.86){
        const k=(.86-d)*1.65/d;
        sx+=x*k;sz+=z*k;
      }
      if(ahead>.64&&d<1.2&&speed>.02){
        const k=(1.2-d)*1.3/speed;
        sx+=dz*k;sz-=dx*k;
      }
    }
    c.delay=pace<1?c.delay+dt:Math.max(0,c.delay-dt*.3);c.pace=pace;
    // Plant the feet for the manipulation. Passing walkers yield to this
    // position so a product cannot slide away while the fingers close.
    const planted=c.stage==='browse'||c.stage==='pay'||
      (!c.walker.walkingTo&&(c.stage==='align'||c.stage==='queue'));
    if(!planted){dx+=sx;dz+=sz}
    // Keep a walking pace all the way to the curb. If the guide has reached
    // the edge first, pass a stationary player on the side without snapping.
    if(c.stage==='outside'&&!c.walker.walkingTo){
      if(dz<.075&&player&&distance(c,player)<.91)dx+=c.x<player.x?-.44:.44;
      dz=Math.max(dz,.107);
    }
    const k=Math.min(1,dt*13,dt*1.96/(Math.hypot(dx,dz)||1));
    slide(c,dx*k,dz*k);
    if(c.stage==='outside'&&c.z>=bounds.bottom)return leave(c);
    const travel=Math.hypot(c.x-ox,c.z-oz);
    c.anim+=(Math.min(1,travel/(dt*1.42))-c.anim)*(1-Math.exp(-19*dt));
    c.phase=(c.phase+travel*2*pi/(Math.max(.25,c.anim)*strideMetres(c.anim,0)))%(2*pi);
  }
  return {customers,queue,
    step(seconds,player,locked){
      const n=Math.max(1,Math.ceil(seconds*30)),dt=seconds/n;
      if(dt<=0)return;
      for(let i=0;i<n;i++){
        for(const c of customers){advance(c,dt,locked,player);if(c.visible)steer(c,dt,player)}
      }
    },
    dispose(){for(const c of customers)store.drop(c)}
  };
}
