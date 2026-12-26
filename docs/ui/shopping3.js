// All animation targets below are world positions in metres. Products use the
// exact baked surfaces from the shelf, including their individual colour, UVs
// and orientation. No new meshes or texture uploads when a visit starts.
import {sockets} from './characterSystem3.js?v=20261226-aisle12';
import {Vector3,Quaternion} from './lib/three.core.min.js';
import {group,box,tube,hoop,half} from './mesh3.js?v=20261226-aisle12';
import {smooth} from './life3.js?v=20261226-aisle12';
import {checkout} from './plan3.js?v=20261226-aisle12';
import {take,till,tillTime,registerState} from './timing3.js?v=20261226-aisle12';

const gripOffset=-sockets.basketHandle[0];
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const down=V(0,-1,0),axisX=V(1,0,0),axisY=V(0,1,0);
const step=(t,a,b)=>smooth((t-a)/(b-a));
const band=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d));
const mix=(a,b,u)=>a+(b-a)*u;
const desk=(x,y,z)=>V(x,y,checkout.z+z);
const rot=yaw=>new Quaternion().setFromAxisAngle(axisY,yaw);
const offset=(center,q,x,y,z)=>V(x,y,z).applyQuaternion(q).add(center);
function arc(a,b,u,h=0){
  const pt=a.clone().lerp(b,u);pt.y+=h*4*u*(1-u);return pt;
}

export function outfitCart(a,id){
  a.handle=group(a.arms[0].wrist,...sockets.basket,0,true);
  const carrier=group(a.body,0,0,0,0,true);
  carrier.finish='paint';
  const palette=['#176655','#266677','#a65334','#225e4e','#245877','#774756'];
  const tint=palette[id%palette.length];
  const cream='#f9deb0',dark='#193d37';
  // Slotted basket with a hollow interior. Offset grip leaves a free loading
  // path on the open side and keeps the contents visible through the slats.
  box(carrier,0,-.094,0,.389,.019,.361,tint,.008);
  for(const s of [-1,1]){
    for(const [y,w,c] of [[-.086,.019,tint],[.01,.013,tint],[.095,.026,tint],[.11,.009,cream]]){
      box(carrier,0,y,s*.182,.41,w,.018,c);
      box(carrier,s*.2,y,0,.016,w,.38,c);
    }
    for(let i=-5;i<=5;i++){
      box(carrier,i*.038,0,s*.18,.011,.19,.012,tint);
      box(carrier,s*.196,0,i*.035,.011,.19,.012,tint);
    }
    box(carrier,0,.022,s*.19,.133,.076,.009,tint);
    for(const k of [-1,1])box(carrier,k*.012,.024,s*.196,.014,.04,.005,cream,0,0,0,-k*.63);
    tube(carrier,-gripOffset,.085,s*.192,.019,.019,.02,dark,12,half);
    box(carrier,-gripOffset,.176,s*.135,.014,.216,.015,dark,0,-s*.61);
  }
  tube(carrier,-gripOffset,.264,0,.013,.013,.157,dark,12,half);
  const sack=group(a.body,0,0,0,0,true);
  sack.finish='wicker';
  const paper='#d5a567';
  box(sack,0,-.128,0,.396,.013,.364,paper);
  for(const s of [-1,1]){
    box(sack,s*.193,.004,0,.014,.275,.361,'#b68145');
    box(sack,0,.004,s*.176,.391,.277,.008,paper);
    box(sack,0,-.029,s*.181,.396,.059,.005,tint);
    for(const k of [-1,1])box(sack,k*.017,.066,s*.183,.022,.057,.005,tint,0,0,0,-k*.67);
    hoop(sack,s*.049,.14,0,.117,.008,'#795333',Math.PI,0,half);
  }
  // A wrapped paper cross-grip joins the two loops at the actual socket.
  tube(sack,0,sockets.bagHandle[1],0,.012,.012,.112,'#80532d',12,0,0,half);
  carrier.visible=sack.visible=false;
  a.carrying=carrier;a.paperBag=sack;
  a.goods=Array.from({length:3},()=>{
    const node=group(a.body,0,0,0,0,true);node.visible=false;
    return {node,parts:[],source:null};
  });
}

// A product can be on a full rack, in different baskets or in a paid bag
// simultaneously. Each instance owns only a transform, never the shelf node.
export function catalogue(stands,draws){
  const byNode=new Map(),byKey=new Map();
  for(const b of stands)for(const r of b.node.bins||[]){
    const source={...r,parts:[]};
    byNode.set(r.bin,source);byKey.set(r.sku+'/'+r.min,source);
  }
  for(const draw of draws)byNode.get(draw.node)?.parts.push(draw);
  const find=spot=>byKey.get(spot.sku+'/'+spot.min);
  function link(actor,index,spot){
    const slot=actor.goods[index],source=find(spot);
    if(slot.source!==source){
      for(const old of slot.parts){
        const i=draws.indexOf(old);
        if(i>=0)draws.splice(i,1);
      }
      slot.source=source;
      slot.parts=source.parts.map(part=>({...part,node:slot.node,gate:actor.body,fast:null}));
      draws.push(...slot.parts);
    }
    return slot;
  }
  return {find,link};
}

// Two-bone IK with a side elbow pole. Clamp the triangle, never scale an arm.
// The hand's grasp point is measured from the base of the curled fingers.
function reach(a,index,point,pitch,weight,curl=0,handle=false){
  const {arm,elbow,wrist,s,fingers}=a.arms[index];
  if(fingers){
    const pose=curl<.17?0:curl<.68?1:2;
    fingers.forEach((m,i)=>m.visible=i===pose);
  }
  if(!weight)return;
  const handRot=pitch?.isQuaternion?pitch:rot(a.body.rotation.y).multiply(new Quaternion().setFromAxisAngle(axisX,pitch));
  const localHand=handle?V(...sockets.basket):V(-s*.063,...sockets.product.slice(1));
  const wristTarget=point.clone().sub(localHand.applyQuaternion(handRot).multiplyScalar(a.body.scale.x));
  const delta=a.core.worldToLocal(wristTarget).sub(arm.position);
  const d=Math.min(.54495,Math.max(.021,delta.length()));
  const along=(d*d+.28**2-.265**2)/(2*d),dir=delta.normalize();
  const pole=V(s*.79,-1,-.27);
  pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  const upper=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,.28**2-along**2)));
  const lower=dir.clone().multiplyScalar(d).sub(upper);
  const q1=new Quaternion().setFromUnitVectors(down,upper.normalize());
  const q2=new Quaternion().setFromUnitVectors(down,lower.normalize());
  const inv=a.core.getWorldQuaternion(new Quaternion()).invert();
  arm.quaternion.slerp(q1,weight);
  elbow.quaternion.slerp(q1.clone().invert().multiply(q2),weight);
  wrist.quaternion.slerp(q2.invert().multiply(inv).multiply(handRot),weight);
}
function transform(a,obj,pt,q){
  obj.visible=true;
  obj.position.copy(a.body.worldToLocal(pt.clone()));
  obj.quaternion.copy(a.body.quaternion).invert().multiply(q);
  obj.scale.setScalar(1/a.body.scale.x);
}
const inHolder=(holder,index,h,bag=false)=>{
  const [x,z]=[[.089,.082],[-.091,.079],[.016,-.089]][index];
  return offset(holder.p,holder.q,x,(bag?-.116:-.082)+h,z);
};
function holders(a,c,pay){
  const handle=a.handle;
  const grip=handle.getWorldPosition(V()),q=handle.getWorldQuaternion(new Quaternion());
  const held={p:offset(grip,q,...sockets.basketHandle.map(n=>-n)),q};
  const carried={p:offset(grip,q,...sockets.bagHandle.map(n=>-n)),q};
  const paid=pay?.paid??-10;
  const packed=['depart','exit','outside'].includes(c.stage)&&c.items.length;
  const basket={p:held.p.clone(),q:q.clone()};
  const bag={p:desk(.355,1.083,.311),q:rot(Math.PI)};
  if(pay){
    const release=step(paid,.13,.51),out=step(paid,.51,1.39);
    basket.p.lerp(desk(.355+c.counterX+.86*out*(c.counterX>0?-1:1),1.049,.778),release);
    basket.q.slerp(rot(Math.PI),release);
    bag.p.z+=.483*step(paid,1,1.56);
    bag.p.x+=c.counterX*step(paid,1,1.56);
    // The wrist has already met the handle before load transfer. Keep the
    // bag vertical on the counter, then let its inertia take over in the air.
    const catchUp=step(paid,1.56,till.pickup);
    bag.q.slerp(q,step(paid,till.pickup,2.18));
    const base=offset(grip,bag.q,0,-sockets.bagHandle[1],0);
    bag.p.lerp(base,catchUp);
  }else if(packed)Object.assign(bag,carried);
  a.carrying.visible=!packed&&paid<1.4;
  if(a.carrying.visible)transform(a,a.carrying,basket.p,basket.q);
  a.paperBag.visible=!!(packed||pay);
  if(a.paperBag.visible)transform(a,a.paperBag,bag.p,bag.q);
  return {basket,bag,packed};
}

// Pose the arm that supports the basket before its inertial swing is evaluated.
export function supportBasket(a,c){
  if(c.stage!=='browse'&&c.stage!=='pay')return;
  const t=c.clock-c.pause,paying=c.stage==='pay';
  const p=paying?registerState(c):null;
  const u=paying?step(c.clock,0,.57)*(1-step(p.paid,2.05,till.leave)):
    band(t,.28,1.54,2.58,take.end);
  if(!u)return;
  const grip=a.body.localToWorld(V(-.295,1.288,.303));
  if(paying){
    const release=band(p.paid,-.17,.49,.51,.96);
    const collect=step(p.paid,.99,1.56);
    grip.lerp(desk(.355+c.counterX+gripOffset,1.313,.778),release);
    const lift=step(p.paid,till.pickup,1.89),pull=step(p.paid,1.79,2.07);
    grip.lerp(desk(.355+c.counterX*collect+.098*pull,1.34+.084*lift-.044*pull,.794+.478*pull),collect);
  }
  if(paying&&p.paid>2.05){
    // Blend directly from the clear-of-counter point to the low walking
    // pose, without a second detour to the chest.
    const wrist=a.arms[0].wrist;
    const rest=a.handle.getWorldPosition(V());
    const raised=desk(.453+c.counterX,1.38,1.272);
    const turn=rot(a.body.rotation.y).multiply(new Quaternion().setFromAxisAngle(axisX,-.98));
    turn.slerp(wrist.getWorldQuaternion(new Quaternion()),1-u);
    const point=raised.lerp(rest,1-u);
    point.z+=.061*Math.sin(Math.PI*u);
    reach(a,0,point,turn,1,1,true);
  }else reach(a,0,grip,-.98,u,1,true);
}
function selection(a,c,goods,basket){
  const t=c.clock-c.pause,source=goods.find(c.target);
  const h=source.size.y*.5,index=c.packs.length-(c.chosen?1:0);
  const shelf=source.bin.getWorldPosition(V());
  const seat=inHolder(basket,index,h);
  const examine=a.body.localToWorld(V(.118,1.245,.381));
  const clear=offset(shelf,rot(c.shelf.angle),0,.044,(c.shelf.chilled?.659:1.091)-c.target.depth);
  const over=seat.clone();over.y=basket.p.y+.169+h;
  let pt;
  if(t<take.clear)pt=arc(shelf,clear,step(t,take.contact,take.clear),.018);
  else if(t<take.examine)pt=arc(clear,examine,step(t,take.clear,take.examine-.16),.037);
  else if(t<take.above)pt=arc(examine,over,step(t,take.examine,take.above),.035);
  else pt=arc(over,seat,step(t,take.above,take.release));
  const toBasket=step(t,take.examine,take.above);
  const pitch=mix(-1.04-c.target.row*.563,-.28,toBasket);
  const free=step(t,take.release,take.end);
  const palm=pt.clone();palm.y+=free*.245;
  reach(a,1,palm,pitch,band(t,0,take.contact-.025,2.77,take.end),band(t,.49,.663,2.49,2.71));
  const q=rot(c.shelf.angle).slerp(basket.q,step(t,take.clear,take.above));
  q.multiply(new Quaternion().setFromAxisAngle(axisX,-.401*band(t,1.12,1.51,1.78,2.16)));
  return {pt,q};
}

function unload(a,c,i,holder,h,pay){
  const {basket,bag}=holder;
  const t=tillTime(c,i);
  const seat=inHolder(basket,i,h),inBag=inHolder(bag,i,h,true);
  const over=seat.clone();over.y=basket.p.y+.167+h;
  const feed=desk(-.214+c.counterX,.959+h,.81),reader=desk(-.188,.965+h,.333);
  const scanned=desk(.113,1.031+h,.33);
  const top=inBag.clone();top.y=1.297+h;
  let pt,turn=0;
  if(t<till.raise)pt=arc(seat,over,step(t,till.grip,till.raise));
  else if(t<till.belt)pt=arc(over,feed,step(t,till.raise,till.belt),.024);
  else if(t<till.reader)pt=arc(feed,reader,step(t,till.belt,till.reader));
  else if(t<till.scan+.09)pt=arc(reader,scanned,step(t,till.reader,till.scan+.09),.026);
  else if(t<2.2)pt=arc(scanned,top,step(t,till.scan+.09,2.2),.048);
  else pt=arc(top,inBag,step(t,2.2,till.bag));
  if(i===pay.index){
    const u=band(t,-.13,till.grip,1.13,1.45);
    const palm=pt.clone();
    if(t>till.belt)palm.copy(feed).lerp(over,step(t,till.belt,1.55));
    if(u)reach(a,1,palm,mix(-.29,-1.08,step(t,till.raise,till.belt)),u,band(t,.22,.37,1.07,1.3));
    if(pay.paid>0){
      const tap=band(pay.paid,.05,.54,.73,1.17);
      reach(a,1,desk(-.469+c.counterX,1.179,.812),-1.34,tap,tap);
    }
  }
  turn=step(t,till.raise,till.belt);
  const q=basket.q.clone().slerp(rot(Math.PI),turn).slerp(bag.q,step(t,2.09,till.bag));
  return {pt,q};
}

export function shopPose(a,c,goods){
  const pay=c.stage==='pay'?registerState(c):null;
  const holder=holders(a,c,pay);
  reach(a,1,null,0,0);
  const pick=c.stage==='browse'?selection(a,c,goods,holder.basket):null;
  for(let i=0;i<a.goods.length;i++){
    const spot=c.packs[i];
    if(!spot){a.goods[i].node.visible=false;continue}
    const slot=goods.link(a,i,spot),h=slot.source.size.y*.5;
    const carrier=holder.packed?holder.bag:holder.basket;
    const item=pay?unload(a,c,i,holder,h,pay):pick&&c.hand&&i===c.packs.length-1?pick:
      {pt:inHolder(carrier,i,h,!!holder.packed),q:carrier.q};
    transform(a,slot.node,item.pt,item.q);
  }
}

// The cashier's hands meet over the reader, then the right hand lowers the
// pack into the open bag. The feed belt moves it across the customer side.
export function cashierPose(a,payer,goods){
  const state=payer?.stage==='pay'?registerState(payer):null;
  const t=state?.progress||0;
  const slot=state&&goods.find(payer.packs[state.index]);
  const height=slot?slot.size.y*.5:0;
  const start=desk(-.188,.965+height,.333),end=desk(.113,1.031+height,.33);
  const pickup=arc(start,end,step(t,till.reader,till.scan+.09),.026);
  const right=band(t,1.535,1.762,2.22,2.46),left=band(t,1.22,1.493,1.808,2.03);
  const above=inHolder({p:desk(.355,1.083,.311),q:rot(Math.PI)},state?.index||0,height,true);
  above.y=1.297+height;
  const deposit=arc(pickup,above,step(t,till.scan+.09,2.2),.048);
  // Shift weight onto the counter before transferring the load, keeping
  // shoulder and elbow within reach even at the far side of the bag.
  const lean=band(t,1.12,1.51,2.29,2.47);
  a.pivot.position.z+=.064*lean;
  a.pivot.position.x+=lean*mix(-.031,.111,step(t,1.61,2.13));
  a.arms[1].arm.position.z+=.052*right;
  a.arms[0].arm.position.z+=.05*left;
  reach(a,0,pickup,-1.38,left,left);
  reach(a,1,deposit,-1.39,right,right);
}

// Weight shifts precede the reach. Eyes lead the hand, then follow it down.
// Tilt from the hips before solving the knees, so both shoes stay grounded.
export function posture(a,ctx){
  const c=ctx?.customer;
  const sway=(tilt,turn,look,pitch,u)=>{
    a.core.rotation.x=mix(a.core.rotation.x,tilt,u);
    a.core.rotation.y=mix(a.core.rotation.y,turn,u);
    a.head.rotation.y=mix(a.head.rotation.y,look-turn,u);
    a.head.rotation.x=mix(a.head.rotation.x,pitch-tilt*.65,u);
    for(const e of a.eyes)e.rotation.x+=.138*u;
  };
  if(c?.stage==='browse'){
    const t=c.clock-c.pause,low=1-.5*c.target.row;
    const weight=band(t,-.03,.59,.78,1.56),look=step(t,.95,1.61);
    const u=band(t,-.355,.27,2.61,take.end),drop=step(t,1.57,2.36);
    a.pivot.position.y-=low*.069*weight;
    a.pivot.position.z+=(.088-.054*low)*weight;
    a.arms[1].arm.position.y+=.038*weight*(1-low);
    a.pivot.position.x+=.014*weight;
    a.core.rotation.z-=.041*weight;
    sway(.119+(.075+.246*low)*weight+.056*drop,-.267*weight-.04*drop,
      .244-.55*drop,mix(.064+.424*low,.42+.158*drop,look),u);
    a.arms[1].arm.position.z+=(.069-.016*low)*weight;
  }else if(c?.stage==='pay'){
    const {paid,progress}=registerState(c);
    const u=step(c.clock,0,.41)*(1-step(paid,1.83,till.leave));
    const tray=band(progress,.42,1,1.24,1.59),tap=band(paid,.08,.49,.78,1.18);
    const collect=band(paid,.96,1.63,1.8,2.36);
    sway(.141+tray*.146+tap*.156+collect*.127,.109-.274*tray-.161*tap+.183*collect,
      -.195+tray*.448+tap*.531-collect*.211,.479-.158*collect,u);
  }
}
