import test from 'node:test';
import assert from 'node:assert/strict';
import {booths,open,frontZ,street} from '../public/ui/plan3.js';
import {createPractice} from '../public/ui/store3.js';
import {createCrowd} from '../public/ui/crowd3.js';
import {shelfProducts} from '../public/ui/shelf3.js';
import {capacity} from '../public/ui/chilled3.js';

test('Hai dãy đối xứng, bốn lối ngang, tám tủ quay vào trong',()=>{
  for(const chilled of [false,true]){
    const row=side=>booths.filter(b=>b.chilled===chilled&&b.x*side>0).sort((a,b)=>a.z-b.z);
    const left=row(-1),right=row(1);
    assert.equal(left.length,4);assert.equal(right.length,4);
    for(const [i,l] of left.entries()){
      const r=right[i];
      assert.equal(l.x,left[0].x);assert.equal(l.x,-r.x);
      assert.equal(l.z,r.z);assert.equal(l.w,r.w);
      if(chilled)assert.ok(l.front.x>l.x&&r.front.x<r.x);
      else assert.ok(Math.abs(l.si)+Math.abs(r.si)<1e-6);
    }
  }
  for(let z=-3.3;z<frontZ-.6;z+=.1)
    for(const x of [-2.2,0,2.2])assert.ok(open(x,z));
});

test('Mua cả lon, chai và hộp ở tám tủ, giữ giỏ sau tải lại, trả hàng đúng tồn',()=>{
  let value;
  const tab={getItem:()=>value,setItem:(_,s)=>{value=s}};
  let store=createPractice(tab),amount=0;
  const keys=new Set(),kinds=new Set();
  for(const b of booths.filter(b=>b.chilled)){
    const skus=shelfProducts(b.id);
    assert.equal(skus.length,4);
    for(const sku of skus){
      const p=store.product(sku);
      assert.equal(p.category,b.category);
      assert.equal(p.available,capacity);
      assert.ok(store.change(sku,1));keys.add(sku);kinds.add(p.kind);
      amount+=p.price;
    }
  }
  assert.equal(keys.size,32);
  assert.deepEqual(kinds,new Set(['can','bottle','box']));
  store=createPractice(tab);
  assert.equal(store.count(),32);assert.equal(store.total(),amount);
  const order=store.checkout('cash');
  assert.equal(order.total,amount);assert.equal(order.lines.length,32);
  for(const sku of keys)assert.equal(store.product(sku).available,capacity-1);
  store.switchRole('seller');assert.ok(store.process(order.id,'cancelled'));
  for(const sku of keys)assert.equal(store.product(sku).available,capacity);
});

test('Khách đổi món khi bị chặn đúng chỗ lấy hàng, những khách khác vẫn mua và rời quầy',()=>{
  const store=createPractice(),crowd=createCrowd(store);
  crowd.step(1/30,street);
  const c=crowd.customers.find(p=>p.shelf?.chilled);
  assert.ok(c);
  const item=c.item,block=c.target.stance;
  crowd.step(1/30,block);
  assert.notEqual(c.item,item);
  for(let i=0;i<180*24;i++)crowd.step(1/24,block);
  assert.ok(store.sales>=6);
  assert.ok(store.ledger.some(r=>r.type==='sale'&&r.lines.some(l=>store.product(l.sku).chilled)));
  assert.ok(crowd.customers.every(v=>v.visit>=1));
  crowd.dispose();
});
