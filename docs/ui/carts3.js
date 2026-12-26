import {pathTo,open} from './plan3.js?v=20261226-aisle12';
import {group,box,ball,tube,plane,half,image,hoop,tau} from './mesh3.js?v=20261226-aisle12';
import {person,articulate,pushHandle} from './people3.js?v=20261226-aisle12';
import {ground} from './life3.js?v=20261226-aisle12';
import {angleDelta,strideMetres} from './motion3.js?v=20261226-aisle12';
const chrome='#a9babb',dark='#23393e',pine='#155948',gold='#ffd180',cream='#fffbdf';
function panel(g,x,y,z,w,h,text){
  const pic=image(640,120,c=>{
    c.fillStyle=pine;c.fillRect(0,0,640,120);c.fillStyle=cream;c.textAlign='center';
    c.font='bold 71px Inter,Arial,sans-serif';c.fillText(text,320,86,599);
  });
  box(g,x,y,z,w+.046,h+.038,.04,chrome,.012);
  plane(g,x,y,z+.023,w,h,pic);
}
function trolley(g,loaded=0){
  const color=loaded%2?'#b6412c':pine;
  for(const s of [-1,1]){
    const x=s*.279;
    box(g,x,.194,.845,.033,.041,.829,chrome);
    box(g,x,.588,.518,.033,.819,.041,chrome,0,-.278);
    box(g,x,.326,1.181,.033,.286,.041,chrome,0,.15);
    for(const z of [.527,1.18]){
      tube(g,x,.079,z,.079,.079,.047,dark,12,0,0,half);
      tube(g,x,.079,z,.039,.039,.055,chrome,10,0,0,half);
      box(g,x,.152,z,.028,.126,.028,chrome);
    }
    for(let i=0;i<9;i++)box(g,x,.634,.536+i*.087,.012,.383,.013,chrome);
    for(const y of [.445,.532,.624,.716,.822])box(g,x,y,.878,.018,.016,.739,y>.8?color:chrome);
  }
  for(const z of [.512,1.247]){
    for(let j=-4;j<=4;j++)box(g,j*.062,.63,z,.009,.382,.012,chrome);
    for(const y of [.445,.624,.822])box(g,0,y,z,.577,.021,.019,y>.8?color:chrome);
    box(g,0,.651,z,.314,.121,.022,color,.009);
    for(const d of [-1,1])ball(g,.029*d,.645,z,.025,.042,.015,cream,8,0,0,-d*.6);
  }
  box(g,0,.438,.878,.556,.017,.722,'#79918c');
  tube(g,0,.982,.403,.028,.028,.634,color,14,0,0,half);
  if(!loaded)return;
  const paper='#d5a767';
  box(g,-.083,.644,.738,.303,.395,.368,paper,.022);
  for(const z of [.601,.872])hoop(g,-.083,.831,z,.097,.008,'#835531',Math.PI);
  for(let k=0;k<5;k++)ball(g,-.187+.047*k,.851,.73,.046,.141,.048,k%2?'#65923d':'#8eb746',8,.25,0,.69-.34*k);
  for(const z of [.68,.898,1.115]){
    tube(g,.159,.586,z,.074,.075,.278,loaded%2?'#f4c752':'#f1e9d3',12);
    tube(g,.159,.731,z,.039,.074,.028,pine,12);
    tube(g,.159,.768,z,.036,.036,.049,cream,12);
  }
  for(let k=0;k<3;k++)ball(g,-.17,.528+k*.133,1.086,.088,.081,.094,k%2?'#ce4133':'#eeb63c',10);
}

// This cart is independent of body visibility so the buyer can see it
// in first person. Reuse the live shelf packets instead of duplicating stock.
export function buyerTrolley(world){
  const body=group(world,0,0,0,0,true);
  body.gate=body.character=true;
  body.visible=false;
  trolley(body);
  const goods=Array.from({length:24},()=>{
    const node=group(body,0,0,0,0,true);
    node.visible=false;
    return {node,parts:[],source:null};
  });
  function pack(lines,catalogue){
    const heights=new Array(12).fill(.45);
    let i=0;
    for(const {sku,qty} of lines){
      const source=catalogue.find({sku,min:1});
      if(!source)continue;
      for(let j=0;j<qty&&i<goods.length;j++,i++){
        const {node}=catalogue.link({body,goods},i,source);
        const n=i%12,h=source.size.y*.9;
        node.visible=true;
        node.position.set((n%3-1)*.167,heights[n]+h/2,.625+Math.floor(n/3)*.17);
        node.scale.setScalar(.9);heights[n]+=h;
      }
      if(i===goods.length)break;
    }
    for(;i<goods.length;i++)goods[i].node.visible=false;
  }
  function pose(person,visible){
    body.visible=visible;
    if(!visible)return;
    const {x,z}=person.body.position,yaw=person.body.rotation.y;
    body.position.set(x,ground(x+.85*Math.sin(yaw),z+.85*Math.cos(yaw)),z);
    body.rotation.y=yaw;
    pushHandle(person);
  }
  return {body,goods,pack,pose};
}
export function entranceStaff(root){
  const rack=group(root,7.91,0,18.45,0,true);
  for(const s of [-1,1]){
    for(const z of [-1.29,1.33])tube(rack,s*1.24,.34,z,.028,.032,.68,dark);
    box(rack,s*1.24,.671,.02,.056,.052,2.68,pine);
    tube(rack,s*.791,.752,-1.32,.031,.036,1.504,chrome);
  }
  panel(rack,0,1.41,-1.32,1.861,.332,'XE ĐẨY MUA SẮM');
  const parked=[];
  for(let j=-1;j<=1;j++)for(const z of [-1.39,-.164]){
    const cart=group(rack,.744*j,0,z,0,true);
    cart.gate=true;parked.push(cart);trolley(cart);
  }
  const post=group(root,4.56,0,16.15,-.44,true);
  const guard=person(post,0,0,0,{woman:false,style:'short',locks:'#25262d',shirt:'#719fbf',pants:'#1f3043'});
  const {head,core,pivot}=guard;
  pivot.position.y=.48;
  for(const leg of guard.legs){
    leg.hip.rotation.set(-half,leg.s*.13,0);
    leg.knee.rotation.x=half+.096;leg.foot.rotation.x=-.096;
  }
  for(const a of guard.arms){
    a.arm.rotation.set(-.22,0,.091*a.s);a.elbow.rotation.x=-1.13;
    a.wrist.rotation.z=-.16*a.s;
    box(a.arm,0,.01,0,.12,.086,.137,'#273b51',.02);
    for(const y of [-.012,.006])tube(a.arm,0,y,0,.078,.078,.009,gold,12);
  }
  tube(head,0,.101,0,.136,.105,.092,'#233448',24);
  tube(head,0,.071,0,.119,.121,.012,gold,20);
  ball(head,0,.064,.093,.129,.013,.096,'#162538',16);
  ball(head,0,.117,.127,.025,.025,.007,gold,10);
  box(core,.084,.333,.129,.089,.062,.009,cream,.004);
  box(core,.08,.349,.135,.08,.016,.005,'#224b75');
  box(core,0,.284,.127,.042,.244,.018,'#233853',.006);
  for(const x of [-.189,.189])for(const z of [-.147,.19])tube(post,x,.198,z,.019,.022,.396,dark);
  box(post,0,.389,.022,.458,.055,.476,'#95502c',.018);
  box(post,0,.62,-.165,.459,.467,.044,'#8d5032',.019);
  box(post,.635,.34,.297,.606,.68,.472,'#a16738',.012);
  box(post,.635,.702,.297,.674,.044,.55,'#f2d5a0',.012);
  panel(post,.635,.438,.54,.594,.164,'BẢO VỆ');
  tube(post,.728,.839,.21,.049,.054,.23,chrome,12);
  tube(post,.728,.961,.21,.05,.05,.026,pine);
  box(post,.523,.813,.32,.089,.178,.054,dark,.012);
  tube(post,.55,.955,.32,.007,.007,.134,dark,7);
  return {guard,rack,parked,pose(t){
    core.rotation.x=.082+.014*Math.sin(1.83*t);
    head.rotation.y=.59*Math.sin(.684*t)+.12*Math.sin(1.13*t);
    head.rotation.x=.036+.049*Math.sin(.89*t);
    for(const eye of guard.eyes)eye.lid.rotation.x=.526*Math.pow(Math.max(0,Math.cos(1.57*t)),160);
  }};
}

// Constant arc-length along both straights and semicircles. The tangent
// sets the heading and the travelled distance drives the foot cycle.
const r=1.16,len=15.94,arc=Math.PI*r,lap=2*(len+arc);
export function lane(side,d){
  d=(d%lap+lap)%lap;
  let x,z,yaw;
  if(d<len){x=-r;z=d;yaw=0}
  else if(d<len+arc){yaw=(d-len)/r;x=-r*Math.cos(yaw);z=len+r*Math.sin(yaw)}
  else if(d<2*len+arc){yaw=Math.PI;x=r;z=2*len+arc-d}
  else{yaw=Math.PI+(d-2*len-arc)/r;x=-r*Math.cos(yaw);z=r*Math.sin(yaw)}
  return {x:side*(11.83+x),z:z-4.96,yaw:side*yaw};
}
const point=(p,d)=>({x:p.x+Math.sin(p.yaw)*d,z:p.z+Math.cos(p.yaw)*d});
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export function createAisles(world){
  const staff=entranceStaff(world);
  const walkers=['mai','minh','vy','khoa'].map((role,i)=>{
    const side=i<2?-1:1,distance=(i%2)*lap/2+(i<2?10:6);
    const actor=person(world,0,0,0,{style:['bun','short','long','short'][i],woman:!(i%2),walking:true,
      shirt:['#699680','#366089','#e2af6e','#9482b7'][i],pants:'#263340'});
    actor.role=role;actor.pushing=true;
    trolley(actor.body,i+1);
    return {actor,side,distance,phase:0,speed:0,pos:lane(side,distance)};
  });
  // Track the centre of the cart so a detour can turn without swinging
  // its front wheels through someone. Each driver rejoins their own lap.
  const middle=p=>point(p,.62);
  function bypass(w,people,escape=false){
    const from=middle(w.pos);
    const avoid=people.map(p=>({x:p.x,z:p.z,r:Math.min(gap(from,p)-1e-7,1.44+(p.extraSpace||0))})).filter(p=>p.r>0);
    const options=escape?[4.8,7.1,9.2,-2.6,-4.4,-7.3]:[4.8,6.8];
    for(const ahead of options){
      const end=(w.distance+ahead)%lap,to=middle(lane(w.side,end));
      if(avoid.some(p=>gap(p,to)<p.r))continue;
      const path=pathTo(from,to,false,avoid,.62);
      if(!path.length||path.some(q=>q.x*w.side<9.12||q.z>13.5||q.z< -7.18))continue;
      w.path=path;w.merge=end;return;
    }
  }
  function advance(w,dt,people){
    const cruise=w.side===1?.889:.786;
    w.cooldown=Math.max(0,(w.cooldown||0)-dt);
    if(!w.path&&!w.cooldown&&w.speed>0&&people.some(p=>{
      for(const d of [.62,1.6,2.6])if(gap(p,point(w.pos,d))<1.5+(p.extraSpace||0))return true;
      return false;
    })){
      bypass(w,people);w.cooldown=.46;
    }
    const delta=Math.min(cruise,w.speed+dt*1.22)*dt;
    const normal=lane(w.side,w.distance+delta);
    const a=middle(w.pos);
    let dest=middle(normal),desired=normal.yaw,reached=false;
    if(w.path){
      const q=w.path[0],d=gap(a,q),f=Math.min(1,delta/(d||1));
      desired=Math.atan2(q.x-a.x,q.z-a.z);
      dest={x:a.x+(q.x-a.x)*f,z:a.z+(q.z-a.z)*f};
      reached=d<=delta+.0001;
    }
    // Reserve a turning circle around the axle. A full turn is possible
    // without cutting through a wall or swinging into a bystander.
    const yaw=w.pos.yaw+Math.max(-dt*2.25,Math.min(dt*2.25,angleDelta(w.pos.yaw,desired)));
    const next={x:dest.x-.62*Math.sin(yaw),z:dest.z-.62*Math.cos(yaw),yaw};
    const hazard=!open(dest.x,dest.z,.62)||people.some(p=>{
      const limit=1.34+(p.extraSpace||0);
      return gap(p,dest)<Math.min(limit,gap(p,a))-1e-6;
    });
    if(hazard){
      if(!w.cooldown){bypass(w,people,true);w.cooldown=.29}
      w.speed=0;w.anim=0;return;
    }
    if(w.path){
      if(reached){
        w.path.shift();
        if(!w.path.length){w.path=null;w.distance=w.merge}
      }
    }else w.distance=(w.distance+delta)%lap;
    w.speed=delta/dt;
    w.pos=next;w.anim=Math.min(1,w.speed/1.42);
    w.phase=(w.phase+tau*delta/(Math.max(.14,w.anim)*strideMetres(w.anim,0)))%tau;
  }
  function step(dt,player,customers){
    if(dt<=0)return;
    for(const w of walkers){
      const people=[player,...customers].filter(p=>p&&p.visible!==false&&Math.abs(p.x-w.pos.x)<9&&Math.abs(p.z-w.pos.z)<10);
      for(const other of walkers)if(other!==w&&other.side===w.side&&gap(w.pos,other.pos)<8)
        people.push({...middle(other.pos),extraSpace:.62});
      advance(w,dt,people);
    }
  }
  function pose(t){
    staff.pose(t);
    walkers.forEach(({actor:a,pos,phase,anim=0},i)=>{
      a.body.position.set(pos.x,0,pos.z);a.body.rotation.y=pos.yaw;
      articulate(a,t,phase,anim,i+2,0,0,false,0,{target:point(pos,3)});
      pushHandle(a);
      a.subject={anim,phase,stage:'push'};
    });
  }
  const spaces=()=>walkers.map(w=>({...middle(w.pos),extraSpace:.62}));
  const free=p=>walkers.every(w=>gap(middle(w.pos),p)>=1.325+(p.extraSpace||0));
  return {walkers,staff,pose,step,free,spaces,people:walkers.map(w=>w.actor)};
}
