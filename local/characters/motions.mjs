// Offline only. Sample the shop's contact poses against a real catalogue item.
import {createPractice} from '../../public/ui/store3.js';
import {buildMarket} from '../../public/ui/market3.js';
import {articulate,person} from '../../public/ui/people3.js';
import {queuePoint} from '../../public/ui/navigation3.js';
import {pickupSpot} from '../../public/ui/shelf3.js';
import {take,till,paymentStart} from '../../public/ui/timing3.js';
import {Vector3,Matrix4} from '../../public/ui/lib/three.core.min.js';

const gradient=()=>({addColorStop(){}});
const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const store=createPractice(),market=buildMarket(store.products),{goods,cashier}=market;
const shelf=market.stands.find(b=>b.id==='veg'),item=store.product('CA-CHUA');
const target=pickupSpot(shelf,item);

function sample(actor){
  const parts={Hips:actor.pivot,Spine:actor.core,Head:actor.head};
  const curl=[];
  for(const [i,s] of ['Right','Left'].entries()){
    const {arm,elbow,wrist,fingers,grip}=actor.arms[i];
    const {hip,knee,foot,toe}=actor.legs[i];
    for(const [k,v] of Object.entries({Arm:arm,ForeArm:elbow,Hand:wrist,UpLeg:hip,Leg:knee,Foot:foot,Toe:toe}))
      parts[s+k]=v;
    curl.push(grip?1:[0,.38,.65][fingers?.findIndex(o=>o.visible)]||0);
  }
  const frame={curl};
  for(const [k,v] of Object.entries(parts)){
    frame[k]=v.quaternion.toArray();
    if(k==='Hips'||k.endsWith('Arm')&&!k.endsWith('ForeArm'))frame[k+'Pos']=v.position.toArray();
  }
  return frame;
}
function bake(actor,name,duration){
  const frames=[],n=Math.ceil(duration*24),walking=name==='walk'||name==='carry_bag';
  const picking=name==='reach_pick',pay=['place_on_counter','scan_item','pay'].includes(name);
  const {x,z}=picking?target.stance:queuePoint(0);
  actor.life=null;
  for(let i=0;i<=n;i++){
    const t=duration*i/n,phase=i/n*2*Math.PI;
    const c={shelf,item,target,x,z,phase,turn:0,pause:0,anim:+walking,clock:t,items:[],packs:[],stage:'queue'};
    if(picking){
      c.stage='browse';
      c.chosen=t>=take.contact;
      if(c.chosen)c.packs=[target];
      if(c.chosen&&t<take.release)c.hand=item;
      if(t>=take.release)c.items=[item];
      const f=Math.max(0,Math.min(1,(t-.94)/.596)),s=f*f*(3-2*f);
      c.x+=(target.back.x-x)*s;c.z+=(target.back.z-z)*s;
    }
    if(pay||name==='carry_bag'){
      c.items=[item];c.packs=[target];c.stage=pay?'pay':'exit';
      c.clock=(name==='pay'?paymentStart(1):till.start)+t;
    }
    if(actor.employee){
      articulate(actor,t,0,0,3,0,0,true,0,{goods,payer:pay?c:null,scanTime:c.clock});
    }else{
      actor.body.position.set(c.x,0,c.z);
      actor.body.rotation.y=Math.PI+(picking?shelf.angle:0);
      // Bake walking in place without ground anchors. Gameplay adds terrain IK.
      articulate(actor,t,phase,c.anim,1.39,0,0,false,0,walking?null:
        {customer:name==='idle'?null:c,goods,target:picking?target.aim:null,browse:picking});
      if(name==='carry_bag')actor.arms[0].wrist.rotation.z+=.074*Math.sin(phase-.49);
    }
    frames.push(sample(actor));
  }
  if(!pay&&!picking)frames[n]=frames[0];
  return {duration,frames};
}

// Keep the shop's own cap, watches and frames attached to the same joints.
function accessory(parent,include){
  parent.updateWorldMatrix(true,true);
  const inv=new Matrix4().copy(parent.matrixWorld).invert(),parts=[];
  parent.traverse(o=>{
    if(!o.geo||!include(o))return;
    const m=inv.clone().multiply(o.matrixWorld),{position}=o.geo.attributes,xyz=[];
    for(let i=0;i<position.count;i++)xyz.push(new Vector3().fromBufferAttribute(position,i).applyMatrix4(m).toArray());
    parts.push({xyz,tint:o.tint,indices:Array.from(o.geo.index?.array||xyz.keys())});
  });
  if(!parts.length)throw Error('Missing uniform accessory');
  return parts;
}
const employee=person(null,0,0,0,{employee:true,style:'bun',shirt:'#ffffff',pants:'#43372b'});
const glasses=person(null,0,0,0,{woman:false,style:'short',shirt:'#ffffff',pants:'#43372b',locks:'#554639'});
const cast={
  cap:accessory(employee.head,o=>o.parent.name==='Cap'),
  glasses:accessory(glasses.head,o=>o.parent.name==='Frames'||o.name==='Frames'),
  watch:accessory(employee.arms[1].elbow,o=>o.name==='Watch')
};
for(const [role,a] of Object.entries({female:market.people[0],male:market.people[1],cashier})){
  a.body.scale.setScalar(1);
  const clips=a.employee?{idle:3.2,scan_item:till.period}:
    {idle:3.2,walk:1.08,hold_basket:3.2,reach_pick:take.end,place_on_counter:till.period,pay:till.pickup,carry_bag:1.08};
  cast[role]=Object.fromEntries(Object.entries(clips).map(([name,t])=>[name,bake(a,name,t)]));
}
process.stdout.write(JSON.stringify(cast));
