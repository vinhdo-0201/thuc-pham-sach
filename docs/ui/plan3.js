import {cabinets} from './chilled3.js?v=20261226-aisle12';
// Shop coordinates in metres. Front faces local +Z.
export const booths=[
 ['veg','Rau củ','Rau củ',-5.82,1.05,0,'#287450','carrot'],
 ['fruit','Trái cây','Trái cây',5.82,1.05,0,'#c34b35','cherry'],
 ['pay','Thanh toán','',0,-4.92,0,'#19584b','basket'],
 ['meat','Thịt tươi','Thịt tươi',-5.82,-4.45,0,'#943e35','beef'],
 ['fish','Hải sản','Hải sản tươi',5.82,-4.45,0,'#2e6881','fish'],
 ['grain','Trứng & Gạo','Trứng & ngũ cốc',-5.82,6.95,Math.PI,'#9e5e24','wheat'],
 ['bean','Đậu hũ','Đậu & chế phẩm',-5.82,12.45,Math.PI,'#567345','leaf'],
 ['tin','Đồ hộp','Thịt hộp & chế biến',5.82,12.45,Math.PI,'#365d79','box'],
 ['meal','Món chín','Món chín',5.82,6.95,Math.PI,'#a34826','drumstick'],
 ...cabinets.map(({id,name,side,z,color})=>[id,name,name,side*15.12,z,-side*Math.PI/2,color,'box',true])
].map(([id,name,category,x,z,angle,color,icon,chilled=false])=>{
  const w=chilled?4.818:id==='pay'?4.5:4.46;
  const co=Math.cos(angle),si=Math.sin(angle);
  const spot=(u,d)=>({x:x+co*u+si*d,z:z+co*d-si*u});
  return {id,name,category,x,z,angle,color,icon,chilled,w,co,si,spot,front:spot(0,2.07),anchor:spot(0,chilled?.62:1.16)};
});
export const bounds={left:-14.12,right:14.12,top:-11.94,bottom:20.42};
// Positive Z faces the street. Only a staff walker can cross the loading threshold.
export const frontZ=14.91, backZ=-8.34;
export const lobby={x:0,z:6.2}, street={x:0,z:18.7}, unloading={x:0,z:-11.81};
export const entry={id:'entry',name:'Cửa trước',front:lobby,anchor:{x:0,z:frontZ},angle:0};
export const exit={id:'exit',name:'Ra cửa trước',front:street,anchor:entry.anchor,angle:Math.PI};
export const dock={id:'dock',name:'Xe giao hàng',front:unloading,anchor:{x:0,z:-12.45},angle:0};
export const destinations=[...booths,entry,exit,dock];
export const plants=[-1,1].flatMap(side=>[[5.82*side,-7.36],...[-4.45,1.05,6.95,12.45].map(z=>[side*8.83,z])]);
// Entry pose and preferred first shelf for each independent shopper.
export const visitors=[
  [-4.48,3.98,2.91,'veg'],[5.11,-1.42,2.85,'fish'],
  [2.07,-1.9,-2.33,'meat'],[-5.25,17.55,1.58,'grain'],
  [4.51,3.94,-2.91,'fruit'],[-3.19,9.77,-.23,'bean'],
  [3.27,9.51,.24,'tin'],[5.68,4.99,.32,'meal'],
  [-5.46,-1.43,-2.8,'meat'],
  [-9.53,4.17,-1.5,'soda'],[9.52,3.38,1.5,'fizz'],
  [9.46,9.99,1.5,'nut'],[-9.46,9.94,-1.5,'milk']
];
export function local(b,x,z){
  return [(x-b.x)*b.co-(z-b.z)*b.si,(x-b.x)*b.si+(z-b.z)*b.co];
}
// The till and stock wall are separate solids. The aisle between them is
// only accessible to staff. Both roles use the same outer corners.
export const checkout=booths.find(b=>b.id==='pay');
export const register=checkout.spot(0,-.445);
function solid(b,back,front){
  return {...b,...b.spot(0,(back+front)/2),depth:(front-back)/2};
}
const stalls=booths.filter(b=>b!==checkout&&!b.chilled).map(b=>solid(b,-1.13,1.025));
// Thick jambs in the floor plan keep click-to-walk and the analog stick in sync.
const wall=(x,z,w,depth)=>({x,z,w,depth,si:0,co:1});
const split=(z,gap)=>[-1,1].map(s=>wall(s*(7.56+gap/2),z,15.12-gap,.14));
const shared=[...stalls,...split(frontZ,1.84),
  wall(4.84,16.45,1.92,.994),
  ...[-1,1].flatMap(s=>[wall(s*11.95,18.2,5.6,3.36),wall(s*12.1,-10.36,5.1,2.31)]),
  ...[-1,1].flatMap(s=>[wall(s*8.2,18.1,2.85,3),wall(s*6.8,-10.5,5.7,2.35)])];
const publicSpace=[...shared,wall(0,backZ-2,30.24,2.14),solid(checkout,-1.61,1.025)];
const staffSpace=[...shared,...split(backZ,1.67),solid(checkout,-.02,1.025),solid(checkout,-1.61,-1.146)];
const obstacles=staff=>staff?staffSpace:publicSpace;

// Round the corners of oriented stalls by the radius of the walker's body.
// The path planner and the manual controller share the same free space.
const radius=.345;
const circles=plants.map(([x,z])=>({x,z,r:.78}));
const limit=(n,l,h)=>Math.max(l,Math.min(h,n));
export function open(x,z,extra=0,staff=false){
  if(x<bounds.left+extra||x>bounds.right-extra||z<bounds.top+extra||z>bounds.bottom-extra)return false;
  for(const b of obstacles(staff)){
    const a=x-b.x,c=z-b.z;
    if(Math.max(Math.abs(a),Math.abs(c))>b.w/2+b.depth+radius+extra)continue;
    const u=a*b.co-c*b.si,d=a*b.si+c*b.co;
    const dx=Math.max(0,Math.abs(u)-b.w/2), dz=d-limit(d,-b.depth,b.depth);
    if(dx*dx+dz*dz<(radius+extra)**2)return false;
  }
  for(const t of circles)if((x-t.x)**2+(z-t.z)**2<(t.r+extra)**2)return false;
  return true;
}

// Use small steps, pushing only along the contact normal so tangential motion survives.
export function slide(pos,dx,dz,staff=false,extra=0){
  const r=radius+extra;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.042));
  for(let i=0;i<steps;i++){
    let x=pos.x+dx/steps,z=pos.z+dz/steps;
    for(let pass=0;pass<3;pass++){
      x=limit(x,bounds.left+extra,bounds.right-extra);
      z=limit(z,bounds.top+extra,bounds.bottom-extra);
      let contact=false;
      for(const b of obstacles(staff)){
        const rx=x-b.x,rz=z-b.z;
        if(Math.max(Math.abs(rx),Math.abs(rz))>b.w/2+b.depth+r)continue;
        const u=rx*b.co-rz*b.si,d=rx*b.si+rz*b.co;
        const a=u-limit(u,-b.w/2,b.w/2), c=d-limit(d,-b.depth,b.depth);
        const dist=a*a+c*c;
        if(dist>=r*r||!dist)continue;
        const push=(r+.00001)/Math.sqrt(dist)-1;
        x+=(a*b.co+c*b.si)*push;
        z+=(c*b.co-a*b.si)*push;
        contact=true;
      }
      for(const t of circles){
        const a=x-t.x,c=z-t.z,dist=a*a+c*c;
        if(dist>=(t.r+extra)**2||!dist)continue;
        const push=(t.r+extra+.00001)/Math.sqrt(dist)-1;
        x+=a*push;z+=c*push;contact=true;
      }
      if(!contact)break;
    }
    if(open(x,z,extra,staff)){pos.x=x;pos.z=z}
  }
}

function crosses(x,z,vx,vz,w,h){
  let low=0,high=1;
  if(Math.abs(vx)<1e-10){if(Math.abs(x)>w)return false}
  else{
    const a=(-w-x)/vx,b=(w-x)/vx;
    low=Math.max(low,Math.min(a,b)); high=Math.min(high,Math.max(a,b));
    if(low>high)return false;
  }
  if(Math.abs(vz)<1e-10)return Math.abs(z)<=h;
  const a=(-h-z)/vz,b=(h-z)/vz;
  return Math.max(low,Math.min(a,b))<=Math.min(high,Math.max(a,b));
}
function clipsDisk(x,z,vx,vz,inv,r){
  const t=limit(-(x*vx+z*vz)*inv,0,1);
  return (x+t*vx)**2+(z+t*vz)**2<r*r;
}
// Continuous segment checks prevent cutting through a stall between grid points.
export function line(a,b,pad=0,staff=false){
  if(!open(b.x,b.z,pad,staff))return false;
  const dx=b.x-a.x,dz=b.z-a.z;
  const inv=1/(dx*dx+dz*dz||1);
  for(const t of circles)if(clipsDisk(a.x-t.x,a.z-t.z,dx,dz,inv,t.r+pad))return false;
  const r=radius+pad;
  for(const t of obstacles(staff)){
    const w=t.w/2,h=t.depth;
    const ax=a.x-t.x,az=a.z-t.z;
    const x=ax*t.co-az*t.si,z=ax*t.si+az*t.co;
    const vx=dx*t.co-dz*t.si,vz=dx*t.si+dz*t.co;
    if(!crosses(x,z,vx,vz,w+r,h+r))continue;
    if(crosses(x,z,vx,vz,w+r,h)||crosses(x,z,vx,vz,w,h+r))return false;
    for(const u of [-w,w])for(const d of [-h,h]){
      if(clipsDisk(x-u,z-d,vx,vz,inv,r))return false;
    }
  }
  return true;
}

// Look for a nearby walkable point when the user taps beside a plant or a wall.
export function floorTarget(target,staff=false,extra=0){
  if(open(target.x,target.z,extra,staff))return target;
  for(let r=.09;r<.96+extra;r+=.09)for(let j=0;j<20;j++){
    const x=target.x+r*Math.cos(j*Math.PI/10),z=target.z+r*Math.sin(j*Math.PI/10);
    if(open(x,z,extra+.025,staff))return {x,z};
  }
  return null;
}
// A* expands cells towards the destination. Retain continuous wall and
// disc tests, including when shortcutting the grid path.
const neighbours=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
function enqueue(heap,item){
  let i=heap.length;
  while(i){
    const parent=(i-1)>>1;
    if(heap[parent].rank<=item.rank)break;
    heap[i]=heap[parent];i=parent;
  }
  heap[i]=item;
}
function dequeue(heap){
  const best=heap[0],last=heap.pop();
  if(heap.length){
    let i=0;
    while(2*i+1<heap.length){
      let j=2*i+1;
      if(j+1<heap.length&&heap[j+1].rank<heap[j].rank)j++;
      if(last.rank<=heap[j].rank)break;
      heap[i]=heap[j];i=j;
    }
    heap[i]=last;
  }
  return best;
}
export function pathTo(a,b,staff=false,avoid=[],extra=0){
  const clear=(p,q,pad=0)=>{
    if(avoid.length){
      const dx=q.x-p.x,dz=q.z-p.z,inv=1/(dx*dx+dz*dz||1);
      for(const t of avoid)if(clipsDisk(p.x-t.x,p.z-t.z,dx,dz,inv,t.r))return false;
    }
    return line(p,q,pad+extra,staff);
  };
  if(!b)return [];
  if(!open(b.x,b.z,extra,staff))return [];
  if(clear(a,b))return [b];
  const s=.28,queue=[{x:a.x,z:a.z,i:0,j:0,key:0,g:0,rank:0,prev:null}],cost=new Map([[0,0]]);
  // Local detours are retried as pedestrians move. Bound only these
  // temporary searches so a blocked aisle can't monopolize a frame.
  let budget=avoid.length?(extra?4300:360):Infinity;
  while(queue.length&&budget-- > 0){
    const p=dequeue(queue);
    if(p.g>cost.get(p.key))continue;
    if(clear(p,b)){
      const path=[b];for(let m=p;m;m=m.prev)path.push(m);
      const out=[];let t=path.length-1;
      while(t>0){
        let h=0;while(h<t-1&&!clear(path[t],path[h],.075))h++;
        if(h===t-1){
          h=0;while(h<t-1&&!clear(path[t],path[h]))h++;
        }
        out.push(path[h]);t=h;
      }
      return out;
    }
    for(const [di,dj] of neighbours){
      const i=p.i+di,j=p.j+dj,key=i*256+j;
      const g=p.g+(di&&dj?Math.SQRT2:1)*s;
      if((cost.get(key)??Infinity)<=g+1e-8)continue;
      const x=a.x+i*s,z=a.z+j*s;
      if(!clear(p,{x,z}))continue;
      cost.set(key,g);
      enqueue(queue,{i,j,key,x,z,prev:p,g,rank:g+Math.hypot(b.x-x,b.z-z)});
    }
  }
  return [];
}
