import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { booths, local, open, line, pathTo, plants, visitors } from '../public/ui/plan3.js';
import { PerspectiveCamera } from '../public/ui/lib/three.core.min.js';
import { group, box, bake } from '../public/ui/mesh3.js';
import { renderer } from '../public/ui/render3.js';
import { buildMarket } from '../public/ui/market3.js';
import * as catalogue from '../core/seed-catalog.mjs';

const products=Object.values(catalogue).filter(Array.isArray).flat();
const entrance={x:-.16,z:4.39};

test('Trang chủ đặt cửa hàng 3D ngay dưới banner và trước phần gợi ý',async()=>{
  const home=await readFile(new URL('../public/ui/shop.js',import.meta.url),'utf8');
  const banner=home.indexOf('class="food-hero"');
  const market=home.indexOf('id="market-3d"');
  const features=home.indexOf('class="market-features"');
  assert.ok(banner>=0&&banner<market&&market<features);
  assert.match(home,/import\('\.\/tour3\.js/);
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
  for(const b of model.draws){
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
