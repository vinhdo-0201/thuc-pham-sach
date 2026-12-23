import {booths} from './plan3.js?v=20261223-inspect1';
import {esc,ico,money} from './kit.js?v=20261212-2';
import {reconcile,reasons,valid} from './checks3.js?v=20261223-inspect1';

const racks=booths.filter(b=>b.category);
const total=(rows,key='qty')=>rows.reduce((sum,r)=>sum+r[key],0);
const signed=n=>n>0?'+'+n:String(n);
const stamp=e=>new Date(e.time).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
const code=e=>'#'+String(e.id).padStart(3,'0');
const tag=(label,tone='')=>`<span class="inspect-tag ${tone}">${label}</span>`;
const button=(op,label,group='op-sub',attrs='')=>`<button class="${group}" data-op="${op}" ${attrs}>${label}</button>`;
const next=(op,text)=>button(op,text+' '+ico('arrow',17),'shop-primary');
const back=op=>button(op,'Quay lại','op-back');
const mid=html=>`<div class="op-body">${html}</div>`;
const footer=(actions,text='')=>`<footer class="op-foot"><p role="status">${text}</p><div>${actions}</div></footer>`;
const select=(id,title)=>`<label class="op-select"><span>${title}</span><select aria-label="${title}">${racks.map(b=>
  `<option value="${b.id}" ${b.id===id?'selected':''}>${b.name}</option>`).join('')}</select></label>`;
function field(p,key,name,value,max=9999,min=0){
  return `<input data-field="${key}" type="number" min="${min}" max="${max}" step="1"
    inputmode="numeric" placeholder="–" aria-label="${name} ${esc(p.name)}" value="${value}">`;
}
function route(n){
  return `<div class="op-steps" aria-label="Các bước nhập hàng">${['Phiếu giao','Kiểm hàng','Xác nhận'].map((s,i)=>
    `<span ${i===n?'aria-current="step"':''} class="${i<n?'done':''}"><i>${i<n?ico('check',13):i+1}</i>${s}</span>`).join('')}</div>`;
}
const info=(name,icon,sub)=>`<div class="op-info">${ico(icon,24)}<div><b>${name}</b><small>${sub}</small></div></div>`;
const summary=entries=>`<div class="op-metrics">${entries.map(([name,value])=>`<div><small>${name}</small><strong>${value}</strong></div>`).join('')}</div>`;
function detail(r){
  return [r.short&&'Thiếu '+r.short,r.damaged&&'Hỏng '+r.damaged,r.extra&&'Trả dư '+r.extra].filter(Boolean).join(' · ');
}
export function createAudit({dialog,popup,close,store,tour,photo,sync}){
  let booth,items,draft,rows,ticket,sheet,results,mode,filter='pending';
  const find=s=>dialog.querySelector(s);
  const product=sku=>store().product(sku);
  const panel=(kind,title,body)=>{mode=kind;popup(kind,title,body)};
  const note=(label,invalid=false)=>{
    const el=find('.op-foot p');el.textContent=label;el.classList.toggle('warn',invalid);
  };
  const targets=()=>[...dialog.querySelectorAll('[data-item]')];
  const rowName=(p,line)=>`<div class="op-name">${photo(p)}<div><b>${esc(p.name)}</b><small>${line}</small></div></div>`;
  const byEntry=entry=>racks.find(b=>b.category===product((entry.checks||entry.lines)[0].sku).category);
  function receive(preferred){
    booth=racks.find(b=>b.category===preferred?.category)||racks[0];
    draft=new Map();
    if(preferred?.sku&&store().room(preferred.sku))draft.set(preferred.sku,1);
    plan();
  }
  function plan(){
    items=store().products.filter(p=>p.category===booth.category);
    panel('receive','Nhập hàng từ xe',route(0)+
      `<div class="op-top">${info('Xe 29C · 0201','truck','Cửa sau · Lập phiếu giao')}${button('suggest','Gợi ý số lượng')}</div>`+
      select(booth.id,'Quầy nhận')+mid(items.map(p=>{
        const max=store().room(p.sku);
        return `<div class="op-item" data-item="${p.sku}">${rowName(p,esc(p.unit)+' · Trên kệ '+p.available)}
          <div class="op-stepper">${button('less','−','','aria-label="Bớt '+esc(p.name)+'"')}
          ${field(p,'expected','Số lượng',draft.get(p.sku)||0,max)}
          ${button('more','+','','aria-label="Thêm '+esc(p.name)+'"')}</div></div>`;
      }).join(''))+footer(next('inspect','Kiểm hàng tại xe')));
    find('select').onchange=e=>{booth=racks.find(b=>b.id===e.target.value);draft.clear();plan()};
    refresh();
  }
  function inspect(){
    panel('inspect','Kiểm hàng tại xe',route(1)+
      `<div class="op-top">${info(booth.name+' · Xe 29C · 0201','barcode','Đếm cả hàng hỏng trong số thực giao.')}${button('match','Khớp tất cả')}</div>`+
      mid(rows.map(r=>{
        const p=product(r.sku);
        return `<div class="op-check" data-item="${r.sku}">
          ${rowName(p,esc(p.unit)+' · Theo phiếu <b>'+r.expected+'</b>')}
          <div class="op-fields"><label>Thực giao${field(p,'actual','Thực giao',r.actual)}</label>
          <label>Hỏng${field(p,'damaged','Hàng hỏng',r.damaged)}</label>
          ${button('scan',ico('barcode',19)+' Khớp','op-sub','aria-label="Khớp phiếu '+esc(p.name)+'"')}</div>
          <small class="op-result"></small></div>`;
      }).join(''))+footer(back('plan')+next('review','Đối chiếu phiếu')));
    refresh();
  }
  function checkResults(checks){
    return checks.map(l=>{
      const issue=detail(l);
      return `<div class="op-line"><div><b>${esc(product(l.sku).name)}</b>
        <small>Phiếu ${l.expected} · Thực giao ${l.actual}</small>${issue?'<small class="warn">'+issue+'</small>':''}</div>
        ${tag(l.qty?'Nhận '+l.qty:'Không nhận',l.qty?'':'amber')}</div>`;
    }).join('');
  }
  function review(){
    ticket=store().inspect(rows);
    if(!ticket)return note('Kiểm tra lại số đếm và sức chứa của kệ.',true);
    const c=ticket.checks,n=total(c);
    panel('dispatch','Xác nhận kiểm hàng',route(2)+
      summary([['Thực giao',total(c,'actual')],['Hỏng / trả dư',total(c,'damaged')+total(c,'extra')],['Đạt',n]])+
      mid(checkResults(c))+footer(back('inspect')+next('load',n?'Nhận thùng và đưa lên quầy':'Ghi nhận từ chối'),
        n?'Chỉ cộng '+n+' đơn vị khi đặt hàng lên quầy '+booth.name+'.':'Cả phiếu không có hàng đạt. Tồn kệ giữ nguyên.'));
  }
  function refresh(){
    if(!['receive','inspect','count'].includes(mode))return;
    let bad=0,filled=0,sum=0,diffs=0;
    const list=targets();
    if(mode==='receive')draft.clear();
    list.forEach((el,i)=>{
      const sku=el.dataset.item,p=product(sku),fields=el.querySelectorAll('input');
      const result=el.querySelector('.op-result');
      const a=fields[0],n=a.valueAsNumber;
      let ok=valid(n,Number(a.max))&&n>=Number(a.min);
      if(mode==='receive'){
        const max=store().room(sku);
        el.querySelector('[data-op=less]').disabled=ok&&!n;
        el.querySelector('[data-op=more]').disabled=!max||ok&&n===max;
        a.disabled=!max;
        if(ok&&n>0){draft.set(sku,n);sum+=n}
      }else if(mode==='inspect'){
        const r=rows[i],d=fields[1],v=d.valueAsNumber;
        r.actual=a.value===''?'':n;r.damaged=d.value===''?'':v;
        const out=reconcile(r.expected,n,v),max=store().room(sku);
        d.setAttribute('aria-invalid',String(d.value!==''&&(!valid(v)||ok&&v>n)));
        ok=!!out&&out.qty<=max;
        result.textContent=a.value===''?'Chờ đếm hàng':!out?'Nhập số nguyên, số hỏng không vượt thực giao.':
          !ok?'Kệ chỉ còn chỗ cho '+max+' đơn vị.':
          [detail(out),'Nhận '+out.qty,'Kệ '+p.available+' → '+(p.available+out.qty)].filter(Boolean).join(' · ');
        result.classList.toggle('warn',!!(out&&detail(out))||!ok&&a.value!=='');
        if(ok){filled++;sum+=out.qty}
      }else{
        const r=sheet.rows[i],delta=n-r.before;
        result.textContent=a.value===''?'Chờ kiểm đếm':!ok?'Nhập số nguyên từ '+r.held+' đến '+r.max:
          delta?'Chênh lệch '+signed(delta):'Khớp sổ';
        result.classList.toggle('warn',a.value!==''&&(!ok||delta!==0));
        if(ok){filled++;if(delta)diffs++}
      }
      a.setAttribute('aria-invalid',String(!ok&&(a.value!==''||mode==='receive')));
      if(!ok)bad++;
    });
    find('.op-foot .shop-primary').disabled=!!bad||mode==='receive'&&!sum;
    if(mode==='receive')note(bad?'Kiểm tra số nguyên và giới hạn của kệ.':sum?draft.size+' mặt hàng · '+sum+' đơn vị theo phiếu':'Nhập lượng dự kiến giao cho quầy này.',!!bad);
    else note(filled+' / '+list.length+' đã đếm · '+(mode==='count'?diffs+' chênh lệch':sum+' đơn vị đạt'));
  }
  function load(){
    if(mode!=='dispatch'||!ticket)return;
    const t=ticket;
    if(!store().ready(t))return note('Phiếu đã thay đổi. Hãy kiểm hàng lại.',true);
    if(!t.lines.length){
      const e=store().accept(t);
      if(!e)return;
      ticket=null;sync(true);return viewEntry(e);
    }
    if(!tour().load(t.lines,t))return note('Đến xe giao hàng ở cửa sau để nhận thùng.',true);
    ticket=null;close();
  }

  function book(tab){
    const s=store(),receipts=s.book.filter(e=>e.type==='in').reverse();
    const counted=new Set(s.book.filter(e=>e.type==='count').map(e=>e.receipt));
    const pending=receipts.filter(e=>!counted.has(e.id));
    const countedList=s.book.filter(e=>e.type==='count').reverse();
    filter=tab||(pending.length?'pending':'all');
    const choices=[['pending','Chờ kiểm',pending],['all','Phiếu nhập',receipts],['counts','Đã kiểm',countedList]];
    const list=choices.find(c=>c[0]===filter)[2];
    panel('book','Kiểm kê sản phẩm',
      summary([['Đã nhập',receipts.reduce((n,e)=>n+total(e.lines),0)],['Phiếu chờ kiểm',pending.length],
               ['Trên kệ',total(s.products,'available')]])+
      `<div class="op-tabs">${choices.map(([value,label,arr])=>button('filter',label+' '+arr.length,'','data-tab="'+value+'" aria-pressed="'+(filter===value)+'"')).join('')}</div>`+
      mid(list.length?list.map(e=>{
        const b=byEntry(e),count=e.type==='count',done=count||counted.has(e.id);
        const names=e.lines.map(l=>esc(product(l.sku).name)).join(', ');
        const label=count?e.lines.filter(l=>l.before!==l.after).length+' chênh lệch':total(e.lines)+' đơn vị';
        return `<article class="op-card"><div class="op-line"><b>${b.name} · ${code(e)}</b>${tag(done?'Đã kiểm':'Chờ kiểm',done?'':'amber')}</div>
          <small>${stamp(e)} · ${label} · ${names}</small><div class="op-btns">
          ${button('view','Chi tiết','op-sub','data-id="'+e.id+'"')}
          ${done?'':button('goto','Đến quầy kiểm kê '+ico('arrow',15),'op-go','data-id="'+e.id+'"')}</div></article>`;
      }).join(''):`<div class="op-empty">${ico('clipboard',35)}<b>${filter==='pending'?'Không còn phiếu chờ kiểm':filter==='counts'?'Chưa có lần kiểm kê nào':'Chưa có phiếu nhập'}</b>
        <small>Chọn một quầy bên dưới để kiểm đếm toàn bộ sản phẩm.</small></div>`)+
      `<div class="op-select-zone">${select(booth?.id||racks[0].id,'Kiểm cả quầy')}${button('rack','Đến quầy','op-go')}</div>`);
  }
  function count(b,receipt=0){
    booth=b;
    sheet=store().countSheet(b.category,receipt);
    if(!sheet)return book();
    panel('count','Kiểm kê · '+b.name,
      `<div class="op-top">${info(receipt?'Phiếu nhập #'+receipt:'Cả quầy · '+sheet.rows.length+' mặt hàng','clipboard',
      'Đếm hàng trên kệ, kể cả phần dự trữ. Bỏ qua giỏ khách đang cầm.')}${button('match','Khớp tất cả')}</div>`+
      mid(sheet.rows.map(r=>{
        const p=product(r.sku);
        return `<div class="op-check" data-item="${p.sku}">${rowName(p,esc(p.unit)+(receipt?' · Đã nhập '+r.received:''))}
          <div class="op-fields"><div><small>Sổ kệ</small><b>${r.before}</b></div>
          <label>Thực đếm${field(p,'count','Thực đếm','',r.max,r.held)}</label>
          ${button('scan',ico('check',17)+' Khớp','op-sub','aria-label="Khớp sổ '+esc(p.name)+'"')}</div>
          <small class="op-result"></small>${r.picked?'<small>Khách đang cầm '+r.picked+'</small>':''}
          ${r.held?'<small>Đã giữ trong giỏ thử '+r.held+'</small>':''}</div>`;
      }).join(''))+footer(back('book')+next('verify','Xem kết quả')));
    refresh();
  }
  function verify(){
    results=targets().map(el=>({sku:el.dataset.item,qty:el.querySelector('input').valueAsNumber}));
    const diffs=store().differences(sheet,results);
    if(!diffs)return note('Tồn đã thay đổi. Mở lại phiếu kiểm kê.',true);
    const changed=diffs.filter(l=>l.before!==l.after);
    panel('verify','Đối chiếu · '+booth.name,
      summary([['Sổ kệ',total(diffs,'before')],['Thực đếm',total(diffs)],['Mã lệch',changed.length]])+
      mid(diffs.map(l=>`<div class="op-line"><div><b>${esc(product(l.sku).name)}</b><small>Kệ ${l.before} → ${l.after}</small></div>
        ${l.before===l.after?tag('Khớp'):tag(signed(l.after-l.before),'amber')}</div>`).join(''))+
      (changed.length?`<label class="op-select">Lý do<select aria-label="Lý do điều chỉnh"><option value="">Chọn lý do điều chỉnh</option>${reasons.map(r=>'<option>'+r+'</option>').join('')}</select></label>`:'')+
      footer(back('recount')+next('save',changed.length?'Xác nhận điều chỉnh':'Lưu kiểm kê'),changed.length?'Kệ sẽ được cập nhật theo số thực đếm.':'Tất cả mặt hàng đều khớp.'));
    if(changed.length){
      const btn=find('.op-foot .shop-primary');btn.disabled=true;
      find('select').onchange=e=>btn.disabled=!e.target.value;
    }
  }
  function viewEntry(e){
    if(!e)return book();
    const s=store(),b=byEntry(e),count=e.type==='count',refused=e.type==='rejected';
    const linked=count?null:s.counted(e.id);
    const status=count?'Đã lưu kiểm kê':refused?'Đã từ chối':linked?'Đã kiểm kê':'Chờ kiểm kê';
    const detailTitle=count?'Kiểm kê ':refused?'Trả xe ':'Phiếu nhập ';
    panel('entry',detailTitle+code(e),
      `<div class="op-top">${info(b.name+' · '+stamp(e),count?'count':'truck',
        count?(e.receipt?'Theo phiếu nhập #'+e.receipt:'Kiểm kê cả quầy'):'Xe 29C · 0201')}${tag(status,refused?'amber':'')}</div>`+
      mid((e.checks?checkResults(e.checks):'')+
        (refused?'':`<h3>Đối chiếu kệ</h3>`+e.lines.map(l=>
          `<div class="op-line"><div><b>${esc(product(l.sku).name)}</b><small>Kệ ${l.before} → ${l.after}</small></div>
           ${tag(signed(l.after-l.before),count&&l.before!==l.after?'amber':'')}</div>`).join(''))+
        (e.reason?'<p class="op-remark">'+esc(e.reason)+'</p>':'')+
        (linked?button('view','Xem kiểm kê '+code(linked),'op-sub','data-id="'+linked.id+'"'):'')+
        (e.receipt?button('view','Xem phiếu nhập #'+e.receipt,'op-sub','data-id="'+e.receipt+'"'):'')
      )+footer(button('book','Sổ kiểm kê','op-back')+(count||refused||linked?
         button('close','Trở lại siêu thị','shop-primary'):
         button('goto','Đến quầy kiểm kê','shop-primary','data-id="'+e.id+'"'))));
  }
  function log(){
    const s=store();
    const titles={in:'Phiếu nhập',sale:'Khách thanh toán',count:'Kiểm kê',rejected:'Trả xe'};
    panel('log','Nhật ký siêu thị',
      summary([['Lượt mua',s.sales],['Doanh thu mô phỏng',money(s.revenue)]])+
      mid([...s.ledger].reverse().map(e=>{
        const sale=e.type==='sale';
        return `<article class="op-card"><div class="op-line"><b>${titles[e.type]} ${code(e)}</b><small>${stamp(e)}</small></div>
          ${e.lines.map(l=>`<div class="op-line"><div>${esc(product(l.sku).name)}${sale?'':'<small>Kệ '+l.before+' → '+l.after+'</small>'}</div>
          ${tag(signed(l.after-l.before),sale?'slate':'')}</div>`).join('')}
          ${sale?'':button('view','Xem chi tiết','op-sub','data-id="'+e.id+'"')}</article>`;
      }).join('')||'<div class="op-empty">Chưa có giao dịch trong ca này.</div>')+
      footer(button('book','Sổ kiểm kê','shop-primary'),'60 giao dịch gần nhất. Phiếu nhập và kiểm kê được giữ riêng trong tab.'));
  }
  function handle(btn){
    if(store().role!=='seller'||tour().busy()||btn.disabled)return;
    const {op,id,tab}=btn.dataset;
    const el=btn.closest('[data-item]'),input=el?.querySelector('input');
    const entry=store().book.find(e=>e.id===Number(id));
    switch(op){
      case 'log':return log();
      case 'close':return close();
      case 'more':case 'less':
        input.value=Math.min(Number(input.max),Math.max(0,Math.trunc(input.valueAsNumber||0)+(op==='more'?1:-1)));
        return refresh();
      case 'suggest':
        for(const row of targets()){
          const p=product(row.dataset.item),field=row.querySelector('input');
          field.value=Math.min(store().room(p.sku),Math.max(0,12-p.available));
        }
        refresh();
        if(!draft.size)note('Mỗi mã đã đủ 12 đơn vị. Bạn có thể sửa số lượng.');
        return;
      case 'plan':return plan();
      case 'inspect':
        if(mode==='receive'){
          refresh();if(!draft.size||find('.op-foot .shop-primary').disabled)return;
          rows=Array.from(draft,([sku,expected])=>({sku,expected,actual:'',damaged:0}));
        }
        return inspect();
      case 'match':case 'scan':{
        targets().forEach((target,i)=>{
          const qty=target.querySelector('input');
          if(op==='scan'&&target!==el||op==='match'&&qty.value!=='')return;
          qty.value=mode==='count'?sheet.rows[i].before:rows[i].expected;
        });
        tour().scan();refresh();return;
      }
      case 'review':return review();
      case 'load':return load();
      case 'filter':return book(tab);
      case 'book':return book();
      case 'view':return viewEntry(entry);
      case 'goto':case 'rack':{
        const b=entry?byEntry(entry):racks.find(r=>r.id===find('select').value);
        close();return tour().visit(b,{receipt:entry?.id||0});
      }
      case 'count':return count(racks.find(b=>b.id===btn.dataset.booth));
      case 'verify':return verify();
      case 'recount':
        count(booth,sheet.receipt);
        if(mode==='count'){
          targets().forEach((el,i)=>el.querySelector('input').value=results[i].qty);
          refresh();
        }
        return;
      case 'save':{
        if(mode!=='verify')return;
        const saved=store().commitCount(sheet,results,find('select')?.value||'');
        if(!saved)return note('Phiếu không còn hợp lệ. Mở lại kiểm kê để đếm lại.',true);
        sheet=null;sync(true);return viewEntry(saved);
      }
    }
  }
  return {receive,count,handle,refresh};
}
