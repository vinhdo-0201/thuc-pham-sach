import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm,writeFile,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {library,publishMedia,mediaRange} from '../local/media.mjs';
import {fitVideo,playlist,mediaView,createMedia,tvDistance,television} from '../public/ui/media3.js';
import {PerspectiveCamera,Vector3} from '../public/ui/lib/three.core.min.js';
import {createViews,views} from '../public/ui/views3.js';
import {createAisles,lane} from '../public/ui/carts3.js';
import {open,street} from '../public/ui/plan3.js';
import {createPractice} from '../public/ui/store3.js';
import {manutdKits} from '../public/ui/manutdKits3.js';
import {dressSupporter,jerseyCanvas} from '../public/ui/jersey3.js';
import {GLTFLoader} from '../public/ui/lib/GLTFLoader.js';
import {roles,shopperRoles,disposeModels} from '../public/ui/assetLoader3.js';
import {group,mobile} from '../public/ui/mesh3.js';

function mockCanvas(t){
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
    {get:(s,k)=>s[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>delete globalThis.document);
}

test('Chỉ nhận video và nhạc nội bộ. Bỏ qua thư mục, tệp ẩn, liên kết và phim mẫu khi có phim riêng',async t=>{
  const root=await mkdtemp(join(tmpdir(),'ktp-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const dest=join(root,'out');
  for(const kind of ['tv','music','tv/album.mp4'])await mkdir(join(root,kind));
  const files=['tv/Cho-tuoi.mp4','tv/.a.mp4','tv/ảnh.txt','music/10.mp3','music/2.MP3','music/a.webm'];
  for(const f of files)await writeFile(join(root,f),'x');
  await symlink(join(root,'music/10.mp3'),join(root,'tv/alias.mp4')).catch(e=>{if(e.code!=='EPERM')throw e});
  await publishMedia(root,dest);
  assert.deepEqual(await library(root),{tv:['Cho-tuoi.mp4'],music:['2.MP3','10.mp3']});
  await writeFile(join(root,'tv/Chợ #1.webm'),'x');
  await publishMedia(root,dest);
  assert.deepEqual((await library(dest)).tv,['Chợ #1.webm']);
  assert.deepEqual(JSON.parse(await readFile(join(dest,'playlist.json'))),await library(root));
  const valid=playlist('tv',['../a.mp4','//bad/a.mp4','C:\\x.mp4','a.mp3','Chợ #1.webm']);
  assert.equal(valid.length,1);
  assert.ok(valid[0].url.endsWith('/media/tv/'+encodeURIComponent('Chợ #1.webm')));
  assert.doesNotMatch(mediaView(),/type=["']?file|upload|textarea|contenteditable/i);
});
test('Video ngang, dọc, vuông không bị cắt. Tua đoạn cuối và phạm vi trên 4 GiB',()=>{
  for(const [w,h] of [[3840,2160],[810,1440],[640,640],[3440,1440],[24,12]]){
    const [x,y,a,b]=fitVideo(960,540,w,h);
    assert.ok(x>=-1e-6&&y>=-1e-6&&Math.abs(a/b-w/h)<1e-6);
    assert.ok(Math.abs(a+2*x-960)<1e-6&&Math.abs(b+2*y-540)<1e-6);
  }
  const size=2**34;
  assert.deepEqual(mediaRange('bytes=-7',size),{status:206,start:size-7,end:size-1});
  assert.deepEqual(mediaRange('bytes=0-19',size),{status:206,start:0,end:19});
  for(const h of ['bytes=-0','bytes=8-5','bytes=1-2,3-4','bytes='+size+'-'])assert.equal(mediaRange(h,size),null);
});
test('Hai kênh độc lập, lặp tệp và danh sách, tua qua mốc giờ, bỏ qua tệp lỗi và giải phóng khi thoát',async t=>{
  const prev=globalThis.fetch,els=[];
  t.after(()=>{globalThis.fetch=prev;delete globalThis.Option;delete globalThis.document});
  const elem=()=>({paused:true,duration:7325,currentTime:0,setAttribute(){},removeAttribute(k){delete this[k]},
    replaceChildren(){},add(){},load(){this.error=null;this.currentTime=0},pause(){this.paused=true},
    play(){this.paused=false;this.playing();return Promise.resolve()}});
  const sections=['tv','music'].map(channel=>{
    const children={};
    return {dataset:{channel},querySelector:k=>children[k]??=elem(),querySelectorAll:()=>Object.values(children)};
  });
  globalThis.document={createElement:()=>{const e=elem();els.push(e);return e}};
  globalThis.Option=class{constructor(n){this.text=n}};
  globalThis.fetch=async()=>({ok:true,json:async()=>({tv:['a.mp4','b.webm'],music:['a.mp3','b.mp3']})});
  const manager={hidden:true},drawer={querySelectorAll:()=>sections,querySelector:k=>k==='.av-staff'?manager:elem()};
  const media=createMedia({querySelector:()=>drawer},(el,type,fn)=>el[['error','play','pause'].includes(type)?type+'Event':type]=fn,()=>{},new AbortController().signal);
  if(mobile){
    // The phone waits for the first scene frame before opening either stream.
    let scheduled;
    globalThis.requestAnimationFrame=fn=>{scheduled=fn};
    t.after(()=>delete globalThis.requestAnimationFrame);
    const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
    media.attach({width:640,height:360,getContext:()=>ctx});
    assert.ok(els.every(e=>!e.src));
    scheduled();
  }
  await new Promise(resolve=>setImmediate(resolve));
  const [tv,music]=els;
  const click=(i,av)=>sections[i].click({target:{closest:()=>({dataset:{av}})}});
  assert.ok(tv.loop&&tv.muted&&!tv.paused&&music.paused);
  click(1,'play');assert.ok(music.loop&&!music.paused);
  const original=els.map(p=>p.src);
  for(const el of els)el.ended();
  assert.deepEqual(els.map(p=>p.src),original);
  const seek=sections[0].querySelector('.av-seek input');
  seek.value=800;seek.input();tv.timeupdate();assert.equal(tv.currentTime,5860);
  assert.match(sections[0].querySelector('.av-seek small').textContent,/1:37:40 \/ 2:02:05/);
  for(const [i,el] of els.entries()){
    click(i,'loop');assert.equal(el.loop,false);
    el.ended();assert.notEqual(el.src,original[i]);
    el.ended();assert.equal(el.src,original[i]);
  }
  click(0,'play');assert.ok(tv.paused&&!music.paused);
  music.error={code:4};music.errorEvent();assert.notEqual(music.src,original[1]);
  media.dispose();assert.ok(els.every(e=>e.paused&&!e.src));
});
test('Góc nhìn dọc và ngang, tia chọn TV chỉ chạm phía trước',()=>{
  const v=createViews(),cam=new PerspectiveCamera();
  for(const ratio of [390/690,16/9])for(const view of views.filter(x=>x.radius)){
    cam.aspect=ratio;cam.fov=ratio<1?70:55;cam.updateProjectionMatrix();
    v.set(view.id);v.frame(cam,1);cam.updateMatrixWorld();
    if(view.id==='tv'){
      const dir=cam.getWorldDirection(new Vector3());
      assert.ok(Number.isFinite(tvDistance(cam.position,dir)));
      assert.equal(tvDistance(cam.position,dir.clone().negate()),Infinity);
      const {x,y,z,w,h,yaw}=television;
      for(const a of [-1,1])for(const b of [-1,1]){
        const p=new Vector3(x+a*w/2*Math.cos(yaw),y+b*h/2,z-a*w/2*Math.sin(yaw)).project(cam);
        assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);
      }
    }
    v.orbit(999,-999);v.wheel(1e4);v.frame(cam,2);
    assert.ok(cam.position.y>=.85&&cam.position.toArray().every(Number.isFinite));
  }
});
test('Mười trang phục trên đúng khung GLB, có hai mặt, vân vải và đổi độ phân giải',async t=>{
  mockCanvas(t);globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap});
  assert.equal(manutdKits.length,10);
  for(const field of ['id','style','name'])assert.equal(new Set(manutdKits.map(k=>k[field])).size,10);
  for(const k of manutdKits){
    assert.equal(shopperRoles[k.id],k.role);
    const raw=await readFile(new URL('../public/ui/models/'+roles[k.role],import.meta.url));
    const {scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
    const shirt=scene.getObjectByName('Outfit'),old=shirt.geometry;
    const uniform=dressSupporter(scene,{kit:k,jersey:jerseyCanvas(k)},4);
    assert.ok(uniform&&shirt.material.bumpMap&&shirt.material.roughnessMap);
    const {uv,position,skinWeight}=shirt.geometry.attributes;
    assert.equal(uv.count,skinWeight.count);
    let front=0,back=0;
    for(let j=0;j<uv.count;j++){
      const u=uv.getX(j),v=uv.getY(j);
      assert.ok(u>=0&&u<=1&&v>=0&&v<=1);
      if(v>.14&&v<.38&&position.getX(j)>.04){
        if(position.getZ(j)>.08&&u>.25&&u<.5)front++;
        if(position.getZ(j)<-.06&&u>.5&&u<.75)back++;
      }
    }
    assert.ok(front&&back);assert.notEqual(old,shirt.geometry);
    uniform.quality('ultra');assert.equal(shirt.material.map.image.width,mobile?256:2048);
    uniform.quality('low');assert.equal(shirt.material.map.image.width,mobile?256:1024);
    uniform.dispose();disposeModels([scene]);
  }
});
test('Lối xe đủ rộng từ hai phía, tay đặt lên xe, xe vòng qua người chơi và bảo vệ nằm ngoài lối đi',t=>{
  mockCanvas(t);
  const a=createAisles(group(null));
  assert.equal(a.walkers.length,4);assert.ok(!open(4.56,16.15)&&!open(7.91,18.45));
  for(const s of [-1,1])for(let n=0;n<410;n++){
    const p=lane(s,n/10);
    for(const d of [0,.54,1.25])assert.ok(open(p.x+d*Math.sin(p.yaw),p.z+d*Math.cos(p.yaw),.05));
  }
  for(let i=0;i<60;i++)a.step(.05,street,[]);
  a.pose(3);
  for(const {actor} of a.walkers)for(const {s,wrist} of actor.arms){
    const v=actor.body.worldToLocal(wrist.getWorldPosition(new Vector3()));
    assert.ok(v.distanceTo(new Vector3(s*.194,.989,.321))<.018);
  }
  const w=a.walkers[0],d=w.distance;
  const block=lane(w.side,d+3.5);
  let detoured=false;
  for(let i=0;i<300;i++){
    a.step(.05,block,[]);
    detoured||=!!w.path;
    assert.ok(a.free(block));
    for(const driver of a.walkers)assert.ok(open(driver.pos.x,driver.pos.z));
  }
  assert.ok(detoured&&w.distance>d+6);
  assert.equal(createPractice().products.length,104);
});
