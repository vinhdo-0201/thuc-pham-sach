// Separate shopping lists, baskets and a FIFO queue. Sales use the tab's practice store.
import {booths,checkout,visitors,slide,open,frontZ} from './plan3.js?v=20261223-market4';
import {createWalker,angleDelta,strideMetres} from './motion3.js?v=20261223-market4';
import {pickupSpot} from './shelf3.js?v=20261223-market4';
import {seeded} from './mesh3.js?v=20261223-market4';
const pi=Math.PI, distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const shelves=booths.filter(b=>b.category);
const queuePoint=i=>checkout.spot(-.71,1.76+1.09*i);
const entrance={x:-.79,z:13.13},outward={x:.8,z:13.18};
const destinations=['veg','fruit','meat','grain'];
export function createCrowd(store,onChange=()=>{}){
  const rand=seeded(),queue=[];
  const customers=visitors.map(([x,z,face],i)=>{
    const walker=createWalker(1.17+rand()*.45);
    if(i===3){x=-.79;z=18.6;face=pi}
    Object.assign(walker.p,{x,z,face});
    return {id:i,walker,x,z,face,stage:'arrive',clock:0,phase:0,anim:0,turn:0,
      items:[],route:[],pace:1,last:false,reach:0,scan:0,delay:0};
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
        if(!target||!open(target.point.x,target.point.z,.035))continue;
        const occupied=customers.some(v=>v!==c&&v.goal&&distance(v.goal,target.point)<.84);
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
    c.items=[];c.reach=0;c.scan=0;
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
  function advance(c,dt,locked){
    const w=c.walker;
    c.clock+=dt;
    if(c.stage==='arrive')return start(c,locked);
    if(c.stage==='retry'){
      if(c.clock<.3)return;
      const i=queue.indexOf(c);
      if(i>=0)queue.splice(i,1);
      store.drop(c);c.items=[];onChange();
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
    const aim=c.stage==='shop'?c.shelf.angle+pi:c.stage==='queue'?pi:null;
    if(aim!==null){
      w.face(aim,dt);c.face=w.p.face;c.turn=w.p.turn;
      if(Math.abs(angleDelta(c.face,aim))>.08)return;
    }
    c.turn=0;
    switch(c.stage){
      case 'enter':return next(c,locked);
      case 'shop':
        c.stage='browse';c.clock=0;c.pause=1.4+rand()*2.4;c.chosen=false;c.hand=null;
        break;
      case 'browse':{
        const t=c.clock-c.pause;
        c.reach=Math.sin(pi*Math.max(0,Math.min(1,t/.98)));
        if(t>.48&&!c.chosen){
          c.chosen=true;
          // A player or another shopper can reserve the last unit en route.
          const p=c.item,spot=pickupSpot(c.shelf,p);
          if(spot&&distance(spot.point,c.goal)<.1&&!locked?.has(p.sku)&&store.pick(c,p.sku)){
            c.hand=p;onChange('pick',p);
          }
        }
        if(t>1.09&&c.hand){c.items.push(c.hand);c.hand=null}
        if(t>1.46){c.reach=0;next(c,locked)}
        break;
      }
      case 'queue':
        if(!c.index){c.stage='pay';c.clock=0;c.pause=2.4+c.items.length*.91}
        break;
      case 'pay':
        c.scan=Math.max(0,Math.sin(c.clock*4.4));
        if(c.clock>=c.pause){
          c.scan=0;
          const receipt=store.pay(c);
          queue.shift();
          if(receipt)onChange('sale',receipt);
          go(c,'depart',checkout.spot(1.34,1.92));
        }
        break;
      case 'depart':return go(c,'exit',outward);
      case 'exit':return go(c,'outside',{x:.78,z:18.25+rand()});
      case 'outside':return go(c,'return',{x:3.6+rand(),z:19.52});
      case 'return':
        c.items=[];c.stage='wait';c.clock=0;c.pause=5+rand()*9;
        break;
      case 'wait':if(c.clock>=c.pause)go(c,'approach',{x:-.78,z:19.97});break;
      case 'approach':return start(c,locked);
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
      if(!other||other===c)continue;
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
    dx+=sx;dz+=sz;
    const k=Math.min(1,dt*13,dt*1.96/(Math.hypot(dx,dz)||1));
    slide(c,dx*k,dz*k);
    const travel=Math.hypot(c.x-ox,c.z-oz);
    c.anim+=(Math.min(1,travel/(dt*1.42))-c.anim)*(1-Math.exp(-19*dt));
    c.phase=(c.phase+travel*2*pi/(Math.max(.25,c.anim)*strideMetres(c.anim,0)))%(2*pi);
  }
  return {customers,queue,
    step(seconds,player,locked){
      const n=Math.max(1,Math.ceil(seconds*30)),dt=seconds/n;
      if(dt<=0)return;
      for(let i=0;i<n;i++){
        for(const c of customers){advance(c,dt,locked);steer(c,dt,player)}
      }
    },
    dispose(){for(const c of customers)store.drop(c)}
  };
}
