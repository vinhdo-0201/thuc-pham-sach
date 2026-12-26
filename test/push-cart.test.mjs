import test from 'node:test';
import assert from 'node:assert/strict';
import {createWalker} from '../public/ui/motion3.js';
import {createPushCart,cartBay} from '../public/ui/pushCart3.js';
import {createPractice} from '../public/ui/store3.js';
import {createCrowd} from '../public/ui/crowd3.js';
import {open,booths,street,entry,exit,checkout} from '../public/ui/plan3.js';
import {buyerTrolley,createAisles} from '../public/ui/carts3.js';
import {group} from '../public/ui/mesh3.js';

function aisles(t){
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
    {get:(s,k)=>s[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>delete globalThis.document);
  return createAisles(group(null));
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('Xe lấy đúng ở bãi, giữ các SKU và số lượng qua lấy, trả, đổi vai, thanh toán',()=>{
  const w=createWalker(),cart=createPushCart(w),s=createPractice();
  const model=buyerTrolley(group(null));
  const catalog={find:p=>({sku:p.sku,size:{y:.2}}),link:(a,i,source)=>Object.assign(a.goods[i],{source})};
  assert.equal(cart.exchange(),false);
  Object.assign(w.p,cartBay.front);
  const [a,b]=[s.products[0],s.products.at(-1)];
  assert(s.change(a.sku,1)&&s.change(a.sku,1)&&s.change(b.sku,1));
  const subtotal=s.total();
  assert(cart.exchange()&&cart.active);
  assert.ok(distance(cart.body(),cartBay.front)<1e-6);
  model.pack(s.cart(),catalog);
  assert.deepEqual(model.goods.filter(g=>g.node.visible).map(g=>g.source.sku),[a.sku,a.sku,b.sku]);
  assert(cart.exchange()&&!cart.active);
  assert.equal(s.total(),subtotal);
  assert(cart.exchange());cart.release();w.setStaff(true);
  assert.equal(cart.padding,0);
  assert.equal(w.p.extraSpace,0);
  assert.equal(s.count(),3);
  w.setStaff(false);
  assert.equal(s.checkout('cash').total,subtotal);
  model.pack(s.cart(),catalog);
  assert(model.goods.every(g=>!g.node.visible));
});
test('Điều khiển thủ công không cho xe lách qua tường hay đi xuyên khách đang đứng',()=>{
  const w=createWalker(),cart=createPushCart(w);
  Object.assign(w.p,cartBay.front);cart.exchange();
  const aisle={free:()=>true},guest={x:0,z:8};
  Object.assign(w.p,{x:0,z:11});
  for(let i=0;i<120;i++)cart.step(1/30,0,-1,0,null,[guest],aisle);
  assert(w.p.z<10&&distance(w.p,guest)>1.32);
  Object.assign(w.p,{x:10,z:13.4});
  for(let i=0;i<160;i++){
    cart.step(1/30,0,1,0,null,[],aisle);
    assert(open(w.p.x,w.p.z,cart.padding));
  }
  assert(w.p.z<14);
});
for(const fps of [12,24,60])test('Đẩy xe qua cửa, đủ tám quầy và tám tủ, tránh hàng chờ và trả xe ở '+fps+' bước/giây',t=>{
  const w=createWalker(),p=w.p,cart=createPushCart(w),cr=createCrowd(createPractice()),lane=aisles(t);
  Object.assign(p,street);
  const dt=1/fps;
  assert.equal(lane.staff.parked.length,6);
  for(const b of [cartBay,entry,booths[0],checkout,cartBay,cartBay,...booths,exit,cartBay]){
    assert(cart.visit(b,cr.customers),b.id);
    let arrived=false;
    for(let i=0;i<50*fps;i++){
      const result=cart.active?cart.step(dt,0,0,0,b,cr.customers,lane):w.step(dt);
      lane.step(dt,p,cr.customers);
      cr.step(dt,p);
      assert.notEqual(result,'stop',b.id);
      assert(open(p.x,p.z,cart.padding));
      if(cart.active){
        const feet=cart.body();
        assert(open(feet.x,feet.z));
        assert(open(feet.x+1.25*Math.sin(p.face),feet.z+1.25*Math.cos(p.face)));
        assert(lane.free(p));
      }
      if(result!=='wait'&&!w.walkingTo&&w.face(b.angle+Math.PI,dt)){
        arrived=true;w.halt();break;
      }
    }
    assert(arrived,b.id);
    if(b===cartBay)assert(cart.exchange());
    else assert(distance(p,b.front)<2.2);
  }
  assert(!cart.active);
  cr.dispose();
});
