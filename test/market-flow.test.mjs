import test from 'node:test';
import assert from 'node:assert/strict';
import {createDelivery} from '../public/ui/delivery3.js';
import {createWalker} from '../public/ui/motion3.js';
import {createCrowd} from '../public/ui/crowd3.js';
import {createPractice} from '../public/ui/store3.js';
import {booths,frontZ,backZ,street,lobby,unloading,open,line,pathTo,slide} from '../public/ui/plan3.js';
const sku='CA-CHUA',lines=[{sku,qty:7},{sku:'BI-DO',qty:2}];
const session=()=>{
  let content;
  return {getItem:()=>content,setItem:(_,v)=>content=v};
};
function staff(storage){
  const s=createPractice(storage);
  s.switchRole('seller');
  const w=createWalker();
  w.setStaff(true);
  Object.assign(w.p,unloading);
  const log=[];
  const run=createDelivery(w,()=>s,e=>log.push(e));
  return {s,w,run,log};
}
test('Hai lối đi xuyên đúng cửa, khách không thể ra bãi nhận hàng',()=>{
  for(const staff of [true,false]){
    assert.ok(line(street,lobby,0,staff));
    for(const z of [frontZ,backZ]){
      for(const x of [-6,-3,3,6]){
        assert.ok(!line({x,z:z-.8},{x,z:z+.8},0,staff));
        const p={x,z:z+.77};slide(p,0,-1.6,staff);
        assert.ok(p.z>z);
      }
    }
    assert.equal(!!pathTo(street,unloading,staff).length,staff);
    assert.equal(open(0,backZ,0,staff),staff);
    for(const {front} of booths){
      assert.ok(pathTo(street,front,staff).length);
      assert.ok(pathTo(front,street,staff).length);
      assert.equal(!!pathTo(front,unloading,staff).length,staff);
    }
  }
});
test('Nhận hàng tại xe rồi mới ghi đúng từng kệ ở 6, 24 và 60 FPS',()=>{
  for(const fps of [6,24,60]){
    const {s,w,run,log}=staff();
    for(const booth of booths.filter(b=>b.category)){
      const batch=s.products.filter(p=>p.category===booth.category).map((p,i)=>({sku:p.sku,qty:i+1}));
      const start=s.products.map(p=>p.available);
      Object.assign(w.p,unloading);
      assert.ok(run.start(batch));
      assert.ok(!run.start(batch));
      const seen=new Set();
      let entered=false;
      for(let i=0;run.current&&i<fps*34;i++){
        seen.add(run.current.stage);
        assert.deepEqual(s.products.map(p=>p.available),start);
        if(w.p.z>=backZ)entered=true;
        run.step(1/fps);
        assert.ok(open(w.p.x,w.p.z,0,true));
      }
      assert.ok(!run.current&&entered);
      assert.deepEqual([...seen],['lift','carry','place']);
      for(let j=0;j<42;j++)run.step(1/fps);
      s.products.forEach((p,i)=>assert.equal(p.available,start[i]+(batch.find(l=>l.sku===p.sku)?.qty||0),p.sku));
      assert.equal(log.at(-1).lines.length,batch.length);
      assert.equal(run.start(batch),false);
    }
    assert.equal(log.length,8);
  }
});
test('Tồn trước và sau khớp với giỏ, hủy chuyến và tải lại không làm tăng hàng',()=>{
  const tab=session();
  const {s,run,log}=staff(tab);
  const before=s.product(sku).available;
  assert.ok(run.start(lines));
  for(let i=0;i<70;i++)run.step(.05);
  run.clear();assert.equal(s.product(sku).available,before);
  assert.equal(log.length,0);
  const back=staff(tab);
  assert.ok(back.run.start(lines));
  for(let i=0;i<32;i++)back.run.step(.05);
  back.run.step(.12,1,0);
  assert.equal(back.run.current.manual,true);
  assert.equal(back.run.guide(),true);
  for(let i=0;i<810;i++)back.run.step(.05);
  assert.equal(back.log.length,1);
  const again=createPractice(tab);
  assert.equal(again.product(sku).available,before+7);
  assert.deepEqual(again.ledger[0].lines[0],{sku,qty:7,before,after:before+7});
  again.switchRole('buyer');
  assert.equal(again.change(sku,before+7),true);
  assert.equal(again.change(sku,1),false);
  assert.equal(again.checkout('cash').lines[0].qty,before+7);
  assert.equal(again.product(sku).available,0);
  again.switchRole('seller');assert.ok(again.process(1,'cancelled'));
  assert.equal(again.product(sku).available,before+7);
});
test('Nhập nguyên phiếu, từ chối số âm, thập phân, trùng mã, khác quầy và vượt sức chứa',()=>{
  const {s}=staff();
  const n=s.product(sku).available;
  for(const invalid of [[],null,[{sku:'???',qty:2}],lines.concat(lines),lines.concat({sku:'OI',qty:5}),
    ...[-1,0,.4,Infinity,NaN,'5',null,10000-n].map(qty=>[{sku:'BI-DO',qty:10},{sku,qty}])]){
    assert.equal(s.receive(invalid),false);
  }
  assert.equal(s.product('BI-DO').available,5);
  assert.equal(s.ledger.length,0);
  s.switchRole('buyer');s.change(sku,2);s.checkout('cash');s.switchRole('seller');
  assert.equal(s.room(sku),9999-n);
  assert.ok(s.receive([{sku,qty:9999-n}]));
  assert.equal(s.receive([{sku,qty:1}]),false);
  s.process(1,'cancelled');
  assert.equal(s.product(sku).available,9999);
});
test('Hai khách cùng chọn món cuối, thanh toán một lần và không lấy hàng đã ở giỏ người chơi',()=>{
  const tab=session(),s=createPractice(tab);
  const n=s.product(sku).available;
  s.change(sku,n-1);
  assert.equal(s.pick('a',sku),true);
  assert.equal(s.pick('b',sku),false);
  assert.equal(s.pick('a',sku),false);
  s.switchRole('seller');
  assert.equal(createPractice(tab).product(sku).available,n);
  assert.ok(s.pay('a'));assert.equal(s.pay('a'),null);
  assert.equal(s.sales,1);assert.equal(s.revenue,s.product(sku).price);
  assert.equal(createPractice(tab).product(sku).available,n-1);
  s.switchRole('buyer');assert.ok(s.checkout('cash'));
  assert.equal(s.product(sku).available,0);
});
test('Khách ghé quầy, lấy món, xếp hàng, trả tiền và đi ra cửa chính',()=>{
  const s=createPractice(),crowd=createCrowd(s);
  const original=s.products.map(p=>p.available);
  const seen=crowd.customers.map(()=>new Set());
  const locked=new Set([sku]);
  for(let t=0;t<180*15;t++){
    crowd.step(1/15,{x:0,z:4.39},locked);
    assert.ok(crowd.queue.filter(c=>c.stage==='pay').length<=1);
    for(const c of crowd.customers){
      seen[c.id].add(c.stage);
      assert.ok(open(c.x,c.z));
      assert.ok(c.z>backZ);
      if(c.stage==='pay')assert.equal(crowd.queue[0],c);
    }
  }
  assert.ok(s.sales>=5);
  for(const set of seen)for(const stage of ['enter','browse','queue','pay','exit','outside'])assert.ok(set.has(stage),stage);
  assert.equal(s.product(sku).available,original[s.products.indexOf(s.product(sku))]);
  crowd.dispose();
  for(const [i,p] of s.products.entries()){
    assert.equal(p.picked,0);
    const sold=s.ledger.flatMap(e=>e.lines).filter(l=>l.sku===p.sku).length;
    assert.equal(p.available,original[i]-sold);
  }
});

test('Kệ hết hàng được nhập lại, khách tự mua không trừ lần hai ở thu ngân',()=>{
  const s=createPractice(),p=s.product(sku);
  s.change(sku,p.available);s.checkout('card');s.switchRole('seller');
  assert.equal(p.available,0);
  assert.equal(s.pick('visitor',sku),false);
  const receipt=s.receive(lines);assert.equal(receipt.lines[0].after,7);
  assert.ok(s.pick('visitor',sku));assert.equal(p.available,6);
  s.pay('visitor');assert.equal(p.available,6);
  assert.deepEqual(s.ledger.map(e=>e.type),['in','sale']);
});
