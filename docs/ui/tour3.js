import {mobile} from './mesh3.js?v=20261226-aisle12';
import {createPushCart,cartBay} from './pushCart3.js?v=20261226-aisle12';
import {createMedia,mediaView,tvDistance} from './media3.js?v=20261226-aisle12';
import {productPhoto} from './assortment3.js?v=20261226-aisle12';
import {views,times,createViews,playerView,limitTilt} from './views3.js?v=20261226-aisle12';
import {presets} from './lighting3.js?v=20261226-aisle12';
import {sockets} from './characterSystem3.js?v=20261226-aisle12';
import {watchView,subject,createWatch,simulationTime} from './watch3.js?v=20261226-aisle12';
import {registerState,till} from './timing3.js?v=20261226-aisle12';
import {counterView,createCounter} from './counter3.js?v=20261226-aisle12';
import {createCrowd} from './crowd3.js?v=20261226-aisle12';
import {createDelivery} from './delivery3.js?v=20261226-aisle12';
import {articulate,cratePose} from './people3.js?v=20261226-aisle12';
import {PerspectiveCamera,Vector3} from './lib/three.core.min.js';
import {shelfProducts} from './shelf3.js?v=20261226-aisle12';
import {marketSteps} from './market3.js?v=20261226-aisle12';
import {renderer} from './render3.js?v=20261226-aisle12';
import {booths,visitors,bounds,floorTarget,local,checkout,register,frontZ,backZ,entry,exit,street,dock,destinations} from './plan3.js?v=20261226-aisle12';
import {angleDelta,createWalker,ease} from './motion3.js?v=20261226-aisle12';
import {ico} from './kit.js?v=20261212-2';

const pi=Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const controls={
 overview:['Toàn cảnh siêu thị (V)','<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>'],
 camera:['Đổi góc nhìn (C)','<path d="M9 5 7 8H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3l-2-3Z"/><circle cx="12" cy="14" r="3.5"/>'],
 map:['Bản đồ quầy hàng (M)','<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>'],
 night:['Thời điểm trong ngày','<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>'],
 quality:['Chất lượng hình ảnh','<path d="M3 6h4m4 0h10M3 18h10m4 0h4M3 12h11m4 0h3"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>'],
 reset:['Về lối vào (R)','<path d="M3 4v6h6M3.3 10A9 9 0 1 1 5 18"/>'],
 expand:['Toàn màn hình (F)','<path d="M15 4h5v5M4 15v5h5M20 4l-6 6M4 20l6-6"/>'],
 help:['Hướng dẫn','<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4.1 2.6A2.7 2.7 0 0 0 12 14m0 3h.01"/>']
};
const svg=x=>`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${x}</svg>`;
const icon=key=>svg(controls[key][1]);
const cartIcon=svg('<path d="M2 3h3l3 13h11l3-10H6M9 10h11m-9-4 1 10m5-10-1 10"/><circle cx="10" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/>');
const mouse=svg('<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>');
export function tourView(standalone){
  return `<section id="tour" aria-label="Cửa hàng 3D">
  <header class="tour-title">
    <div class="tour-heading">
      <svg class="fresh-mark" viewBox="0 0 42 42" aria-hidden="true"><rect width="42" height="42" rx="13" fill="#0b513f"/>
        <path d="M10 19c0 10 4 14 14 14-1-10-5-14-14-14" fill="#eefce3"/>
        <path d="M18 18c3-7 8-9 15-9 0 9-2 16-9 18l-2-4 6-9-8 7z" fill="#bdf370"/>
      </svg>
      <${standalone?'h1':'h2'}>Siêu thị <em>3D</em></${standalone?'h1':'h2'}>
    </div>
    <div class="role-switch" role="group" aria-label="Đổi vai">
      <button data-role="buyer" aria-pressed="true">${ico('basket',18)}Người mua</button>
      <button data-role="seller" aria-pressed="false">${ico('user',18)}Nhân viên</button>
    </div>
    <div class="tour-links">
      ${standalone?'<a href="/thuc-pham-sach/">Cửa hàng chính '+ico('upRight',16)+'</a>':'<a href="/thuc-pham-sach/cho-3d/">Mở riêng '+ico('upRight',16)+'</a>'}
      <button data-tour="map">${icon('map')}Bản đồ</button>
    </div>
  </header>
  <div id="viewport">
    <div class="cv-sky"></div>
    <canvas id="market-canvas" aria-label="Dùng WASD để đi, giữ Shift để chạy. Kéo ngang để xoay, kéo lên để nhìn trần, nhấn T để xem TV, nhấn E hoặc chạm quầy hàng." tabindex="0"></canvas>
    <div class="tour-wait"><img src="/thuc-pham-sach/mark.svg" width="52" height="52" alt="">Đang mở cửa hàng 3D…</div>
    <div id="sky-labels" hidden>${destinations.filter(b=>b!==entry).map(b=>`<button class="${b.chilled?'cooler-pin':''}" data-visit="${b.id}" style="--zone:${b.color||'#296052'}">${b===dock?'Cửa sau':b===exit?'Cửa trước':b.name}<small></small></button>`).join('')}<i></i></div>
    <div id="scene-film"></div>
    <div class="tour-tools">${Object.entries(controls).map(([k,[s]])=>`<button data-tour="${k}" aria-label="${s}" title="${s}">${icon(k)}</button>`).join('')}</div>
    <button class="locator" data-tour="overview" aria-label="Xem sơ đồ toàn cảnh">
      <svg viewBox="0 0 96 106" aria-hidden="true">
        <path d="M2 2h92v102H2z" fill="#deecdf"/>
        <path d="M2 11h92v77H2z" fill="#fafbf4" stroke="#b3cebd" stroke-width="1.3"/>
        <path d="M48 8v91M6 60h84" stroke="#e7eee2" stroke-width="7"/>
        ${booths.map(b=>`<rect x="-8" y="-4" width="16" height="${b.chilled?4:8}" rx="2" fill="${b.color}" opacity=".83"
          transform="translate(${48+3.01*(b.chilled?b.x*.96:b.x)} ${39+3.29*b.z}) rotate(${-b.angle*180/pi})"/>`).join('')}
        <path d="M42 8h12m-12 81h12" stroke="#36a26d" stroke-width="3.5"/>
        <g class="locator-people" fill="#d47b39" stroke="white" stroke-width=".75">${'<circle r="2.4"/>'.repeat(visitors.length)}</g>
        <path class="locator-me" fill="#0e5a48" stroke="white" stroke-width="1.2" d="M0 6 -5 -5 0 -3 5 -5Z"/>
      </svg>
      <span><b>Cửa trước</b><small></small></span>
    </button>
    ${counterView()}
    ${watchView()}
    ${mediaView()}
    <div class="view-bar">
      <button class="view-picker" data-tour="views">${icon('camera')} Góc nhìn</button>
      <button class="tv-shortcut" data-tour="tv" aria-keyshortcuts="T" title="Xem TV (T)">Xem TV</button>
    </div>
    <button class="go-back" data-tour="player" hidden>← Về nhân vật</button>
    <div class="trip" hidden>
      <div><small></small><b></b><progress value="0" max="1"></progress></div>
      <button data-tour="resume">Tự đi</button>
      <button data-tour="abort" aria-label="Hủy chuyến nhập hàng">${ico('close',18)}</button>
    </div>
    <button id="interact" data-tour="use" hidden><kbd>E</kbd><span></span></button>
    <span class="tour-status" role="status" hidden></span>
    <div id="joystick" aria-label="Cần điều khiển di chuyển"><span></span></div>
    <div class="tour-actions">
      <button id="street" data-tour="street">${ico('store',19)}<span>Vào siêu thị</span></button>
      <button id="trolley" data-tour="trolley" aria-pressed="false" aria-keyshortcuts="G" title="Lấy hoặc trả xe đẩy (G)">${cartIcon}<span>Lấy xe đẩy</span></button>
      <button id="station" data-tour="station" hidden>${ico('cash',19)}<span>Vào quầy</span></button>
      <button data-demo="orders" id="tour-orders">${ico('receipt',19)}<span>Đơn thử</span><b hidden></b></button>
      <button id="journal" data-op="log" hidden>${ico('history',19)}<span>Nhật ký</span></button>
      <button id="audit" data-op="book" hidden>${ico('clipboard',19)}<span>Kiểm kê</span><b hidden></b></button>
      <button data-demo="cart" id="tour-bag">${ico('basket',19)}<span>Giỏ thử</span><b>0</b></button>
      <button data-tour="dock" id="tour-stock" hidden>${ico('truck',20)}<span>Nhập hàng</span></button>
    </div>
  </div>
  <div class="tour-tips">
    <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Di chuyển</span>
    <span><kbd>Shift</kbd> Chạy</span>
    <span>${mouse} Kéo ngang để xoay, kéo lên để ngẩng</span>
    <span><kbd>E</kbd> Tương tác</span>
    <span><kbd>V</kbd> Toàn cảnh</span>
    <span class="touch-tip">Đẩy cần để đi. Vuốt ngang để xoay, vuốt lên để nhìn trần.</span>
    <button data-tour="help">${icon('help')}Hướng dẫn</button>
  </div>
  <dialog id="tour-dialog" aria-labelledby="tour-dialog-title"></dialog>
  </section>`;
}

export function createTour({displayed,practice,products,close,interact,cartCount,popup,role}){
  const area=document.querySelector('#tour'),surface=area.querySelector('#viewport');
  const cn=area.querySelector('canvas'),hint=area.querySelector('#interact'),notice=area.querySelector('.tour-status');
  const station=area.querySelector('#station');
  let ren,scene,serviceView=0,reach=0;
  const watch=createWatch(surface),angles=createViews();
  const back=surface.querySelector('.go-back');
  let period=0,contextLost=false;
  const staff=()=>role()==='seller';
  const serving=()=>walker.atRegister&&!goal;
  function stationState(){
    const on=serving(),walking=goal?.id==='pay';
    station.hidden=!staff()||!scene;
    station.setAttribute('aria-pressed',String(on));
    station.lastChild.textContent=on?'Rời quầy':walking?'Dừng lại':'Vào quầy';
    // The normal chase camera sits on the first customer's queue point.
    // Face the shopper from behind the scanner when taking the till.
    if(on!==surface.classList.contains('at-register')){
      first=on;
      look.yaw=yaw=on?pi:0;
      look.tilt=tilt=on?(surface.clientWidth<surface.clientHeight ? .43 : .29):.257;
      serviceView=0;
      area.querySelector('[data-tour=camera]').setAttribute('aria-pressed',String(first));
    }
    surface.classList.toggle('at-register',on);
    counter.refresh();
  }
  const camera=new PerspectiveCamera(49,1,.095,90),ray=new Vector3(),focus=new Vector3();
  const walker=createWalker(),player=walker.p,keys=new Set(),taps=new Map();
  const cart=createPushCart(walker),trolley=area.querySelector('#trolley');
  function syncCart(){
    trolley.hidden=staff();
    trolley.setAttribute('aria-pressed',String(cart.active));
    trolley.lastChild.textContent=cart.active?'Trả xe':'Lấy xe đẩy';
    if(!scene)return;
    scene.aisles.staff.parked[1].visible=!cart.active;
    scene.player.pushing=cart.active;
    scene.player.carrying.visible=!cart.active;
    if(cart.active)scene.trolley.pack(practice().cart(),scene.goods);
    dirty=true;
  }
  const look={yaw:0,tilt:.257,zoom:4.81,x:player.x,z:player.z};
  let yaw=0,tilt=.257,zoom=4.81,first=false,night=false,dirty=true,running=true;
  let inspectUntil=0,focusStall=null;
  let old=0,time=0,nextDraw=0,hires=false,settle=0;
  let drag=null,goal=null,near=null,timer,request=0,task=null,scanUntil=0;
  let stickX=0,stickY=0,joyId=null,onScreen=true,boost=false;
  const streetButton=area.querySelector('#street'),journal=area.querySelector('#journal');
  const audit=area.querySelector('#audit'),badge=audit.querySelector('b');
  const locator=area.querySelector('.locator'),pin=locator.querySelector('.locator-me');
  const dots=[...locator.querySelectorAll('circle')];
  let nextPin=0;
  function positionPin(el,p,heading=0){
    el.setAttribute('transform','translate('+(48+3.01*p.x)+' '+Math.min(100,Math.max(4,39+3.29*p.z))+') rotate('+(-heading*180/pi)+')');
  }
  function locate(){
    if(time<nextPin||aerial||watch.current)return;
    nextPin=time+.105;
    const at=player.z>frontZ?'Cửa trước':player.z<backZ?'Xe giao hàng':serving()?'Thu ngân':
      near?.category?near.name:'Trong siêu thị';
    const count=scene.aisles.walkers.length+crowd.customers.filter(c=>c.visible&&c.z<frontZ).length;
    const sub=times[period]+' · '+count+' khách';
    const big=locator.querySelector('b'),small=locator.querySelector('small');
    if(big.textContent!==at)big.textContent=at;
    if(small.textContent!==sub)small.textContent=sub;
    positionPin(pin,player,player.face);
    crowd.customers.forEach((c,i)=>{
      dots[i].style.display=c.visible?'':'none';
      if(c.visible)positionPin(dots[i],c);
    });
  }
  function scan(){
    scanUntil=time+1.15;
    inspectUntil=Math.max(inspectUntil,scanUntil);
    dirty=true;
  }
  const sky=area.querySelector('#sky-labels'),trip=area.querySelector('.trip');
  const badges=[...sky.querySelectorAll('button')].map(el=>({el,b:destinations.find(b=>b.id===el.dataset.visit)}));
  const pins=sky.querySelector('i'),overviewButton=area.querySelector('[data-tour=overview]');
  let aerial=false,bay=0,facade=0,receiptUntil=0,protectedSkus=null;
  const delivery=createDelivery(walker,practice,(record,b)=>{
    if(!record){message('Chưa cộng hàng. Kiểm tra sức chứa của kệ.');return}
    protectedSkus=new Set(record.lines.map(l=>l.sku));receiptUntil=time+6;
    updateProducts(practice().products);
    const item=record.lines[0];
    message(record.lines.length===1?
      practice().product(item.sku).name+' · Kệ '+item.before+' + '+item.qty+' = '+item.after:
      'Quầy '+b.name+' · Đã nhập '+record.lines.reduce((n,l)=>n+l.qty,0)+' đơn vị · Phiếu #'+record.id,4900);
    surface.classList.remove('arrived');
    requestAnimationFrame(()=>surface.classList.add('arrived'));
  });
  const atCounter=()=>staff()&&serving()&&!aerial&&!watch.current&&!angles.current&&!delivery.current;
  function startVisitors(){
    return createCrowd(practice(),(event,receipt)=>{
      updateProducts(practice().products);
      if(event==='sale'&&atCounter())counter.receipt(receipt);
    },serving);
  }
  let crowd=startVisitors();
  const counter=createCounter(surface,()=>crowd,atCounter);
  function restartCrowd(){
    cart.release();syncCart();watch.set(null);crowd.dispose();crowd=startVisitors();delivery.clear();refreshTrip();refreshBadges();
  }
  function refreshBadges(){
    for(const {el,b} of badges){
      const total=products.filter(p=>p.category===b.category).reduce((n,p)=>n+p.available,0);
      el.querySelector('small').textContent=b===dock?(staff()?'Nhận hàng':'Nhân viên'):b===exit?'Ra / vào':
        b===checkout?practice().sales+' lượt mua':total+' trên kệ';
      el.disabled=b===dock&&!staff();
    }
    const book=practice().book,done=new Set(book.filter(e=>e.type==='count').map(e=>e.receipt));
    const n=book.filter(e=>e.type==='in'&&!done.has(e.id)).length;
    badge.hidden=!n;badge.textContent=n;badge.setAttribute('aria-label',n+' phiếu chờ kiểm');
    audit.hidden=!staff();
    surface.classList.toggle('is-staff',staff());
  }
  function setOverview(value){
    aerial=value;
    sky.hidden=!aerial;
    overviewButton.setAttribute('aria-pressed',String(value));
    surface.classList.toggle('overhead',aerial);dirty=true;
  }
  function refreshTrip(){
    const job=delivery.current;
    const on=!!job;
    if(trip.hidden===on){
      trip.hidden=!on;
      surface.classList.toggle('on-trip',on);
      for(const e of area.querySelectorAll('[data-role],#tour-orders,#tour-stock,#station,#street,#journal,#audit,.tour-title [data-tour=map]'))e.disabled=on;
    }
    if(!on)return;
    const n=job.lines.reduce((v,l)=>v+l.qty,0);
    const label=job.stage==='lift'?'1 / 3   Lấy thùng tại xe':job.stage==='carry'?'2 / 3   Vận chuyển':'3 / 3   Đặt lên kệ';
    if(trip.firstElementChild.firstElementChild.textContent!==label){
      trip.querySelector('small').textContent=label;
      trip.querySelector('b').textContent=job.target.name+' · '+n+' đơn vị';
    }
    trip.querySelector('[data-tour=resume]').hidden=!job.manual;
    const prog=trip.querySelector('progress');
    job.total=Math.max(job.total||0,walker.remaining);
    prog.value=job.stage==='lift'?.16*job.age/1.29:job.stage==='carry'?.16+.66*(1-walker.remaining/(job.total||1)):.82+job.age*.145;
  }
  function load(lines,ticket){
    if(!staff()||!ticket||!delivery.start(lines,ticket))return false;
    setOverview(false);notice.hidden=true;hint.hidden=true;first=false;
    area.querySelector('[data-tour=camera]').setAttribute('aria-pressed','false');
    refreshTrip();dirty=true;return true;
  }
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visibility=new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;
    if(!onScreen)stop();else dirty=true;
  });
  visibility.observe(surface);
  const qualityOptions=[
    ['auto','Cân bằng','Tự điều chỉnh độ nét và bóng khi di chuyển theo tốc độ máy.'],
    ['ultra','Cao',mobile?'Chỉ dùng lần này. Mở lại sẽ về Mượt.':'Độ phân giải cao, vân bề mặt và bóng mềm chi tiết.'],
    ['low','Mượt','Tắt bóng động. Trên điện thoại, dùng nhân vật gọn nhẹ khi mở siêu thị.']
  ];
  const graphicsKey=mobile?'ktp-touch-graphics-v1':'ktp-graphics-v1';
  const safeStart=new URLSearchParams(location.search).get('quality')==='low';
  let quality=safeStart||mobile?'low':'auto',scale=1,perfCount=0,perfTotal=0,lightMotion=false;
  // Recover before creating the renderer, even after Safari killed the previous tab.
  try{
    const saved=localStorage.getItem(graphicsKey);
    if(safeStart||(mobile&&saved==='ultra'))localStorage.setItem(graphicsKey,'low');
    else if(qualityOptions.some(([value])=>value===saved))quality=saved;
  }catch{}
  const joy=area.querySelector('#joystick');
  const events=new AbortController(),listen=(target,type,handler,opts={})=>target.addEventListener(type,handler,{...opts,signal:events.signal});
  const media=createMedia(surface,listen,()=>selectView('tv'),events.signal,mobile&&safeStart);
  function leaveView(){
    angles.set(null);back.hidden=true;surface.classList.remove('view-mode','tv-view');dirty=true;
  }
  function selectView(id){
    if(!scene)return message('Đang mở cửa hàng…');
    if(delivery.current)return message('Hãy hoàn tất chuyến nhập hàng trước khi đổi góc.');
    stop();setOverview(false);watch.set(null);leaveView();
    if(id==='mu'){
      const chosen=subject(crowd.customers,null,true);
      if(!chosen)return message('Đang chờ khách áo MU quay lại.');
      watch.set(chosen,true);return;
    }
    if(id==='tv')media.enable();
    angles.set(id);
    if(!angles.current)return;
    back.hidden=false;surface.classList.add('view-mode');
    surface.classList.toggle('tv-view',id==='tv');
  }
  function message(s,ms=2050){
    clearTimeout(timer);notice.textContent=s;notice.hidden=false;
    if(!s.includes(' · Kệ ')&&!s.includes(' · Đã nhập '))surface.classList.remove('arrived');
    if(ms)timer=setTimeout(()=>notice.hidden=true,ms);
  }
  function reset(welcome=false){
    leaveView();
    cart.release();syncCart();
    if(scene)scene.seller.life=scene.player.life=null;
    watch.set(null);stop();setOverview(false);inspectUntil=0;focusStall=null;walker.reset();
    Object.assign(player,street);facade=1;bay=0;serviceView=0;reach=0;stationState();tilt=.257;zoom=4.81;yaw=0;goal=null;near=null;
    Object.assign(look,{x:player.x,z:player.z,yaw,tilt,zoom});
    first=false;hint.hidden=true;dirty=true;settle=0;
    area.querySelector('[data-tour=camera]').setAttribute('aria-pressed','false');
    if(!welcome)message('Đã về cửa trước');
  }
  function map(){
    popup('map','Chọn quầy hàng',`<div class="tour-list"><button data-visit="${player.z>frontZ?'entry':'exit'}">${ico('store',18)}${player.z>frontZ?'Vào siêu thị':'Ra cửa trước'}</button>
    ${staff()?'<button data-visit="dock">Nhập hàng · Cửa sau</button>':'<button data-tour="overview">Toàn cảnh 3D</button>'}
    ${booths.map(b=>`${b.id==='soda'?'<b class="cabinet-heading">Tủ lạnh dọc hai bên tường</b>':''}<button data-visit="${b.id}" style="--hue:${b.color}"><span></span>${b.name}${icon('map')}</button>`).join('')}</div>`);
  }
  function help(){
    popup('help','Cách đi chợ',`<div class="tour-help">
      <p><b>Theo dõi khách</b>Nhấn K để xem khách chọn từng món, bỏ vào giỏ và thanh toán. Bấm biểu tượng hai người để đổi khách và Esc để trở về.</p>
      <p><b>Tốc độ mô phỏng</b>Chọn 0,5× để xem chậm, 1× để trở về bình thường, 2× hoặc 3× để xem nhanh. TV và nhạc luôn chạy theo thời gian thực. Khi ngừng theo dõi khách, tốc độ trở về mức trước khi theo dõi.</p>
      <p><b>Người mua</b>Chạm vào quầy để chọn món. Mở giỏ thử, kiểm tra số lượng rồi đặt đơn. Không cần tài khoản hay tiền thật.</p>
      <p><b>Xe đẩy (G)</b>Chọn Lấy xe đẩy để tự đi đến bãi cạnh bảo vệ. Dùng WASD, cần điều khiển hoặc bản đồ để mua sắm. Chọn Trả xe để đưa xe về bãi. Đổi vai hoặc về lối vào sẽ trả xe, các món vẫn trong giỏ thử.</p>
      <p><b>Nhập hàng</b>Đến xe ở cửa sau, lập phiếu và đếm số thực giao, kể cả hàng hỏng. Tách hàng hỏng và trả phần dư. Chỉ cộng hàng đạt khi đặt thùng lên kệ.</p>
      <p><b>Kiểm kê</b>Chọn phiếu hoặc cả quầy, đếm số còn trên kệ và ghi lý do nếu có chênh lệch. Hàng trong tay khách đã được trừ khi họ lấy món. Lịch sử chỉ lưu trong tab này.</p>
      <p><b>Thu ngân</b>Chạm quầy thanh toán hoặc chọn Vào quầy để đứng sau máy tính tiền. Mở Kiểm đồ để xem giỏ của khách đầu hàng. Chạm Quét món cho từng món rồi chọn Thu tiền, hoặc nhấn E theo từng bước. Rời quầy để trở lại thanh toán tự động. Xử lý đơn dành cho đơn thử của người chơi.</p>
      <p><b>Di chuyển</b>Dùng WASD hoặc phím mũi tên, giữ Shift để chạy. Chạm sàn để tự đi hoặc đẩy cần điều khiển. Di chuyển thủ công để đổi đường đi.</p>
      <p><b>Góc nhìn</b>Kéo ngang để xoay, kéo lên để ngẩng, kéo xuống để cúi. Dùng J và L để xoay, Page Up và Page Down để nhìn lên xuống, Home để nhìn thẳng lại. Giữ Shift và lăn chuột để thu phóng. Nhấn C đổi góc nhìn, E mở quầy.</p>
      <p><b>TV và nhạc</b>TV treo trên quầy Trái cây bên phải. Chọn Xem TV hoặc nhấn T để xem gần, nhấn T lần nữa để về nhân vật. Âm thanh chỉ bật khi nhân vật đã vào trong. Càng gần TV, nhạc càng to. Quản trị viên quản lý tệp bên ngoài siêu thị.</p>
      <p><b>Phím tắt</b>V xem toàn cảnh, M mở bản đồ, R về cửa trước, F phóng to, Esc dừng tự đi hoặc đóng cửa sổ.</p>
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
    if(action==='overview'&&area.querySelector('.panel-map[open]'))close();
    if(document.querySelector('dialog[open]'))return;
    if(action==='tv'){
      if(media.open)media.show(false);
      if(angles.current?.id==='tv')return leaveView();
      return selectView('tv');
    }
    if(action==='views'){
      if(media.open)media.show(false);
      return popup('views','Góc nhìn nhanh',`<div class="view-list">${views.map(v=>
        `<button data-view="${v.id}" aria-pressed="${v.id===angles.current?.id||(v.id==='mu'&&watch.fans)}">${v.label}</button>`).join('')}</div>`);
    }
    if(action==='night'){
      return popup('time','Thời điểm trong ngày',`<div class="view-list">${times.map((label,i)=>
        `<button data-time="${i}" aria-pressed="${period===i}">${label}</button>`).join('')}</div>`);
    }
    if(action==='reverse'&&watch.fans){watch.reverse();dirty=true;return}
    if(angles.current&&!['quality','expand','help'].includes(action))leaveView();
    if(action==='player')return;
    if(action==='watch'||action==='next'){
      if(delivery.current||!scene)return;
      const old=watch.current;
      if(old&&action==='watch'){watch.set(null);dirty=true;return}
      const selected=subject(crowd.customers,old,watch.fans);
      if(!selected)return message('Đang chờ khách mới từ cửa trước.');
      stop();setOverview(false);watch.set(selected,watch.fans);dirty=true;return;
    }
    if(watch.current){
      if(!['expand','night','quality','help'].includes(action)){
        watch.set(null);dirty=true;
        if(action==='return'||action==='use')return;
      }
    }
    if(action==='overview')return setOverview(!aerial);
    if(action==='expand')return expanded(!document.body.classList.contains('tour-expanded'));
    if(delivery.current){
      if(action==='abort'){
        delivery.clear();refreshTrip();dirty=true;return message('Đã hủy chuyến · Tồn kho giữ nguyên');
      }
      if(action==='resume'||action==='use')return delivery.guide();
      if(action!=='night')return;
    }
    if(action==='trolley'&&!staff()){
      if(goal===cartBay){stop();return message('Đã dừng đi đến bãi xe')}
      return visit(cartBay);
    }
    if(action==='street')return visit(player.z>frontZ?entry:exit);
    if(action==='dock'&&staff())return visit(dock);
    if(action==='camera'&&aerial)return setOverview(false);
    if(action==='help')return help();
    if(action==='quality'){
      return popup('quality','Chất lượng hình ảnh',`<div class="quality-list">${qualityOptions.map(([value,title,summary])=>`<button data-quality="${value}" aria-pressed="${quality===value}"><b>${title}</b><span>${summary}</span></button>`).join('')}</div>`);
    }
    if(action==='map')return map();
    if(action==='reset')return reset();
    if(action==='basket-check')return counter.expand();
    if(action==='item-check')return counter.advance();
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
      first=!first;look.tilt=first?(cart.active?.39:.155):.257;dirty=true;
      area.querySelector('[data-tour=camera]').setAttribute('aria-pressed',String(first));
      message(first?'Góc nhìn thứ nhất':'Góc nhìn thứ ba');
    }
    if(action==='use'){
      if(serving())return counter.advance();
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
  function visit(b,work=null){
    if(!b||delivery.current||b===dock&&!staff()||b===cartBay&&staff())return;
    leaveView();watch.set(null);
    if(b===exit&&aerial&&player.z>frontZ)b=entry;
    setOverview(false);
    if(!scene){
      if(work||b===dock||b===entry||b===exit||b===cartBay)return message('Đang chuẩn bị không gian 3D…');
      return interact(b);
    }
    if(!document.body.classList.contains('tour-expanded')){
      const rect=surface.getBoundingClientRect();
      if(rect.top<0||rect.bottom>innerHeight)surface.scrollIntoView({block:'center'});
    }
    const shift=staff()&&b.id==='pay';
    if(shift&&serving())return counter.expand();
    if(!cart.visit(b,crowd.customers)){message('Hãy chọn lối đi khác.');return}
    task=staff()?work:null;goal=b;hint.hidden=true;stationState();
    if((shift||b===dock||work)&&first){
      first=false;
      area.querySelector('[data-tour=camera]').setAttribute('aria-pressed','false');
    }
    look.yaw=b.angle;look.tilt=first?(cart.active?.39:.145):.257;
    if(b===cartBay)message(cart.active?'Đang về bãi trả xe…':'Đang đến bãi lấy xe đẩy…',0);
    else if(b===dock)message('Đang ra cửa sau nhận hàng…',0);
    else if(b===entry||b===exit)message(b===entry?'Đang vào siêu thị…':'Đang ra cửa trước…',0);
    else if(shift)message('Đang vào quầy thanh toán…',0);
    else if(task)message('Đang đến quầy '+b.name+' để kiểm kê…',0);
    else if(dist(player,b.front)>1)message('Đang đến quầy '+b.name.toLowerCase()+'…',0);
    dirty=true;
  }
  function releaseStick(){
    stickX=0;stickY=0;joyId=null;boost=false;joy.firstChild.style.transform='';
    joy.classList.remove('running');
  }
  function stop(){
    keys.clear();taps.clear();releaseStick();drag=null;
    if(!delivery.current)walker.halt();goal=null;notice.hidden=true;
    look.x=player.x;look.z=player.z;dirty=true;stationState();
  }
  let atRoad=false;
  function walk(dt,realDt){
    const held=k=>keys.has(k)||(taps.get(k)||0)>time;
    const down=(key,alt)=>Number(held(key)||held(alt));
    const x=down('d','arrowright')-down('a','arrowleft')+stickX;
    const z=down('s','arrowdown')-down('w','arrowup')+stickY;
    const rotate=down('j')-down('l'),vertical=down('pagedown')-down('pageup');
    if(vertical)look.tilt=limitTilt(look.tilt+vertical*realDt*1.65,first);
    if(Math.hypot(x,z)>.085&&goal){
      goal=null;notice.hidden=true;look.yaw=yaw;stationState();
    }
    look.yaw+=rotate*realDt*2.7;
    const turning=angleDelta(yaw,look.yaw);
    const limit=realDt*(drag?16:4.8);
    yaw+=clamp(turning*ease(drag?35:11,realDt),-limit,limit);
    tilt+=(look.tilt-tilt)*ease(26,realDt);
    zoom+=(look.zoom-zoom)*ease(14,realDt);
    const moving=walker.active||x||z;
    const wasServing=serving();
    if(delivery.current){
      const job=delivery.current;
      delivery.step(dt,x,z,yaw);
      if(job.stage==='carry'&&!job.manual&&!drag&&!rotate&&!vertical){
        const angle=job.target.angle;
        look.yaw=walker.remaining<2.6?angle-.88:player.face-pi+.59;
        look.tilt=.229;
      }
      refreshTrip();dirty=true;
    }else if(cart.active){
      const status=cart.step(dt,x,z,yaw,goal,crowd.customers,scene.aisles);
      if(status==='stop'){stop();message('Lối đi đang đông. Hãy chọn lối bên cạnh.')}
      if(status==='wait')return;
    }else walker.step(dt,x,z,yaw,boost||keys.has('shift'));
    if(player.z>=bounds.bottom&&!atRoad){
      atRoad=true;
      message(delivery.current?'Đã đến mép đường · Chọn Tự đi để về quầy':'Đã đến mép đường · Chọn Vào siêu thị để quay lại',2350);
    }else if(player.z<bounds.bottom-.35)atRoad=false;
    const towardBay=!first&&staff()&&player.z<backZ+.6?clamp((-player.z-7.7)/3.85,0,1):0;
    const towardFront=!first?clamp((player.z-frontZ+.45)/3.62,0,1):0;
    bay+=(towardBay-bay)*ease(8,dt);
    facade+=(towardFront-facade)*ease(8,dt);
    const inside=player.z<=frontZ;
    if(streetButton.dataset.place!==String(inside)){
      streetButton.dataset.place=inside;
      streetButton.lastChild.textContent=inside?'Ra cửa trước':'Vào siêu thị';
    }
    if(wasServing!==serving()){stationState();notice.hidden=true}
    // Follow the last metres into the aisle, staying below the canopy.
    const inBay=staff()&&!first&&Math.abs(player.z-register.z)<.68&&Math.abs(player.x)<2.57;
    const into=staff()&&!first&&!delivery.current&&(goal?.id==='pay'||inBay)?clamp(1-dist(player,register)/3.35,0,1):0;
    serviceView+=(into-serviceView)*(reduced?1:ease(6.5,dt));
    if(Math.abs(into-serviceView)>.001)dirty=true;
    for(const [key,end] of taps)if(time>=end)taps.delete(key);
    const damp=first||reduced?1:ease(18,dt);
    look.x+=(player.x-look.x)*damp;
    look.z+=(player.z-look.z)*damp;
    if(moving||rotate||vertical||Math.abs(turning)>.0005||Math.abs(look.tilt-tilt)>.0005||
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
        if(b===cartBay){
          if(!cart.exchange())return message('Hãy đến gần bãi xe hơn.');
          syncCart();
          message(cart.active?'Đã lấy xe · Chọn Vào siêu thị để mua hàng':'Đã trả xe · Các món vẫn trong giỏ thử');
        }else if(b===entry||b===exit){
          if(b===exit){look.yaw=0;look.tilt=.257}
          message(b===entry?'Chọn quầy để mua hàng':'Đã ra cửa trước');
        }else if(b===dock){bay=1;interact(b);scan()}
        else if(!shift){
          inspectUntil=time+1.45;focusStall=b;
          interact(b,task);if(task)scan();task=null;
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
    scene.aisles.pose(t);
    const a=role()==='seller'?scene.seller:scene.player;
    scene.player.body.visible=false;scene.seller.body.visible=false;
    const feet=cart.body();
    media.position(feet);
    a.body.position.set(feet.x,0,feet.z);a.body.rotation.y=player.face;
    a.body.visible=(!first||aerial)&&!atCounter;shadow.visible=a.body.visible;
    shadow.position.set(feet.x,.024,feet.z);
    const job=delivery.current;
    const payer=crowd.queue[0];
    const checking=staff()&&!!area.querySelector('.panel-inspect[open],.panel-receive[open],.panel-count[open],.panel-dispatch[open],.panel-verify[open]');
    const pulse=checking&&time<scanUntil?Math.sin(pi*(scanUntil-time)/1.15):0;
    const inspect=!job&&time<inspectUntil&&!goal&&!walker.active;
    let target=inspect?focusStall?.anchor:(goal||near)?.anchor;
    if(!target&&!walker.active){
      const neighbour=people.find(n=>n.body.visible&&dist(n.body.position,player)<2.3);
      if(neighbour)target=neighbour.body.position;
    }
    articulate(a,t,player.phase,player.anim,0,player.run,player.lean,reach,player.brake,
      {target:target||camera.position,turn:player.turn,inspect,checking,pulse,load:job,goods:scene.goods,payer,scanTime:serving()&&payer?.stage==='pay'?payer.clock:undefined});
    if(a===scene.player)a.subject=player;
    scene.trolley.pose(scene.player,cart.active&&!atCounter&&angles.current?.id!=='tv');
    const {cargo,spare,beam}=scene.outside;
    beam.visible=checking&&bay>.7&&pulse>.01;
    if(beam.visible)beam.position.y=.945+pulse*.205;
    spare.visible=!job||job.stage!=='lift';
    cargo.visible=!!job;
    if(job){
      const box=cratePose(job,player.phase,player.brake,player.lean);
      cargo.position.set(player.x+Math.sin(player.face)*box.z,box.y,player.z+Math.cos(player.face)*box.z);
      cargo.rotation.set(box.pitch,player.face,box.roll,'YXZ');
    }
    const n=cartCount();
    scene.player.contents.forEach((o,i)=>o.visible=!cart.active&&i<n);
    showRoute();
    scene.showSale(payer,pic=>ren.invalidate(pic));
    scene.changeCard.visible=false;
    const scan=payer?.stage==='pay'?registerState(payer):null;
    scene.scanner.visible=!!scan?.reading;
    if(scan?.reading)scene.scanner.position.z=checkout.z+.318+.48*(scan.progress-till.scan);
    for(let i=0;i<people.length;i++){
      const npc=people[i],c=crowd.customers[i];
      if(c){
        npc.body.visible=c.visible;
        if(!c.visible)continue;
        if(npc.visit!==c.visit){npc.life=null;npc.visit=c.visit}
        npc.body.position.set(c.x,0,c.z);npc.body.rotation.y=c.face;
        articulate(npc,t,c.phase,c.anim,(i+1)*1.39,0,.21*c.turn,false,0,
          {target:c.stage==='browse'?c.target.aim:c.stage==='pay'?register:player,
           turn:c.turn,browse:c.stage==='browse',customer:c,goods:scene.goods});
        if(c.stage==='pay'){
          const {paid}=registerState(c);
          if(paid>.08&&paid<1.18){
            const card=scene.changeCard,wrist=npc.arms[1].wrist;
            card.visible=true;
            card.position.set(...sockets.card);wrist.localToWorld(card.position);
            wrist.getWorldQuaternion(card.quaternion);card.rotateX(1.34);
          }
        }
      }else articulate(npc,t,0,0,(i+1)*1.39,0,0,true,0,
        {target:payer||player,goods:scene.goods,payer,scanTime:payer?.stage==='pay'?payer.clock:undefined});
    }
    const narrow=surface.clientWidth/surface.clientHeight<1.1;
    const {pitch,orbit,r,height}=view;
    camera.position.set(look.x+Math.sin(orbit)*r,height,look.z+Math.cos(orbit)*r);
    camera.rotation.set(-pitch,orbit,0,'YXZ');
    if(first&&cart.active){
      camera.position.x=feet.x;camera.position.z=feet.z;
    }
    // Use a side view of the truck so the crate and employee stay in frame.
    if(bay>.001&&!first){
      const u=bay*bay*(3-2*bay)*clamp(1-Math.abs(tilt-.257)*3.88,0,1);
      const aim=.29;
      const x=-4.41,z=-9.72;
      camera.position.lerp(focus.set(x,2.39,z),u);
      camera.rotation.set(-pitch*(1-u)-.18*u,yaw+angleDelta(yaw,Math.atan2(x-aim,3.88))*u,0,'YXZ');
    }
    if(facade>.001&&!first){
      const u=facade*facade*(3-2*facade)*clamp(1+tilt,0,1);
      camera.position.y+=(3.55-camera.position.y)*u;
      camera.position.z+=Math.cos(yaw)*4.46*u;
      camera.position.x+=Math.sin(yaw)*4.46*u;
      camera.rotation.x+=(-limitTilt(tilt-.134,false)-camera.rotation.x)*u;
    }
    // In conversation, frame the cashier beside the dialog.
    if(atCounter){
      camera.position.set(-.32,1.597,-3.57);
      camera.rotation.set(-.106,-.247,0,'YXZ');
      camera.setViewOffset(surface.clientWidth,surface.clientHeight,-surface.clientWidth*.319,0,surface.clientWidth,surface.clientHeight);
    }else if(serving()&&surface.clientWidth>960&&area.querySelector('.panel-orders[open]')){
      camera.setViewOffset(surface.clientWidth,surface.clientHeight,226,0,surface.clientWidth,surface.clientHeight);
    }else if(checking&&surface.clientWidth>960&&!narrow){
      camera.setViewOffset(surface.clientWidth,surface.clientHeight,surface.clientWidth*.192,0,surface.clientWidth,surface.clientHeight);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    if(aerial){
      // Fit both refrigerator walls and the front door at any phone aspect.
      const span=Math.tan(camera.fov*pi/360);
      const height=Math.max(37,17.4/(span*camera.aspect)+4);
      camera.position.set(0,height,2.4+height*.42);
      camera.lookAt(0,0,2.4);
    }
    if(angles.current){if(camera.view?.enabled)camera.clearViewOffset();angles.frame(camera,time)}
    if(watch.current){if(camera.view?.enabled)camera.clearViewOffset();watch.frame(camera,time)}
    camera.updateMatrixWorld();
    const eye=camera.position;
    scene.tv.node.visible=!aerial;
    if(aerial){
      const position=(el,x,y,z)=>{
        const point=focus.set(x,y,z).project(camera);
        el.style.left=((point.x+1)*50)+'%';el.style.top=((1-point.y)*50)+'%';
      };
      for(const {el,b} of badges){
        const pos=b===exit?{x:0,z:16.9}:b===dock?{x:0,z:-13.5}:b;
        const pin=b.chilled?b.anchor:pos;
        position(el,pin.x,2.1,pin.z);
        // Keep five distinct tap columns on narrow screens, including the till.
        if(surface.clientWidth<620&&pos.x){
          el.style.left=(50+Math.sign(pos.x)*(b.chilled?40:20))+'%';
        }
      }
      position(pins,player.x,2,player.z);
    }
    scene.outside.front.node.visible=aerial?false:(eye.z-frontZ)*(player.z-frontZ)>=0;
    scene.outside.rear.node.visible=(eye.z-backZ)*(player.z-backZ)>=0&&!aerial;
    scene.outside.van.visible=aerial||eye.z>-12.49||Math.abs(eye.x)>1.42||player.z>backZ;
    scene.outside.spare.visible=scene.outside.spare.visible&&scene.outside.van.visible;
    panes.forEach((m,i)=>m.visible=i===0?eye.x>-14.8:eye.x<14.8);
    // Remove ceiling fixtures when the orbit camera would look through them.
    scene.roof.visible=eye.y<5.54;
    for(const m of scene.strings)m.visible=eye.y<5.1&&Math.abs(eye.z-m.position.z)>1.16;
    for(const m of scene.pendants)m.visible=eye.y<5.1&&dist(eye,m.position)>1.49;
    for(const m of scene.pots)m.visible=first||dist(eye,m.position)>1.41;
    for(const b of stands){
      if(b.chilled){
        b.node.visible=aerial||eye.x*Math.sign(b.x)<14.8;
        continue;
      }
      b.node.visible=true;
      if(first||atCounter||aerial)continue;
      if(b.id==='pay'&&staff()&&player.z<checkout.z+.22&&Math.abs(player.x)<3.6&&Math.cos(yaw)>.68)continue;
      for(let i=.45;i<r+.25;i+=.265){
        const [u,d]=local(b,player.x+Math.sin(orbit)*i,player.z+Math.cos(orbit)*i);
        if(Math.abs(u)<b.w/2+.235&&Math.abs(d)<1.36){b.node.visible=false;break}
      }
    }
    for(const [i,npc] of people.entries()){
      if(crowd.customers[i]?.visible===false){npc.body.visible=false;continue}
      const p=npc.body.position;
      const dx=p.x-player.x,dz=p.z-player.z;
      const proj=dx*Math.sin(orbit)+dz*Math.cos(orbit);
      npc.body.visible=!(npc===scene.cashier&&(serving()||staff()&&dist(player,register)<1.24))&&(!!watch.current||aerial||!(proj>.51&&proj<r+.49&&Math.abs(dx*Math.cos(orbit)-dz*Math.sin(orbit))<.87));
    }
    if(watch.current){
      a.body.visible=true;shadow.visible=true;
      for(const m of scene.pots)m.visible=dist(eye,m.position)>1.27;
      watch.cutaway(scene,player);
    }
    if(angles.current){
      angles.cutaway(scene,camera);
      people.forEach((a,i)=>a.body.visible=crowd.customers[i]?.visible??!serving());
      if(angles.current.id==='tv')a.body.visible=shadow.visible=false;
    }
    if(watch.current&&!a.body.visible)scene.trolley.body.visible=false;
    for(const actor of [...people,scene.player,scene.seller]){
      for(const leg of actor.legs)leg.shade.visible=actor.body.visible;
    }
    scene.world.updateMatrixWorld(true);
  }
  function updateHint(){
    let best=1.72;near=null;
    if(aerial||watch.current||angles.current||delivery.current){hint.hidden=true;return}
    if(staff()&&player.z<backZ+.45&&Math.abs(player.x)<2.54){
      near=dock;
      hint.hidden=!!(goal||walker.walkingTo||document.querySelector('dialog[open]'));
      hint.lastChild.textContent='Nhận hàng từ xe';
      hint.style.left='50%';hint.style.top='67%';return;
    }
    if(!staff()&&dist(player,cartBay.front)<1.95){
      near=cartBay;
      hint.hidden=!!(goal||walker.walkingTo||document.querySelector('dialog[open]'));
      hint.lastChild.textContent=cart.active?'Trả xe':'Lấy xe đẩy';
      hint.style.left=surface.clientWidth>650?'68%':'50%';hint.style.top='46%';return;
    }
    if(serving()){near=checkout;hint.hidden=true;return}
    for(const b of scene.stands){
      if(!b.node.visible)continue;
      const [u,d]=local(b,player.x,player.z);
      if(d<.51||Math.abs(u)>b.w/2+1.07)continue;
      const distance=Math.hypot(Math.max(0,Math.abs(u)-b.w/2),d-(b.chilled?.58:.99));
      if(distance<best){near=b;best=distance}
    }
    if(!near||goal||walker.walkingTo||document.querySelector('dialog[open]')){hint.hidden=true;return}
    const uv=focus.set(near.anchor.x,first?1.43:1.505,near.anchor.z).project(camera);
    if(uv.z>1||uv.z<0||Math.abs(uv.x)>1.13||Math.abs(uv.y)>1.07){hint.hidden=true;return}
    const selling=staff();
    if(selling&&near.id==='pay'&&window.matchMedia('(pointer:coarse)').matches){hint.hidden=true;return}
    const text=near.id==='pay'?(selling?'Vào quầy':'Thanh toán'):(selling?'Kiểm tra · ':'Xem quầy ')+near.name;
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
  function hitTest(cx,cy){
    const rect=cn.getBoundingClientRect();
    ray.set((cx-rect.left)/rect.width*2-1,1-(cy-rect.top)/rect.height*2,.6).unproject(camera).sub(camera.position).normalize();
    const p=camera.position;
    let best=scene.tv.node.visible&&p.z<frontZ?tvDistance(p,ray):Infinity;
    let hit=Number.isFinite(best)?scene.tv:null;
    if(!staff()&&(p.z>frontZ||aerial)){
      // Ray vs. bay, including the sign and the handles behind the rail.
      let lo=0,hi=best;
      for(const [k,min,max] of [['x',6.62,9.2],['z',17,19.7],['y',0,1.6]]){
        const t=(min-p[k])/(ray[k]||1e-9),u=(max-p[k])/(ray[k]||1e-9);
        lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
      }
      if(lo<hi){hit=cartBay;best=lo}
    }
    if(!aerial&&Math.abs(ray.z)>.0001){
      for(const [z,limit] of [[frontZ,2.16],[-12.34,1.65],[backZ,1.81]]){
        const t=(z-p.z)/ray.z;
        if(t>0&&Math.abs(p.x+ray.x*t)<limit&&p.y+ray.y*t>0&&p.y+ray.y*t<3.37){
          if(z===frontZ&&Math.abs(player.z-frontZ)<6.3&&t<best){hit=player.z>frontZ?entry:exit;best=t}
          if(z<0&&player.z<-6.6&&staff()&&t<best){hit=dock;best=t}
        }
      }
    }
    for(const b of scene.stands){
      if(!b.node.visible)continue;
      const [u,d]=local(b,p.x,p.z),vx=ray.x*b.co-ray.z*b.si,vz=ray.x*b.si+ray.z*b.co;
      let tmin=0,tmax=1e4;
      for(const [k,v,h] of [[u,vx,b.w/2+.145],[d,vz,b.chilled?.63:1.285],[p.y-(b.chilled?1.25:1.71),ray.y,b.chilled?1.25:1.71]]){
        const e=(-h-k)/(v||1e-9),f=(h-k)/(v||1e-9);
        tmin=Math.max(tmin,Math.min(e,f));tmax=Math.min(tmax,Math.max(e,f));
      }
      if(tmin<=tmax&&tmin<best){hit=b;best=tmin}
    }
    return hit;
  }
  function pick(cx,cy){
    if(delivery.current){delivery.guide();return}
    const hit=hitTest(cx,cy),p=camera.position;
    if(hit===scene.tv){selectView('tv');return}
    if(hit)return visit(hit);
    if(angles.current)return;
    if(ray.y<-.04){
      const target={x:p.x-ray.x*p.y/ray.y,z:p.z-ray.z*p.y/ray.y};
      if(walker.go(floorTarget(target,staff(),cart.padding))){goal=null;stationState();notice.hidden=true;dirty=true;return}
    }
    message('Chạm vào quầy hoặc khoảng trống trên sàn.');
  }
  let view;
  function resize(high){
    const w=surface.clientWidth,h=surface.clientHeight;if(!w||!h)return;
    const aspect=w/h;
    camera.aspect=aspect;
    view=playerView({first,tilt,yaw,zoom,aspect,framing:serviceView,facade,cart:cart.active,x:look.x,z:look.z});
    camera.fov=angles.current?(aspect<1.1?70:55):watch.current?(aspect<1.1?59:50):aerial?51:view.fov;
    camera.updateProjectionMatrix();
    const sharp=quality==='ultra',lite=quality==='low';
    const density=window.devicePixelRatio||1;
    const pixelBudget=ren.gpu?Math.min(presets[quality].pixels,mobile?950000:Infinity):
      mobile?(high?270000:175000):high?(sharp?1950000:lite?490000:925000):(sharp?975000:lite?280000:525000);
    const ratio=ren.gpu?Math.min(presets[quality].dpr,Math.max(lite?1:sharp?1.5:1.2,density)):
      high?(sharp?2.35:lite?1.2:1.9):(sharp?1.32:1);
    const motionScale=watch.current?Math.max(scale,ren.gpu?.69:watch.rate<1?1:.85):scale;
    const dpr=Math.min(ratio,2,Math.sqrt(pixelBudget/(w*h)))*(quality==='auto'&&!high?motionScale:1);
    const nw=Math.round(w*dpr),nh=Math.round(h*dpr);
    if(cn.width!==nw||cn.height!==nh){cn.width=nw;cn.height=nh}
    hires=high;
  }
  function loop(stamp){
    if(!running)return;
    request=requestAnimationFrame(loop);
    if(contextLost){old=stamp;return}
    // Keep elapsed time for the next simulation step on high-refresh phones.
    if(mobile&&stamp<nextDraw&&old)return;
    const dialog=document.querySelector('dialog[open]');
    const atCounter=!!dialog?.classList.contains('panel-cash')&&surface.clientWidth>960;
    const desk=serving()&&dialog?.classList.contains('panel-orders');
    const browsing=dialog?.matches('.panel-map,.panel-stall,.panel-detail,.panel-bag');
    if(!onScreen||document.hidden||!scene||dialog){
      if(keys.size||joyId!==null||drag||taps.size)stop();
      if(!onScreen||document.hidden||!scene||(!atCounter&&!desk&&!browsing&&time>=inspectUntil+.47)){old=stamp;return}
    }
    // Software renderers can take several hundred ms per frame. Keep guided
    // trips in real time while bounding individual steps at the doors and racks.
    const guided=(goal||delivery.current&&!delivery.current.manual)&&!keys.size&&joyId===null&&!drag;
    const elapsed=clamp((stamp-(old||stamp-16))/1000,.001,guided?1:.32);
    // Only the simulated world advances faster. Camera input, rendering
    // budgets and HTML media keep their own real-time clocks.
    const dt=simulationTime(watch.current?Math.min(.21,elapsed):elapsed,watch.rate);
    old=stamp;
    const steps=Math.ceil(dt/.09),part=dt/steps;
    for(let i=0;i<steps;i++){
      time+=part;
      if(dialog&&!browsing)continue;
      const px=player.x,pz=player.z;
      if(!dialog)walk(part,part/watch.rate);
      if(!cart.active&&!scene.aisles.free(player)){
        player.x=px;player.z=pz;
        // Detour instead of dropping the selected destination on contact.
        const target=goal?.id==='pay'&&staff()?register:goal?.front;
        if(target){
          const avoid=scene.aisles.spaces().map(p=>({...p,r:Math.min(1.41,dist(player,p)-.001)}))
            .filter(p=>p.r>0&&dist(p,target)>p.r);
          walker.go(target,avoid);
        }
      }
      scene.aisles.step(part,player,crowd.customers);
      if(!dialog&&!goal&&!delivery.current&&area.querySelector('dialog[open]'))break;
      const locked=delivery.current?.locked||(time<receiptUntil?protectedSkus:null);
      const shown=browsing&&displayed?.();
      crowd.step(part,player,shown?.size?(locked?new Set([...locked,...shown]):shown):locked);
      scene.outside.update(part,player,crowd.customers,staff());
    }
    if(watch.current&&!watch.current.visible)watch.set(subject(crowd.customers,watch.current,watch.fans),watch.fans);
    counter.refresh();
    const working=Number(serving());
    reach+=(working-reach)*ease(9.5,dt);
    if(Math.abs(reach-working)<.002)reach=working;
    const active=!!(watch.current||delivery.current||drag||goal||walker.active||time<settle||time<inspectUntil+.42||reach!==working);
    const high=!active;
    if(stamp<nextDraw&&high===hires&&(!dirty||mobile&&quality==='low'&&ren.gpu))return;

    resize(high);
    pose(atCounter);
    updateHint();locate();
    ren.draw(camera,scene.draws,night,lightMotion&&active&&!watch.current?'low':quality,!hires,period===1);
    // Keep the full still-frame resolution and tune only the moving viewport.
    if(quality==='auto'&&active&&dt>0){
      perfTotal+=elapsed;perfCount++;
      if(perfCount>=25||perfTotal>.45&&perfCount>=4){
        const rate=perfCount/perfTotal;
        if(rate<14&&scale<.85)lightMotion=true;
        if(rate>(mobile?26:46)&&scale>=.98)lightMotion=false;
        if(rate<19)scale=Math.max(.58,scale-.2);
        else if(rate<(mobile?23:ren.gpu?42:26))scale=Math.max(.58,scale-.1);
        else if(rate>(mobile?27:ren.gpu?55:38))scale=Math.min(1,scale+.075);
        perfCount=0;perfTotal=0;
      }
    }
    // Watching the aisle with a stationary camera is still an animated
    // view. Cap lightweight phone rendering at about 30 Hz during foot traffic.
    const traffic=ren.gpu&&crowd.customers.some(c=>c.visible&&c.anim>.06);
    nextDraw=stamp+(browsing?100:mobile?(ren.gpu?32:80):active?0:traffic?16:ren.gpu?33:130);
    dirty=false;
  }
  listen(surface.querySelector('[data-sim-speed]'),'change',e=>{
    watch.setRate(Number(e.target.value));
    e.target.blur();
    dirty=true;
  });
  listen(area,'click',e=>{
    const el=e.target.closest('[data-tour],[data-visit],[data-quality],[data-view],[data-time]');
    if(el?.dataset.view){close();selectView(el.dataset.view);return}
    if(el?.dataset.time!==undefined){
      period=Number(el.dataset.time);night=period===2;
      surface.classList.toggle('by-night',night);
      surface.classList.toggle('golden',period===1);
      const btn=area.querySelector('[data-tour=night]');
      btn.title='Thời điểm · '+times[period];btn.setAttribute('aria-label',btn.title);
      btn.setAttribute('aria-pressed',String(period!==0));
      dirty=true;nextPin=0;close();message(times[period],1200);return;
    }
    if(!el)return;
    if(el.dataset.quality){
      const option=qualityOptions.find(([value])=>value===el.dataset.quality);
      if(!option)return;
      quality=option[0];scale=1;perfCount=0;perfTotal=0;lightMotion=false;
      try{localStorage.setItem(graphicsKey,mobile&&quality==='ultra'?'low':quality)}catch{}
      close();dirty=true;message('Hình ảnh · '+option[1]);return;
    }
    if(el.dataset.visit){close();visit(destinations.find(b=>b.id===el.dataset.visit));}
    else toggle(el.dataset.tour);
  });
  listen(window,'keydown',e=>{
    if(!onScreen||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select'))return;
    const key=e.key.toLowerCase();
    if(key==='escape'&&media.open){media.show(false);return}
    if(['pageup','pagedown','home'].includes(key)){
      e.preventDefault();
      if(aerial)setOverview(false);
      if(angles.current)leaveView();
      if(watch.current)toggle('return');
      if(key==='home'){look.tilt=first?.155:.257;dirty=true;return}
    }
    if(key==='shift')keys.add(key);
    else if(['w','a','s','d','arrowup','arrowleft','arrowright','arrowdown','j','l','pageup','pagedown'].includes(key)){
      if(angles.current)leaveView();
      if(watch.current)toggle('return');
      e.preventDefault();if(!e.repeat)taps.set(key,time+.079);keys.add(key);
    }else if(!e.repeat){
      if(key==='escape'){if(angles.current)leaveView();else if(watch.current)toggle('return');else if(aerial)setOverview(false);else if(delivery.current)toggle('abort');else{if(!walker.walkingTo)expanded(false);stop()}}
      else if(['t','g','e','m','c','r','f','v','k','?'].includes(key))toggle(({t:'tv',g:'trolley',k:'watch',v:'overview',e:'use',m:'map',c:'camera',r:'reset',f:'expand','?':'help'})[key]);
    }
  });
  listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()));listen(window,'blur',stop);
  listen(document,'visibilitychange',()=>{old=0;if(document.hidden)stop()});
  listen(cn,'pointerdown',e=>{
    if(drag||e.button!==0||watch.current)return;cn.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:angles.current?angles.drag.az:look.yaw,tilt:angles.current?angles.drag.tilt:look.tilt,moved:false};
  });
  listen(cn,'pointermove',e=>{
    if(!drag&&e.pointerType==='mouse'){
      cn.style.cursor=scene&&!delivery.current&&!watch.current&&hitTest(e.clientX,e.clientY)?'pointer':'';
      return;
    }
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>4)drag.moved=true;
    if(!drag.moved)return;
    if(angles.current){
      angles.orbit(drag.angle-dx*.006,drag.tilt+dy*.0032);dirty=true;settle=time+.4;return;
    }
    look.yaw=drag.angle-dx*(e.pointerType==='touch'?.009:.0068);
    const speed=clamp(3.25/surface.clientHeight,.0042,.0075);
    look.tilt=limitTilt(drag.tilt+dy*speed,first);
    dirty=true;
  });
  listen(cn,'pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved&&scene)pick(e.clientX,e.clientY);
    drag=null;dirty=true;
  });
  listen(cn,'lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null});
  listen(cn,'wheel',e=>{
    if(angles.current&&!e.ctrlKey){
      e.preventDefault();angles.wheel(e.deltaY||e.deltaX);dirty=true;settle=time+.4;return;
    }
    if(watch.current||first||e.ctrlKey||(!e.shiftKey&&!document.body.classList.contains('tour-expanded')))return;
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
  listen(area.querySelector('#tour-dialog'),'close',()=>{dirty=true;scanUntil=0});
  listen(cn,'webglcontextlost',e=>{e.preventDefault();contextLost=true;if(running)message('Đang khôi phục đồ họa…',0)});
  listen(cn,'webglcontextrestored',()=>{contextLost=false;old=0;if(running&&(scene||construction)){
    ren?.dispose();ren=renderer(cn);if(scene)ren.attach?.(scene.roster);
    dirty=true;notice.hidden=true;
  }});
  const observer=new ResizeObserver(()=>dirty=true);observer.observe(surface);
  function sync(){
    media.syncRole();
    leaveView();if(watch.current)watch.set(null);
    const prev={x:player.x,z:player.z};
    if(staff())cart.release();
    syncCart();
    walker.setStaff(staff());
    if(dist(prev,player)>.1){
      goal=null;serviceView=0;reach=0;
      look.x=player.x;look.z=player.z;
      look.yaw=yaw=0;look.tilt=tilt=.257;
    }
    stationState();journal.hidden=!staff();refreshBadges();
    area.querySelector('#tour-bag b').textContent=cartCount();dirty=true;
  }
  function failure(){
    surface.querySelector('.tour-wait').innerHTML='<strong>Chưa mở được không gian 3D.</strong><a href="?quality=low">Thử lại ở chế độ Mượt</a><button data-tour="map">Chọn quầy hàng</button>';
  }
  let construction;
  function launch(){
    if(!running)return;
    if(contextLost){request=requestAnimationFrame(launch);return}
    try{
      if(!construction){
        ren=renderer(cn);
        construction=marketSteps(products,photos,ren.gpu);
      }
      const step=construction.next();
      if(!step.done){
        surface.querySelector('.tour-wait').lastChild.textContent=step.value;
        request=requestAnimationFrame(launch);
        return;
      }
      scene=step.value;construction=null;photos.clear();
      media.attach(scene.tv.pic);ren.attach?.(scene.roster);sync();reset(true);
      time=1;resize(true);pose();updateHint();locate();ren.draw(camera,scene.draws,night,quality,!hires,period===1);
      surface.querySelector('.tour-wait').hidden=true;
      if(mobile)surface.dispatchEvent(new Event('market-ready',{bubbles:true}));
      request=requestAnimationFrame(loop);
    }catch(e){construction=null;photos.clear();ren?.dispose();ren=null;scene=null;console.error(e);failure()}
  }
  // Canvas labels are baked once. Request every local subset before painting.
  const glyphs=['Thực phẩm sạch • NƯỚC ÉP | 4°C · SỮA TƯƠI · Kính chào quý khách · Đã thanh toán ₫ · NƯỚC NGỌT · SỮA HỘP · Có ga · Sữa gạo · Sữa vani · Soda đào · Soda dứa',
    ...booths.map(b=>b.name),...products.map(p=>p.name)].join(' ').normalize('NFC');
  const fonts=['700 32px "Playfair Display"','700 26px Inter','500 26px Inter'].map(
    font=>document.fonts?.load(font,glyphs).catch(()=>null));
  // Local poster photos are optional. A slow image never blocks the entrance.
  const photos=new Map();
  // The two front lightboxes need real photos. Small mobile shelf tags
  // use the illustrated mark rather than decoding the whole catalog.
  const ids=mobile?['cam-sanh','ca-chua']:[...new Set(booths.filter(b=>b.category&&!b.chilled)
    .flatMap(b=>shelfProducts(b.id).map(s=>s.toLowerCase())))];
  const posters=ids.map(id=>new Promise(done=>{
    const photo=new Image();
    photo.onload=()=>{if(!scene&&running)photos.set(id,photo);done()};
    photo.onerror=()=>done();
    photo.src=productPhoto(id.toUpperCase());
  }));
  Promise.all([
    Promise.race([Promise.all(posters),new Promise(done=>setTimeout(done,1000))]),
    Promise.race([Promise.all(fonts),new Promise(done=>setTimeout(done,mobile?900:3500))])
  ])
    .then(()=>requestAnimationFrame(()=>requestAnimationFrame(launch)));
  function updateProducts(list){
    products=list;refreshBadges();
    if(scene)scene.updatePrices(list,pic=>ren.invalidate(pic));
    dirty=true;
  }
  return {sync,visit,scan,updateProducts,stop,message,load,restartCrowd,busy:()=>!!delivery.current,
    dispose(){crowd.dispose();document.body.classList.remove('tour-expanded');running=false;cancelAnimationFrame(request);events.abort();media.dispose();observer.disconnect();visibility.disconnect();clearTimeout(timer);ren?.dispose()}};
}
