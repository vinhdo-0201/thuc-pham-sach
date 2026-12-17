// Shop coordinates in metres. Front faces local +Z.
export const booths=[
 ['veg','Rau củ','Rau củ',-3.92,1.66,.34,'#287450','carrot'],
 ['fruit','Trái cây','Trái cây',3.92,1.66,-.34,'#c34b35','cherry'],
 ['pay','Thanh toán','',0,-4.92,0,'#19584b','basket'],
 ['meat','Thịt tươi','Thịt tươi',-5.75,-4.1,.32,'#943e35','beef'],
 ['fish','Hải sản','Hải sản tươi',5.75,-4.1,-.32,'#2e6881','fish'],
 ['grain','Trứng & gạo','Trứng & ngũ cốc',-5.36,9.28,Math.PI-.54,'#9e5e24','wheat'],
 ['bean','Đậu hũ','Đậu & chế phẩm',-1.94,12.65,Math.PI,'#567345','leaf'],
 ['tin','Đồ hộp','Thịt hộp & chế biến',2.18,12.65,Math.PI,'#365d79','box'],
 ['meal','Món chín','Món chín',5.72,9.28,Math.PI+.6,'#a34826','drumstick']
].map(([id,name,category,x,z,angle,color,icon])=>{
  const w=id==='pay'?4.5:['tin','bean'].includes(id)?3.75:4.46;
  const co=Math.cos(angle),si=Math.sin(angle);
  const spot=(u,d)=>({x:x+co*u+si*d,z:z+co*d-si*u});
  return {id,name,category,x,z,angle,color,icon,w,co,si,spot,front:spot(0,2.07),anchor:spot(0,1.16)};
});
export const bounds={left:-9.25,right:9.25,top:-6.86,bottom:13.75};
export const plants=[[-8.8,-5.65],[8.8,-5.65],[-3.22,-6.91],[3.22,-6.91],[-6.96,2.4],[6.96,2.4],[-8.55,9.8],[8.55,9.8],[-4.38,12.8],[4.38,12.8]];
export const visitors=[[-3.415,4.295,2.91],[3.25,4.315,-2.91],[2.07,-1.9,-2.33],[-5.97,6.65,-.36]];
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
const stalls=booths.filter(b=>b!==checkout).map(b=>solid(b,-1.13,1.025));
const publicSpace=[...stalls,solid(checkout,-1.61,1.025)];
const staffSpace=[...stalls,solid(checkout,-.02,1.025),solid(checkout,-1.61,-1.146)];
const obstacles=staff=>staff?staffSpace:publicSpace;

// Round the corners of oriented stalls by the radius of the walker's body.
// The path planner and the manual controller share the same free space.
const radius=.345;
const circles=[...plants.map(([x,z])=>({x,z,r:.78})),...visitors.map(([x,z])=>({x,z,r:.656}))];
const limit=(n,l,h)=>Math.max(l,Math.min(h,n));
export function open(x,z,extra=0,staff=false){
  if(x<bounds.left+extra||x>bounds.right-extra||z<bounds.top+extra||z>bounds.bottom-extra)return false;
  for(const b of obstacles(staff)){
    const a=x-b.x,c=z-b.z;
    if(Math.abs(a)>3.6+extra||Math.abs(c)>3.6+extra)continue;
    const u=a*b.co-c*b.si,d=a*b.si+c*b.co;
    const dx=Math.max(0,Math.abs(u)-b.w/2), dz=d-limit(d,-b.depth,b.depth);
    if(dx*dx+dz*dz<(radius+extra)**2)return false;
  }
  for(const t of circles)if((x-t.x)**2+(z-t.z)**2<(t.r+extra)**2)return false;
  return true;
}

// Use small steps, pushing only along the contact normal so tangential motion survives.
export function slide(pos,dx,dz,staff=false){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.042));
  for(let i=0;i<steps;i++){
    let x=pos.x+dx/steps,z=pos.z+dz/steps;
    for(let pass=0;pass<3;pass++){
      x=limit(x,bounds.left,bounds.right);
      z=limit(z,bounds.top,bounds.bottom);
      let contact=false;
      for(const b of obstacles(staff)){
        const rx=x-b.x,rz=z-b.z;
        if(Math.abs(rx)>3.6||Math.abs(rz)>3.6)continue;
        const u=rx*b.co-rz*b.si,d=rx*b.si+rz*b.co;
        const a=u-limit(u,-b.w/2,b.w/2), c=d-limit(d,-b.depth,b.depth);
        const dist=a*a+c*c;
        if(dist>=radius*radius||!dist)continue;
        const push=(radius+.00001)/Math.sqrt(dist)-1;
        x+=(a*b.co+c*b.si)*push;
        z+=(c*b.co-a*b.si)*push;
        contact=true;
      }
      for(const t of circles){
        const a=x-t.x,c=z-t.z,dist=a*a+c*c;
        if(dist>=t.r*t.r||!dist)continue;
        const push=(t.r+.00001)/Math.sqrt(dist)-1;
        x+=a*push;z+=c*push;contact=true;
      }
      if(!contact)break;
    }
    if(open(x,z,0,staff)){pos.x=x;pos.z=z}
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
export function floorTarget(target,staff=false){
  if(open(target.x,target.z,0,staff))return target;
  for(let r=.09;r<.96;r+=.09)for(let j=0;j<20;j++){
    const x=target.x+r*Math.cos(j*Math.PI/10),z=target.z+r*Math.sin(j*Math.PI/10);
    if(open(x,z,.025,staff))return {x,z};
  }
  return null;
}
// Uniform grid search, then remove waypoints in a straight line of sight.
export function pathTo(a,b,staff=false){
  const clear=(p,q,pad=0)=>line(p,q,pad,staff);
  if(!b)return [];
  if(!open(b.x,b.z,0,staff))return [];
  if(clear(a,b))return [b];
  const s=.28,queue=[{x:a.x,z:a.z,i:0,j:0,prev:null}],seen=new Set([0]);
  for(let at=0;at<queue.length;at++){
    const p=queue[at];
    if(Math.hypot(b.x-p.x,b.z-p.z)<.55&&clear(p,b)){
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
    for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]){
      const i=p.i+di,j=p.j+dj,key=i*256+j;if(seen.has(key))continue;
      const x=a.x+i*s,z=a.z+j*s;
      if(!open(x,z,0,staff)||!clear(p,{x,z}))continue;
      seen.add(key);queue.push({i,j,x,z,prev:p});
    }
  }
  return [];
}
