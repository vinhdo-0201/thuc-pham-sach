import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {models} from '../public/ui/models3.js';
import {roles,shopperRoles,inspectGLB,disposeModels} from '../public/ui/assetLoader3.js';
import {GLTFLoader} from '../public/ui/lib/GLTFLoader.js';
import {Vector3} from '../public/ui/lib/three.core.min.js';
import {clone} from '../public/ui/lib/SkeletonUtils.js';
import {makeRig,sockets} from '../public/ui/characterSystem3.js';
import {person} from '../public/ui/people3.js';
import {createCrowd} from '../public/ui/crowd3.js';
import {createPractice} from '../public/ui/store3.js';
import {queuePoint,clearance,playerSpace} from '../public/ui/navigation3.js';
import {angleDelta} from '../public/ui/motion3.js';
import {visitors,open,street} from '../public/ui/plan3.js';
import {till,take,paymentStart} from '../public/ui/timing3.js';

test('Chín khách và thu ngân có khớp riêng, khớp tay đúng tọa độ và thời lượng giao dịch',async t=>{
  // Node has no image decoder. Only replace that browser primitive. Use the
  // deployed GLTFLoader, actual buffers, skeleton, mixer and socket math.
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async blob=>{
    assert.ok(blob.size>0);
    return {width:1,height:1,close(){}};
  };
  t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap});
  const fingerprints={faces:new Set(),hair:new Set(),clothes:new Set()};
  const hairstyles=new Set(),outfits=new Set();
  let total=0;
  for(const [role,file] of Object.entries(roles)){
    const bytes=await readFile(new URL('../public/ui/models/'+file,import.meta.url));
    total+=bytes.length;
    const published=await readFile(new URL('../docs/ui/models/'+file,import.meta.url));
    assert.ok(bytes.equals(published),file);
    const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16);
    assert.equal(hash,models[role]);
    const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length);
    const json=inspectGLB(buffer);
    assert.ok(json.images.length&&json.images.every(i=>i.bufferView!=null&&!i.uri));
    assert.ok(json.meshes.every(m=>m.primitives.every(p=>p.attributes.WEIGHTS_0!=null&&p.attributes.JOINTS_0!=null)));
    const gltf=await new GLTFLoader().parseAsync(buffer,'');
    const employee=role==='cashier',woman=employee||shopperRoles.indexOf(role)%2===0;
    const profile=json.asset.extras;
    assert.equal(profile.profile,role);
    assert.equal(profile.role,employee?'cashier':woman?'female':'male');
    if(!employee){
      hairstyles.add(profile.hair);outfits.add(profile.outfit);
      // Hash the actual positions, excluding everything below the jaw
      // for the face check. A recolour or accessory alone must fail.
      for(const [key,part] of [['faces','Body'],['hair','HairCards'],['clothes','Outfit']]){
        const mesh=gltf.scene.getObjectByName(part);
        assert.ok(mesh.isSkinnedMesh);
        const attr=mesh.geometry.attributes.position;
        const xyz=[];
        for(let i=0;i<attr.count;i++){
          const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
          if(part==='Body'&&(y<1.47||y>1.62||z<.07||Math.abs(x)>.069))continue;
          xyz.push(x,y,z);
        }
        assert.ok(xyz.length>300,role+' '+key);
        fingerprints[key].add(createHash('sha256').update(new Float32Array(xyz)).digest('hex'));
        if(part==='Body'){
          assert.ok(mesh.material.map&&mesh.material.roughnessMap&&mesh.material.normalMap);
          assert.ok(mesh.material.specularIntensity<.5);
          assert.ok(mesh.morphTargetDictionary.blink!==undefined);
        }
      }
    }
    const durations=Object.fromEntries(gltf.animations.map(a=>[a.name,a.duration]));
    assert.ok(durations.idle>0);
    if(!employee)assert.ok(durations.walk>0&&durations.hold_basket>0&&durations.carry_bag>0);
    const timings=employee?{scan_item:till.period}:{reach_pick:take.end,place_on_counter:till.period,pay:till.pickup};
    for(const [name,duration] of Object.entries(timings))assert.ok(Math.abs(durations[name]-duration)<1e-5,name);
    const a=person(null,.7,-1.2,.37,{employee,woman,style:'short',size:1.04,shirt:'#6688bb',pants:'#222233'});
    const copy=clone(gltf.scene),hand=copy.getObjectByName('RightHand');
    assert.notEqual(hand,gltf.scene.getObjectByName('RightHand'));
    const rig=makeRig(a,copy,gltf.animations);
    const palette=new Set();
    copy.traverse(o=>{if(o.isSkinnedMesh)palette.add(o.skeleton)});
    assert.equal(palette.size,1);
    if(role==='mai'){
      const skirt=copy.getObjectByName('Outfit');
      const sample=angle=>{
        a.legs[0].hip.rotation.x=angle;
        rig.update(.1,{stage:'shop',phase:.4,anim:.9,items:[]});
        return skirt.morphTargetInfluences[skirt.morphTargetDictionary.stride];
      };
      assert.ok(sample(.9)>.8);
      assert.equal(sample(0),0);
    }
    const c={id:3,visit:0,stage:'pay',clock:0,anim:0,phase:1.1,items:[{}]};
    for(const [i,time] of [till.start+till.scan,paymentStart(1)+till.tap,paymentStart(1)+till.pickup].entries()){
      c.clock=time;
      a.core.rotation.set(.1*i,.27,.04);
      a.arms[0].arm.rotation.x=-.6-.15*i;
      a.arms[0].elbow.rotation.x=-.44;
      a.arms[0].wrist.rotation.set(.18,.31,-.16);
      rig.update(time,c);
      const handle=o=>o.localToWorld(new Vector3(...sockets.bag));
      assert.ok(handle(hand).distanceTo(handle(a.arms[0].wrist))<1e-5);
    }
    assert.ok(a.body.rigged);
    rig.dispose();assert.equal(a.body.rigged,false);
    disposeModels(gltf.scenes);
  }
  for(const k of [...Object.values(fingerprints),hairstyles,outfits])assert.equal(k.size,9);
  assert.ok(total<18*1024*1024,'Tổng dung lượng của cả 10 GLB');
});

test('Mười ba khách có điểm xuất phát riêng và đi vòng nếu người chơi đứng sát lối ra',()=>{
  const s=createPractice(),crowd=createCrowd(s);
  assert.equal(crowd.customers.length,13);
  for(const [i,[x,z]] of visitors.entries()){
    assert.ok(open(x,z));
    assert.equal(crowd.customers[i].x,x);
    assert.equal(crowd.customers[i].z,z);
  }
  for(const player of [{x:.85,z:-2.4},{x:.79,z:13.6},street]){
    const before=s.sales;
    for(let i=0;i<30*120;i++)crowd.step(1/30,player);
    assert.ok(s.sales>=before+6);
  }
  assert.ok(crowd.customers.every(c=>c.visit>0));
  crowd.dispose();
  assert.ok(s.products.every(p=>p.picked===0));
});

test('Không quay ngoắt, đảo vận tốc giữa hai bước hay chồng khách khi đi qua lối hẹp',()=>{
  const crowd=createCrowd(createPractice()),dt=1/30;
  const previous=new Map();
  for(let i=0;i<300/dt;i++){
    crowd.step(dt,street);
    for(const c of crowd.customers){
      if(!c.visible){previous.delete(c);continue}
      const before=previous.get(c);
      const sample={x:c.x,z:c.z,face:c.face,dx:0,dz:0};
      if(before){
        sample.dx=(c.x-before.x)/dt;sample.dz=(c.z-before.z)/dt;
        assert.ok(Math.abs(angleDelta(before.face,c.face))<=4.8*dt+1e-7);
        if(Math.hypot(before.dx,before.dz)>.25&&Math.hypot(sample.dx,sample.dz)>.25)
          assert.ok(sample.dx*before.dx+sample.dz*before.dz>=0,'Đổi hướng quá 90° trong một bước');
      }
      previous.set(c,sample);
      for(const other of crowd.customers)if(other.visible&&other.id<c.id)
        assert.ok(Math.hypot(c.x-other.x,c.z-other.z)>=clearance-1e-6);
    }
  }
  assert.ok(crowd.customers.every(c=>c.visit>=2));
  crowd.dispose();
});

test('Người chơi chắn máy quét, khách trả tiền bên cạnh và tự trở về giữa khi lối trống',()=>{
  const store=createPractice(),crowd=createCrowd(store),spot=queuePoint(0);
  const served=new Set();
  for(let i=0;i<30*60;i++){
    crowd.step(1/30,spot);
    for(const c of crowd.customers)if(c.visible){
      assert.ok(Math.hypot(c.x-spot.x,c.z-spot.z)>=playerSpace-1e-6);
      if(c.stage==='pay'){
        assert.equal(c,crowd.queue[0]);assert.ok(Math.abs(c.counterX)>1);served.add(c.id);
      }
    }
  }
  assert.ok(store.sales>=3&&served.size>=3);
  const before=store.sales;
  for(let i=0;i<30*40&&store.sales<before+2;i++)crowd.step(1/30,street);
  assert.equal(store.sales,before+2);
  assert.ok(crowd.customers.some(c=>c.stage==='depart'&&c.counterX===0));
  crowd.dispose();
});

test('Đóng nhân vật chỉ thu hồi phần bộ nhớ của chúng trong WebGL dùng chung',async()=>{
  const {characterContext}=await import('../public/ui/lighting3.js');
  const gl={live:new Set(),width:800};
  for(const type of ['Buffer','Framebuffer','Texture']){
    gl['create'+type]=function(){
      const object={type};
      this.live.add(object);return object;
    };
    gl['delete'+type]=function(object){
      assert.equal(object.type,type);
      assert.ok(this.live.delete(object),'Đã giải phóng trước đó');
    };
  }
  Object.defineProperty(gl,'drawingBufferColorSpace',{set(value){
    assert.equal(this,gl);this.space=value;
  }});
  const rack=gl.createBuffer(),group=characterContext(gl);
  const {context}=group;
  context.drawingBufferColorSpace='srgb';assert.equal(gl.space,'srgb');
  assert.equal(context.width,800);
  gl.width=640;assert.equal(context.width,640);
  const map=context.createTexture();
  context.createFramebuffer();context.createBuffer();
  context.deleteTexture(map);
  group.dispose();group.dispose();
  assert.deepEqual([...gl.live],[rack]);
});
