// Separate shopping lists, baskets and a FIFO queue. Sales use the tab's practice store.
import {kitFor} from './manutdKits3.js?v=20261226-aisle12';
import {booths,checkout,visitors,slide,open,frontZ,bounds} from './plan3.js?v=20261226-aisle12';
import {steer,queuePoint,clearance,route,playerSpace} from './navigation3.js?v=20261226-aisle12';
import {createWalker,angleDelta} from './motion3.js?v=20261226-aisle12';
import {pickupSpot} from './shelf3.js?v=20261226-aisle12';
import {take,till,paymentStart,registerState} from './timing3.js?v=20261226-aisle12';
import {seeded} from './mesh3.js?v=20261226-aisle12';
const pi=Math.PI, distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const shelves=booths.filter(b=>b.category);
const entrance={x:-.79,z:13.13},outward={x:.8,z:13.18};
export function createCrowd(store,onChange=()=>{},atCounter=()=>false){
  // The head of the queue owns one authorization per item, then one for payment.
  // A ticket is single-use, even when a shopper returns with the same basket.
  let ticket=null,disposed=false;
  const attended=()=>!disposed&&store.role==='seller'&&atCounter();
  function pending(){
    const c=queue[0];
    if(!attended()||c?.stage!=='pay'||c.clock>=paymentStart(c.items.length)||c.approved===c.scanned)
      return ticket=null;
    if(ticket?.customer!==c||ticket.visit!==c.visit||ticket.index!==c.scanned)
      ticket={customer:c,visit:c.visit,index:c.scanned,action:c.scanned<c.items.length?'scan':'pay'};
    return ticket;
  }
  function confirm(current){
    if(!current||current!==pending())return false;
    current.customer.approved=current.index;
    ticket=null;
    return true;
  }
  const speeds=seeded(),queue=[];
  const customers=visitors.map(([x,z,face,firstShelf],i)=>{
    // A delay or detour never changes anyone else's next random choices.
    const random=seeded(974341+i*104729);
    const walker=createWalker(1.17+speeds()*.45);
    Object.assign(walker.p,{x,z,face});
    return {id:i,random,kit:kitFor(i),firstShelf,visible:true,visit:0,walker,x,z,face,stage:'arrive',clock:0,phase:0,anim:0,turn:0,vx:0,vz:0,
      items:[],packs:[],route:[],pace:1,last:false,delay:0};
  });
  const bins=new Map(shelves.map(b=>[b,store.products.filter(p=>p.category===b.category)]));
  const choices=(b,locked)=>bins.get(b).filter(p=>p.available>p.qty&&!locked?.has(p.sku));
  function go(c,stage,point){
    c.stage=stage;c.clock=0;c.goal=point;c.blocked=0;c.replanIn=0;
    if(!route(c)){c.resumeStage=stage;c.stage='retry'}
  }
  const covers=(player,spot)=>player&&player.visible!==false&&
    Math.min(distance(player,spot.stance),distance(player,spot.point))<playerSpace+(player.extraSpace||0);
  function next(c,locked,visitor){
    while(c.route.length){
      const b=c.route.shift();
      const list=choices(b,locked);
      const offset=Math.floor(c.random()*list.length);
      for(let i=0;i<list.length;i++){
        const item=list[(i+offset)%list.length],target=pickupSpot(b,item);
        if(!target||covers(visitor,target)||!open(target.point.x,target.point.z,.035)||!open(target.stance.x,target.stance.z,.035))continue;
        const occupied=customers.some(v=>v!==c&&v.goal&&
          (distance(v.goal,target.stance)<clearance||v.item===item&&['shop','align','browse'].includes(v.stage)));
        if(occupied)continue;
        c.shelf=b;c.target=target;c.item=item;
        return go(c,'shop',target.point);
      }
    }
    if(c.items.length){
      // Don't reserve a place while walking back from a distant refrigerator.
      c.index=queue.length;
      go(c,'approach',queuePoint(c.index));
    }else go(c,'exit',outward);
  }
  function start(c,locked){
    c.items=[];c.packs=[];c.hand=null;c.chosen=false;c.lane=0;c.passSide=0;c.counterX=0;c.index=-1;
    const home=shelves.find(b=>b.id===c.firstShelf);
    const candidates=shelves.filter(b=>choices(b,locked).length);
    c.route=[];
    for(let i=0,len=1+Math.floor(c.random()*3);i<len&&candidates.length;i++){
      const at=i===0&&!c.last&&candidates.includes(home)?candidates.indexOf(home):Math.floor(c.random()*candidates.length);
      c.route.push(candidates.splice(at,1)[0]);
    }
    // First trip only. One small purchase goes to the till early, while
    // the fourth fan walks the window line before joining the inbound lane.
    if(!c.last&&c.kit?.style==='away')c.route=c.route.slice(0,1);
    const stroll=!c.last&&c.kit?.accessory==='sling';
    c.last=true;
    if(stroll)return go(c,'stroll',{x:-1.26,z:17.22});
    if(c.z>frontZ)go(c,'enter',entrance);
    else next(c,locked);
  }
  function arrive(c,player,locked){
    // Start a new visit from a free spot in the inbound lane. Reuse the rig
    // only after the previous shopper and their bag have left the scene.
    const offset=Math.floor(c.random()*4);
    for(let i=0;i<4;i++){
      const x=-.84-((i+offset)%4)*1.21,z=bounds.bottom;
      if([...customers,player].some(p=>p&&p.visible!==false&&distance(p,{x,z})<clearance+(p.extraSpace||0)))continue;
      c.walker.reset();
      Object.assign(c.walker.p,{x,z,face:pi});
      Object.assign(c,{x,z,face:pi,visible:true,visit:c.visit+1,turn:0,anim:0,phase:0,vx:0,vz:0,delay:0,pace:1});
      return start(c,locked);
    }
    c.clock=0;c.pause=.45;
  }
  function leave(c){
    c.visible=false;c.goal=null;
    c.items=[];c.packs=[];c.hand=null;c.item=null;c.target=null;
    c.stage='wait';c.clock=0;c.pause=4+c.random()*7;
  }
  // Do not send a paid customer into another shopper crossing the till.
  function departureLane(c,player){
    const free=side=>[...customers,player].every(v=>!v||v===c||v.visible===false||
      v.x*side<.25||v.x*side>2.28||v.z< -4.3||v.z> -1.52);
    return free(1)?1:free(-1)?-1:c.lane||1;
  }
  function advance(c,dt,locked,player){
    const w=c.walker;
    c.wideDoor=player&&player.visible!==false&&Math.abs(player.z-frontZ)<1.36&&Math.abs(player.x)<.45;
    if(c.stage==='pay'){
      // Speed up automatic scanning under load. Keep manual approvals
      // and the payment / bag handoff on their original clocks.
      if(!attended()&&queue.length>=3&&c.clock<paymentStart(c.items.length))
        dt+=Math.min(dt*.65,paymentStart(c.items.length)-c.clock);
      const prompt=pending();
      if(prompt){
        // Stop at the reader (or before the card tap), without rewinding a
        // checkout already in progress when the player takes the register.
        const stop=prompt.action==='scan'?till.start+prompt.index*till.period+till.scan:paymentStart(c.items.length);
        dt=Math.min(dt,Math.max(0,stop-.015-c.clock));
      }
    }
    c.clock+=dt;
    if(c.stage==='arrive')return start(c,locked);
    if(c.stage==='retry'){
      if(c.clock>=.12)go(c,c.resumeStage,c.goal);
      return;
    }
    const space=playerSpace+(player?.extraSpace||0);
    const covered=q=>player&&player.visible!==false&&distance(player,q)<space+.015;
    if(c.stage==='approach'||c.stage==='queue'){
      const joining=c.stage==='approach';
      const index=joining?queue.length:queue.indexOf(c);
      const clearing=customers.some(v=>v.stage==='depart'&&Math.abs(v.x)<1.1);
      const spot=queuePoint(index+(clearing?1:0));
      // Leave the till accessible when the player is parked on a queue mark.
      if(covered(spot)){
        spot.x=(player.x<=spot.x?1:-1)*Math.max(1.16,space+.13);
      }
      if(index!==c.index||distance(c.goal,spot)>.05){
        c.index=index;go(c,c.stage,spot);
      }
      if(joining&&!clearing&&distance(c,spot)<1.66){
        queue.push(c);c.stage='queue';c.clock=0;
      }
    }else if(['enter','exit','stroll'].includes(c.stage)&&covered(c.goal)){
      const base=c.stage==='exit'?outward:c.stage==='enter'?entrance:{x:-1.26,z:17.22};
      const x=player.x>0?-1.45:1.45;
      go(c,c.stage,{x,z:base.z});
    }
    // Change shelf position as soon as a customer or player occupies the grip.
    if(c.stage==='shop'||c.stage==='align'){
      if(covers(player,c.target)||locked?.has(c.item.sku)||c.item.available<=c.item.qty||
         customers.some(v=>v!==c&&v.visible&&v.stage==='browse'&&distance(v,c.target.stance)<clearance)){
        c.route.unshift(c.shelf);
        return next(c,locked,player);
      }
    }
    if(c.stage==='depart'&&covered(c.goal)){
      c.lane=-c.lane;
      return go(c,'depart',checkout.spot(c.lane*2.06,1.48));
    }
    if(w.walkingTo){
      // A clear exit allows a slightly brisker pace once the bag is secure.
      const stride=c.stage==='exit'||c.stage==='outside'?1.065:1;
      w.step(dt*c.pace*stride*(c.stage==='stroll'?.57:1));
      return;
    }
    // The guide may already be at the door while the shopper waits behind
    // someone else. Never advance to a new target through a wall or a queue.
    if(c.stage==='shop'&&distance(c,c.goal)>.35)return;
    if(c.stage==='depart'&&Math.abs(c.x)<1.08)return;
    if(c.stage==='enter'&&c.z>frontZ-.48)return;
    if(c.stage==='exit'&&(c.z<outward.z-1.1||Math.abs(c.x)>1.65))return;
    const aim=c.stage==='align'?c.shelf.angle+pi:c.stage==='queue'?pi:null;
    if(aim!==null){
      w.face(aim,dt);
      if(Math.abs(angleDelta(c.face,aim))>.08)return;
    }
    switch(c.stage){
      case 'stroll':return go(c,'enter',entrance);
      case 'enter':return next(c,locked);
      case 'shop':{
        const spot=pickupSpot(c.shelf,c.item);
        if(!spot||locked?.has(c.item.sku)||c.item.available<=c.item.qty)return next(c,locked);
        c.target=spot;
        return go(c,'align',spot.stance);
      }
      case 'align':
        if(distance(c,c.goal)>.035)break;
        c.stage='browse';c.clock=0;c.pause=.61+c.random()*.87+(c.kit?.style==='retro'&&c.shelf.id==='fish'?1.65:c.kit?.style==='home'?1:0);c.chosen=false;c.hand=null;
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
        if(!c.index&&c.goal.z<checkout.z+1.6&&distance(c,c.goal)<.04){
          c.counterX=c.goal.x-.008;c.stage='pay';c.clock=0;c.scanned=0;c.approved=-1;c.pause=paymentStart(c.items.length)+till.leave;
        }
        break;
      case 'pay':{
        const {index,progress}=registerState(c);
        if(progress>=till.scan&&c.scanned===index)c.scanned++;
        if(c.clock>=c.pause&&c.scanned===c.items.length){
          const receipt=store.pay(c);
          queue.shift();
          if(receipt)onChange('sale',receipt);
          c.lane=Math.sign(c.counterX)||departureLane(c,player);
          go(c,'depart',checkout.spot(c.lane*2.06,1.48));
        }
        break;
      }
      case 'depart':return go(c,'exit',outward);
      case 'exit':return go(c,'outside',{x:.98+c.random()*3.34,z:bounds.bottom});
      case 'wait':if(c.clock>=c.pause)arrive(c,player,locked);break;
    }
  }
  return {customers,queue,pending,confirm,
    step(seconds,player,locked){
      const n=Math.max(1,Math.ceil(seconds*30)),dt=seconds/n;
      if(dt<=0)return;
      for(let i=0;i<n;i++){
        for(const c of customers){
          advance(c,dt,locked,player);
          if(!c.visible)continue;
          steer(c,dt,player,customers);
          if(c.stage==='outside'&&c.z>=bounds.bottom)leave(c);
        }
      }
    },
    dispose(){disposed=true;ticket=null;for(const c of customers)store.drop(c)}
  };
}
