import test from 'node:test';
import assert from 'node:assert/strict';
import {createPractice} from '../public/ui/store3.js';
import {createWalker} from '../public/ui/motion3.js';
import {createDelivery} from '../public/ui/delivery3.js';
import {createCrowd} from '../public/ui/crowd3.js';
import {bounds,frontZ,unloading,open} from '../public/ui/plan3.js';

test('Khách khuất tại ranh giới sau khi ra cửa, lượt mới vào từ phía đối diện',()=>{
  const s=createPractice(),crowd=createCrowd(s);
  const gone=new Map(),entered=new Set(),exited=new Set();
  for(let t=0;t<180*24;t++){
    crowd.step(1/24,{x:2,z:bounds.bottom});
    for(const c of crowd.customers){
      assert.ok(open(c.x,c.z));
      if(c.stage==='outside'&&c.z>frontZ)exited.add(c.id);
      if(!c.visible){
        assert.equal(c.stage,'wait');
        assert.ok(exited.has(c.id));
        assert.equal(c.z,bounds.bottom);assert.equal(c.items.length,0);
        assert.ok(!crowd.queue.includes(c));assert.equal(c.goal,null);
        gone.set(c.id,c.visit);
      }else if(gone.has(c.id)){
        assert.equal(c.visit,gone.get(c.id)+1);
        assert.ok(c.x<0&&c.z>bounds.bottom-.1);
        assert.equal(c.stage,'enter');
        entered.add(c.id);gone.delete(c.id);
      }
    }
  }
  assert.equal(entered.size,crowd.customers.length);assert.ok(s.sales>4);
  crowd.dispose();
});
test('Cả hai vai người chơi dừng ở mép đường và đi lại được',()=>{
  for(const fps of [6,30,60])for(const employee of [false,true]){
    const w=createWalker();w.setStaff(employee);Object.assign(w.p,{x:0,z:frontZ+.4});
    for(let i=0;i<5*fps;i++)w.step(1/fps,0,1,0,true);
    assert.equal(w.p.z,bounds.bottom);assert.ok(!w.go({x:0,z:bounds.bottom+.1}));
    for(let i=0;i<4*fps;i++)w.step(1/fps,0,-1);
    assert.ok(w.p.z<frontZ&&open(w.p.x,w.p.z,0,employee));
  }
});

import {reconcile,reasons} from '../public/ui/checks3.js';
const sku='CA-CHUA',other='BI-DO',third='DUA-LEO',category='Rau củ';
const batch=[
  {sku,expected:8,actual:6,damaged:1},
  {sku:other,expected:3,actual:7,damaged:1},
  {sku:third,expected:2,actual:2,damaged:2},
];
function practice(){
  let raw;
  const tab={getItem:()=>raw,setItem:(_,s)=>raw=s};
  const s=createPractice(tab);s.switchRole('seller');
  return {s,tab,read:()=>createPractice(tab)};
}
const counts=sheet=>sheet.rows.map(({sku,before})=>({sku,qty:before}));

test('Phiếu tại xe tách hàng hỏng, thừa, thiếu, chỉ nhập số tốt trong hạn mức',()=>{
  const {s,read}=practice();
  const ticket=s.inspect(batch),before=s.product(sku).available;
  assert.equal(s.book.length,0);
  assert.deepEqual(ticket.checks.map(l=>[l.short,l.extra,l.damaged,l.qty]),[[2,0,1,5],[0,3,1,3],[0,0,2,0]]);
  assert.deepEqual(ticket.lines,[{sku,qty:5},{sku:other,qty:3}]);
  assert.throws(()=>{ticket.lines[0].qty=900;});
  const w=createWalker();w.setStaff(true);
  let calls=0;
  const run=createDelivery(w,()=>s,entry=>{assert.ok(entry);calls++});
  assert.ok(!run.start(ticket.lines,ticket));
  Object.assign(w.p,unloading);
  assert.ok(!run.start([{sku,qty:1}],ticket));assert.ok(run.start(ticket.lines,ticket));
  for(let i=0;i<20;i++)run.step(.1);
  run.clear();assert.equal(read().product(sku).available,before);assert.equal(s.book.length,0);
  Object.assign(w.p,unloading);
  assert.ok(run.start(ticket.lines,ticket));
  for(let i=0;i<600;i++)run.step(.05);
  assert.equal(calls,1);assert.equal(s.product(sku).available,before+5);
  assert.ok(!s.accept(ticket));
  assert.deepEqual(read().book,s.book);
  assert.equal(read().countSheet(category,1).rows.length,2);
});
test('Mọi dòng không đạt được trả xe, phiếu từ chối vẫn có trong lịch sử',()=>{
  const {s,read}=practice();
  const start=s.product(third).available,t=s.inspect(batch.slice(2));
  assert.equal(t.lines.length,0);
  assert.equal(s.accept(t).type,'rejected');assert.ok(!s.accept(t));
  assert.equal(read().product(third).available,start);
  assert.equal(read().book[0].checks[0].damaged,2);
  assert.equal(read().countSheet(category,1),null);
});
test('Đối chiếu mọi tổ hợp lẻ từ 0 đến 25 không tự sinh hàng hoặc đếm hai lần',()=>{
  for(let expected=1;expected<=25;expected++)for(let actual=0;actual<=25;actual++)for(let damage=0;damage<=actual;damage++){
    const r=reconcile(expected,actual,damage);
    assert.equal(r.qty+r.extra+r.damaged,actual);
    assert.ok(r.qty<=expected&&r.short===Math.max(0,expected-actual));
  }
});
test('Từ chối phiếu sai quy cách, giả mạo, khác quầy, sai vai hoặc đã đặt lại phiên',()=>{
  const {s}=practice();
  for(const input of [null,[],batch.concat(batch),[null],batch.concat({...batch[0],sku:'OI'}),
    batch.concat({...batch[1],sku:'???'}),[{...batch[0],damaged:7}],[{...batch[0],expected:0}]])
    assert.equal(s.inspect(input),null);
  for(const key of ['expected','actual','damaged'])for(const bad of [undefined,null,Infinity,'3',3.1,-2,10000])
    assert.equal(s.inspect([{...batch[0],[key]:bad}]),null);
  const t=s.inspect(batch);
  assert.equal(s.accept({...t}),false);
  s.switchRole('buyer');assert.equal(s.inspect(batch),null);
  assert.equal(s.accept(t),false);assert.equal(s.countSheet(category),null);
  s.reset();s.switchRole('seller');assert.equal(s.accept(t),false);
  assert.equal(s.book.length,0);
});
test('Kiểm kê đúng phần còn trên kệ sau bán và hàng trong giỏ, lưu chênh lệch một lần',()=>{
  const {s,read}=practice();
  const receipt=s.accept(s.inspect(batch));
  assert.ok(s.pick('a',sku));assert.ok(s.pay('a'));
  assert.ok(s.pick('b',sku));
  assert.equal(s.countSheet('Trái cây',receipt.id),null);
  const sheet=s.countSheet(category,receipt.id),otherSheet=s.countSheet(category,receipt.id);
  assert.equal(sheet.rows[0].before,receipt.lines[0].after-2);
  assert.equal(sheet.rows[0].received,5);assert.equal(sheet.rows[0].picked,1);
  const values=counts(sheet);
  values[0].qty-=2;values[1].qty+=3;
  assert.equal(s.commitCount(sheet,values),false);
  assert.equal(s.commitCount(sheet,values,'???'),false);
  const entry=s.commitCount(sheet,values,reasons[0]);
  assert.ok(entry);assert.equal(entry.receipt,receipt.id);
  assert.equal(s.commitCount(sheet,values,reasons[0]),false);
  assert.equal(s.commitCount(otherSheet,values,reasons[0]),false);
  assert.equal(s.countSheet(category,receipt.id),null);
  assert.equal(s.product(sku).available,values[0].qty);
  assert.ok(s.pay('b'));assert.equal(s.product(sku).available,values[0].qty);
  assert.deepEqual(read().counted(receipt.id),entry);
  assert.equal(read().product(sku).available,values[0].qty);
  assert.equal(read().countSheet(category,receipt.id),null);
});
test('Tồn thay đổi khi đang đếm, giỏ đã giữ hàng hoặc có đơn chờ hoàn thì không ghi đè',()=>{
  const {s}=practice();
  const old=s.countSheet(category);
  assert.ok(s.pick('c',sku));assert.equal(s.commitCount(old,counts(old)),false);
  s.drop('c');
  s.switchRole('buyer');s.change(sku,2);s.checkout('card');s.change(sku,1);s.switchRole('seller');
  const sheet=s.countSheet(category),good=counts(sheet);
  for(const invalid of [[],good.slice(1),good.concat(good),good.map(()=>good[0]),
    ...[0,-1,.5,9998,'8'].map(n=>good.map(v=>v.sku===sku?{sku,qty:n}:v))]){
    assert.equal(s.commitCount(sheet,invalid,reasons[0]),false);
    assert.equal(s.book.length,0);
  }
  const value=good.map(v=>v.sku===sku?{sku,qty:9997}:v);
  assert.ok(s.commitCount(sheet,value,reasons[0]));
  s.process(1,'cancelled');assert.equal(s.product(sku).available,9999);
  assert.equal(s.inspect(batch),null);
});
test('Giữ phiếu dù đã vượt 60 giao dịch và đọc được lịch sử nhập ở bản cũ',()=>{
  const {s,tab,read}=practice();
  const entry=s.receive([{sku,qty:75}]);
  const old=JSON.parse(tab.getItem());delete old.book;
  assert.equal(createPractice({getItem:()=>JSON.stringify(old)}).book[0].id,entry.id);
  for(let i=0;i<65;i++){assert.ok(s.pick(i,sku));s.pay(i)}
  const after=read();
  assert.equal(after.ledger.length,60);assert.equal(after.book.length,1);
  const sheet=after.countSheet(category,entry.id);
  assert.equal(sheet.rows[0].before,entry.lines[0].after-65);
  assert.ok(after.commitCount(sheet,counts(sheet)));
  assert.equal(read().book.length,2);
});

test('Người chơi đứng chắn điểm ra vẫn không làm khách kẹt hoặc nhảy qua mép đường',()=>{
  for(const fps of [6,30,60]){
    const s=createPractice(),crowd=createCrowd(s);
    const seen=new Set();
    for(let i=0;i<fps*150&&seen.size<crowd.customers.length;i++){
      const exiting=crowd.customers.find(a=>a.stage==='outside');
      const old=crowd.customers.map(c=>({x:c.x,z:c.z,visible:c.visible}));
      crowd.step(1/fps,exiting?.goal);
      for(const c of crowd.customers){
        if(c.stage==='outside')assert.ok(c.z<bounds.bottom);
        const prev=old[c.id];
        if(prev.visible&&!c.visible){
          assert.equal(c.z,bounds.bottom);seen.add(c.id);
          assert.ok(Math.hypot(c.x-prev.x,c.z-prev.z)<=1.961/fps);
        }
      }
    }
    assert.equal(seen.size,crowd.customers.length);
    crowd.dispose();
  }
});

test('Nhập, đối chiếu và kiểm kê đủ 104 mã ở 8 quầy và 8 tủ khi cửa hàng có khách',()=>{
  const {s,read}=practice(),w=createWalker(),crowd=createCrowd(s);
  w.setStaff(true);
  const start=new Map(s.products.map(p=>[p.sku,p.available])),received=new Map();
  const categories=new Set(s.products.map(p=>p.category));
  assert.equal(categories.size,16);
  for(const name of categories){
    const lines=s.products.filter(p=>p.category===name).map(({sku},i)=>({
      sku,expected:6+i,actual:5+i,damaged:1,
    }));
    const t=s.inspect(lines);
    let receipt;
    const run=createDelivery(w,()=>s,entry=>{assert.ok(!receipt);receipt=entry});
    Object.assign(w.p,unloading);
    assert.ok(run.start(t.lines,t));assert.ok(!run.start(t.lines,t));
    for(let i=0;run.current&&i<800;i++){
      const dt=[1/6,1/55,1/30][i%3];
      crowd.step(dt,w.p,run.current.locked);
      run.step(dt);
    }
    assert.ok(receipt);assert.equal(receipt.lines.length,lines.length);
    receipt.lines.forEach((l,i)=>{
      assert.equal(l.after-l.before,4+i);
      received.set(l.sku,l.qty);
    });
    const sheet=s.countSheet(name,receipt.id);
    assert.ok(s.commitCount(sheet,counts(sheet)));
  }
  crowd.dispose();
  const restored=read();
  assert.equal(restored.book.length,32);assert.equal(received.size,104);
  assert.ok(restored.sales>0);
  for(const p of restored.products){
    const sold=s.ledger.filter(e=>e.type==='sale').flatMap(e=>e.lines).filter(l=>l.sku===p.sku).length;
    assert.equal(p.available,start.get(p.sku)+received.get(p.sku)-sold);
  }
});
