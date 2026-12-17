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
export const plants=[[-8.8,-5.65],[8.8,-5.65],[-2.88,-5.68],[2.88,-5.68],[-6.96,2.4],[6.96,2.4],[-8.55,9.8],[8.55,9.8],[-4.38,12.8],[4.38,12.8]];
export const visitors=[[-4.04,3.87,2.62],[4.08,3.84,-2.44],[2.07,-1.9,-2.33],[-5.97,6.65,-.36]];
export function local(b,x,z){
  return [(x-b.x)*b.co-(z-b.z)*b.si,(x-b.x)*b.si+(z-b.z)*b.co];
}
export function open(x,z,margin=.38){
  if(x<bounds.left||x>bounds.right||z<bounds.top||z>bounds.bottom)return false;
  for (const b of booths){
    const [u,d]=local(b,x,z);
    if(Math.abs(u)<b.w/2+margin&&d> -1.18-margin&&d<1.01+margin)return false;
  }
  for(const [px,pz] of plants)if((x-px)**2+(z-pz)**2<.78)return false;
  for(const [px,pz] of visitors)if((x-px)**2+(z-pz)**2<.53)return false;
  return true;
}
export function line(a,b){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*10);
  for(let i=1;i<=n;i++)if(!open(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
  return true;
}
// Uniform grid search, then remove waypoints in a straight line of sight.
export function pathTo(a,b){
  if(!open(b.x,b.z))return [];
  if(line(a,b))return [b];
  const s=.32,queue=[{x:a.x,z:a.z,i:0,j:0,prev:null}],seen=new Set([0]);
  for(let at=0;at<queue.length;at++){
    const p=queue[at];
    if(Math.hypot(b.x-p.x,b.z-p.z)<.55&&line(p,b)){
      const path=[b];for(let m=p;m;m=m.prev)path.push(m);
      const out=[];let t=path.length-1;
      while(t>0){
        let h=0;while(h<t-1&&!line(path[t],path[h]))h++;
        out.push(path[h]);t=h;
      }
      return out;
    }
    for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]){
      const i=p.i+di,j=p.j+dj,key=i*256+j;if(seen.has(key))continue;
      const x=a.x+i*s,z=a.z+j*s;
      if(!open(x,z)||!line(p,{x,z}))continue;
      seen.add(key);queue.push({i,j,x,z,prev:p});
    }
  }
  return [];
}
