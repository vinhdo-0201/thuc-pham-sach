import {articulate} from './people3.js?v=20261217-motion2';
import {PerspectiveCamera,Vector3} from './lib/three.core.min.js';
import {buildMarket} from './market3.js?v=20261217-motion2';
import {renderer} from './render3.js?v=20261217-motion2';
import {booths,floorTarget,local,checkout,register} from './plan3.js?v=20261217-motion2';
import {angleDelta,createWalker,ease} from './motion3.js?v=20261217-motion2';
import {ico} from './kit.js?v=20261212-2';

const pi=Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const controls={
 camera:['Đổi góc nhìn (C)','<path d="M9 5 7 8H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3l-2-3Z"/><circle cx="12" cy="14" r="3.5"/>'],
 map:['Bản đồ quầy hàng (M)','<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>'],
 night:['Chuyển ngày và đêm','<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>'],
 quality:['Chất lượng hình ảnh','<path d="M3 6h4m4 0h10M3 18h10m4 0h4M3 12h11m4 0h3"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>'],
 reset:['Về lối vào (R)','<path d="M3 4v6h6M3.3 10A9 9 0 1 1 5 18"/>'],
 expand:['Toàn màn hình (F)','<path d="M15 4h5v5M4 15v5h5M20 4l-6 6M4 20l6-6"/>'],
 help:['Hướng dẫn','<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4.1 2.6A2.7 2.7 0 0 0 12 14m0 3h.01"/>']
};
const svg=x=>`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${x}</svg>`;
const icon=key=>svg(controls[key][1]);
const mouse=svg('<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>');
export function tourView(standalone){
  return `<section id="tour" aria-label="Cửa hàng 3D">
  <div class="tour-title">
    <div class="tour-heading"><${standalone?'h1':'h2'}>Dạo chợ <em>3D</em></${standalone?'h1':'h2'}>
      <p>Mua thử không cần đăng nhập. Không phát sinh đơn thật.</p>
    </div>
    <div class="tour-links">
      ${standalone?'<a href="/thuc-pham-sach/">'+ico('store',17)+' Cửa hàng chính</a>':'<a href="/thuc-pham-sach/cho-3d/">Mở riêng '+ico('upRight',17)+'</a>'}
      <button data-tour="map">${icon('map')}Đến quầy${svg('<path d="m6 9 6 6 6-6"/>')}</button>
    </div>
  </div>
  <div id="viewport">
    <div class="cv-sky"></div>
    <canvas id="market-canvas" aria-label="Dùng WASD để đi, giữ Shift để chạy. Kéo để xoay, nhấn E hoặc chạm quầy hàng." tabindex="0"></canvas>
    <div class="tour-wait"><img src="/thuc-pham-sach/mark.svg" width="52" height="52" alt="">Đang mở cửa hàng 3D…</div>
    <div class="tour-tools">${Object.entries(controls).map(([k,[s]])=>`<button data-tour="${k}" aria-label="${s}" title="${s}">${icon(k)}</button>`).join('')}</div>
    <div class="role-switch" role="group" aria-label="Đổi vai">
      <button data-role="buyer" aria-pressed="true">${ico('user',18)}Người mua</button>
      <button data-role="seller" aria-pressed="false">${ico('store',18)}Người bán</button>
    </div>
    <button id="station" data-tour="station" hidden>${ico('store',18)}<span>Vào quầy</span></button>
    <button id="interact" data-tour="use" hidden><kbd>E</kbd><span></span></button>
    <span class="tour-status" role="status" hidden></span>
    <div id="joystick" aria-label="Cần điều khiển di chuyển"><span></span></div>
    <div class="tour-actions">
      <button data-demo="orders" id="tour-orders" title="Đơn thử">${ico('receipt',20)}<span>Đơn thử</span><b hidden></b></button>
      <button data-demo="cart" id="tour-bag">${ico('basket',20)}<span>Giỏ thử</span><b>0</b></button>
      <button data-tour="map" id="tour-stock" hidden>${ico('box',20)}<span>Nhập hàng</span></button>
    </div>
  </div>
  <div class="tour-tips">
    <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Di chuyển</span>
    <span><kbd>Shift</kbd> Chạy</span>
    <span>${mouse} Kéo để xoay</span>
    <span><kbd>E</kbd> Tương tác</span>
    <span class="touch-tip">Đẩy cần để đi, đẩy hết để chạy. Vuốt để xoay.</span>
    <button data-tour="help">${icon('help')}Hướng dẫn</button>
  </div>
  <dialog id="tour-dialog" aria-labelledby="tour-dialog-title"></dialog>
  </section>`;
}

export function createTour({products,close,interact,cartCount,popup,role}){
  const area=document.querySelector('#tour'),surface=area.querySelector('#viewport');
  const cn=area.querySelector('canvas'),hint=area.querySelector('#interact'),notice=area.querySelector('.tour-status');
  const station=area.querySelector('#station');
  let ren,scene,serviceView=0,reach=0;
  const staff=()=>role()==='seller';
  const serving=()=>walker.atRegister&&!goal;
  function stationState(){
    const on=serving(),walking=goal?.id==='pay';
    station.hidden=!staff()||!scene;
    station.setAttribute('aria-pressed',String(on));
    station.lastChild.textContent=on?'Rời quầy':walking?'Dừng lại':'Vào quầy';
    surface.classList.toggle('at-register',on);
  }
  const camera=new PerspectiveCamera(49,1,.095,90),ray=new Vector3(),focus=new Vector3();
  const walker=createWalker(),player=walker.p,keys=new Set(),taps=new Map();
  const look={yaw:0,tilt:.257,zoom:4.81,x:player.x,z:player.z};
  let yaw=0,tilt=.257,zoom=4.81,first=false,night=false,dirty=true,running=true;
  let inspectUntil=0,focusStall=null;
  let old=0,time=0,nextDraw=0,hires=false,settle=0;
  let drag=null,goal=null,near=null,timer,request=0;
  let stickX=0,stickY=0,joyId=null,onScreen=true,boost=false;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visibility=new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;
    if(!onScreen)stop();else dirty=true;
  });
  visibility.observe(surface);
  const qualityOptions=[
    ['auto','Cân bằng','Tự điều chỉnh độ nét khi di chuyển theo tốc độ máy.'],
    ['ultra','Tối đa (Ultra)','Độ phân giải cao, vân bề mặt và bóng mềm chi tiết.'],
    ['low','Mượt','Giảm độ phân giải và tắt bóng động để đi lại nhẹ hơn.']
  ];
  let quality='auto',scale=1,perfCount=0,perfTotal=0;
  try{
    const saved=localStorage.getItem('ktp-graphics-v1');
    if(qualityOptions.some(([value])=>value===saved))quality=saved;
  }catch{}
  const joy=area.querySelector('#joystick');
  const events=new AbortController(),listen=(target,type,handler,opts={})=>target.addEventListener(type,handler,{...opts,signal:events.signal});
  function message(s,ms=2050){
    clearTimeout(timer);notice.textContent=s;notice.hidden=false;
    if(ms)timer=setTimeout(()=>notice.hidden=true,ms);
  }
  function reset(welcome=false){
    if(scene)scene.seller.life=scene.player.life=null;
    stop();inspectUntil=0;focusStall=null;walker.reset();serviceView=0;reach=0;stationState();tilt=.257;zoom=4.81;yaw=0;goal=null;near=null;
    Object.assign(look,{x:player.x,z:player.z,yaw,tilt,zoom});
    first=false;hint.hidden=true;dirty=true;settle=0;
    area.querySelector('[data-tour=camera]').setAttribute('aria-pressed','false');
    if(!welcome)message('Đã về lối vào');
  }
  function map(){
    popup('map','Chọn quầy hàng',`<div class="tour-list">${booths.map(b=>`<button data-visit="${b.id}" style="--hue:${b.color}"><span></span>${b.name}${icon('map')}</button>`).join('')}</div>`);
  }
  function help(){
    popup('help','Cách đi chợ',`<div class="tour-help">
      <p><b>Người mua</b>Chạm vào quầy để chọn món. Mở giỏ thử, kiểm tra số lượng rồi đặt đơn. Không cần tài khoản hay tiền thật.</p>
      <p><b>Người bán</b>Chạm quầy thanh toán hoặc chọn Vào quầy để đứng sau máy tính tiền. Chọn Xử lý đơn hoặc nhấn E để xác nhận, hoàn tất hay hủy đơn thử. Chọn Rời quầy để đi ra. Các quầy hàng cho phép nhập thêm hàng.</p>
      <p><b>Di chuyển</b>Dùng WASD hoặc phím mũi tên, giữ Shift để chạy. Chạm sàn để tự đi hoặc đẩy cần điều khiển. Di chuyển thủ công để đổi đường đi.</p>
      <p><b>Góc nhìn</b>Kéo để xoay hoặc giữ J và L. Giữ Shift và lăn chuột để thu phóng. Nhấn C đổi góc nhìn, E mở quầy.</p>
      <p><b>Phím tắt</b>M mở bản đồ, R về lối vào, F phóng to, Esc dừng tự đi hoặc đóng cửa sổ.</p>
      <button class="shop-primary" data-demo="close">Tiếp tục đi chợ</button></div>`);
  }
  function expanded(on){
    document.body.classList.toggle('tour-expanded',on);
    const btn=area.querySelector('[data-tour=expand]');
    btn.setAttribute('aria-pressed',String(on));
    btn.innerHTML=on?svg('<path d="M20 9h-5V4M4 15h5v5M15 9l6-6M9 15l-6 6"/>'):icon('expand');
    dirty=true;
  }
  function toggle(action){
    if(document.querySelector('dialog[open]'))return;
    if(action==='help')return help();
    if(action==='quality'){
      return popup('quality','Chất lượng hình ảnh',`<div class="quality-list">${qualityOptions.map(([value,title,summary])=>`<button data-quality="${value}" aria-pressed="${quality===value}"><b>${title}</b><span>${summary}</span></button>`).join('')}</div>`);
    }
    if(action==='map')return map();
    if(action==='reset')return reset();
    if(action==='expand')return expanded(!document.body.classList.contains('tour-expanded'));
    if(action==='night'){
      night=!night;surface.classList.toggle('by-night',night);
      const btn=area.querySelector('[data-tour=night]');
      btn.innerHTML=night?svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'):icon('night');
      btn.setAttribute('aria-pressed',String(night));dirty=true;
    }
    if(action==='station'&&staff()){
      if(serving())return leave();
      if(goal?.id==='pay')return stop();
      return visit(checkout);
    }
    if(action==='camera'){
      if(serving()){
        look.yaw=yaw=first?0:pi;
        serviceView=first?1:0;
      }
      first=!first;look.tilt=first?.155:.257;dirty=true;
      area.querySelector('[data-tour=camera]').setAttribute('aria-pressed',String(first));
      message(first?'Góc nhìn thứ nhất':'Góc nhìn thứ ba');
    }
    if(action==='use'){
      if(serving())return interact(checkout);
      if(near)return visit(near);
      message('Đến gần quầy hoặc chạm trực tiếp vào quầy hàng.');
    }
  }
  function leave(){
    if(!walker.go(checkout.front))return message('Hãy chọn lối đi khác.');
    goal=null;look.yaw=0;look.tilt=.257;
    stationState();dirty=true;
    message('Đang rời quầy…',1550);
  }
  function visit(b){
    if(!b)return;
    if(!scene)return interact(b);
    if(!document.body.classList.contains('tour-expanded')){
      const rect=surface.getBoundingClientRect();
      if(rect.top<0||rect.bottom>innerHeight)surface.scrollIntoView({block:'center'});
    }
    const shift=staff()&&b.id==='pay';
    if(shift&&serving())return interact(checkout);
    if(!walker.visit(b)){message('Hãy chọn lối đi khác.');return}
    goal=b;hint.hidden=true;stationState();
    if(shift&&first){
      first=false;
      area.querySelector('[data-tour=camera]').setAttribute('aria-pressed','false');
    }
    look.yaw=b.angle;look.tilt=first?.145:.257;
    if(shift)message('Đang vào quầy thanh toán…',0);
    else if(dist(player,b.front)>1)message('Đang đến quầy '+b.name.toLowerCase()+'…',0);
    dirty=true;
  }
  function releaseStick(){
    stickX=0;stickY=0;joyId=null;boost=false;joy.firstChild.style.transform='';
    joy.classList.remove('running');
  }
  function stop(){
    keys.clear();taps.clear();releaseStick();drag=null;
    walker.halt();goal=null;notice.hidden=true;
    look.x=player.x;look.z=player.z;dirty=true;stationState();
  }
  function walk(dt){
    const held=k=>keys.has(k)||(taps.get(k)||0)>time;
    const down=(key,alt)=>Number(held(key)||held(alt));
    const x=down('d','arrowright')-down('a','arrowleft')+stickX;
    const z=down('s','arrowdown')-down('w','arrowup')+stickY;
    const rotate=down('j')-down('l');
    if(Math.hypot(x,z)>.085&&goal){
      goal=null;notice.hidden=true;look.yaw=yaw;stationState();
    }
    look.yaw+=rotate*dt*2.7;
    const turning=angleDelta(yaw,look.yaw);
    const limit=dt*(drag?16:4.8);
    yaw+=clamp(turning*ease(drag?35:11,dt),-limit,limit);
    tilt+=(look.tilt-tilt)*ease(26,dt);
    zoom+=(look.zoom-zoom)*ease(14,dt);
    const moving=walker.active||x||z;
    const wasServing=serving();
    walker.step(dt,x,z,yaw,boost||keys.has('shift'));
    if(wasServing!==serving()){stationState();notice.hidden=true}
    // Follow the last metres into the aisle, staying below the canopy.
    const inBay=staff()&&!first&&player.z<checkout.z+.2&&Math.abs(player.x)<2.78;
    const into=staff()&&!first&&(goal?.id==='pay'||inBay)?clamp(1-dist(player,register)/3.35,0,1):0;
    serviceView+=(into-serviceView)*(reduced?1:ease(6.5,dt));
    if(Math.abs(into-serviceView)>.001)dirty=true;
    for(const [key,end] of taps)if(time>=end)taps.delete(key);
    const damp=first||reduced?1:ease(18,dt);
    look.x+=(player.x-look.x)*damp;
    look.z+=(player.z-look.z)*damp;
    if(moving||rotate||Math.abs(turning)>.0005||Math.abs(look.tilt-tilt)>.0005||
        Math.abs(look.zoom-zoom)>.001||dist(look,player)>.001){
      dirty=true;settle=time+.13;
    }
    if(!walker.walkingTo&&goal){
      const shift=goal.id==='pay'&&staff();
      const target=goal.angle+(shift?0:pi);
      if(walker.face(target,dt)&&Math.abs(turning)<.045){
        const b=goal;goal=null;near=b;
        player.face=target;walker.halt();notice.hidden=true;
        stationState();
        if(shift)message('Đang trực quầy · Chọn Xử lý đơn',2700);
        else{
          inspectUntil=time+1.45;focusStall=b;
          interact(b);
        }
        dirty=true;
      }
    }
  }
  function showRoute(){
    const {target,trail}=scene;
    const finish=walker.walkingTo;
    target.visible=!!finish&&walker.remaining>.28;
    if(target.visible){
      target.position.set(finish.x,.031,finish.z);
      target.scale.setScalar(reduced?1:1+.072*Math.sin(7*time));
    }
    let from=player,at=0,offset=.52;
    for(const q of walker.waypoints){
      if(at===trail.length)break;
      const d=dist(from,q);
      while(offset<d&&at<trail.length){
        const t=offset/d;
        const dot=trail[at++];
        dot.position.set(from.x+(q.x-from.x)*t,.029,from.z+(q.z-from.z)*t);
        dot.visible=dist(dot.position,finish)>.35;
        offset+=.39;
      }
      offset-=d;from=q;
    }
    while(at<trail.length)trail[at++].visible=false;
  }
  function pose(atCounter=false){
    const {shadow,people,stands,panes}=scene;
    const t=time;
    const a=role()==='seller'?scene.seller:scene.player;
    scene.player.body.visible=false;scene.seller.body.visible=false;
    a.body.position.set(player.x,0,player.z);a.body.rotation.y=player.face;
    a.body.visible=!first&&!atCounter;shadow.visible=a.body.visible;
    shadow.position.set(player.x,.024,player.z);
    const inspect=time<inspectUntil&&!goal&&!walker.active;
    let target=inspect?focusStall?.anchor:(goal||near)?.anchor;
    if(!target&&!walker.active){
      const neighbour=people.find(n=>n.body.visible&&dist(n.body.position,player)<2.3);
      if(neighbour)target=neighbour.body.position;
    }
    articulate(a,t,player.phase,player.anim,0,player.run,player.lean,reach,player.brake,
      {target:target||camera.position,turn:player.turn,inspect});
    const n=cartCount();
    scene.player.contents.forEach((o,i)=>o.visible=i<n);
    showRoute();
    for(let i=0;i<people.length;i++){
      const npc=people[i];
      articulate(npc,t,0,0,(i+1)*1.39,0,0,npc.employee,0,{target:player});
    }
    const narrow=surface.clientWidth/surface.clientHeight<1.1;
    const framing=first?0:serviceView;
    const r=first?0:zoom*(narrow?1.09:1)*(1-framing)+(narrow?1.88:2.04)*framing;
    const pitch=first?tilt:(tilt+(narrow?.045:0))*(1-framing)+.124*framing;
    camera.position.set(look.x+Math.sin(yaw)*r,first?1.61:1.635-.347*framing+Math.tan(pitch)*r,look.z+Math.cos(yaw)*r);
    camera.rotation.set(-pitch,yaw,0,'YXZ');
    // In conversation, frame the cashier beside the dialog.
    if(atCounter){
      camera.position.set(-.32,1.597,-3.57);
      camera.rotation.set(-.106,-.247,0,'YXZ');
      camera.setViewOffset(surface.clientWidth,surface.clientHeight,-surface.clientWidth*.319,0,surface.clientWidth,surface.clientHeight);
    }else if(serving()&&surface.clientWidth>960&&area.querySelector('.panel-orders[open]')){
      camera.setViewOffset(surface.clientWidth,surface.clientHeight,226,0,surface.clientWidth,surface.clientHeight);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    camera.updateMatrixWorld();
    const eye=camera.position;
    panes.forEach((m,i)=>m.visible=([eye.z>-7.6,eye.x>-9.8,eye.z<14.5,eye.x<9.8])[i]);
    // Remove ceiling fixtures when the orbit camera would look through them.
    scene.roof.visible=eye.y<5.54;
    for(const m of scene.strings)m.visible=eye.y<5.1&&Math.abs(eye.z-m.position.z)>1.16;
    for(const m of scene.pendants)m.visible=eye.y<5.1&&dist(eye,m.position)>1.49;
    for(const m of scene.pots)m.visible=first||dist(eye,m.position)>1.41;
    for(const b of stands){
      b.node.visible=true;
      if(first||atCounter)continue;
      if(b.id==='pay'&&staff()&&player.z<checkout.z+.22&&Math.abs(player.x)<3.6&&Math.cos(yaw)>.68)continue;
      for(let i=.45;i<r+.25;i+=.265){
        const [u,d]=local(b,player.x+Math.sin(yaw)*i,player.z+Math.cos(yaw)*i);
        if(Math.abs(u)<b.w/2+.235&&Math.abs(d)<1.36){b.node.visible=false;break}
      }
    }
    for(const npc of people){
      const p=npc.body.position;
      const dx=p.x-player.x,dz=p.z-player.z;
      const proj=dx*Math.sin(yaw)+dz*Math.cos(yaw);
      npc.body.visible=!(npc===scene.cashier&&staff())&&!(proj>.51&&proj<r+.49&&Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<.87);
    }
    for(const actor of [...people,scene.player,scene.seller]){
      for(const leg of actor.legs)leg.shade.visible=actor.body.visible;
    }
    scene.world.updateMatrixWorld(true);
  }
  function updateHint(){
    let best=1.72;near=null;
    if(serving()){near=checkout;hint.hidden=true;return}
    for(const b of scene.stands){
      if(!b.node.visible)continue;
      const [u,d]=local(b,player.x,player.z);
      if(d<.51||Math.abs(u)>b.w/2+1.07)continue;
      const distance=Math.hypot(Math.max(0,Math.abs(u)-b.w/2),d-.99);
      if(distance<best){near=b;best=distance}
    }
    if(!near||goal||walker.walkingTo||document.querySelector('dialog[open]')){hint.hidden=true;return}
    const uv=focus.set(near.anchor.x,first?1.43:1.505,near.anchor.z).project(camera);
    if(uv.z>1||uv.z<0||Math.abs(uv.x)>1.13||Math.abs(uv.y)>1.07){hint.hidden=true;return}
    const selling=staff();
    if(selling&&near.id==='pay'&&window.matchMedia('(pointer:coarse)').matches){hint.hidden=true;return}
    const text=near.id==='pay'?(selling?'Vào quầy':'Thanh toán'):(selling?'Nhập hàng · ':'Xem quầy ')+near.name;
    if(hint.lastChild.textContent!==text)hint.lastChild.textContent=text;
    hint.hidden=false;
    const w=surface.clientWidth,h=surface.clientHeight;
    const half=hint.offsetWidth/2;
    let x=(1+uv.x)*.5*w,y=(1-uv.y)*.5*h;
    if(!first && Math.abs(x-w/2)<half+h*.126){
      if(w>640)x=w/2+(x<w/2?-1:1)*(half+h*.115);
      else {x=w/2;y=h*.31}
    }
    hint.style.left=clamp(x,half+12,w-half-12)+'px';hint.style.top=clamp(y,w<720?125:82,h-85)+'px';
  }
  function pick(cx,cy){
    const rect=cn.getBoundingClientRect();
    ray.set((cx-rect.left)/rect.width*2-1,1-(cy-rect.top)/rect.height*2,.6).unproject(camera).sub(camera.position).normalize();
    const p=camera.position;
    let best=Infinity,hit;
    for(const b of scene.stands){
      if(!b.node.visible)continue;
      const [u,d]=local(b,p.x,p.z),vx=ray.x*b.co-ray.z*b.si,vz=ray.x*b.si+ray.z*b.co;
      let tmin=0,tmax=1e4;
      for(const [k,v,h] of [[u,vx,b.w/2+.145],[d,vz,1.285],[p.y-1.71,ray.y,1.71]]){
        const e=(-h-k)/(v||1e-9),f=(h-k)/(v||1e-9);
        tmin=Math.max(tmin,Math.min(e,f));tmax=Math.min(tmax,Math.max(e,f));
      }
      if(tmin<=tmax&&tmin<best){hit=b;best=tmin}
    }
    if(hit)return visit(hit);
    if(ray.y<-.04){
      const target={x:p.x-ray.x*p.y/ray.y,z:p.z-ray.z*p.y/ray.y};
      if(walker.go(floorTarget(target,staff()))){goal=null;stationState();notice.hidden=true;dirty=true;return}
    }
    message('Chạm vào quầy hoặc khoảng trống trên sàn.');
  }
  function resize(high){
    const w=surface.clientWidth,h=surface.clientHeight;if(!w||!h)return;
    const aspect=w/h;
    camera.aspect=aspect;
    camera.fov=first?Math.min(83,Math.max(63,76/aspect)):aspect<1.1?68:aspect<1.52?57:49;
    camera.updateProjectionMatrix();
    const sharp=quality==='ultra',lite=quality==='low';
    const density=window.devicePixelRatio||1;
    const pixelBudget=ren.gpu?(sharp?8294400:lite?1048576:3200000):
      high?(sharp?3550000:lite?960000:2350000):(sharp?975000:lite?280000:525000);
    const ratio=ren.gpu?(sharp?Math.max(2.35,density):lite?1:Math.max(1.5,density)):
      high?(sharp?2.35:lite?1.2:1.9):(sharp?1.32:1);
    const dpr=Math.min(ratio,2.75,Math.sqrt(pixelBudget/(w*h)))*(quality==='auto'&&!high?scale:1);
    const nw=Math.round(w*dpr),nh=Math.round(h*dpr);
    if(cn.width!==nw||cn.height!==nh){cn.width=nw;cn.height=nh}
    hires=high;
  }
  function loop(stamp){
    if(!running)return;
    request=requestAnimationFrame(loop);
    const dialog=document.querySelector('dialog[open]');
    const atCounter=!!dialog?.classList.contains('panel-cash')&&surface.clientWidth>960;
    const desk=serving()&&dialog?.classList.contains('panel-orders');
    if(!onScreen||document.hidden||!scene||dialog){
      if(keys.size||joyId!==null||drag||taps.size)stop();
      if(!onScreen||document.hidden||!scene||(!atCounter&&!desk&&time>=inspectUntil+.47)){old=stamp;return}
    }
    const dt=clamp((stamp-(old||stamp-16))/1000,.001,.16);
    old=stamp;time+=dt;
    if(!dialog)walk(dt);
    const working=Number(serving());
    reach+=(working-reach)*ease(9.5,dt);
    if(Math.abs(reach-working)<.002)reach=working;
    const active=!!(drag||goal||walker.active||time<settle||time<inspectUntil+.42||reach!==working);
    const high=!active;
    if(!dirty&&stamp<nextDraw&&high===hires)return;

    resize(high);
    pose(atCounter);
    updateHint();
    ren.draw(camera,scene.draws,night,quality,!hires);
    // Keep the full still-frame resolution and tune only the moving viewport.
    if(quality==='auto'&&active&&dt>0){
      perfTotal+=dt;perfCount++;
      if(perfCount>=25||perfTotal>.45&&perfCount>=4){
        const rate=perfCount/perfTotal;
        if(rate<19)scale=Math.max(.64,scale-.2);
        else if(rate<(ren.gpu?42:26))scale=Math.max(.64,scale-.1);
        else if(rate>(ren.gpu?55:38))scale=Math.min(1,scale+.075);
        perfCount=0;perfTotal=0;
      }
    }
    nextDraw=stamp+(active?0:ren.gpu?40:620);
    dirty=false;
  }
  listen(area,'click',e=>{
    const el=e.target.closest('[data-tour],[data-visit],[data-quality]');
    if(!el)return;
    if(el.dataset.quality){
      const option=qualityOptions.find(([value])=>value===el.dataset.quality);
      if(!option)return;
      quality=option[0];scale=1;perfCount=0;perfTotal=0;
      try{localStorage.setItem('ktp-graphics-v1',quality)}catch{}
      close();dirty=true;message('Hình ảnh · '+option[1]);return;
    }
    if(el.dataset.visit){close();visit(booths.find(b=>b.id===el.dataset.visit));}
    else toggle(el.dataset.tour);
  });
  listen(window,'keydown',e=>{
    if(!onScreen||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select'))return;
    const key=e.key.toLowerCase();
    if(key==='shift')keys.add(key);
    else if(['w','a','s','d','arrowup','arrowleft','arrowright','arrowdown','j','l'].includes(key)){
      e.preventDefault();if(!e.repeat)taps.set(key,time+.079);keys.add(key);
    }else if(!e.repeat){
      if(key==='escape'){if(!walker.walkingTo)expanded(false);stop()}
      else if(['e','m','c','r','f','?'].includes(key))toggle(({e:'use',m:'map',c:'camera',r:'reset',f:'expand','?':'help'})[key]);
    }
  });
  listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()));listen(window,'blur',stop);
  listen(document,'visibilitychange',()=>{old=0;if(document.hidden)stop()});
  listen(cn,'pointerdown',e=>{
    if(drag||e.button!==0)return;cn.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:look.yaw,tilt:look.tilt,moved:false};
  });
  listen(cn,'pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>4)drag.moved=true;
    if(!drag.moved)return;
    look.yaw=drag.angle-dx*(e.pointerType==='touch'?.009:.0068);
    look.tilt=clamp(drag.tilt+dy*(first?.0039:.0029),first?-.4:.066,first?.98:.89);
    dirty=true;
  });
  listen(cn,'pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved&&scene)pick(e.clientX,e.clientY);
    drag=null;dirty=true;
  });
  listen(cn,'lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null});
  listen(cn,'wheel',e=>{
    if(first||e.ctrlKey||(!e.shiftKey&&!document.body.classList.contains('tour-expanded')))return;
    e.preventDefault();look.zoom=clamp(look.zoom+(e.deltaY||e.deltaX)*.0036,2.72,7.7);dirty=true;
  },{passive:false});
  function joyMove(e){
    if(e.pointerId!==joyId)return;
    const r=joy.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
    const reach=Math.hypot(dx,dy),radius=r.width*.29;
    const amount=Math.max(radius,reach);
    stickX=dx/amount;stickY=dy/amount;
    boost=reach>r.width*(boost?.37:.455);
    joy.classList.toggle('running',boost);
    joy.firstChild.style.transform='translate('+stickX*radius+'px,'+stickY*radius+'px)';
  }
  listen(joy,'pointerdown',e=>{if(joyId!==null)return;joyId=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)});
  listen(joy,'pointermove',joyMove);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    listen(joy,event,e=>{if(e.pointerId===joyId)releaseStick()});
  listen(area.querySelector('#tour-dialog'),'close',()=>{dirty=true});
  listen(cn,'webglcontextlost',e=>{e.preventDefault();if(running)message('Đang khôi phục đồ họa…',0)});
  listen(cn,'webglcontextrestored',()=>{if(running){ren=renderer(cn);dirty=true;notice.hidden=true}});
  const observer=new ResizeObserver(()=>dirty=true);observer.observe(surface);
  function sync(){
    const prev={x:player.x,z:player.z};
    walker.setStaff(staff());
    if(dist(prev,player)>.1){
      goal=null;serviceView=0;reach=0;
      look.x=player.x;look.z=player.z;
      look.yaw=yaw=0;look.tilt=tilt=.257;
    }
    stationState();
    area.querySelector('#tour-bag b').textContent=cartCount();dirty=true;
  }
  function failure(){
    surface.querySelector('.tour-wait').innerHTML='<strong>Chưa mở được không gian 3D.</strong><button data-tour="map">Chọn quầy hàng</button>';
  }
  function launch(){
    if(!running)return;
    try{
      ren=renderer(cn);scene=buildMarket(products);sync();reset(true);
      time=1;resize(true);pose();updateHint();ren.draw(camera,scene.draws,night,quality,!hires);
      surface.querySelector('.tour-wait').hidden=true;
      request=requestAnimationFrame(loop);
    }catch(e){scene=null;console.error(e);failure()}
  }
  requestAnimationFrame(()=>requestAnimationFrame(launch));
  function updateProducts(list){
    products=list;
    if(scene)scene.updatePrices(list,pic=>ren.invalidate(pic));
    dirty=true;
  }
  return {sync,visit,updateProducts,stop,message,
    dispose(){document.body.classList.remove('tour-expanded');running=false;cancelAnimationFrame(request);events.abort();observer.disconnect();visibility.disconnect();clearTimeout(timer);ren?.dispose()}};
}
