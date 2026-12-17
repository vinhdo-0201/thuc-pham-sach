import {articulate} from './people3.js?v=20261217-3d';
import {PerspectiveCamera,Vector3} from './lib/three.core.min.js';
import {buildMarket} from './market3.js?v=20261217-3d';
import {renderer} from './render3.js?v=20261217-3d';
import {booths,pathTo,open,local} from './plan3.js?v=20261217-3d';

const pi=Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mixAngle=(x,y,a)=>x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*a;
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
export function tourView(){
  return `<section id="tour" aria-label="Cửa hàng 3D">
  <div class="tour-title"><h2>Dạo chợ <em>3D</em></h2>
    <button data-tour="map">${icon('map')}Đến quầy${svg('<path d="m6 9 6 6 6-6"/>')}</button>
  </div>
  <div id="viewport">
    <div class="cv-sky"></div>
    <canvas id="market-canvas" aria-label="Đi chợ với WASD, kéo để xoay, nhấn E hoặc chạm một quầy để mua hàng" tabindex="0"></canvas>
    <div class="tour-wait"><img src="/thuc-pham-sach/mark.svg" width="52" height="52" alt="">Đang mở cửa hàng 3D…</div>
    <div class="tour-tools">${Object.entries(controls).map(([k,[s]])=>`<button data-tour="${k}" aria-label="${s}" title="${s}">${icon(k)}</button>`).join('')}</div>
    <button id="interact" data-tour="use" hidden><kbd>E</kbd><span></span></button>
    <span class="tour-status" role="status" hidden></span>
    <div id="joystick" aria-label="Cần điều khiển di chuyển"><span></span></div>
    <button id="tour-bag" data-shop="cart" aria-label="Giỏ hàng 3D">${svg('<path d="M2 4h3l3 12h11l3-9H6M10 20h.1m8 0h.1"/>')}<b>0</b></button>
  </div>
  <div class="tour-tips">
    <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Di chuyển</span>
    <span>${mouse} Kéo để xoay</span>
    <span><kbd>E</kbd> Tương tác</span>
    <span class="touch-tip">Dùng cần để đi, vuốt để xoay, chạm quầy để mua.</span>
    <button data-tour="help">${icon('help')}Hướng dẫn</button>
  </div>
  </section>`;
}
export function createTour({products,close,interact,cartCount,popup}){
  const area=document.querySelector('#tour'),surface=area.querySelector('#viewport');
  const cn=area.querySelector('canvas'),hint=area.querySelector('#interact'),notice=area.querySelector('.tour-status');
  let ren,scene;
  const camera=new PerspectiveCamera(49,1,.095,90),ray=new Vector3(),focus=new Vector3();
  const player={x:-.16,z:4.39},keys=new Set();
  let yaw=0,tilt=.257,zoom=4.81,face=pi,first=false,night=false,mode=true,dirty=true,running=true;
  let old=0,time=0,phase=0,anim=0,movedAt=0,nextDraw=0,hires=false;
  let drag=null,route=[],goal=null,near=null,atShop=null,turn=null,timer,request=0;
  let stickX=0,stickY=0,joyId=null,onScreen=true;
  const visibility=new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;
    if(!onScreen)stop();else dirty=true;
  });
  visibility.observe(surface);
  const qualityOptions=[
    ['auto','Tự động','Tự điều chỉnh theo tốc độ máy.'],
    ['ultra','Sắc nét','Tăng độ phân giải và làm mịn các đường viền.'],
    ['low','Tiết kiệm','Giảm độ phân giải và tắt bóng động để đi lại nhẹ hơn.']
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
    player.x=-.16;player.z=4.39;face=pi;tilt=.257;zoom=4.81;yaw=0;route=[];goal=null;turn=null;
    first=false;atShop=null;hint.hidden=true;dirty=true;
    area.querySelector('[data-tour=camera]').setAttribute('aria-pressed','false');
    if(!welcome)message('Đã về lối vào');
  }
  function map(){
    popup('map','Chọn quầy hàng',`<div class="tour-list">${booths.map(b=>`<button data-visit="${b.id}" style="--hue:${b.color}"><span></span>${b.name}${icon('map')}</button>`).join('')}</div>`);
  }
  function help(){
    popup('help','Cách đi chợ',`<div class="tour-help">
      <p><b>Chọn quầy</b> Bấm trực tiếp vào quầy hoặc chọn “Đến quầy”. Nhân vật sẽ tự đi tới đó.</p>
      <p><b>Đi tự do</b> Dùng WASD, phím mũi tên, cần điều khiển hoặc chạm xuống nền.</p>
      <p><b>Nhìn quanh</b> Kéo để xoay, giữ Shift và lăn chuột để thu phóng, nhấn C để đổi sang góc nhìn thứ nhất.</p>
      <p><b>Mua sắm</b> Đứng gần quầy và bấm E hoặc chạm nút xem hàng. Chọn món rồi tới quầy thanh toán hoặc mở giỏ.</p>
      <p><b>Phím tắt</b> M mở bản đồ, R về lối vào, F phóng to, Esc đóng cửa sổ.</p>
      <button class="shop-primary" data-shop="close">Tiếp tục đi chợ</button></div>`);
  }
  function expanded(on){
    document.body.classList.toggle('tour-expanded',on);
    const btn=area.querySelector('[data-tour=expand]');
    btn.setAttribute('aria-pressed',String(on));
    btn.innerHTML=on?svg('<path d="M20 9h-5V4M4 15h5v5M15 9l6-6M9 15l-6 6"/>'):icon('expand');
    dirty=true;
  }
  function toggle(action){
    if(!mode||document.querySelector('dialog[open]'))return;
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
    if(action==='camera'){
      first=!first;tilt=first?.155:.257;dirty=true;
      area.querySelector('[data-tour=camera]').setAttribute('aria-pressed',String(first));
      message(first?'Góc nhìn thứ nhất':'Góc nhìn thứ ba');
    }
    if(action==='use'){
      if(near)return visit(near);
      message('Đến gần quầy hoặc chạm trực tiếp vào quầy hàng.');
    }
  }
  function visit(b){
    if(!b)return;
    if(!scene)return interact(b);
    if(!document.body.classList.contains('tour-expanded')){
      const rect=surface.getBoundingClientRect();
      if(rect.top<0||rect.bottom>innerHeight)surface.scrollIntoView({block:'center'});
    }
    const path=pathTo(player,b.front);
    if(!path.length){message('Hãy chọn lối đi khác.');return}
    route=path;goal=b;atShop=null;hint.hidden=true;
    turn=b.angle;tilt=first?.145:.257;
    if(dist(player,b.front)>1)message('Đang đến quầy '+b.name.toLowerCase()+'…',0);
    dirty=true;
  }
  function stop(){
    keys.clear();stickX=stickY=0;joyId=null;joy.firstChild.style.transform='';drag=null;
  }
  function walk(dt){
    let x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+stickX;
    let z=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))+stickY;
    const len=Math.hypot(x,z),v=dt*2.28;
    let dx=0,dz=0;
    if(len>.09){
      if(goal)notice.hidden=true;
      route=[];atShop=null;goal=null;turn=null;
      dx=(x*Math.cos(yaw)+z*Math.sin(yaw))*v/Math.max(1,len);
      dz=(z*Math.cos(yaw)-x*Math.sin(yaw))*v/Math.max(1,len);
      if(!open(player.x+dx,player.z))dx=0;
      if(!open(player.x+dx,player.z+dz))dz=0;
    }else if(route.length){
      const q=route[0],d=dist(q,player),m=Math.min(1,dt*3.66/(d||1));
      dx=(q.x-player.x)*m;dz=(q.z-player.z)*m;
      if(d<.00001||m===1)route.shift();
    }
    if(turn!==null){
      yaw=mixAngle(yaw,turn,Math.min(1,dt*6.7));dirty=true;
      if(Math.cos(yaw-turn)>.9998){yaw=turn;turn=null}
    }
    if(!route.length&&goal&&turn===null){
      const b=goal;goal=null;near=b;atShop=b;
      face=b.angle+pi;notice.hidden=true;
      interact(b);dirty=true;
    }
    const step=Math.hypot(dx,dz);
    if(step>.0001){
      player.x+=dx;player.z+=dz;
      phase+=step*4.63;
      face=mixAngle(face,Math.atan2(dx,dz),Math.min(1,dt*15));
      movedAt=time;dirty=true;
    }
    if(atShop&&!goal){face=atShop.angle+pi;anim=0;}
    anim+=((step>.0001?1:0)-anim)*Math.min(1,dt*18);
  }
  function pose(atCounter=false){
    const {player:a,shadow,people,stands,panes}=scene;
    const t=time;
    a.body.position.set(player.x,0,player.z);a.body.rotation.y=face;
    a.body.visible=!first&&!atCounter;shadow.visible=!first&&!atCounter;shadow.position.set(player.x,.024,player.z);
    articulate(a,t,phase,anim);
    a.contents.forEach((o,i)=>o.visible=i<cartCount());
    for(let i=0;i<people.length;i++){
      const npc=people[i];
      articulate(npc,t,0,0,i*1.39);
      if(npc.employee){
        const dx=player.x-npc.body.position.x,dz=player.z-npc.body.position.z;
        if(dz>0&&Math.hypot(dx,dz)<4)npc.head.rotation.y=atCounter?-.24:clamp(Math.atan2(dx,dz)-npc.body.rotation.y,-.53,.53);
      }else{
        npc.arms[1].elbow.rotation.x=-1.06-.47*Math.sin(.86*t+i);
        npc.head.rotation.x=.212+.106*Math.sin(t*.86+i);
      }
    }
    const narrow=surface.clientWidth/surface.clientHeight<1.1;
    const r=first?0:zoom*(narrow?1.09:1);
    const pitch=first?tilt:tilt+(narrow?.045:0);
    camera.position.set(player.x+Math.sin(yaw)*r,first?1.61:1.635+Math.tan(pitch)*r,player.z+Math.cos(yaw)*r);
    camera.rotation.set(-pitch,yaw,0,'YXZ');
    // In conversation, frame the cashier beside the dialog.
    if(atCounter){
      camera.position.set(-.396,1.597,-3.57);
      camera.rotation.set(-.106,-.247,0,'YXZ');
      camera.setViewOffset(surface.clientWidth,surface.clientHeight,-surface.clientWidth*.319,0,surface.clientWidth,surface.clientHeight);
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
      for(let i=.45;i<r+.25;i+=.265){
        const [u,d]=local(b,player.x+Math.sin(yaw)*i,player.z+Math.cos(yaw)*i);
        if(Math.abs(u)<b.w/2+.235&&Math.abs(d)<1.36){b.node.visible=false;break}
      }
    }
    for(const npc of people){
      const p=npc.body.position;
      const dx=p.x-player.x,dz=p.z-player.z;
      const proj=dx*Math.sin(yaw)+dz*Math.cos(yaw);
      npc.body.visible=!(proj>.51&&proj<r+.49&&Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<.87);
    }
    scene.world.updateMatrixWorld(true);
  }
  function updateHint(){
    let best=2.94;near=null;
    for(const b of scene.stands){
      if(!b.node.visible)continue;
      const [u,d]=local(b,player.x,player.z);
      if(d<.51||Math.abs(u)>b.w/2+1.07)continue;
      const distance=Math.hypot(Math.max(0,Math.abs(u)-b.w/2),d-.99);
      if(distance<best){near=b;best=distance}
    }
    hint.hidden=true;if(!near||goal||route.length||document.querySelector('dialog[open]'))return;
    const uv=focus.set(near.anchor.x,first?1.43:1.505,near.anchor.z).project(camera);
    if(uv.z>1||uv.z<0||Math.abs(uv.x)>1.13||Math.abs(uv.y)>1.07)return;
    hint.lastChild.textContent=near.id==='pay'?'Thanh toán':'Xem quầy '+near.name;
    hint.hidden=false;
    const w=surface.clientWidth,h=surface.clientHeight;
    const half=hint.offsetWidth/2;
    let x=(1+uv.x)*.5*w,y=(1-uv.y)*.5*h;
    if(!first && Math.abs(x-w/2)<half+h*.126){
      if(w>640)x=w/2+(x<w/2?-1:1)*(half+h*.115);
      else {x=w/2;y=h*.31}
    }
    hint.style.left=clamp(x,half+12,w-half-12)+'px';hint.style.top=clamp(y,82,h-81)+'px';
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
      const path=pathTo(player,target);
      if(path.length){route=path;turn=null;goal=null;atShop=null;notice.hidden=true;return}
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
    const pixelBudget=ren.gpu?(sharp?5400000:lite?1048576:3200000):
      high?(sharp?3550000:lite?960000:2350000):(sharp?975000:lite?280000:525000);
    const ratio=ren.gpu?(sharp?Math.max(2,density):lite?1:Math.max(1.45,density)):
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
    if(!mode||!onScreen||document.hidden||!scene||dialog){
      if(keys.size||joyId!==null||drag)stop();
      if(!mode||!onScreen||document.hidden||!scene||!atCounter){old=stamp;return}
    }
    const dt=Math.min(.149,(stamp-(old||stamp-16))/1000);old=stamp;time+=dt;
    if(!dialog)walk(dt);
    const active=!!(drag||goal||route.length||(!atShop&&(time-movedAt<.27||anim>.03)));
    const high=!active;
    if(!dirty&&stamp<nextDraw&&high===hires)return;
    if(!ren.gpu&&active&&stamp<nextDraw-6&&hires===high)return;
    resize(high);
    pose(surface.clientWidth>960&&!!document.querySelector('.panel-cash[open]'));
    updateHint();
    ren.draw(camera,scene.draws,night,quality);
    // Keep the full still-frame resolution and tune only the moving viewport.
    if(quality==='auto'&&active&&dt>0){
      perfTotal+=dt;perfCount++;
      if(perfCount>=25){
        const rate=perfCount/perfTotal;
        if(rate<(ren.gpu?34:15))scale=Math.max(.62,scale-.13);
        else if(rate>(ren.gpu?49:23))scale=Math.min(1,scale+.1);
        perfCount=0;perfTotal=0;
      }
    }
    nextDraw=stamp+(ren.gpu?(active?13:43):(active?38:560));
    dirty=false;
  }
  listen(document,'click',e=>{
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
    if(!mode||!onScreen||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select'))return;
    const key=e.key.toLowerCase();
    if(['w','a','s','d','arrowup','arrowleft','arrowright','arrowdown'].includes(key)){
      e.preventDefault();keys.add(key);
    }else if(!e.repeat){
      if(key==='escape'){expanded(false);goal=null;turn=null;route=[];notice.hidden=true}
      else if(['e','m','c','r','f','?'].includes(key))toggle(({e:'use',m:'map',c:'camera',r:'reset',f:'expand','?':'help'})[key]);
    }
  });
  listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()));listen(window,'blur',stop);
  listen(cn,'pointerdown',e=>{
    if(drag)return;cn.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:yaw,tilt,moved:false};
  });
  listen(cn,'pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>4)drag.moved=true;
    if(!drag.moved)return;
    yaw=drag.angle-dx*.0068;
    tilt=clamp(drag.tilt+dy*(first?.0039:.0029),first?-.4:.066,first?.98:.89);
    dirty=true;turn=null;
  });
  listen(cn,'pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved&&scene)pick(e.clientX,e.clientY);
    drag=null;dirty=true;
  });
  listen(cn,'pointercancel',()=>drag=null);
  listen(cn,'wheel',e=>{
    if(first||e.ctrlKey||(!e.shiftKey&&!document.body.classList.contains('tour-expanded')))return;
    e.preventDefault();zoom=clamp(zoom+e.deltaY*.0036,2.72,7.7);dirty=true;
  },{passive:false});
  function joyMove(e){
    if(e.pointerId!==joyId)return;
    const r=joy.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
    const amount=Math.max(31,Math.hypot(dx,dy));
    stickX=dx/amount;stickY=dy/amount;
    joy.firstChild.style.transform='translate('+stickX*28+'px,'+stickY*28+'px)';
  }
  listen(joy,'pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)});
  listen(joy,'pointermove',joyMove);listen(joy,'lostpointercapture',stop);
  listen(document.getElementById('shopping-dialog'),'close',()=>{dirty=true});
  listen(cn,'webglcontextlost',e=>{e.preventDefault();if(running)message('Đang khôi phục đồ họa…',0)});
  listen(cn,'webglcontextrestored',()=>{if(running){ren=renderer(cn);dirty=true;notice.hidden=true}});
  const observer=new ResizeObserver(()=>dirty=true);observer.observe(surface);
  function sync(){
    area.querySelector('#tour-bag b').textContent=cartCount();dirty=true;
  }
  function failure(){
    surface.querySelector('.tour-wait').innerHTML='<strong>Chưa mở được không gian 3D.</strong><button data-tour="map">Chọn quầy hàng</button><button data-shop="browse">Xem sản phẩm</button>';
  }
  function launch(){
    if(!running)return;
    try{
      ren=renderer(cn);scene=buildMarket(products);sync();reset(true);
      time=1;resize(true);pose();updateHint();ren.draw(camera,scene.draws,night,quality);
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
  return {sync,visit,updateProducts,setMode(on){mode=on;if(!on){expanded(false);stop();goal=null;route=[];turn=null;notice.hidden=true}dirty=true},
    dispose(){document.body.classList.remove('tour-expanded');running=false;cancelAnimationFrame(request);events.abort();observer.disconnect();visibility.disconnect();clearTimeout(timer);ren?.dispose()}};
}
