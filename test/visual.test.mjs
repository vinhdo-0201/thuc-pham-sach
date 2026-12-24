import test from 'node:test';
import assert from 'node:assert/strict';
import {AssetLoader,disposeModels,inspectGLB,roles,shopperRoles} from '../public/ui/assetLoader3.js';
import {motionState,solveArm} from '../public/ui/characterSystem3.js';
import {floorRelief} from '../public/ui/storeEnvironment3.js';
import {Group,Bone,Vector3,Quaternion} from '../public/ui/lib/three.core.min.js';
import {createCrowd} from '../public/ui/crowd3.js';
import {createPractice} from '../public/ui/store3.js';
import {queuePoint,queuePitch,clearance} from '../public/ui/navigation3.js';
import {open,street,visitors} from '../public/ui/plan3.js';
import {paymentStart,till} from '../public/ui/timing3.js';
import {readFile} from 'node:fs/promises';

test('GLB chỉ dùng tên đã đăng ký trong cửa hàng, bỏ qua vai chưa đăng ký và từ chối phụ thuộc ngoài',async()=>{
  assert.equal(shopperRoles.length,visitors.length);
  assert.equal(new Set(Object.values(roles)).size,visitors.length+1);
  for(const id of shopperRoles)assert.match(roles[id],/^customer-[a-z]+\.glb$/);
  assert.equal(roles.cashier,'cashier.glb');
  const loader=new AssetLoader(1);
  assert.equal(await loader.load('../file'),null);
  loader.dispose();
  assert.throws(()=>inspectGLB(new ArrayBuffer(32)));
  // Header-only negative fixtures. No meshes or images.
  for(const bad of [{buffers:[{uri:'elsewhere.bin'}]},{images:[{uri:'x.jpg'}]},
    {skins:[]},{animations:[]},{extensionsUsed:['KHR_draco_mesh_compression']}]){
    const json=Buffer.from(JSON.stringify({buffers:[{}],skins:[{}],animations:[{}],...bad}));
    const data=Buffer.alloc(20+json.length);
    data.write('glTF');data.writeUInt32LE(2,4);data.writeUInt32LE(data.length,8);
    data.writeUInt32LE(json.length,12);data.write('JSON',16);json.copy(data,20);
    assert.throws(()=>inspectGLB(data.buffer),/skin/);
  }
});

test('Thư viện GLB r180 ở Pages dùng cùng một bản Three.js và tài nguyên được giải phóng một lần',async()=>{
  const {GLTFLoader}=await import('../docs/ui/lib/GLTFLoader.js');
  const {clone}=await import('../docs/ui/lib/SkeletonUtils.js');
  const {RoomEnvironment}=await import('../docs/ui/lib/RoomEnvironment.js');
  const {REVISION,Group:CoreGroup}=await import('../docs/ui/lib/three.core.min.js');
  const {Group:RenderGroup}=await import('../docs/ui/lib/three.module.min.js');
  assert.equal(REVISION,'180');assert.equal(CoreGroup,RenderGroup);
  assert.equal(typeof GLTFLoader,'function');assert.equal(typeof clone,'function');
  const room=new RoomEnvironment();room.dispose();
  let releases=0,closed=0;
  const dispose=()=>releases++,map={isTexture:true,dispose,image:{close(){closed++}}};
  const material={dispose,map,normalMap:map},geometry={dispose};
  const scene={traverse(cb){cb({material,geometry});cb({material:[material],geometry})}};
  disposeModels([scene,scene]);assert.equal(releases,3);assert.equal(closed,1);
  const site=await readFile(new URL('../docs/cho-3d/index.html',import.meta.url),'utf8');
  assert.match(site,/src="\/thuc-pham-sach\/ui\/demo3\.js\?v=/);
});

test('IK đạt cổ tay khi vai xoay và giữ nguyên chiều dài cánh tay',()=>{
  const frame=new Group(),upper=new Bone(),lower=new Bone(),hand=new Bone();
  frame.add(upper);upper.add(lower);lower.add(hand);
  frame.position.set(3,1.4,-2);frame.rotation.y=1.21;
  lower.position.y=-.28;hand.position.y=-.265;
  const wrist=new Group(),elbow=new Group();
  wrist.position.set(3.28,1.25,-1.76);elbow.position.set(3.04,1.1,-1.7);
  solveArm({upper,lower,hand,correction:new Quaternion()},{wrist,elbow});
  assert.ok(hand.getWorldPosition(new Vector3()).distanceTo(wrist.position)<1e-6);
  assert.equal(lower.position.length(),.28);assert.equal(hand.position.length(),.265);
});

test('Trạng thái clip theo đúng đồng hồ giao dịch và không đổi dữ liệu',()=>{
  const items=[{price:24000}],c={stage:'pay',items,clock:1};
  assert.equal(motionState(c,true),'scan_item');assert.equal(motionState(c),'place_on_counter');
  c.clock=paymentStart(1)+till.tap;
  assert.equal(motionState(c),'pay');
  c.clock=paymentStart(1)+till.pickup+.001;
  assert.equal(motionState(c),'carry_bag');
  assert.equal(motionState({stage:'browse',clock:2,pause:1}),'reach_pick');
  assert.equal(motionState({stage:'queue'}),'hold_basket');
  assert.equal(motionState({stage:'shop',anim:.8}),'walk');
  assert.equal(motionState(null,true),'idle');
  assert.deepEqual(items,[{price:24000}]);
  const tex=floorRelief(32);
  assert.equal(tex.length,32*32*4);
  assert.ok(tex[2]>tex[(16*32+16)*4+2]);
});

test('Làn chờ không đi xuyên nhau, khách vẫn mua và rời quầy trong 5 phút',()=>{
  assert.equal(visitors.length,9);
  for(let i=0;i<visitors.length;i++){
    const p=queuePoint(i);assert.ok(open(p.x,p.z));
    if(i)assert.ok(Math.abs(p.z-queuePoint(i-1).z-queuePitch)<1e-6);
  }
  for(const fps of [6,24,60]){
    const store=createPractice();
    let sales=0;
    const crowd=createCrowd(store,e=>{if(e==='sale')sales++});
    for(let n=0;n<300*fps;n++){
      crowd.step(1/fps,street);
      const live=crowd.customers.filter(c=>c.visible);
      for(const a of live)for(const b of live)if(a.id<b.id)
        assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=clearance-1e-6,'Khoảng cách ở '+fps+' FPS');
    }
    assert.ok(sales>=10);assert.ok(crowd.customers.every(c=>c.visit>=2));
    crowd.dispose();
  }
});
