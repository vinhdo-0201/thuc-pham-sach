import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { booths, checkout, register, local, open, line, pathTo, plants, visitors, slide, floorTarget, bounds } from '../public/ui/plan3.js';
import { PerspectiveCamera, Vector3 } from '../public/ui/lib/three.core.min.js';
import { group, box, bake } from '../public/ui/mesh3.js';
import { renderer } from '../public/ui/render3.js';
import { buildMarket } from '../public/ui/market3.js';
import { createWalker, strideMetres } from '../public/ui/motion3.js';
import { createPractice } from '../public/ui/store3.js';
import { damp, ground, mats } from '../public/ui/life3.js';
import { articulate, person } from '../public/ui/people3.js';
import {range,productPhoto,extraItem} from '../public/ui/assortment3.js';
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
  assert.equal(booths.length,17);
  assert.equal(booths.filter(b=>b.id==='pay').length,1);
  for(const [sku,,category] of products){
    assert.equal(booths.filter(b=>b.category===category).length,1,sku);
  }
});

test('Lối vào thông thoáng. Không đi xuyên kệ hoặc chậu cây',()=>{
  assert.equal(open(entrance.x,entrance.z),true);
  for(const b of booths){
    assert.equal(open(b.x,b.z),false);
    assert.equal(open(b.front.x,b.front.z),true);
    const [u,d]=local(b,b.front.x,b.front.z);
    assert.ok(Math.abs(u)<1e-5&&Math.abs(d-2.07)<1e-5);
    assert.deepEqual(pathTo(entrance,b),[]);
  }
  for(const [x,z] of plants)assert.equal(open(x,z),false);
  assert.equal(open(15,-8),false);
  assert.equal(line(booths[0].front,booths[0].spot(0,-2)),false);
});

test('Đi bộ từ cửa tới 17 quầy và tủ và theo cả hai chiều giữa từng cặp quầy',()=>{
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
  assert.equal(routes,17*17);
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
  assert.equal(model.stands.length,17);
  for(const label of ['Thực phẩm sạch','Đồ hộp','Đậu hũ','Trứng & Gạo','NƯỚC ÉP | 4°C','SỮA TƯƠI | 4°C','NƯỚC NGỌT | 4°C','SỮA HỘP | 4°C','Cola','Chanh ga','Soda cam','Soda nho','Sữa dâu','Sữa cacao','Sữa đậu','Sữa chuối','Sữa vani','Sữa gạo','Soda đào','Soda dứa'])
    assert.ok(labels.includes(label),label);
  assert.ok(labels.filter(s=>s==='Thực phẩm sạch').length>=4);
  assert.ok(!labels.some(s=>/Th c ph m s ch/.test(s)));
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

test('Bám cạnh quầy nghiêng, tránh chậu cây, không xuyên quầy kể cả khi bước dài',()=>{
  const b=booths[0],p=b.spot(0,1.4);
  slide(p,b.co-1.4*b.si,-b.si-1.4*b.co);
  const [u,d]=local(b,p.x,p.z);
  assert.ok(u>.98&&d>1.36&&d<1.4&&open(p.x,p.z));
  const q={...entrance};
  slide(q,0,-14);
  assert.ok(open(q.x,q.z)&&q.z>booths[2].z+1);
  const v={x:plants[0][0],z:plants[0][1]};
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
  assert.equal(s.products.length,104);
  assert.equal(s.role,'buyer');
  assert.equal(s.receive([{sku,qty:5}]),false);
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
  assert.equal(s.receive([{sku,qty:5}]).type,"in");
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
  assert.equal(range.length,71);
  for(const p of s.products){
    if(extraItem(p.sku)){
      assert.equal(p.price,extraItem(p.sku).price);
      assert.ok(p.available>0);
      assert.match(productPhoto(p.sku),/^data:image\/svg\+xml/);
      continue;
    }
    const row=products.find(([sku])=>sku===p.sku);
    assert.equal(p.price,row[5]);
    assert.ok(p.available>0);
    await readFile(new URL('../public/food/'+p.sku.toLowerCase()+'.webp',import.meta.url));
  }
  for(const file of ['demo3','store3','tour3','life3','motion3','plan3','market3','register3','produce3','render3','people3','mesh3','shelf3','arrival3','delivery3','crowd3','checks3','audit3','timing3','shopping3','watch3']){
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

test('Lò xo chuyển trạng thái theo giây, độc lập với tần số khung hình',()=>{
  const samples=[];
  for(const fps of [24,30,60,120]){
    const s={};damp(s,'wrist',0,12,0);
    for(let j=0;j<fps/2;j++)damp(s,'wrist',.3,12,1/fps);
    assert.ok(s.wrist.x>0&&s.wrist.x<.3);
    samples.push(s.wrist.x);
  }
  assert.ok(Math.max(...samples)-Math.min(...samples)<1e-12);
  for(const [x,z,w] of mats){
    assert.equal(ground(x,z),.012);
    assert.equal(ground(x+w/2+.02,z),0);
    assert.ok(ground(x+w/2-.012,z)<.012);
  }
});

function shopper(){
  const a=person(group(null),0,0,Math.PI,{
    player:true,basket:true,shirt:'#185634',pants:'#222443',style:'ponytail'});
  a.handle=group(a.arms[0].wrist,.032,-.08317,.004,0,true);
  return a;
}
test('Chân chịu lực giữ nguyên trên nền khi đi, chạy, chuyển hướng và phanh',()=>{
  for(const fps of [30,60,120]){
    const a=shopper(),walker=createWalker(),p=walker.p;
    let time=0,locked=0,air=0,step=0,peak=0;
    for(const [z,run,duration] of [[0,false,.6],[-1,false,1.3],[-1,true,.9],[1,false,1],[0,false,1.4]]){
      for(let j=0;j<Math.floor(fps*duration);j++){
        time+=1/fps;
        walker.step(1/fps,0,z,0,run);
        a.body.position.set(p.x,0,p.z);a.body.rotation.y=p.face;
        articulate(a,time,p.phase,p.anim,0,p.run,p.lean,false,p.brake,{turn:p.turn});
        a.body.updateMatrixWorld(true);
        for(const l of a.legs){
          const heel=new Vector3(0,-.083,-.067).applyMatrix4(l.foot.matrixWorld);
          const toe=new Vector3(0,0,.071).applyMatrix4(l.toe.matrixWorld);
          const gap=Math.min(heel.y-ground(heel.x,heel.z),toe.y-ground(toe.x,toe.z));
          assert.ok(gap>-.002,'Không xuyên sàn');
          assert.ok(l.knee.rotation.x>0&&l.knee.rotation.x<2.35);
          if(gap>.08)air++;
          if(l.replant)step++;
          const ankle=new Vector3().setFromMatrixPosition(l.foot.matrixWorld);
          const target=new Vector3(l.goal.x,l.goal.y,l.goal.z).applyMatrix4(a.body.matrixWorld);
          assert.ok(ankle.distanceTo(target)<.001);
          if(l.stance&&!l.replant&&l.goal.roll===0){
            if(l.previous===l.anchor){
              assert.ok(heel.distanceTo(l.point)<.001);
              locked++;
            }
            l.point=heel;l.previous=l.anchor;
          }else l.previous=null;
        }
        const hand=new Vector3(.032,-.08317,.004).applyMatrix4(a.arms[0].wrist.matrixWorld);
        assert.ok(hand.distanceTo(new Vector3().setFromMatrixPosition(a.handle.matrixWorld))<1e-7);
        peak=Math.max(peak,Math.abs(a.life.s.pitch.x));
      }
    }
    assert.ok(locked>fps/3&&air>0&&step>0);
    assert.ok(peak>.075&&peak<.55);
    assert.ok(a.legs.every(l=>l.stance&&!l.replant));
    assert.ok(Math.abs(a.life.s.pitch.x)<.02);
  }
});
test('Chớp mắt không bóp nhãn cầu, nhân vật có nhịp riêng và chào khách đến gần',()=>{
  const a=shopper(),c=person(group(null),0,0,0,{
    employee:true,style:'bun',shirt:'#fff7ef',pants:'#424242'});
  let closed=false,reopened=false,offset=false,nod=false;
  for(let i=0;i<600;i++){
    const t=i/60;
    articulate(a,t,0,0,0,0,0,false,0,{inspect:t>2&&t<3});
    articulate(c,t,0,0,1.39,0,0,true,0,{target:{x:.45,z:t<3?8:2}});
    assert.equal(a.eyes[0].scale.y,1);
    const lid=a.eyes[0].lid.rotation.x;
    if(lid>.49){
      closed=true;
      assert.ok(a.eyes[0].position.z<.0725);
    }
    if(closed&&lid===0)reopened=true;
    if(Math.abs(lid-c.eyes[0].lid.rotation.x)>.34)offset=true;
    if(t>3&&c.life.greet===3)nod=true;
    if(i===161)assert.ok(a.life.s.reach.x>.9);
  }
  assert.ok(closed&&reopened&&offset&&nod);
  assert.ok(a.life.s.reach.x<.01);
});

test('Cửa trượt phản ứng với khách và chỉ mở cửa kho khi có nhân viên',async t=>{
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},
    {get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>delete globalThis.document);
  const {buildExterior}=await import('../public/ui/arrival3.js');
  const {frontZ,backZ}=await import('../public/ui/plan3.js');
  const area=buildExterior(group(null),null,()=>{});
  const player={x:0,z:backZ};
  area.update(.4,player,[{x:.76,z:frontZ}],false);
  assert.equal(area.front.amount,1);assert.equal(area.rear.amount,0);
  assert.ok(area.front.leaves.every(p=>Math.abs(p.leaf.position.x)>area.front.span));
  area.update(1,player,[],true);
  assert.equal(area.front.amount,0);assert.equal(area.rear.amount,1);
  area.update(1,{x:0,z:0},[],true);
  assert.equal(area.rear.amount,0);
});
