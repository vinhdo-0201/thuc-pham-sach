import test from 'node:test';
import assert from 'node:assert/strict';
import {File} from 'node:buffer';
import {PerspectiveCamera,Vector3} from '../public/ui/lib/three.core.min.js';
import {limitTilt,playerView} from '../public/ui/views3.js';
import {television,tvDistance} from '../public/ui/media3.js';
import {createDeviceMedia} from '../public/ui/deviceMedia3.js';
import {createWatch,simulationTime} from '../public/ui/watch3.js';
import {lobby} from '../public/ui/plan3.js';

const base={...lobby,yaw:0,tilt:.257,aspect:1.8,zoom:4.81,framing:0,facade:0};
test('Từ cửa vào nhìn được bốn góc TV ở bên phải khi có hoặc không có xe',()=>{
  const {x,y,z,yaw,w,h}=television;
  for(const aspect of [.48,.6,.82,1,1.15,1.4,1.7,2])for(const cart of [false,true]){
    const {pitch,orbit,r,height,fov}=playerView({...base,aspect,cart});
    const cam=new PerspectiveCamera(fov,aspect,.095,90);
    cam.position.set(lobby.x+Math.sin(orbit)*r,height,lobby.z+Math.cos(orbit)*r);
    cam.rotation.set(-pitch,orbit,0,'YXZ');cam.updateMatrixWorld();
    const dir=new Vector3(x,y,z).sub(cam.position).normalize();
    assert.ok(Number.isFinite(tvDistance(cam.position,dir)));
    for(const a of [-1,1])for(const b of [-1,1]){
      const v=new Vector3(x+a*w/2*Math.cos(yaw),y+b*h/2,z-a*w/2*Math.sin(yaw)).project(cam);
      assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1);
    }
  }
});

test('Ngẩng hơn 80 độ, cúi và đổi tầm nhìn không xuyên sàn hoặc trần và không xoay ngang',()=>{
  for(const first of [false,true])for(const aspect of [.59,1.8])for(const cart of [false,true]){
    for(const zoom of [2.72,4.81,7.7]){
      const settings={...base,first,aspect,cart,zoom};
      const start=playerView(settings);
      for(const step of [-100,-1,-.45,0,.12,.65,100]){
        const tilt=limitTilt(step,first);
        const view=playerView({...settings,tilt});
        assert.ok(view.height>=1&&view.height<5.54);
        assert.equal(view.orbit,start.orbit);
        if(step===-100)assert.ok(view.pitch< -80*Math.PI/180&&view.pitch> -Math.PI/2);
        if(step===100)assert.ok(view.pitch>.75&&view.pitch<Math.PI/2);
      }
    }
  }
});

test('Bốn tốc độ chỉ đổi bước mô phỏng, giữ tốc độ khi đổi khách, khôi phục khi kết thúc theo dõi',()=>{
  const select={},bar={firstElementChild:{},querySelector:()=>({})};
  const watch=createWatch({classList:{toggle(){}},querySelector:k=>k==='.watch-controls'?bar:select});
  assert.equal(watch.rate,1);
  watch.setRate(2);watch.set({});
  for(const rate of [.5,1,2,3]){
    watch.setRate(rate);
    watch.set({});
    assert.equal(select.value,String(rate));
    assert.equal(simulationTime(10,watch.rate),10*rate);
  }
  watch.setRate(100);assert.equal(watch.rate,3);
  watch.set(null);assert.equal(watch.rate,2);
  assert.equal(simulationTime(.1,NaN),.1);
});

function files(t,overrides={}){
  const lists={},notes=[],saved=new Map();
  let staff=false;
  const device=createDeviceMedia(()=>staff,(kind,list)=>{lists[kind]=list},s=>notes.push(s),{
    async read(){return [...saved.values()]},
    async put(rows){for(const row of rows)saved.set(row.kind+row.file.name,row)},
    async remove(kind,name){saved.delete(kind+name)},
    close(){},...overrides
  });
  t.after(()=>device.dispose());
  return {device,lists,saved,notes,role:on=>{staff=on}};
}
test('Chỉ nhân viên thêm, thay và gỡ tệp cục bộ, không gỡ tệp phát hành',async t=>{
  const {device,lists,saved,role,notes}=files(t);
  const mp3=new File(['test'],'Mới.MP3'),video=new File(['test'],'TV.webm');
  device.add('music',[mp3]);assert.equal(saved.size,0);
  role(true);
  device.add('tv',[mp3,new File([],'trống.mp4')]);
  assert.match(notes.at(-1),/MP4/);assert.equal(saved.size,0);
  device.add('tv',[video]);
  device.add('music',[mp3,mp3,video]);
  const old=lists.music[0];
  assert.match(old.url,/^blob:/);
  device.add('music',[new File(['replacement'],mp3.name)]);
  assert.equal(lists.music.length,1);assert.notEqual(lists.music[0].url,old.url);
  await assert.rejects(fetch(old.url));
  device.remove('tv',{name:video.name,url:'/media/tv/Cho-tuoi.mp4'});assert.equal(saved.size,2);
  role(false);device.remove('tv',lists.tv[0]);assert.equal(saved.size,2);
  role(true);device.remove('tv',lists.tv[0]);assert.equal(saved.size,1);
  assert.equal(lists.tv.length,0);assert.equal(await (await fetch(lists.music[0].url)).text(),'replacement');
});

test('Danh sách tải chậm không ghi đè tệp vừa chọn. Vẫn phát được khi trình duyệt hết chỗ',async t=>{
  let resolve;
  const {device,lists,notes,role}=files(t,{read:()=>new Promise(r=>{resolve=r}),async put(){throw Error('QuotaExceededError')}});
  const load=device.restore();
  role(true);device.add('music',[new File(['fresh'],'A.mp3')]);
  resolve([{kind:'music',time:1,file:new File(['old'],'A.mp3')},{kind:'tv',time:1,file:new File(['new'],'TV.m4v')}]);
  await load;
  assert.equal(lists.music.length,1);
  assert.equal(lists.tv[0].name,'TV.m4v');
  assert.equal(await (await fetch(lists.music[0].url)).text(),'fresh');
  assert.match(notes.at(-1),/tạm/);
});
