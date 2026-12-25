import test from 'node:test';
import assert from 'node:assert/strict';
import {createPractice} from '../public/ui/store3.js';
import {createCrowd} from '../public/ui/crowd3.js';
import {counterView,basketRows,createCounter} from '../public/ui/counter3.js';
import {register} from '../public/ui/plan3.js';
import {scannedAmount,registerState} from '../public/ui/timing3.js';

function setup(){
  const store=createPractice(),events=[];
  let serving=true;
  store.switchRole('seller');
  const crowd=createCrowd(store,(name,data)=>{if(name==='sale')events.push(data)},()=>serving);
  const step=t=>crowd.step(t,register);
  function until(fn){
    for(let i=0;i<900&&!fn();i++)step(.12);
    assert.ok(fn(),'Chưa đến trạng thái cần kiểm tra');
  }
  return {store,crowd,events,step,until,leave(){serving=false}};
}
test('Từng khách chờ nhân viên quét đúng giỏ, thu một lần và chuyển sang người kế tiếp',()=>{
  const {store,crowd,events,step,until}=setup();
  let total=0,prior=null,multi=false;
  for(let n=0;n<5;n++){
    until(()=>crowd.pending());
    const c=crowd.queue[0];
    assert.equal(c.stage,'pay');
    assert.equal(c.scanned,0);
    assert.notEqual(c,prior);
    assert.equal(crowd.confirm(prior),false);
    const items=c.items.slice();
    multi||=items.length>1;
    for(const [i,item] of items.entries()){
      step(6);
      assert.equal(store.sales,n);
      assert.equal(c.scanned,i);
      assert.equal(registerState(c).reading,true);
      const prompt=crowd.pending();
      assert.equal(prompt.action,'scan');
      assert.equal(prompt.index,i);
      assert.equal(prompt.customer,c);
      assert.ok(basketRows(c).includes(item.name));
      assert.equal(crowd.confirm({...prompt}),false);
      assert.equal(crowd.confirm(prompt),true);
      assert.equal(crowd.confirm(prompt),false);
      prior=prompt;
      step(.15);
      assert.equal(c.scanned,i+1);
      assert.equal(scannedAmount(c),items.slice(0,i+1).reduce((sum,p)=>sum+p.price,0));
    }
    step(8);
    assert.equal(store.sales,n);
    assert.equal(events.length,n);
    assert.equal(store.revenue,total);
    assert.equal(crowd.pending().action,'pay');
    assert.equal(crowd.confirm(prior),false);
    const pay=crowd.pending();
    assert.ok(crowd.confirm(pay));
    assert.equal(crowd.confirm(pay),false);
    until(()=>events.length>n);
    total+=items.reduce((sum,p)=>sum+p.price,0);
    assert.equal(store.sales,n+1);
    assert.equal(store.revenue,total);
    assert.deepEqual(events[n].lines.map(l=>l.sku),items.map(p=>p.sku));
    assert.equal(store.orders.length,0);
    prior=pay;
  }
  assert.ok(multi);
  crowd.dispose();
});

test('Rời quầy hoặc đổi vai giữa chừng cho phép máy xử lý tiếp, phiếu cũ hết hiệu lực',()=>{
  for(const change of ['leave','role']){
    const {store,crowd,until,step,leave}=setup();
    until(()=>crowd.pending());
    const first=crowd.pending();
    assert.ok(crowd.confirm(first));
    step(5);
    const next=crowd.pending();
    assert.ok(next);
    if(change==='role')store.switchRole('buyer');else leave();
    assert.equal(crowd.confirm(next),false);
    assert.equal(crowd.pending(),null);
    until(()=>store.sales>=2);
    assert.equal(store.ledger.length,2);
    crowd.dispose();
  }
});

test('Nút cảm ứng kiểm đồ hiển thị đúng giá và dòng đã quét, không nhận chạm lặp',t=>{
  globalThis.document={createElement:()=>({})};
  t.after(()=>delete globalThis.document);
  const {crowd,step,until,leave}=setup();
  assert.match(counterView(),/aria-controls="till-lines"/);
  const nodes=new Map();
  const el=s=>{
    if(!nodes.has(s))nodes.set(s,{hidden:true,lastChild:{},append(child){this.child=child},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},replaceChildren(){this.innerHTML=''},querySelector:el});
    return nodes.get(s);
  };
  let visible=true;
  const controls=createCounter({querySelector:el,clientWidth:360,clientHeight:510},()=>crowd,()=>visible);
  const scan=el('[data-tour="item-check"]'),lines=el('#till-lines');
  controls.refresh();
  assert.equal(el('.till-foot').hidden,true);
  until(()=>crowd.pending());
  const c=crowd.queue[0];
  step(5);
  controls.refresh();
  assert.equal(lines.hidden,true);
  controls.expand();
  assert.ok(!lines.hidden&&lines.innerHTML.includes(c.items[0].name));
  assert.match(lines.innerHTML,/Cần quét/);
  assert.equal(scan.textContent,'Quét món');
  assert.equal(scan.child.textContent,c.items[0].price.toLocaleString('vi-VN')+' ₫');
  controls.advance();controls.advance();
  assert.equal(scan.disabled,true);
  step(.2);
  controls.refresh();
  assert.match(lines.innerHTML,/Đã quét/);
  assert.equal(c.scanned,1);
  assert.equal(scan.textContent,c.items.length===1?'Thu tiền':'Quét món');
  leave();visible=false;controls.refresh();
  assert.equal(el('.till-card').hidden,true);
  assert.equal(lines.innerHTML,'');
});
