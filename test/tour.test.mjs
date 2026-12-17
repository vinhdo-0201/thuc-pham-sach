import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { booths, checkout, register, local, open, line, pathTo, plants, visitors, slide, floorTarget, bounds } from '../public/ui/plan3.js';
import { PerspectiveCamera } from '../public/ui/lib/three.core.min.js';
import { group, box, bake } from '../public/ui/mesh3.js';
import { renderer } from '../public/ui/render3.js';
import { buildMarket } from '../public/ui/market3.js';
import { createWalker, strideMetres } from '../public/ui/motion3.js';
import { createPractice } from '../public/ui/store3.js';
import { articulate } from '../public/ui/people3.js';
import * as catalogue from '../core/seed-catalog.mjs';

const products=Object.values(catalogue).filter(Array.isArray).flat();
const entrance={x:-.16,z:4.39};

test('Trang chủ đặt cửa hàng 3D ngay dưới banner và trước phần gợi ý',async()=>{
  const home=await readFile(new URL('../public/ui/shop.js',import.meta.url),'utf8');
  const banner=home.indexOf('class="food-hero"');
  const market=home.indexOf('id="market-3d"');
  const features=home.indexOf('class="market-features"');
  assert.ok(banner>=0&&banner<market&&market<features);
  assert.match(home,/import\('\.\/demo3\.js/);
});

test('Tất cả 33 sản phẩm có đúng một quầy. Thu ngân đứng riêng',()=>{
  assert.equal(products.length,33);
  assert.equal(booths.length,9);
  assert.equal(booths.filter(b=>b.id==='pay').length,1);
  for(const [sku,,category] of products){
    assert.equal(booths.filter(b=>b.category===category).length,1,sku);
  }
});

test('Lối vào thông thoáng. Không đi xuyên kệ, chậu cây hoặc khách',()=>{
  assert.equal(open(entrance.x,entrance.z),true);
  for(const b of booths){
    assert.equal(open(b.x,b.z),false);
    assert.equal(open(b.front.x,b.front.z),true);
    const [u,d]=local(b,b.front.x,b.front.z);
    assert.ok(Math.abs(u)<1e-5&&Math.abs(d-2.07)<1e-5);
    assert.deepEqual(pathTo(entrance,b),[]);
  }
  for(const [x,z] of [...visitors,...plants])assert.equal(open(x,z),false);
  assert.equal(open(15,-8),false);
  assert.equal(line(booths[0].front,booths[0].spot(0,-2)),false);
});

test('Đi bộ từ cửa tới 9 quầy và theo cả hai chiều giữa từng cặp quầy',()=>{
  let routes=0;
  for(const from of [entrance,...booths.map(b=>b.front)]){
    for(const {front:to,name} of booths){
      if(from===to)continue;
      const route=pathTo(from,to);
      assert.equal(route.at(-1),to,name);
      let p=from;
      for(const q of route){
        assert.ok(line(p,q),name);
        p=q;
      }
      routes++;
    }
  }
  assert.equal(routes,81);
});

test('Mô hình đầy đủ có tọa độ hợp lệ, giỏ hàng, thu ngân và biển giá theo dữ liệu',t=>{
  const labels=[];
  const ctx=new Proxy({
    createRadialGradient:()=>({addColorStop(){}}), createLinearGradient:()=>({addColorStop(){}}),
    fillText:s=>labels.push(s),
  },{get:(obj,k)=>obj[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>delete globalThis.document);
  const model=buildMarket(products.map(([sku,,,,,price])=>({sku,price:sku==='CA-CHUA'?37000:price,available:sku==='CAM-SANH'?0:4})));
  assert.equal(model.stands.length,9);
  assert.equal(model.player.contents.length,5);
  assert.ok(model.people.some(p=>p.employee));
  assert.ok(labels.includes('37.000 đ')&&labels.includes('Hết hàng'));
  let updated=0;
  const rows=products.map(([sku,,,,,price])=>({sku,price:sku==='CA-CHUA'?39000:price,available:sku==='CAM-SANH'?0:4}));
  model.updatePrices(rows,()=>updated++);
  assert.ok(updated>0&&labels.includes('39.000 đ'));
  model.updatePrices(rows,()=>assert.fail('Không cần vẽ lại biển giá khi giá giữ nguyên'));
  assert.ok(model.seller.employee && model.seller.player && !model.player.employee);
  for(const actor of [model.player,model.seller]){
    for(const running of [0,1])for(let i=0;i<120;i++){
      articulate(actor,i/120,i*Math.PI/60,1,0,running,.32);
      actor.body.updateMatrixWorld(true);
      for(const {hip,knee,foot} of actor.legs){
        assert.ok(hip.matrixWorld.elements.every(Number.isFinite));
        assert.ok(knee.rotation.x>=0&&knee.rotation.x<2.35);
        const m=foot.matrixWorld.elements;
        assert.ok(m[13]>.077&&m[13]<.48);
        for(const z of [-.056,.192])assert.ok(m[13]-.08*m[5]+z*m[9]>-.014);
      }
    }
  }
  // For a steady stride the sole should have nearly zero ground velocity.
  const seller=model.seller;
  seller.body.rotation.y=0;
  for(const run of [0,.5,1]){
    const stride=strideMetres(1,run);
    const positions=[];
    for(let i=0;i<120*Math.min(.555,.756/stride);i++){
      articulate(seller,i/120,i*Math.PI/60,1,0,run);
      seller.body.updateMatrixWorld(true);
      const m=seller.legs[1].foot.matrixWorld.elements;
      const pivot=m[9]<0?.198:-.067;
      positions.push(m[14]+pivot*m[10]-.083*m[6]-pivot+i*stride/120);
    }
    assert.ok(Math.max(...positions)-Math.min(...positions)<.003);
  }
  const arm=seller.arms[0];
  for(const active of [true,false,true]){
    articulate(seller,1.4,0,0,0,0,0,active);
    assert.equal(seller.board.visible,!active);
    assert.equal(arm.palm.visible,active);
    assert.equal(arm.fist.visible,!active);
  }
  const fast=model.draws.filter(b=>b.fast).map(b=>b.fast);
  assert.ok(fast.some(b=>b.pic));
  assert.equal(model.cashier.body.position.z,register.z);
  for(const b of [...model.draws,...fast]){
    assert.equal(b.surface.length,b.data.length);
    assert.ok(b.data.every(Number.isFinite));
    assert.equal(b.data.length%8,0);
    assert.equal(b.idx.length%3,0);
    assert.ok(b.idx.every(i=>i<b.data.length/8));
    assert.ok(b.radius>0);
  }
});

test('Dựng hình bằng CPU hiển thị khối gần nhất, đổi ánh sáng và xóa khung trước',()=>{
  let data;
  const canvas={width:64,height:64,getContext:k=>k==='2d'?{
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:img=>{data=img.data}
  }:null};
  const render=renderer(canvas),cam=new PerspectiveCamera(60,1,.095,90);
  const world=group(null,0,0,0,0,true);
  box(world,0,0,-2,1,1,1,'#ff0000');
  box(world,0,0,-4,2,2,1,'#0000ff');
  const meshes=bake(world),at=(32*64+32)*4;
  render.draw(cam,meshes,false);
  const red=data[at];
  assert.ok(red>200&&data[at+2]<25&&data[at+3]===255);
  render.draw(cam,meshes,true);
  assert.ok(data[at]<red&&data[at]>0);
  render.draw(cam,[],false);
  assert.equal(data[at+3],0);
  render.dispose();
});
test('Đi bộ, chạy, hãm và quay đầu ổn định ở nhiều tần số khung hình',()=>{
  const result=[];
  for(const fps of [15,24,30,60,90,120,144]){
    const w=createWalker();
    w.step(1/fps,0,-1);
    assert.ok(w.p.speed>0&&w.p.speed<2);
    for(let i=1;i<fps;i++)w.step(1/fps,0,-1);
    assert.ok(Math.abs(w.p.speed-2.19)<.001);
    const before=w.p.z;
    for(let i=0;i<fps;i++)w.step(1/fps);
    assert.ok(before>w.p.z&&before-w.p.z<.14);
    assert.equal(w.active,false);
    result.push(w.p.z);
    for(let i=0;i<fps;i++)w.step(1/fps,0,1,0,true);
    assert.ok(w.p.speed>3.6&&Math.abs(Math.cos(w.p.face)-1)<.001);
    w.halt();
    assert.equal(w.active,false);
  }
  assert.ok(Math.max(...result)-Math.min(...result)<.002);
});

test('Không đi nhanh hơn theo đường chéo và không trôi khi cần điều khiển ở giữa',()=>{
  const w=createWalker();
  for(let i=0;i<240;i++)w.step(1/60,.04,.02);
  assert.equal(w.p.x,entrance.x);
  assert.equal(w.p.z,entrance.z);
  for(let i=0;i<25;i++)w.step(1/60,1,1);
  assert.ok(Math.abs(w.p.speed-2.19)<.0001);
  w.reset();
  for(let i=0;i<25;i++)w.step(1/60,0,-1,Math.PI/2);
  assert.ok(w.p.x<entrance.x&&Math.abs(w.p.z-entrance.z)<1e-8);
});

test('Bám cạnh quầy nghiêng, tránh khách, không xuyên quầy kể cả khi bước dài',()=>{
  const b=booths[0],p=b.spot(0,1.4);
  slide(p,b.co-1.4*b.si,-b.si-1.4*b.co);
  const [u,d]=local(b,p.x,p.z);
  assert.ok(u>.98&&d>1.36&&d<1.4&&open(p.x,p.z));
  const q={...entrance};
  slide(q,0,-14);
  assert.ok(open(q.x,q.z)&&q.z>booths[2].z+1);
  const v={x:visitors[0][0],z:visitors[0][1]};
  const target=floorTarget(v);
  assert.ok(target&&open(target.x,target.z));
  assert.equal(floorTarget({x:bounds.left-9,z:0}),null);
  let seed=193;
  for(let i=0;i<3500;i++){
    seed=(seed*48271)%2147483647;
    slide(q,.37*Math.cos(seed),.37*Math.sin(seed));
    assert.ok(open(q.x,q.z));
  }
});

test('Đi tự động theo đường cong ở 20 và 60 FPS, cho phép giành lại điều khiển',()=>{
  const w=createWalker();
  for(const fps of [20,60]){
    for(const from of [entrance,...booths.map(b=>b.front)])for(const b of booths){
      if(from===b.front)continue;
      w.reset();Object.assign(w.p,from);
      assert.ok(w.go(b.front),b.name);
      for(let i=0;w.walkingTo && i<fps*30;i++){
        const x=w.p.x,z=w.p.z;
        w.step(1/fps);
        assert.ok(open(w.p.x,w.p.z));
        assert.ok(Math.hypot(w.p.x-x,w.p.z-z)<3.16/fps);
      }
      assert.ok(!w.walkingTo&&w.p.x===b.front.x&&w.p.z===b.front.z);
    }
  }
  w.reset();
  assert.ok(w.go(booths[2].front));w.step(.08);
  w.step(.04,1,0);
  assert.ok(!w.walkingTo&&w.p.x>entrance.x);
});

test('Đổi vai, nhập hàng, mua không đăng nhập, lưu đơn và xử lý đơn trong đúng phiên thử',()=>{
  const session=new Map([['ktp-cart-v1','untouched'],['thuc-pham-sach:session:v1','untouched']]);
  const storage={getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)};
  const sku='CA-CHUA';
  let s=createPractice(storage);
  assert.equal(s.products.length,33);
  assert.equal(s.role,'buyer');
  assert.equal(s.replenish(sku),false);
  assert.equal(s.checkout('cash'),null);
  assert.equal(s.switchRole('admin'),false);
  assert.equal(s.change(sku,1),true);
  assert.equal(s.change('BI-DO',1),true);
  assert.equal(s.total(),48000);
  assert.equal(s.change(sku,9999),false);
  assert.equal(s.change(sku,-2),false);
  assert.equal(s.switchRole('seller'),true);
  assert.equal(s.checkout('cash'),null);
  assert.equal(s.change(sku,1),false);
  const available=s.product(sku).available;
  assert.equal(s.replenish(sku),true);
  assert.equal(s.product(sku).available,available+5);
  s.switchRole('buyer');
  const o=s.checkout('card');
  assert.equal(o.total,48000);
  assert.equal(s.product(sku).available,available+4);
  assert.equal(s.count(),0);
  assert.equal(s.checkout('card'),null);
  assert.equal(s.process(o.id,'confirmed'),false);
  s.switchRole('seller');
  s=createPractice(storage);
  assert.equal(s.role,'seller');
  assert.equal(s.process(o.id,'completed'),false);
  assert.equal(s.process(o.id,'confirmed'),true);
  assert.equal(s.process(o.id,'completed'),true);
  assert.equal(s.process(o.id,'cancelled'),false);
  assert.equal(s.product(sku).available,available+4);
  s.switchRole('buyer');
  assert.equal(s.orders[0].status,'completed');
  assert.equal(s.orders[0].total,48000);
  s.reset();
  assert.equal(s.product(sku).available,available);
  assert.equal(s.orders.length,0);
  assert.equal(session.get('ktp-cart-v1'),'untouched');
  assert.equal(session.get('thuc-pham-sach:session:v1'),'untouched');
  assert.equal(session.size,3);
});

test('Hủy đơn trả hàng đúng một lần, ngay cả khi trình duyệt chặn lưu trữ',()=>{
  const deny=()=>{throw Error('Disabled')};
  const s=createPractice({getItem:deny,setItem:deny});
  const p=s.product('GA-LUOC-NGUYEN-CON'),available=p.available;
  assert.ok(s.change(p.sku,available));
  const order=s.checkout('cash');
  assert.equal(p.available,0);
  assert.equal(s.change(p.sku,1),false);
  s.switchRole('seller');
  assert.ok(s.process(order.id,'cancelled'));
  assert.equal(s.process(order.id,'cancelled'),false);
  assert.equal(p.available,available);
});

test('Mô phỏng dùng đủ ảnh sản phẩm và không gọi mô-đun đăng nhập hoặc đặt hàng thật',async()=>{
  const s=createPractice();
  for(const p of s.products){
    const row=products.find(([sku])=>sku===p.sku);
    assert.equal(p.price,row[5]);
    assert.ok(p.available>0);
    await readFile(new URL('../public/food/'+p.sku.toLowerCase()+'.webp',import.meta.url));
  }
  for(const file of ['demo3','store3','tour3','motion3','plan3','market3','register3','produce3','render3','people3','mesh3']){
    const code=await readFile(new URL('../public/ui/'+file+'.js',import.meta.url),'utf8');
    assert.doesNotMatch(code,/\bfetch\s*\(|session\.js|data-shop=|\/api\/|ktp-cart-v1/);
  }
});

test('Thu ngân vào và rời quầy qua hai lối bên, khách chỉ đứng phía trước',()=>{
  const w=createWalker();
  assert.ok(!open(register.x,register.z));
  assert.ok(open(register.x,register.z,0,true));
  assert.ok(!line(checkout.front,register,0,true));
  assert.ok(!w.go(register));
  assert.ok(w.visit(checkout));
  assert.equal(w.walkingTo,checkout.front);
  w.setStaff(true);
  const sides=new Set();
  for(const fps of [15,60,120]){
    for(const start of [entrance,...booths.map(b=>b.front)]){
      w.reset();Object.assign(w.p,start);
      assert.ok(w.visit(checkout));
      assert.equal(w.walkingTo,register);
      for(const destination of [register,start]){
        if(destination===start)assert.ok(w.go(start));
        for(let i=0;w.walkingTo&&i<fps*24;i++){
          const before={x:w.p.x,z:w.p.z};
          w.step(1/fps);
          assert.ok(open(w.p.x,w.p.z,0,true));
          assert.ok(Math.hypot(w.p.x-before.x,w.p.z-before.z)<3.16/fps);
          if(Math.abs(w.p.z-checkout.z)<.11){
            assert.ok(Math.abs(w.p.x)>checkout.w/2);
            sides.add(Math.sign(w.p.x));
          }
        }
        assert.equal(w.p.x,destination.x);assert.equal(w.p.z,destination.z);
        assert.equal(w.atRegister,destination===register);
        if(w.atRegister){
          for(let i=0;i<fps&&!w.face(checkout.angle,1/fps);i++)w.step(1/fps);
          assert.ok(Math.cos(w.p.face)>.998);
        }
      }
    }
  }
  assert.equal(sides.size,2);
});

test('Ngắt đường vào quầy và đổi vai không khiến khách kẹt phía sau bàn',()=>{
  const w=createWalker();
  w.setStaff(true);w.visit(checkout);w.step(.75);
  w.step(.02,1,0);assert.equal(w.walkingTo,undefined);
  w.visit(checkout);
  for(let i=0;i<950&&w.walkingTo;i++)w.step(1/60);
  assert.ok(w.atRegister);
  slide(w.p,0,1.5,true);
  assert.ok(w.p.z<checkout.z);
  w.setStaff(false);
  assert.ok(open(w.p.x,w.p.z));
  assert.equal(w.p.z,checkout.front.z);
  assert.equal(w.atRegister,false);
  assert.ok(w.visit(booths[0]));
  w.setStaff(true);w.visit(checkout);w.step(.12);
  w.setStaff(false);
  assert.ok(!w.active&&open(w.p.x,w.p.z));
});
