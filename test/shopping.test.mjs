import test from 'node:test';
import assert from 'node:assert/strict';
import {createPractice} from '../public/ui/store3.js';
import {createCrowd} from '../public/ui/crowd3.js';
import {articulate} from '../public/ui/people3.js';
import {buildMarket} from '../public/ui/market3.js';
import {pickupSpot} from '../public/ui/shelf3.js';
import {take,till,registerState,activity,paymentStart} from '../public/ui/timing3.js';
import {subject,createWatch} from '../public/ui/watch3.js';
import {Vector3,PerspectiveCamera} from '../public/ui/lib/three.core.min.js';
import {street,open} from '../public/ui/plan3.js';

for(const fps of [6,24,60])test('Khách lấy và quét từng món, mỗi giỏ chỉ thu tiền một lần ở '+fps+' FPS',()=>{
  const store=createPractice(),picked=new Map(),sold=new Map(),receipts=new Set();
  const stock=new Map(store.products.map(p=>[p.sku,p.available]));
  const crowd=createCrowd(store,(event,data)=>{
    if(event==='pick'){
      const owner=crowd.customers.find(c=>c.hand===data);
      assert.ok(owner&&owner.clock-owner.pause>=take.contact);
      assert.equal(owner.packs.length,owner.items.length+1);
      assert.equal(owner.packs.at(-1).sku,data.sku);
      assert.equal(data.available,stock.get(data.sku)-1);
      stock.set(data.sku,data.available);
      picked.set(data.sku,(picked.get(data.sku)||0)+1);
    }
    if(event==='sale'){
      assert.ok(!receipts.has(data.id));
      receipts.add(data.id);
      for(const {sku,qty} of data.lines){
        assert.equal(qty,1);
        assert.equal(store.product(sku).available,stock.get(sku));
        sold.set(sku,(sold.get(sku)||0)+qty);
      }
    }
  });
  const history=new Map();
  let largest=0,paid=0,exits=0;
  for(let i=0;i<124*fps;i++){
    crowd.step(1/fps,street);
    for(const c of crowd.customers){
      const key=c.id+'-'+c.visit;
      const state=history.get(key)||{scan:0,sawHand:0,paid:false};
      history.set(key,state);
      assert.deepEqual(c.packs.map(p=>p.sku),[...c.items,...(c.hand?[c.hand]:[])].map(p=>p.sku));
      if(c.hand){
        state.sawHand=Math.max(state.sawHand,c.packs.length);
        assert.ok(c.clock-c.pause<take.release);
      }
      if(c.stage==='pay'){
        assert.equal(crowd.queue[0],c);
        assert.equal(c.items.length,state.sawHand);
        largest=Math.max(largest,c.items.length);
        const count=c.items.filter((_,j)=>c.clock>=till.start+till.period*j+till.scan).length;
        assert.equal(c.scanned,count);
        assert.ok(c.scanned===state.scan||c.scanned===state.scan+1);
        state.scan=c.scanned;
        assert.equal(c.pause,paymentStart(c.items.length)+till.leave);
        if(registerState(c).paid>=till.tap)assert.equal(c.scanned,c.items.length);
      }else if(c.stage==='depart'&&!state.paid){
        assert.equal(state.scan,c.items.length);
        assert.ok(state.scan>0);
        paid++;state.paid=true;
        assert.deepEqual(store.ledger.at(-1).lines.map(l=>l.sku),c.items.map(p=>p.sku));
      }else if(!c.visible){
        assert.equal(c.packs.length,0);
        assert.equal(c.hand,null);
        if(!state.gone){state.gone=true;exits++}
      }
    }
  }
  assert.equal(largest,3);assert.ok(exits>=4);
  assert.equal(store.sales,paid);assert.equal(paid,receipts.size);
  assert.equal(store.revenue,store.products.reduce((n,p)=>n+(sold.get(p.sku)||0)*p.price,0));
  for(const p of store.products)assert.equal(p.picked,(picked.get(p.sku)||0)-(sold.get(p.sku)||0));
  crowd.dispose();
});

test('Khóa mặt hàng khi khách đang với tay không sinh sản phẩm trong giỏ',()=>{
  const s=createPractice(),crowd=createCrowd(s);
  const c=crowd.customers[0];
  for(let i=0;i<400&&(c.stage!=='browse'||c.clock<c.pause+.35);i++)crowd.step(.05,street);
  assert.equal(activity(c),'Với tay lấy hàng');
  const item=c.item,initial=item.available;
  const blocked=new Set([item.sku]);
  for(let i=0;i<100;i++)crowd.step(.05,street,blocked);
  assert.equal(item.available,initial);
  assert.equal(item.picked,0);
  assert.ok(!c.packs.some(r=>r.sku===item.sku));
  crowd.dispose();
});

test('Camera theo đúng khách, bỏ qua người đã rời đi và khôi phục tốc độ',()=>{
  const c=createCrowd(createPractice()).customers;
  for(const customer of c)customer.visible=customer.id>=1&&customer.id<=3;
  c[1].stage='queue';c[2].stage='pay';c[3].stage='outside';
  assert.equal(subject(c),c[2]);
  assert.equal(subject(c,c[3]),c[1]);
  c[4].visible=true;assert.equal(subject(c,c[3]),c[4]);
  const bar={firstElementChild:{children:[{},{},{}]},querySelector:()=>({setAttribute(){}})};
  const view=createWatch({classList:{toggle(){}},querySelector:()=>bar});
  view.set(c[3]);view.setRate(.5);
  assert.equal(view.rate,.5);
  for(const aspect of [.48,1,1.8]){
    const cam=new PerspectiveCamera(53,aspect,.08,60);
    view.frame(cam,0);
    assert.ok(cam.position.toArray().every(Number.isFinite));
    assert.match(bar.firstElementChild.children[1].textContent,/Rời siêu thị/);
  }
  const payer=c[2];
  payer.items=[{name:'Nấm',price:15000},{name:'Gà',price:250000},{name:'Mực',price:119000}];
  view.set(payer);
  const cam=new PerspectiveCamera(50,1.6,.08,60);
  for(const [i,amount] of [0,15000,265000,384000].entries()){
    payer.scanned=i;
    payer.clock=till.start+i*till.period;
    view.frame(cam,payer.clock);
    assert.equal(bar.firstElementChild.children[2].textContent,'Đã quét '+i+' / 3 · '+amount.toLocaleString('vi-VN')+' đ');
  }
  payer.clock+=till.tap+.05;
  view.frame(cam,payer.clock);
  assert.equal(bar.firstElementChild.children[2].textContent,'Đã trả · 384.000 đ');
  view.set(null);
  assert.equal(view.rate,1);assert.ok(bar.hidden);
  c.forEach(p=>p.visible=false);
  assert.equal(subject(c),null);
});

test('Tay chạm đúng mẫu trên kệ, khách giữ đủ ba món đến khi nhận túi',t=>{
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(obj,k)=>obj[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>delete globalThis.document);
  const store=createPractice(),model=buildMarket(store.products);
  const palm=a=>a.arms[1].wrist.localToWorld(new Vector3(-.063,-.108,.006));
  const world=node=>node.getWorldPosition(new Vector3());
  const start=model.draws.length;
  let time=0;
  for(const a of model.people.slice(0,4))for(const item of store.products){
    const shelf=model.stands.find(b=>b.category===item.category);
    for(const available of [1,2,4,5,item.available,8,12,15,24]){
      const target=pickupSpot(shelf,{...item,available});
      assert.ok(open(target.stance.x,target.stance.z,.035),item.name);
      const c={stage:'browse',clock:1+take.contact,pause:1,chosen:true,item,hand:item,items:[],packs:[target],shelf,target};
      a.body.position.set(target.stance.x,0,target.stance.z);a.body.rotation.y=shelf.angle+Math.PI;
      articulate(a,time+=.5,0,0,1,0,0,false,0,{customer:c,goods:model.goods,browse:true,target:target.aim});
      const slot=a.goods[0];
      assert.ok(slot.source.parts.length);
      assert.ok(slot.parts.every((p,i)=>p.data===slot.source.parts[i].data&&p.pic===slot.source.parts[i].pic));
      assert.ok(world(slot.node).distanceTo(world(slot.source.bin))<.0001);
      assert.ok(palm(a).distanceTo(world(slot.node))<.004,item.name);
    }
  }
  const crowd=createCrowd(store,()=>model.updatePrices(store.products,()=>{}));
  const a=model.people[0],c=crowd.customers[0];
  a.life=null;
  let seen=0,paid=0,scans=0,previousBag,contacts=0;
  // Include the extra checkout time for the larger FIFO, including departure.
  const visitLimit=100+(crowd.customers.length-9)*(till.start+till.period+till.leave);
  for(let i=0;i<24*visitLimit&&c.visible;i++){
    crowd.step(1/24,street);
    if(!c.visible)break;
    a.body.position.set(c.x,0,c.z);a.body.rotation.y=c.face;
    articulate(a,i/24,c.phase,c.anim,1.39,0,.21*c.turn,false,0,{customer:c,goods:model.goods,browse:c.stage==='browse',target:c.target?.aim});
    assert.equal(a.goods.filter(g=>g.node.visible).length,c.packs.length);
    if(c.hand)assert.ok(palm(a).distanceTo(world(a.goods[c.packs.length-1].node))<.014);
    if(c.stage==='pay'){
      const {index,progress,paid:seconds}=registerState(c);
      if(seconds>1.56){
        const center=world(a.paperBag);
        if(previousBag)assert.ok(previousBag.distanceTo(center)<.174,'Túi nhảy giữa hai khung hình');
        if(seconds<till.pickup)assert.ok(Math.abs(center.y-1.083)<.003);
        if(seconds>=till.pickup){
          const socket=a.paperBag.localToWorld(new Vector3(0,.257,0));
          assert.ok(world(a.handle).distanceTo(socket)<.001);
          contacts++;
        }
        previousBag=center;
      }
      const obj=world(a.goods[index].node);
      if(progress>till.grip&&progress<till.belt)assert.ok(palm(a).distanceTo(obj)<.015);
      if(progress>=till.reader&&progress<2.2){
        const employee=model.cashier;
        articulate(employee,i/24,0,0,6.95,0,0,true,0,{payer:c,goods:model.goods,scanTime:c.clock,target:a.body.position});
        const hands=employee.arms.map(({wrist,s})=>wrist.localToWorld(new Vector3(-s*.063,-.108,.006)).distanceTo(obj));
        assert.ok(Math.min(...hands)<.015);
      }
      scans=Math.max(scans,c.scanned);
      continue;
    }
    const bag=['depart','exit','outside'].includes(c.stage);
    const holder=bag?a.paperBag:a.carrying;
    for(const [j,item] of c.items.entries()){
      const slot=a.goods[j],p=holder.worldToLocal(world(slot.node));
      assert.ok(holder.visible);
      assert.equal(slot.source.sku,item.sku);
      assert.ok(Math.abs(p.x)<.115&&Math.abs(p.z)<.11&&Math.abs(p.y)<.13);
    }
    if(bag)paid=c.items.length;
    else seen=Math.max(seen,c.items.length);
  }
  assert.ok(contacts>=15);assert.equal(seen,3);assert.equal(scans,seen);assert.equal(paid,seen);
  assert.equal(c.visible,false);
  const instances=model.people.slice(0,4).flatMap(p=>p.goods).reduce((n,g)=>n+g.parts.length,0);
  assert.equal(model.draws.length,start+instances);
  crowd.dispose();
});
