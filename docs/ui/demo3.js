import {mobile} from './device3.js?v=20261226-aisle12';
import {createAudit} from './audit3.js?v=20261226-aisle12';
import {booths,dock} from './plan3.js?v=20261226-aisle12';
import { createPractice } from './store3.js?v=20261226-aisle12';
import { createTour, tourView } from './tour3.js?v=20261226-aisle12';
import { esc, ico, money } from './kit.js?v=20261212-2';

const labels = {pending:'Chờ xác nhận', confirmed:'Đang chuẩn bị', completed:'Đã giao', cancelled:'Đã hủy'};
const paymentName = {cash:'Tiền mặt',card:'Thẻ mô phỏng'};
const code = order => 'M' + String(order.id).padStart(3,'0');
import {productPhoto} from './assortment3.js?v=20261226-aisle12';
const photo = p => `<img src="${productPhoto(p.sku)}" alt="${esc(p.name)}">`;
const action = (id,text,style='shop-primary') => `<button class="${style}" data-demo="${id}">${text}</button>`;
const demoNote = '<p class="demo-note">Đây là đơn thử. Không thu tiền hoặc giao hàng thật.</p>';

function practice(){
  try { return createPractice(window.sessionStorage); }
  catch { return createPractice(); }
}

export function mountDemo(slot){
  const standalone = slot.hasAttribute('data-standalone');
  const events = new AbortController();
  let store = practice();
  let tour, panel, booth, focusBefore, displayed, payment='cash';
  const buyer = () => store.role === 'buyer';
  slot.innerHTML = tourView(standalone);
  const find = s => slot.querySelector(s);
  const dialog = find('#tour-dialog');
  function close(){
    if(dialog.open)dialog.close();
    panel='';displayed=null;
    focusBefore?.focus({preventScroll:true});
  }
  function popup(kind,title,body){
    const scrollBox = dialog.querySelector('.stall-lines');
    const pos = kind===panel ? scrollBox?.scrollTop : 0;
    if(!dialog.open){
      tour?.stop();
      focusBefore=document.activeElement;
    }
    panel=kind;
    dialog.className='shop-dialog panel-'+kind;
    dialog.innerHTML=`<div class="shop-dialog-head"><h2 id="tour-dialog-title">${esc(title)}</h2>
      <button class="icon-btn" data-demo="close" aria-label="Đóng" autofocus>${ico('close',20)}</button></div>${body}`;
    // Keep just the products on screen stable while other aisles stay active.
    displayed=new Set([...dialog.querySelectorAll('[data-sku]')].map(el=>el.dataset.sku));
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    if(pos && dialog.querySelector('.stall-lines'))dialog.querySelector('.stall-lines').scrollTop=pos;
  }
  function sync(stock=false){
    for(const b of slot.querySelectorAll('[data-role]'))b.setAttribute('aria-pressed',String(b.dataset.role===store.role));
    find('#tour-bag').hidden=!buyer();
    find('#tour-stock').hidden=buyer();
    const active=store.orders.filter(o=>['pending','confirmed'].includes(o.status)).length;
    const badge=find('#tour-orders b');
    badge.hidden=!active;
    badge.textContent=active;
    find('#tour-orders span').textContent=buyer()?'Đơn thử':'Xử lý đơn';
    if(stock)tour.updateProducts(store.products);
    tour.sync();
  }
  let preferred;
  const audit=createAudit({dialog,popup,close,store:()=>store,tour:()=>tour,photo,sync});
  dialog.addEventListener('input',e=>{
    if(e.target.hasAttribute('data-field'))audit.refresh();
  },{signal:events.signal});
  function changeRole(role){
    if(tour.busy())return;
    preferred=null;
    if(store.role===role || !store.switchRole(role))return;
    tour.stop();
    sync();
    tour.message(buyer()?'Người mua · Chọn món ở các quầy':'Nhập hàng ở cửa sau hoặc vào quầy thu ngân');
  }
  function buttons(p){
    const sku=p.sku,name=esc(p.name);
    if(!buyer())return `<button data-demo="request" data-sku="${sku}" class="demo-restock" aria-label="Lấy ${name} từ xe" ${store.room(sku)?'':'disabled'}>${ico('plus',19)}</button>`;
    if(!p.qty)return `<button class="add-food" data-demo="add" data-sku="${sku}" aria-label="Thêm ${name} vào giỏ thử" ${p.available?'':'disabled'}>${ico('plus',21)}</button>`;
    return `<div class="stepper">
      <button data-demo="less" data-sku="${sku}" aria-label="Bớt ${name}">${ico(p.qty===1?'trash':'minus',16)}</button>
      <b>${p.qty}</b><button data-demo="add" data-sku="${sku}" aria-label="Thêm ${name}" ${p.qty>=p.available?'disabled':''}>${ico('plus',16)}</button>
    </div>`;
  }
  function item(p,inCart=false){
    const detail=inCart?money(p.price)+' × '+p.qty:p.available?'Còn '+p.available:'Hết hàng';
    return `<div class="stall-item">
      <button class="stall-photo" data-demo="detail" data-sku="${p.sku}" aria-label="Xem ảnh ${esc(p.name)}">${photo(p)}</button>
      <div><button class="stall-name" data-demo="detail" data-sku="${p.sku}">${esc(p.name)}</button>
        <small>${esc(p.unit)} · ${detail}</small>
        <strong>${money(p.price*(inCart?p.qty:1))}</strong></div>
      ${buttons(p)}</div>`;
  }
  function showBooth(b,task){
    if(b.id==='dock'){
      if(buyer()||tour.busy())return;
      const choice=preferred;preferred=null;
      return audit.receive(choice);
    }
    if(task&&!buyer())return audit.count(b,task.receipt);
    if(b.id==='pay')return buyer()?checkout(true):orders();
    booth=b;
    const list=store.products.filter(p=>p.category===b.category);
    popup('stall',(b.chilled?'Tủ lạnh · ':'Quầy ')+b.name,`
      ${buyer()?'':'<p class="demo-note">Chọn dấu + để lấy hàng tại xe hoặc kiểm kê tất cả các mặt hàng trên kệ.</p>'}
      <div class="stall-lines">${list.map(p=>item(p)).join('')}</div>
      <div class="stall-bottom">
        ${buyer()?action('close','Đi tiếp','shop-link'):'<button class="shop-link" data-op="count" data-booth="'+b.id+'">Kiểm kê</button>'}
        ${buyer()?action('cart',ico('basket',18)+' Giỏ thử ('+store.count()+')'+(store.count()?' · '+money(store.total()):'')):action('request','Ra xe nhập hàng')}
      </div>`);
  }
  let fromCart=false;
  function detail(p){
    if(panel!=='detail')fromCart=panel==='bag';
    popup('detail',p.name,`<div class="practice-box">
      <div class="demo-photo">${photo(p)}</div>
      <div class="stall-item"><div><small>${esc(p.unit)} · Còn ${p.available}</small><strong>${money(p.price)}</strong></div>
        ${buttons(p)}</div>
      ${action(fromCart?'cart':'stall',fromCart?'Về giỏ thử':'Quay lại quầy')}
    </div>`);
  }
  function cart(){
    if(!store.count())return popup('bag','Giỏ thử',`<div class="practice-box empty-demo">
      ${ico('basket',36)}<b>Giỏ thử đang trống</b><p>Chọn một quầy để thêm món.</p>
      <button class="shop-primary" data-tour="map">Chọn quầy hàng</button>${action('close','Đi tiếp','quiet')}</div>`);
    popup('bag','Giỏ thử ('+store.count()+')',`<div class="stall-lines">${store.cart().map(p=>item(p,true)).join('')}</div>
      <div class="practice-box cart-review">
        <div class="counter-total">Tổng cộng <strong>${money(store.total())}</strong></div>
        ${action('review','Thanh toán thử '+ico('right',17))}
        <button class="quiet" data-visit="pay">${ico('map',16)} Đi đến quầy thanh toán</button>
      </div>`);
  }
  function checkout(counter=false){
    if(!buyer())return;
    if(!store.count())return popup('cash','Quầy thanh toán',`<div class="practice-box">
      <p>Giỏ thử đang trống. Bạn muốn chọn món ở quầy nào?</p>
      <button class="shop-primary" data-tour="map">Chọn quầy hàng</button>${action('orders','Xem đơn thử','quiet')}</div>`);
    popup(counter?'cash':'review','Thanh toán thử',`<div class="practice-box">
      <div class="demo-lines">${store.cart().map(p=>`<div><span>${p.qty} × ${esc(p.name)}</span><b>${money(p.price*p.qty)}</b></div>`).join('')}</div>
      <div class="counter-total">Tổng cộng<strong>${money(store.total())}</strong></div>
      <div class="payment-options" role="group" aria-label="Hình thức thanh toán thử">
        ${Object.entries(paymentName).map(([k,s])=>`<button data-demo="method" data-payment="${k}" aria-pressed="${k===payment}">${ico(k==='cash'?'cash':'wallet',19)}${s}</button>`).join('')}
      </div>
      ${demoNote}
      ${action('submit','Đặt đơn thử · '+money(store.total()))}
      ${action('cart','Sửa giỏ thử','quiet')}
    </div>`);
  }
  function receipt(order){
    popup('success','Đã đặt đơn thử',`<div class="practice-box demo-receipt">
      ${ico('checkCircle',45)}<h3>Đơn ${code(order)} · ${money(order.total)}</h3>
      <p>${paymentName[order.payment]} · Chờ người bán xác nhận</p>
      ${demoNote}
      ${action('switch-orders','Đổi sang người bán để xử lý')}
      ${action('close','Tiếp tục đi chợ','quiet')}
    </div>`);
  }
  function orderCard(o){
    const todo=['pending','confirmed'].includes(o.status);
    const step=o.status==='pending'?'confirmed':'completed';
    return `<article class="demo-order"><header><b>${code(o)}</b><span data-status="${o.status}">${labels[o.status]}</span></header>
      <div class="demo-lines">${o.lines.map(line=>`<div><span>${line.qty} × ${esc(store.product(line.sku).name)}</span><b>${money(line.qty*line.price)}</b></div>`).join('')}</div>
      <div class="counter-total">${paymentName[o.payment]}<strong>${money(o.total)}</strong></div>
      ${!buyer()&&todo?`<div class="demo-steps">
        <button class="shop-link" data-demo="process" data-id="${o.id}" data-step="cancelled">Hủy đơn</button>
        <button class="shop-primary" data-demo="process" data-id="${o.id}" data-step="${step}">${step==='confirmed'?'Xác nhận đơn':'Hoàn tất giao hàng'}</button></div>`:''}
      </article>`;
  }
  function orders(){
    const list=[...store.orders].reverse();
    popup('orders',buyer()?'Đơn thử của tôi':'Xử lý đơn thử',`
      ${list.length?`<div class="stall-lines">${list.map(orderCard).join('')}</div>`:
        `<div class="practice-box empty-demo">${ico('receipt',36)}<b>Chưa có đơn thử</b>
        <p>Vào vai người mua, chọn món rồi đặt đơn để thử quy trình bán hàng.</p></div>`}
      <div class="practice-box demo-end">
        ${list.length?action('switch-orders',buyer()?'Chuyển sang người bán':'Xem đơn với vai người mua'):
          buyer()?'<button class="shop-primary" data-tour="map">Chọn quầy hàng</button>':action('go-buyer','Chuyển sang người mua')}
        ${action('reset-check','Đặt lại phiên trải nghiệm','quiet')}
      </div>`);
  }
  function handle(event){
    const op=event.target.closest('button[data-op]');
    if(op)return audit.handle(op);
    const btn=event.target.closest('button[data-demo],button[data-role]');
    if(!btn||btn.disabled)return;
    const {demo,sku,role,id,step}=btn.dataset;
    if(role)return changeRole(role);
    if(tour.busy()&&demo!=='close')return;
    switch(demo){
      case 'close':return close();
      case 'orders':return orders();
      case 'switch-orders':changeRole(buyer()?'seller':'buyer');return orders();
      case 'go-buyer':close();return changeRole('buyer');
      case 'cart':return cart();
      case 'stall':return showBooth(booth);
      case 'detail':return detail(store.product(sku));
      case 'request':
        if(buyer())return;
        preferred=sku?store.product(sku):booth;
        close();return tour.visit(dock);
      case 'add': case 'less':{
        if(!store.change(sku,demo==='add'?1:-1))return;
        sync();
        const keep=dialog.querySelector('.stall-lines')?.scrollTop;
        if(panel==='bag')cart();
        else if(panel==='detail')detail(store.product(sku));
        else showBooth(booth);
        const next=dialog.querySelector('[data-demo="'+demo+'"][data-sku="'+sku+'"]');
        if(next&&!next.disabled)next.focus({preventScroll:true});
        const sc=dialog.querySelector('.stall-lines');
        if(keep&&sc)sc.scrollTop=keep;
        return;
      }
      case 'review':return checkout();
      case 'method':
        payment=btn.dataset.payment;
        for(const b of dialog.querySelectorAll('[data-payment]'))b.setAttribute('aria-pressed',String(b===btn));
        return;
      case 'submit':{
        const order=store.checkout(payment);
        if(order){sync(true);receipt(order)}
        return;
      }
      case 'process':
        if(store.process(Number(id),step)){sync(true);orders()}
        return;
      case 'reset-check':return popup('reset','Đặt lại trải nghiệm?',`<div class="practice-box">
        <p>Giỏ, đơn thử và nhật ký nhập bán của tab này sẽ được xóa. Kho thử sẽ trở về số lượng ban đầu.</p>
        ${action('reset','Đặt lại phiên thử')}${action('orders','Quay lại','quiet')}</div>`);
      case 'reset':
        store.reset();tour.restartCrowd();payment='cash';sync(true);close();tour.message('Đã tạo phiên thử mới');return;
    }
  }
  tour=createTour({displayed:()=>displayed,practice:()=>store,products:store.products,close,interact:showBooth,cartCount:()=>store.count(),popup,role:()=>store.role});
  sync();
  slot.addEventListener('click',handle,{signal:events.signal});
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()},{signal:events.signal});
  if(standalone)window.addEventListener('pageshow',e=>{
    if(e.persisted){store=practice();tour.restartCrowd();close();sync(true)}
  },{signal:events.signal});
  return {dispose(){events.abort();tour.dispose()}};
}

const standalone=document.querySelector('#market-3d[data-standalone]');
function startStandalone(slot){
  if(!mobile)return mountDemo(slot);
  // A killed Safari tab may reload without pagehide. Break the retry loop
  // before creating another graphics context. Explicit navigation clears it.
  const key='ktp-market-start-v1';
  const safe=new URLSearchParams(location.search).get('quality')==='low';
  let previous;
  try{previous=JSON.parse(sessionStorage.getItem(key))}catch{}
  function clear(){try{sessionStorage.removeItem(key)}catch{}}
  if(previous?.time>Date.now()-120000&&(!safe||previous.safe)){
    slot.innerHTML='<section class="tour-recovery"><strong>Lần mở siêu thị 3D trước bị gián đoạn.</strong><a href="?quality=low">Mở lại ở chế độ Mượt</a><a href="/thuc-pham-sach/">Về cửa hàng</a></section>';
    slot.addEventListener('click',clear,{once:true});
    return;
  }
  try{sessionStorage.setItem(key,JSON.stringify({time:Date.now(),safe}))}catch{}
  window.addEventListener('pagehide',clear,{once:true});
  slot.addEventListener('market-ready',()=>setTimeout(clear,6000),{once:true});
  return mountDemo(slot);
}
if(standalone)startStandalone(standalone);
