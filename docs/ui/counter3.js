// The ticket is a live view of a single physical basket. It never creates
// a practice order or edits stock. Only the simulation can settle a sale.
import {esc,ico,money} from './kit.js?v=20261212-2';
import {productPhoto} from './assortment3.js?v=20261226-aisle12';
import {scannedAmount} from './timing3.js?v=20261226-aisle12';

export function counterView(){
  return `<section class="till-card" aria-label="Kiểm đồ tại quầy" hidden>
    <div class="till-head">
      <div aria-live="polite"><strong></strong><small></small></div>
      <button data-tour="basket-check" aria-controls="till-lines" aria-expanded="false">${ico('basket',17)} Kiểm đồ</button>
    </div>
    <div id="till-lines" hidden></div>
    <div class="till-foot">
      <div><small></small><strong></strong></div>
      <button data-tour="item-check" aria-keyshortcuts="E"></button>
    </div>
  </section>`;
}

export function basketRows(c){
  return c.items.map((item,i)=>{
    const status=i<c.scanned?'Đã quét':i===c.scanned?'Cần quét':'Chờ quét';
    return `<div class="till-line" data-checked="${i<c.scanned}" ${i===c.scanned?'aria-current="step"':''}>
      <img width="34" height="34" src="${esc(productPhoto(item.sku))}" alt="">
      <div><b>${esc(item.name)}</b><small>1 × ${esc(item.unit)} · ${status}</small></div>
      <strong>${money(item.price)}</strong>
    </div>`;
  }).join('');
}

export function createCounter(surface,crowd,enabled){
  const card=surface.querySelector('.till-card');
  const find=s=>card.querySelector(s);
  const head=find('.till-head strong'),sub=find('.till-head small');
  const toggle=find('[data-tour="basket-check"]'),action=find('[data-tour="item-check"]');
  const lines=find('#till-lines'),foot=find('.till-foot'),amount=find('.till-foot strong'),label=find('.till-foot small');
  let previous=null,stamp='',prompt=null,expanded=false,last='',lastTap=-Infinity;
  function refresh(){
    if(!enabled()){
      if(!card.hidden){
        card.hidden=true;stamp='';prompt=null;previous=null;last='';
        lines.replaceChildren();
      }
      return;
    }
    const q=crowd().queue,person=q[0]?.stage==='pay'?q[0]:null;
    const next=crowd().pending();
    const key=person?person.visit+'/'+person.scanned+'/'+q.length:q.length+'/'+last;
    if(!card.hidden&&previous===person&&stamp===key&&prompt===next)return;
    if(person!==previous)expanded=!!person&&surface.clientWidth>=970&&surface.clientHeight>=480;
    previous=person;stamp=key;prompt=next;
    card.hidden=false;toggle.hidden=foot.hidden=!person;
    if(!person){
      head.textContent=last||'Quầy đang mở';
      sub.textContent=q.length?'Khách đang đến quầy · '+q.length+' người':'Đang chờ khách tiếp theo';
      lines.hidden=true;lines.replaceChildren();
      return;
    }
    const {id,scanned,items,kit}=person;
    const name='Khách '+String(id+1).padStart(2,'0')+(kit?' · MU '+kit.number:'');
    const total=items.reduce((n,p)=>n+p.price,0);
    head.textContent=name+' · '+scanned+'/'+items.length+' món';
    sub.textContent=(q.length>1?(q.length-1)+' khách chờ · ':'')+'Tổng '+money(total);
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.lastChild.textContent=expanded?' Thu gọn':' Kiểm đồ';
    lines.hidden=!expanded;
    if(expanded)lines.innerHTML=basketRows(person);
    const item=items[scanned];
    label.textContent=item?'Đã quét '+money(scannedAmount(person)):'Tổng thanh toán';
    amount.textContent=item?item.name:money(total);
    action.disabled=!prompt;
    action.textContent=item?(prompt?'Quét món':'Đang quét…'):(prompt?'Thu tiền':'Đang thu…');
    action.setAttribute('aria-label',action.textContent+' · '+(item?item.name+' · '+money(item.price):money(total)));
    if(item){
      const price=document.createElement('span');
      price.textContent=money(item.price);action.append(price);
    }
  }
  return {refresh,
    expand(){
      if(!enabled()||!previous)return;
      expanded=!expanded;stamp='';refresh();
    },
    advance(){
      const now=performance.now();
      if(!enabled()||!prompt||now-lastTap<300)return;
      if(crowd().confirm(prompt))lastTap=now;
      refresh();
    },
    receipt(receipt){
      if(!previous||!receipt)return;
      last='Đã thu '+money(scannedAmount(previous))+' · Phiếu #'+receipt.id;
    }
  };
}
