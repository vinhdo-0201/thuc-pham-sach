import {kitFor} from './manutdKits3.js?v=20261226-aisle12';
import {Vector3} from './lib/three.core.min.js';
import {activity,registerState,scannedAmount,till} from './timing3.js?v=20261226-aisle12';
import {checkout,local,frontZ,backZ} from './plan3.js?v=20261226-aisle12';
import {ease,angleDelta} from './motion3.js?v=20261226-aisle12';
import {ico} from './kit.js?v=20261212-2';

const rates=[.5,1,2,3];
export function simulationTime(elapsed,rate){
  return elapsed*(rates.includes(rate)?rate:1);
}

export function watchView(){
  return `<label class="sim-speed" title="Tốc độ mô phỏng · TV và nhạc luôn phát bình thường">
      <span>Tốc độ</span>
      <select aria-label="Tốc độ mô phỏng" data-sim-speed>
        ${rates.map(r=>`<option value="${r}" ${r===1?'selected':''}>${r===.5?'0,5':r}×</option>`).join('')}
      </select>
    </label>
    <button class="follow-customer" data-tour="watch" title="Theo dõi khách (K)">${ico('eye',18)} Theo dõi khách</button>
    <div class="watch-controls" hidden>
      <div class="watch-summary"><small></small><b></b><span></span></div>
      <button data-tour="reverse" hidden title="Xem mặt trước hoặc mặt sau áo">Mặt trước</button>
      <button data-tour="next" aria-label="Khách tiếp theo" title="Khách tiếp theo">${ico('users',19)}</button>
      <button data-tour="return" aria-label="Trở về nhân vật" title="Trở về nhân vật (Esc)">${ico('close',19)}</button>
    </div>`;
}
export function subject(customers,after,fans=false){
  const visible=customers.filter(c=>c.visible&&(!fans||kitFor(c.id)));
  if(!visible.length)return null;
  if(after)return visible.find(c=>c.id>after.id)||visible[0];
  return ['browse','align','pay','shop','queue','enter'].map(s=>visible.find(c=>c.stage===s)).find(Boolean)||visible[0];
}
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value};
function describe(c,block){
  const [caption,title,sub]=block.children;
  const pay=c.stage==='pay'?registerState(c):null;
  const rack=['browse','align','shop'].includes(c.stage);
  const item=rack?c.item:pay&&pay.paid<0?c.items[pay.index]:null;
  const basket=c.items.map(p=>p.name).join(' · ');
  const k=kitFor(c.id);
  write(caption,(k?'MU · '+k.name+' '+k.number:'Khách '+(c.id+1))+'   /   '+(pay?'Thu ngân':rack?c.shelf.name:c.z>frontZ?'Cửa trước':'Siêu thị'));
  write(title,activity(c)+(item?' · '+item.name:''));
  const space=c.items.length?'Giỏ · '+c.items.length+' món':'Giỏ trống';
  const amount=pay?scannedAmount(c):c.items.reduce((n,p)=>n+p.price,0);
  const sale=pay&&pay.paid<till.tap?'Đã quét '+c.scanned+' / '+c.items.length:'Đã trả';
  const done=['depart','outside','exit'].includes(c.stage);
  write(sub,pay||done&&amount?sale+' · '+amount.toLocaleString('vi-VN')+' đ':space+(basket?'  /  '+basket:''));
}
export function createWatch(surface){
  const bar=surface.querySelector('.watch-controls'),summary=bar.firstElementChild;
  const speed=surface.querySelector('[data-sim-speed]');
  const pos=new Vector3(),center=new Vector3(),target=new Vector3(),cameraGoal=new Vector3();
  let chosen=null,last=-1,heading=0,rate=1,beforeWatch=1;
  function setRate(n){
    if(rates.includes(n))rate=n;
    speed.value=String(rate);
  }
  const flip=bar.querySelector('[data-tour=reverse]');
  let fans=false,front=false;
  function set(c,onlyFans=false){
    fans=!!c&&onlyFans;front=false;flip.hidden=!fans;flip.textContent='Mặt trước';
    if(c&&!chosen)beforeWatch=rate;
    if(!c&&chosen)setRate(beforeWatch);
    chosen=c;last=-1;
    bar.hidden=!c;surface.classList.toggle('watching',!!c);
  }
  function frame(cam,t){
    const c=chosen;
    const dt=t-last,cut=last<0||dt>.5;
    const shelf=c.stage==='browse'||c.stage==='align',pay=c.stage==='pay';
    const scale=Math.max(1,Math.min(1.7,1/Math.max(.42,cam.aspect)));
    const yaw=shelf?c.shelf.angle:c.face-Math.PI;
    heading=cut?yaw:heading+angleDelta(heading,yaw)*ease(shelf?10:3.6,dt);
    const si=Math.sin(heading),co=Math.cos(heading);
    const place=(v,x,y,z)=>v.set(c.x+x*co+z*si,y,c.z+z*co-x*si);
    if(fans){
      // Look along the shirt normal. A modest offset leaves the basket visible.
      const facing=c.face+(front?0:Math.PI)+(front?.19:-.19);
      const reach=(front?1.26:1.51)*scale;
      cameraGoal.set(c.x+Math.sin(facing)*reach,1.42,c.z+Math.cos(facing)*reach);
      target.set(c.x,1.17, c.z);
    }else if(pay){
      cameraGoal.set(-1.83*scale,2.044,checkout.z+1.229+.12*scale);
      target.set(0,1.164,checkout.z+.552);
    }else if(shelf){
      // A side view keeps the shelf, grasping hand and open basket separated.
      place(cameraGoal,-1.43*scale,1.76,.125*scale);
      place(target,-.032,1.231,-.337);
    }else{
      place(cameraGoal,-1.37*scale,2.16,2.522*scale);
      place(target,0,1.018,-.223);
    }
    const u=cut?1:ease(pay||shelf?8.4:5.3,dt);
    pos.lerp(cameraGoal,u);center.lerp(target,u);
    cam.position.copy(pos);cam.lookAt(center);last=t;
    describe(c,summary);
  }
  function cutaway(scene,player){
    const c=chosen,dx=pos.x-c.x,dz=pos.z-c.z,len=Math.hypot(dx,dz)||1;
    scene.outside.front.node.visible=(pos.z-frontZ)*(c.z-frontZ)>=0;
    scene.outside.rear.node.visible=(pos.z-backZ)*(c.z-backZ)>=0;
    for(const b of scene.stands){
      b.node.visible=true;
      if(!fans&&((c.stage==='browse'||c.stage==='align')&&b.id===c.shelf.id||b.id==='pay'&&c.stage==='pay'))continue;
      for(let s=.23;s<len+.05;s+=.168){
        const [x,z]=local(b,c.x+dx*s/len,c.z+dz*s/len);
        if(Math.abs(x)<b.w/2+.121&&Math.abs(z)<1.12){b.node.visible=false;break}
      }
    }
    const blocks=p=>{
      const x=p.x-c.x,z=p.z-c.z,d=(x*dx+z*dz)/len;
      return d>.23&&d<len+.4&&Math.abs(x*dz-z*dx)/len<.46;
    };
    for(const a of scene.people)if(blocks(a.body.position))a.body.visible=false;
    if(blocks(player))scene.player.body.visible=scene.seller.body.visible=scene.shadow.visible=false;
  }
  return {get fans(){return fans},reverse(){front=!front;flip.textContent=front?'Mặt sau':'Mặt trước';last=-1},
    get current(){return chosen},get rate(){return rate},setRate,set,frame,cutaway};
}
