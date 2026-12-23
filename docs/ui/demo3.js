import {booths,dock} from './plan3.js?v=20261223-market3';
import { createPractice } from './store3.js?v=20261223-market3';
import { createTour, tourView } from './tour3.js?v=20261223-market3';
import { esc, ico, money } from './kit.js?v=20261212-2';

const labels = {pending:'Chờ xác nhận', confirmed:'Đang chuẩn bị', completed:'Đã giao', cancelled:'Đã hủy'};
const paymentName = {cash:'Tiền mặt',card:'Thẻ mô phỏng'};
const code = order => 'M' + String(order.id).padStart(3,'0');
const photo = p => `<img src="${new URL('../food/'+p.sku.toLowerCase()+'.webp',import.meta.url).href}" alt="${esc(p.name)}">`;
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
  let tour, panel, booth, focusBefore, payment='cash';
  const buyer = () => store.role === 'buyer';
  slot.innerHTML = tourView(standalone);
  const find = s => slot.querySelector(s);
  const dialog = find('#tour-dialog');
  function close(){
    if(dialog.open)dialog.close();
    panel='';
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
  let preferred,manifest,chosen;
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
  function showBooth(b){
    if(b.id==='dock')return receive();
    if(b.id==='pay')return buyer()?checkout(true):orders();
    booth=b;
    const list=store.products.filter(p=>p.category===b.category);
    popup('stall',(buyer()?'Quầy ':'Tồn tại quầy · ')+b.name,`
      ${buyer()?'':'<p class="demo-note">Chọn dấu + để ra xe nhận hàng cho quầy này.</p>'}
      <div class="stall-lines">${list.map(p=>item(p)).join('')}</div>
      <div class="stall-bottom">
        ${action('close','Đi tiếp','shop-link')}
        ${buyer()?action('cart',ico('basket',18)+' Giỏ thử ('+store.count()+')'+(store.count()?' · '+money(store.total()):'')):action('request','Ra xe nhập hàng')}
      </div>`);
  }
  function receive(){
    if(buyer()||tour.busy())return;
    const rows=booths.filter(b=>b.category);
    const b=rows.find(b=>b.category===preferred?.category)||rows[0];
    chosen=b;
    const sku=preferred?.sku;preferred=null;
    manifest=new Map();
    popup('receive','Nhập hàng từ xe',`
      <div class="unload-top"><div><b>Cửa sau</b><span>Xe 29C · 0201</span></div>
      <button data-demo="log">Nhật ký</button></div>
      <div class="unload-choose"><label for="section-3">Quầy nhận</label>
      <select id="section-3">${rows.map(row=>`<option value="${row.id}" ${row===b?'selected':''}>${esc(row.name)}</option>`).join('')}</select></div>
      <div class="stall-lines" id="unload-lines"></div>
      <div class="unload-foot">
        <p id="load-total" aria-live="polite"></p>
        <button class="shop-primary" data-demo="load">Nhận thùng và đưa lên quầy</button>
      </div>`);
    function list(initial){
      manifest.clear();
      find('#unload-lines').innerHTML=store.products.filter(p=>p.category===chosen.category).map(p=>{
        const max=store.room(p.sku),qty=initial===p.sku&&max?1:0;
        if(qty)manifest.set(p.sku,qty);
        return `<div class="unload-item">${photo(p)}<div><b>${esc(p.name)}</b>
        <small>${esc(p.unit)}</small><small data-after="${p.sku}">Trên kệ ${p.available}</small></div>
        <div class="count-3"><button data-demo="adjust" data-sku="${p.sku}" data-delta="-1" aria-label="Bớt ${esc(p.name)}">−</button>
        <input type="number" inputmode="numeric" min="0" max="${max}" step="1" data-qty="${p.sku}" aria-label="Số lượng ${esc(p.name)}" value="${qty}" ${max?'':'disabled'}>
        <button data-demo="adjust" data-delta="1" data-sku="${p.sku}" aria-label="Thêm ${esc(p.name)}">+</button></div></div>`;
      }).join('');
      find('#unload-lines').scrollTop=0;
      refresh();
    }
    list(sku);
    find('#section-3').onchange=e=>{chosen=rows.find(row=>row.id===e.target.value);list()};
    find('#unload-lines').oninput=refresh;
  }
  function refresh(){
    let count=0,bad=false;
    manifest.clear();
    for(const input of dialog.querySelectorAll('[data-qty]')){
      const sku=input.dataset.qty,n=input.valueAsNumber,p=store.product(sku),max=store.room(sku);
      const valid=Number.isSafeInteger(n)&&n>=0&&n<=max;
      input.setAttribute('aria-invalid',String(!valid));
      input.previousElementSibling.disabled=valid&&n===0;
      input.nextElementSibling.disabled=!max||valid&&n>=max;
      const detail=find('[data-after="'+sku+'"]');
      detail.textContent=!valid?'Nhập số nguyên từ 0 đến '+max:!max?'Đã đầy kệ':'Trên kệ '+p.available+(n?' → '+(p.available+n):'');
      if(!valid)bad=true;
      if(valid&&n){manifest.set(sku,n);count+=n}
    }
    find('#load-total').textContent=bad?'Kiểm tra các ô số lượng được đánh dấu.':count?
      count+' đơn vị · Cộng vào tồn khi đặt lên quầy '+chosen.name:'Chọn số lượng cho một hoặc nhiều mặt hàng cùng quầy.';
    find('[data-demo=load]').disabled=bad||!count;
  }
  function log(){
    if(buyer())return;
    const rows=[...store.ledger].reverse();
    popup('log','Nhật ký siêu thị',`
      <div class="unload-top"><div><b>${store.sales} lượt khách tự mua</b><span>${money(store.revenue)} · Doanh thu mô phỏng</span></div></div>
      <div class="stall-lines">${rows.length?rows.map(e=>`<article class="journal">
      <header><b>${e.type==='in'?'Phiếu nhập':'Khách thanh toán'} #${e.id}</b>
      <small>${new Date(e.time).toLocaleTimeString('vi-VN')}</small></header>
      ${e.lines.map(l=>`<div><span>${esc(store.product(l.sku).name)}</span><b>${e.type==='in'?'+':'−'}${l.qty}</b>${e.type==='in'?`<small>Kệ ${l.before} → ${l.after}</small>`:''}</div>`).join('')}</article>`).join(''):'<p class="practice-box">Chưa có giao dịch trong ca này.</p>'}</div>
      <div class="unload-foot"><p>60 giao dịch gần nhất trong tab này. Đơn bạn tự đặt nằm ở mục Xử lý đơn.</p>${action('close','Trở lại siêu thị')}</div>`);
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
      case 'log':return log();
      case 'request':
        if(buyer())return;
        preferred=sku?store.product(sku):booth;
        close();return tour.visit(dock);
      case 'adjust':{
        if(panel!=='receive'||buyer())return;
        const field=find('[data-qty="'+sku+'"]');
        field.value=Math.max(0,Math.min(store.room(sku),Math.trunc(field.valueAsNumber||0)+Number(btn.dataset.delta)));
        refresh();return;
      }
      case 'load':{
        if(panel!=='receive'||buyer())return;
        refresh();
        if(btn.disabled)return;
        const lines=Array.from(manifest,([sku,qty])=>({sku,qty}));
        if(!tour.load(lines)){find('#load-total').textContent='Chưa thể nhận thùng. Hãy quay lại xe ở cửa sau.';return}
        close();return;
      }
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
  tour=createTour({practice:()=>store,products:store.products,close,interact:showBooth,cartCount:()=>store.count(),popup,role:()=>store.role});
  sync();
  slot.addEventListener('click',handle,{signal:events.signal});
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()},{signal:events.signal});
  if(standalone)window.addEventListener('pageshow',e=>{
    if(e.persisted){store=practice();tour.restartCrowd();close();sync(true)}
  },{signal:events.signal});
  return {dispose(){events.abort();tour.dispose()}};
}

const standalone=document.querySelector('#market-3d[data-standalone]');
if(standalone)mountDemo(standalone);
