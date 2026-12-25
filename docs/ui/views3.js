import {Vector3} from './lib/three.core.min.js';
import {booths,frontZ,backZ,local} from './plan3.js?v=20261225-pho2';
import {television} from './media3.js?v=20261225-pho2';
import {ease} from './motion3.js?v=20261225-pho2';

const atBooth=(id,label,radius,tilt,offset)=>{
  const b=booths.find(s=>s.id===id);
  return {id,label,x:b.x,z:b.z,y:1.46,yaw:b.angle+offset,tilt,radius,span:1.15};
};
export const views=[
  {id:'street',label:'Toàn cảnh phố',x:0,y:2.86,z:16.8,yaw:-.32,tilt:.31,radius:14.7,span:.88},
  {id:'front',label:'Mặt tiền cửa hàng',x:0,y:2.77,z:15.66,yaw:0,tilt:.065,radius:10.9,span:.75},
  {id:'gate',label:'Bảo vệ và xe đẩy',x:5.79,y:1.08,z:16.85,yaw:-.34,tilt:.19,radius:5.15,span:.66},
  {id:'aisle',label:'Dãy xe mua sắm',x:11.84,y:1.30,z:2.61,yaw:.02,tilt:.128,radius:7.9,span:.6},
  atBooth('veg','Khu rau củ',4.83,.17,-.31),
  atBooth('fish','Tủ mát',4.72,.164,.37),
  atBooth('pay','Quầy thu ngân',4.22,.15,-.32),
  {id:'tv',label:'Xem TV',x:television.x,y:television.y,z:television.z,yaw:television.yaw,tilt:-.06,radius:3.76,span:.49},
  {id:'mu',label:'Theo dõi khách áo MU'}
];
export const times=['Ban ngày','Chiều vàng','Buổi tối'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createViews(){
  let target=null,az=0,tilt=0,zoom=1,last=0;
  const focus=new Vector3(),locked={az:0,tilt:0,zoom:1};
  function set(id){
    target=views.find(v=>v.id===id&&v.id!=='mu')||null;
    if(!target)return;
    focus.set(target.x,target.y,target.z);
    az=locked.az=target.yaw;tilt=locked.tilt=target.tilt;zoom=locked.zoom=1;
    last=0;
  }
  function frame(cam,t){
    const u=last?ease(19,clamp(t-last,0,.1)):1;last=t;
    az+=(locked.az-az)*u;tilt+=(locked.tilt-tilt)*u;zoom+=(locked.zoom-zoom)*u;
    const exterior=target.z>frontZ,tv=target.id==='tv';
    const portrait=Math.max(1,Math.min(1.84,1.22/cam.aspect));
    const r=clamp(target.radius*zoom*portrait,tv?2.7:exterior?target.id==='gate'?4.5:6.8:2.38,exterior?17.2:9.25);
    const p=cam.position;
    p.set(focus.x+Math.sin(az)*r,clamp(focus.y+Math.tan(tilt)*r,.85,exterior?11.4:5.39),
      focus.z+Math.cos(az)*r);
    if(exterior)p.z=clamp(p.z,18.4,30.1);
    else{p.x=clamp(p.x,-14.04,14.04);p.z=clamp(p.z,backZ+.6,frontZ-.5)}
    cam.lookAt(focus);
  }
  function cutaway(scene,cam){
    const eye=cam.position;
    scene.outside.front.node.visible=scene.outside.rear.node.visible=true;
    scene.roof.visible=true;
    const ray=eye.clone().sub(focus),length=ray.length();
    for(const b of scene.stands){
      b.node.visible=true;
      if(b.id===target.id||target.z>frontZ)continue;
      for(let t=.12;t<=length+.18;t+=.14){
        const k=t/length;
        if(focus.y+k*ray.y>3.46)continue;
        const [x,z]=local(b,focus.x+k*ray.x,focus.z+k*ray.z);
        if(Math.abs(x)<b.w/2+.17&&Math.abs(z)<1.22){b.node.visible=false;break}
      }
    }
    if(target.id==='tv'){
      for(const group of [...scene.strings,...scene.pendants])group.visible=false;
    }
  }
  return {get current(){return target},get drag(){return {...locked}},set,frame,cutaway,
    orbit(x,y){
      locked.az=target.yaw+clamp(x-target.yaw,-target.span,target.span);
      locked.tilt=clamp(y,target.id==='tv'?-.36:-.035,.56);
    },wheel(delta){locked.zoom=clamp(locked.zoom+delta*.00079,.56,1.6)}};
}
